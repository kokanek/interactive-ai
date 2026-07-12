# Interactive AI

A full-screen AI chat where the assistant doesn't just answer — it **performs**. An animated
avatar acts out every response with hand gestures, facial expressions, and mood while the text
appears in a speech bubble beside it, so it feels like you're talking to someone, not reading
a chat log.

![Desktop screenshot](docs/screenshot.png)

Built with Vite + React + TypeScript, the [Vercel AI SDK](https://ai-sdk.dev), Framer Motion
(`motion`), Tailwind CSS, and `vite-plugin-pwa`. Fully client-side — your API key lives in your
browser's localStorage and requests go straight to the model provider; there is no backend.

## Quick start

```bash
npm install
npm run dev
```

Open the app and either:

- **Try the demo** — no key needed; a scripted conversation exercises the entire
  avatar/playback pipeline, or
- enter an API key for one of:
  - **Vercel AI Gateway** (`vck_…`) — one key, any model (e.g. `anthropic/claude-sonnet-4.5`)
  - **Anthropic** (`sk-ant-…`) — direct browser calls are officially supported
  - **OpenAI** (`sk-…`)

Voice output (browser speech synthesis) can be toggled in settings — the mouth animation and
text reveal sync to the spoken words.

> **Note on browsers/CORS:** the app calls the provider API directly from the browser.
> Anthropic supports this explicitly (the app sends the
> `anthropic-dangerous-direct-browser-access` header). If a provider rejects browser calls in
> your environment, the error toast will say so — switch provider in settings.

## How it works

The trick is a single-stream **cue protocol**. The system prompt teaches the model to interleave
compact stage directions inside its normal streamed response:

```
[[mood:happy]] [[gesture:wave]] Hey, great to see you! [[expression:raised-brow]] So, promises
in JavaScript — they trip everyone up at first. [[gesture:count-one]] It starts pending, …
```

```
streamText().textStream ──→ CueStreamParser ──→ PlaybackQueue ──→ Playback engine
     (Vercel AI SDK)         strips [[..]],       text | cue        ├─→ SpeechBubble (typewriter reveal)
                             split-safe across                      ├─→ speechSynthesis (optional voice)
                             chunk boundaries                       └─→ avatarStore (gestures/mood/face)
```

- **Timing falls out of text position.** A cue fires exactly when the reveal reaches its spot in
  the text — no fragile "at 3.2 seconds" timeline to predict. With voice on, TTS word-boundary
  events pull the reveal into sync with the audio.
- **Streaming-native.** Cues arrive interleaved in the token stream and play as they arrive;
  the parser tolerates tags split across chunks. Unknown tags are stripped silently.
- **One call.** No second "annotate the reply" request, no added latency.
- Assistant history keeps the raw cue-tagged text (so the model stays in character across
  turns); the transcript and bubble always display the stripped version.

### Cue vocabulary

| Kind | Values | Behavior |
| --- | --- | --- |
| `[[mood:…]]` | neutral, happy, excited, thoughtful, curious, apologetic, serious, playful | Persistent vibe: scene tint, aura, accent lights, baseline face |
| `[[gesture:…]]` | wave, nod, shake, thumbs-up, point, shrug, clap, think, open-arms, count-one/two/three, lean-in | One-shot arm/head choreography |
| `[[expression:…]]` | smile, grin, surprised, frown, wink, raised-brow, neutral | Momentary face; decays back to the mood baseline |

The avatar also has autonomous behaviors: blinking, breathing, idle sway, a chin-scratch
"thinking" pose while waiting for the first token, and a talking mouth cycle while words flow.

### Key modules

| Path | Role |
| --- | --- |
| `src/lib/cues.ts` | Cue vocabulary, `AvatarEvent` union, `PlaybackItem` types |
| `src/lib/cueParser.ts` | Incremental `[[…]]` parser (chunk-boundary safe) |
| `src/lib/playback.ts` | Reveal pacing, cue dispatch, TTS sync, skip/interrupt |
| `src/lib/conversation.ts` | `streamText` loop → parser → playback; demo mode; errors |
| `src/lib/providers.ts` | Browser-callable model factory per provider |
| `src/state/avatarStore.ts` | Avatar state machine (status/mood/expression/gesture) |
| `src/components/avatar/` | The SVG character: face, arms, gesture keyframes, palettes |

## Extending to agentic conversations

The avatar consumes only `AvatarEvent`s and the playback engine consumes only `PlaybackItem`s —
nothing downstream knows where they came from. To drive the same avatar from an agent run
(e.g. the [AG-UI protocol](https://docs.ag-ui.com)), add an adapter that maps agent events onto
the same queue:

| Agent event | AvatarEvent / PlaybackItem |
| --- | --- |
| `RUN_STARTED` | `{ type: 'status', status: 'thinking' }` |
| `TEXT_MESSAGE_CONTENT` | feed the delta through the same `CueStreamParser` |
| `TOOL_CALL_START` | `{ type: 'cue', cue: { kind: 'gesture', value: 'think' } }` + a "working…" bubble state |
| `TOOL_CALL_END` | `{ type: 'cue', cue: { kind: 'gesture', value: 'nod' } }` |
| `RUN_ERROR` | `{ type: 'cue', cue: { kind: 'mood', value: 'apologetic' } }` |
| `RUN_FINISHED` | `playback.end()` |

Normal chat and agent runs converge on one event bus, which is exactly what makes a single
system serve both.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build (PWA service worker + manifest) |
| `npm run preview` | Serve the production build |
| `npm test` | Vitest unit tests (cue parser, incl. adversarial chunking) |
| `node scripts/gen-icons.mjs` | Regenerate PWA PNG icons from `public/favicon.svg` |

## PWA

The app ships a web manifest and auto-updating service worker (`vite-plugin-pwa`), so it can be
installed to the home screen and the shell loads offline (model calls still need a network).
