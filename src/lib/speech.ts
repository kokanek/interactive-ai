// Thin wrapper over the Web Speech API. Sentences are queued as they complete
// in the stream; word-boundary events report absolute character positions so
// the playback engine can keep the revealed text in sync with the voice.

export class SpeechQueue {
  static supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  /** Fires with an absolute char offset (into the stripped text) as words are spoken. */
  onBoundary?: (absoluteChar: number) => void
  onSpeakingChange?: (speaking: boolean) => void

  /** True once any utterance actually started — some environments expose the API but never speak. */
  healthy = false

  private enabled: boolean
  private active = 0
  private cancelled = false

  constructor(enabled: boolean) {
    this.enabled = enabled && SpeechQueue.supported
  }

  get isEnabled() {
    return this.enabled
  }

  get isSpeaking() {
    return this.enabled && this.active > 0
  }

  enqueue(text: string, absStart: number) {
    if (!this.enabled || this.cancelled || !text.trim()) return
    const utterance = new SpeechSynthesisUtterance(text)
    const done = () => {
      this.active = Math.max(0, this.active - 1)
      this.onBoundary?.(absStart + text.length)
      if (this.active === 0) this.onSpeakingChange?.(false)
    }
    utterance.onstart = () => {
      this.healthy = true
      this.active += 1
      this.onSpeakingChange?.(true)
    }
    utterance.onboundary = (e) => this.onBoundary?.(absStart + (e.charIndex ?? 0))
    utterance.onend = done
    utterance.onerror = done
    try {
      window.speechSynthesis.speak(utterance)
    } catch {
      this.enabled = false
    }
  }

  cancel() {
    this.cancelled = true
    this.active = 0
    if (this.enabled) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    this.onSpeakingChange?.(false)
  }
}
