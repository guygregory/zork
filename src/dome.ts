import * as T from 'three'
import { type Kit, arch, bend, ember, hoop, localLight, tiling, turn } from './craft'
import { rocks } from './geology'
import { masonry, hallFloor, frieze } from './vault'
import { handrail } from './handrail'
import { voussoir } from './voussoir'
import { payOut } from './payout'
import { ivoryTorch } from './reliquary'
import { pavement, column, plinth } from './stonework'
import { surfaceFinish } from './lighting'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi
// The story describes twenty feet to the gallery and a ten-foot drop from
// the bottom of the rope. Both rooms are views of this single rotunda.
const level = 6.096
const radius = 3.248

export function cord(
  parent: T.Object3D,
  m: T.Material,
  knots: number[][],
  r: number,
  twists = 12,
  close = false,
) {
  const curve = new T.CatmullRomCurve3(knots.map((p) => new T.Vector3(...p)))
  const n = Math.max(24, Math.round(twists * (close ? 9 : 6.5)))
  const frames = curve.computeFrenetFrames(n, false)
  const spans = curve.getSpacedPoints(n)
  const braid: T.BufferGeometry[] = []
  for (let i = 0; i < 3; i++) {
    const points = spans.map((p, j) => {
      const a = tau * (i / 3 + (twists * j) / n)
      return p
        .clone()
        .addScaledVector(frames.normals[j], r * 0.461 * Math.cos(a))
        .addScaledVector(frames.binormals[j], r * 0.461 * Math.sin(a))
        .toArray()
    })
    const strand = bend(parent, m, points, r * 0.546, n, close ? 9 : 6)
    braid.push(strand.geometry)
    if (close) {
      const uv = strand.geometry.getAttribute('uv')
      const length = curve.getLength() * 0.871
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * length, uv.getY(j) * 0.116 + i * 0.323)
    }
  }
  return { braid, spans }
}

