import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import Avatar from './avatar/Avatar'
import ChatInput from './ChatInput'
import SettingsPanel from './SettingsPanel'
import SpeechBubble from './SpeechBubble'
import TranscriptDrawer from './TranscriptDrawer'
import { playDemoGreeting } from '../lib/conversation'
import { MOOD_PALETTES } from './avatar/gestures'
import { useAvatar } from '../state/avatarStore'
import { useChat } from '../state/chatStore'
import { useSettings } from '../state/settingsStore'

export default function ChatScreen() {
  const mood = useAvatar((s) => s.mood)
  const status = useAvatar((s) => s.status)
  const error = useChat((s) => s.error)
  const setError = useChat((s) => s.setError)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  const palette = MOOD_PALETTES[mood]

  // Demo mode introduces itself on first load.
  useEffect(() => {
    const { provider } = useSettings.getState()
    if (provider === 'demo' && useChat.getState().messages.length === 0) {
      void playDemoGreeting()
    }
  }, [])

  return (
    <div
      className="relative h-dvh w-full overflow-hidden"
      data-testid="chat-screen"
      data-mood={mood}
      data-status={status}
    >
      {/* mood-tinted backdrop */}
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{
          background: `radial-gradient(1100px 780px at 50% 28%, ${palette.sky}, #070b16 72%)`,
        }}
        transition={{ duration: 1.4 }}
      />

      {/* avatar scene */}
      <div className="absolute inset-0 flex items-end justify-center pb-28 pt-10 md:items-center md:justify-start md:pb-24 md:pl-[12%]">
        <div className="h-[min(54vh,500px)] md:h-[min(78vh,640px)]">
          <Avatar />
        </div>
      </div>

      {/* speech bubble */}
      <div className="pointer-events-none absolute inset-x-3 top-14 flex justify-center md:inset-x-auto md:right-[6%] md:top-[12%] md:w-[min(460px,44vw)] md:justify-end">
        <SpeechBubble />
      </div>

      {/* top bar */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
        <button
          onClick={() => setTranscriptOpen(true)}
          data-testid="open-transcript"
          title="Transcript"
          className="rounded-full border border-white/10 bg-slate-900/60 p-2.5 text-slate-300 backdrop-blur transition hover:bg-slate-800"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
        </button>
        <button
          onClick={() => setSettingsOpen(true)}
          data-testid="open-settings"
          title="Settings"
          className="rounded-full border border-white/10 bg-slate-900/60 p-2.5 text-slate-300 backdrop-blur transition hover:bg-slate-800"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* input */}
      <div className="absolute inset-x-0 bottom-0 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <ChatInput />
      </div>

      {/* error toast */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute inset-x-4 bottom-24 z-30 mx-auto max-w-xl rounded-2xl border border-rose-400/30 bg-rose-950/90 px-4 py-3 text-sm text-rose-100 shadow-xl backdrop-blur"
          data-testid="error-toast"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="leading-relaxed">{error}</span>
            <button onClick={() => setError(null)} className="shrink-0 text-rose-300 hover:text-white">
              ✕
            </button>
          </div>
        </motion.div>
      )}

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <TranscriptDrawer open={transcriptOpen} onClose={() => setTranscriptOpen(false)} />
    </div>
  )
}
