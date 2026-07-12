import type { TargetAndTransition } from 'motion/react'
import type { Expression, Gesture, Mood } from '../../lib/cues'
import { GESTURE_DURATIONS } from '../../state/avatarStore'

// ---------------------------------------------------------------------------
// Mood palettes: scene tint, aura glow behind the character, accent lights.
// ---------------------------------------------------------------------------

export interface Palette {
  aura: string
  accent: string
  sky: string
}

export const MOOD_PALETTES: Record<Mood, Palette> = {
  neutral: { aura: '#6366f1', accent: '#818cf8', sky: '#1e1b4b' },
  happy: { aura: '#f59e0b', accent: '#fbbf24', sky: '#451a03' },
  excited: { aura: '#ec4899', accent: '#f472b6', sky: '#500724' },
  thoughtful: { aura: '#7c3aed', accent: '#a78bfa', sky: '#2e1065' },
  curious: { aura: '#14b8a6', accent: '#2dd4bf', sky: '#042f2e' },
  apologetic: { aura: '#64748b', accent: '#94a3b8', sky: '#111827' },
  serious: { aura: '#475569', accent: '#64748b', sky: '#0b1220' },
  playful: { aura: '#d946ef', accent: '#e879f9', sky: '#4a044e' },
}

// ---------------------------------------------------------------------------
// Face: mouth path shapes, brow poses, eye states.
// The mouth is one closed two-curve lens so every shape interpolates cleanly.
// ---------------------------------------------------------------------------

const MOUTH_CX = 210
const MOUTH_CY = 216

function mouthD(halfWidth: number, top: number, bottom: number): string {
  return (
    `M ${MOUTH_CX - halfWidth} ${MOUTH_CY} ` +
    `Q ${MOUTH_CX} ${MOUTH_CY + bottom} ${MOUTH_CX + halfWidth} ${MOUTH_CY} ` +
    `Q ${MOUTH_CX} ${MOUTH_CY + top} ${MOUTH_CX - halfWidth} ${MOUTH_CY} Z`
  )
}

export type MouthName = 'soft' | 'smile' | 'grin' | 'flat' | 'frown' | 'o'

export const MOUTHS: Record<MouthName, string> = {
  soft: mouthD(20, 3, 11),
  smile: mouthD(22, 6, 17),
  grin: mouthD(26, 2, 24),
  flat: mouthD(18, -2.5, 2.5),
  frown: mouthD(20, -5, -14),
  o: mouthD(11, -15, 15),
}

/** Cycled while the avatar is speaking. Kept as one stable array so the
 * looping keyframe animation is never restarted by re-renders. */
export const TALK_LOOP = [
  mouthD(17, -12, 22),
  mouthD(21, -5, 14),
  mouthD(13, -18, 26),
  mouthD(19, -3, 10),
  mouthD(17, -12, 22),
]

export type BrowPose = 'neutral' | 'raised' | 'furrow' | 'sad' | 'quirk'
export type EyeState = 'normal' | 'wide' | 'squint' | 'wink'

export interface FaceConfig {
  mouth: MouthName
  brow: BrowPose
  eyes: EyeState
  blush: number
}

export const EXPRESSION_FACES: Record<Expression, FaceConfig> = {
  neutral: { mouth: 'soft', brow: 'neutral', eyes: 'normal', blush: 0.22 },
  smile: { mouth: 'smile', brow: 'neutral', eyes: 'normal', blush: 0.32 },
  grin: { mouth: 'grin', brow: 'raised', eyes: 'squint', blush: 0.5 },
  surprised: { mouth: 'o', brow: 'raised', eyes: 'wide', blush: 0.28 },
  frown: { mouth: 'frown', brow: 'sad', eyes: 'normal', blush: 0.12 },
  wink: { mouth: 'grin', brow: 'quirk', eyes: 'wink', blush: 0.45 },
  'raised-brow': { mouth: 'soft', brow: 'quirk', eyes: 'normal', blush: 0.22 },
}

/** The face a mood settles into when no momentary expression is active. */
export const MOOD_BASELINE: Record<Mood, Expression> = {
  neutral: 'neutral',
  happy: 'smile',
  excited: 'grin',
  thoughtful: 'neutral',
  curious: 'raised-brow',
  apologetic: 'frown',
  serious: 'neutral',
  playful: 'smile',
}