function railing(k: Kit, s: State, y: number) {
  const { scene, mat, group, box, mesh, orb, block } = k
  const rail = group(scene, 0, y, 0, s.here === 11 ? 57 : 0)
  const oak = tiling(mat(0xb69161, 'weathered_planks'), 1.744, 1.425)
  oak.normalScale.setScalar(0.42)
  const skirt = tiling(mat(0xb59c7d, 'dark_wood'), 1.527, 0.94)
  const finish = mat(0x885a37, 'dark_wood')
  const bolts = mat(0x6e5951, 'rust_coarse_01')
  const n = 24,
    w = (tau * radius) / n
  handrail(k, rail, radius - 0.026, n)
  for (let j = 0; j < n; j++) {
    const a = ((j + 0.5) * tau) / n,
      x = radius * Math.sin(a),
      z = radius * Math.cos(a)
    const post = group(rail, x, 0, z)
    post.rotation.y = a
    box(post, oak, 0, 0.226, 0, 0.157, 0.442, 0.159)
    turn(
      post,
      oak,
      0,
      0,
      0,
      [
        [0.105, 0.337],
        [0.105, 0.393],
        [0.069, 0.42],
        [0.075, 0.466],
        [0.046, 0.514],
        [0.056, 0.609],
        [0.073, 0.663],
        [0.063, 0.709],
        [0.044, 0.795],
        [0.072, 0.841],
        [0.097, 0.918],
        [0.076, 0.959],
      ],
      12,
    )
    box(post, oak, 0, 0.987, 0, 0.157, 0.182, 0.151)
    const bar = group(
      rail,
      (radius - 0.025) * Math.sin(a + pi / n),
      0,
      (radius - 0.025) * Math.cos(a + pi / n),
    )
    bar.rotation.y = a + pi / n
    for (const [h, t, d] of [
      [0.117, 0.137, 0.163],
      [0.897, 0.051, 0.084],
      [1.017, 0.108, 0.147],
    ]) {
      box(bar, h === 1.017 ? finish : skirt, 0, h, 0, w + 0.034, t, d)
    }
    for (const h of [0.13, 0.995]) {
      box(post, bolts, 0, h, 0.082, 0.098, 0.118, 0.018)
      mesh(post, orb, bolts, 0, h, 0.093, 0.036, 0.035, 0.029)
    }
    if (j % 3 === 0) {
      mesh(post, orb, finish, 0, 1.169, 0, 0.147, 0.146, 0.147)
      hoop(post, bolts, 0, 1.121, 0, 0.068, 0.008, 12).rotation.x = pi * 0.5
    }
    if (s.here === 11)
      block(x, z, 0.201 + 0.283 * Math.abs(Math.cos(a)), 0.201 + 0.283 * Math.abs(Math.sin(a)))
  }
  if (!s.ropeTied) return
  const rope = group(scene, 0, y, radius - 0.033, s.here === 11 ? 58 : 0)
  rope.userData.transient = true
  const twine = mat(0x967656, 'hessian_380', 2.41)
  // Follow the depth of the moulding. The four turns rest directly on its
  // crown. The working end passes under the standing part on the outer face.
  const lap = [
    [0.108, 0.989],
    [0.109, 1.068],
    [0.117, 1.102],
    [0.092, 1.128],
    [0.034, 1.136],
    [-0.031, 1.136],
    [-0.076, 1.129],
    [-0.103, 1.104],
    [-0.092, 1.067],
    [-0.089, 0.99],
    [-0.068, 0.89],
    [-0.042, 0.85],
    [0.009, 0.845],
    [0.056, 0.854],
    [0.081, 0.89],
  ]
  const wraps = Array.from({ length: lap.length * 4 + 1 }, (_, i) => {
    const [z, y] = lap[i % lap.length]
    return [(i / lap.length - 2) * 0.047, y, z]
  })
  const coils = cord(rope, twine, wraps, 0.0237, 42, true)
  const hitch = cord(
    rope,
    twine,
    [
      [0.094, 0.989, 0.108],
      [0.101, 0.938, 0.127],
      [0.012, 0.882, 0.133],
      [-0.064, 0.952, 0.146],
      [-0.098, 0.939, 0.126],
      [-0.12, 0.729, 0.083],
      [-0.211, 0.497, 0.068],
    ],
    0.0237,
    8,
    true,
  )
  const neck = cord(
    rope,
    twine,
    [
      [-0.094, 0.989, 0.108],
      [-0.108, 1.063, 0.147],
      [-0.066, 1.159, 0.041],
      [-0.088, 1.122, -0.108],
      [-0.082, 1.046, -0.177],
      [-0.081, 0.877, -0.213],
    ],
    0.024,
    7,
    true,
  )
  const swivel = group(rope, -0.081, 0.877, -0.213)
  const line = cord(
    swivel,
    twine,
    [
      [0, 0, 0],
      [0.026, -0.673, -0.003],
      [0.058, -1.691, -0.007],
      [0.047, -2.766, -0.056],
      [0.103, -level * 0.5 - 0.877, -0.104],
    ],
    0.024,
    45,
    true,
  )
  const tail = group(swivel)
  tail.position.copy(line.spans.at(-1)!)
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    bend(
      tail,
      twine,
      [
        [0, 0.021, 0],
        [0.024 * Math.sin(a), -0.021, 0.023 * Math.cos(a)],
        [0.041 * Math.sin(a), -0.079 - 0.009 * i, 0.038 * Math.cos(a)],
      ],
      0.0076,
      8,
      5,
    )
  }
  if (s.here === 11) {
    scene.userData.tassel = tail
    scene.userData.tie = () => payOut(rope, coils, hitch, neck, swivel, line, tail)
  }
}

