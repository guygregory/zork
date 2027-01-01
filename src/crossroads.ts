import * as T from 'three'
import { type Kit, arch, bend, hoop, localLight, seeded, tiling, turn } from './craft'
import { rocks } from './geology'
import { surfaceFinish } from './lighting'
import { column } from './stonework'

const { sin, cos, PI } = Math
const tau = PI * 2

// Two spalled springers and fragments of their common entablature. Cut
// each arch block separately so a joint can open up as the rock subsides.
export function passageArch(
  k: Kit,
  parent: T.Object3D,
  x: number,
  z: number,
  r: number,
  h: number,
  angle: number,
  ruined = false,
) {
  const { box, group, mat, mesh, random } = k
  const gate = group(parent, x, 0, z)
  gate.rotation.y = angle
  const stone = tiling(mat(0xb2b3ac, 'mossy_sandstone'), 2.14, 2.776, 'erosion')
  const cap = tiling(mat(0xc7ba9f, 'castle_brick_07'), 3.23, 3.863, 'erosion')
  const facing = tiling(mat(0xc8bda1, 'marble_01'), 2.423, 2.938, 'erosion')
  const rust = mat(0xaa8156, 'rust_coarse_01')
  const width = ruined ? 0.568 : 0.428
  for (const d of [-1, 1]) {
    const u = d * (r + width * 0.5)
    const pier = group(gate, u, 0, 0)
    box(pier, cap, 0, 0.203, 0, width + 0.287, 0.436, 1.109)
    for (const [y, span, depth] of [
      [0.104, 0.366, 1.16],
      [0.389, 0.331, 1.101],
      [0.458, 0.229, 1.036],
      [h - 0.232, 0.175, 0.984],
      [h - 0.071, 0.304, 1.107],
    ]) {
      const trim = box(pier, facing, 0, y, 0, width + span, 0.121, depth)
      trim.rotation.y = 0.017 * sin(y * 12.342)
    }
    const levels = Math.ceil((h - 0.671) / 0.384)
    const dy = (h - 0.671) / levels
    for (let j = 0; j < levels; j++) {
      const tilt = (random() - 0.5) * 0.068
      const brick = box(
        pier,
        stone,
        0.022 * sin(j),
        0.496 + (j + 0.5) * dy,
        0.041 * random(),
        width + 0.037 * random(),
        dy - 0.005,
        0.851,
      )
      brick.rotation.y = tilt
      if (j % 3 === 1) box(pier, cap, 0, 0.504 + j * dy, 0.031, width + 0.065, 0.041, 0.863).rotation.y = tilt
    }
    for (const n of [-1, 1]) {
      const face = group(pier, 0, 0, n * 0.445)
      turn(
        face,
        stone,
        0,
        0,
        0,
        [
          [0.119, 0.459],
          [0.131, 0.561],
          [0.102, 0.672],
          [0.087, h - 0.417],
          [0.131, h - 0.324],
          [0.145, h - 0.206],
        ],
        13,
      )
      for (const y of [0.564, h - 0.282]) hoop(face, rust, 0, y, 0, 0.132, 0.014, 14).rotation.x = PI * 0.5
      if (ruined) {
        for (let j = 0; j < 11; j++) {
          const b = mesh(
            pier,
            rocks[j % 5],
            stone,
            d * (0.431 + 0.573 * random()),
            0.159 + j * 0.496,
            0.092 * n,
            1.064,
            1.339,
            0.917,
          )
          b.rotation.set(random() * 0.327, j * 4.241, d * 0.081)
        }
      }
    }
    const top = h + r + 0.385
    for (let j = 0; j < 5; j++) {
      const w = 0.512 + random() * 0.534
      const b = box(
        gate,
        cap,
        u + d * (width * 0.5 + w * 0.38),
        h + 0.194 + j * 0.389,
        -0.024,
        w,
        0.382,
        0.773,
      )
      b.rotation.y = random() * 0.137
      if (h + 0.194 + j * 0.389 > top) break
    }
  }
  arch(k, gate, cap, 0, h, 0, r, width, 0.792, 21)
  for (const n of [-1, 1]) {
    arch(k, gate, facing, 0, h, n * 0.411, r, 0.092, 0.124, 23)
    arch(k, gate, stone, 0, h, n * 0.419, r + width - 0.056, 0.081, 0.131, 25)
    const face = group(gate, 0, h + r + width * 0.5, n * 0.449)
    box(face, facing, 0, 0, 0, 0.191, 0.19, 0.112).rotation.z = 0.785
    mesh(face, k.orb, rust, 0, 0, n * 0.061, 0.13, 0.132, 0.086)
  }
  return gate
}

