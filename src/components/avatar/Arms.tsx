import { motion, type TargetAndTransition } from 'motion/react'
import type { Gesture } from '../../lib/cues'
import { useAvatar } from '../../state/avatarStore'
import { GESTURE_ANIMS, THINK_HOLD, restSway } from './gestures'

const SHOULDER_Y = 350
const ARM_LENGTH = 98

const RETURN_TO_REST: TargetAndTransition = {
  rotate: 0,
  x: 0,
  y: 0,
  transition: { duration: 0.4, ease: 'easeOut' },
}

export function Arm({ side }: { side: 'left' | 'right' }) {
  const gesture = useAvatar((s) => s.gesture)
  const status = useAvatar((s) => s.status)

  const sx = side === 'right' ? 281 : 139
  const handY = SHOULDER_Y + ARM_LENGTH

  const gestureAnim = gesture ? GESTURE_ANIMS[gesture.name][side] : undefined
  const thinkingHold = !gesture && status === 'thinking' && side === 'right'

  let animate: TargetAndTransition
  let key: string
  if (gestureAnim && gesture) {
    animate = gestureAnim
    key = `${gesture.name}-${gesture.id}`
  } else if (thinkingHold) {
    animate = THINK_HOLD
    key = 'think-hold'
  } else if (gesture) {
    // The other arm sits still while its sibling performs.
    animate = RETURN_TO_REST
    key = 'still'
  } else {
    animate = restSway(side)
    key = 'rest'
  }

  return (
    <motion.g key={key} initial={false} animate={animate}>
      {/* Invisible balancing rect: motion rotates SVG elements around the
          center of their bounding box (fill-box), so this pins that center
          exactly on the shoulder joint regardless of hand accessories. */}
      <rect x={sx - 30} y={SHOULDER_Y - 145} width={60} height={290} fill="none" />
      <rect
        x={sx - 13}
        y={SHOULDER_Y - 10}
        width={26}
        height={ARM_LENGTH + 4}
        rx={13}
        fill="#cdd8e8"
      />
      <circle cx={sx} cy={handY} r={16} fill="#e8eef7" />
      {side === 'right' && gesture && (
        <HandAccessory gesture={gesture.name} x={sx} y={handY} />
      )}
    </motion.g>
  )
}

/** Fingers/thumb overlays drawn on the right hand for specific gestures. */
function HandAccessory({ gesture, x, y }: { gesture: Gesture; x: number; y: number }) {
  const fade: TargetAndTransition = {
    opacity: [0, 1, 1, 0],
    transition: { duration: 1.2, times: [0, 0.15, 0.85, 1] },
  }
  const finger = (fx: number, tilt: number, len = 20) => (
    <rect
      key={`${fx}-${tilt}`}
      x={fx - 3.5}
      y={y + 8}
      width={7}
      height={len}
      rx={3.5}
      fill="#e8eef7"
      transform={`rotate(${tilt} ${fx} ${y + 8})`}
    />
  )

  switch (gesture) {
    case 'thumbs-up':
      return (
        <motion.g initial={false} animate={fade}>
          <rect x={x + 6} y={y - 8} width={20} height={10} rx={5} fill="#e8eef7" />
        </motion.g>
      )
    case 'point':
      return <motion.g initial={false} animate={fade}>{finger(x, 0, 26)}</motion.g>
    case 'count-one':
      return <motion.g initial={false} animate={fade}>{finger(x, 0)}</motion.g>
    case 'count-two':
      return (
        <motion.g initial={false} animate={fade}>
          {finger(x - 6, 8)}
          {finger(x + 6, -8)}
        </motion.g>
      )
    case 'count-three':
      return (
        <motion.g initial={false} animate={fade}>
          {finger(x - 9, 14)}
          {finger(x, 0)}
          {finger(x + 9, -14)}
        </motion.g>
      )
    default:
      return null
  }
}
