import * as T from 'three'
import { eased, type Kit } from './craft'
import { layer } from './inscription'

// The brass inventory survives the loss of the pictures. Number the
// exhibits around the walls, reserving the last label for the treasure.
const entries = [
  'A Turn in the Road',
  'Girl with a Candle',
  'The Surveyor',
  'Home from the Hunt',
  'Late Summer',
  'The First Snow',
  'A Bend in the River',
  'The Curator',
  'The North Wood',
  'The Light at Aragain',
]
export function caption(k: Kit, plaque: T.Group, index: number) {
  // A brushed finish keeps the engraved title legible in direct light.
  const brass = k.mat(0xbc8a46).clone()
  brass.roughness = 0.674
  brass.metalness = 0.56
  const dark = k.mat(0x34261d, 'rust_coarse_01')
  const wide = index === entries.length - 1
  const span = wide ? 0.919 : 0.714
  eased(plaque, dark, 0, 0, -0.006, span + 0.035, 0.181, 0.046, 0.006)
  eased(plaque, brass, 0, 0, 0.016, span, 0.152, 0.021, 0.005)
  for (const d of [-1, 1]) {
    k.mesh(plaque, k.orb, dark, d * (span * 0.5 - 0.035), 0, 0.029, 0.024, 0.024, 0.011)
    k.box(plaque, brass, d * (span * 0.5 - 0.035), 0, 0.035, 0.015, 0.002, 0.003).rotation.z = d * 0.83
  }
  layer(
    k,
    plaque,
    0,
    0,
    0.028,
    span - 0.113,
    0.132,
    (ctx, w, h) => {
      ctx.fillStyle = '#23150c'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.font = 'bold ' + h * 0.402 + 'px Georgia, serif'
      ctx.fillText(entries[index], w * 0.5, h * 0.306, w * 0.96)
      const y = h * 0.754
      const line = wide ? 'ARTIST UNKNOWN' : 'No. ' + String(index + 1).padStart(2, '0')
      ctx.font = 'bold ' + h * 0.205 + 'px Georgia, serif'
      ctx.fillText(line, w * 0.5, y, w * 0.423)
      const half = w * (wide ? 0.262 : 0.147)
      for (const d of [-1, 1]) ctx.fillRect(w * 0.5 + d * half, y, w * 0.142 * d, h * 0.017)
    },
    0.048,
  )
}

// Torn canvas still caught under the heads of the tacks. Each exposed
// edge is a separate, curling strip, with a different run of frayed yarn.
export function tatters(k: Kit, frame: T.Group, w: number, h: number, number: number) {
  let seed = 9623 + number * 103
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const linen = k.mat(0xcbac77, 'hessian_380').clone()
  linen.side = T.DoubleSide
  const rust = k.mat(0x654636, 'rust_coarse_01')
  const oak = k.mat(0xc69d71, 'medieval_wood')
  const halfW = 0.451 * w,
    halfH = 0.448 * h
  if (number % 3 !== 1) {
    for (const d of [-1, 1]) {
      k.box(frame, oak, d * (halfW - 0.009), 0, -0.008, 0.092, 2 * halfH + 0.103, 0.056)
      k.box(frame, oak, 0, d * (halfH - 0.009), -0.008, halfW * 2 - 0.113, 0.091, 0.056)
    }
  }
  for (let j = 0; j < 4; j++) {
    const edge = k.group(frame)
    edge.rotation.z = j * Math.PI * 0.5
    const x = j % 2 ? halfH : halfW,
      y = j % 2 ? halfW : halfH
    const count = Math.ceil(x * 36)
    const geo = new T.PlaneGeometry(1, 1, count, 4)
    const { position, uv } = geo.attributes
    const seedLen = 0.026 + random() * 0.041
    const tear = (random() - 0.5) * 1.2
    const long = j % 2 ? 0.113 : 0.238
    const longest = number % 3 === 2 ? 1.2 : 0.52
    for (let i = 0; i <= count; i++) {
      const t = (i / count) * 2 - 1
      const cut = Math.pow(Math.max(0, 1 - 3.6 * Math.abs(t - tear)), 1.41)
      const span = seedLen + 0.021 * random() + (long * cut + random() ** 7 * 0.117) * longest
      const curl = 0.007 + 0.031 * random() + 0.103 * longest * cut
      for (let n = 0; n <= 4; n++) {
        const index = i + n * (count + 1),
          f = n / 4
        position.setXYZ(
          index,
          t * x + 0.009 * f * Math.sin(i),
          y + 0.029 - span * f,
          0.022 + 0.004 * f + curl * f * f,
        )
        uv.setXY(index, t * x * 1.25, 1 - f * span * 1.26)
      }
      if (i % 7 === 3) {
        k.mesh(edge, k.orb, rust, t * x, y + 0.009, 0.034, 0.021, 0.021, 0.019)
      }
    }
    geo.computeVertexNormals()
    k.mesh(edge, geo, linen, 0, 0, 0, 1, 1, 1)
  }
}
