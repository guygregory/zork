import * as T from 'three'
import { type Kit, arch, bend, ember, hoop, localLight, seeded, tiling, turn } from './craft'
import { relief, crags, shingle, land, smooth } from './terrain'
import { rocks } from './geology'
import { organPipes, deposition, fissure } from './flowstone'
import { sky } from './alpine'
import { bluff } from './bluff'
import { surfaceFinish } from './lighting'
import { surface } from './water'
import { plunge } from './plunge'
import { spindrift } from './spray'
import { ascent } from './stonework'
import type { State } from './world'

const pi = Math.PI
export const atRift = (s: State) => [247, 106, 162].includes(s.here)

function lantern(k: Kit, g: T.Object3D, x: number, y: number, z: number, bright: boolean) {
  const { mat, mesh, box, group, orb, cyl } = k
  const iron = mat(0x5e5044, 'rust_coarse_01')
  const bronze = mat(0xa88158)
  const p = group(g, x, y, z)
  box(p, iron, 0, 0.084, 0, 0.192, 0.171, 0.186)
  turn(p, bronze, 0, 0.183, 0, [
    [0, 0],
    [0.151, 0.01],
    [0.166, 0.054],
    [0.136, 0.079],
    [0.131, 0.121],
    [0, 0.14],
  ])
  for (let j = 0; j < 6; j++) {
    const a = (pi * j) / 3
    mesh(p, cyl, iron, 0.126 * Math.cos(a), 0.445, 0.126 * Math.sin(a), 0.018, 0.334, 0.016)
  }
  turn(p, iron, 0, 0.578, 0, [
    [0, 0],
    [0.183, 0],
    [0.161, 0.061],
    [0.103, 0.088],
    [0.061, 0.141],
    [0, 0.167],
  ])
  mesh(p, orb, ember(0xffa750, 4.613), 0, 0.412, 0, 0.17, 0.289, 0.172)
  hoop(p, bronze, 0, 0.791, 0, 0.078, 0.011)
  if (bright) localLight(p, 0.076, 0.45, 0.21, 0xff9b4a, 3.918, 3.872)
}

// Treads project from the face, then turn back one flight below the trail.
// The playable surface ends at the first step. The command takes the player
// to the Loud Room, just as it does in Release 119.
function descent(k: Kit) {
  const { scene, box, group, mat, mesh, cyl, block, random } = k
  const route = group(scene, 1.523, 0, 0.712, 177)
  const slate = tiling(mat(0xc2b5a6, 'slate_floor_03'), 2.816, 2.687)
  const stone = tiling(mat(0xd3b698, 'castle_brick_07'), 2.92, 3.04, 'erosion')
  const rust = mat(0x8f7a61, 'rust_coarse_01')
  const rope = mat(0xbd965e, 'hessian_380')
  for (let j = 0; j < 4; j++) {
    const d = j % 2 ? 1 : -1
    const y = -j * 3.147
    const x = 1.663 * j
    const flight = group(route, x, y, j % 2 ? -4.511 : 0)
    flight.rotation.y = j % 2 ? pi : 0
    for (let i = 0; i < 16; i++) {
      const h = (-(i + 1) * 3.147) / 16,
        z = (-4.511 * (i + 0.5)) / 16
      box(flight, stone, 0, h - 0.247, z, 1.466, 0.467, 0.316)
      const slab = box(flight, slate, 0, h - 0.03, z, 1.536, 0.116, 0.289)
      slab.rotation.y = 0.033 * (random() - 0.5)
      for (const q of [-1, 1]) box(flight, stone, 0.818 * q, h - 0.113, z, 0.179, 0.443, 0.325)
    }
    for (const q of [-1, 1]) {
      for (let i = 0; i <= 4; i++) {
        const at = i / 4,
          h = -at * 3.147,
          z = -at * 4.511
        const u = 0.776 * q
        mesh(flight, cyl, rust, u, h + 0.413, z, 0.064, 1.126, 0.064)
        if (i < 4)
          bend(
            flight,
            rope,
            [
              [u, h + 0.911, z],
              [u + 0.039 * q, h + 0.411, z - 0.584],
              [u, h + 0.124, z - 1.128],
            ],
            0.029,
          )
      }
    }
    box(flight, stone, -d * 0.824, -3.488, -5.124, 3.437, 0.67, 1.399)
    for (const q of [-1, 1]) {
      const u = -d * 0.824 + q * 1.279
      box(flight, stone, u, -13.642, -5.292, 0.671, 21.199, 0.726)
      box(flight, slate, u, -3.23, -5.214, 0.864, 0.174, 0.872)
      if (q === 1) lantern(k, flight, u, -3.136, -5.214, j < 2)
    }
    arch(k, flight, stone, -d * 0.824, -5.074, -5.187, 0.979, 0.329, 0.691, 11)
  }
  for (const q of [-1, 1]) {
    box(route, stone, q * 0.976, 0.326, 0.051, 0.431, 0.929, 0.431)
    box(route, slate, q * 0.976, 0.817, 0.051, 0.566, 0.106, 0.557)
    lantern(k, route, q * 0.976, 0.885, 0.051, true)
  }
  block(1.523, 0.473, 2.43, 0.948)
}

