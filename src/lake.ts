import * as T from 'three'
import { type Kit, bend, ember, hoop, localLight, seeded, tiling, turn } from './craft'
import { surfaceFinish } from './lighting'
import { surface } from './water'
import { rocks } from './geology'
import { gantry, gauge, metals, pipe, spillage } from './foundry'
import { arcade } from './undercroft'
import { cleft, serviceGallery, brackets } from './cistern'
import { ascent } from './stonework'
import { lettering } from './inscription'
import { land, crags, relief, shingle, smooth, weathering, driftwood } from './terrain'
import type { State } from './world'

const pi = Math.PI
const shore = 13.2
const bank = (x: number, z: number) => Math.abs(z) - shore + crags(x * 0.28, z * 0.31) * 0.513
function bed(x: number, z: number) {
  const edge = smooth(bank(x, z), -4.33, 0.138)
  const channel = Math.abs(z - 0.764 * Math.sin(x * 0.391))
  const rough = 0.134 * crags(0.474 * x, 0.527 * z) + 0.026 * land(x * 4.718, z * 4.71)
  const y = -2.034 + rough - 0.667 * (1 - smooth(channel, 0.326, 1.57))
  return y * (1 - edge) + edge * (rough * 0.36 - 0.042)
}

function shell(k: Kit, room: T.Group) {
  const { mat, mesh, box, random, place, group } = k
  const stone = surfaceFinish(mat(0xc9d5d2, 'rock_face_03'), 'erosion')
  const basalt = surfaceFinish(mat(0x817b6b, 'dark_rock_02'), 'wear')
  const shale = surfaceFinish(mat(0xcab698, 'rock_boulder_cracked'), 'wear')
  const rock = tiling(mat(0x767972, 'rock_face_03'), 5.21)
  const wall = tiling(mat(0x928570, 'wet_mossy_concrete_wall'), 6.42, 5.78, 'erosion')
  const ceiling = (x: number, z: number) =>
    12.76 + 2.288 * crags(x * 0.127, z * 0.132) - 0.016 * (x * x * 0.43 + z * z * 0.56)
  const skyholes = [
    [-6.821, -4.17, 3.072, 2.686],
    [1.418, 5.492, 2.36, 1.711],
    [-7.512, -13.693, 1.792, 1.296],
    [9.031, -11.187, 1.326, 4.271],
  ]
  const cut = (x: number, z: number) =>
    skyholes.some(
      ([a, b, w, h]) => ((x - a) / w) ** 2 + ((z - b) / h) ** 2 < 1 + land(x * 0.91, z * 1.38) * 0.49,
    )
  relief(k, room, basalt, 55, 49, ceiling, {
    tile: 5.314,
    detail: 3.57,
    vault: true,
    opening: cut,
    tint: (x, _y, z) => 0.612 + 0.371 * land(x * 0.525, z * 0.514),
  })
  const opening = ember(0x93cced, 4.464)
  box(room, opening, 0, 17.959, 0, 51.51, 0.1, 47).castShadow = false
  for (const [x, z, w, d] of skyholes) {
    for (let i = 0; i < 13; i++) {
      const a = (i * 2 * pi) / 13,
        dx = x + w * 1.24 * Math.cos(a),
        dz = z + d * 1.31 * Math.sin(a)
      const h = 1.79 + random() * 3.01
      const b = mesh(room, rocks[i % 5], shale, dx, ceiling(dx, dz) - h * 0.132, dz, 2.31, h, 2.18)
      b.rotation.set(-0.246, a, 0.38)
    }
  }
  for (let d of [-1, 1]) {
    // Break the wall around the playable routes. Above the north stairs
    // leave a high soffit. The two southern galleries diverge at 42 degrees.
    const clearance = d > 0 ? 11.52 : 1.741
    const gap = d > 0 ? 4.127 : 6.223
    for (const side of [-1, 1])
      box(room, rock, side * (26.5 + clearance) * 0.5, 4.941, d * 21.79, 26.5 - clearance, 19, 3.23)
    if (d > 0) box(room, rock, 0, 4.941, 21.79, 6.427, 19, 3.23)
    box(room, rock, 0, gap + 4.58, d * 21.79, 2 * clearance + 0.23, 9.16, 3.23)
    box(room, rock, 0, 4.941, d * 29.42, 53, 19, 3.23)
    for (let u = -3; u <= 3; u++) {
      const x = u * 6.543
      if (Math.abs(x) < 4) continue
      const b = place(
        room,
        u % 2 ? 'rock_face_02' : 'namaqualand_cliff_01',
        x,
        -3.221,
        d * (21.89 + random() * 2.9),
        11.763 + random() * 2.46,
        d > 0 ? pi - 0.326 * random() : random() * 0.237,
        'max',
      )
      b.scale.y = 1.428
      if (Math.abs(x) < 9.18) b.position.y = d > 0 ? 3.936 : 5.987
    }
    for (let i = 0; i < 41; i++) {
      const x = random() * 43 - 21.5
      const z = d * (19.44 + 0.681 * Math.cos(x * 0.47) + random() * 2.91)
      const h = random() * 7.62
      if (Math.abs(x) < 3.489 && h < 8) continue
      const b = mesh(
        room,
        rocks[i % 5],
        i % 3 === 0 ? stone : shale,
        x,
        h,
        z,
        4.331 + random() * 5.024,
        4.978 + random() * 9.259,
        5.24,
      )
      b.rotation.z = 0.73 * random()
      if (Math.abs(x) < clearance + 6.11)
        b.position.y = Math.max(h, gap + 0.621 * Math.max(b.scale.x, b.scale.y))
    }
  }

  // The west fissure and the concrete intake in the east wall line up with
  // the current, even at low water. Standing on the bed reveals their feet.
  box(room, rock, -23.42, 6, 0, 3.22, 21.45, 43)
  cleft(k, room)
  serviceGallery(k, room)
  for (let d of [-1, 1]) {
    place(room, 'coastal_cliff_02', -19.327, -3.57, d * 13.73, 23.8, pi * 0.5 + d * 0.193, 'x').scale.y = 2.47
    place(room, 'rock_face_01', -19.986, 1.724, d * 7.417, 13.318, pi * 0.56, 'max')
    weathering(k, room, -15.931, -2.221, d * 14.193, 13.46, 13.31, pi * 0.5)
    box(room, rock, 22.774, 4.361, d * 16.218, 4.824, 19.187, 13.29)
    place(room, 'namaqualand_cliff_02', 21.536, -3.13, d * 17.616, 17.97, -pi * 0.5, 'max').scale.y = 2.36
  }
  const intake = group(room, 19.34, -3.771, 0)
  intake.rotation.y = -pi * 0.5
  const stoneM = tiling(mat(0xc5bb9f, 'seaworn_stone_tiles'), 3.47)
  const { rust, steel } = metals(k)
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.722
    arcade(k, intake, wall, stoneM, x, 4.69, 0, 1.377, 13.283, 1.154, 0.52)
    box(intake, mat(0x111d21), x, 3.27, -2.23, 4, 7.83, 0.23)
    for (let j = -6; j <= 6; j++) box(intake, rust, x + j * 0.22, 2.83, 0.081, 0.081, 5.931, 0.129)
    box(intake, steel, x, 3.241, 0.121, 2.811, 0.124, 0.333)
    for (const side of [-1, 1]) {
      box(intake, stoneM, x + side * 1.75, 4.746, 0.671, 0.69, 9.74, 1.376)
      box(intake, stoneM, x + side * 1.75, 9.495, 0.634, 0.928, 0.29, 1.659)
    }
    const lamp = ember(0xff994d, 6.3)
    mesh(intake, k.orb, lamp, x, 6.961, 0.871, 0.203, 0.251, 0.198)
  }
  box(intake, wall, 0, 7.487, 1.291, 19.72, 0.458, 1.691)
  lettering(k, intake, 'FLOOD CONTROL    •    III', 0, 8.781, 0.645, 8.123, 1.146, 'paint')
  for (let j = -11; j <= 11; j++) box(intake, rust, 0.861 * j, 8.183, 1.947, 0.067, 1.065, 0.061)
  for (const y of [8.147, 8.672]) box(intake, rust, 0, y, 1.947, 19.131, 0.07, 0.076)
  localLight(intake, 0.15, 6.577, 1.831, 0xffac64, 38.244, 14.27)
  localLight(room, -17.76, 1.979, 0, 0x558da3, 29.248, 8.646)
  // A line of fractured ribs crosses the flooded space.
  const stonePier = tiling(mat(0x9a8b7e, 'castle_brick_07'), 3.34)
  for (const x of [-10.293, 8.836]) {
    const arcadeWall = group(room, x, -3.541, 0)
    arcadeWall.rotation.y = pi * 0.5
    for (let j = -1; j <= 1; j++) {
      // Set the end bay over the maintenance gallery. A regular 9.426 m
      // repeat would put its last pier through the opening and lamp.
      const u = j < 0 ? -11.53 : j * 9.426
      if (j < 0) box(arcadeWall, wall, -5.765, 8.49, 0, 2.122, 17.019, 1.613)
      arcade(k, arcadeWall, stonePier, wall, u, 7.32, 0, 3.917, 17.009, 1.72, 0.82)
      for (const d of [-1, 1]) {
        const at = u + d * 4.596
        box(arcadeWall, wall, at, 3.241, 0, 1.734, 6.482, 3.478)
        for (const y of [3.4, 5.993, 6.4]) box(arcadeWall, stoneM, at, y, 0, 1.936, 0.246, 3.589)
      }
    }
    pipe(k, arcadeWall, rust, [-16.24, 12.384, 1.373], [14.18, 12.384, 1.373], 0.161, 11)
    brackets(k, arcadeWall)
  }
  for (const d of [-1, 1]) {
    for (let n = 0; n < 16; n++) {
      const x = d * (3.473 + random() * 13.14),
        z = (n % 2 ? 1 : -1) * (6.41 + random() * 10.116)
      const w = 0.672 + random() * 2.59
      const y = bed(x, z) - 0.291
      if (Math.abs(z) > 10.784 && Math.abs(x) < 6.423) continue
      mesh(
        room,
        rocks[n % 5],
        n % 3 === 0 ? stone : basalt,
        x,
        y,
        z,
        w * 1.671,
        w * 1.23,
        w * 1.39,
      ).rotation.set(0.18, n * 0.412, 0.693)
    }
  }
}

