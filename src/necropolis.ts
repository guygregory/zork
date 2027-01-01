import * as T from 'three'
import type { State } from './world'
import { type Kit, arch, bend, eased, ember, hoop, localLight, seeded, shaft, tiling, turn } from './craft'
import { interior, sculpt } from './library'
import { quartz } from './glass'
import { lettering } from './inscription'
import { brazier, plinth } from './stonework'

const pi = Math.PI

export function skull(k: Kit, p: T.Object3D, x: number, y: number, z: number, size = 1, crystal = false) {
  const bone = k.mat(0xdfceab)
  bone.vertexColors = true
  bone.roughness = 0.58
  const mesh = sculpt(p, 'relic', crystal ? quartz(interior()) : bone, x, y, z)
  mesh.scale.setScalar(size)
  return mesh
}

export function skeleton(k: Kit, p: T.Object3D, complete = true) {
  const { mat, mesh, orb } = k
  const bone = mat(0xd0bd9c, 'leather_white')
  const head = skull(k, p, 0, 0.116, 0.08, 1.187)
  head.rotation.set(-0.986, -0.489, 0.419)
  head.userData.rest = 0
  const longBone = (a: number[], b: number[], w: number) => {
    shaft(k, p, bone, a, b, w)
    for (const v of [a, b]) mesh(p, orb, bone, v[0], v[1], v[2], w * 1.496, w * 1.318, w * 1.431)
  }
  for (let i = 0; i < 22; i++) {
    const r = 0.077 - 0.026 * Math.sin(i * 0.19)
    mesh(p, orb, bone, 0, 0.056, -0.02 - i * 0.029, r, 0.085, 0.04)
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const r = 0.131 + 0.043 * Math.sin(i * 0.41)
      const z = -0.08 - i * 0.044
      bend(
        p,
        bone,
        [
          [0, 0.068, z],
          [r * d, 0.104, z - 0.057],
          [r * d, 0.19, z - 0.063],
          [0.041 * d, 0.233, z - 0.022],
        ],
        0.011,
        10,
        6,
      )
    }
    longBone([0, 0.106, -0.132], [0.192 * d, 0.167, -0.098], 0.042)
    mesh(p, orb, bone, d * 0.09, 0.079, -0.625, 0.174, 0.11, 0.189).rotation.z = 0.532 * d
    if (!complete) continue
    const elbow = [0.273 * d, 0.035, -0.411]
    longBone([0.21 * d, 0.123, -0.108], elbow, 0.037)
    longBone(elbow, [0.386 * d, 0.037, -0.613], 0.026)
    longBone([0.3 * d, 0.036, -0.412], [0.404 * d, 0.029, -0.597], 0.027)
    longBone([d * 0.095, 0.074, -0.625], [d * 0.192, 0.046, -1.047], 0.054)
    longBone([d * 0.189, 0.055, -1.08], [d * 0.248, 0.041, -1.463], 0.041)
    longBone([d * 0.23, 0.054, -1.078], [d * 0.275, 0.034, -1.413], 0.027)
    for (let j = 0; j < 4; j++) {
      const x = (0.367 + 0.017 * j) * d
      longBone([x, 0.026, -0.646], [x + 0.027 * d, 0.017, -0.704 + 0.016 * Math.cos(j)], 0.012)
    }
  }
}

