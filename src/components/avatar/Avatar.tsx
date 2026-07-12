import { motion, type TargetAndTransition } from 'motion/react'
import { useAvatar } from '../../state/avatarStore'
import { Arm } from './Arms'
import Face from './Face'
import { GESTURE_ANIMS, MOOD_PALETTES } from './gestures'

const IDLE_HEAD: TargetAndTransition = {
  rotate: [0, 1.3, 0, -1.3, 0],
  y: [0, -2, 0],
  x: 0,
  transition: { duration: 7, repeat: Infinity, ease: 'easeInOut' },
}

const BREATHING: TargetAndTransition = {
  y: [0, -3, 0],
  scaleY: [1, 1.012, 1],
  transition: { duration: 3.8, repeat: Infinity, ease: 'easeInOut' },
}

export default function Avatar() {
  const mood = useAvatar((s) => s.mood)
  const status = useAvatar((s) => s.status)
  const gesture = useAvatar((s) => s.gesture)
  const expression = useAvatar((s) => s.expression)
  const speaking = useAvatar((s) => s.speaking)
  const palette = MOOD_PALETTES[mood]

  const gestureHead = gesture ? GESTURE_ANIMS[gesture.name].head : undefined
  let headAnim: TargetAndTransition
  let headKey: string
  if (gestureHead && gesture) {
    headAnim = gestureHead
    headKey = `${gesture.name}-${gesture.id}`
  } else if (status === 'thinking') {
    headAnim = { rotate: -6, x: -2, y: 0, transition: { duration: 0.5 } }
    headKey = 'thinking'
  } else if (status === 'listening') {
    headAnim = { rotate: 5, x: 0, y: 0, transition: { duration: 0.5 } }
    headKey = 'listening'
  } else {
    headAnim = IDLE_HEAD
    headKey = 'idle'
  }

  const gestureRoot = gesture ? GESTURE_ANIMS[gesture.name].root : undefined

  return (
    <motion.svg
      viewBox="0 0 420 560"
      className="h-full w-auto max-w-full select-none"
      data-avatar
      data-mood={mood}
      data-status={status}
      data-gesture={gesture?.name ?? ''}
      data-expression={expression ?? ''}
      data-speaking={speaking || undefined}
      aria-label="Animated assistant avatar"
      role="img"
    >
      <defs>
        <linearGradient id="headGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4f7fb" />
          <stop offset="100%" stopColor="#c9d4e3" />
        </linearGradient>
        <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e6ecf5" />
          <stop offset="100%" stopColor="#aebccf" />
        </linearGradient>
        <filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* mood aura */}
      <motion.ellipse
        cx={210}
        cy={295}
        rx={165}
        ry={195}
        initial={false}
        animate={{ fill: palette.aura, opacity: [0.28, 0.42, 0.28] }}
        transition={{
          fill: { duration: 1.2 },
          opacity: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
        }}
        style={{ filter: 'blur(38px)' }}
      />

      {/* lean-in wrapper (whole character) */}
      <motion.g
        key={gestureRoot && gesture ? `root-${gesture.id}` : 'root'}
        initial={false}
        animate={gestureRoot ?? { scale: 1, y: 0 }}
      >
        {/* breathing */}
        <motion.g initial={false} animate={BREATHING}>
          {/* torso */}
          <rect x={138} y={336} width={144} height={148} rx={58} fill="url(#bodyGrad)" />
          {/* neck */}
          <rect x={196} y={262} width={28} height={84} rx={12} fill="#c3cfdf" />
          {/* chest light */}
          <motion.circle
            cx={210}
            cy={398}
            r={15}
            initial={false}
            animate={{ fill: palette.accent, opacity: [0.75, 1, 0.75] }}
            transition={{
              fill: { duration: 1.2 },
              opacity: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
            }}
            filter="url(#softGlow)"
          />

          <Arm side="left" />
          <Arm side="right" />

          {/* head */}
          <motion.g key={headKey} initial={false} animate={headAnim}>
            <g transform="translate(0 22)">
            {/* antenna */}
            <rect x={207} y={62} width={6} height={40} rx={3} fill="#c3cfdf" />
            <motion.circle
              cx={210}
              cy={56}
              r={9}
              initial={false}
              animate={{ fill: palette.accent, opacity: [0.7, 1, 0.7] }}
              transition={{
                fill: { duration: 1.2 },
                opacity: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
              }}
              filter="url(#softGlow)"
            />
            {/* ear pods */}
            <circle cx={116} cy={184} r={14} fill="#c3cfdf" />
            <circle cx={304} cy={184} r={14} fill="#c3cfdf" />
            {/* head shell */}
            <rect x={118} y={96} width={184} height={176} rx={88} fill="url(#headGrad)" />
            {/* face panel */}
            <rect x={138} y={120} width={144} height={128} rx={54} fill="#0c1424" />
            <Face />
            </g>
          </motion.g>
        </motion.g>
      </motion.g>
    </motion.svg>
  )
}
