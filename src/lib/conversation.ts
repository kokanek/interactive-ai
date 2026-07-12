import { streamText } from 'ai'
import { CueStreamParser } from './cueParser'
import { demoResponse, streamDemo } from './demoScript'
import { playback } from './playback'
import { makeModel } from './providers'
import { SYSTEM_PROMPT } from './systemPrompt'
import { newMessageId, useChat } from '../state/chatStore'
import { useSettings } from '../state/settingsStore'
import { useAvatar } from '../state/avatarStore'

let abortController: AbortController | null = null

export function stopStreaming() {
  abortController?.abort()
  abortController = null
  playback.interrupt()
  useChat.getState().setStatus('idle')
  useAvatar.getState().dispatch({ type: 'status', status: 'idle' })
}

export async function sendMessage(text: string) {
  const trimmed = text.trim()
  if (!trimmed) return
  if (useChat.getState().status === 'streaming') return

  playback.interrupt()
  const chat = useChat.getState()
  chat.setError(null)
  chat.append({ id: newMessageId(), role: 'user', raw: trimmed })
  await runAssistantTurn()
}

/** Demo mode greets on first load — an assistant turn with no user message. */
export async function playDemoGreeting() {
  if (useChat.getState().status === 'streaming') return
  playback.interrupt()
  await runAssistantTurn()
}

async function runAssistantTurn() {
  const settings = useSettings.getState()
  const avatar = useAvatar.getState()
  const chat = useChat.getState()

  chat.setStatus('streaming')
  avatar.dispatch({ type: 'status', status: 'thinking' })

  const assistantId = newMessageId()
  chat.append({ id: assistantId, role: 'assistant', raw: '' })

  abortController = new AbortController()
  const signal = abortController.signal
  const parser = new CueStreamParser()
  playback.begin({ voiceOn: settings.voiceOn })

  let raw = ''
  try {
    for await (const chunk of makeSource(signal)) {
      raw += chunk
      useChat.getState().updateMessage(assistantId, raw)
      playback.enqueue(parser.push(chunk))
    }
    playback.enqueue(parser.flush())
    playback.end()
  } catch (err) {
    playback.end()
    if (!signal.aborted) {
      useChat.getState().setError(friendlyError(err))
      avatar.dispatch({ type: 'cue', cue: { kind: 'mood', value: 'apologetic' } })
      avatar.dispatch({ type: 'cue', cue: { kind: 'expression', value: 'frown' } })
      avatar.dispatch({ type: 'status', status: 'idle' })
    }
    if (!raw) useChat.getState().removeMessage(assistantId)
  } finally {
    abortController = null
    useChat.getState().setStatus('idle')
  }
}

function makeSource(signal: AbortSignal): AsyncIterable<string> {
  const settings = useSettings.getState()
  if (settings.provider === 'demo') {
    // Turn number = how many demo replies came before this one (the empty
    // placeholder for the current turn is already appended).
    const turn =
      useChat.getState().messages.filter((m) => m.role === 'assistant').length - 1
    return streamDemo(demoResponse(turn), signal)
  }

  const result = streamText({
    model: makeModel(settings),
    system: SYSTEM_PROMPT,
    messages: buildHistory(),
    abortSignal: signal,
  })
  return textDeltas(result.fullStream)
}

/** Iterate the full stream so provider errors surface as exceptions. */
async function* textDeltas(
  fullStream: ReturnType<typeof streamText>['fullStream'],
): AsyncGenerator<string> {
  for await (const part of fullStream) {
    if (part.type === 'text-delta') yield part.text
    else if (part.type === 'error') throw part.error
  }
}

function buildHistory() {
  return useChat
    .getState()
    .messages.filter((m) => m.raw.length > 0)
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.raw }))
}

function friendlyError(err: unknown): string {
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown error'
  if (/fetch|network|cors/i.test(message)) {
    return `${message} — this often means the provider blocks direct browser calls (CORS) or the network is down. The Anthropic provider officially supports browser access; try switching provider in settings.`
  }
  if (/401|403|invalid|unauthorized|authentication/i.test(message)) {
    return `${message} — the API key looks like it was rejected. Double-check it in settings.`
  }
  return message
}