function tideGauge(k: Kit, p: T.Group, x: number, z: number, rotation: number) {
  const { mat, box, mesh, orb, group } = k
  const { rust, steel } = metals(k)
  const marker = group(p, x, 0, z)
  marker.rotation.y = rotation
  const ivory = mat(0xc9bc8c),
    oxide = mat(0x882f21)
  box(marker, rust, 0, -0.469, 0, 0.378, 5.54, 0.283)
  box(marker, ivory, 0, -0.316, 0.147, 0.297, 4.781, 0.029)
  for (let i = 0; i < 47; i++) {
    const y = -2.64 + i * 0.1
    box(marker, i % 10 < 5 ? oxide : steel, -0.088, y, 0.166, i % 5 === 0 ? 0.114 : 0.061, 0.023, 0.017)
    if (i % 5 === 0) lettering(k, marker, String(1 + i / 5), 0.04, y + 0.041, 0.177, 0.149, 0.178, 'cut')
  }
  for (const y of [-2.671, 1.934]) mesh(marker, orb, rust, 0.079, y, 0.175, 0.027, 0.031, 0.019)
  box(marker, steel, 0, 2.272, 0, 0.627, 0.117, 0.483)
  lamp(k, marker, 0, 2.358, 0)
}

function lamp(k: Kit, p: T.Object3D, x: number, y: number, z: number) {
  const { box, mesh, mat, cyl } = k
  const iron = mat(0x674634, 'rust_coarse_01')
  const g = k.group(p, x, y, z)
  for (const h of [0.011, 0.369]) mesh(g, cyl, iron, 0, h, 0, 0.318, 0.062, 0.318)
  mesh(g, cyl, ember(0xffb44e, 6.324), 0, 0.19, 0, 0.191, 0.337, 0.193)
  for (let j = 0; j < 7; j++) {
    const a = j * 0.8976
    box(g, iron, 0.123 * Math.cos(a), 0.178, 0.123 * Math.sin(a), 0.019, 0.376, 0.018)
  }
  turn(g, iron, 0, 0.38, 0, [
    [0, 0],
    [0.196, 0.026],
    [0.12, 0.083],
    [0.083, 0.094],
    [0.026, 0.12],
    [0, 0.127],
  ])
  localLight(g, 0, 0.216, 0.197, 0xffa951, 5.78, 5.13)
}

