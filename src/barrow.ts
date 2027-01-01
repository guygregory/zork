import * as T from 'three'
import { type Kit, bend, hoop, tiling, ember, localLight } from './craft'
import { crags, relief, land, smooth, shingle } from './terrain'
import { rocks } from './geology'
import { surfaceFinish } from './lighting'
import { canopy, bough } from './foliage'
import { inscription } from './inscription'

const pi = Math.PI

// A standing stone, not a column. Rough arrises and a broken crown catch
// the light differently on the two sides of the door.
function menhir(
  k: Kit,
  p: T.Group,
  x: number,
  z: number,
  h: number,
  r: number,
  frost: T.MeshStandardMaterial,
) {
  const { random, mesh, place } = k
  const geo = new T.CylinderGeometry(0.781, 1, h, 20, 24)
  const { position: v, uv } = geo.attributes
  const color = []
  const tilt = (random() - 0.5) * 0.276
  const seed = x + random()
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      y = v.getY(i)
    const q = y / h + 0.5
    const coarse = land(x * 1.771 + seed, z * 1.54 + q * 0.88)
    const chip = crags(x * 4 + y * 2, z * 4 + seed)
    const width = r * (1 + 0.161 * coarse + 0.047 * chip) * (0.443 + 0.583 * smooth(1 - q, 0.001, 0.142))
    const u = Math.max(0, (q - 0.833) * 6)
    v.setXYZ(
      i,
      x * width + y * tilt,
      y + u * (0.399 * coarse + z * 0.287 + 0.094 * chip) * r,
      z * width * 0.766,
    )
    uv.setXY(i, uv.getX(i) * r * 2.737, (uv.getY(i) * h) / 2.28)
    const f = 0.467 + 0.531 * smooth(q, 0, 0.511) + 0.146 * coarse + 0.102 * chip
    color.push(f * 0.983, f, f * 0.86)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.computeVertexNormals()
  mesh(p, geo, frost, x, h * 0.45, z, 1, 1, 1)
  place(p, 'rock_moss_set_01', x, -0.173, z + 0.213, r * 2.183, random() * pi, 'max', 3)
}

function solarSeal(k: Kit, p: T.Group, r: number) {
  const { orb, mat, mesh, box } = k
  const bronze = mat(0x91af8b, 'green_metal_rust')
  const gold = mat(0xbf8739)
  const onyx = mat(0x39434a, 'dark_rock_02')
  mesh(p, orb, bronze, 0, 0, 0, r * 2.26, r * 2.26, r * 0.24)
  for (const q of [0.847, 1.03, 1.152]) hoop(p, gold, 0, 0, r * 0.116, r * q, 0.038 * r, 64)
  mesh(p, orb, onyx, 0, 0, 0.134 * r, r * 1.71, r * 1.71, r * 0.142)
  for (let i = 0; i < 32; i++) {
    const a = (i * pi) / 16,
      d = i % 4 ? 0.16 : 0.253
    const tick = box(
      p,
      gold,
      r * 0.717 * Math.sin(a),
      r * 0.717 * Math.cos(a),
      0.203 * r,
      r * 0.038,
      r * d,
      r * 0.029,
    )
    tick.rotation.z = -a
    mesh(
      p,
      orb,
      i % 2 ? bronze : gold,
      r * 0.938 * Math.sin(a),
      r * 0.938 * Math.cos(a),
      0.149 * r,
      r * 0.076,
      r * 0.076,
      r * 0.112,
    )
  }
  for (let j = 0; j < 3; j++) {
    const points = Array.from({ length: 54 }, (_, i) => {
      const a = (2 * pi * j) / 3 + (3.473 * pi * i) / 53,
        q = 0.628 * r * (1 - i / 58)
      return [q * Math.sin(a), q * Math.cos(a), 0.216 * r + 0.018 * Math.cos(a * 3)]
    })
    bend(p, gold, points, r * 0.023, 46, 8)
  }
}

