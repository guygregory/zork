import { stores } from './stores'
import { rupture } from './spray'
import { waiting, toolRack } from './waiting'
import { type Kit, bend, eased, ember, hoop, localLight, shaft, tiling, turn } from './craft'
import { metals, pipe, risers, valve, gauge, spillage, flange } from './foundry'
import { lettering } from './inscription'
import { damPrint } from './print'
import type { State } from './world'

const pi = Math.PI

function notices(k: Kit, x: number, z: number, angle: number) {
  const { group, box, mat, scene, random, mesh, orb } = k
  const board = group(scene, x, 1.984, z)
  board.rotation.y = angle
  const dark = mat(0x746052, 'medieval_wood')
  const paper = mat(0xecdaaf, 'worn_cracked_plaster')
  const brass = mat(0xbf8739)
  box(board, dark, 0, 0, 0, 2.144, 1.616, 0.103)
  box(board, mat(0x716254, 'cracked_concrete_wall'), 0, 0, 0.052, 2.042, 1.514, 0.029)
  for (const d of [-1, 1]) {
    box(board, brass, 0, d * 0.766, 0.082, 2.139, 0.028, 0.059)
    box(board, brass, d * 1.023, 0, 0.082, 0.028, 1.566, 0.059)
  }
  for (let i = 0; i < 8; i++) {
    const sheet = group(board, 0.086 + random() * 0.776, random() * 0.899 - 0.416, 0.073 + 0.0031 * i)
    sheet.rotation.z = 0.4 * random() - 0.242
    box(sheet, paper, 0, 0, 0, 0.253, 0.292 + random() * 0.219, 0.004)
    for (let j = 0; j < 8; j++) {
      box(sheet, dark, -0.046 * random(), j * 0.023 - 0.064, 0.004, 0.113 + random() * 0.062, 0.005, 0.001)
    }
  }
  const poster = damPrint(k, board, -0.536, 0.011, 0.126, 0.801, 1.229)
  poster.rotation.z = 0.047
  const times = damPrint(k, board, 0.387, 0.111, 0.148, 0.49, 0.704, 'schedule')
  times.rotation.z = -0.092
  for (const [x, y] of [
    [-0.641, 0.581],
    [0.359, 0.429],
    [0.755, -0.31],
    [-0.193, 0.461],
  ])
    mesh(board, orb, brass, x, y, 0.161, 0.021, 0.026, 0.027)
}

function queueRails(k: Kit) {
  const { scene, mat, group, block } = k
  const brass = mat(0xbf8739)
  const barrier = mat(0x872e20, 'brown_leather')
  for (let i = 0; i < 3; i++) {
    const z = -3.254 + 1.691 * i
    const g = group(scene, -0.799, 0, z)
    turn(
      g,
      brass,
      0,
      0,
      0,
      [
        [0.19, 0],
        [0.186, 0.04],
        [0.094, 0.074],
        [0.071, 0.123],
        [0.046, 0.153],
        [0.036, 0.218],
        [0.029, 1.068],
        [0.047, 1.09],
        [0.046, 1.147],
        [0.086, 1.177],
        [0.068, 1.237],
        [0, 1.267],
      ],
      16,
    )
    block(-0.799, z, 0.303, 0.312)
    if (i > 0) {
      bend(
        g,
        barrier,
        [
          [0, 1.079, -1.691],
          [0.016, 0.727, -1.211],
          [-0.01, 0.659, -0.826],
          [0.008, 0.74, -0.411],
          [0, 1.079, 0],
        ],
        0.028,
        18,
      )
      block(-0.799, z - 0.846, 0.04, 1.672)
    }
  }
}

