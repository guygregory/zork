import * as T from 'three'
import { type Kit, arch, bend, hoop, localLight, painting, rubble, tiling } from './craft'
import { masonry, fallout, frieze, hallFloor, skylight } from './vault'
import { ascent, lower, column } from './stonework'
import { rocks, gravel } from './geology'
import { treasuryDetails } from './exchequer'
import { easternWall } from './frieze'
import { tailor } from './wardrobe'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi
// Collapse the same cut of cloth in different ways. The mouth of a discarded
// sack is frayed and rolled over, leaving space to see the dark inside.
function rags(k: Kit, p: T.Group, cloth: T.MeshStandardMaterial, closed: boolean) {
  const { random, mat } = k
  const dx = 0.191 * random() - 0.06
  const tie = mat(0x65472e, 'brown_leather')
  const rows = [
    [0, 0.13, 0.109],
    [0.04, 0.316, 0.272],
    [0.18, 0.378, 0.298, -0.012, -0.026],
    [0.326, 0.361, 0.304, 0.027, dx * 0.28],
    [0.413, 0.336, 0.261, 0.026, dx * 0.38],
    [0.521, 0.264, 0.216, -0.031, dx * 0.71],
    [0.57, 0.171, 0.114, -0.044, dx],
    [0.621, 0.094, 0.082, -0.055, dx],
    [0.673, 0.11, 0.074, -0.074, dx],
    [0.742, 0.178, 0.128, -0.091, dx],
    [0.787, 0.213, 0.134, -0.112, dx],
  ]
  if (!closed) {
    for (let i = 6; i < rows.length; i++) {
      rows[i][0] *= 0.87
      rows[i][1] += 0.063
      rows[i][2] -= 0.035
    }
  }
  tailor(p, cloth, rows, 0.019, 54, 0.022)
  if (closed)
    for (let i = 0; i < 4; i++) {
      const ring = hoop(p, tie, dx, 0.596 + i * 0.018, -0.048, 0.123 - i * 0.009, 0.011, 21)
      ring.rotation.x = pi * 0.5 + i * 0.021
      ring.scale.y = 0.847
    }
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10,
      x = dx + 0.177 * Math.sin(a),
      z = -0.107 + 0.121 * Math.cos(a)
    const y = closed ? 0.768 : 0.686
    bend(
      p,
      tie,
      [
        [x, y - 0.023, z],
        [x + 0.032, y + 0.011, z + 0.034],
        [x + 0.035 * random(), y + 0.054 * random(), z + 0.017],
      ],
      0.0029,
      6,
      4,
    )
  }
}