function roof(k: Kit, bottom: number) {
  const { scene, mat, mesh, group, box, cyl } = k
  const top = group(scene, 0, bottom, 0)
  const dome = surfaceFinish(mat(0xaf9170, 'castle_wall_slates', 8), 'erosion')
  const copper = mat(0x9a7750, 'rust_coarse_01')
  const rim = mat(0xbf8739)
  const blue = mat(0x354649, 'seaworn_stone_tiles')
  const edge = 5.809
  const hole = 0.327
  const inner = 1.709
  const lathe = new T.SphereGeometry(edge, 96, 32, 0, tau, hole, pi * 0.5 - hole)
  dome.side = T.DoubleSide
  mesh(top, lathe, dome, 0, inner, 0, 1, 1, 1)
  const ring = group(top, 0, inner + edge * Math.cos(hole), 0)
  const eye = edge * Math.sin(hole)
  const stone = tiling(mat(0xbcab88, 'worn_rock_natural_01'), 3.1, 2.64, 'erosion')
  const distance = eye + 0.106
  const stones = 32
  const block = voussoir(distance, stones)
  for (let j = 0; j < stones; j++) {
    const a = (tau * j) / stones
    const x = Math.sin(a),
      z = Math.cos(a)
    mesh(ring, block, j % 4 ? stone : blue, distance * x, 0.217, distance * z, 1, 1, 1).rotation.y = a
    const points = Array.from({ length: 21 }, (_, i) => {
      const f = hole + ((pi * 0.5 - hole) * i) / 20
      return [
        (edge - 0.061) * x * Math.sin(f),
        inner + (edge - 0.061) * Math.cos(f),
        (edge - 0.061) * z * Math.sin(f),
      ]
    })
    bend(top, j % 4 ? copper : stone, points, j % 4 ? 0.07 : 0.131, 26)
    if (j % 4 === 0) {
      const crown = group(top, 0, 0, 0)
      crown.rotation.y = a
      for (let i = 1; i < 7; i++) {
        const f = hole + ((pi * 0.5 - hole) * i) / 7
        const tile = group(crown, 0, inner + (edge - 0.087) * Math.cos(f), (edge - 0.087) * Math.sin(f))
        tile.rotation.x = -pi * 0.5 + f
        box(tile, blue, 0, 0, 0, 0.219, 0.219, 0.115).rotation.z = pi * 0.25
        box(tile, rim, 0, 0, -0.078, 0.119, 0.119, 0.081).rotation.z = pi * 0.25
      }
    }
  }
  for (const f of [hole, hole + 0.041, 0.587, 0.92, 1.289, 1.531]) {
    hoop(
      top,
      f < 0.4 ? rim : blue,
      0,
      inner + (edge - 0.096) * Math.cos(f),
      0,
      (edge - 0.096) * Math.sin(f),
      f < 0.4 ? 0.072 : 0.09,
      96,
    ).rotation.x = pi * 0.5
  }
  for (let j = -3; j <= 3; j++) {
    const width = 2 * Math.sqrt(eye * eye - (0.44 * j) ** 2)
    box(ring, copper, j * 0.44, 0.421, 0, 0.041, 0.091, width)
  }
  const disk = mesh(ring, cyl, ember(0xd3efff, 4.87), 0, 1.276, 0, 10.44, 0.035, 10.44)
  disk.userData.noBake = true
  disk.castShadow = false
  const soffit = pavement(k, stone, [{ x: 0, z: 0, r: edge - 0.029 }], 6.429)
  soffit.position.y = bottom + inner + 0.114
}

