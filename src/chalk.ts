import * as T from 'three'
import { type Kit, bend, localLight, seeded } from './craft'
import { land, crags, shingle } from './terrain'
import { surfaceFinish } from './lighting'
import { rocks } from './geology'

// A single broken face continues around the lip and into the passage.
// The shore and the view from the boat share both fracture coordinates
// and grain scale. The opening is barely wide enough for an explorer.
const eased = T.MathUtils.smoothstep
function fault(k: Kit, gate: T.Group) {
  const cols = 178,
    rows = 71,
    stride = cols + 1
  const geometry = new T.PlaneGeometry(1, 1, cols, rows)
  const { position: p, uv } = geometry.attributes
  const tint = new Float32Array(3 * p.count)
  for (let i = 0; i <= cols; i++) {
    const a = (i / cols - 0.5) * (Math.PI + 2.136) + Math.PI * 0.5
    const u = Math.cos(a),
      v = Math.sin(a)
    const edge = 0.671 + 0.137 * land(2.14 * u, v * 3.627) + 0.061 * land(u * 7.93, v * 16.24)
    const neck = edge + 0.271 * eased(1 - v, 0, 0.647)
    const top = 0.621 + v * 2.261 + 0.126 * land(u * 3.617, v * 2.311)
    for (let j = 0; j <= rows; j++) {
      const idx = i + stride * j
      const t = (j - 16) / (rows - 16)
      const out = Math.max(t, 0),
        depth = Math.min(t, 0)
      const apron = out * (0.367 + 0.633 * out)
      const shoulder = eased(out, 0, 0.376)
      const radius = neck + apron * 6.714 + 0.087 * depth
      const baseX = u * radius
      const baseY = top + v * apron * 6.631
      const x = baseX + 0.19 * baseY - 0.141 * land(baseY * 0.931, baseX) - 0.101 + 0.271 * depth
      const y = baseY - 0.063 * x + 0.113 * shoulder * land(x * 0.486, baseY * 0.711)
      // Old beds are close to horizontal. A later set of steep joints
      // cuts across them. Recess the seam and expose a warmer fresh edge.
      const bed =
        y * 1.277 + 0.143 * x + 0.143 * land(x * 0.786, y * 0.73) + 0.068 * land(x * 2.34, y * 1.619)
      const joint =
        x * 0.649 - y * 0.233 + 0.217 * land(x * 0.749, y * 0.611) + 0.038 * land(x * 3.41, y * 2.74)
      const seam = 1 - eased(Math.abs(bed - Math.round(bed)), 0.022, 0.133)
      const split = 1 - eased(Math.abs(joint - Math.round(joint)), 0.019, 0.128)
      const worn = crags(x * 0.8, y * 0.63)
      const stain = land(x * 0.43, y * 0.184) + land(x * 1.91, y * 0.712) * 0.357
      const fissure = (1 - 0.409 * seam) * (1 - 0.441 * split)
      const flank = eased(out, 0.147, 0.81)
      const z =
        1.142 +
        depth * 3.331 -
        2.21 * flank -
        0.396 * out +
        0.59 * worn +
        0.113 * land(x * 3.896, y * 6.23) -
        0.204 * seam -
        0.198 * split +
        0.216 * stain +
        0.173 * Math.sin(x * 2.831 + 1.623 * y)
      const bendIn = 1 - eased(Math.abs(t), 0, 0.174)
      p.setXYZ(
        idx,
        x + u * 0.11 * land(t * 11.74, a * 2.13) * bendIn,
        y + 0.047 * land(t * 17.42, a * 4.192) * bendIn,
        z,
      )
      uv.setXY(idx, (x + 0.42 * z * u) / 3.481, (y + 0.31 * z * v) / 3.718)
      const green = (1 - eased(y, 0.02, 2.165)) * eased(stain, 0.048, 0.421)
      const damp = (1 - eased(y, 0.034, 0.753)) * 0.33 + 0.32 * green
      const lime =
        (1 - damp) *
        fissure *
        (0.78 + 0.256 * worn + 0.176 * eased(z, -0.519, 0.784)) *
        (0.636 + 0.362 * eased(t, -0.651, 0))
      tint[3 * idx] = lime * (1.083 - 0.511 * green + 0.173 * seam)
      tint[3 * idx + 1] = lime * (1.064 - 0.113 * green)
      tint[3 * idx + 2] = lime * (1.012 - 0.148 * seam - 0.398 * green)
    }
  }
  geometry.setAttribute('color', new T.BufferAttribute(tint, 3))
  geometry.computeVertexNormals()
  geometry.userData.ledge = true
  const chalk = surfaceFinish(k.mat(0xfff5e4, 'marble_cliff_04'), 'erosion')
  chalk.vertexColors = true
  chalk.color.multiplyScalar(1.338)
  chalk.side = T.DoubleSide
  chalk.normalScale.setScalar(0.746)
  k.mesh(gate, geometry, chalk, 0, 0, 0, 1, 1, 1)
}