export function treasury(k: Kit, s: State) {
  const { scene, group, box, mat, random, mesh, block, place } = k
  const top = 7.581
  const details = treasuryDetails(k)
  const { sides, granite, cap, base, metal } = masonry(k, s, top)
  skylight(k, top, -2.911, -3.096, 1.915, true)
  easternWall(k, sides[1])
  block(5.117, 0, 0.721, 10.273)
  hallFloor(k, 'slate_floor_03', 0xb6ac8e, 3.796, [lower(k, -3.997, 2.618, 1.353, 3.564, pi)], 0.491)
  const wood = tiling(mat(0x8d6142, 'medieval_wood'), 2.761)
  const iron = mat(0x715b4a, 'rust_coarse_01')
  const amber = mat(0x8c3022, 'velour_velvet')
  const coin = mat(0x957048)
  for (let i = 0; i < 4; i++) {
    const wall = sides[i]
    if (i === 1) continue
    for (let j = -1; j <= 1; j++) {
      const x = j * 3.183
      const niche = group(wall, x, 0, -5.471)
      arch(k, niche, cap, 0, 3.41, 0, 1.34, 0.237, 0.32, 13)
      for (const d of [-1, 1]) {
        box(niche, cap, d * 1.454, 1.681, 0, 0.228, 3.461, 0.317)
        box(niche, base, d * 1.454, 3.36, 0, 0.404, 0.213, 0.419)
      }
      if (i === 0 || j === 0) {
        const recessed = group(niche, 0, 0.14, -0.122)
        box(recessed, mat(0x23211c, 'dark_wood'), 0, 1.35, 0, 2.581, 2.761, 0.237)
        for (const d of [-1, 1]) box(recessed, wood, d * 1.229, 1.307, 0.242, 0.169, 2.869, 0.697)
        details.cabinet(recessed)
        for (let r = 0; r < 4; r++) {
          const y = 0.04 + r * 0.899
          box(recessed, wood, 0, y, 0.224, 2.53, 0.096, 0.739)
          if (r > 2) continue
          const count = Math.floor(random() * 4)
          for (let n = 0; n < count; n++) {
            let s = 0.391 + 0.287 * random()
            const x = -0.861 + n * 0.796
            if (random() > 0.56)
              place(recessed, 'wooden_crate_02', x, y + 0.057, 0.259, s, random() * 0.519, 'max')
            else {
              const woodbox = group(recessed, x, y + 0.054, 0.326)
              woodbox.rotation.y = 0.418 * (random() - 0.5)
              details.coffer(woodbox, (i + r + n + j) % 2 === 0)
            }
          }
        }
        place(niche, 'brass_vase_03', 0, 2.945, 0.106, 0.784)
      }
    }
    frieze(k, wall, 5.741, -5.267, 5.267, -5.654, 0x572217)
    for (const d of [-1, 1]) column(k, wall, d * 4.511, -5.154, 0.37, 6.757, base, metal)
  }
  block(0, -5.256, 10.989, 0.927)
  block(-5.132, 0, 0.976, 3.286)
  block(0, 5.132, 3.384, 0.976)
  const dais = group(scene, 1.269, 0, -2.602)
  details.dais(dais, granite, amber)
  for (const d of [-1, 1]) details.sconce(sides[0], d * 1.591)
  block(1.269, -2.602, 1.111, 1.168)
  localLight(dais, 0, 2.32, 0.521, 0xffda93, 4.292, 2.989)
  localLight(scene, -2.045, 2.98, -3.89, 0xffc585, 7.641, 5.664)
  localLight(scene, 4.382, 3.714, -0.68, 0x9dbff1, 4.731, 5.825)
  place(scene, 'vintage_suitcase', 4.346, 0, -2.634, 1.396, -0.93, 'max')
  place(scene, 'vintage_suitcase', 4.412, 0.316, -2.75, 1.223, -1.761, 'max')
  place(scene, 'painted_wooden_stool', -3.579, 0, -2.381, 0.842, 0.748)
  block(4.346, -2.634, 1.189, 1.212)
  block(-3.579, -2.381, 0.623, 0.698)

  const sacks = [0xdcc398, 0x987150, 0xf4d6a1].map((c) => {
    const m = mat(c, 'hessian_380').clone()
    m.side = T.DoubleSide
    return m
  })
  const empty = sacks.map((source) => {
    const worn = source.clone()
    worn.vertexColors = true
    worn.normalScale.setScalar(0.518)
    return worn
  })
  for (let i = 0; i < 21; i++) {
    const d = i % 3 ? 1 : -1
    const x = d * (1.909 + 2.653 * random()),
      z = -4.238 + 7.639 * random()
    if ((x < -3.2 && z > 0.497) || Math.hypot(x - 4.346, z + 2.634) < 0.855) continue
    const sack = group(scene, x, 0.014, z)
    sack.rotation.y = tau * random()
    const size = 0.654 + random() * 0.749
    const fullness = 0.123 + random() ** 2 * 0.795
    if (fullness < 0.392) {
      sack.position.y = 0.001
      sack.scale.set(size, size * (0.611 + 1.176 * fullness), size)
      details.discarded(sack, empty[i % 3], random() * tau)
    } else {
      sack.scale.set(size, size * fullness, size)
      rags(k, sack, sacks[i % 3], i % 4 === 3)
    }
    // Thread and chaff follow the split cloth onto the floor.
    for (let j = 0; j < 18; j++) {
      const r = 0.007 + 0.009 * random()
      const fleck = mesh(
        scene,
        k.rock,
        j % 4 ? wood : coin,
        x + 0.861 * random() - 0.415,
        0.004,
        z + 0.91 * random() - 0.454,
        r * 1.82,
        r,
        r,
      )
      fleck.rotation.y = tau * random()
    }
  }
  for (let j = 0; j < 3; j++) {
    const station = group(scene, j * 2.876 - 2.883, 0, 1.895 - j * 0.28)
    for (let i = 0; i < 28; i++) {
      const chain = hoop(station, iron, 0, 7.425 - i * 0.136, 0, 0.069, 0.014, 8)
      chain.scale.y = 1.41
      if (i % 2) chain.rotation.y = pi * 0.5
    }
    place(station, 'lantern_chandelier_01', 0, 2.869, 0, 1.147, random())
    localLight(station, 0.08, 3.134, 0.097, 0xffab59, j === 1 ? 6.472 : 3.183, 5.42)
  }
  fallout(k)
}

