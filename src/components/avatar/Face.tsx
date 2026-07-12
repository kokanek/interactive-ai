import { motion } from 'motion/react'
import { useAvatar } from '../../state/avatarStore'
import {
  EXPRESSION_FACES,
  MOOD_BASELINE,
  MOUTHS,
  TALK_LOOP,
  type BrowPose,
} from './gestures'

const GLOW = '#dfe9ff'
const EYE_Y = 176
const EYE_L = 178
const EYE_R = 242
const BROW_Y = 148

const BROW_POSES: Record<
  BrowPose,
  { left: { y: number; rotate: number }; right: { y: number; rotate: number } }
> = {
  neutral: { left: { y: 0, rotate: 0 }, right: { y: 0, rotate: 0 } },
  raised: { left: { y: -7, rotate: 0 }, right: { y: -7, rotate: 0 } },
  // Inner ends up = sad; inner ends down = furrowed.
  sad: { left: { y: -1, rotate: -12 }, right: { y: -1, rotate: 12 } },
  furrow: { left: { y: 2, rotate: 10 }, right: { y: 2, rotate: -10 } },
  quirk: { left: { y: -8, rotate: -5 }, right: { y: 0, rotate: 0 } },
}

export default function Face() {
  const mood = useAvatar((s) => s.mood)
  const expression = useAvatar((s) => s.expression)
  const speaking = useAvatar((s) => s.speaking)
  const status = useAvatar((s) => s.status)

  const thinking = status === 'thinking'
  const face = EXPRESSION_FACES[expression ?? MOOD_BASELINE[mood]]
  const brow = BROW_POSES[thinking ? 'quirk' : face.brow]
  const gaze = thinking ? { x: -7, y: -8 } : { x: 0, y: 0 }

  const mouthShape = thinking ? MOUTHS.flat : MOUTHS[face.mouth]

  const eyeScale = (eye: 'left' | 'right') => {
    switch (face.eyes) {
      case 'wide':
        return { scaleX: 1.15, scaleY: 1.2 }
      case 'squint':
        return { scaleX: 1.05, scaleY: 0.55, y: 3 }
      case 'wink':
        return eye === 'right' ? { scaleX: 1.1, scaleY: 0.08, y: 6 } : { scaleX: 1, scaleY: 1 }
      default:
        return { scaleX: 1, scaleY: 1, y: 0 }
    }
  }

  return (
    <g filter="url(#softGlow)">
      {/* brows */}
      <motion.path
        d={`M ${EYE_L - 15} ${BROW_Y} Q ${EYE_L} ${BROW_Y - 6} ${EYE_L + 15} ${BROW_Y}`}
        stroke={GLOW}
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
        animate={brow.left}
      />
      <motion.path
        d={`M ${EYE_R - 15} ${BROW_Y} Q ${EYE_R} ${BROW_Y - 6} ${EYE_R + 15} ${BROW_Y}`}
        stroke={GLOW}
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
        animate={brow.right}
      />

      {/* eyes: gaze group > blink group > per-eye state */}
      <motion.g animate={gaze} transition={{ duration: 0.4 }}>
        <motion.g
          animate={{ scaleY: [1, 1, 0.05, 1] }}
          transition={{
            duration: 4.6,
            times: [0, 0.94, 0.97, 1],
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <motion.ellipse
            cx={EYE_L}
            cy={EYE_Y}
            rx={13}
            ry={17}
            fill={GLOW}
            animate={eyeScale('left')}
          />
          <motion.ellipse
            cx={EYE_R}
            cy={EYE_Y}
            rx={13}
            ry={17}
            fill={GLOW}
            animate={eyeScale('right')}
          />
        </motion.g>
      </motion.g>

      {/* blush */}
      <motion.circle cx={158} cy={207} r={11} fill="#f9a8d4" animate={{ opacity: face.blush }} />
      <motion.circle cx={262} cy={207} r={11} fill="#f9a8d4" animate={{ opacity: face.blush }} />

      {/* mouth — the talk cycle is a separate element animated with native
          SMIL: framer-motion writes transient d="undefined" frames when a
          path's d animation is remounted or switched between value kinds */}
      {speaking ? (
        <path key="mouth-talk" d={TALK_LOOP[0]} fill={GLOW}>
          <animate
            attributeName="d"
            values={TALK_LOOP.join(';')}
            dur="0.55s"
            repeatCount="indefinite"
          />
        </path>
      ) : (
        <motion.path
          key="mouth-still"
          d={mouthShape}
          fill={GLOW}
          initial={false}
          animate={{ d: mouthShape }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        />
      )}
    </g>
  )
}