export function rotunda(k: Kit, s: State) {
  const { scene, group, mat, box, block, place } = k
  const above = s.here === 11
  const bottom = above ? -level : 0,
    balcony = bottom + level
  const up = masonry(k, { ...s, here: 11, exits: [{ dir: 'west', to: 69 }] }, 4.697)
  const low = masonry(k, { ...s, here: 18, exits: [{ dir: 'south', to: 2 }] }, level, true)
  for (const side of up.sides) side.position.y = balcony
  for (const side of low.sides) side.position.y = bottom
  const marble = mat(0xfff6e5, 'marble_01')
  const skirt = tiling(mat(0x938a74, 'castle_brick_01'), 2.171, 2.091, 'erosion')
  const cut = hallFloor(
    k,
    'marble_tiles',
    0xebddcc,
    3.68,
    [{ x: 0, z: 6.721, width: 2.48, length: 4.563 }],
    0.382,
  )
  cut.position.y += bottom
  if (above) (cut.material as T.Material).userData.polish = false
  const ring = pavement(
    k,
    tiling(mat(0x908479, 'slate_floor_03'), 3.071, 3.272, above ? 'polish' : 'wear'),
    [{ x: 0, z: 0, r: radius - 0.06 }],
    6.453,
  )
  ring.position.y += balcony
  const vault = group(scene, 0, balcony, 0)
  const lower = group(scene, 0, bottom, 0)
  roof(k, balcony)
  const pedestal = group(lower, 0, 0, 0, above ? 0 : 79)
  plinth(k, pedestal, marble, 0.739, 0.263, low.metal)
  turn(
    pedestal,
    marble,
    0,
    0,
    0,
    [
      [0.651, 0.242],
      [0.657, 0.343],
      [0.543, 0.373],
      [0.494, 0.424],
      [0.433, 0.509],
      [0.395, 0.859],
      [0.494, 0.912],
      [0.564, 0.992],
      [0.587, 1.066],
      [0, 1.093],
    ],
    46,
  )
  for (const [y, r] of [
    [0.296, 0.662],
    [0.395, 0.531],
    [0.802, 0.407],
    [0.926, 0.515],
    [1.042, 0.606],
  ])
    hoop(pedestal, low.metal, 0, y, 0, r, 0.021).rotation.x = pi * 0.5
  box(pedestal, marble, 0, 1.115, 0, 1.189, 0.119, 1.189)
  if (above && s.torchOnPedestal) ivoryTorch(k, group(lower, 0, 1.176, 0))
  if (!above) block(0, 0, 1.477, 1.477)
  const descent = group(lower, 0, 0, 4.453, above ? 0 : 177)
  for (let i = 0; i < 13; i++) {
    const z = (i + 0.5) * 0.31
    const h = -(i + 1) * 0.168
    box(descent, up.base, 0, h - 0.132, z, 2.523, 0.224, 0.323)
    box(descent, up.cap, 0, h - 0.017, z - 0.022, 2.563, 0.077, 0.326)
    for (const d of [-1, 1]) {
      box(descent, skirt, d * 1.339, h - 0.376, z, 0.306, 1.776, 0.33)
      box(descent, up.cap, d * 1.349, h + 0.516, z, 0.377, 0.12, 0.313)
    }
  }
  // The temple is one flight below. Continue the walls below the floor
  // plane and frame the landing so the downward route reads at eye level.
  const landing = group(descent, 0, -13 * 0.168, 4.046)
  box(landing, skirt, 0, -0.195, 1.161, 3.628, 0.41, 2.627)
  const tiles = tiling(mat(0xafa599, 'marble_tiles'), 2.231, 3.537, 'polish')
  box(landing, tiles, 0, -0.196, 6.664, 12.76, 0.402, 9.391)
  box(landing, low.walls, 0, 2.084, 10.786, 13.147, 6.216, 0.624)
  box(landing, low.walls, 0, 5.276, 5.136, 13.646, 0.547, 11.377)
  for (const d of [-1, 1]) {
    box(descent, skirt, d * 1.532, -0.912, 2.344, 0.484, 3.748, 4.387)
    box(landing, low.walls, d * 1.562, 1.821, 0.841, 0.614, 5.313, 3.336)
    box(landing, skirt, d * 3.966, 2.71, 2.661, 4.937, 6.011, 0.843)
    box(landing, skirt, d * 5.916, 2.131, 6.815, 0.647, 6.1, 8.241)
    for (const z of [3.473, 6.366, 9.259]) {
      column(k, landing, d * 2.184, z, 0.454, 5.277, low.granite, low.metal)
    }
    for (let j = 0; j < 5; j++) {
      const y = 0.486 - j * 0.504
      const rail = group(descent, d * 1.231, y, 0.146 + 0.93 * j)
      turn(
        rail,
        low.metal,
        0,
        0,
        0,
        [
          [0.065, 0],
          [0.063, 0.136],
          [0.038, 0.179],
          [0.031, 0.477],
          [0.049, 0.532],
          [0.064, 0.558],
          [0, 0.576],
        ],
        14,
      )
      k.mesh(rail, k.orb, low.metal, 0, 0.601, 0, 0.133, 0.127, 0.133)
    }
    bend(
      descent,
      low.metal,
      [
        [d * 1.231, 1.053, 0.146],
        [d * 1.231, 0.047, 2.007],
        [d * 1.231, -0.964, 3.866],
      ],
      0.026,
      14,
    )
  }
  for (const z of [-0.021, 1.149, 2.328]) {
    arch(k, landing, up.cap, 0, 2.428, z, 1.253, 0.256, 0.448)
    for (const d of [-1, 1]) {
      box(landing, up.cap, 1.385 * d, 1.222, z, 0.255, 2.443, 0.431)
      box(landing, up.base, 1.385 * d, 2.389, z, 0.327, 0.117, 0.513)
    }
  }
  box(landing, skirt, 0, 4.63, 2.538, 4.418, 1.739, 0.819)
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 0.702
    box(landing, low.base, x, 2.183, 10.126, 0.526, 4.82, 0.531)
    box(landing, low.metal, x, 2.433, 9.856, 0.144, 0.144, 0.048).rotation.z = 0.785
  }
  localLight(landing, 0, 2.751, 4.896, 0xffc583, 37.182, 9.416)
  localLight(descent, 0, 0.193, 2.294, 0x9ec9ec, 3.719, 5.213)
  // Break the hard outline of the west passage where hewn stone gives
  // way to the Engravings Cave.
  const passage = up.sides[3]
  const crag = mat(0x827566, 'rock_face_03')
  for (let j = 0; j < 22; j++) {
    const x = (j % 2 ? 1 : -1) * (1.277 + 0.371 * Math.sin(j * 3.841))
    const b = k.mesh(
      passage,
      rocks[j % 5],
      crag,
      x,
      0.282 * (j % 11),
      -8.217 + 0.441 * Math.sin(j * 2),
      1.418,
      1.916,
      1.367,
    )
    b.rotation.y = j
  }
  localLight(passage, -0.071, 1.414, -7.187, 0x9ebfdb, 3.587, 4.034)
  if (!above) block(0, 6.658, 3.017, 4.271)
  for (let i = 0; i < 4; i++) {
    frieze(k, low.sides[i], 4.82, -5.46, 5.46, -5.649, 0x293437)
    if (i !== 3) frieze(k, up.sides[i], 1.519, -5.42, 5.42, -5.703, 0x325f64)
  }
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48,
      x = Math.sin(a),
      z = Math.cos(a)
    const sill = group(vault, (radius + 0.103) * x, 0, (radius + 0.103) * z)
    sill.rotation.y = a
    box(sill, skirt, 0, -0.245, 0, 0.433, 0.453, 0.331)
    if (j % 6 === 3) {
      const u = x * 4.146,
        v = z * 4.146
      column(k, lower, u, v, 0.355, level - 0.189, marble, low.metal)
      if (!above) block(u, v, 1.036, 1.036)
      column(k, vault, u, v, 0.241, 1.99, up.cap, up.metal)
      if (above) block(u, v, 0.734, 0.734)
    }
  }
  for (const [r, h] of [
    [radius - 0.044, -0.026],
    [radius - 0.092, -0.336],
    [radius + 0.062, -0.458],
  ]) {
    hoop(vault, r === radius - 0.044 ? up.metal : up.cap, 0, h, 0, r, 0.079, 80).rotation.x = pi * 0.5
  }
  for (const d of [-1, 1]) {
    const base = group(lower, d * 3.116, 0, -4.244)
    plinth(k, base, low.granite, 0.689, 1.073, low.metal)
    place(base, 'horse_statue_01', 0, 1.086, 0, 1.582, -d * 0.851)
    if (!above) block(d * 3.116, -4.244, 1.502, 1.46)
    localLight(lower, d * 3.212, 2.934, -3.486, 0xffb052, 8.749, 6.016)
    localLight(vault, d * 3.787, 1.59, -2.74, 0xffbe6f, 4.722, 4.921)
  }
  railing(k, s, balcony)
  if (above)
    return (x: number, z: number) =>
      Math.max(Math.abs(x), Math.abs(z)) < 5.329 && Math.hypot(x, z) > radius + 0.267
  return null
}
