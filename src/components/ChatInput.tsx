import { useRef, useState } from 'react'
import { sendMessage, stopStreaming } from '../lib/conversation'
import { usePlaybackView } from '../lib/playback'
import { useAvatar } from '../state/avatarStore'
import { useChat } from '../state/chatStore'

export default function ChatInput() {
  const [value, setValue] = useState('')
  const streaming = useChat((s) => s.status === 'streaming')
  const playing = usePlaybackView((s) => s.playing)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const busy = streaming || playing

  const submit = () => {
    const text = value.trim()
    if (!text || streaming) return
    setValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    void sendMessage(text)
  }

  const setListening = (on: boolean) => {
    const avatar = useAvatar.getState()
    if (on && avatar.status === 'idle') {
      avatar.dispatch({ type: 'status', status: 'listening' })
    } else if (!on && avatar.status === 'listening') {
      avatar.dispatch({ type: 'status', status: 'idle' })
    }
  }

  return (
    <div className="pointer-events-auto flex w-full max-w-2xl items-end gap-2 rounded-3xl border border-white/10 bg-slate-900/80 p-2 shadow-2xl shadow-black/50 backdrop-blur">
      <textarea
        ref={textareaRef}
        value={value}
        rows={1}
        placeholder="Say something…"
        data-testid="chat-input"
        className="thin-scroll max-h-36 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] text-slate-100 outline-none placeholder:text-slate-500"
        onChange={(e) => {
          setValue(e.target.value)
          e.target.style.height = 'auto'
          e.target.style.height = `${Math.min(e.target.scrollHeight, 144)}px`
        }}
        onFocus={() => setListening(true)}
        onBlur={() => setListening(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submit()
          }
        }}
      />
      {busy ? (
        <button
          onClick={stopStreaming}
          data-testid="stop-button"
          className="rounded-2xl bg-rose-500/90 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500"
        >
          Stop
        </button>
      ) : (
        <button
          onClick={submit}
          disabled={!value.trim()}
          data-testid="send-button"
          className="rounded-2xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-40"
        >
          Send
        </button>
      )}
    </div>
  )
}
