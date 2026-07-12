// The cue protocol: the LLM interleaves compact [[kind:value]] tokens inside its
// response text. Position in the text IS the timing — a cue fires when playback
// reaches that point. Everything the avatar consumes is an AvatarEvent, so a
// future agentic adapter (AG-UI etc.) can drive the same avatar from run/tool
// events without touching anything downstream.

export const MOODS = [
  'neutral',
  'happy',
  'excited',
  'thoughtful',
  'curious',
  'apologetic',
  'serious',
  'playful',
] as const
export type Mood = (typeof MOODS)[number]

export const GESTURES = [
  'wave',
  'nod',
  'shake',
  'thumbs-up',
  'point',
  'shrug',
  'clap',
  'think',
  'open-arms',
  'count-one',
  'count-two',
  'count-three',
  'lean-in',
] as const
export type Gesture = (typeof GESTURES)[number]

export const EXPRESSIONS = [
  'smile',
  'grin',
  'surprised',
  'frown',
  'wink',
  'raised-brow',
  'neutral',
] as const
export type Expression = (typeof EXPRESSIONS)[number]

export type Cue =
  | { kind: 'mood'; value: Mood }
  | { kind: 'gesture'; value: Gesture }
  | { kind: 'expression'; value: Expression }

export type AvatarStatus = 'idle' | 'listening' | 'thinking' | 'speaking'

export type AvatarEvent =
  | { type: 'cue'; cue: Cue }
  | { type: 'status'; status: AvatarStatus }

export type PlaybackItem =
  | { type: 'text'; value: string }
  | { type: 'cue'; cue: Cue }

/** Parse the inside of a [[...]] tag. Returns null for anything unrecognized. */
export function parseCue(body: string): Cue | null {
  const sep = body.indexOf(':')
  if (sep === -1) return null
  const kind = body.slice(0, sep).trim().toLowerCase()
  const value = body.slice(sep + 1).trim().toLowerCase()
  if (kind === 'mood' && (MOODS as readonly string[]).includes(value)) {
    return { kind: 'mood', value: value as Mood }
  }
  if (kind === 'gesture' && (GESTURES as readonly string[]).includes(value)) {
    return { kind: 'gesture', value: value as Gesture }
  }
  if (kind === 'expression' && (EXPRESSIONS as readonly string[]).includes(value)) {
    return { kind: 'expression', value: value as Expression }
  }
  return null
}

/** Remove all [[...]] tags (valid or not) for display/transcript purposes. */
export function stripCues(text: string): string {
  return text.replace(/\[\[[^[\]]*\]\] ?/g, '')
}