export function lobby(k: Kit) {
  const { scene, box, mesh, cyl, mat, group, block, random, place } = k
  const { copper, steel, rust, verdigris } = metals(k)
  const lacquer = tiling(mat(0x8c5742, 'dark_paneled_wood'), 2.47, 2.19)
  lacquer.roughness = 0.44
  const oak = mat(0xb98253, 'dark_wood')
  const stone = mat(0xe0d0b0, 'marble_01', 1.13)
  // Reception counter with a worn stone sill and individual recessed panels.
  const desk = group(scene, -2.772, 0, -1.586)
  box(desk, lacquer, 0, 0.559, 0, 2.926, 1.091, 1.094)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.565
    box(desk, oak, x, 0.552, 0.552, 0.529, 0.857, 0.052)
    box(desk, lacquer, x, 0.561, 0.584, 0.465, 0.781, 0.047)
    box(desk, oak, x, 0.55, 0.609, 0.406, 0.723, 0.036)
    for (const d of [-1, 1]) box(desk, copper, x + 0.219 * d, 0.551, 0.616, 0.012, 0.742, 0.009)
  }
  for (const h of [0.08, 0.988, 1.061]) {
    box(desk, oak, 0, h, 0, 3.032, 0.094, 1.267)
    box(desk, copper, 0, h + 0.047, 0, 3.047, 0.014, 1.293)
  }
  eased(desk, stone, 0, 1.151, 0, 3.217, 0.1, 1.392, 0.021)
  eased(desk, verdigris, 0, 0.617, 0.662, 1.672, 0.347, 0.058, 0.016)
  lettering(k, desk, 'TOURS', 0, 0.619, 0.699, 1.493, 0.241, 'gold')
  for (const x of [-0.921, 0.921]) {
    mesh(desk, cyl, copper, x, 0.178, 0.709, 0.068, 0.229, 0.068).rotation.x = 0.5 * pi
  }
  shaft(k, desk, copper, [-1.31, 0.187, 0.809], [1.31, 0.187, 0.809], 0.05)
  block(-2.77, -1.59, 3.21, 1.45)
  const bell = group(desk, 1.152, 1.201, 0.073)
  turn(bell, steel, 0, 0, 0, [
    [0, 0],
    [0.115, 0],
    [0.108, 0.033],
    [0.061, 0.047],
    [0.026, 0.061],
    [0.007, 0.063],
  ])
  turn(bell, copper, 0, 0, 0, [
    [0.084, 0.044],
    [0.086, 0.059],
    [0.076, 0.099],
    [0.046, 0.127],
    [0.019, 0.128],
    [0.013, 0.15],
    [0.021, 0.157],
    [0, 0.169],
  ])
  place(desk, 'vintage_oil_lamp', -1.233, 1.205, -0.231, 0.562, -0.382)
  const paper = mat(0xffe8bf, 'worn_plaster_wall')
  for (let i = 0; i < 12; i++)
    box(desk, paper, -0.722, 1.208 + i * 0.005, -0.25, 0.263, 0.004, 0.357).rotation.y = random() * 0.179
  // An old hand-painted legend hangs over the counter. The guidebook in
  // front of it and the matching posters all use the same graphic.
  const sign = group(scene, -2.996, 3.513, -1.689)
  for (const d of [-1, 1]) pipe(k, sign, steel, [d * 1.02, 0.34, 0], [d * 1.02, 2.932, 0], 0.012, 0)
  eased(sign, verdigris, 0, 0, 0, 2.769, 0.717, 0.096, 0.033)
  lettering(k, sign, 'FLOOD CONTROL DAM\nNo. 3', 0, 0, 0.054, 2.758, 0.694, 'enamel')
  for (const d of [-1, 1]) {
    box(sign, copper, 0, d * 0.344, 0, 2.79, 0.035, 0.131)
    box(sign, copper, d * 1.363, 0, 0, 0.036, 0.714, 0.131)
  }
  queueRails(k)
  notices(k, -3.078, -5.462, 0.041)
  notices(k, 5.502, -2.817, -pi * 0.5)
  const rack = group(scene, 3.124, 0, -5.27)
  box(rack, verdigris, 0, 0.033, 0, 2.943, 0.061, 0.743)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.553
    const door = group(rack, x, 0, 0.019)
    box(door, verdigris, 0, 1.341, -0.18, 0.549, 2.632, 0.432)
    const hinge = group(door, -0.267, 1.338, 0.069)
    hinge.rotation.y = i === 3 ? -1.218 : -0.01
    box(hinge, rust, 0.253, 0, 0, 0.517, 2.523, 0.071)
    box(hinge, verdigris, 0.257, 0, 0.041, 0.485, 2.49, 0.038)
    for (let j = 0; j < 8; j++) box(hinge, steel, 0.257, 0.762 + j * 0.046, 0.068, 0.284, 0.021, 0.034)
    box(hinge, copper, 0.437, 0, 0.073, 0.024, 0.183, 0.061)
    lettering(k, hinge, String(i + 1).padStart(2, '0'), 0.269, 0.435, 0.069, 0.257, 0.197, 'paint')
  }
  block(3.126, -5.157, 2.863, 0.921)
  lettering(k, scene, 'GREAT UNDERGROUND EMPIRE', 3.11, 3.728, -5.695, 2.986, 0.345, 'cut')
  lettering(k, scene, '783', 3.131, 3.238, -5.689, 1.412, 0.397, 'oxide')
  waiting(k)
  place(scene, 'vintage_suitcase', 1.959, 0.016, -1.421, 0.863, -0.513, 'max')
  place(scene, 'wooden_crate_02', -4.691, 0, -4.912, 0.785, 0.737, 'max')
  place(scene, 'wooden_broom', -4.898, 0.012, -3.71, 1.639, 0.627).rotation.z = 0.235
  place(scene, 'wooden_bucket_01', -4.678, 0, -3.56, 0.442, 1.446)
  place(scene, 'painted_wooden_stool', -2.919, 0, -2.892, 0.772, -0.297)
  for (let j = 0; j < 10; j++) {
    const x = 0.082 + random() * 2.876,
      z = random() * 3.426 - 3.388
    box(scene, paper, x, 0.008 + j * 0.0008, z, 0.216, 0.003, 0.278).rotation.y = random() * 6.281
  }
  localLight(scene, -2.96, 2.29, -2.318, 0xffbf7f, 3.843, 4.036)
  spillage(k, scene, 2.71, -3.193, 1.791, 73)
  spillage(k, scene, -4.326, 0.017, 1.386, 66)
}

