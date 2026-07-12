import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import ReactMarkdown from 'react-markdown'
import { playback, usePlaybackView } from '../lib/playback'
import { useAvatar } from '../state/avatarStore'

export default function SpeechBubble() {
  const visibleText = usePlaybackView((s) => s.visibleText)
  const playing = usePlaybackView((s) => s.playing)
  const thinking = useAvatar((s) => s.status === 'thinking')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [visibleText])

  const show = thinking || visibleText.length > 0

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 6 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="pointer-events-auto relative"
          data-testid="speech-bubble"
          data-playing={playing || undefined}
        >
          <div className="relative rounded-3xl bg-white/95 text-slate-800 shadow-2xl shadow-black/40 backdrop-blur">
            {/* tail pointing toward the avatar */}
            <div className="absolute -bottom-2 left-10 h-5 w-5 rotate-45 rounded-sm bg-white/95 md:-left-2 md:bottom-10" />
            <div
              ref={scrollRef}
              className="thin-scroll relative max-h-[38vh] overflow-y-auto px-5 py-4 text-[15px] leading-relaxed md:max-h-[46vh]"
            >
              {thinking && !visibleText ? (
                <ThinkingDots />
              ) : (
                <div className="markdown">
                  <ReactMarkdown>{visibleText}</ReactMarkdown>
                  {playing && (
                    <motion.span
                      className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 rounded-sm bg-indigo-500"
                      animate={{ opacity: [1, 0.2, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                    />
                  )}
                </div>
              )}
            </div>
            {playing && !thinking && (
              <button
                onClick={() => playback.skip()}
                className="absolute -bottom-3 right-4 rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200 shadow-lg transition hover:bg-slate-700"
                data-testid="skip-button"
              >
                Skip ⇥
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ThinkingDots() {
  return (
    <div className="flex items-center gap-1.5 py-1" aria-label="Thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2.5 w-2.5 rounded-full bg-slate-400"
          animate={{ y: [0, -6, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  )
}
