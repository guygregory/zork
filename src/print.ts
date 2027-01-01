import * as T from 'three'
import { reuse } from './visit'
import { type Kit, eased } from './craft'

// Original period lithograph used by the tour office. Repeated on the
// guidebook and matchbook so the small clickable objects echo the big sign.
export function damPrint(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  type: 'poster' | 'guide' | 'match' | 'schedule' = 'poster',
) {
  const map = reuse(k, 'lithograph/' + type, () => {
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 672
    const ctx = canvas.getContext('2d')!
    const sand = '#f2d8a9',
      rust = '#a33c20',
      ink = '#1b3838',
      slate = '#527475'
    const rect = (a: number, b: number, c: number, d: number, color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(a, b, c, d)
    }
    function poly(color: string, ...xy: number[]) {
      ctx.beginPath()
      for (let i = 0; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1])
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    }
    const label = (s: string, at: number, size: number, color: string, face = 'Georgia') => {
      ctx.font = 'bold ' + size + 'px ' + face
      ctx.textAlign = 'center'
      ctx.letterSpacing = '3px'
      ctx.fillStyle = color
      ctx.fillText(s, 240, at, 402)
    }
    rect(0, 0, 480, 672, sand)
    rect(16, 16, 448, 640, ink)
    rect(24, 24, 432, 624, sand)
    if (type === 'schedule') {
      label('F.C.D.   No. 3', 119, 72, ink)
      label('TOUR TIMES', 201, 49, rust)
      for (let i = 0; i < 6; i++) {
        rect(61, 243 + i * 58, 362, 3, ink)
        label(
          String(i + 8).padStart(2, '0') +
            '   •   00           ' +
            String(i + 8).padStart(2, '0') +
            '   •   30',
          282 + i * 58,
          36,
          ink,
        )
      }
    } else {
      rect(37, 37, 406, 473, rust)
      ctx.save()
      ctx.beginPath()
      ctx.rect(37, 37, 406, 473)
      ctx.clip()
      ctx.beginPath()
      ctx.arc(161, 237, 104, 0, Math.PI * 2)
      ctx.fillStyle = sand
      ctx.fill()
      poly('#744136', 21, 148, 94, 274, 161, 257, 195, 291, 312, 181, 477, 296, 488, 559, 12, 543)
      poly(ink, 10, 174, 86, 242, 131, 351, 332, 303, 404, 193, 484, 141, 481, 530, 17, 542)
      poly(slate, 15, 517, 84, 361, 318, 366, 471, 451, 471, 572)
      poly(sand, 72, 312, 438, 172, 434, 434, 108, 404)
      poly('#ba8b61', 137, 312, 445, 193, 445, 454, 166, 416)
      for (let i = 0; i < 6; i++) {
        const x = 101 + i * 53,
          y = 298 - i * 17
        const d = 17 + i * 4
        rect(x, y, d, 114 + i * 24, ink)
        poly(slate, x, y + 29, x + d - 3, y + 24, x + d - 6, 391, x - 27, 432, x - 44, 398)
        poly(sand, x - 12, y + 33, x - 4, y + 30, x + 10, 391, x - 42, 437, x - 54, 442, x - 18, 384)
        poly(ink, x - 6, y - 20, x + d + 2, y - 27, x + d + 6, y - 7, x - 6, y + 2)
      }
      for (let j = 0; j < 4; j++)
        poly(
          j % 2 ? slate : sand,
          29,
          423 + j * 31,
          156,
          407 + j * 31,
          274,
          429 + j * 31,
          451,
          416 + j * 31,
          448,
          444 + j * 31,
          19,
          457 + j * 31,
        )
      for (let i = 0; i < 6; i++) {
        const x = 408 + i * 11
        poly(ink, x, 315 + i * 10, x + 37, 539, x - 41, 550)
      }
      ctx.restore()
      if (type === 'match') {
        label('VISIT BEAUTIFUL', 110, 44, sand)
        label('FCD#3', 607, 83, ink)
      } else {
        label(type === 'guide' ? 'TOUR GUIDE' : 'VISIT  THE  FRIGID', 98, 34, sand)
        label('FLOOD CONTROL', 561, 49, ink)
        label('DAM  No. 3', 621, 62, rust)
      }
    }
    // Stippled print on yellowed stock. Use a local sequence to keep furniture
    // placement stable when the player picks up a book.
    let seed = 31
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    ctx.globalAlpha = 0.122
    for (let i = 0; i < 19273; i++)
      rect(random() * 480, random() * 672, 1 + random() * 4, 0.4 + random() * 2, i % 2 ? sand : ink)
    for (let i = 0; i < 13; i++) rect(0, random() * 672, 480, random() * 3, sand)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return map
  })
  const material = new T.MeshStandardMaterial({ map, roughness: 0.807 })
  const print = k.mesh(p, new T.PlaneGeometry(), material, x, y, z, w, h, 1)
  print.userData.localMap = true
  print.castShadow = false
  return print
}

export function literature(k: Kit, p: T.Group, id: number) {
  const { mat, box } = k
  const match = id === 17
  const w = match ? 0.148 : 0.276,
    d = match ? 0.193 : 0.406,
    h = match ? 0.031 : 0.046
  const binding = mat(match ? 0xb34121 : 0x1d403f)
  eased(p, binding, 0, h / 2, 0, w, h, d, 0.008)
  box(p, mat(0xcfb17e), 0.004, h * 0.49, 0, w - 0.003, h * 0.7, d - 0.004)
  const cover = damPrint(k, p, 0, h + 0.002, 0, w * 0.938, d * 0.959, match ? 'match' : 'guide')
  cover.rotation.x = -Math.PI * 0.5
  if (match) box(p, mat(0x4e2617), 0, h + 0.003, d * 0.381, w, 0.008, 0.029)
  p.rotation.y = match ? -0.211 : 0.137
}