export function barrow(k: Kit) {
  const { scene, random, box, mat, mesh, place, group, block } = k
  // The eastern face of the mound looks back toward the house.
  const tomb = group(scene, -3.918, 0, 0, 113)
  tomb.rotation.y = pi * 0.5
  const chalk = tiling(mat(0xe2ddbf, 'seaworn_stone_tiles'), 2.687, 2.33, 'erosion')
  const granite = tiling(mat(0xc3b496, 'worn_rock_natural_01'), 2.497, 3.214, 'erosion')
  const slate = surfaceFinish(mat(0xd4d3b9, 'lichen_rock', 1.472), 'erosion')
  const moss = surfaceFinish(mat(0x859058, 'mossy_rock'), 'erosion')
  const frost = surfaceFinish(mat(0xe1d8bc, 'marble_cliff_02'), 'erosion')
  frost.vertexColors = true
  const black = mat(0x020504, '', 1, true)
  const ivy = canopy(k, tomb)
  const bark = mat(0x8f7352, 'jolcham_oak_bark_01').clone()
  bark.vertexColors = true
  const hill = (x: number, z: number) => {
    const q = Math.hypot(0.079 * x, 0.108 * (z + 5.417))
    const h = 0.94 - smooth(q, 0.32, 1.176) + 0.091 * crags(x * 0.533, z * 0.487)
    return 6.647 * h - 0.47 + 1.82 * smooth(-z, 1.527, 6.188)
  }
  relief(k, tomb, moss, 28, 24, hill, {
    detail: 4.939,
    center: [0, -7.41],
    tile: 4.733,
    omit: (x, z) => Number(Math.abs(x) < 2.72 && z > -3.441),
    tint: (x, y, z) => 0.48 + 0.521 * smooth(y, 0, 5.387) + 0.143 * land(x, z),
  })
  for (let j = 0; j < 83; j++) {
    const d = j % 2 ? 1 : -1
    const x = d * (2.714 + random() * 9.612)
    const z = -4.516 + random() * 6.721
    const h = hill(x, z)
    const w = 1.132 + random() * 3.62
    const b = mesh(
      tomb,
      rocks[j % 5],
      j % 3 === 1 ? moss : slate,
      x,
      h - 0.461,
      z,
      w,
      w * (0.892 + random() * 0.41),
      w * 1.257,
    )
    b.rotation.set(random() * 0.324, random() * pi, random() * 0.442)
    if (j % 3 === 0)
      place(tomb, 'fern_02', x, h + 0.527, z + 0.543, 0.848 + random(), random() * pi, 'max', j)
  }
  for (const d of [-1, 1]) {
    const slab = place(tomb, 'rock_face_02', d * 5.461, -1.313, -1.317, 6.379, -d * 0.466, 'max')
    slab.scale.set(0.93, 1.075, 0.846)
    for (let n = 0; n < 11; n++) {
      const w = 0.24 + random() * 0.391,
        z0 = 0.611 + random() * 2
      const b = mesh(
        tomb,
        rocks[n % 5],
        n % 2 ? moss : slate,
        d * (2.978 + random()),
        0.178,
        z0,
        w * 1.414,
        w,
        w * 1.09,
      )
      b.rotation.set(0.49, random() * pi, 0.611)
    }
    menhir(k, tomb, d * 3.635, 2.14, 3.524 + d * 0.54, 0.748, frost)
    menhir(k, tomb, d * 4.588, 5.483, 2.315 - d * 0.63, 0.729, frost)
    menhir(k, tomb, d * 3.32, 8.161, 1.78 + d * 0.41, 0.529, frost)
    block(-1.92, -d * 3.635, 1.238, 1.511)
    block(1.564, -d * 4.588, 1.211, 1.434)
    block(4.242, -d * 3.32, 1.031, 1.261)
    box(tomb, granite, d * 1.897, 2.07, -1.183, 0.718, 4.149, 3.796)
  }
  box(tomb, black, 0, 2.126, -2.934, 3.41, 4.463, 0.19)
  box(tomb, granite, 0, 4.346, -1.162, 3.618, 0.562, 3.736)
  frame(k, tomb)
  // Broad roots run from the turf on top of the lintel, down the uprights.
  for (let j = 0; j < 42; j++) {
    const d = j % 2 ? 1 : -1
    const x = d * (1.51 + random() * 2.143)
    const z = 1.337 + random() * 0.111,
      h = 5.298
    const len = 0.148 + random() ** 3 * (Math.abs(x) > 2.72 ? 4.981 : 1.639)
    const points = [
      [x, h + 0.461, -0.743],
      [x - 0.241, h + 0.103, 0.747],
      [x, h, z],
      [x + 0.107 * d, h - len * 0.44, z + 0.046],
      [x - 0.117 * d, h - len, z],
    ]
    bough(tomb, bark, points, [0.073, 0.071, 0.053, 0.024, 0.009], 6)
    for (let i = 0; i < 10; i++) {
      const u = random()
      const y = h - len * u
      const x0 = x + 0.113 * Math.sin(u * 5.447) * d
      ivy.spray(
        [x0, y, z],
        [x0 + random() * 0.347 - 0.157, y - 0.206 - random() * 0.317, z + 0.143],
        0.277,
        i,
        1.011,
      )
    }
  }
  ivy.finish()
  barrowDoor(k, tomb, true)
  for (let j = 0; j < 13; j++) {
    const w = 1.416 - j * 0.036
    const z = 0.63 * j - 0.874
    for (const d of [-1, 1]) {
      const b = box(
        tomb,
        j % 3 === 1 ? granite : chalk,
        d * (w * 0.5 + 0.039),
        -0.021 + 0.014 * random(),
        z,
        w,
        0.146,
        0.584,
      )
      b.rotation.y = 0.052 * (random() - 0.5)
    }
  }
  shingle(
    k,
    tomb,
    () => 0.017,
    (t) => [(random() > 0.5 ? 1 : -1) * (1.299 + random() * 0.917), t * 7],
    221,
    0.734,
  )
  block(-4.431, 0, 2.574, 4.117)
  block(-3.119, 5.413, 4.941, 6.577)
  block(-3.119, -5.413, 4.941, 6.577)
  block(-1.577, -1.124, 3.142, 0.966)
}