function board(k: Kit, s: State) {
  const { scene, group, mat, mesh, box, orb, block } = k
  const { steel, rust, copper, rubber } = metals(k)
  const panel = group(scene, 0, 0, -5.067)
  for (const d of [-1, 1]) {
    box(panel, steel, d * 1.691, 1.051, -0.14, 0.223, 2.061, 0.826)
    for (let j = 0; j < 3; j++) {
      const x = d * (1.41 + j * 0.087)
      bend(
        panel,
        rubber,
        [
          [x, 0.987, 0],
          [x, 0.476, 0.057],
          [x, 0.152, 0.419],
          [x + d * 0.616, 0.017, 1.163 + j * 0.134],
          [x + d * (1.891 + j * 0.167), 0.046, 1.686],
        ],
        0.022,
        17,
      )
    }
    for (let y of [0.306, 0.791, 1.077]) box(panel, steel, d * 1.523, y, -0.061, 0.183, 0.156, 0.773)
  }
  const casing = tiling(mat(0xc0cbbc, 'green_metal_rust'), 2.61, 1.923, 'erosion')
  eased(panel, casing, 0, 1.73, 0, 3.833, 2.307, 0.841, 0.079)
  eased(panel, steel, 0, 1.707, 0.384, 3.721, 2.147, 0.191, 0.029)
  eased(panel, casing, 0, 1.711, 0.47, 3.638, 2.05, 0.102, 0.031)
  for (const d of [-1, 1]) {
    box(panel, rust, 0, 1.698 + d * 0.993, 0.534, 3.586, 0.043, 0.036)
    box(panel, rust, d * 1.773, 1.69, 0.534, 0.042, 1.971, 0.036)
    for (let j = 0; j < 17; j++)
      mesh(panel, orb, steel, -1.736 + j * 0.217, 1.722 + d * 0.962, 0.566, 0.044, 0.044, 0.031)
    for (let j = 0; j < 9; j++)
      mesh(panel, orb, steel, d * 1.747, 0.813 + j * 0.216, 0.561, 0.04, 0.041, 0.034)
    for (let i = 0; i < 6; i++) box(panel, steel, d * 1.34, 2.172 + 0.067 * i, 0.566, 0.53, 0.039, 0.056)
  }
  for (let j = -1; j <= 1; j++) {
    gauge(k, panel, j * 0.602, 2.157, 0.649, 0.186, j === 0 && s.gateReady ? -1.108 : 0.228 + j * 0.72)
    for (let i = 0; i < 5; i++) box(panel, rust, j * 0.627, 0.811 + 0.029 * i, 0.547, 0.439, 0.018, 0.038)
  }
  lettering(k, panel, 'FLOOD CONTROL   •   No. 3', 0, 2.523, 0.546, 2.211, 0.217, 'paint')
  for (const [i, name] of ['Α', 'Β', 'Γ', 'Δ'].entries()) {
    const x = (i - 1.5) * 0.743
    eased(panel, steel, x, 1.436, 0.527, 0.667, 0.795, 0.079, 0.018)
    lettering(k, panel, name, x, 1.768, 0.579, 0.212, 0.151, 'gold')
    for (const d of [-1, 1])
      for (const e of [-1, 1])
        mesh(panel, orb, copper, x + d * 0.272, 1.436 + e * 0.331, 0.583, 0.032, 0.032, 0.029)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.357
    const h = 3.267 + Math.abs(i) * 0.327
    bend(
      panel,
      i % 2 ? steel : rust,
      [
        [x, 2.783, 0],
        [x, h - 0.171, 0],
        [x, h, -0.071],
        [x, h, -0.781],
      ],
      0.031,
      11,
    )
    flange(k, panel, x, 2.928, 0, 0.051, [0, 1, 0], 4)
  }
  block(0, -4.923, 3.754, 1.261)
  lettering(k, panel, '03', 0, 4.078, -0.623, 1.49, 0.677, 'oxide')
  localLight(panel, 0.011, 2.119, 1.463, 0xffcd7a, 1.824, 4.814)
}

