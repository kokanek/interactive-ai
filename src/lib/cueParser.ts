import { parseCue, type PlaybackItem } from './cues'

// A tag that hasn't closed after this many chars is treated as literal text —
// real cues are short ("[[gesture:count-three]]" is 23 chars).
const MAX_TAG_LENGTH = 64

/**
 * Incremental parser for the [[kind:value]] cue protocol. Feed it stream
 * chunks as they arrive; it emits ordered PlaybackItems (text runs and cues),
 * tolerating tags split across chunk boundaries. Unknown or malformed tags
 * are stripped from the text.
 */
export class CueStreamParser {
  private buf = ''
  /** Last text character emitted so far ('' at start of stream). */
  private lastChar = ''
  /** Set after stripping a tag that had whitespace (or stream start) before it,
   *  so the single space following the tag is swallowed too — even when that
   *  space arrives in a later chunk. */
  private swallowSpace = false

  push(chunk: string): PlaybackItem[] {
    this.buf += chunk
    const items: PlaybackItem[] = []
    let text = ''

    const emitText = (segment: string) => {
      if (this.swallowSpace && segment.length > 0) {
        if (segment.startsWith(' ')) segment = segment.slice(1)
        this.swallowSpace = false
      }
      if (segment.length > 0) {
        text += segment
        this.lastChar = segment[segment.length - 1]
      }
    }

    while (this.buf.length > 0) {
      const open = this.buf.indexOf('[[')
      if (open === -1) {
        // No tag opening. Hold back a trailing '[' — it may be the first half
        // of a '[[' split across chunks.
        const holdback = this.buf.endsWith('[') ? 1 : 0
        emitText(this.buf.slice(0, this.buf.length - holdback))
        this.buf = holdback ? '[' : ''
        break
      }

      emitText(this.buf.slice(0, open))
      const close = this.buf.indexOf(']]', open + 2)
      if (close === -1) {
        // Tag not closed yet. Wait for more input unless it's clearly not a tag.
        this.buf = this.buf.slice(open)
        if (this.buf.length > MAX_TAG_LENGTH) {
          emitText('[[')
          this.buf = this.buf.slice(2)
          continue
        }
        break
      }

      const cue = parseCue(this.buf.slice(open + 2, close))
      this.buf = this.buf.slice(close + 2)
      // Tags are authored with surrounding spaces; when the tag followed
      // whitespace (or started the stream), swallow one trailing space so
      // stripping it doesn't leave a double gap.
      if (this.lastChar === '' || this.lastChar === ' ' || this.lastChar === '\n') {
        this.swallowSpace = true
      }
      if (cue) {
        if (text) {
          items.push({ type: 'text', value: text })
          text = ''
        }
        items.push({ type: 'cue', cue })
      }
      // Malformed/unknown tags are dropped silently.
    }

    if (text) items.push({ type: 'text', value: text })
    return items
  }

  /** Call once the stream is complete; flushes any dangling partial tag as text. */
  flush(): PlaybackItem[] {
    const rest = this.buf
    this.buf = ''
    return rest ? [{ type: 'text', value: rest }] : []
  }
}
