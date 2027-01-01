import * as T from 'three'
import { reuse } from './visit'
import { type Kit, seeded, tiling } from './craft'
import { land, crags } from './terrain'
import { column } from './stonework'
import { surfaceFinish } from './lighting'
const pi = Math.PI

// The opposing lunettes look east over the Frigid River and west into the
// forest. Smaller, tilted stones catch the light of the braziers. Compose
// both panels in metres so the courses can follow the water and the hills.
function colour(x: number, y: number, east: boolean) {
  const edge = Math.min(y - 1.414, 2.218 - Math.hypot(x, Math.max(0, y - 2.514)))
  const sky = east ? 0x267783 : 0x1b315c
  const ochre = 0xe59c3a,
    ivory = 0xffe5a8,
    ink = 0x182626,
    red = 0x963423
  if (edge < 0.059) return ochre
  if (edge < 0.106) return ink
  if (edge < 0.176) return Math.sin((Math.atan2(y - 2.514, x) + x * 0.136) * 51) > 0.0 ? red : ivory
  if (edge < 0.222) return ink
  const sunX = east ? -0.36 : 0.344,
    sunY = east ? 3.618 : 3.746
  let base = sky
  const u = x - sunX,
    v = y - sunY
  const angle = Math.atan2(v, u)
  const radius = Math.hypot(u, v)
  if (east) {
    base =
      radius < 0.354
        ? ivory
        : radius < 0.471
          ? ochre
          : radius < 0.525
            ? ink
            : Math.cos(angle * 22) > 0.22 && radius < 1.712
              ? radius < 1.031
                ? 0xd88a31
                : 0xa85728
              : 0x96351f
  } else {
    if (land(x * 13.81 + 44.5, y * 15.3) > 0.771) base = ivory
    if (radius < 0.537 && Math.hypot(u - 0.207, v - 0.105) > 0.494) base = ivory
    if (Math.abs(radius - 0.644) < 0.04) base = 0x41648d
  }
  const river = 0.151 * Math.sin(x * 4.98) + 0.056 * Math.cos(x * 11.12)
  if (east && y < 2.43 + river) {
    const crest = Math.sin(y * 34 - 5.3 * river + Math.sin(3 * x) * 0.74)
    if (crest > 0.641) return Math.abs(u) < 0.376 ? ivory : 0x85d4c5
    if (crest < -0.53) return ink
    return Math.abs(u) < 0.279 && Math.sin(12 * y) < -0.231 ? ochre : 0x166e78
  }
  const far = (east ? 2.93 : 3.27) + 0.47 * crags(x * 1.584 + 34.236, east ? 0.46 : 0.74)
  if (y < far) base = y > far - 0.083 ? 0xe1b976 : 0x6d6364
  const near = 2.459 + 0.414 * crags(x * 1.123, 0.934)
  if (y < near) base = y > near - 0.076 ? 0x97ada1 : 0x245854
  if (east) {
    if (Math.abs(x) > 1.062 && y > 2.268 && y < 2.499 + 0.907 * (Math.abs(x) - 1.026)) base = 0x374041
  } else {
    // Minute flares in the silhouette are individual boughs.
    for (const [xx, h] of [
      [-1.534, 3.384],
      [-1.302, 3.201],
      [-0.874, 3.714],
      [-0.54, 2.977],
      [1.378, 3.281],
      [1.106, 3.064],
      [0.746, 2.784],
    ]) {
      const d = h - y
      if (d > 0.0 && Math.abs(x - xx) < 0.184 * d + 0.044 * Math.sin(24 * d)) base = ink
    }
    if (y < 1.942 + 0.127 * Math.sin(3.112 * x)) base = 0x655432
  }
  return base
}