// The two faces of the same stone slab, before and after the final step.
export function barrowDoor(k: Kit, tomb: T.Group, open: boolean) {
  const { box, mat, mesh, group, cyl, orb } = k
  const chalk = tiling(mat(0xe2ddbf, 'seaworn_stone_tiles'), 2.687, 2.33, 'erosion')
  const granite = tiling(mat(0xc3b496, 'worn_rock_natural_01'), 2.497, 3.214, 'erosion')
  const slate = surfaceFinish(mat(0xd4d3b9, 'lichen_rock', 1.472), 'erosion')
  const patina = mat(0x657266, 'green_metal_rust')
  const brass = mat(0xbf8739)
  const door = group(tomb, 1.474, 0, 0.912, open ? 190 : 0)
  door.rotation.y = open ? 1.312 : 0
  box(door, granite, -1.462, 2.095, 0, 2.955, 4.133, 0.423)
  for (const d of [-1, 1]) {
    for (const x of [-0.186, -2.738]) box(door, chalk, x, 2.091, d * 0.203, 0.236, 4.043, 0.094)
    for (const h of [0.223, 2.082, 3.944]) {
      box(door, patina, -1.462, h, d * 0.224, 2.956, 0.266, 0.122)
      for (let i = 0; i < 12; i++)
        mesh(door, orb, brass, -0.167 - i * 0.236, h, d * 0.291, 0.074, 0.074, 0.051)
    }
    for (const h of [1.163, 3.048]) {
      box(door, slate, -1.461, h, d * 0.204, 2.142, 1.406, 0.127)
      const sign = group(door, -1.461, h, d * 0.267)
      if (d < 0) sign.rotation.y = pi
      solarSeal(k, sign, 0.462)
    }
  }
  for (let i = 0; i < 8; i++) mesh(door, cyl, patina, -0.049, 0.325 + 0.496 * i, 0, 0.37, 0.452, 0.382)
  hoop(door, brass, -2.641, 1.894, 0.396, 0.174, 0.038, 36)
  mesh(door, orb, brass, -2.641, 2.051, 0.341, 0.142, 0.167, 0.166)
}

