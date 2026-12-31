import { useEffect, useRef } from 'react'

const COLORS = ['#e9b7d0', '#d98bb0', '#f3d3e0']

export default function Embers() {
  const ref = useRef(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const mouse = { x: -999, y: -999 }
    let frame

    const resize = () => {
      canvas.width = innerWidth
      canvas.height = innerHeight
    }
    const move = (e) => Object.assign(mouse, { x: e.clientX, y: e.clientY })
    resize()
    addEventListener('resize', resize)
    addEventListener('pointermove', move)

    const petals = Array.from({ length: Math.min(45, innerWidth / 26) }, (_, i) => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      size: 2 + Math.random() * 5,
      speed: 0.3 + Math.random() * 1.1,
      turn: Math.random() * Math.PI * 2,
      color: COLORS[i % COLORS.length],
    }))

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const p of petals) {
        p.turn += 0.02
        p.y += p.speed
        p.x += Math.sin(p.turn) * 0.8
        const dx = p.x - mouse.x
        const dy = p.y - mouse.y
        const distance = Math.hypot(dx, dy)
        if (distance < 120 && distance > 0) {
          p.x += (dx / distance) * 3
          p.y += (dy / distance) * 3
        }
        if (p.y > canvas.height + 10) Object.assign(p, { y: -10, x: Math.random() * canvas.width })
        ctx.beginPath()
        // a petal: two curves meeting at a point, narrowing as it tumbles
        const cos = Math.cos(p.turn) * p.size * 1.6
        const sin = Math.sin(p.turn) * p.size * 1.6
        const bend = 0.35 + 0.3 * Math.sin(p.turn * 1.7)
        ctx.moveTo(p.x - cos, p.y - sin)
        ctx.quadraticCurveTo(p.x - sin * bend * 2, p.y + cos * bend * 2, p.x + cos, p.y + sin)
        ctx.quadraticCurveTo(p.x + sin * bend, p.y - cos * bend, p.x - cos, p.y - sin)
        ctx.fillStyle = p.color
        ctx.globalAlpha = 0.7
        ctx.fill()
      }
      frame = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('resize', resize)
      removeEventListener('pointermove', move)
    }
  }, [])

  return <canvas ref={ref} className="embers" aria-hidden="true" />
}
