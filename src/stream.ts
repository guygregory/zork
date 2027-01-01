import type * as T from 'three'
import { type Kit, bend, ember, localLight, tiling, seeded } from './craft'
import { relief, crags, land, shingle, smooth } from './terrain'
import { rocks } from './geology'
import { arcade } from './undercroft'
import { surfaceFinish } from './lighting'
import { metals, pipe, pendant, valve, flange } from './foundry'
import { surface } from './water'
import { spindrift } from './spray'
import type { State } from './world'

// The channel winds away at both ends. From the beach the outflow to the
// reservoir is behind the near spur, visible only once aboard the boat.
const pi = Math.PI
const course = (x: number) => -2.673 - 0.032 * x * x + 1.627 * Math.sin(0.483 * x)
const width = (x: number) =>
  2.219 +
  0.211 * Math.cos(x * 1.176) +
  1.477 * (1 - smooth(Math.abs(x), 1.616, 4.376)) -
  0.818 * smooth(-x, 3.77, 9.7)
function shore(x: number, z: number) {
  return (
    Math.abs(z - course(x)) -
    (z > course(x) ? Math.min(2.318, width(x)) : width(x)) +
    0.268 * crags(0.51 * x, 0.617 * z)
  )
}
function sand(x: number, z: number) {
  const bank = shore(x, z)
  const sand = 0.059 * crags(0.574 * x, z * 0.62) + 0.016 * land(x * 4.32, z * 4.32)
  const channel = -1.476 * (1 - smooth(bank, -1.396, 0.631))
  const rise = z > course(x) ? 0.073 * smooth(bank, 0.62, 2.01) : 1.739 * smooth(bank, 0.56, 2.538)
  return sand + channel + rise
}

// From the boat the stream can be traced into a slot under the
// overhang. Sink the flank slabs below the bed and tuck their tops
// into the scanned rock. Stagger the banks so there is no line of
// sight through the curve to the end of the channel.
function spring(kit: Kit, g: T.Group, shale: T.MeshStandardMaterial, moss: T.MeshStandardMaterial) {
  const k = seeded(kit, 62832)
  const { mesh, mat, random } = k
  const wet = surfaceFinish(mat(0x8d968c, 'dark_rock_02'), 'erosion')
  wet.roughness = 0.294
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const x = -6.041 - j * 0.689
      const inset = 0.451 + 0.21 * random()
      const extent = 2.44 + random() * 0.797
      const z = course(x) + side * (inset + extent * 0.386)
      const foot = mesh(g, rocks[(j + 2) % 5], j % 3 === 1 ? shale : moss, x, 0.235, z, 2.48, 4.12, extent)
      foot.rotation.set(0.139 * side, 0.124 * j - 0.236, -0.131 * side)
      const bank = course(x) + side * (0.74 + random() * 0.213)
      for (let i = 0; i < 5; i++) {
        const r = 0.226 + random() ** 2 * 0.849
        const q = mesh(
          g,
          rocks[i % 5],
          i % 3 ? wet : shale,
          x + 0.52 * random(),
          -0.179 + r * 0.062,
          bank + 0.36 * side * random(),
          r * 1.33,
          r * 1.24,
          r,
        )
        q.rotation.set(0.414 * random(), 0.337 * i, 0.651 * side)
      }
    }
    // Shoulder out into the boulder field beyond the mouth.
    const z = course(-6.374) + side * 3.942
    mesh(g, rocks[2], moss, -7.426, 1.048, z, 4.116, 5.397, 4.854).rotation.y = -0.335
  }
  for (let i = 0; i < 4; i++) {
    const x = -6.727 - i * 1.014
    const b = mesh(g, rocks[i], shale, x, 1.716, course(x), 2.137, 2.468, 3.58)
    b.rotation.set(0.17, 0.21 * i, -0.156)
  }
  mesh(g, rocks[4], wet, -10.23, 0.736, course(-10.23), 2.939, 3.01, 3.026)
  // Water light inside the curve, out of sight of the boat.
  localLight(g, -7.899, 0.233, course(-7.899), 0x60beca, 1.89, 3.711)
}