// The southern landing has two routes along the water and two canted
// passages into the cliff. Give each a barrel vault, with a second gallery
// bending out of sight. The dark end of the bend isn't flush with the arch.
function gallery(kit: Kit, parent: T.Group, side: number, diagonal: boolean) {
  const k = seeded(kit, (diagonal ? 1103 : 740) + side)
  const { box, mat, mesh, random, group } = k
  const { rust, steel, verdigris } = metals(k)
  const dam = !diagonal && side > 0
  const r = diagonal ? 1.129 : 1.667
  const spring = diagonal ? 1.816 : 2.063
  const floor = tiling(mat(0x908374, 'worn_rock_natural_01'), 2.413, 2.397, 'polish')
  const blocks = tiling(
    mat(diagonal ? 0xbca68b : 0x7e948e, dam ? 'brick_wall_005' : 'castle_brick_07'),
    2.518,
    2.742,
    'erosion',
  )
  const dim = tiling(mat(0x575853, 'rock_face_03'), 2.1, 2.469, 'erosion')
  const dark = mat(0x04070b, '', 1, true)
  const dir = diagonal ? -side : side
  for (let n = 0; n < 2; n++) {
    const bay = group(parent, dir * n * (diagonal ? 0.92 : 1.38), 0, -n * 4.83)
    bay.rotation.y = -dir * n * 0.629
    const length = n ? 5.231 : 4.684
    const start = n ? 1.128 : 0.146
    const z = start - length * 0.5
    box(bay, floor, 0, -0.167, z, r * 2 + 0.37, 0.335, length)
    arcade(k, bay, blocks, steel, 0, spring, z, r, spring + r + 0.53, length, 0.054)
    for (const d of [-1, 1]) {
      box(bay, blocks, d * (r + 0.431), 1.342, z, 0.86, 3.91, length).userData.solidBox = true
      box(bay, dim, d * (r - 0.059), 0.093, z, 0.162, 0.213, length)
      if (!n) {
        const x = d * (r - 0.137)
        pipe(k, bay, d === 1 ? rust : verdigris, [x, 0.822, -0.872], [x, 0.822, -3.937], 0.039, 2)
        for (const off of [-1.071, -2.401, -3.688]) box(bay, steel, x, 0.441, off, 0.044, 0.784, 0.043)
      }
    }
    if (n) {
      box(bay, dark, 0, 1.98, -3.93, 2 * r + 0.14, 4.022, 0.189)
    } else {
      const arch = group(bay, 0, 0, -2.601)
      arcade(k, arch, dim, steel, 0, spring, 0, r - 0.112, spring + r + 0.21, 0.37, 0.173)
      for (let i = 0; i < 39; i++) {
        const w = 0.035 + 0.219 * random() ** 2
        const pebb = mesh(
          arch,
          rocks[i % 5],
          dim,
          (i % 2 ? 1 : -1) * (0.364 + random() * (r - 0.492)),
          0.015,
          random() * 4.147 - 1.627,
          w * 1.34,
          w * 0.82,
          w,
        )
        pebb.rotation.set(0.423 * random(), i, 0.287)
      }
      // A return wall with a corbel, leaving one side of the hall open.
      box(bay, dim, -dir * (r * 0.821), 1.831, -4.301, r * 1.24, 3.841, 0.548)
      box(bay, blocks, -dir * (r * 0.821), 2.132, -4.028, r * 1.239, 0.213, 0.266)
      const color = side === 1 ? 0x9acffa : 0xffb45b
      const glow = group(bay, dir * r * 0.64, spring + 0.041, -3.212)
      mesh(glow, k.cyl, rust, 0, r * 0.43, 0, 0.027, r, 0.027)
      for (const y of [0.133, -0.136]) mesh(glow, k.cyl, steel, 0, y, 0, 0.217, 0.057, 0.217)
      mesh(glow, k.cyl, ember(color, 4.421), 0, 0, 0, 0.143, 0.272, 0.143)
      localLight(glow, 0, -0.214, 0.346, color, 9.186, 6.726)
    }
  }
}