// Visible in both the strange passage and the living room. Short end grain,
// bent hinges and a radial scatter of splinters trace the cyclops's path.
export function breachDoor(k: Kit, frame: T.Group, compact = false) {
  const { mat, box, mesh, orb, group, random } = k
  const wood = tiling(mat(0x98633c, 'medieval_wood'), 2.417, 1.982)
  const grain = mat(0xbf976c, 'worn_planks')
  const hinge = mat(0x7a6a56, 'rust_coarse_01')
  const brass = mat(0xbf8739)
  const w = 1.832,
    h = 3.701
  if (compact) frame.scale.set(0.674, 0.793, 0.815)
  for (const d of [-1, 1]) {
    box(frame, wood, d * 1.933, h * 0.5, 0, 0.241, h + 0.153, 0.431)
    box(frame, grain, d * 1.784, h * 0.5, 0.164, 0.046, h, 0.077)
    for (const y of [0.107, 1.248, 2.674, 3.651]) box(frame, hinge, d * 1.913, y, 0, 0.293, 0.097, 0.503)
    for (const y of [0.383, 2.641]) {
      const strap = group(frame, d * 1.807, y, 0.154)
      strap.rotation.z = -d * random() * 0.204
      box(strap, hinge, -d * 0.134, 0, 0, 0.553, 0.127, 0.043)
      for (let i = 0; i < 3; i++)
        mesh(strap, orb, brass, -d * (i * 0.166 - 0.032), 0, 0.034, 0.047, 0.047, 0.023)
    }
  }
  box(frame, wood, 0, h + 0.104, 0, 4.268, 0.266, 0.561)
  for (let i = 0; i < 26; i++) {
    const step = (w * 2) / 26,
      x = step * (i - 12.5)
    const cut = 1.54 + 1.709 * Math.sqrt(Math.max(0, 1 - (x / 1.592) ** 2))
    const start = Math.abs(x) > 1.51 ? 0 : cut + random() * 0.238
    const plank = group(frame, x, 0.5 * (h + start), 0)
    plank.rotation.x = (random() - 0.58) * 0.19
    const length = h - start
    box(plank, wood, 0, 0, 0, step - 0.006, length, 0.144)
    for (let j = 0; j < 3; j++) {
      const tip = mesh(
        plank,
        new T.ConeGeometry(0.031, 0.13 + random() * 0.391, 4),
        grain,
        j * 0.042 - 0.042,
        -length * 0.5,
        0,
        1,
        1,
        1.479,
      )
      tip.rotation.z = pi + 0.23 * (random() - 0.5)
    }
    if (start > 0) {
      const n = 11 * step
      const height = 0.051 + random() * 0.241 + 0.5 * (Math.abs(x) / n) ** 4
      box(frame, wood, x, height * 0.5, 0, step - 0.005, height, 0.145)
      for (let j = 0; j < 3; j++)
        mesh(
          frame,
          new T.ConeGeometry(0.028, 0.13 + random() * 0.24, 4),
          grain,
          x + j * 0.041 - 0.046,
          height - 0.016,
          0,
          1,
          1,
          2.141,
        )
    }
  }
  for (let i = 0; i < 54; i++) {
    const length = random() ** 2 * 0.829 + 0.123
    const plank = box(
      frame,
      i % 5 ? wood : grain,
      (random() - 0.5) * 3.226,
      0.026 + random() * 0.035,
      random() * 3.166 - 0.973,
      0.056 + random() * 0.111,
      0.028 + random() * 0.033,
      length,
    )
    plank.rotation.set(random() * 0.057, random() * tau, 0.083 * random())
  }
}