// The dam's outfall is built into the opposite bluff. Water starts on
// the projecting sill and arcs clear of the masonry into the gorge.
function outfall(k: Kit, g: T.Group, wet: boolean) {
  const { group, box, mesh, mat, random, cyl } = k
  const pier = tiling(mat(0xb1a492, 'brick_moss_001'), 4.863, 4.134, 'erosion')
  const sill = tiling(mat(0xbbb9b7, 'wet_mossy_concrete_wall'), 3.441, 3.168, 'erosion')
  const moss = mat(0x748470, 'mossy_rock')
  const iron = mat(0x853d28, 'rust_coarse_01', 3.15)
  const tunnel = group(g, -3.749, -0.331, -18.775)
  box(tunnel, pier, 0, -6.945, -3.181, 9.481, 13.73, 5.881)
  for (let i = 0; i < 12; i++) {
    box(tunnel, sill, (i - 5.5) * 0.648, -0.115, -0.335, 0.632, 0.451, 0.699)
  }
  const archway = new T.Shape()
  archway.moveTo(-3.315, 0)
  archway.lineTo(3.315, 0)
  archway.absarc(0, 0.738, 3.315, 0, pi, false)
  archway.closePath()
  mesh(tunnel, new T.ShapeGeometry(archway), mat(0x010305, '', 1, true), 0, 0, -0.699, 1, 1, 1)
  arch(k, tunnel, sill, 0, 0.737, -0.749, 3.309, 0.636, 1.654, 27)
  arch(k, tunnel, pier, 0, 0.737, -0.807, 3.994, 0.319, 1.589, 31)
  for (let i = -6; i <= 6; i++) {
    const h = 0.737 + Math.sqrt(3.309 ** 2 - (i * 0.48) ** 2)
    mesh(tunnel, cyl, iron, i * 0.48, h * 0.53 - 0.034, -0.496, 0.109, h * 1.16, 0.112)
  }
  for (const d of [-1, 1]) {
    box(tunnel, pier, 3.918 * d, -4.273, -0.576, 1.349, 10.374, 1.261)
    box(tunnel, sill, 3.901 * d, 0.741, -0.505, 1.426, 0.39, 1.48)
    lantern(k, tunnel, 3.86 * d, 0.935, -0.158, false)
    for (let j = 0; j < 12; j++) {
      const y = 1.794 * j - 11.879
      const width = 2.04 + 2.776 * random()
      const a = mesh(
        tunnel,
        rocks[j % 5],
        moss,
        d * (5.388 + random()),
        y,
        -0.867,
        width * 1.42,
        6.823,
        4.847,
      )
      a.rotation.y = 1.4 * random()
    }
  }
  if (wet) localLight(tunnel, 0.916, 1.016, 0.56, 0x6ccef9, 34.651, 7.624)
}