// ---------------------------------------------------------------------------
// Gesture choreography. Keyframes are authored for the RIGHT arm (screen
// right); the left arm mirrors the sign of rotate/x. Rotation origin is the
// shoulder; arms rest hanging straight down, so for the right arm negative
// rotation raises the hand outward/up to the right and positive rotation
// swings it across the body (e.g. +138° puts the hand at the chin).
// ---------------------------------------------------------------------------

export interface GestureAnim {
  right?: TargetAndTransition
  left?: TargetAndTransition
  head?: TargetAndTransition
  root?: TargetAndTransition
}

const seconds = (g: Gesture) => GESTURE_DURATIONS[g] / 1000

function withDuration(g: Gesture, target: Record<string, unknown>): TargetAndTransition {
  return { ...target, transition: { duration: seconds(g), ease: 'easeInOut' } } as TargetAndTransition
}

export const GESTURE_ANIMS: Record<Gesture, GestureAnim> = {
  wave: {
    right: withDuration('wave', { rotate: [0, -148, -122, -148, -122, -148, 0] }),
    head: withDuration('wave', { rotate: [0, -5, -5, -5, 0] }),
  },
  nod: {
    head: withDuration('nod', { y: [0, 7, 0, 7, 0], rotate: [0, 3, 0, 3, 0] }),
  },
  shake: {
    head: withDuration('shake', { x: [0, -10, 10, -10, 10, 0] }),
  },
  'thumbs-up': {
    right: withDuration('thumbs-up', { rotate: [0, -104, -104, -104, 0] }),
    head: withDuration('thumbs-up', { rotate: [0, 4, 4, 4, 0] }),
  },
  point: {
    right: withDuration('point', { rotate: [0, -86, -86, -86, 0] }),
  },
  shrug: {
    right: withDuration('shrug', { rotate: [0, -26, -26, 0], y: [0, -9, -9, 0] }),
    left: withDuration('shrug', { rotate: [0, 26, 26, 0], y: [0, -9, -9, 0] }),
    head: withDuration('shrug', { rotate: [0, 7, 7, 0], y: [0, 3, 3, 0] }),
  },
  clap: {
    right: withDuration('clap', { rotate: [0, 46, 38, 48, 38, 46, 0] }),
    left: withDuration('clap', { rotate: [0, -46, -38, -48, -38, -46, 0] }),
    head: withDuration('clap', { y: [0, 2, 0, 2, 0, 2, 0] }),
  },
  think: {
    right: withDuration('think', { rotate: [0, 138, 138, 138, 0], x: [0, -4, -4, -4, 0] }),
    head: withDuration('think', { rotate: [0, -6, -6, -6, 0] }),
  },
  'open-arms': {
    right: withDuration('open-arms', { rotate: [0, -58, -58, 0] }),
    left: withDuration('open-arms', { rotate: [0, 58, 58, 0] }),
  },
  'count-one': {
    right: withDuration('count-one', { rotate: [0, -122, -122, 0] }),
  },
  'count-two': {
    right: withDuration('count-two', { rotate: [0, -122, -122, 0] }),
  },
  'count-three': {
    right: withDuration('count-three', { rotate: [0, -122, -122, 0] }),
  },
  'lean-in': {
    root: withDuration('lean-in', { scale: [1, 1.05, 1.05, 1], y: [0, 10, 10, 0] }),
    head: withDuration('lean-in', { rotate: [0, 4, 4, 0] }),
  },
}

/** Sustained pose for the right arm while the avatar is in `thinking` status. */
export const THINK_HOLD: TargetAndTransition = {
  rotate: 138,
  x: -4,
  transition: { duration: 0.5, ease: 'easeOut' },
}

/** Gentle ambient sway for a resting arm. */
export function restSway(side: 'left' | 'right'): TargetAndTransition {
  const amp = side === 'right' ? 2 : -2
  return {
    rotate: [0, amp, 0, -amp / 2, 0],
    x: 0,
    y: 0,
    transition: { duration: 6.5, repeat: Infinity, ease: 'easeInOut' },
  }
}