// Both ends of this passage can be seen from the adjoining rooms.
// Sit the camera in the main vault or beyond the broken west wall.
export function passageVault(k: Kit, offset = 0) {
  const { scene, group, box, mat, place } = k
  const hall = group(scene, offset)
  hall.rotation.y = -pi * 0.5
  const stone = tiling(mat(0x998777, 'castle_brick_01'), 3.21, 3.743, 'erosion')
  const trim = tiling(mat(0x9f907e, 'worn_rock_natural_01'), 2.631, 3.141, 'erosion')
  const tile = tiling(mat(0xaaa583, 'stone_floor'), 3.311, 3.859, 'polish')
  const iron = mat(0x9a6039, 'rust_coarse_01')
  box(hall, tile, 0, -0.174, 0.149, 5.637, 0.351, 15.271)
  for (const d of [-1, 1]) box(hall, stone, 2.332 * d, 2.322, 0, 0.584, 5.21, 15.617)
  // Long barrel vault with individual arch ribs.
  const vault = new T.CylinderGeometry(2.082, 2.082, 15.762, 48, 1, true, -pi * 0.5, pi)
  const ceiling = mat(0x8e8475, 'castle_wall_slates', 4).clone()
  ceiling.side = T.DoubleSide
  k.mesh(hall, vault, ceiling, 0, 2.333, 0, 1, 1, 1).rotation.x = -pi * 0.5
  for (let i = 0; i < 5; i++) {
    const z = i * 3.06 - 4.547
    arch(k, hall, trim, 0, 2.339, z, 1.835, 0.314, 0.31, 19)
    for (const d of [-1, 1]) {
      const x = d * 1.939
      box(hall, trim, x, 1.131, z, 0.317, 2.292, 0.363)
      box(hall, stone, x, 2.317, z, 0.521, 0.181, 0.463)
      box(hall, stone, x, 0.234, z, 0.511, 0.476, 0.486)
      if ((i + (d + 1) * 0.5) % 3 === 1) {
        const light = group(hall, x * 0.842, 1.93, z)
        light.rotation.y = -d * pi * 0.5
        place(light, 'industrial_caged_sconce', 0, -0.21, 0.01, 0.429)
        localLight(light, 0, 0.036, 0.188, 0xffb861, 3.738, 4.936)
      }
    }
  }
  function parlour() {
    const door = group(hall, 0, 0, -5.683)
    breachDoor(k, door)
    box(door, stone, 0, 4.379, 0, 4.418, 1.101, 0.593)
    const suite = group(hall, 0, 0, -10.546)
    const planks = tiling(mat(0xd2b392, 'wood_floor_worn'), 3.226, 3.726, 'polish')
    box(suite, planks, 0, -0.121, 0, 12.379, 0.234, 10.816)
    const wall = tiling(mat(0xa58061, 'decrepit_wallpaper'), 3.842, 3.294, 'erosion')
    const oak = tiling(mat(0x8f6142, 'dark_wood'), 2.631, 2.621)
    for (let i = 0; i < 4; i++) {
      const side = group(suite, 0, 0, -5.402 + 3.653 * i)
      for (const d of [-1, 1]) box(side, wall, d * 5.891, 2.413, 0, 0.221, 5.727, 3.698)
    }
    box(suite, wall, 0, 2.367, -5.258, 12, 5.694, 0.18)
    box(suite, oak, 0, 5.251, -1.836, 12.378, 0.241, 7.037)
    for (let i = -5; i <= 5; i++) box(suite, oak, i, 5.144, 0, 0.212, 0.224, 10.98)
    for (let i = 0; i < 8; i++) box(suite, oak, 0, 4.928, i * 1.139 - 4.962, 12.07, 0.216, 0.264)
    for (const d of [-1, 1]) {
      box(suite, oak, 0, d < 0 ? 0.097 : 4.762, -5.117, 12.413, 0.254, 0.117)
      place(suite, 'painted_wooden_chair_02', d * 1.748, 0, -0.867, 1.245, -d * 0.471)
    }
    painting(k, suite, -1.05, 2.416, -5.089, 1.23, 1.692, 10830)
    place(suite, 'Rockingchair_01', 0.811, 0, -1.461, 1.449, 0.728)
    place(suite, 'vintage_grandfather_clock_01', 2.67, 0, -3.61, 2.523, -0.516)
    place(suite, 'Chandelier_02', 0, 2.584, 0, 1.317)
    localLight(suite, -1.673, 2.214, 1.61, 0xffb973, 15.837, 7.692)
    localLight(hall, 0, 2.51, 6.38, 0x63a8dd, 5.228, 5.93)
  }
  return { hall, stone, trim, iron, parlour }
}