export function underworld(k: Kit, s: State) {
  const { scene, group, box, mesh, orb, cyl, mat, random, block, place } = seeded(k, 3813)
  // The two rooms meet beneath the same ribbed vault. Building the gate,
  // funerary niches and remains in shared coordinates makes them line up
  // from either side, even when seen at a grazing angle through the bars.
  const span = 10.694,
    threshold = s.here === 38
  const room = group(scene, 0, 0, threshold ? 0 : -span)
  room.rotation.y = pi
  const crypt = group(scene, 0, 0, threshold ? span : 0)
  const stone = tiling(mat(0x8b827b, 'castle_brick_07'), 3.25, 2.47, 'erosion')
  const cutStone = mat(0x9e9385, 'wet_mossy_concrete_wall', 1.24)
  const black = mat(0x775c4a, 'rust_coarse_01', 1.43)
  const bronze = mat(0xbf8739)
  const ivory = mat(0xb7966c, 'leather_white')
  const dying = ember(0xc84d19, 1.93)
  {
    const gate = group(room, 0, 0, -4.314)
    for (const d of [-1, 1]) {
      const x = d * 2.115
      box(gate, stone, x, 2.066, 0, 0.88, 4.255, 0.922)
      for (let j = 0; j < 8; j++) {
        box(gate, cutStone, x, j * 0.462 + 0.178, 0.122, 0.889, 0.451, 0.901)
        if (j % 2 === 1) box(gate, black, x, j * 0.462 + 0.174, 0.132, 0.948, 0.043, 0.999)
      }
      box(gate, stone, x, 4.032, 0.176, 1.19, 0.573, 1.19)
      const pivot = group(gate, d * 1.717, 0, 0.328)
      pivot.rotation.y = d * 1.459
      for (let i = 0; i < 10; i++) {
        const x = -d * (i + 0.5) * 0.167
        const h = 2.41 + 1.034 * Math.sin(0.528 + i * 0.11)
        mesh(pivot, cyl, black, x, 0.244 + h * 0.461, 0, 0.047, h, 0.046)
        turn(
          pivot,
          bronze,
          x,
          h + 0.087,
          0,
          [
            [0.014, -0.075],
            [0.066, 0.023],
            [0, 0.221],
          ],
          5,
        )
        for (const y of [0.358, 1.886, 2.47]) mesh(pivot, orb, bronze, x, y, 0.064, 0.057, 0.057, 0.063)
        if (i % 2 === 0) hoop(pivot, black, x - 0.086 * d, 2.172, 0.046, 0.159, 0.023, 18)
      }
      for (const y of [0.361, 1.884, 2.464]) box(pivot, black, -d * 0.845, y, 0, 1.723, 0.117, 0.099)
      bend(
        pivot,
        black,
        [
          [-d * 0.024, 3.113, 0.032],
          [-d * 0.811, 3.451, 0.032],
          [-d * 1.672, 3.483, 0.032],
        ],
        0.059,
      )
      for (const y of [0.426, 1.841, 3.07]) mesh(pivot, cyl, bronze, 0, y, 0.039, 0.113, 0.274, 0.11)
      if (threshold) block(-x, 3.881, 1.12, 1.938)
    }
    arch(k, gate, cutStone, 0, 2.084, 0.061, 1.653, 0.471, 0.852, 17)
    eased(gate, cutStone, 0, 4.503, 0.472, 5.437, 0.938, 0.901, 0.043)
    lettering(k, gate, 'Abandon every hope\nall ye who enter here!', 0, 4.512, 0.948, 4.687, 0.841, 'gold')
    for (const d of [-1, 1]) box(gate, bronze, 0, 4.505 + d * 0.442, 0.943, 5.477, 0.038, 0.071)
    for (let i = 0; i < 21; i++) {
      const x = (i - 10) * 0.221
      const r = 0.037 + random() * 0.219
      box(gate, stone, x, 4.937 + r * 0.445, 0.435, 0.197, r, 0.654)
    }

    localLight(room, 0, 1.343, -4.971, 0xff6939, 14.81, 7.912)
    localLight(room, 0.12, 1.612, -1.82, 0x8fdfe6, 5.38, 5.73)
    if (threshold) localLight(gate, 0, 4.542, 2.14, 0xffad67, 6.181, 3.248)
    else localLight(room, -0.182, 3.494, 3.781, 0x99cddb, 8.945, 7.52)
    vault(seeded(k, 1073), room)
    recess(seeded(k, 1338), threshold ? crypt : room)
  }
  // Soot-blackened stone, grinning skulls and collapsed rib cages are shared
  // with the remains of the lone adventurer in the maze.
  const pile = group(crypt, -3.116, 0, -2.073, 144)
  for (let i = 0; i < 24; i++) {
    const x = random() * 1.194 - 0.54,
      z = random() * 1.99 - 1.267
    const y = Math.max(0.031, 0.483 - Math.hypot(x, z) * 0.427) * random()
    const head = skull(k, pile, x, y, z, 1.081 + 0.388 * random())
    head.rotation.set(-random(), random() * 2.263 - 0.906, random() - 0.5)
    head.userData.rest = Math.max(0, y - 0.071)
    for (let n = 0; n < 2; n++) {
      const angle = random() * 6.28
      const start = [x + 0.314 * Math.cos(angle), y + 0.084, z + 0.314 * Math.sin(angle)]
      shaft(k, pile, ivory, [x, y + 0.041, z], start, 0.041)
      mesh(pile, orb, ivory, start[0], start[1], start[2], 0.062, 0.071, 0.067)
    }
  }
  for (let i = 0; i < 3; i++) {
    const rib = group(pile, 0.654 * i, 0.136 * i, -0.409 + i * 0.489)
    rib.rotation.y = 0.72 * i + 0.431
    skeleton(k, rib, false)
  }

  // The remains extend past the nearest statue, so they can be seen
  // between the gateposts without looking behind the stone pedestal.
  for (let i = 0; i < 3; i++) {
    const body = group(pile, 1.392 + i * 0.183, 0.034 + i * 0.079, -0.163 + i * 0.31)
    body.rotation.y = 0.614 - i * 0.811
    skeleton(k, body, i !== 1)
  }
  for (let i = 0; i < 7; i++) {
    const head = skull(
      k,
      pile,
      0.983 + 0.932 * random(),
      0.128 + 0.057 * random(),
      -0.831 + 0.886 * random(),
      1.27,
    )
    head.rotation.set(random() * 0.971, -2.371 * random(), random() - 0.5)
    head.userData.rest = 0
  }
  if (!threshold) block(-3.113, -2.13, 1.72, 2.279)
  const ribs = seeded(k, 7321)
  for (const d of [-1, 1]) {
    for (const hall of [room, crypt]) {
      const target = group(hall, d * 2.147, 0, -0.938)
      plinth(k, target, cutStone, 0.374, 1.06, black)
      brazier(ribs, target, 0, 0, 1.361, 0.902)
    }
    block(d * 2.147, threshold ? 0.938 : -0.938, 0.786, 0.78)
    place(crypt, 'gothic_statue', d * 2.121, -0.046, -3.867, 3.492, -d * 0.393)
    localLight(crypt, d * 2.211, 0.397, -3.16, 0xab896d, 9.41, 5.702)
    if (!threshold) block(d * 2.121, -3.867, 1.07, 0.933)
  }
  ossuary(seeded(k, 9913), crypt, threshold)
  const stones = group(crypt, 1.391, 0.001, -2.392)
  plinth(k, stones, cutStone, 0.486, 0.459, black)
  turn(
    stones,
    bronze,
    0,
    0.469,
    0,
    [
      [0, 0],
      [0.275, 0],
      [0.281, 0.026],
      [0.227, 0.04],
      [0.16, 0.048],
      [0.127, 0.079],
      [0.133, 0.097],
      [0.196, 0.13],
      [0.208, 0.166],
      [0.184, 0.163],
      [0.155, 0.153],
      [0, 0.153],
    ],
    44,
  )
  for (let j = 0; j < 24; j++) {
    const a = (j * pi) / 12
    mesh(stones, orb, black, 0.199 * Math.sin(a), 0.593, 0.199 * Math.cos(a), 0.026, 0.026, 0.026)
  }
  if (!threshold) block(1.391, -2.392, 0.934, 0.937)
  if (threshold && s.skullInCrypt) {
    const relic = skull(k, stones, 0, 0.61, 0, 1.941, true)
    relic.rotation.y = -0.576
    relic.userData.transient = true
  }
  localLight(crypt, 1.661, 1.397, -2.177, 0x7cd6ea, 4.958, 3.48)
  for (let i = 0; i < 57; i++) {
    const x = random() * 8 - 4,
      z = -4.251 + random() * 0.846
    if (Math.abs(x) < 1.038) continue
    const b = mesh(crypt, k.rock, i % 7 ? stone : dying, x, 0.014, z, random() * 0.31 + 0.134, 0.187, 0.32)
    b.rotation.y = i
  }
  scene.fog = new T.FogExp2(0x482324, 0.047)
}

