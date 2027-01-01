import * as T from 'three'
import type { Kit } from './craft'
import { crags, land } from './terrain'
import { surfaceFinish } from './lighting'

type Wall = {
  side: number
  edge: (z: number) => number
  crown: (z: number) => number
  foot: number
  from: number
  to: number
  scale: number
  pale?: boolean
  bank?: boolean
  ledges?: (z: number, h: number) => number
}

// Two independent slopes for bedding and joint fractures. A band of rock
// steps back at each edge, leaving a narrow ledge below the next stratum.
export function bluff(k: Kit, parent: T.Object3D, o: Wall) {
  const { side, edge, crown, foot, from, to, scale, pale } = o
  const length = to - from
  const nx = o.ledges ? 452 : Math.max(82, Math.min(272, Math.round((length * 4.1) / scale))),
    ny = o.ledges ? 129 : 94
  const geo = new T.PlaneGeometry(1, 1, nx, ny + 4)
  const { position: pos, uv } = geo.attributes
  const tint = new Float32Array(pos.count * 3)
  for (let i = 0; i <= nx; i++) {
    const v = i / nx
    const z0 = from + v * length
    const s = z0 / scale
    const high = crown(z0)
    const x0 = edge(z0)
    const joint = land(0.677 * s, 6.29) * 0.353 + land(0.12 * s, 0.273) * 0.58
    for (let j = 0; j <= ny + 4; j++) {
      const shelf = Math.max(0, j - ny)
      const q = Math.min(1, j / ny)
      const cap = shelf > 0 ? 0.213 * crags(s * 1.042, 0.963 * shelf) * Math.min(1, shelf) : 0
      const y = foot + (high - foot) * q - (shelf * 0.081 + cap) * scale
      const h = y / scale
      const layer = h * 0.684 + 0.073 * s + 0.084 * Math.sin(s * 1.39) + 0.268 * land(s * 0.23, h * 0.162)
      const fault = layer - Math.floor(layer)
      const cave = 1 - Math.exp(-384 * (fault - 0.11) ** 2)
      const lift = crags(s * 0.346, h * 0.166)
      const grit = crags(s * 0.936, h * 0.949)
      const r = joint - 0.223 * cave + 0.136 * Math.floor(3.13 * lift) + 0.377 * lift + 0.124 * grit
      const dz = land(s * 1.728, h * 1.331) * 0.097
      const dy = 0.121 * land(0.277 * s, h * 0.71) + 0.074 * grit
      const fracture = r - 2.681 * (1 - q) ** 7
      // Keep navigable shorelines free of low overhangs, even below
      // unusually high cliffs where the first few layers are very deep.
      const toe = o.bank
        ? T.MathUtils.lerp(0.284 * Math.tanh(fracture), fracture, T.MathUtils.smoothstep(y, 2, 11))
        : fracture
      const ledge = (o.ledges?.(z0, y) ?? 0) * (1 - 0.68 * T.MathUtils.smoothstep(q, 0.914, 1))
      const x = x0 + ((toe + shelf * 1.168) * scale - ledge) * side
      const z = z0 + scale * dz
      const index = j * (nx + 1) + i
      pos.setXYZ(index, x, y + dy * scale, z)
      uv.setXY(index, z / (scale * 5.694), y / (scale * 5.832) + shelf * 0.21)
      const shadow =
        (0.762 + 0.187 * cave - 0.181 * lift + 0.132 * grit) *
        (0.671 + 0.364 * q + 0.117 * land(s * 0.138, h * 0.178))
      const oxide = (0.21 + 0.26 * land(s * 0.097, h * 0.167)) * (0.26 + land(s * 0.419, 2.62))
      // The loop follows columns of rock. PlaneGeometry stores rows.
      const crownLight = shadow * (1 + cap * 0.324) * Math.max(0.51, 1 + 0.132 * ledge)
      tint[3 * index] = crownLight
      tint[3 * index + 1] = crownLight * (0.982 - 0.241 * oxide)
      tint[3 * index + 2] = crownLight * (0.984 - 0.493 * oxide)
    }
  }
  const indices = geo.index!
  if (side > 0)
    for (let j = 0; j < indices.count; j += 3) {
      const b = indices.getX(j + 1)
      indices.setX(j + 1, indices.getX(j + 2))
      indices.setX(j + 2, b)
    }
  geo.setAttribute('color', new T.BufferAttribute(tint, 3))
  geo.computeVertexNormals()
  const m = surfaceFinish(
    k.mat(
      pale ? 0xfff4d8 : o.ledges ? 0xb18768 : 0xd4ad82,
      pale || o.ledges ? 'marble_cliff_04' : 'rock_face_03',
    ),
    'erosion',
  )
  m.color.multiplyScalar(pale ? 1.174 : 0.946)
  m.vertexColors = true
  m.userData.outcrop = true
  m.side = T.DoubleSide
  m.normalScale.setScalar(0.817)
  return k.mesh(parent, geo, m, 0, 0, 0, 1, 1, 1)
}