// Delivery pipes between the two diagonal galleries. Mineral deposits and
// two old manometers mark the return run just below the overhead gantry.
function returnPipes(k: Kit, p: T.Group) {
  const { box, mat, mesh, cyl, orb } = k
  const { steel, copper, verdigris, rust, rubber } = metals(k)
  const bed = tiling(mat(0x9f967f, 'wet_mossy_concrete_wall'), 2.71, 1.84, 'erosion')
  box(p, bed, 0, 1.522, -0.375, 5.798, 3.321, 0.712)
  for (let j = 0; j < 3; j++) {
    const y = 0.342 + j * 0.349
    const r = j === 0 ? 0.142 : 0.098
    pipe(k, p, j === 2 ? verdigris : steel, [-3.141, y, 0.337], [3.221, y, 0.337], r, 4 - j)
    for (const x of [-2.42, -0.667, 0.657, 2.416]) box(p, rust, x, y, 0.166, 0.093, r * 2.31, 0.399)
  }
  for (const d of [-1, 1]) {
    const x = d * 1.286
    pipe(k, p, steel, [x, 1.047, 0.316], [x, 2.283, 0.316], 0.101, 1)
    bend(
      p,
      steel,
      [
        [x, 2.261, 0.316],
        [x, 2.416, 0.283],
        [x, 2.494, 0.143],
        [x, 2.504, -0.281],
      ],
      0.101,
    )
    gauge(k, p, x, 1.847, 0.533, 0.218, d * 0.828, 'lb/in²')
    for (let j = 0; j < 9; j++) {
      const h = 1.227 + 0.173 * j
      mesh(p, cyl, copper, x + 0.326 * d, h, 0.079, 0.037, 0.031, 0.037).rotation.x = pi * 0.5
      box(p, steel, x + 0.326 * d, h, 0.031, 0.147, 0.014, 0.092)
    }
    pipe(k, p, verdigris, [x * 1.643, 0.021, 0.217], [x * 1.643, 4.921, 0.217], 0.146, 4)
    box(p, steel, x * 1.643, 0.186, 0.192, 0.49, 0.336, 0.542)
    bend(
      p,
      rubber,
      [
        [x, 0.92, 0.437],
        [x * 0.852, 1.419, 0.468],
        [x * 0.753, 2.371, 0.124],
        [x * 1.278, 2.986, 0.091],
        [x * 1.424, 3.16, 0.079],
        [x * 1.58, 4.769, 0.113],
      ],
      0.026,
      25,
    )
  }
  box(p, verdigris, 0, 2.111, 0.12, 1.416, 0.652, 0.118)
  lettering(k, p, 'FLOOD CONTROL\nNo. 3', 0, 2.111, 0.186, 1.41, 0.642, 'enamel')
  for (const d of [-1, 1])
    for (const h of [-1, 1]) mesh(p, orb, copper, d * 0.658, 2.111 + h * 0.267, 0.194, 0.032, 0.032, 0.027)
}