export function passage(k: Kit) {
  const { box, mat, block } = k
  const { hall, stone, trim, iron, parlour } = passageVault(k)
  block(0, 2.155, 13, 0.943)
  block(0, -2.155, 13, 0.943)
  // Through the west arch, a side view of the same fourteen steps that
  // climb behind the Cyclops. They are outside this room's walk surface.
  const grit = tiling(mat(0x94877a, 'rock_face_03'), 3.981, 3.21, 'erosion')
  const rock = mat(0x826e5a, 'rock_face_03', 1.261)
  const flag = tiling(mat(0x7b7369, 'worn_rock_natural_01'), 3.127, 4.023, 'polish')
  box(hall, flag, 0, -0.19, 13.811, 14, 0.371, 12.467)
  box(hall, grit, 0, 3.102, 19.357, 15.076, 8.274, 0.924)
  box(hall, grit, 0, 7.476, 13.567, 14.743, 0.633, 11.566)
  for (const d of [-1, 1]) {
    box(hall, grit, 6.423 * d, 3.24, 13.533, 1.159, 8.857, 12.161)
    box(hall, grit, 4.043 * d, 3.13, 7.893, 4.244, 7.51, 0.494)
  }
  box(hall, grit, 0, 6.071, 7.91, 5.295, 3.464, 0.806)
  // Arrange clusters of fractured rock around the landing and break up
  // the straight transition from laid masonry to the cave.
  for (let i = 0; i < 98; i++) {
    const a = ((i + 0.384) * 2 * pi) / 98
    const x = 6.671 * Math.sin(a)
    const z = 13.541 + 5.764 * Math.cos(a)
    if (z < 9.334 && Math.abs(x) < 3.02) continue
    const scale = 1.337 + k.random() * 3.149
    const b = k.mesh(hall, rocks[i % 5], rock, x, k.random() * 6.495, z, scale, scale * 1.763, scale)
    b.rotation.set(0.023 * k.random(), i, 0.274 * k.random())
  }
  for (let i = 0; i < 88; i++) {
    const size = 0.062 + k.random() ** 4 * 0.518
    const z = 6.137 + k.random() * 5.582
    const x = (i % 2 ? -1 : 1) * (1.865 - k.random() ** 1.73 * 1.715 + Math.max(0, z - 8) * 0.139)
    const b = k.mesh(hall, gravel[i % 5], rock, x, 0.067 * size, z, size, size * 0.628, size * 1.241)
    b.rotation.y = i * 2.427
  }
  for (let j = 0; j < 48; j++) {
    const x = ((j % 12) - 5.497) * 1.165
    const y = -0.37 + Math.floor(j / 12) * 1.49
    const z = 17.654 + k.random() * 1.597 - Math.abs(x) * 0.376
    const b = k.mesh(hall, rocks[j % 5], rock, x, y, z, 3.17, 2.318 + k.random() * 1.531, 2.54)
    b.rotation.set(0.443 * k.random(), j, 0.403 * Math.cos(j))
  }
  const run = ascent(k, -12.721, 0.557, 2.13, 0.52, 14, 0.226, 0.266, 0)
  for (let j = 0; j < 54; j++) {
    const scale = 0.21 + k.random() ** 2 * 1.15
    const x = 1.329 + k.random() * 0.729
    const z = -0.271 - k.random() * 4.17
    const b = k.mesh(run, rocks[j % 5], rock, x, 0.184 * scale, z, scale, scale * 1.424, scale * 1.253)
    b.rotation.y = j
  }
  localLight(hall, -0.944, 3.742, 11.417, 0x91bee9, 29.147, 9.531)
  localLight(hall, 0.921, 1.412, 11.348, 0xffa15c, 8.661, 5.715)
  parlour()
  rubble(k, 174, 1.795, [stone, trim, iron], 0.741, 1.547, 0)
}