// With the scan decoded, bring the lowest point of the jaw or cranium
// down to its support. The piled heads use the local height of the heap.
export function settleBones(scene: T.Scene) {
  const bounds = new T.Box3(),
    base = new T.Vector3()
  scene.traverse((o) => {
    const h = o.userData.rest
    if (h === undefined || !o.parent) return
    o.parent.getWorldPosition(base)
    bounds.setFromObject(o, true)
    if (!bounds.isEmpty()) o.position.y += base.y + h - 0.003 - bounds.min.y
  })
}

// A passage of worn flagstones below two concentric barrel vaults. Deep
// abutments intersect the irregular edges of the cave shell on both sides.
function vault(k: Kit, room: T.Group) {
  const { mat, box, group, mesh, rock, random } = k
  const stone = tiling(mat(0x7b6d60, 'castle_brick_07'), 2.148, 1.657, 'erosion')
  const rim = tiling(mat(0xaba292, 'worn_rock_natural_01'), 1.038, 1.74, 'erosion')
  const strata = tiling(mat(0x8a685d, 'rock_face_03'), 3.831, 2.319, 'erosion')
  const flag = tiling(mat(0xc9bcb2, 'slate_floor_03'), 2.784, 2.124, 'polish')
  const g = group(room, 0, 0, -5.361)
  arch(k, g, stone, 0, 2.07, 0, 1.819, 0.631, 2.651, 17)
  for (const z of [-0.641, 0.268, 1.148]) {
    arch(k, g, rim, 0, 2.07, z, 1.77, 0.278, 0.21, 17)
    for (const d of [-1, 1]) {
      box(g, rim, d * 1.904, 1.019, z, 0.268, 2.046, 0.217)
      for (const h of [0.115, 1.967]) eased(g, rim, d * 1.917, h, z, 0.408, 0.203, 0.371)
    }
  }
  for (const d of [-1, 1]) {
    box(g, stone, d * 2.622, 1, 0, 1.55, 2.148, 2.73)
    box(g, strata, d * 3.284, 2.9, 0, 1.943, 6, 1.284)
    for (let i = 0; i < 52; i++) {
      const y = random() * 5.871
      const x = d * (2.356 + random() * 0.965)
      const b = mesh(g, rock, strata, x, y, random() * 1.319 - 0.659, 0.951 + random() * 0.697, 1.15, 1.927)
      b.rotation.set(0.272 * random(), random() * 0.8, random() * 0.53)
    }
  }
  box(g, strata, 0, 5.73, 0, 7.519, 2.851, 2.556)
  for (let j = -3; j <= 3; j++) {
    for (let i = -2; i <= 2; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * 0.857
      eased(g, flag, x, -0.057, j * 0.468, 0.851, 0.137 + random() * 0.027, 0.462, 0.018)
    }
  }
}