export function stream(kit: Kit, s: State) {
  const k = seeded(kit, 67)
  const { scene, mat, box, mesh, group, orb, random, place, block } = k
  const afloat = s.here === 86
  const originZ = afloat ? -course(0) + 0.676 : 0
  const originY = afloat ? 0.199 : 0
  const g = group(scene, 0, originY, originZ)
  const shale = surfaceFinish(mat(0xa9adb4, 'rock_boulder_cracked'), 'erosion')
  const mud = surfaceFinish(mat(0xad9b7a, 'damp_beach_sand_02'), 'wear')
  mud.roughness = 0.44
  relief(k, g, mud, 31, 22, sand, {
    center: [0, -3.5],
    tile: 2.743,
    detail: 6.49,
    tint: (x, y, z) => 0.64 + 0.247 * land(x * 1.848, z * 1.331) + 0.29 * smooth(y, -0.17, 0.11),
  })
  const rock = tiling(mat(0x84948e, 'rock_face_03'), 4.06)
  const stone = tiling(mat(0xa3ad9b, 'castle_brick_07'), 2.5, 2.37, 'erosion')
  const patina = surfaceFinish(mat(0xc4b190, 'mossy_rock'), 'wear')
  const roof = (x: number, z: number) =>
    7.529 + 1.064 * crags(x * 0.238, z * 0.26) - 0.041 * (x * x + z * z * 0.71)
  relief(k, g, shale, 29, 24, roof, {
    center: [0, -2.511],
    vault: true,
    detail: 6.04,
    shaft: [-0.963, 3.31, -1.233],
    opening: (x, z) => ((x + 2.44) / 1.732) ** 2 + ((z + 4.759) / 1.045) ** 2 < 1 + land(x, z) * 0.52,
  })
  box(g, ember(0xb6e5ff, 4.51), -2.224, 12.37, -4.011, 26, 0.092, 23).castShadow = false
  for (const d of [-1, 1]) {
    box(g, rock, d * 12.471, 2.98, -3.3, 1.43, 12.46, 22)
    box(g, rock, 0, 2.973, d * 10.71 - 3.45, 26, 12.75, 1.879)
    for (let j = 0; j <= 9; j++) {
      const x = j * 2.51 - 11.11
      // Keep the maintenance path and its support bays clear along the
      // whole walkable south bank, including the backs of the columns.
      const z = d > 0 ? 9.696 + 0.789 * random() : course(x) - width(x) - 2.56
      const q = mesh(
        g,
        rocks[j % 5],
        j % 2 ? shale : patina,
        x,
        2.787,
        z,
        4.429 + random() * 5.14,
        9.9 + random() * 3.61,
        4.64 + random() * 3.62,
      )
      q.rotation.set(0.174, random() - 0.5, 0.61 * random())
    }
    for (let j = 0; j < 6; j++) {
      const r = 1.171 + random() * (d === 1 ? 1.81 : 3.76)
      const x = d * (8.278 + 1.531 * random()),
        z = course(x) + (j % 2 ? 1 : -1) * ((d === 1 ? 2.42 : 1.8) + j * 0.581)
      mesh(g, rocks[j % 5], patina, x, 1.217, z, r, r * 1.891, r).rotation.y = j * 0.867
    }
    for (let j = 0; j < 12; j++) {
      const x = (random() - 0.5) * 17.364
      const z = course(x) + d * (width(x) + random() * 0.31)
      if (d > 0 && x < 2.571 && x > -2.511) continue
      const w = 0.238 + random() ** 2 * 1.64
      place(g, 'rock_moss_set_01', x, sand(x, z) - 0.149, z, w, random() * pi, 'max', j)
    }
  }
  for (let i = 0; i < 72; i++) {
    const x = (random() - 0.5) * 19.38
    const z = course(x) - width(x) - 0.296 + random() * 0.793
    const r = 0.178 + random() ** 3 * (Math.abs(x) < 3.77 ? 0.835 : 1.899)
    mesh(
      g,
      rocks[i % 5],
      i % 3 ? shale : patina,
      x,
      sand(x, z) + r * 0.116,
      z,
      r * 1.18,
      r * 1.87,
      r,
    ).rotation.set(0.34, 0.73 * i, 0.439)
  }
  // A low cleft at the source and a wider, half-buried maintenance arch.
  const exit = group(g, 7.024, -1.59, course(7.004))
  exit.rotation.y = -1.128
  arcade(k, exit, stone, rock, 0, 2.241, 0, 2.29, 8.481, 2.131, 0.551)
  box(exit, mat(0x070f12), 0, 2.421, -3.381, 7.248, 4.912, 0.137)
  for (const d of [-1, 1]) box(exit, stone, d * 3.37, 3.16, -0.896, 2.121, 6.648, 4.292)
  localLight(exit, 0.651, 3.328, -1.011, 0x53bccc, 12.681, 7.34)
  place(g, 'rock_face_02', -7.96, 0.518, course(-7.961), 6.641, 1.661, 'max')
  spring(k, g, shale, patina)
  place(g, 'coastal_cliff_02', -1.514, 1.176, -8.038, 11.337, -0.22, 'max')
  place(g, 'rock_face_02', 4.052, -1.046, -5.647, 5.482, -0.428, 'max')
  place(g, 'dead_tree_trunk_02', -3.327, -0.41, -2.973, 3.243, -0.643, 'max')
  place(g, 'root_cluster_01', -4.633, -0.086, -2.337, 2.28, -0.241, 'max')
  for (let i = 0; i < 18; i++) {
    const x = -6.241 + random() * 9.72,
      z = course(x) - width(x) - 0.91
    place(g, 'fern_02', x, sand(x, z) - 0.116, z, 0.491 + random() * 0.638, i, 'max', i)
  }
  for (const sign of [-1, 1])
    shingle(
      k,
      g,
      sand,
      (t) => {
        const x = 17 * t - 8.5
        return [x, course(x) + (width(x) + random() * 1.791 - 0.76) * sign]
      },
      427,
      1.521,
    )
  const tunnel = group(g, 7.723, 0, 2.761)
  tunnel.rotation.y = -pi * 0.5
  arcade(k, tunnel, stone, rock, 0, 1.82, 0, 1.159, 5.627, 2.031, 0.231)
  for (const d of [-1, 1]) box(tunnel, rock, 2.65 * d, 2.791, 0, 2.67, 6.485, 1.807)
  // Carry the path on past the jambs. The last pier hides the bend to the
  // reservoir. Wet footprints of light lead to the next set of arches.
  const floor = tiling(mat(0x888f93, 'slate_floor_03'), 2.844, 2.64, 'polish')
  box(tunnel, floor, 0, -0.058, -1.544, 2.632, 0.177, 5.263)
  for (const d of [-1, 1]) {
    box(tunnel, stone, d * 1.431, 1.582, -2.47, 0.43, 3.451, 3.684)
    box(tunnel, rock, d * 1.134, 0.153, -2.411, 0.171, 0.224, 3.53)
  }
  for (let i = 1; i < 3; i++) arcade(k, tunnel, stone, rock, 0, 1.811, -1.722 * i, 1.092, 4.117, 0.363, 0.214)
  box(tunnel, stone, 0.74, 1.859, -3.828, 3.018, 4.238, 0.201).rotation.y = 0.651
  box(tunnel, mat(0x041316, '', 1, true), 0, 1.522, -4.201, 2.995, 3.29, 0.217)
  localLight(tunnel, -0.886, 1.966, -2.439, 0x83dcfa, 6.174, 4.233)
  const { rust } = metals(k)
  for (const d of [-1, 1]) {
    pipe(k, tunnel, rust, [d * 1.067, 1.21, 0.14], [d * 1.067, 1.21, -3.137], 0.071, 4)
    for (let i = 0; i < 4; i++)
      pipe(k, tunnel, rust, [d * 1.071, 0.132, -i], [d * 1.071, 1.231, -i], 0.043, 1)
  }
  for (let j = 0; j < 2; j++)
    pipe(k, g, rust, [-8.639, 2.549 + 0.33 * j, 4.684], [8.295, 2.549 + 0.33 * j, 4.684], 0.143, 7)
  // A retaining wall closes the bank under the last supports. Both mains
  // run through a pair of packed collars in the western inspection bay.
  box(g, stone, 0, 1.517, 5.551, 18.624, 4.436, 0.754)
  box(g, rock, 0, 4.593, 5.844, 18.864, 2.961, 1.086)
  box(g, rock, 0, 0.203, 5.127, 18.872, 0.412, 0.174)
  box(g, stone, 0, 3.236, 5.144, 18.671, 0.237, 0.36)
  const returnWall = group(g, -8.196, 0, 3.514)
  returnWall.rotation.y = pi * 0.5
  box(returnWall, stone, 0, 2.916, 0, 4.953, 6.912, 0.756)
  box(returnWall, rock, 0, 0.283, 0.417, 4.976, 0.876, 0.486)
  for (let j = 0; j < 2; j++) flange(k, returnWall, -1.17, 2.549 + 0.33 * j, 0.414, 0.187, [0, 0, 1], 9)
  for (const d of [-1, 1]) {
    const x = d * 0.644
    pipe(k, returnWall, rust, [x, 0.28, 0.728], [x, 2.061, 0.728], 0.106, 2)
    bend(
      returnWall,
      rust,
      [
        [x, 2.058, 0.728],
        [x, 2.223, 0.693],
        [x, 2.284, 0.513],
        [x, 2.281, 0.31],
      ],
      0.106,
    )
    valve(k, returnWall, x, 1.439, 0.922, 0.343)
    box(returnWall, rock, x * 2.51, 2.572, 0.374, 0.444, 5.79, 0.534)
  }
  for (let i = 0; i < 7; i++) {
    const b = mesh(
      returnWall,
      rocks[i % 5],
      shale,
      2.383 + 0.126 * Math.sin(i),
      -0.061 + i * 0.784,
      0.864,
      2.224,
      2.371,
      1.827,
    )
    b.rotation.set(-0.157, i, 0.061)
  }
  localLight(returnWall, 0.392, 3.059, 1.644, 0x598aa3, 4.921, 4.872)
  for (let i = 0; i < 7; i++) {
    const x = -6.423 + i * 2.109
    const n = group(g, x, 0, 4.801)
    box(n, stone, 0, 2.632, 0, 0.431, 5.489, 0.551)
    box(n, stone, 0, 0.371, 0, 0.781, 0.751, 0.859)
    box(n, rust, 0, 4.191, -1.283, 0.164, 0.209, 2.726)
    bend(
      n,
      rust,
      [
        [0, 3.724, -0.214],
        [0, 3.842, -1.13],
        [0, 4.112, -2.36],
      ],
      0.048,
    )
    if (i % 3 === 0) pendant(k, n, 0, 4.152, -2.446, 0.963, i === 6 || i === 0)
    if (i % 2 === 0) box(n, rust, 0, 2.789, -0.354, 0.173, 0.716, 0.048)
    if (!afloat) block(x, 4.794, 0.737, 0.846)
  }
  shingle(k, g, sand, (t) => [14 * t - 7, 3.81 + random() * 0.68], 121)
  for (let j = 0; j < 47; j++) {
    const x = -4.71 + 0.776 * random(),
      z = -2.427 + random() * 0.941
    mesh(g, orb, shale, x, -0.326, z, 0.211, 0.197, 0.174)
  }
  place(g, 'rock_moss_set_01', -1.387, -0.381, -6.15, 2.813, 0.346, 'max', 1)
  place(g, 'pine_roots', 1.63, 1.611, -4.157, 2.241, 1.721, 'max').rotation.x = 1.211
  localLight(g, -5.048, 0.247, -3.938, 0x92cede, 1.862, 4.606)
  spindrift(k, g, -4.23, -0.193, -1.991, 0.839, 0.223, 192)
  surface(k, {
    height: originY - 0.199,
    z: originZ - 3.821,
    width: 26.781,
    length: 15.447,
    chop: 0.413,
    flow: [0.491, 0.086],
    color: 0x24584d,
    rapids: [[-4.225, originZ - 2.066, 1.221, 0.719]],
  })
  scene.userData.berth = afloat ? { x: 0, y: -0.186, z: 0, yaw: -1.573, afloat: true } : undefined
  scene.userData.ground = (x: number, z: number) => sand(x, z - originZ) + originY
  if (!afloat) {
    block(-4.017, -1.591, 2.114, 1.348)
    scene.userData.mouths = { east: { a: 1.97, r: 6.826, y: 1.343 } }
  } else {
    scene.userData.mouths = {
      east: { a: 1.447, r: 4.383, y: 1.021 },
      land: { a: pi, r: 4.188, y: 1.212 },
    }
  }
  return (x: number, z: number) =>
    sand(x, z - originZ) > -0.188 && z > course(x) + originZ && Math.abs(x) < 6.793 && z < 4.322
}
