import { AnimatePresence, motion } from 'motion/react'
import { stripCues } from '../lib/cues'
import { useChat } from '../state/chatStore'

export default function TranscriptDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const messages = useChat((s) => s.messages)

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed inset-y-0 left-0 z-50 flex w-[min(400px,92vw)] flex-col bg-slate-900 shadow-2xl"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            data-testid="transcript-drawer"
          >
            <div className="border-b border-white/10 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-100">Transcript</h2>
            </div>
            <div className="thin-scroll flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 && (
                <p className="pt-8 text-center text-sm text-slate-500">Nothing yet — say hi!</p>
              )}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-auto bg-indigo-500/90 text-white'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {m.role === 'assistant' ? stripCues(m.raw) : m.raw}
                </div>
              ))}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