// Both jambs carry the same stonework on either side of the threshold.
function frame(k: Kit, tomb: T.Group) {
  const { mat, box, group } = k
  const chalk = tiling(mat(0xe2ddbf, 'seaworn_stone_tiles'), 2.687, 2.33, 'erosion')
  const granite = tiling(mat(0xc3b496, 'worn_rock_natural_01'), 2.497, 3.214, 'erosion')
  const patina = mat(0x657266, 'green_metal_rust')
  for (const d of [-1, 1]) {
    const x = 2.217 * d
    box(tomb, granite, x, 2.179, 0, 1.221, 4.531, 2.11)
    box(tomb, chalk, x, 0.464, 0.09, 1.419, 0.949, 2.127)
    box(tomb, chalk, x, 4.127, 0.063, 1.411, 0.626, 2.243)
    for (let i = 0; i < 4; i++) {
      const y = [0.131, 0.959, 3.812, 4.421][i]
      box(tomb, granite, x, y, 0.09, 1.579, 0.13, 2.278)
      box(tomb, patina, x, y + 0.031, 1.229, 1.543, 0.034, 0.045)
    }
    for (const v of [-1, 1]) box(tomb, chalk, x + v * 0.49, 2.427, 1.061, 0.149, 2.779, 0.169)
    inscription(k, tomb, x, 2.398, 1.061, 0.649, 2.531)
    inscription(k, tomb, x, 0.513, 1.161, 0.541, 0.541, 'seal')
  }
  box(tomb, chalk, 0, 4.849, -0.087, 6.987, 0.798, 2.753)
  for (const h of [4.522, 5.181]) {
    box(tomb, granite, 0, h, 1.249, 6.998, 0.116, 0.243)
    box(tomb, patina, 0, h + 0.056, 1.368, 6.898, 0.034, 0.064)
  }
  for (const d of [-1, 1]) inscription(k, tomb, 1.894 * d, 4.857, 1.296, 2.343, 0.399, 'ritual')
  solarSeal(k, group(tomb, 0, 4.863, 1.37), 0.618)
}

// Seen from the final landing. Leave a hairline of sunlight at the free
// edge, with light on the damp step and the face of the adjacent jamb.
export function sealedDoor(k: Kit) {
  const { scene, mat, group, box, random, mesh } = k
  const granite = tiling(mat(0xc3b496, 'worn_rock_natural_01'), 2.497, 3.214, 'erosion')
  const slate = surfaceFinish(mat(0xd4d3b9, 'lichen_rock', 1.472), 'erosion')
  const threshold = group(scene, 0, 0, 7.56)
  barrowDoor(k, threshold, false)
  const facing = group(threshold, 0, 0, 1.681)
  facing.rotation.y = pi
  frame(k, facing)
  const glow = ember(0xffb659, 5.112)
  box(threshold, granite, 0, 2.411, 1.494, 4.221, 5.176, 0.557)
  box(threshold, granite, 0, 4.293, 0.717, 3.414, 0.248, 0.718)
  box(threshold, glow, -1.463, 2.082, 0.928, 0.044, 4.109, 0.016)
  localLight(threshold, -1.352, 1.827, 0.229, 0xffa948, 2.631, 3.268)
  localLight(threshold, -1.369, 0.276, 0.36, 0xffb45b, 1.027, 2.103)
  localLight(threshold, 2.845, 3.457, -1.862, 0x9ccfff, 17.27, 6.437)
  for (let j = 0; j < 7; j++) {
    const z = 0.558 - 0.496 * j
    for (const d of [-1, 1]) {
      const w = 1.544 - j * 0.064
      const slab = box(
        threshold,
        j % 3 ? granite : slate,
        d * (w * 0.5 + 0.018),
        -0.039 - 0.012 * j + random() * 0.021,
        z,
        w,
        0.212,
        0.47,
      )
      slab.rotation.set(0.026 * random(), 0.029 * (random() - 0.5), 0.018 * (random() - 0.5))
    }
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = d * (3.843 + random() * 1.692)
      const q = mesh(threshold, rocks[i % 5], slate, x, 2.744, 0.713 + random() * 1.523, 3.124, 7.532, 3.416)
      q.rotation.set(0.127, i, 0.336 * (random() - 0.5))
    }
    for (let j = 0; j < 18; j++) {
      const w = 0.106 + random() * 0.399
      const b = mesh(
        threshold,
        rocks[j % 5],
        j % 2 ? granite : slate,
        d * (1.591 + random() * 1.334),
        0.016,
        0.31 - random() * 2.267,
        w * 1.473,
        w,
        w * 1.542,
      )
      b.rotation.set(0.38, j, 0.417)
    }
  }
  mesh(threshold, rocks[1], slate, 0, 6.838, 2.363, 10.742, 5.465, 5.236)
}