function landing(k: Kit, p: T.Group, north: boolean) {
  const { group, place, box, mat, mesh, random } = k
  const d = north ? -1 : 1
  const point = group(p, 0, 0, shore * d)
  if (north) point.rotation.y = pi
  const wood = tiling(mat(0xaa8d72, 'weathered_planks'), 2.154, 1.766)
  const wet = mat(0x8b724d, 'bark_brown_02')
  const { rust, steel } = metals(k)
  const pier = group(point, -3.693, 0.132, -2.991)
  pier.rotation.y = 0.091
  for (let i = 0; i < 19; i++) {
    if (i === 1 || i === 6) continue
    const z = -3.274 + i * 0.334
    const board = box(pier, wood, -0.027 + random() * 0.153, -0.017 * random(), z, 1.984, 0.106, 0.33)
    board.rotation.z = (random() - 0.571) * 0.073
    board.rotation.x = i === 2 ? -0.14 : (random() - 0.5) * 0.117
    if (i % 3 === 2)
      for (const end of [-1, 1]) mesh(pier, k.cyl, rust, end * 0.811, 0.063, z, 0.039, 0.009, 0.039)
  }
  const rope = mat(0xdcc196, 'hessian_380')
  for (let dir of [-1, 1]) {
    const x = dir * 0.843
    box(pier, wood, x, -0.167, 0, 0.147, 0.249, 6.873)
    for (let j = 0; j < 4; j++) {
      const z = -3.141 + j * 2.123
      const h = 3.47 + 0.341 * random()
      const post = mesh(pier, k.cyl, wet, x, -2.91 + h * 0.5, z, 0.273, h, 0.273)
      post.rotation.z = (random() - 0.5) * 0.086
      mesh(pier, k.cyl, rust, x, h - 2.983, z, 0.302, 0.064, 0.302)
      if (!j && !north && dir === -1) lamp(k, pier, x, h - 2.862, z)
      if (j < 3)
        bend(
          pier,
          rope,
          [
            [x, 0.456, z],
            [x + 0.05, 0.208, z + 1],
            [x, 0.479, z + 2.123],
          ],
          0.029,
          17,
        )
    }
  }
  for (let j = 0; j < 7; j++) {
    hoop(pier, rope, -0.295, 0.096 + j * 0.041, 1.857, 0.367 - 0.112 * random(), 0.02, 38).rotation.x = 1.568
  }
  place(pier, 'wooden_bucket_01', 0.069, 0.037, -1.681, 0.456, 0.78)
  place(point, 'wine_barrel_01', -4.244, -0.046, 0.831, 1.218, -0.71)
  place(point, 'wooden_crate_02', -3.434, -0.028, 1.16, 0.831, 0.31, 'max')
  place(point, 'pine_roots', 2.69, -0.292, 0.721, 1.716, -1.73, 'max')
  tideGauge(k, point, 2.362, -1.457, -0.37)
  for (let i = 0; i < 8; i++) {
    const x = 3.89 + random() * 2.692,
      z = -1.346 + random() * 4.316
    // Keep the largest outcropping back from the south-east arch and
    // the approach to the maintenance walkway. Preserve the random stream.
    const verge = north ? z : Math.min(z, 5.117 + (x - 5.378) / Math.tan(0.738) - 2.34)
    place(point, 'rock_moss_set_01', x, -0.326, verge, 1.178 + random() * 0.971, random() * pi, 'max', i)
  }
  const path = group(point, 0, 0, 6.368)
  path.rotation.y = pi
  const blocks = tiling(mat(0x9db0a8, 'castle_brick_07'), 2.34)
  if (north) {
    for (let i = -1; i <= 1; i++)
      if (i) box(path, blocks, i * 2.666, 3.163, 0, 2.42, 6.764, 2.391).userData.solidBox = true
    arcade(k, path, blocks, steel, 0, 3.691, -0.437, 1.531, 7.894, 2.913, 0.475)
    place(point, 'wooden_bucket_01', 1.471, 0.039, 3.577, 0.42, 0.138)
  } else {
    for (const side of [-1, 1]) {
      const gate = group(point, side * 5.378, 0, 5.117)
      gate.rotation.y = pi + side * 0.738
      arcade(k, gate, blocks, wood, 0, 1.826, 0, 1.126, 4.493, 1.62, 0.216)
      gallery(k, gate, side, true)
      for (const d of [-1, 1]) {
        box(gate, blocks, d * 1.871, 2.171, -0.291, 1.119, 4.916, 1.816).userData.solidBox = true
        const dress = place(gate, 'rock_face_01', d * 2.794, -0.492, -0.636, 4.394, d * 0.614, 'max')
        dress.scale.set(0.596, 1.821, 0.615)
      }
      const tunnel = group(point, side * 8.235, 0, 0)
      tunnel.rotation.y = -side * pi * 0.5
      arcade(k, tunnel, blocks, steel, 0, 2.08, 0, 1.664, 7.819, 2.571, 0.551)
      for (const t of [-1, 1])
        box(tunnel, blocks, t * 2.383, 3.662, 0, 1.54, 7.714, 1.926).userData.solidBox = true
      gallery(k, tunnel, side, false)
      lamp(k, tunnel, -1.966, 1.874, 1.407)
    }
    returnPipes(k, path)
    gantry(k, path, 1.764, 5.091, 14.761, 1.36)
    pipe(k, path, rust, [-11.911, 5.419, 2.25], [11.716, 5.419, 2.25], 0.157, 8)
  }
  spillage(k, point, -1.14, 1.814, 1.729, 143, 0.71)
}

