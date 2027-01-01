import * as T from 'three'
import { type Kit, bend } from './craft'

// Brush marks in the steel run along the edge, across the grain of the
// sharpening scratches. Use the same wear pattern in the hand and inventory.
let patina: T.Texture | undefined
function forge() {
  if (patina) return patina
  const page = document.createElement('canvas')
  const w = (page.width = 512),
    h = (page.height = 768)
  const c = page.getContext('2d')!
  let n = 43889
  const random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  const temper = c.createLinearGradient(0, 0, w, 0)
  for (const [u, color] of [
    [0, '#78716c'],
    [0.32, '#aca69e'],
    [0.71, '#8e8c87'],
    [0.853, '#6c6561'],
    [0.864, '#eae4d9'],
    [0.956, '#b4aa99'],
    [0.996, '#e7dece'],
    [1, '#fff9ea'],
  ] as const)
    temper.addColorStop(u, color)
  c.fillStyle = temper
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 15000; j++) {
    const x = random() * w,
      y = random() * h
    c.strokeStyle = j % 2 ? 'rgba(35,28,26,.26)' : 'rgba(255,250,229,.4)'
    c.lineWidth = 0.128 + random() * 0.661
    c.beginPath()
    c.moveTo(x, y)
    if (x < 441) c.lineTo(x - 14 * random(), y + 117 * random() ** 3)
    else c.lineTo(x + 68 * random(), y - 16 * random())
    c.stroke()
  }
  // Dried stains and thin chips are part of the blade, including across
  // the edge bevel. Their silhouette cannot protrude from the metal.
  for (let i = 0; i < 2724; i++) {
    const v = random(),
      u = random() ** 2
    const smear = 0.16 + 0.669 * Math.max(0, Math.sin(v * 4 - 0.349)) ** 3
    const x = w * (1 - u * (smear * 0.453 + 0.091 * random()))
    const y = (1 - v) * h
    const r = 0.421 + random() ** 3 * 6.79
    c.fillStyle = i % 3 ? 'rgba(55,8,4,.417)' : 'rgba(96,23,10,.523)'
    c.beginPath()
    c.ellipse(x, y, r * (0.6 + random()), r * (0.35 + 2 * random()), -0.59 + random() * 0.84, 0, Math.PI * 2)
    c.fill()
  }
  for (let j = 0; j < 280; j++) {
    c.strokeStyle = j % 3 ? '#49342c' : '#efe9d8'
    c.lineWidth = 0.351 + random() ** 5
    const y = random() * h
    c.beginPath()
    c.moveTo(w, y)
    c.lineTo(w - random() ** 4 * 11 - 2, y + 1.1)
    c.stroke()
  }
  patina = new T.CanvasTexture(page)
  patina.colorSpace = T.SRGBColorSpace
  patina.anisotropy = 4
  return patina
}

const { sin, PI } = Math
function shape(u: number, v: number, d: number, lift = 0): number[] {
  const width = 0.346 + 0.087 * sin(PI * v) + 0.014 * (1 - v)
  const foot = 0.605 - 0.016 * u - 0.275 * u ** 2.716 - 0.031 * Math.exp(-((u - 0.63) ** 2) * 104)
  const crown = 0.742 + 0.036 * u + 0.169 * u ** 2.232
  const edge = T.MathUtils.clamp((u - 0.862) / 0.138, 0, 1)
  const thickness = (0.052 - 0.027 * u) * (1 - 0.946 * edge)
  return [0.047 + u * width, T.MathUtils.lerp(foot, crown, v), d * (lift + thickness)]
}
export function axeblade(k: Kit, head: T.Group) {
  const metal = new T.MeshStandardMaterial({
    map: forge(),
    roughness: 0.358,
    metalness: 0.647,
    emissive: 0x0a0c0e,
  })
  const gold = k.mat(0xbf8739)
  const columns = [
    0, 0.03, 0.09, 0.19, 0.29, 0.41, 0.49, 0.54, 0.57, 0.603, 0.63, 0.661, 0.71, 0.762, 0.81, 0.846, 0.862,
    0.894, 0.925, 0.965, 1,
  ]
  const positions = [],
    uv = [],
    index = []
  for (const d of [-1, 1]) {
    for (let j = 0; j <= 42; j++) {
      const v = j / 42
      for (const [i, u] of columns.entries()) {
        const p = positions.length / 3
        positions.push(...shape(u, v, d))
        uv.push(u, v)
        if (!i || !j) continue
        const a = p - columns.length
        if (d > 0) index.push(a - 1, a, p, a - 1, p, p - 1)
        else index.push(a, a - 1, p, p, p - 1, a - 1)
      }
    }
    const path = (mirror: boolean) => {
      const pts = []
      for (let j = 0; j <= 42; j++) {
        const t = j / 42
        pts.push(shape(0.149 + 0.516 * t, 0.5 + (mirror ? 1 : -1) * (0.331 - 0.113 * sin(t * PI)), d, 0.0013))
      }
      return pts
    }
    for (const mirror of [true, false]) bend(head, gold, path(mirror), 0.0026, 23, 5)
    for (let j = 0; j < 4; j++) {
      const [x, y, z] = shape(0.263 + j * 0.101, 0.5, d, 0.0004)
      const rivet = k.mesh(head, k.orb, gold, x, y, z, 0.022, 0.022, 0.017)
      rivet.rotation.z = 0.51
    }
  }
  const side = positions.length / 6
  const join = (a: number, b: number) => index.push(a, a + side, b, b, a + side, b + side)
  for (let j = 0; j < 42; j++) {
    const a = (j + 1) * columns.length - 1
    join(a, a + columns.length)
  }
  for (let n = 1; n < columns.length; n++) {
    join(n - 1, n)
    join(side - n, side - n - 1)
  }
  const blade = new T.BufferGeometry()
  blade.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  blade.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  blade.setIndex(index)
  blade.computeVertexNormals()
  k.mesh(head, blade, metal, 0, 0, 0, 1, 1, 1)
}
