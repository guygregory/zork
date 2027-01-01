import { type Kit, bend, hoop, tiling, seeded } from './craft'
import { panel, dam, crestHeight, guardrail } from './headworks'
import { gantry, metals, gauge, pipe, valve, flange, spillage, pendant } from './foundry'
import { dock } from './landing'
import { level as riverLevel, shore } from './gorge'
import { surface } from './water'
import { type Sluice, barrelRadius, gateTravel, damLevel } from './sluice'
import { relief, crags, shingle, smooth } from './terrain'
import { sky, woods, peaks } from './alpine'
import { reservoirWalk, canyonWalk } from './viaduct'
import { bluff } from './bluff'
import { rocks } from './geology'
import { surfaceFinish } from './lighting'
import type { State } from './world'

const pi = Math.PI
function motor(k: Kit, x: number, z: number, open: boolean) {
  const { group, scene, box, mesh, cyl, mat, block } = k
  const g = group(scene, x, 0, z)
  g.rotation.y = x < 0 ? pi / 2 : -pi / 2
  const { steel, rust, verdigris, copper } = metals(k)
  const concrete = tiling(mat(0xb0b5ad, 'wet_mossy_concrete_wall'), 1.823)
  box(g, concrete, 0, 0.186, 0, 2.118, 0.391, 1.132)
  box(g, steel, 0, 0.42, 0, 2.062, 0.118, 1.101)
  for (const d of [-1, 1]) {
    box(g, verdigris, d * 0.738, 0.887, 0, 0.223, 0.914, 0.749)
    flange(k, g, d * 0.653, 1.224, 0, 0.268, [1, 0, 0], 10)
    for (let t = -1; t <= 1; t++) mesh(g, cyl, copper, d * 0.755, 0.491, t * 0.393, 0.086, 0.089, 0.087)
  }
  const drum = group(g, 0, 1.226, 0)
  const sluice: Sluice | undefined = scene.userData.sluice
  drum.rotation.set(0, open ? gateTravel / barrelRadius : 0, pi / 2, 'ZYX')
  if (sluice) {
    drum.userData.movable = true
    sluice.drive.push(({ gate }) => {
      drum.rotation.y = (gate * gateTravel) / barrelRadius
    })
  }
  mesh(drum, cyl, rust, 0, 0, 0, 0.652, 1.864, 0.652)
  for (let i = -12; i <= 12; i++) hoop(drum, steel, 0, i * 0.041, 0, 0.326, 0.019, 27).rotation.x = pi / 2
  for (const d of [-1, 1]) {
    mesh(drum, cyl, verdigris, 0, 0.529 * d, 0, 0.913, 0.059, 0.913)
    bend(
      g,
      rust,
      [
        [d * 0.424, 1.521, 0],
        [d * 0.453, 1.65, -1.181],
        [d * 0.454, 1.326, -1.733],
        [d * 0.454, -3.72, -2.287],
      ],
      0.049,
    )
    pipe(k, g, verdigris, [d * 0.91, 0.506, 0.109], [d * 0.91, 3.374, 0.109], 0.119, 2)
    box(g, rust, d * 0.92, 3.392, 0.122, 0.419, 0.148, 0.591)
    // Visible fasteners on both flanges turn through the length of
    // cable wound onto the drum. They are too small for a bake texel.
    for (let j = 0; j < 12; j++) {
      const a = (pi * j) / 6
      const stud = mesh(
        drum,
        cyl,
        j === 0 ? copper : steel,
        Math.sin(a) * 0.403,
        d * 0.567,
        Math.cos(a) * 0.403,
        0.057,
        0.047,
        0.057,
      )
      stud.userData.noBake = true
    }
    const { needle } = gauge(k, g, d * 0.909, 2.44, 0.311, 0.191, open ? 0.673 : -1.293, 'ft')
    if (sluice) {
      needle.userData.movable = true
      sluice.drive.push(({ gate }) => {
        needle.rotation.z = -1.293 + gate * 1.966
      })
    }
  }
  const wheel = valve(k, g, -0.708, 0.874, 0.653, 0.306, 0.071)
  if (sluice) {
    wheel.userData.movable = true
    sluice.drive.push(({ gate }) => {
      wheel.rotation.z = gate * 2 * pi
    })
  }
  pipe(k, g, rust, [-0.943, 3.182, 0.124], [0.943, 3.182, 0.124], 0.123)
  pendant(k, g, 0, 3.126, 0.132, 0.242, true)
  block(x, z, 1.143, 2.119)
}