export function button(k: Kit, s: State, id: number) {
  const { scene, mesh, cyl, mat, group } = k
  const { steel, copper, rubber } = metals(k)
  const i = [225, 63, 151, 212].indexOf(id)
  const paint = mat([0x2654c7, 0xeeb322, 0x75432d, 0xc32818][i]).clone()
  paint.roughness = 0.273
  const g = group(scene, (i - 1.5) * 0.743, 1.369, -4.498, id)
  mesh(g, cyl, rubber, 0, 0, 0.038, 0.464, 0.115, 0.464).rotation.x = pi * 0.5
  hoop(g, copper, 0, 0, 0.094, 0.225, 0.016)
  hoop(g, steel, 0, 0, 0.103, 0.198, 0.013)
  const down = i === 1 ? s.gateReady : i === 3 ? s.roomLit : i === 0 ? s.flood !== 0 : false
  const button = turn(
    g,
    paint,
    0,
    0,
    down ? 0.061 : 0.101,
    [
      [0, 0],
      [0.184, 0],
      [0.184, 0.057],
      [0.178, 0.077],
      [0.159, 0.086],
      [0, 0.089],
    ],
    36,
  )
  button.rotation.x = pi * 0.5
  button.userData.movable = true
  g.userData.button = button
  if (down) {
    paint.emissive.copy(paint.color)
    paint.emissiveIntensity = 0.371
  }
}