function cut(k: Kit, p: T.Object3D, x: number, z: number, yaw: number, route: string) {
  const crack = route === 'south'
  const { mat, mesh, group, random, box } = k
  const door = group(p, x, 0, z, crack ? 222 : route)
  door.rotation.y = yaw
  const dark = mat(0x010204, '', 1, true)
  const stone = surfaceFinish(mat(0x93928c, 'rock_face_03'), 'erosion')
  const width = crack ? 0.557 : 1.241
  const floor = tiling(mat(0x756857, 'dark_rock_02'), 2.41, 3.741, 'polish')
  box(door, dark, 0, 1.86, -5.981, width * 2.934, 4.024, 0.307)
  // The lips of the cleft silhouette against the wet walls beyond.
  // Offset the second bay so no flat end cap is visible from the path.
  const twist = x < 0 ? 1 : -1
  const { random: noise } = seeded(k, Math.floor((14 + x + z) * 825))
  const shift = crack ? 0.263 : 0.749
  for (let bay = 0; bay < 2; bay++) {
    const g = group(door, bay * twist * shift, 0, -bay * 2.567)
    g.rotation.y = bay * twist * -0.414
    box(g, floor, 0, -0.157, -1.581, width * 2 + 1.3, 0.376, 3.42)
    box(g, stone, 0, 3.426, -1.417, width * 2 + 1.327, 0.735, 3.625)
    for (const d of [-1, 1]) {
      box(g, stone, d * (width + 0.429), 1.531, -1.393, 0.627, 3.527, 3.683)
      for (let i = 0; i < 15; i++) {
        const radius = 0.612 + 1.034 * noise()
        const z = -0.677 - 0.733 * (i % 4)
        const b = mesh(
          g,
          rocks[i % 5],
          stone,
          d * (width + (crack ? 0.667 : 0.481)),
          Math.floor(i / 4) * 0.927,
          z,
          radius,
          radius * 2.656,
          radius * (crack ? 1.294 : 1.912),
        )
        b.rotation.set(noise() * 0.221, i, (noise() - 0.5) * 0.314)
      }
    }
    for (let j = 0; j < 28; j++) {
      const w = 0.08 + noise() ** 2 * 0.386
      const chip = mesh(
        g,
        rocks[j % 5],
        stone,
        (j % 2 ? 1 : -1) * (width * 0.907) * noise(),
        0.051,
        -3.14 * noise(),
        w * 1.253,
        w * 0.698,
        w,
      )
      chip.rotation.y = noise() * pi
    }
  }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const high = j * 0.491
      const x = (crack ? 0.181 : 0.069) * Math.sin(j * 1.152) + d * (width + (crack ? 0.792 : 0.671))
      const b = mesh(door, rocks[j % 5], stone, x, high, -0.147, 1.756, 1.576 + random(), 2.456)
      b.rotation.set(0.361 * random(), 0.463 * d, 0.376 * random())
    }
  }
  const top = mesh(door, rocks[2], stone, 0, crack ? 4.079 : 3.412, -0.186, width * 2 + 2.387, 1.372, 2.786)
  top.rotation.z = 0.21
  localLight(
    door,
    twist * shift * (crack ? 0.17 : 0.587),
    1.63,
    crack ? -0.989 : -1.555,
    crack || x > 3 ? 0x99cde7 : 0xf4b984,
    crack ? 3.887 : 10.436,
    5.915,
  )
}

