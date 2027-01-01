import type * as T from 'three'
import { type Kit, bend, ember, localLight, seeded } from './craft'
import { rocks } from './geology'

// Extend a drift past the last roof bar. The offset far end keeps its cap
// out of sight, including in the wet-floor camera below the sleepers.
export function heading(
  kit: Kit,
  gate: T.Group,
  id: number,
  bearing: number,
  length: number,
  r: number,
  top: number,
) {
  const k = seeded(kit, id * 751 + bearing)
  const { mat, box, group, mesh, cyl, random } = k
  const g = group(gate, 0, 0, -length)
  const coal = mat(0x705d4c, 'dark_rock_02')
  const dirt = mat(0x766756, 'rocky_terrain_02')
  const oak = mat(0x956243, 'medieval_wood')
  const iron = mat(0x6e6452, 'rust_coarse_01')
  const side = random() > 0.51 ? 1 : -1
  const mine =
    [188, 171, 72, 173, 90, 112, 3, 156].includes(id) ||
    (id === 245 && bearing === 6) ||
    (id === 89 && bearing === 0)
  const bendAt = 1.344 + 0.806 * random()
  const offset = (v: number) => side * Math.max(0, v - bendAt) ** 2 * 0.296
  for (let i = 0; i < 7; i++) {
    const v = i * 0.817 + 0.189,
      x = offset(v)
    const path = group(g, x, 0, -v)
    path.rotation.y = -Math.atan(side * Math.max(0, v - bendAt) * 0.592)
    const run = 1.112 + Math.abs(x) * 0.251
    box(path, dirt, 0, -0.149, 0, 2 * r + 0.446, 0.241, run)
    box(path, coal, 0, top + 0.346, 0, 2 * r + 0.537, 0.615, run + 0.413)
    for (const d of [-1, 1]) {
      box(path, coal, (r + 0.232) * d, top * 0.497, 0, 0.49, top + 0.267, run + 0.547)
      for (let j = 0; j < 3; j++) {
        const w = 0.376 + 0.633 * random()
        const b = mesh(
          path,
          rocks[(j + i) % 5],
          coal,
          (r + 0.213) * d,
          0.207 + j * top * 0.414,
          0.178 * random(),
          w,
          w * 2.114,
          w * 1.83,
        )
        b.rotation.set(random() * 0.11, random(), random() * 0.268)
      }
    }
    if (i % 2 === 0) {
      box(path, oak, 0, top - 0.091, 0, 2.13 * r, 0.194, 0.245)
      for (const d of [-1, 1]) {
        const x = d * (r - 0.109)
        box(path, oak, x, top * 0.476, 0, 0.193, top, 0.197).rotation.z = -d * 0.018
        box(path, iron, x, top - 0.241, 0, 0.215, 0.154, 0.213)
        box(path, oak, x * 0.783, top - 0.397, 0, 0.11, 0.716, 0.147).rotation.z = d * 0.712
      }
    }
    if (mine) {
      for (const d of [-1, 1]) {
        box(path, iron, d * 0.536, 0.126, 0, 0.068, 0.126, run)
        box(path, oak, 0, 0.003, d * 0.194, r * 1.294, 0.121, 0.176)
      }
    }
    if (i === 6) box(path, mat(0x050708, '', 1, true), 0, top * 0.5, -0.321, 2.88 * r, top * 1.31, 0.174)
  }
  // A steel air line, its clamps and crumbling ballast continue around
  // the return. No exposed lamps down in the gas-filled lower workings.
  bend(
    g,
    iron,
    Array.from({ length: 10 }, (_, j) => {
      const v = 0.613 * j - 0.56
      return [offset(v) - side * r * 0.814, top * 0.623, -v]
    }),
    0.051,
    23,
    6,
  )
  for (let j = 0; j < 38; j++) {
    const v = random() * 5 - 2.873
    const w = 0.023 + random() ** 2 * 0.222
    const x = (j % 2 ? -1 : 1) * (r * 0.459 + random() * r * 0.421)
    mesh(g, rocks[j % 5], j % 3 ? coal : dirt, x, w * 0.083, -v, w, w * 0.636, w * 1.334).rotation.y =
      3.765 * j
  }
  const gas = id === 46 || id === 93
  const tone = gas ? 0x98c680 : (id + bearing) % 3 ? 0x87c7f1 : 0xffae53
  const at = group(g, side * r * 0.419, top * 0.688, -(bendAt + 0.369))
  if (!gas && r > 1.2 && (id + bearing) % 2 === 0) {
    mesh(at, cyl, iron, 0, 0.684, 0, 0.022, 1.213, 0.022)
    for (const y of [-0.123, 0.123]) mesh(at, cyl, iron, 0, y, 0, 0.217, 0.05, 0.217)
    mesh(at, k.orb, ember(tone, 3.261), 0, 0, 0, 0.128, 0.227, 0.128)
    for (let i = 0; i < 6; i++)
      mesh(at, cyl, iron, Math.sin(1.047 * i) * 0.078, 0, Math.cos(1.047 * i) * 0.078, 0.011, 0.247, 0.011)
  }
  localLight(at, 0, -0.361, 0.161, tone, r < 1 ? 2.619 : 6.137, 6.342)
}