export function whiteFault(
  kit: Kit,
  gate: T.Group,
  ground: (u: number, v: number) => number,
  remote: boolean,
) {
  const k = seeded(kit, 184042)
  const { random, mat, place, mesh } = k
  const floor = (x: number, z: number) => ground(gate.position.x + z, gate.position.z - x)
  fault(k, gate)
  localLight(gate, 0.084, 1.522, -0.861, 0x75becd, 6.644, 5.079)
  const stone = surfaceFinish(mat(0xead9bb, 'marble_cliff_02', 0.89), 'erosion')
  const wet = surfaceFinish(mat(0x748585, 'rock_boulder_cracked'), 'wear')
  const bark = mat(0x715536, 'jolcham_oak_bark_01')
  for (const d of [-1, 1]) {
    // Scree fans accumulate at the foot of the face. Keep the water-worn
    // path to the passage clear and the roots embedded on the high side.
    for (let i = 0; i < 61; i++) {
      const z = 1.071 + random() ** 2 * 1.914
      const x = d * (0.924 + (z - 1.071) * 0.222 + 2.765 * random() ** 1.17)
      const w =
        (0.131 + 0.939 * random() ** 3) *
        (1 - eased(z, 0.795, 3.937)) *
        (0.561 + 0.471 * eased(Math.abs(x), 0.967, 2.713))
      const upper = floor(x, z)
      const r = mesh(
        gate,
        rocks[i % 5],
        i % 4 ? stone : wet,
        x,
        upper + 0.121 * w,
        z,
        w * 1.522,
        w * 0.769,
        w * 1.216,
      )
      r.rotation.set(0.165 * random(), i * 3.32, 0.61 * random() - 0.36)
    }
    for (let i = 0; i < 4; i++) {
      const x = d * (1.371 + 0.688 * i),
        z = 1.571 + random() * 0.392
      const y = floor(x, z)
      place(gate, 'fern_02', x, y - 0.088, z, 0.693 + random() * 0.886, d * i * 0.722, 'max', i)
      if (i % 2 === 0) place(gate, 'moss_01', x, y - 0.046, z + 0.084, 1.287, d * 0.273, 'max')
    }
    for (let j = 0; j < 13; j++) {
      const x = d * (0.277 + 0.391 * random()) + 0.227
      const y = 2.416 + 0.292 * random()
      const z = 0.914 + random() * 0.341
      const h = 0.096 + 0.927 * random() ** 2
      const root = bend(
        gate,
        bark,
        [
          [x + d * 0.446, y + 1.355, z - 0.734],
          [x + 0.14 * d, y + 0.616, z - 0.145],
          [x, y + 0.145, z + 0.031],
          [x - 0.024 * d, y - 0.61 * h, z + 0.091],
          [x - 0.062 * d, y - h, z + 0.051],
        ],
        0.003 + random() * 0.014,
        12,
        5,
      )
      root.rotation.z = d * 0.019
    }
  }
  if (remote) return
  place(gate, 'dry_branches_medium_01', 1.47, floor(1.47, 2.417) - 0.067, 2.417, 1.318, 2.061, 'max')
  shingle(
    k,
    gate,
    floor,
    () => {
      const x = (random() - 0.5) * 7.18
      return [x + Math.sign(x) * 0.474, random() * 3.42 + 1.125]
    },
    287,
    0.77,
    true,
  )
}
