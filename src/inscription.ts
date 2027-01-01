import * as T from 'three'
import type { Kit } from './craft'

type Brush = CanvasRenderingContext2D

// These lettering layers use the same light and fog as their backing surfaces.
// Pitting, rubbed-off paint and chips have a physical size on the mesh.
export function layer(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  painter: (ctx: Brush, width: number, height: number) => void,
  aged = 0.74,
) {
  const canvas = document.createElement('canvas')
  const width = (canvas.width = Math.min(1536, Math.max(256, Math.ceil(w * 344))))
  const height = (canvas.height = Math.min(1536, Math.max(128, Math.ceil(h * 344))))
  const ctx = canvas.getContext('2d')!
  painter(ctx, width, height)
  const bitmap = new T.CanvasTexture(canvas)
  bitmap.colorSpace = T.SRGBColorSpace
  bitmap.anisotropy = 8
  const surface = new T.MeshStandardMaterial({
    map: bitmap,
    roughness: 0.697,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.023,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  surface.userData.print = aged
  const mesh = k.mesh(p, new T.PlaneGeometry(), surface, x, y, z, w, h, 1)
  mesh.userData.localMap = true
  mesh.castShadow = false
  return mesh
}

// Enamel notices, text in stone and stencilled room numbers.
export function lettering(
  k: Kit,
  p: T.Object3D,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  type: 'enamel' | 'gold' | 'paint' | 'cut' | 'oxide' = 'enamel',
) {
  return layer(
    k,
    p,
    x,
    y,
    z,
    w,
    h,
    (ctx, W, H) => {
      const inset = H * 0.061
      if (type === 'enamel') {
        ctx.fillStyle = '#18312e'
        ctx.fillRect(0, 0, W, H)
        ctx.lineWidth = H * 0.022
        ctx.strokeStyle = '#b19a66'
        ctx.strokeRect(inset, inset, W - inset * 2, H - 2 * inset)
      }
      const lines = text.split('\n')
      const height = (H * (type === 'enamel' ? 0.533 : 0.822)) / lines.length
      ctx.font =
        type === 'paint' || type === 'oxide'
          ? '900 ' + height + 'px Arial'
          : '600 ' + height + 'px Georgia,serif'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.letterSpacing = Math.max(1, height * 0.075) + 'px'
      const lineHeight = (H * 0.95) / lines.length
      lines.forEach((line, i) => {
        const cy = (i - (lines.length - 1) * 0.5) * lineHeight + H * 0.527
        if (type === 'cut') {
          ctx.fillStyle = '#f5e6c3'
          ctx.fillText(line, W * 0.5 + height * 0.023, cy + height * 0.031, W * 0.902)
        }
        ctx.fillStyle = '#0f110d'
        ctx.fillText(line, W * 0.5 - 0.994, cy - 1.616, W * 0.902)
        ctx.fillStyle =
          type === 'paint' ? '#ded5a1' : type === 'oxide' ? '#962512' : type === 'cut' ? '#211b15' : '#efd08c'
        ctx.fillText(line, W * 0.5, cy, W * 0.902)
      })
    },
    type === 'enamel' ? 0.327 : type === 'cut' ? 0.419 : 0.742,
  )
}

export function splatter(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: string,
  drip = false,
) {
  const { random } = k
  return layer(
    k,
    p,
    x,
    y,
    z,
    w,
    h,
    (ctx, W, H) => {
      ctx.fillStyle = color
      const dot = (x: number, y: number, size: number, ratio: number) => {
        ctx.beginPath()
        ctx.ellipse(x * W, y * H, size * W, size * ratio * H, 0.051, 0, Math.PI * 2)
        ctx.fill()
      }
      // Broad footprints break up into capillaries and satellite droplets.
      for (let j = 0; j < 8; j++) {
        const cx = 0.17 + 0.63 * random(),
          cy = 0.213 + 0.243 * random()
        const s = 0.018 + 0.069 * random()
        for (let i = 0; i < 127; i++) {
          const angle = random() * Math.PI * 2
          const d = s * (random() ** 2 * 4 + 0.197)
          dot(
            cx + d * Math.cos(angle),
            cy + 0.798 * d * Math.sin(angle),
            0.003 + s * random() ** 3 * 0.54 * (1 - Math.min(1, d / (2 * s))),
            0.39 + random() * 1.16,
          )
        }
        if (drip) {
          for (let i = 0; i < 6; i++) {
            const x = cx + (random() - 0.5) * s * 1.27,
              h = 0.034 + 0.426 * random() ** 3
            const u = 0.001 + random() ** 3 * 0.004
            ctx.fillRect(x * W, cy * H, u * W, h * H)
            dot(x + u * 0.5, cy + h, u, 1.6)
          }
        }
      }
    },
    0.731,
  )
}

// A small alphabet of carved strokes. The central tablet has a stepped
// border and a defaced band, as described in the Engravings Cave.
export function inscription(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  variant: 'ritual' | 'damaged' | 'tomb' | 'seal' = 'ritual',
) {
  const { random } = k
  return layer(
    k,
    p,
    x,
    y,
    z,
    w,
    h,
    (ctx, W, H) => {
      const red = variant === 'tomb'
      const ink = red ? '#183653' : variant === 'seal' ? '#c59f63' : '#281d17'
      const bright = red ? '#c26922' : '#c7aa72'
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.strokeStyle = ink
      ctx.lineWidth = H * 0.012
      ctx.strokeRect(W * 0.013, H * 0.018, W * 0.974, H * 0.964)
      ctx.strokeStyle = bright
      ctx.lineWidth = H * 0.004
      ctx.strokeRect(W * 0.021, H * 0.029, W * 0.958, H * 0.942)
      const line = (v: number[]) => {
        ctx.beginPath()
        ctx.moveTo(v[0], v[1])
        for (let j = 2; j < v.length; j += 2) ctx.lineTo(v[j], v[j + 1])
        ctx.stroke()
      }
      const disc = (x: number, y: number, r: number) => {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      const nx = variant === 'seal' ? 1 : Math.max(2, Math.round(w / 0.21))
      const ny = variant === 'seal' ? 1 : Math.max(1, Math.round(h / (variant === 'tomb' ? 0.369 : 0.283)))
      const sx = (W * 0.898) / nx,
        sy = (H * 0.867) / ny
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          ctx.save()
          ctx.translate(W * 0.051 + (i + 0.5) * sx, H * 0.067 + (j + 0.5) * sy)
          ctx.scale(sx * 0.041, sy * 0.037)
          const choice = variant === 'seal' ? 0 : Math.floor(14 * random())
          for (let a = 0; a < 2; a++) {
            ctx.strokeStyle = a ? (red && (i + j) % 3 === 0 ? '#9a2917' : ink) : bright
            ctx.lineWidth = a ? 1.316 : 2.16
            switch (choice) {
              case 0:
                disc(0, 0, 5.5)
                line([-11, 0, -5, -5, 0, -7, 7, -5, 11, 0, 5, 6, 0, 7, -5, 5, -11, 0])
                line([-4, 6, 0, 11, 4, 6])
                disc(0, 0, 1)
                break
              case 1:
                disc(0, -5, 3.9)
                line([-8, -1, 8, -1])
                line([0, -1, 0, 9])
                break
              case 2:
                line([-7, 9, -7, -9, 6, -9, 0, -2, -7, 0, 7, 9])
                break
              case 3:
                line([-6, -10, -6, 10, 7, 3, -6, 1, 6, -5, -6, -9])
                break
              case 4:
                line([-8, -4, 1, -9, 7, -4, 4, 3, -4, 4, -4, 10, 7, 10])
                disc(0, -3, 1)
                break
              case 5:
                line([-7, -8, 6, 0, -7, 9])
                line([4, -8, 4, 8])
                break
              case 6:
                line([-9, -8, 7, -4, 2, 0, 3, 9, -5, 9])
                line([-9, 3, -7, -5])
                break
              case 7:
                line([-6, 9, 1, -11, 6, 9])
                line([-7, -3, 8, -3])
                disc(-1, 6, 1.6)
                break
              case 8:
                line([-9, 9, 0, -9, 8, 9, -9, 9])
                line([-4, 8, 0, 1, 4, 8])
                break
              case 9:
                line([-7, -9, 7, -9, -6, 7])
                line([-7, 0, 7, 0, -3, 10])
                break
              case 10:
                line([-8, -9, 0, -2, 7, -8])
                line([0, -2, 0, 10])
                line([-6, 4, 7, 3])
                break
              case 11:
                line([-8, -2, 1, -9, 6, 3, 0, 9, -6, 4])
                disc(0, -1, 1.9)
                break
              case 12:
                disc(-2, -6, 3.7)
                line([-2, -3, -7, 9, 0, 7, 5, 10, 6, -3])
                break
              default:
                line([-9, 8, 5, 1, 0, -8, 9, -8])
                line([-8, 4, -7, -10, 0, -8])
            }
            ctx.translate(-0.592, -0.534)
          }
          ctx.restore()
        }
      if (variant === 'damaged') {
        ctx.globalCompositeOperation = 'destination-out'
        for (let i = 0; i < 116; i++) {
          const cx = W * (0.237 + 0.485 * random()),
            cy = H * (0.377 + 0.223 * random())
          ctx.lineWidth = H * (0.018 + 0.027 * random())
          line([cx, cy, cx - 0.19 * W, cy + 0.102 * H])
        }
      }
    },
    variant === 'damaged' ? 0.98 : 0.693,
  )
}
