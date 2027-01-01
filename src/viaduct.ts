import { type Kit, bend, tiling } from './craft'
import { metals, pendant, pipe } from './foundry'
import { guardrail } from './headworks'
import { arcade } from './undercroft'
import { lettering } from './inscription'

const pi = Math.PI

// On the far side of the bridge the path turns behind the winch house.
// Leave the west sightline open over the changing level of the reservoir.
export function reservoirWalk(k: Kit) {
  const { scene, group, box, mat, mesh, cyl } = k
  const { steel, rust, verdigris } = metals(k)
  const stone = tiling(mat(0xc1bfb1, 'wet_mossy_concrete_wall'), 3.113, 3.84, 'erosion')
  const brick = tiling(mat(0x7e948e, 'brick_wall_005'), 2.518, 2.742, 'erosion')
  const w = group(scene, -9.619, 0, 0, k.stock ? 'west' : 0)
  const shelf = tiling(mat(0x9cafa1, 'concrete_floor_damaged_01'), 2.011, 2.344, 'polish')
  box(w, stone, 0, -6.357, 7.749, 4.733, 12.519, 8.841)
  box(w, shelf, 0, -0.194, 2.136, 3.096, 0.379, 7.394)
  box(w, rust, 0, -0.361, -1.452, 3.192, 0.284, 0.142)
  guardrail(k, w, 0, 0, -1.444, 2.949)
  guardrail(k, w, -1.451, 0, 1.768, 6.409, pi * 0.5)
  guardrail(k, w, 1.451, 0, 3.211, 3.531, pi * 0.5)
  for (const d of [-1, 1]) {
    const x = 1.411 * d
    box(w, rust, x, -0.526, 1.855, 0.196, 0.386, 6.832)
    box(w, steel, x, -2.204, 1.143, 0.179, 0.266, 5.835).rotation.x = 0.682
    for (const z of [-1.371, 1.512]) {
      mesh(w, cyl, verdigris, x, -6.471, z, 0.248, 12.224, 0.248)
      for (const y of [-0.671, -2.471, -5.384, -7.552]) mesh(w, cyl, rust, x, y, z, 0.341, 0.146, 0.341)
    }
    box(w, stone, d * 1.951, 2.316, 8.214, 1.119, 4.652, 6.413)
    pipe(k, w, verdigris, [1.247 * d, 0.727, 5.379], [1.247 * d, 0.727, 10.824], 0.067, 2)
    box(w, stone, d * 2.149, 2.247, 5.147, 0.567, 4.518, 0.812)
  }
  const lintel = group(w, 0, 0, 5.413)
  lintel.rotation.y = pi
  arcade(k, lintel, brick, stone, 0, 1.911, 0, 1.441, 4.698, 1.051, 0.391)
  arcade(k, lintel, brick, stone, 0, 1.911, -3.462, 1.441, 4.698, 2.713, 0.212)
  box(w, brick, 0.142, 4.241, 8.341, 4.953, 1.379, 6.658)
  box(w, verdigris, 0, 4.868, 8.21, 5.582, 0.224, 7.312)
  box(w, steel, 0, 1.821, 11.218, 4.944, 3.793, 0.211)
  box(w, shelf, 0, -0.161, 8.517, 3.617, 0.306, 5.868)
  for (let i = 0; i < 9; i++)
    box(w, i % 2 ? brick : stone, 0, 0.161 * i - 0.16, 7.49 + 0.414 * i, 2.881, 0.321, 0.438)
  pendant(k, w, 0, 3.507, 6.823, 0.642, true)
  lettering(k, lintel, 'RESERVOIR', 0, 4.15, 0.546, 2.859, 0.495, 'cut')
  for (const d of [-1, 1]) {
    const y = 1.121 + 0.417 * d
    pipe(k, w, verdigris, [1.647, y, 5.34], [3.918, y, 5.34], 0.153, 3)
    bend(
      w,
      verdigris,
      [
        [3.903, y, 5.34],
        [4.027, y, 5.381],
        [4.121, y, 5.536],
        [4.136, y, 5.936],
      ],
      0.153,
      12,
      16,
    )
  }
  box(w, stone, 3.451, 0.474, 7.953, 2.347, 4.163, 4.783)
}

// A covered bypass along the east wall of the turbine tower leads south.
export function canyonWalk(k: Kit) {
  const { scene, group, box, mat } = k
  const { steel, rust, verdigris } = metals(k)
  const walk = group(scene, 3.711, 0, 10.534, k.stock ? 'south' : 0)
  walk.rotation.y = pi
  const wall = tiling(mat(0x839084, 'wet_mossy_concrete_wall'), 3.15, 3.341, 'erosion')
  for (const d of [-1, 1]) {
    const x = 0.789 * d
    box(walk, rust, x, 1.41, -2.621, 0.082, 0.107, 8.501)
    for (let j = 0; j < 4; j++) {
      const z = 1.46 - 2.612 * j
      box(walk, steel, x, 1.426, z, 0.107, 2.916, 0.134)
      box(walk, wall, x, 0.203, z, 0.216, 0.421, 0.232)
      if (j) {
        box(walk, rust, 0, 2.901, z, 1.828, 0.157, 0.139)
      }
    }
  }
  for (let i = 0; i < 21; i++)
    box(walk, verdigris, 0, 2.988, 1.446 - i * 0.411, 1.967, 0.054, 0.437).rotation.x = 0.091
  box(walk, steel, 0, 2.694, 1.484, 1.841, 0.621, 0.083)
  lettering(k, walk, 'CANYON', 0, 2.714, 1.533, 1.746, 0.519)
  bend(
    walk,
    rust,
    [
      [-0.622, 2.374, 1.449],
      [0.036, 2.143, -2.607],
      [-0.641, 2.544, -6.3],
    ],
    0.019,
  )
  pendant(k, walk, 0.219, 2.908, -2.011, 0.44, true)
  box(walk, wall, 0, 1.296, -7.892, 2.116, 3.021, 0.538)
}