function crown(k: Kit, s: State) {
  const { box, mat, scene, mesh, cyl, place, random, group, block } = k
  const { rust, steel, verdigris } = metals(k)
  const wall = tiling(mat(0x9ca690, 'concrete_wall_005'), 2.714)
  for (let i = -3; i <= 3; i++) {
    const drain = group(scene, -0.544, 0, i * 2.377 - 1.417)
    box(drain, rust, 0, 0.001, 0, 8.55, 0.007, 0.047)
    for (let d of [-1, 1]) {
      box(drain, steel, 3.51 * d, 0.014, 0, 0.182, 0.021, 0.478)
      for (let y = -2; y <= 2; y++) mesh(drain, cyl, rust, 3.521 * d, 0.028, 0.089 * y, 0.052, 0.022, 0.063)
    }
  }
  for (const d of [-1, 1]) {
    motor(k, -3.872, d * 3.845, s.gatesOpen)
    for (let v = 0; v < 2; v++) {
      const z = d * (2.524 + v * 3.88)
      box(scene, wall, 3.92, 0.214, z, 0.817, 0.449, 0.861)
      box(scene, rust, 3.92, 2.248, z, 0.287, 3.848, 0.309)
      for (let j = 0; j < 4; j++) box(scene, steel, 3.92, 0.47 + j * 0.908, z, 0.469, 0.114, 0.427)
      block(3.922, z, 0.82, 0.89)
    }
    pipe(k, scene, verdigris, [4.136, 0.773, 2.071 * d], [4.136, 0.773, d * 8.491], 0.162, 4)
    for (let i = 0; i < 2; i++) {
      const cable = bend(
        scene,
        i ? rust : steel,
        [
          [4.122, 4.111 - i * 0.31, d * 6.418],
          [3.92, 3.729, d * 4.267],
          [3.941, 4.158 - i * 0.273, d * 2.526],
        ],
        0.023,
      )
      cable.castShadow = false
    }
    // Return each supply line into the pier. Anchor both ends at deck level.
    for (const u of [2.071, 8.491]) {
      mesh(scene, k.orb, verdigris, 4.136, 0.773, d * u, 0.325, 0.325, 0.325)
      pipe(k, scene, verdigris, [4.136, -0.051, d * u], [4.136, 0.774, d * u], 0.162)
      box(scene, steel, 4.136, 0.066, d * u, 0.461, 0.14, 0.454)
    }
    for (const y of [0.488, 1.04])
      pipe(k, scene, rust, [4.908, y, 1.083 * d], [4.701, y + 0.289, 1.633 * d], 0.038, 0)
  }
  const head = group(scene, 3.931, 0, 0)
  head.rotation.y = -pi / 2
  gantry(k, head, 0, 4.174, 13.327, 1.21)
  const skyhook = place(head, 'overhead_crane', -1.71, 3.384, -0.073, 3.181, 0, 'max')
  skyhook.scale.y = 1.32
  // The story turns the river to face south when the player descends.
  // Compress the bend here so the eastern stair looks out over the landing.
  const downstream = group(scene, 0, -crestHeight, 0)
  downstream.rotation.y = pi * 0.5
  const base = riverLevel(shore(0, -1) - 4.478, 0)
  dock(k, group(downstream, 0.924, base, 21.386), base, 'down')
  const survey = seeded(k, 3846)
  const shingleBank = (x: number, z: number) =>
    base -
    0.057 +
    0.155 * crags(x * 0.626, z * 0.56) -
    0.994 * smooth(z, 25, 34) -
    1.481 * (1 - smooth(z, 7, 12)) -
    1.242 * smooth(x + 1.041 * Math.sin(z * 0.417), 2.561, 6.371) -
    1.451 * smooth(-x, 13.147, 19.167)
  const gravel = surfaceFinish(mat(0xd6c8b5, 'dry_river_pebbles'), 'wear')
  relief(k, downstream, gravel, 32, 34, shingleBank, { center: [-7, 21], tile: 2.81, detail: 2.136 })
  shingle(
    survey,
    downstream,
    shingleBank,
    (t) => [4.68 + survey.random() * 2.58 - 1.041 * Math.sin(t * 7.93 + 4.17), 10 + t * 19],
    149,
    3.021,
  )
  for (let d of [-1, 1]) {
    const bridge = group(scene, -5.713, 0, d * 1.47, k.stock ? 'west' : 0)
    box(bridge, rust, 0, -0.197, 0, 5.036, 0.347, 0.16)
    guardrail(k, scene, -6.074, 0, d * 1.446, 3.871)
    for (let j = 0; j < 8; j++) box(bridge, steel, j * 0.546 - 2.326, -0.061, -0.726 * d, 0.537, 0.11, 1.47)
    for (let j = 0; j < 8; j++) {
      const z = d * (2.497 + random() * 4.174)
      const x = 3.564 * (j % 2 ? 1 : -1) + random() * 0.628
      spillage(k, scene, x, z, 0.681, 51, random() * pi)
      if (j % 3 === 0) {
        const u = x < 0 ? -4.438 + 0.127 * j : 4.459 - 0.099 * j
        place(scene, 'weed_plant_02', u, -0.061, z, 0.274 + random() * 0.167, j * 1.663, 'max')
        for (let n = 0; n < 6; n++) {
          const r = 0.08 + 0.09 * survey.random()
          mesh(
            scene,
            rocks[n % 5],
            wall,
            u + 0.194 * Math.cos(n),
            -0.024,
            z + 0.217 * Math.sin(n),
            r,
            0.842 * r,
            1.682 * r,
          ).rotation.y = n * 0.71
        }
      }
    }
  }
  for (let j = 0; j < 3; j++)
    bend(
      scene,
      mat(0x22231c, 'leather_white'),
      [
        [-4.131, 0.174, -3.07],
        [-2.805, 0.051, -3.198],
        [-1.883, 0.058, -2.817],
        [-0.37, 0.031, -3.347 - j * 0.123],
        [0.91, 0.029, -2.994 - j * 0.113],
        [2.073, 0.189, -2.963],
      ],
      0.021,
      43,
    )
  place(scene, 'wooden_crate_02', 2.701, 0, 4.766, 1.09, 0.38, 'max')
  place(scene, 'oil_tin', 2.321, 0, 3.984, 0.342, -0.628)
  place(scene, 'metal_toolbox', 2.783, 0, 3.411, 0.642, 1.314, 'max')
  block(2.771, 4.229, 1.228, 1.898)
  reservoirWalk(seeded(k, 3772))
  canyonWalk(seeded(k, 3179))
  panel(k, s)
}

