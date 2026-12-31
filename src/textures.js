import * as THREE from 'three'

export function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d'), width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

const speckle = (ctx, width, height, count, color) => {
  ctx.fillStyle = color
  for (let i = 0; i < count; i += 1) {
    ctx.globalAlpha = Math.random() * 0.35
    ctx.fillRect(Math.random() * width, Math.random() * height, 1 + Math.random() * 3, 1 + Math.random() * 3)
  }
  ctx.globalAlpha = 1
}

export const leather = () =>
  canvasTexture(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#3d0f12'
    ctx.fillRect(0, 0, w, h)
    speckle(ctx, w, h, 9000, '#000')
    speckle(ctx, w, h, 2500, '#a8503a')
    ctx.strokeStyle = '#c99a3d'
    ctx.lineWidth = 8
    ctx.strokeRect(28, 28, w - 56, h - 56)
    ctx.lineWidth = 2
    ctx.strokeRect(48, 48, w - 96, h - 96)
  })

export const parchment = (withSigil) =>
  canvasTexture(512, 700, (ctx, w, h) => {
    const shade = ctx.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, 430)
    shade.addColorStop(0, '#e8d5a8')
    shade.addColorStop(1, '#8f6f3f')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
    speckle(ctx, w, h, 3500, '#5a3d1c')
    ctx.strokeStyle = ctx.fillStyle = '#3b1b0e'
    ctx.lineWidth = 3
    if (withSigil) {
      for (const radius of [170, 148, 62]) {
        ctx.beginPath()
        ctx.arc(w / 2, h / 2, radius, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.beginPath()
      for (let i = 0; i <= 7; i += 1) {
        const angle = ((i * 3) / 7) * Math.PI * 2 - Math.PI / 2
        ctx.lineTo(w / 2 + Math.cos(angle) * 146, h / 2 + Math.sin(angle) * 146)
      }
      ctx.stroke()
    }
    // invented runes: short random strokes on a grid
    for (let y = 60; y < h - 40; y += 34) {
      for (let x = 50; x < w - 50; x += 17) {
        const inSigil = withSigil && Math.hypot(x - w / 2, y - h / 2) < 190
        if (inSigil || Math.random() < 0.18) continue
        ctx.beginPath()
        ctx.moveTo(x + Math.random() * 10, y)
        ctx.lineTo(x + Math.random() * 10, y + 9)
        ctx.lineTo(x + Math.random() * 10, y + 18)
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
    }
  })

// Polished steel with a wavy temper line, mapped across the blade's width.
export const steel = () =>
  canvasTexture(128, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#8d99a8'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#eef4fb'
    ctx.beginPath()
    ctx.moveTo(w, 0)
    for (let y = 0; y <= h; y += 6) ctx.lineTo(w * 0.62 + Math.sin(y / 23) * 9 + Math.sin(y / 9) * 3, y)
    ctx.lineTo(w, h)
    ctx.fill()
    speckle(ctx, w, h, 1500, '#fff')
  })

export const wrap = () =>
  canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d9d2c0'
    ctx.fillRect(0, 0, w, h)
    speckle(ctx, w, h, 3000, '#6b6253')
    ctx.strokeStyle = '#0c1028'
    ctx.lineWidth = 34
    for (let y = -w; y < h + w; y += 64) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y + w / 2)
      ctx.moveTo(w, y)
      ctx.lineTo(0, y + w / 2)
      ctx.stroke()
    }
  })