// The offcuts lie on the floor in three loose heaps. A separating-axis
// check avoids two strips sharing a top face, even on a grazing view.
// Try other positions without advancing the room's random sequence.
type Offcut = { x: number; z: number; dx: number; dz: number; length: number; width: number }
function clearOf(a: Offcut, b: Offcut) {
  const x = a.x - b.x,
    z = a.z - b.z
  const dot = Math.abs(a.dx * b.dx + a.dz * b.dz)
  const cross = Math.abs(a.dx * b.dz - a.dz * b.dx)
  return (
    2 * Math.abs(a.dx * x + a.dz * z) >= a.length + dot * b.length + cross * b.width + 0.005 ||
    2 * Math.abs(a.dz * x - a.dx * z) >= a.width + dot * b.width + cross * b.length + 0.005
  )
}

function workArea() {
  const occupied: Offcut[] = []
  return (u: number, v: number, angle: number, length: number, width: number) => {
    for (let i = 0; i < 96; i++) {
      const yaw = angle + 1.36 * i
      const candidate = {
        x: (((u + 0.381966 * i) % 1) - 0.5) * 1.61,
        z: ((v + 0.712037 * i) % 1) * 0.84,
        dx: Math.sin(yaw),
        dz: Math.cos(yaw),
        length,
        width,
      }
      if (!occupied.every((p) => clearOf(p, candidate) || clearOf(candidate, p))) continue
      occupied.push(candidate)
      return { ...candidate, yaw }
    }
    return null
  }
}