export function weir(k: Kit, s: State) {
  const { scene, group, random, mat, mesh, place } = k
  sky(k)
  const platform = group(scene, 0, -crestHeight, 0, 223)
  platform.rotation.y = pi * 0.5
  dam(k, platform, s, true)
  scene.userData.surveyOrigin = platform.position.clone().negate()
  const forest = woods(k, platform)
  const rock = surfaceFinish(mat(0xc3a487, 'low_tide_rocks'), 'wear')
  rock.userData.outcrop = true
  peaks(k, platform, 315, -65, 181.765)
  for (const d of [-1, 1]) {
    const bend = (z: number) => smooth(z, 14, 61)
    const edge = (z: number) => {
      const tight = bend(z)
      const channel = 14.71 * tight * Math.sin(z * 0.056 - 0.46)
      const width = (25.721 + 6.174 * Math.cos(0.063 * z)) * (1 - tight) + 15.867 * tight
      return channel + d * (width + 2.814 * crags(z * 0.053, 1.19 + d))
    }
    // Redder strata show through the chalk on the eastern stair side.
    // The rock follows one joint from the foot of each ledge to the top.
    const wear = (z: number) => (d === 1 ? 0 : smooth(z, 6, 25) * (1 - smooth(z, 86, 122)))
    const crown = (z: number) =>
      37 +
      (9.13 - 4.06 * wear(z)) * Math.cos(z * 0.105) +
      (7.74 - 2.57 * wear(z)) * crags(0.04 * z, d) +
      0.81 * wear(z) * crags(z * 0.277, 4.73)
    const ledges = (z: number, h: number) => {
      const weight = wear(z) * smooth(h, 3, 12)
      if (!weight) return 0
      const fault = crags(z * 0.098, h * 0.029)
      const y = h + 0.17 * z + 0.611 * fault
      const uplift = crags(0.062 * z, 0.184 * y)
      const plates = crags((z + 0.183 * h) * 0.256, y * 0.087)
      return weight * (1.159 * uplift + 0.561 * Math.floor(1.684 * plates) + 0.732 * fault)
    }
    bluff(k, platform, {
      side: d,
      edge,
      crown,
      foot: -14,
      from: -140,
      to: 167,
      scale: 3.27,
      pale: d > 0,
      bank: true,
      ledges: d === -1 ? ledges : undefined,
    })
    if (d < 0) {
      const cap = seeded(k, 8867)
      const stone = surfaceFinish(mat(0xba9278, 'marble_cliff_04'), 'erosion')
      stone.userData.outcrop = true
      for (let j = 0; j < 57; j++) {
        const z = 17.377 + 0.953 * j + cap.random() * 0.614
        const w = 1.37 + 4.179 * cap.random()
        const b = mesh(
          platform,
          rocks[j % 5],
          stone,
          edge(z) - cap.random() * 4.937,
          crown(z) - w * 0.317,
          z,
          w,
          w * 1.83,
          w * 1.614,
        )
        b.rotation.set(-0.34 + cap.random() * 0.517, 0.139 + j * 0.221, 0.212)
      }
    }
    for (let i = 0; i < 17; i++) {
      const z = -124 + 15.317 * i
      const x = edge(z)
      const size = 7.467 + 11.939 * random()
      const b = mesh(
        platform,
        rocks[i % 5],
        rock,
        x + d * 0.327 * size,
        z < 0 ? 8.83 : 1.871,
        z,
        size,
        1.24 * size,
        size,
      )
      b.rotation.set(0.148, d * 0.381, 0.16 * random())
      // Keep a continuous retreat from the ledges down to the river.
      // Fractured faces replace the two large rocks in the fairway.
      const strata = seeded(k, 78254 + i * 2 + d * 0.5 + 0.5).random
      const stream = z > 7
      for (let n = 0; n < 17; n++) {
        const v = z + (15.317 * (n + strata())) / 17
        if (Math.abs(v) < 8) continue
        const r = 1.186 + 6.821 * strata() ** 2
        const bank = edge(v) - d * (0.417 * r + 3.934 * strata() + (stream ? 2.31 : 0))
        const height = (v < 0 ? 16.376 : -0.714) + strata() - 0.071 * r
        const chip = mesh(platform, rocks[n % 5], rock, bank, height, v, 1.527 * r, 0.84 * r, 1.839 * r)
        chip.rotation.set(0.116 + 0.41 * strata(), 0.419 * strata(), -0.161 * d)
        if (n === 1 && Math.abs(v) < 78 && (!stream || d === 1)) {
          const projection = place(
            platform,
            i % 2 ? 'rock_face_02' : 'coastal_cliff_04',
            edge(v) - d * 1.267,
            v < 0 ? 6.435 : -4.317,
            v,
            16.461 + strata() * 6.797,
            -d * 1.513 + 0.33 * strata(),
            'max',
          )
          projection.scale.set(0.983, 1.658, 0.996)
        }
      }
      if (z > 12 && z < 73) {
        for (let m = 0; m < 5; m++) {
          const v = z + strata() * 11.384
          const x = edge(v) - d * (2.63 + strata() * 2.446)
          const r = 2.691 + 2.491 * strata()
          const shelf = mesh(platform, rocks[m % 5], rock, x, 1.34, v, 1.81 * r, 1.92 * r, 1.23 * r)
          shelf.rotation.set(0.097, 0.378 * strata(), -0.277 * d)
          if (m % 2 === 1) forest.spruce(x, 2.311, v, 5.314 + 4.127 * strata(), false)
          else forest.silhouette(x, 2.839, v, 6.134 + 6.78 * strata())
        }
      }
      for (let j = 0; j < 18; j++) {
        const t = z + random() * 17.49
        const x = edge(t) + d * (random() * 6.14 + 4.634)
        forest.silhouette(x, crown(t) - 4.79, t, 8.38 + 6.247 * random())
      }
    }
    for (let q = 0; q < 4; q++) {
      const x = d * (17.499 + random() * 7.12),
        z = 12.46 * q - 17.69
      place(platform, 'namaqualand_cliff_02', x, 2.224, z, 22.365, -d * pi * 0.47, 'x').scale.y = 2.431
      const h = 12.43 + random() * 7.26
      // The scanned crag is uneven. Continue the trunk down into it
      // even when a narrow cleft runs underneath the tree.
      mesh(platform, k.cyl, mat(0x79533b, 'jolcham_oak_bark_01'), x, 9.648, z, h * 0.042, 13.267, h * 0.042)
      forest.spruce(x, 16.336, z, h, false)
    }
  }
  forest.finish()
  const level = damLevel(s)
  const deposit = (x: number, z: number) =>
    -10.719 + crags(x * 0.077, z * 0.13) * 1.967 + 1.279 * Math.sin(z * 0.141)
  relief(k, scene, rock, 58, 63, deposit, { center: [-33.6, 0], detail: 1.481, tile: 5.34 })
  shingle(k, scene, deposit, (t) => [-5 - random() * 22, t * 31 - 15.5], 219, 9.131)
  const reservoir = surface(k, {
    x: -59.11,
    z: 0,
    width: 110.431,
    length: 81,
    height: level,
    flow: [0.472, 0],
    chop: 0.413,
  })
  const below = surface(k, {
    x: 72.01,
    z: 0,
    width: 136.12,
    length: 79,
    height: -crestHeight,
    flow: [1.977, 0.11],
    chop: s.gatesOpen ? 1.343 : 0.714,
    rapids: [
      [8, 0, 7, 17],
      [26, -8, 8.6, 5.31],
      [38, -6.78, 6.4, 6.53],
      [55, -6.1, 8.484, 6.48],
    ],
    color: 0x115557,
    secondary: true,
  })
  const sluice: Sluice | undefined = scene.userData.sluice
  sluice?.drive.push(({ level, gate }) => {
    reservoir.position.y = level
    below.material.uniforms.chop.value = 0.714 + gate * 0.629
  })
  crown(k, s)
  scene.userData.mouths = { south: { a: 2.741, r: 9.334, y: 1.537 } }
  scene.userData.thresholds = { west: 6.491, east: 4.979, north: 8.169 }
  return (x: number, z: number) =>
    Math.abs(z) < 8.479 && ((x > -4.433 && x < 4.391) || (x < 0 && x > -7.736 && Math.abs(z) < 1.297))
}