function choke(k: Kit) {
  const { mat, scene, mesh, random, block, place } = k
  const cap = tiling(mat(0xbbc9c8, 'mossy_sandstone'), 2.412, 2.144, 'erosion')
  const limestone = surfaceFinish(mat(0x99a8a7, 'marble_cliff_04', 0.79), 'erosion')
  const iron = mat(0xa3926c, 'rust_coarse_01')
  // Narrowest at the second rib, then open into a long, cold arcade.
  for (const [i, z, r] of [
    [0, 4.749, 1.239],
    [1, 1.07, 1.037],
    [2, -1.154, 0.879],
    [3, -3.519, 1.043],
  ]) {
    passageArch(k, scene, 0, z, r, 2.036, 0)
    for (const d of [-1, 1]) {
      block(d * (r + 0.334), z, 0.669, 1.103)
      for (let j = 0; j < 7; j++) {
        const b = mesh(
          scene,
          rocks[j % 5],
          limestone,
          d * (r + 0.814 + random() * 0.348),
          0.04 + j * 0.732,
          z - 0.133,
          1.296,
          1.78,
          2.341,
        )
        b.rotation.z = -d * 0.037 * j
        b.rotation.y = 1.13 * j
      }
    }
    for (let j = 0; j < 8; j++) {
      const b = mesh(
        scene,
        rocks[(j + i) % 5],
        cap,
        (j - 3.5) * 0.398,
        3.96 + random() * 0.456,
        z,
        0.68 + random(),
        1.817 + random() * 0.486,
        1.623,
      )
      b.rotation.set(0.16, i, 0.176)
    }
    if (i === 1 || i === 3) {
      const d = i === 1 ? -1 : 1
      const shackle = k.group(scene, d * 1.17, 1.367, z + 0.624)
      for (let j = 0; j < 9; j++) {
        const loop = hoop(shackle, iron, 0.022 * sin(j * 0.3), -0.083 * j, (0.08 * j) / 9, 0.057, 0.01, 12)
        loop.scale.y = 1.335
        loop.rotation.y = j * PI * 0.49 + 0.427
        loop.rotation.x = -0.07
      }
      for (let j = 0; j < 9; j++) {
        const z0 = z - 0.311 + random() * 1.422
        const w = 0.079 + 0.291 * random()
        mesh(
          scene,
          rocks[j % 5],
          cap,
          d * (1.23 - random() * 0.369),
          0.117 * w,
          z0,
          w,
          0.591 * w,
          0.886 * w,
        ).rotation.y = j
      }
    }
  }
  const stone = k.mat(0xc3c7cb, 'seaworn_stone_tiles', 0.42)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 43; j++) {
      const z = -5.67 + j * 0.267
      const b = k.box(
        scene,
        stone,
        d * (0.792 + random() * 0.029),
        0.008,
        z,
        0.162,
        0.044 + random() * 0.027,
        0.259,
      )
      b.rotation.set(random() * 0.083, 0.024 * cos(j), d * 0.092)
      if (j % 2 === 0 && j > 9 && j < 35) place(scene, 'moss_01', 0.939 * d, 0.004, z, 0.339, 1.37 * j, 'max')
    }
  }
  localLight(scene, -1.43, 2.29, -2.347, 0xe39351, 7.784, 4.6)
  localLight(scene, 0.238, 3.156, -5.891, 0xa8ecff, 9.391, 5.671)
  scene.fog = new T.FogExp2(0x415361, 0.034)
}