export const reservoir = (s: State) => [95, 123, 191].includes(s.here)
export function lake(kit: Kit, s: State) {
  const k = seeded(kit, 123)
  const { scene, group, mat, random, block, place } = k
  const north = s.here === 191,
    middle = s.here === 95
  const originZ = middle ? 0 : north ? shore : -shore
  const level = s.lowTide ? (s.gatesOpen ? -2.349 : -1.512) : s.gatesOpen ? -0.689 : -0.282
  const originY = middle ? (s.lowTide && !s.boat ? 2.038 : -level) : 0
  // A single light space covers both galleries, both banks and the
  // stream. Coordinates relative to the player change between visits.
  const lighting = kit.lightField
  lighting.airRange = 34
  const center = new T.Vector3(0, originY, originZ)
  lighting.sun.position.add(center)
  lighting.sun.target.position.add(center)
  scene.userData.tide = new T.Vector2(level + originY, originY - 0.282)
  const room = group(scene, 0, originY, originZ)
  const mud = surfaceFinish(mat(0xbead99, 'brown_mud_rocks_01'), 'wear')
  mud.roughness = 0.687
  mud.normalScale.setScalar(0.468)
  relief(k, room, mud, 46, 44, bed, {
    tile: 2.694,
    detail: 4.828,
    tint: (x, y, z) => 0.815 + 0.279 * crags(x * 0.82, z * 0.748) + 0.15 * smooth(y, -0.131, 0.02),
  })
  shell(k, room)
  landing(k, room, false)
  landing(k, room, true)
  const stair = ascent(k, 0, originZ - shore - 3.341, 2.11, 0, 12, 0.233, 0.264, north ? 177 : 0)
  stair.position.y = originY
  shingle(
    k,
    room,
    bed,
    (f) => [(f - 0.5) * 27, (f > 0.5 ? 1 : -1) * 1.853 + random() * 2.618 - 1.464],
    427,
    1.376,
  )
  for (let d of [-1, 1]) {
    shingle(k, room, bed, (f) => [f * 16.724 - 8.362, d * (10.346 + random() * 3.922)], 396, 1.144)
    for (let j = 0; j < 16; j++) {
      const x = 9.241 * random() - 4.69,
        z = d * (10.779 + random() * 2.326)
      place(
        room,
        'namaqualand_stones_01',
        x,
        bed(x, z) - 0.119,
        z,
        0.375 + random() * 0.861,
        random() * pi,
        'max',
        j,
      )
    }
  }
  if (middle && !s.boat) {
    const x = -0.618,
      z = 1.621
    scene.userData.trunk = [x, bed(x, z) + originY - 0.056, z]
    driftwood(k, room, bed, 1.997, -1.847, 3.636, 0.978)
    block(1.997, -1.847, 1.461, 2.336)
  }
  if (north) {
    const x = -0.744,
      z = 0.24
    scene.userData.pump = [x, bed(x, z - originZ), z]
    scene.userData.thresholds = { north: 3.441 }
  }
  if (!middle) {
    if (!north) block(0, 6.228, 5.971, 1.53)
    const d = north ? -1 : 1
    block(-3.727 * d, -2.638 * d, 2.361, 7.614)
    block(2.359 * d, -1.452 * d, 0.394, 0.381)
    block(4.85 * d, -0.534 * d, 2.738, 3.913)
  }
  scene.userData.reservoirPlane = surface(k, {
    height: level + originY,
    z: originZ,
    width: 41,
    length: 31,
    flow: [s.gatesOpen ? 0.449 : 0.08, 0.009],
    chop: s.lowTide ? 0.334 : 0.231,
    color: 0x154e4d,
    rapids: [[16.18, originZ, 2.87, 6.61]],
  })
  scene.userData.berth =
    middle && s.boat ? { x: 0, y: level + originY - 0.19, z: 0, yaw: -1.239, afloat: true } : undefined
  scene.userData.ground = (x: number, z: number) => bed(x, z - originZ) + originY
  return (x: number, z: number) =>
    Math.abs(x) < 6.87 && Math.abs(z) < 6.748 && (s.lowTide || bed(x, z - originZ) > level + 0.09)
}