// Only the far chamber needs a return wall. The near one already has a
// detailed rock shell and the stairs used by the player.
function recess(k: Kit, g: T.Group) {
  const { mat, box, mesh, rock, random } = k
  const basalt = tiling(mat(0x80716c, 'rock_face_03'), 2.361, 2.968, 'erosion')
  const floor = tiling(mat(0xd5beab, 'dry_riverbed_rock'), 4.83, 4.35, 'polish')
  box(g, floor, 0, -0.155, 0.47, 14, 0.285, 10.98)
  box(g, basalt, 0, 3.512, 5.923, 14, 7.911, 0.622)
  box(g, basalt, 0, 6.307, 0, 14, 1.26, 12.483)
  for (const d of [-1, 1]) box(g, basalt, d * 5.927, 3, 0, 1.297, 7.237, 12.978)
  for (let i = 0; i < 138; i++) {
    const a = ((i + random()) * 4.314) / 138 - 2.157
    const r = 4.763 + random() * 0.773
    const b = mesh(
      g,
      rock,
      basalt,
      Math.sin(a) * r,
      random() * 5.343,
      Math.cos(a) * r,
      1.744,
      2.12 + random(),
      1.746,
    )
    b.rotation.set(random() * 0.391, a, random() * 0.681)
  }
}