export function maintenance(k: Kit, s: State) {
  const { scene, group, mat, box, mesh, orb, place, block, random } = k
  const { steel, rust, copper, verdigris, rubber } = metals(k)
  board(k, s)
  toolRack(k)
  for (const d of [-1, 1]) {
    risers(k, scene, d * 3.398, -5.263, 4.72, 4)
    block(d * 3.398, -5.062, 2.151, 1.37)
    place(scene, 'industrial_caged_sconce', d * 2.132, 2.687, -5.553, 0.523, 0.022)
    mesh(scene, orb, s.roomLit ? ember(0xffce84, 4.414) : steel, d * 2.132, 2.987, -5.371, 0.14, 0.253, 0.137)
    if (s.roomLit) localLight(scene, d * 2.132, 2.947, -5.058, 0xffc389, 6.818, 5.262)
    const line = group(scene, d * 4.71, 0, -4.138)
    pipe(k, line, rust, [0, 0.493, 0], [0, 4.522, 0], 0.202, 3)
    valve(k, line, 0, 1.792, 0.259, 0.342)
    box(line, steel, 0, 0.254, 0, 0.644, 0.521, 0.647)
    bend(
      line,
      verdigris,
      [
        [0, 4.523, 0],
        [0, 4.851, -0.246],
        [0, 4.958, -1.68],
      ],
      0.195,
    )
  }
  for (let j = 0; j < 3; j++)
    pipe(
      k,
      scene,
      j % 2 ? rust : verdigris,
      [5.32, 0.442 + j * 0.317, -4.697],
      [5.32, 0.442 + j * 0.317, 5.756],
      0.129,
      4,
    )
  risers(k, scene, -5.383, -3.013, 5.487, 4, pi * 0.5)
  block(-5.282, -2.951, 0.83, 2.794)
  stores(k, place(scene, 'steel_frame_shelves_01', -5.059, 0, 2.928, 2.428, pi * 0.5), 2.428, 'mill')
  block(-5.026, 3.11, 0.936, 2.633)
  place(scene, 'old_military_compressor', 3.963, 0, -3.061, 2.31, -0.717, 'max')
  block(3.954, -3.017, 1.828, 1.81)
  place(scene, 'tool_cart', 3.783, 0, 2.914, 1.096, -0.634)
  block(3.879, 2.868, 1.013, 1.18)
  place(scene, 'wooden_crate_02', 4.542, 0, 1.342, 0.943, 0.116, 'max')
  place(scene, 'oil_tin', 4.207, 0, 0.638, 0.376, 0.128)
  place(scene, 'wooden_bucket_01', -4.063, 0, 1.938, 0.471, 0.141)
  notices(k, 2.673, 5.493, pi)
  // Last intact bench. Its three story props are placed by the object layer.
  const bench = group(scene, -2.433, 0, -2.612)
  const pine = mat(0xaa7c59, 'weathered_planks')
  for (const d of [-1, 1])
    for (const e of [-1, 1]) {
      box(bench, steel, d * 1.267, 0.43, e * 0.441, 0.081, 0.89, 0.081)
      box(bench, steel, d * 1.267, 0.109, e * 0.441, 0.143, 0.044, 0.172)
    }
  for (const y of [0.317, 0.823]) {
    box(bench, steel, 0, y, 0, 2.716, 0.064, 1.059)
    for (let i = -2; i <= 2; i++) box(bench, pine, 0, y + 0.05, i * 0.206, 2.803, 0.061, 0.198)
  }
  place(bench, 'oil_tin', -1.158, 0.914, -0.23, 0.293, 0.362)
  place(bench, 'cross_pein_hammer', -0.713, 0.411, -0.038, 0.422, 0.212, 'max')
  block(-2.433, -2.61, 2.743, 1.123)
  for (const [x, z] of [
    [-2.577, -1.338],
    [2.546, -1.373],
    [2.829, 1.14],
  ]) {
    const fit = workArea()
    for (let i = 0; i < 14; i++) {
      const u = random(),
        v = random(),
        length = 0.231 + random() * 0.73
      const p = fit(u, v, 2.191 * random(), length, 0.031)
      if (!p) continue
      const h = i % 2 ? 0.043 : 0.026
      box(scene, i % 2 ? pine : steel, x + p.x, h * 0.5, z + p.z, p.width, h, p.length).rotation.y = p.yaw
    }
    for (let i = 0; i < 4; i++) {
      const p = fit(random(), random(), 0, 0.126, 0.126)
      if (p) hoop(scene, copper, x + p.x, 0.015, z + p.z, 0.049, 0.014, 11).rotation.x = pi * 0.49
    }
    spillage(k, scene, x, z, 1.764, 116, 0.648)
  }
  for (let j = 0; j < 3; j++) {
    const d = j * 0.043
    bend(
      scene,
      rubber,
      [
        [-4.171, 0.649, -4.883],
        [-3.483, 0.052, -4.181],
        [-1.168, 0.041, -3.617],
        [-0.545, 0.039, -1.77 + d],
        [0.614, 0.039, -1.329 + d],
        [2.134, 0.047, -2.733 + d],
        [4.277, 0.166, -3.368],
      ],
      0.018,
      32,
    )
  }
  flange(k, scene, 5.246, 1.076, -0.47, 0.151, [-1, 0, 0])
  if (s.visible.some((o) => o.id === 49)) {
    const leak = group(scene, 5.147, 1.076, -0.47, 49)
    mesh(leak, orb, mat(s.flood < 0 ? 0x978564 : 0x191612), 0, 0, 0, 0.132, 0.237, 0.163)
    if (s.flood > 0) rupture(k, leak, s.flood)
  }
}

export function toolChests(k: Kit) {
  const { scene, place, group, block } = k
  const tools = group(scene, 2.631, 0, -1.668, 237)
  place(tools, 'metal_tool_chest', 0, 0, 0, 0.966, -0.618)
  place(tools, 'metal_toolbox', -0.796, 0.009, 0.534, 0.814, 0.188, 'max')
  place(tools, 'metal_toolbox', 0.531, 0.014, 0.648, 0.614, -0.953, 'max')
  block(2.627, -1.476, 1.937, 1.72)
}