function fork(k: Kit) {
  const { scene, mat, mesh, random, block } = k
  const base = tiling(mat(0xb59e82, 'castle_wall_slates'), 2.873, 2.962, 'erosion')
  const plinth = tiling(mat(0xd4bf96, 'seaworn_stone_tiles'), 2.522, 2.763, 'erosion')
  const rust = mat(0xab7050, 'rust_coarse_01', 0.491)
  // The north and northeast mouths flank one massive pier. Keep their
  // lower openings clear all the way to the next bend in each tunnel.
  for (const a of [0, PI / 4, PI]) {
    const x = sin(a) * 4.558,
      z = -cos(a) * 4.558
    const archway = passageArch(k, scene, x, z, 1.201, 2.614, -a, true)
    for (const d of [-1, 1]) {
      const cx = x + 1.476 * d * cos(a),
        cz = z + 1.476 * d * sin(a)
      block(cx, cz, 0.979, 1.186)
      column(k, archway, d * 1.574, 0.557, 0.183, 2.537, plinth, base)
      for (let j = 0; j < 8; j++) {
        const xx = d * (0.419 + random() * 1.071)
        const b = k.box(archway, j === 3 ? plinth : base, xx, 4.475 + 0.413 * j, 0.068, 1.113, 0.417, 1.146)
        b.rotation.y = 0.164 * random()
      }
      if (d === -1) k.box(archway, plinth, 0, 4.432, 0.207, 3.791, 0.19, 1.167)
      if (d === -1) k.box(archway, plinth, 0, 4.67, 0.189, 3.36, 0.281, 0.992)
    }
    localLight(archway, 0, 1.127, -1.684, a ? 0x70cfe1 : 0xd8dac6, 4.621, 4.362)
  }
  const abut = k.group(scene, 1.347, 0, -3.43)
  abut.rotation.y = -PI / 8
  column(k, abut, 0, 0, 0.366, 5.764, plinth, base)
  block(1.347, -3.43, 1.113, 1.149)
  for (let j = 0; j < 3; j++) {
    const h = 0.69 + 2.13 * j
    turn(
      abut,
      rust,
      0,
      h,
      0,
      [
        [0.337, -0.066],
        [0.441, -0.047],
        [0.463, 0.05],
        [0.298, 0.066],
      ],
      19,
    )
    for (let i = 0; i < 14; i++)
      mesh(
        abut,
        k.orb,
        rust,
        0.448 * sin((tau * i) / 14),
        h,
        0.448 * cos((tau * i) / 14),
        0.045,
        0.045,
        0.045,
      )
  }
  for (const d of [-1, 1]) {
    const pier = k.group(scene, d * 2.712, 0, 0.692)
    block(pier.position.x, 0.692, 1.192, 1.681)
    column(k, pier, 0, 0, 0.423, 6.781, base, plinth)
    for (let i = 0; i < 6; i++) {
      const b = k.box(pier, plinth, 0, 6.716 + 0.304 * i, 0, 1.216 - 0.061 * i, 0.302, 1.449 - 0.063 * i)
      b.rotation.x = i * 0.004
    }
  }
  arch(k, scene, plinth, 0, 4.312, 0.702, 2.323, 0.456, 1.05, 21)
  // Broken hanging support above the junction, out of the player's reach.
  for (let i = 0; i < 28; i++) {
    const link = hoop(
      scene,
      rust,
      -1.934 + 0.036 * sin(i * 0.28),
      5.384 - 0.097 * i,
      0.694 - (0.16 * i) / 28,
      0.061,
      0.016,
      10,
    )
    link.scale.y = 1.186
    link.rotation.y = PI * 0.5 * i + 0.372
  }
  localLight(scene, 0.131, 4.361, -2.997, 0xffae69, 19.326, 6.563)
  scene.fog = new T.FogExp2(0x445365, 0.064)
}

