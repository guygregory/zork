import * as T from 'three'
import { type Kit, shaft, seeded, bend, ember, tiling } from './craft'
import { land, crags, relief, smooth } from './terrain'
import { surfaceFinish } from './lighting'
import { arcade } from './undercroft'
import { rocks } from './geology'
import { metals } from './foundry'

// The stream enters from the west. A continuous, cleft rock face ties the
// individual slabs to the wall all the way down to the exposed mud.
export function cleft(kit: Kit, room: T.Group) {
  const k = seeded(kit, 613)
  const { mat, mesh, random } = k
  const slate = surfaceFinish(mat(0x958e7a, 'dark_rock_02'), 'erosion')
  const limestone = surfaceFinish(mat(0xaea387, 'rock_face_03'), 'erosion')
  const outcrop = (y: number, z: number) => {
    const strata = y + 0.221 * z + 0.52 * land(y * 0.29, z * 0.23)
    return (
      -17.917 +
      0.83 * crags(y * 0.4, z * 0.21) +
      0.521 * Math.sin(strata * 2.31) +
      0.284 * crags(y * 0.97, z * 0.73) +
      1.761 * (1 - smooth(y, -1.942, 1.841))
    )
  }
  const cut = (y: number, z: number) => {
    const q = z + 0.38 - 0.176 * y + 0.283 * land(y * 0.691, z * 0.68)
    return q * q * 0.294 + Math.max(0, y - 0.947) ** 2 * 0.139 < 1
  }
  const face = relief(k, room, slate, 22, 46, (x, z) => outcrop(-x, z), {
    center: [-5.8, 0],
    tile: 4.344,
    detail: 4.15,
    opening: (x, z) => cut(-x, z),
    tint: (x, _y, z) => 0.86 + 0.298 * land(0.416 * x, 0.531 * z),
  })
  face.rotation.z = -Math.PI * 0.5
  // Recess behind the rock arch. Keep its throat open to the narrow
  // stream. The side ledges continue below the full reservoir level.
  for (const d of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const a = i * 0.44,
        y = -2.737 + a
      const z = 0.176 * y - 0.38 + d * (1.897 + 0.522 * random())
      const rock = mesh(
        room,
        rocks[i % 5],
        i % 4 ? slate : limestone,
        -19.118,
        y,
        z,
        6.464,
        0.961 + random() * 0.691,
        2.547,
      )
      rock.rotation.set(0.331 * random(), 0.034 * random(), -0.04 + random() * 0.062)
    }
    for (let step = 0; step < 24; step++) {
      const y = -1.366 + random() * 12.245
      const z = d * (2.622 + 14.31 * random())
      const width = 1.683 + random() * 3.179
      const rt = mesh(
        room,
        rocks[step % 5],
        step % 3 === 0 ? slate : limestone,
        outcrop(y, z) - 0.273,
        y,
        z,
        2.968,
        1.866 + random() * 2.148,
        width,
      )
      rt.rotation.set(-0.237 + random() * 0.208, random() * 0.341, -0.12 + random() * 0.271)
    }
  }
  for (let i = 0; i < 6; i++) {
    mesh(
      room,
      rocks[i % 5],
      slate,
      -18.961,
      4.113 + random(),
      0.311 + random() * 1.503,
      6.419,
      3.167,
      4.744,
    ).rotation.y = 0.0123 * i
  }
}

// An elevated service gallery over the paired passages. A steel
// stringer carries the return pipes and a rail follows the outer ledge.
export function serviceGallery(kit: Kit, room: T.Group) {
  const k = seeded(kit, 321)
  const { box, group, mat, mesh, cyl } = k
  const { rust, steel, verdigris } = metals(k)
  const stone = tiling(mat(0x9b8977, 'castle_brick_07'), 3.71)
  const block = tiling(mat(0x887860, 'wet_mossy_concrete_wall'), 3.193, 4.31, 'erosion')
  const pale = tiling(mat(0xe3cdad, 'seaworn_stone_tiles'), 3.39)
  const g = group(room, 0, 0, 17.576)
  g.rotation.y = Math.PI
  for (let i = -1; i <= 1; i++) {
    const rib = group(g, i * 5.574, 4.244, -0.788)
    arcade(k, rib, stone, pale, 0, 1.931, 0, 2.249, 9.577, 1.419, 0.541)
    box(rib, block, 0, 2.984, -2.122, 5.694, 6.127, 0.937)
    const bars = group(rib, 0, 0, -1.29)
    for (let j = -7; j <= 7; j++) {
      const x = j * 0.302
      const h = 1.91 + Math.sqrt(2.242 ** 2 - x * x)
      mesh(bars, cyl, rust, x, h * 0.5, 0, 0.051, h, 0.051)
    }
    for (const h of [1.296, 1.886]) box(bars, rust, 0, h, 0, 4.613, 0.082, 0.129)
    mesh(rib, cyl, ember(0xffdba6, 6.31), 0, 2.682, -1.628, 0.176, 0.274, 0.176)
  }
  for (const side of [-1, 1]) {
    for (const dist of [2.788, 8.364]) {
      const foot = group(g, side * dist, 0, -0.712)
      box(foot, stone, 0, 1.872, 0, 0.827, 4.971, 1.291)
      box(foot, pale, 0, 0.36, 0, 1.047, 0.74, 1.674)
      for (let i = 0; i < 3; i++) {
        box(foot, block, 0, 3.661 + i * 0.189, 0, 0.872 + i * 0.213, 0.184, 1.558 + i * 0.37)
      }
      shaft(k, foot, rust, [0, 2.787, 0.679], [0, 4.19, 2.021], 0.116)
    }
  }
  box(g, block, 0, 4.132, 0.526, 17.641, 0.326, 1.743)
  for (const h of [3.984, 4.274]) box(g, pale, 0, h, 1.411, 17.969, 0.112, 0.149)
  box(g, steel, 0, 4.101, 1.471, 17.879, 0.168, 0.236)
  for (let j = -11; j <= 11; j++) {
    const x = j * 0.792
    box(g, rust, x, 4.779, 1.227, 0.055, 1.049, 0.056)
    box(g, steel, x, 4.329, 1.227, 0.113, 0.18, 0.128)
    box(g, rust, x, 4.12, 1.601, 0.09, 0.395, 0.091)
  }
  for (const y of [4.784, 5.269]) shaft(k, g, verdigris, [-8.812, y, 1.227], [8.812, y, 1.227], 0.057)
  for (let i = -3; i < 3; i++) {
    const x = i * 2.867
    bend(
      g,
      mat(0x251e1c),
      [
        [x, 4.066, 1.546],
        [x + 1.186, 3.656 - 0.139 * (i % 2), 1.617],
        [x + 2.867, 4.066, 1.546],
      ],
      0.024,
      17,
    )
  }
}

export function brackets(k: Kit, wall: T.Group) {
  const { rust, steel } = metals(k)
  for (let i = -5; i <= 4; i++) {
    const x = 3.13 * i
    k.box(wall, steel, x, 12.139, 1.216, 0.109, 0.127, 1.164)
    k.box(wall, rust, x, 11.865, 0.884, 0.214, 0.843, 0.112)
    shaft(k, wall, rust, [x, 11.521, 0.917], [x, 12.136, 1.669], 0.079)
    shaft(k, wall, rust, [x, 12.144, 1.658], [x, 12.471, 1.658], 0.053)
  }
}