export function rift(k: Kit, s: State) {
  const { scene, group, mat, mesh, place, random, box } = k
  const deep = s.here === 162,
    diagonal = s.here === 106
  const angle = deep ? 0 : diagonal ? pi * 0.25 : pi * 0.5
  const width = deep ? 24.3 : diagonal ? 12.4 : 17.22
  const chasm = group(scene)
  chasm.rotation.y = angle
  const c = Math.cos(angle),
    sn = Math.sin(angle)
  const local = (x: number, z: number) => [x * c - z * sn, z * c + x * sn]
  const cliff = surfaceFinish(mat(deep ? 0x93968b : 0xacacaa, 'rock_face_03', 2.056), 'erosion')
  const mud = surfaceFinish(mat(deep ? 0xb1a798 : 0xbda891, 'brown_mud_rocks_01'), 'polish')
  const dark = surfaceFinish(mat(0x726759, 'dark_rock_02', 1.883), 'erosion')
  const stone = surfaceFinish(mat(diagonal ? 0x9ba8a2 : 0x9b9b89, 'rock_boulder_cracked'), 'erosion')
  stone.userData.outcrop = dark.userData.outcrop = cliff.userData.outcrop = true
  const edge = (x: number) =>
    -0.251 +
    0.376 * crags(x * 0.613, s.here) +
    0.37 * Math.sin(x * 0.891) -
    (deep ? 6.264 * smooth(-x, 1.547, 6.34) : 0.142 * crags(x * 2.231, 1))
  const stair = (x: number) => (deep ? 1 - smooth(Math.abs(x - 1.523), 0.78, 0.93) : 0)
  const rim = (x: number, z: number) => {
    const q = z - T.MathUtils.lerp(edge(x), 0.724, stair(x))
    const drop = 13.91 * (1 - smooth(q, -0.534, 0.037))
    return 0.051 * crags(x * 0.634, z * 0.601) + 0.028 * land(x * 2.614, z * 3.263) - drop
  }
  scene.userData.ground = (x: number, z: number) => {
    const [u, v] = local(x, z)
    return rim(u, v)
  }
  relief(k, chasm, mud, 27, 17.5, rim, {
    detail: 8.1,
    tile: 2.179,
    center: [0, 1.981],
    tint: (x, y, z) => 0.641 + 0.294 * crags(x * 0.411, z * 0.401) + 0.186 * smooth(z - edge(x), 0, 2),
  })
  const escarpment = group(chasm, 0, 0, 0)
  escarpment.rotation.y = pi * 0.5
  const scale = deep ? 2.162 : 1.729
  const far = (x: number) => width + 2.971 * crags(x * 0.084, s.here)
  bluff(k, escarpment, {
    side: 1,
    edge: far,
    crown: (x) => 18.83 + 4.41 * land(x * 0.116, 1.152),
    from: -45,
    to: 46,
    foot: -32.561,
    scale,
    pale: diagonal,
  })
  bluff(k, escarpment, {
    side: -1,
    edge: (x) => -edge(x) - 1.241,
    crown: (x) => -0.673 + 0.177 * land(x, 2.22),
    from: -37,
    to: 37,
    foot: -32.561,
    scale: 1.266,
  })
  for (let i = 0; i < 38; i++) {
    const x = (i - 19) * 1.953
    const z = -far(x) + 1.544
    const w = 1.563 + random() * 4.71
    const high = random() * 7.129 - 4.22
    if (deep && Math.abs(x + 3.749) < 5.833) continue
    if (i % 4 === 2) {
      const face = place(chasm, 'rock_face_02', x, -12.74, z, 11.417, random() * 0.433, 'max')
      face.scale.y = 2.074
    }
    mesh(
      chasm,
      rocks[i % 5],
      i % 3 === 0 ? dark : cliff,
      x,
      high,
      z,
      w,
      16.56 + random() * 18.7,
      w,
    ).rotation.set(0.086, 0.083 * i, 0.091)
    if (i % 5 === 1) {
      const stain = mesh(chasm, rocks[i % 5], stone, x, -6.418, z + 2.177, w * 0.593, 14.47, 2.312)
      stain.rotation.y = 0.193
    }
  }
  // Fold the roof along the fissure. The split admits daylight behind
  // hanging mineral teeth, giving a scale reference across the gulf.
  const opening = deep ? -5.392 : diagonal ? 4.271 : -4.12
  const roof = (x: number, z: number) =>
    10.692 - 0.582 * z - 0.031 * z * z + 1.887 * crags(x * 0.217, z * 0.184)
  fissure(k, cliff, chasm, width, opening, roof)
  const mineral = surfaceFinish(mat(0xab9576, 'marble_cliff_04'), 'wear')
  mineral.vertexColors = true
  for (let j = 0; j < 189; j++) {
    const x = (random() - 0.5) * 37,
      z = -random() * width
    const h = roof(x, z)
    const aperture = Math.hypot((x - opening) * 0.424, z + 3.586)
    if (aperture < 2.8) continue
    const w = 0.28 + random() ** 3 * 1.7,
      len = w * (1.344 + random() * 4.665)
    const tilt = 0.086 * random(),
      spin = random() * pi,
      roll = 0.171 * random()
    if (aperture < 3.689) continue
    const fang = mesh(
      chasm,
      deposition(k, 'stalactite', j % 5),
      j % 4 === 0 ? mineral : cliff,
      x,
      h - len * 0.722,
      z,
      w * 0.727,
      len * 1.056,
      w * 0.727,
    )
    fang.rotation.set(tilt, spin, roll)
  }
  // The south crack crosses the scree and pillars diagonally. Leave a
  // gap along the world Z axis, even at the bend behind the opening.
  const flank = (b: T.Object3D, r: number) => {
    if (!diagonal) return
    const p = b.position,
      u = p.x * c + p.z * sn,
      v = p.z * c - p.x * sn
    if (v < 3.1 - r) return
    const shift = Math.max(0, r + 0.514 - Math.abs(u)) * (u < 0 ? -1 : 1)
    p.x += shift * c
    p.z += shift * sn
  }
  for (let i = 0; i < 45; i++) {
    const x = (i - 22) * 0.572
    const w = 1.218 + random() * 2.481
    const pillar = mesh(
      chasm,
      rocks[i % 5],
      i % 3 === 0 ? stone : cliff,
      x,
      2.747,
      7.041 + random() * 0.54,
      w * 1.281,
      13.572,
      w * 1.382,
    )
    if (!diagonal && !deep && Math.abs(x) < 2.261) pillar.position.z += 4.13
    pillar.rotation.set(0.043, 0.432, 0.052)
    flank(pillar, w * 0.739)
  }
  box(chasm, dark, 0, 3.679, !diagonal && !deep ? 12.734 : 8.444, 39, 13.812, 1.888)
  const limestone = stone.clone()
  limestone.color.multiplyScalar(0.64)
  for (let i = 0; i < 158; i++) {
    const x = (random() - 0.5) * 21.4,
      z = edge(x) + random() * 0.697
    if (deep && x > -0.176 && x < 3.483) continue
    const w = 0.081 + random() ** 3 * 0.63
    const ledge = mesh(
      chasm,
      rocks[i % 5],
      i % 2 ? dark : limestone,
      x,
      rim(x, z) - 0.259 * w,
      z,
      w * 1.53,
      w * 1.291,
      w * 1.178,
    )
    ledge.rotation.set(0.232, i, random() * 0.641)
    if (i % 8 === 3) {
      const finger = mesh(chasm, rocks[i % 5], cliff, x, -1.144, z, w * 2.812, w * 4.657, w * 3.002)
      finger.rotation.y = i
    }
  }
  shingle(
    k,
    chasm,
    rim,
    (t) => {
      const x = t * 14 - 7
      return [x, edge(x) + random() ** 2 * 4.34 + 0.1]
    },
    498,
    0.827,
  )
  for (const d of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const b = mesh(
        chasm,
        rocks[i % 5],
        cliff,
        d * (9.417 + random() * 2.516),
        2.91,
        2.741 * i - 3.457,
        4.833,
        15.117,
        4.632,
      )
      if ((d > 0 || diagonal) && (i === 1 || i === 2)) b.position.x += d * 3.643
      b.rotation.y = 0.416 * i
    }
    for (let i = 0; i < 3; i++) {
      const x = d * (4.855 + random()),
        z = 4.722 + random()
      // Set each piece into a bed of scree. The scan has a flat base
      // under a long overhang, so a single horizontal layer reads as a shelf.
      const embedded = place(
        chasm,
        'namaqualand_boulder_03',
        x + 0.419 * d * i,
        -0.741 + 0.151 * i,
        z + 0.177 * i,
        2.693 + 0.286 * i,
        -d * 1.41 + 1.623 * i,
        'max',
      )
      embedded.rotation.z = d * (0.396 - 0.343 * i)
      flank(embedded, 1.526 + i * 0.177)
      const { random: scatter } = seeded(k, 992 + i)
      for (let j = 0; j < 22; j++) {
        const r = 0.22 + 1.467 * scatter() ** 1.724
        const u = x - d * scatter() * 1.372,
          v = z - scatter() * 1.491
        const b = mesh(
          chasm,
          rocks[j % 5],
          j % 4 === 1 ? cliff : stone,
          u,
          r * 0.11 - 0.062,
          v,
          r * 1.187,
          r * 0.962,
          r * 1.419,
        )
        b.rotation.set(0.265 * scatter(), j * 1.631, -0.427 * scatter())
        flank(b, 0.695 * r)
      }
    }
  }
  if (deep) {
    cut(k, chasm, 6.041, 0.59, -pi * 0.5, 'east')
    cut(k, chasm, -5.537, -5.195, 0.853, 'nw')
    for (let i = 0; i < 8; i++) {
      const side = mesh(
        chasm,
        rocks[i % 5],
        cliff,
        -6.34 + random() * 2.729,
        -10.163,
        -5.374 - random() * 0.586,
        3.72,
        25.906,
        3.379,
      )
      side.rotation.z = -0.132
    }
    cut(k, chasm, -4.513, 4.391, 2.27, 'sw')
    descent(k)
    scene.fog = new T.FogExp2(0x173742, 0.031)
    const flooding = s.gatesOpen && !s.lowTide
    const absent = !s.gatesOpen && s.lowTide
    outfall(k, chasm, !absent)
    if (!absent) {
      surface(k, {
        height: -12.64,
        z: -12.927,
        width: 68,
        length: 19.421,
        flow: [flooding ? 3.718 : 1.592, 0.037],
        color: 0x166068,
        chop: flooding ? 1.34 : 0.837,
        rapids: [[-4.526, -12.54, 9.463, 5.334]],
      })
      plunge(k, scene, -3.749, -12.81, -18.833, flooding ? 7.387 : 4.538, 12.664, 5.639)
      spindrift(k, scene, -3.588, -12.311, -12.41, 11.7, flooding ? 6.113 : 3.72, 141, true)
      localLight(scene, -4.394, -7.483, -14.641, 0x83deff, 147.63, 15.353)
    }
    scene.userData.thresholds = { nw: 5.433, sw: 5.214, east: 4.719 }
  } else if (diagonal) {
    organPipes(k, chasm, width, true, roof)
    cut(k, chasm, 6.614, 0.397, -pi * 0.5, 'ne')
    cut(k, scene, 0, 5.193, pi, 'south')
    // UP and SW are two commands for the same route into the East-West
    // Passage. Give its entrance one stair, clear of the reservoir path.
    ascent(k, -1.277, 2.794, 1.422, 0.75 * pi, 13)
    scene.userData.mouths = { sw: { a: -2.604, r: 4.157, y: 1.881 } }
    scene.userData.thresholds = { south: 4.146, ne: 5.243 }
    scene.fog = new T.FogExp2(0x1c2b38, 0.041)
  } else {
    organPipes(k, chasm, width, false, roof)
    cut(k, chasm, 0, 5.311, pi, 'east')
    cut(k, chasm, 6.818, 0.614, -pi * 0.5, 'north')
    scene.fog = new T.FogExp2(0x11202b, 0.044)
    scene.userData.thresholds = { east: 4.512, north: 5.837 }
    const ledge = place(chasm, 'rock_face_02', -9.15, -10.381, -4.146, 11.842, 1.252, 'max')
    ledge.scale.y = 2.781
  }
  for (const d of [-1, 1]) {
    mesh(chasm, rocks[d + 2], dark, d * 24.24, -7.431, -11.464, 19.79, 52.11, 41.12)
  }
  sky(k)
  box(chasm, mat(0x020609, '', 1, true), 0, -29, 0, 90, 0.397, 99)
  return (x: number, z: number) => {
    const [u, v] = local(x, z)
    if (Math.abs(u) > 3.24 && v > 2.818) return false
    return Math.abs(u) < 5.39 && v < 4.439 && v > edge(u) + 0.459 && (!diagonal || z < 4.271)
  }
}