// A bank of Roman-style funerary niches cut into the south wall. Low relief
// rims, finger holds and lids catch the torch from below as the player turns.
function ossuary(k: Kit, room: T.Group, distant: boolean) {
  const { group, mat, mesh, orb, box, random } = k
  const g = group(room, 0, 0, 4.674)
  g.rotation.y = pi
  const ash = tiling(mat(0x746c65, 'dark_rock_02'), 2.137, 2.514, 'erosion')
  const face = tiling(mat(0xa6a293, 'worn_rock_natural_01'), 1.933, 2.717, 'erosion')
  const pots = [
    mat(0x906345, 'leather_white'),
    mat(0x472f24, 'rust_coarse_01'),
    mat(0x6b8177, 'leather_white'),
  ]
  const gold = mat(0xbf8739)
  const wax = mat(0xdec194, 'leather_white')
  const coal = ember(0xff853e, 4.719)
  box(g, ash, 0, 1.582, -0.316, 4.46, 3.118, 0.326)
  box(g, face, 0, 0.193, 0.05, 4.291, 0.387, 0.942)
  for (const d of [-1, 1]) {
    box(g, ash, d * 2.121, 1.78, 0.014, 0.352, 3.62, 0.991)
    for (const h of [0.267, 2.841, 3.116]) eased(g, face, d * 2.121, h, 0.037, 0.486, 0.169, 1.065, 0.024)
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.431 + j * 0.642
    eased(g, face, 0, y - 0.066, 0.103, 4.043, 0.114, 0.737, 0.015)
    box(g, gold, 0, y - 0.062, 0.473, 3.94, 0.013, 0.013)
    for (let i = -3; i <= 3; i++) {
      const slot = group(g, i * 0.557, y, 0.163)
      for (const d of [-1, 1]) box(slot, ash, d * 0.252, 0.149, 0, 0.055, 0.329, 0.481)
      arch(k, slot, face, 0, 0.273, 0, 0.212, 0.068, 0.54, 9)
      const t = random()
      if (t < 0.094) continue
      if (t < 0.24) {
        const head = skull(k, slot, -0.038, 0.103, 0.087, 1.031)
        head.rotation.set(-0.215, random() - 0.6, random() * 0.417)
        head.userData.rest = -0.011
      } else {
        const pot = group(slot, random() * 0.046 - 0.023, -0.013, 0)
        const clay = pots[Math.floor(random() * 3)]
        pot.scale.setScalar(0.812 + 0.239 * random())
        pot.rotation.y = (random() - 0.5) * 0.61
        turn(
          pot,
          clay,
          0,
          0,
          0,
          [
            [0, 0],
            [0.099, 0],
            [0.111, 0.033],
            [0.077, 0.062],
            [0.106, 0.101],
            [0.138, 0.15],
            [0.151, 0.236],
            [0.138, 0.29],
            [0.094, 0.323],
            [0.083, 0.348],
            [0.111, 0.354],
            [0.114, 0.372],
            [0.09, 0.373],
            [0.086, 0.338],
            [0.072, 0.186],
            [0, 0.139],
          ],
          18,
        )
        for (const y of [0.113, 0.284, 0.307]) {
          const r = y === 0.113 ? 0.112 : y === 0.284 ? 0.14 : 0.119
          hoop(pot, gold, 0, y, 0, r, 0.006, 18).rotation.x = pi * 0.5
        }
        if (random() > 0.238)
          turn(
            pot,
            clay,
            0,
            0.374,
            0,
            [
              [0, 0],
              [0.12, 0.002],
              [0.11, 0.026],
              [0.03, 0.049],
              [0.036, 0.07],
              [0, 0.093],
            ],
            16,
          )
        for (const d of [-1, 1])
          bend(
            pot,
            clay,
            [
              [d * 0.115, 0.322, 0],
              [d * 0.181, 0.302, 0],
              [d * 0.178, 0.229, 0],
              [d * 0.134, 0.196, 0],
            ],
            0.016,
            10,
            6,
          )
      }
      if (random() > 0.231) continue
      const u = random() * 0.274 - 0.137
      const top = 0.066 + 0.052 * random()
      turn(
        slot,
        wax,
        u,
        -0.006,
        0.22,
        [
          [0.063, 0],
          [0.043, 0.034],
          [0.038, top],
          [0.015, top - 0.007],
          [0, top - 0.008],
        ],
        9,
      )
      mesh(slot, orb, coal, u, top + 0.024, 0.221, 0.021, 0.059, 0.021).rotation.z = random() * 0.46 - 0.23
      if (!distant && j !== 3) localLight(slot, u, top + 0.094, 0.298, 0xffac5a, 0.137, 0.81)
    }
  }
  eased(g, face, 0, 3.065, 0.056, 4.319, 0.239, 0.837, 0.024)
  arch(k, g, ash, 0, 3.124, 0.041, 1.761, 0.358, 0.783, 21)
  arch(k, g, face, 0, 3.124, 0.033, 1.648, 0.117, 0.872, 27)
  localLight(g, 0.415, 3.438, 0.917, 0x8bbccc, 6.8, 4.891)
  if (!distant) k.block(0, 4.804, 4.691, 1.219)
}