function stones(k: Kit, east: boolean) {
  const y0 = 1.412,
    pitch = 0.0481
  const { random } = seeded(k, east ? 7612 : 1216)
  const indices: number[] = [],
    xyz: number[] = [],
    tints: number[] = [],
    uv: number[] = []
  const ink = new T.Color()
  for (let j = 0; j < 69; j++)
    for (let i = -46; i <= 46; i++) {
      const x = (i + (j % 2) * 0.39 + 0.116 * Math.sin(0.253 * j)) * pitch
      const y = y0 + (j + 0.56) * pitch + 0.006 * Math.sin(x * 6 + j * 0.166)
      const edge = 2.218 - Math.hypot(x, Math.max(0, y - 2.514))
      if (edge < 0.013) continue
      const d = crags(x * 2.723 + (east ? 0 : 14.13), y * 2.113)
      if (d < -0.967 + random() * 0.136 || random() < 0.015) continue
      const tint = colour(x, y, east)
      ink.setHex(tint)
      const angle = (random() - 0.5) * 0.131 + 0.053 * Math.cos(x * 6 + j * 0.166)
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const slopeX = 0.094 * (random() - 0.5),
        slopeY = 0.178 * (random() - 0.5)
      const meter = 0.714 + 0.374 * random() + 0.073 * d
      const h = 0.022 + 0.006 * random() + 0.003 * d
      const w = 0.0217 + (random() - 0.5) * 0.002
      const start = xyz.length / 3
      for (const sign of [1, -1])
        for (const [x0, y1] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const size = sign > 0 ? w * 0.911 : w * 1.057
          const dx = (c * x0 - s * y1) * size,
            dz = (c * y1 + s * x0) * size
          xyz.push(x + dx, y + dz, sign > 0 ? h + dx * slopeX + dz * slopeY : 0.006)
          const f = sign > 0 ? meter : meter * 0.427
          tints.push(ink.r * f, ink.g * f, ink.b * f)
          uv.push((x + dx) * 0.46, (y + dz) * 0.396)
        }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
      for (let q = 0; q < 4; q++) {
        const a = start + q,
          b = start + ((q + 1) % 4)
        indices.push(a, a + 4, b + 4, a, b + 4, b)
      }
    }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
function panel(k: Kit, parent: T.Group, east: boolean) {
  const { mat, mesh } = k
  const g = reuse(k, east ? 'sun' : 'moon', () => stones(k, east))
  const surface = surfaceFinish(mat(0xfff9f1, 'marble_01'), 'wear')
  surface.vertexColors = true
  surface.metalness = 0.127
  surface.roughness = 0.381
  surface.normalScale.setScalar(0.267)
  mesh(parent, g, surface, 0, 0, 0.023, 1, 1, 1)
}

export function lunette(kit: Kit, side: T.Group, east: boolean) {
  const k = seeded(kit, east ? 7612 : 1216)
  const { box, group, mesh, mat } = k
  const setting = group(side, 0, 0, -5.746)
  const stone = tiling(mat(0x939083, 'worn_rock_natural_01'), 2.417, 1.482, 'erosion')
  const grit = tiling(mat(0x826e5b, 'worn_plaster_wall'), 2.483, 3.211, 'erosion')
  const metal = mat(0xbf8739)
  const recess = new T.Shape()
  recess.moveTo(-2.295, 1.358)
  recess.lineTo(2.295, 1.358)
  recess.lineTo(2.295, 2.514)
  recess.absarc(0, 2.514, 2.295, 0, pi)
  recess.closePath()
  mesh(setting, new T.ShapeGeometry(recess, 36), grit, 0, 0, 0.024, 1, 1, 1)
  panel(k, setting, east)
  for (const d of [-1, 1]) {
    const x = 2.432 * d
    box(setting, stone, x, 1.414, 0.059, 0.436, 2.828, 0.238)
    column(k, setting, x, 0.316, 0.157, 2.528, stone, metal)
    for (const h of [1.301, 2.461, 2.535]) box(setting, stone, x, h, 0.246, 0.479, 0.096, 0.583)
    for (const v of [2.218, 2.669]) box(setting, metal, d * v, 1.954, 0.426, 0.029, 1.173, 0.027)
  }
  for (const [r, width] of [
    [2.218, 0.019],
    [2.661, 0.026],
  ]) {
    const arc = new T.TorusGeometry(r, width, 8, 120, pi)
    mesh(setting, arc, metal, 0, 2.514, 0.456, 1, 1, 1)
  }
  box(setting, stone, 0, 1.366, 0.144, 4.811, 0.102, 0.443)
  box(setting, metal, 0, 1.417, 0.315, 4.413, 0.029, 0.084)
}
