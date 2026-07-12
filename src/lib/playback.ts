// The playback engine: consumes an ordered queue of PlaybackItems (text runs
// and cues) produced by the CueStreamParser, reveals the text at a natural
// pace, and dispatches each cue to the avatar exactly when the reveal reaches
// it. With voice on, TTS word boundaries pull the reveal into sync with the
// audio. This queue is the extensibility seam: anything that can emit
// PlaybackItems (a chat stream today, an agent-event adapter tomorrow) drives
// the same avatar.

import { create } from 'zustand'
import type { Cue, PlaybackItem } from './cues'
import { SpeechQueue } from './speech'
import { useAvatar } from '../state/avatarStore'

interface PlaybackView {
  visibleText: string
  playing: boolean
}

/** Read-side store for the UI (speech bubble subscribes to this). */
export const usePlaybackView = create<PlaybackView>()(() => ({
  visibleText: '',
  playing: false,
}))

const TICK_MS = 40
const CPS_TEXT = 48 // typewriter pace (chars/sec) with voice off
const CPS_VOICE = 15 // fallback pace while trusting TTS to send boundaries
const VOICE_GRACE_MS = 1500 // if no utterance starts within this, assume TTS is dead
const GESTURE_BEAT_CHARS = 8 // small pause after a gesture so it reads as a beat
const SENTENCE_END = /[.!?…]["')\]]*\s/

class PlaybackEngine {
  private items: PlaybackItem[] = []
  private index = 0
  private charInItem = 0
  private visible = ''
  private budget = 0
  private syncTarget = 0
  private revealedTotal = 0
  private streamEnded = false
  private started = false
  private lastAdvanceAt = 0
  private timer: ReturnType<typeof setInterval> | undefined
  private voice: SpeechQueue | null = null
  private firstSpeakAt = 0
  private sentenceBuf = ''
  private sentenceStart = 0
  private onFinished: (() => void) | undefined

  begin(opts: { voiceOn: boolean; onFinished?: () => void }) {
    this.teardown()
    this.items = []
    this.index = 0
    this.charInItem = 0
    this.visible = ''
    this.budget = 0
    this.syncTarget = 0
    this.revealedTotal = 0
    this.streamEnded = false
    this.started = false
    this.lastAdvanceAt = 0
    this.sentenceBuf = ''
    this.sentenceStart = 0
    this.firstSpeakAt = 0
    this.onFinished = opts.onFinished

    this.voice = new SpeechQueue(opts.voiceOn)
    this.voice.onBoundary = (abs) => {
      this.syncTarget = Math.max(this.syncTarget, abs)
    }

    usePlaybackView.setState({ visibleText: '', playing: true })
    this.timer = setInterval(() => this.tick(), TICK_MS)
  }

  enqueue(items: PlaybackItem[]) {
    for (const item of items) {
      this.items.push(item)
      if (item.type === 'text') this.feedVoice(item.value)
    }
  }

  /** Signal that the source stream is complete. */
  end() {
    this.streamEnded = true
    this.flushVoice()
  }

  /** Reveal everything instantly; keep the final mood but skip leftover gestures. */
  skip() {
    if (!this.timer) return
    this.voice?.cancel()
    let finalMood: Cue | null = null
    while (this.index < this.items.length) {
      const item = this.items[this.index]
      if (item.type === 'text') {
        this.visible += item.value.slice(this.charInItem)
        this.charInItem = 0
      } else if (item.cue.kind === 'mood') {
        finalMood = item.cue
      }
      this.index++
    }
    if (finalMood) useAvatar.getState().dispatch({ type: 'cue', cue: finalMood })
    usePlaybackView.setState({ visibleText: this.visible })
    if (this.streamEnded) this.finalize()
  }

  /** Hard stop (user sent a new message or cleared the chat). */
  interrupt() {
    if (!this.timer) return
    this.onFinished = undefined
    this.finalize()
  }

  get isActive() {
    return this.timer !== undefined
  }

  private feedVoice(text: string) {
    if (!this.voice?.isEnabled) return
    this.sentenceBuf += text
    let match = SENTENCE_END.exec(this.sentenceBuf)
    while (match) {
      const end = match.index + match[0].length
      this.voice.enqueue(this.sentenceBuf.slice(0, end), this.sentenceStart)
      if (!this.firstSpeakAt) this.firstSpeakAt = Date.now()
      this.sentenceStart += end
      this.sentenceBuf = this.sentenceBuf.slice(end)
      match = SENTENCE_END.exec(this.sentenceBuf)
    }
  }

  private flushVoice() {
    if (!this.voice?.isEnabled) return
    if (this.sentenceBuf.trim()) {
      this.voice.enqueue(this.sentenceBuf, this.sentenceStart)
      if (!this.firstSpeakAt) this.firstSpeakAt = Date.now()
    }
    this.sentenceStart += this.sentenceBuf.length
    this.sentenceBuf = ''
  }

  private currentCps() {
    if (!this.voice?.isEnabled) return CPS_TEXT
    if (this.voice.healthy) return CPS_VOICE
    // Voice requested but nothing has started speaking yet: give it a grace
    // window at voice pace, then fall back to the plain typewriter.
    if (this.firstSpeakAt && Date.now() - this.firstSpeakAt > VOICE_GRACE_MS) return CPS_TEXT
    return CPS_VOICE
  }

  private tick() {
    const avatar = useAvatar.getState()
    this.budget += (this.currentCps() * TICK_MS) / 1000
    if (this.syncTarget > this.revealedTotal) {
      this.budget = Math.max(this.budget, this.syncTarget - this.revealedTotal)
    }

    let advanced = false
    while (this.index < this.items.length) {
      const item = this.items[this.index]
      if (item.type === 'cue') {
        if (!this.started) this.markStarted()
        avatar.dispatch({ type: 'cue', cue: item.cue })
        if (item.cue.kind === 'gesture') this.budget -= GESTURE_BEAT_CHARS
        this.index++
        continue
      }
      if (this.budget < 1) break
      const take = Math.min(Math.floor(this.budget), item.value.length - this.charInItem)
      if (take > 0) {
        if (!this.started) this.markStarted()
        this.visible += item.value.slice(this.charInItem, this.charInItem + take)
        this.charInItem += take
        this.revealedTotal += take
        this.budget -= take
        advanced = true
      }
      if (this.charInItem >= item.value.length) {
        this.index++
        this.charInItem = 0
      } else {
        break
      }
    }

    if (advanced) {
      this.lastAdvanceAt = Date.now()
      usePlaybackView.setState({ visibleText: this.visible })
    }

    // Mouth moves while text is flowing or the voice is audibly speaking.
    const revealBusy = Date.now() - this.lastAdvanceAt < 350
    const speaking = this.started && (revealBusy || (this.voice?.isSpeaking ?? false))
    if (speaking !== avatar.speaking) avatar.setSpeaking(speaking)

    const drained = this.index >= this.items.length && this.streamEnded
    if (drained && !(this.voice?.isSpeaking ?? false)) this.finalize()
  }

  private markStarted() {
    this.started = true
    useAvatar.getState().dispatch({ type: 'status', status: 'speaking' })
  }

  private finalize() {
    this.teardown()
    usePlaybackView.setState({ visibleText: this.visible, playing: false })
    const avatar = useAvatar.getState()
    avatar.setSpeaking(false)
    avatar.dispatch({ type: 'status', status: 'idle' })
    const cb = this.onFinished
    this.onFinished = undefined
    cb?.()
  }

  private teardown() {
    if (this.timer !== undefined) {
      clearInterval(this.timer)
      this.timer = undefined
    }
    this.voice?.cancel()
    this.voice = null
  }
}

export const playback = new PlaybackEngine()
