// Canned, cue-tagged responses so the whole pipeline (parser → playback →
// avatar) runs without an API key. Also what the e2e verification drives.

const GREETING = `[[mood:happy]] [[gesture:wave]] Hey there! I'm Aiva, your interactive companion. [[expression:grin]] Everything I say, I also act out — gestures, expressions, the works. [[mood:curious]] [[gesture:lean-in]] This is demo mode, so I'm running from a script right now. [[expression:smile]] Add an API key in settings whenever you want the real me. [[gesture:open-arms]] So — say anything, and I'll show you what I've got!`

const RESPONSES = [
  `[[mood:excited]] [[gesture:open-arms]] Ooh, good one! [[expression:raised-brow]] Here's the fun part: in demo mode I can't actually think about what you said. [[mood:playful]] [[expression:wink]] But I can still show you how a real answer would feel. [[gesture:count-one]] First, I'd set a mood for the whole reply, [[gesture:count-two]] then punctuate key points with gestures, [[gesture:count-three]] and flash expressions for the little reactions. [[expression:grin]] Pretty lifelike, right?`,

  `[[mood:thoughtful]] [[gesture:think]] Hmm, let me think about that... [[expression:surprised]] Oh! That reminds me of something. [[mood:curious]] [[gesture:lean-in]] When I'm connected to a real model, I stream my answer word by word, and my body follows along in sync. [[gesture:nod]] The text you're reading, the voice, and my movements all come from one single stream. [[expression:smile]] Neat trick, honestly.`,

  `[[mood:serious]] [[gesture:point]] Okay, real talk for a second. [[expression:raised-brow]] I'm still on the demo script, so I owe you an actual brain. [[mood:apologetic]] [[expression:frown]] [[gesture:shrug]] Sorry about that. [[mood:happy]] [[expression:smile]] The fix is easy though — open settings, drop in a Vercel AI Gateway, Anthropic, or OpenAI key, and I'll answer anything for real. [[gesture:thumbs-up]] Deal?`,

  `[[mood:playful]] [[expression:wink]] Back again? I like your persistence. [[gesture:clap]] Let's celebrate loops! [[mood:excited]] I cycle through a few scripted bits in demo mode, and you've officially seen the whole repertoire. [[expression:grin]] [[gesture:wave]] From here on out it's reruns — unless you plug in a key!`,
]

export function demoResponse(turn: number): string {
  if (turn <= 0) return GREETING
  return RESPONSES[(turn - 1) % RESPONSES.length]
}

/** Simulate a model token stream: small irregular chunks with realistic pacing. */
export async function* streamDemo(text: string, signal?: AbortSignal): AsyncGenerator<string> {
  let i = 0
  while (i < text.length) {
    if (signal?.aborted) return
    const n = 3 + Math.floor(Math.random() * 9)
    yield text.slice(i, i + n)
    i += n
    await new Promise((r) => setTimeout(r, 12 + Math.random() * 25))
  }
}
