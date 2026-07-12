import { create } from 'zustand'
import type { AvatarEvent, AvatarStatus, Expression, Gesture, Mood } from '../lib/cues'

// How long a one-shot gesture owns the arms/head before ambient motion resumes.
export const GESTURE_DURATIONS: Record<Gesture, number> = {
  wave: 2000,
  nod: 1100,
  shake: 1100,
  'thumbs-up': 1800,
  point: 1600,
  shrug: 1900,
  clap: 1600,
  think: 2400,
  'open-arms': 2000,
  'count-one': 1400,
  'count-two': 1400,
  'count-three': 1400,
  'lean-in': 1900,
}

const EXPRESSION_DECAY_MS = 2800

interface AvatarState {
  status: AvatarStatus
  mood: Mood
  /** Momentary expression; null means "derive the face from the mood". */
  expression: Expression | null
  /** Nonce (id) forces the gesture animation to replay on repeats. */
  gesture: { name: Gesture; id: number } | null
  /** True while words are being revealed/spoken — drives the talking mouth. */
  speaking: boolean
  dispatch: (event: AvatarEvent) => void
  setSpeaking: (speaking: boolean) => void
  reset: () => void
}

let gestureId = 0
let expressionTimer: ReturnType<typeof setTimeout> | undefined
let gestureTimer: ReturnType<typeof setTimeout> | undefined

export const useAvatar = create<AvatarState>()((set) => ({
  status: 'idle',
  mood: 'neutral',
  expression: null,
  gesture: null,
  speaking: false,

  dispatch: (event) => {
    if (event.type === 'status') {
      set({ status: event.status })
      return
    }
    const { cue } = event
    switch (cue.kind) {
      case 'mood':
        set({ mood: cue.value })
        break
      case 'expression': {
        clearTimeout(expressionTimer)
        set({ expression: cue.value })
        expressionTimer = setTimeout(() => set({ expression: null }), EXPRESSION_DECAY_MS)
        break
      }
      case 'gesture': {
        clearTimeout(gestureTimer)
        const gesture = { name: cue.value, id: ++gestureId }
        set({ gesture })
        gestureTimer = setTimeout(
          () => set((s) => (s.gesture?.id === gesture.id ? { gesture: null } : s)),
          GESTURE_DURATIONS[cue.value],
        )
        break
      }
    }
  },

  setSpeaking: (speaking) => set({ speaking }),

  reset: () => {
    clearTimeout(expressionTimer)
    clearTimeout(gestureTimer)
    set({ status: 'idle', mood: 'neutral', expression: null, gesture: null, speaking: false })
  },
}))