// On either side of the two mirror rooms the rock has folded into a
// sweeping S. These are geological twins, with different moisture levels.
function oxbow(k: Kit, north: boolean) {
  const { scene, mat, mesh, group, random, block } = k
  const limestone = surfaceFinish(
    mat(north ? 0xbebcb1 : 0xd3ab87, north ? 'marble_cliff_04' : 'sandstone_cracks', 1.047),
    'erosion',
  )
  const strata = surfaceFinish(
    mat(north ? 0x889494 : 0xb48271, north ? 'worn_rock_natural_01' : 'rock_boulder_cracked', 1.18),
    'erosion',
  )
  const pale = mat(north ? 0xa08774 : 0xbba076, 'leather_white')
  for (const [x, z, r] of [
    [2.811, -2.722, 1.53],
    [-2.658, -2.812, 1.141],
    [2.948, 2.811, 1.259],
    [-2.619, 2.579, 1.139],
  ]) {
    const g = group(scene, x, 0, z)
    const tilt = 0.086 * sin(x * z + 1)
    block(x, z, r * 1.542, r * 1.682)
    for (let i = 0; i < 29; i++) {
      const y = i * 0.222 - 0.027
      const a = tilt * y + 0.069 * sin(y * 2.629)
      const w = r * (1.913 + 0.248 * sin(i * 0.685) + 0.439 * cos(0.926 * y))
      const b = mesh(
        g,
        rocks[i % 5],
        i % 3 ? limestone : strata,
        a,
        y,
        cos(y * 0.737) * 0.233,
        w,
        0.34 + 0.41 * random(),
        w * 0.817,
      )
      b.rotation.set(-0.116, cos(y * 0.813) * 0.483 + i * 0.043, 0.139 * sin(y + 1.628), 'YXZ')
    }
    for (let j = 0; j < 14; j++) {
      const a = (tau * j) / 14
      const w = 0.217 + random() * 0.279
      const stone = mesh(
        g,
        rocks[j % 5],
        limestone,
        sin(a) * r * 0.941,
        0.014,
        cos(a) * r * 0.941,
        w * 0.946,
        w * 0.713,
        w * 1.413,
      )
      stone.rotation.y = a
    }
  }
  const count = 51
  for (let i = 0; i < count; i++) {
    const f = i / (count - 1)
    const a = f * PI * 0.86 + 0.106
    const carve = 1.827 + 0.18 * sin(f * 11)
    const x = 2.821 - Math.cos(a) * carve
    const z = -2.721 + Math.sin(a) * carve
    const w = 0.06 + random() * 0.298
    const b = mesh(scene, rocks[i % 5], i % 4 ? pale : strata, x, 0.023, z, w, w * 0.594, w * 1.287)
    b.rotation.y = a
    if (i % 7 === 1) k.place(scene, 'moss_01', x, 0.046, z, w * 1.42, i * 3.49, 'max')
  }
  // Alternating shelves and fins make the two turns apparent even when
  // the compass and floating labels have been hidden.
  for (const axis of [0, 1]) {
    const gate = group(scene)
    gate.rotation.y = (-PI / 2) * axis
    for (const d of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const g = mesh(
          gate,
          rocks[i % 5],
          i % 3 ? strata : limestone,
          d * (1.631 - 0.47 * (i / 10) ** 2),
          0.127 + 0.34 * i,
          -4.544,
          1.015,
          0.731,
          2.029,
        )
        g.rotation.y = d * 0.481 * sin(i * 0.34)
      }
  }
  localLight(scene, 1.344, 1.712, -1.115, north ? 0x69e2f9 : 0xff9b4e, 7.67, 4.516)
  localLight(scene, 4.798, 1.541, 0.371, north ? 0xffaf64 : 0x9adaf6, 6.67, 4.748)
  scene.fog = new T.FogExp2(north ? 0x314d59 : 0x5b4643, 0.079)
}

export function crossroads(k: Kit, id: number) {
  if (id === 228) choke(seeded(k, 2163))
  if (id === 175) fork(seeded(k, 354))
  if (id === 145 || id === 102) oxbow(seeded(k, 1576), id === 102)
}
