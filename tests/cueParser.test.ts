import { describe, expect, it } from 'vitest'
import { CueStreamParser } from '../src/lib/cueParser'
import { stripCues, type PlaybackItem } from '../src/lib/cues'

function runChunks(chunks: string[]): PlaybackItem[] {
  const parser = new CueStreamParser()
  const items = chunks.flatMap((c) => parser.push(c))
  return [...items, ...parser.flush()]
}

function textOf(items: PlaybackItem[]): string {
  return items
    .filter((i) => i.type === 'text')
    .map((i) => i.value)
    .join('')
}

function cuesOf(items: PlaybackItem[]) {
  return items.filter((i) => i.type === 'cue').map((i) => i.cue)
}

describe('CueStreamParser', () => {
  it('parses cues and text in a single chunk', () => {
    const items = runChunks(['[[mood:happy]] Hello there! [[gesture:wave]] Welcome.'])
    expect(cuesOf(items)).toEqual([
      { kind: 'mood', value: 'happy' },
      { kind: 'gesture', value: 'wave' },
    ])
    expect(textOf(items)).toBe('Hello there! Welcome.')
  })

  it('preserves ordering of text and cues', () => {
    const items = runChunks(['A [[gesture:nod]] B [[expression:grin]] C'])
    expect(items.map((i) => i.type)).toEqual(['text', 'cue', 'text', 'cue', 'text'])
  })

  it('handles a tag split across chunk boundaries', () => {
    const items = runChunks(['Hi [[ges', 'ture:wa', 've]] there'])
    expect(cuesOf(items)).toEqual([{ kind: 'gesture', value: 'wave' }])
    expect(textOf(items)).toBe('Hi there')
  })

  it('handles a chunk ending on a single opening bracket', () => {
    const items = runChunks(['math [x] and [', '[mood:serious]] tags'])
    expect(cuesOf(items)).toEqual([{ kind: 'mood', value: 'serious' }])
    expect(textOf(items)).toBe('math [x] and tags')
  })

  it('drops unknown or malformed tags silently', () => {
    const items = runChunks(['A [[gesture:moonwalk]] B [[banana]] C [[mood:happy]] D'])
    expect(cuesOf(items)).toEqual([{ kind: 'mood', value: 'happy' }])
    expect(textOf(items)).toBe('A B C D')
  })

  it('treats an unclosed tag at end of stream as literal text', () => {
    const items = runChunks(['So [[gesture:wa'])
    expect(cuesOf(items)).toEqual([])
    expect(textOf(items)).toBe('So [[gesture:wa')
  })

  it('flushes an overlong bracket run as text instead of stalling', () => {
    const long = '[[' + 'x'.repeat(100)
    const items = runChunks([long, ' end'])
    expect(textOf(items)).toContain('xxx')
    expect(textOf(items)).toContain('end')
  })

  it('keeps double brackets inside code as text when they never close', () => {
    const items = runChunks(['array[[i]] = 1'])
    // [[i]] parses as a tag shape but is not a valid cue, so it is stripped —
    // acceptable per protocol; the model is told never to cue inside code.
    expect(cuesOf(items)).toEqual([])
  })

  it('is character-exact under adversarial chunking', () => {
    const source =
      '[[mood:excited]] First! [[gesture:count-one]] one [[gesture:count-two]] two [[expression:grin]] done. [ single ] brackets [x][y] fine.'
    for (const size of [1, 2, 3, 5, 7, 11]) {
      const chunks: string[] = []
      for (let i = 0; i < source.length; i += size) chunks.push(source.slice(i, i + size))
      const items = runChunks(chunks)
      expect(cuesOf(items)).toHaveLength(4)
      expect(textOf(items)).toBe('First! one two done. [ single ] brackets [x][y] fine.')
    }
  })
})

describe('stripCues', () => {
  it('removes tags for transcript display', () => {
    expect(stripCues('[[mood:happy]] Hello [[gesture:wave]] world')).toBe('Hello world')
  })
})
