import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'

export default function TiltCard({ children, className = '', delay = 0 }) {
  const reduce = useReducedMotion()
  const rotateX = useSpring(useMotionValue(0))
  const rotateY = useSpring(useMotionValue(0))

  const tilt = (e) => {
    if (reduce || e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 12)
    rotateX.set(((e.clientY - box.top) / box.height - 0.5) * -12)
  }
  const reset = () => {
    rotateX.set(0)
    rotateY.set(0)
  }

  return (
    <motion.article
      className={`card ${className}`}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, delay }}
      onPointerMove={tilt}
      onPointerLeave={reset}
    >
      {children}
    </motion.article>
  )
}
