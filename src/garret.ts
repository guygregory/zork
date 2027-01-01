import * as T from 'three'
import { surfaceFinish } from './lighting'
import { type Kit, bend, hoop, eased, localLight, seeded, shaft, tiling, turn } from './craft'

const pi = Math.PI,
  tau = 2 * pi
const smooth = T.MathUtils.smoothstep

// A linen dust cover, cut and hemmed around a little stack of furniture.
// The top follows a rounded rectangle. At the corners the extra cloth
// gathers into longer folds and pools on the floor. Keep the weave in
// material coordinates as it turns down over the lip of the stack.
function ticking(k: Kit, parent: T.Group, width: number, height: number, depth: number) {
  const linen = surfaceFinish(k.mat(0xebd9b4, 'rough_linen', 1.013), 'wear')
  linen.side = T.DoubleSide
  linen.vertexColors = true
  linen.normalScale.setScalar(0.32)
  linen.roughness = 0.96
  const uv: number[] = [],
    xyz: number[] = [],
    idx: number[] = [],
    rgb: number[] = []
  const n = 176,
    rows = 69
  const turnAt = 16
  const edge = (angle: number) => {
    const x = Math.sin(angle),
      z = Math.cos(angle)
    const r = (Math.pow(Math.abs(x) / width, 9) + Math.pow(Math.abs(z) / depth, 9)) ** (-1 / 9)
    return { x: r * x, z: r * z, r }
  }
  const p = new T.Vector3(),
    last = new T.Vector3()
  const distance = [0]
  for (let i = 0; i <= n; i++) {
    const { x, z } = edge((tau * i) / n)
    p.set(x, 0, z)
    if (i) distance.push(distance[i - 1] + last.distanceTo(p))
    last.copy(p)
  }
  // Extra edge loops keep the two indigo stripes fine at arm's length.
  const lengths = Array.from({ length: rows + 1 }, (_, i) => i / rows)
  lengths.push(0.848, 0.853, 0.862, 0.866, 0.884, 0.889, 0.911, 0.916, 0.978, 0.987, 0.994)
  lengths.sort((a, b) => a - b)
  for (let j = 0; j <= turnAt + lengths.length - 1; j++) {
    const top = j < turnAt
    const t = top ? 0 : lengths[j - turnAt]
    const flat = top ? j / turnAt : 1
    for (let i = 0; i <= n; i++) {
      const a = (tau * i) / n,
        { x, z, r } = edge(a)
      const flare = Math.max(0, r / Math.hypot(width, depth) - 0.579)
      const corner = flare * flare * 7
      const length =
        height - 0.263 - 0.139 * Math.sin(a + 0.164) - 0.104 * Math.sin(3 * a - 0.815) + 0.397 * corner
      const pool = Math.max(0, length * t - height + 0.021)
      const ridge =
        Math.sin(12 * a + 0.72 * t) + 0.498 * Math.cos(18 * a - 2.37 * t) + 0.249 * Math.sin(33 * a + t * 3.3)
      const gather = 0.46 + 0.891 * corner + 0.136 * Math.cos(6 * a)
      const fold = ridge * gather * (t + 0.422 * smooth(t, 0, 0.428))
      const lip = smooth(t, 0, 0.081)
      const fall = 0.077 * Math.sin(19 * a + t * 3.127) + 0.057 * Math.cos(29 * a - 6.413 * t)
      const spread =
        flat * (1 + (0.05 * lip + 0.076 * t + 0.047 * fold + 0.438 * t * fall + 0.539 * pool) / r)
      const across = x * spread + t * 0.041 * Math.cos(4 * a + 1.438 * t)
      const along = z * spread + t * 0.021 * Math.sin(6 * a + 2.59 * t)
      const y =
        height +
        0.021 +
        0.007 * Math.cos(11 * along + 6 * across) +
        0.012 * Math.sin(12 * across + 3 * along) -
        length * t +
        0.019 * Math.sin(19 * a + 2 * t) * t +
        0.019 * fold
      const trailing = 0.011 + 0.031 * smooth(pool, 0, 0.219) * (0.6 + 0.4 * Math.sin(12 * a))
      xyz.push(across, Math.max(trailing, y), along)
      uv.push(top ? across + 0.073 : distance[i], top ? along : t * height)
      const stripe = (t >= 0.853 && t <= 0.862) || (t >= 0.889 && t <= 0.911)
      const light =
        (1 + 0.19 * fold - 0.037 * Math.cos(3 * a)) *
        (0.694 + 0.306 * smooth(y, 0.006, 0.279)) *
        (t > 0.978 ? 0.839 : 1)
      if (stripe) rgb.push(0.092 * light, 0.131 * light, 0.162 * light)
      else rgb.push(light, light * 0.953, light * 0.861)
      if (j && i) {
        const q = j * (n + 1) + i
        if (j > 1) idx.push(q - n - 2, q - n - 1, q)
        idx.push(q - n - 2, q, q - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  k.mesh(parent, g, linen, 0, 0, 0, 1, 1, 1)
}

// Rolled iron tyre and pegged, turned spokes. Two of the spokes have
// snapped at different lengths, leaving just their sockets at the rim.
function wheel(k: Kit, p: T.Group) {
  const { mat, group, mesh, cyl } = k
  const rim = mat(0x794732, 'weathered_planks')
  const iron = mat(0x584638, 'rust_coarse_01')
  const oak = mat(0xca965f, 'medieval_wood')
  const hub = group(p, 0.367, 0.579, 0.754)
  hub.rotation.set(-0.243, -0.087, 0.36, 'YXZ')
  hoop(hub, rim, 0, 0, 0, 0.523, 0.057, 56)
  for (const z of [-0.017, 0.017]) hoop(hub, iron, 0, 0, z, 0.578, 0.016, 56)
  for (const z of [-0.045, 0.045]) hoop(hub, oak, 0, 0, z, 0.499, 0.011, 56)
  const profile = [
    [0.047, 0],
    [0.112, 0],
    [0.115, 0.086],
    [0.092, 0.119],
    [0.089, 0.203],
    [0.061, 0.222],
    [0.034, 0.222],
    [0.034, 0.043],
    [0.047, 0],
  ]
  turn(hub, oak, 0, 0, -0.083, profile, 26).rotation.x = pi * 0.5
  hoop(hub, iron, 0, 0, 0.089, 0.089, 0.011)
  hoop(hub, iron, 0, 0, 0.139, 0.043, 0.013)
  for (let j = 0; j < 12; j++) {
    const g = group(hub)
    g.rotation.z = (tau * j) / 12
    const r = j === 7 ? 0.189 : j === 8 ? 0.257 : 0.502
    turn(
      g,
      oak,
      0,
      0.081,
      0,
      [
        [0.023, 0],
        [0.027, 0.028],
        [0.031, 0.051],
        [0.02, 0.098],
        [0.016, r - 0.111],
        [0.018, r - 0.081],
        [0, r - 0.079],
      ],
      10,
    )
    mesh(g, cyl, iron, 0, 0.523, 0.055, 0.017, 0.016, 0.017).rotation.x = pi * 0.5
    if (j % 2) continue
    mesh(g, cyl, iron, 0, 0.087, 0.014, 0.022, 0.181, 0.022).rotation.x = pi * 0.5
    hoop(g, iron, 0, 0.127, 0, 0.028, 0.0047, 12).rotation.x = pi * 0.5
  }
}

function roofDamage(k: Kit) {
  const { scene, mesh, mat, cyl, group, box, random } = k
  const peg = mat(0x9a8262, 'medieval_wood')
  const lath = tiling(mat(0x896447, 'weathered_planks'), 1.17, 0.51)
  // Splinter the old edges of the large gap in the west pitch. Thin
  // battens interrupt the shafts falling across the worktable below.
  const crack = group(scene, -2.924, 3.483, -1.005)
  crack.rotation.z = 0.615
  for (const d of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const w = 0.081 + random() * 0.049
      const len = 0.087 + random() ** 2 * 0.409
      box(
        crack,
        lath,
        (i - 9) * 0.121,
        0.038 * random(),
        (0.666 - len * 0.319) * d,
        w,
        0.065,
        len,
      ).rotation.set(0.04 * random(), 0.178 * (random() - 0.5), 0.12 * (random() - 0.5))
    }
    for (let i = 0; i < 7; i++) {
      const z = (i - 3) * 0.187
      const width = 0.068 + 0.246 * random()
      const x = d * (1.071 - width * 0.147)
      box(crack, lath, x, 0, z, width, 0.117, 0.183).rotation.y = 0.277 * (random() - 0.5)
    }
  }
  for (const x of [-0.473, 0.34])
    box(crack, lath, x, -0.11, 0.003, 0.089, 0.103, 1.821).rotation.y = x > 0 ? 0.057 : -0.18

  const nest = group(scene, 0.829, 3.944, -1.785)
  for (let i = 0; i < 74; i++) {
    const a = i * 2.4,
      r = 0.071 + 0.142 * random(),
      y = 0.078 * random()
    const stalk = (v: number, h: number) => [r * Math.cos(v), y + h, r * 0.753 * Math.sin(v)]
    bend(
      nest,
      i % 3 ? lath : peg,
      [stalk(a, 0.043), stalk(a + 0.741, -0.011), stalk(a + 1.64, 0.018)],
      0.004 + random() * 0.004,
      5,
      4,
    )
  }
  for (let j = 0; j < 7; j++) {
    const x = 0.658 + random() * 0.334
    shaft(
      k,
      scene,
      peg,
      [x, 3.943, -1.905],
      [x + random() * 0.137, 3.926 - 0.139 * random(), -2.23 + random() * 0.128],
      0.007,
    )
  }
}

export function garret(kit: Kit) {
  const k = seeded(kit, 11194)
  const { scene, box, mat, mesh, random, block } = k
  const pine = mat(0xa97446, 'medieval_wood')
  const iron = mat(0x574a41, 'rust_coarse_01')
  const base = mat(0x563827, 'weathered_planks')
  for (const d of [-1, 1]) {
    box(scene, base, 5.527 * d, 0.067, 0, 0.183, 0.179, 11.352)
    box(scene, base, 0, 0.067, d * 5.614, 11.21, 0.179, 0.163)
  }
  atticCorner(k, scene)
  block(-4.39, 4.253, 1.527, 2.082)
  roofDamage(k)
  // Brittle shavings beneath the missing planks, curling slightly up at
  // each end. Keep the path through the stair opening free of geometry.
  for (let j = 0; j < 84; j++) {
    const a = j * 2.4,
      r = random() ** 0.617
    const x = -1.637 + 1.723 * r * Math.cos(a),
      z = -0.233 + 1.378 * r * Math.sin(a)
    if (x < -2.149 && z > -0.553) continue
    const s = 0.029 + random() ** 3 * 0.134
    const v = 0.007 + random() * 0.013
    const piece = mesh(scene, k.rock, j % 3 ? pine : iron, x, 0.004, z, s, v, v * 2.47)
    piece.rotation.set(0.226 * (random() - 0.5), j * 0.273, 0.067 * random())
    piece.castShadow = s > 0.079
  }
}

// The chest and its cool patch of light are visible from both floors.
export function atticCorner(k: Kit, parent: T.Object3D) {
  const { group, mat } = k
  const pine = mat(0xa97446, 'medieval_wood')
  const iron = mat(0x574a41, 'rust_coarse_01')
  const old = group(parent, -4.459, 0, 4.221)
  old.rotation.y = 1.989
  for (const d of [-1, 1])
    for (const f of [-1, 1]) {
      turn(
        old,
        pine,
        d * 0.73,
        0,
        f * 0.356,
        [
          [0.051, 0],
          [0.061, 0.036],
          [0.052, 0.091],
          [0.047, 0.167],
          [0.061, 0.216],
          [0.059, 0.31],
        ],
        12,
      )
    }
  eased(old, pine, 0, 0.598, 0, 1.591, 0.817, 0.831, 0.037)
  for (let j = 0; j < 3; j++) {
    const y = 0.354 + j * 0.245
    eased(old, pine, 0, y, 0.429, 1.522, 0.227, 0.051, 0.02)
    for (const d of [-1, 1]) hoop(old, iron, d * 0.473, y, 0.47, 0.049, 0.009, 14).rotation.y = 0.36
  }
  ticking(k, old, 0.916, 1.056, 0.499)
  wheel(k, old)
  localLight(parent, -3.249, 2.087, 3.715, 0xd6ebff, 4.01, 4.789)
}

// Build the same slope over the landing from either side of the cut.
// At the open well the post sits outboard of the banister. Fit the
// diagonal and the iron straps to that actual intersection with the roof.
export function roofPitch(k: Kit, parent: T.Object3D, d: number) {
  const { mesh, mat, cyl, box, group } = k
  const plank = mat(0xcdb89b, 'medieval_wood')
  const oak = tiling(mat(0xd1b891, 'weathered_planks'), 2.31, 3.67)
  const shingle = mat(0x493d31, 'weathered_planks')
  const rust = mat(0x916349, 'rust_coarse_01')
  const peg = mat(0x9a8262, 'medieval_wood')
  for (let i = 0; i < 19; i++) {
    const z = -5.796 + 0.639 * i
    // Daylight filters through a jagged length of missing roof boards.
    for (let j = 0; j < 3; j++) {
      if (d === -1 && ((i === 7 && j === 1) || (i === 8 && j === 1) || (i === 12 && j === 2))) continue
      const x = 0.977 + 1.947 * j
      box(parent, shingle, d * x, 5.524 - 0.707 * x, z, 2.439, 0.136, 0.663).rotation.z = -d * 0.615
    }
  }
  for (let i = -3; i <= 3; i++) {
    const z = 1.786 * i
    box(parent, plank, d * 2.84, 3.346, z, 7.02, 0.237, 0.251).rotation.z = -d * 0.615
    if (i === 0)
      for (let j = 0; j < 4; j++)
        box(parent, plank, d * (0.83 + j * 1.38), 4.684 - j * 0.976, 0, 0.132, 0.171, 11.39)
    for (const x of [0.657, 2.089, 3.412])
      for (const f of [-1, 1])
        mesh(parent, cyl, rust, x * d, 5.33 - 0.707 * x, z + 0.13 * f, 0.029, 0.026, 0.029).rotation.x =
          pi * 0.5
    if (i % 2 === 0) continue
    if (d === 1) box(parent, oak, 0, 3.871, z, 4.446, 0.16, 0.279)
    const post = (d < 0 && i === 1 ? 4.398 : 3.79) * d
    const top = 3.346 - Math.tan(0.615) * (Math.abs(post) - 2.84)
    const x = d * 2.712,
      y = 3.44
    box(parent, plank, post, top * 0.5, z, 0.178, top, 0.234)
    const lo = top - 1.019,
      hi = y - 0.079
    const brace = box(
      parent,
      plank,
      (post + x) * 0.5,
      (hi + lo) * 0.5,
      z,
      Math.hypot(x - post, hi - lo),
      0.164,
      0.204,
    )
    brace.rotation.z = Math.atan2(hi - lo, x - post)
    const a = group(parent, x, y, z)
    a.rotation.z = -0.615 * d
    for (const f of [-1, 1]) box(a, rust, f * 0.119, 0.002, 0, 0.062, 0.268, 0.28)
    box(a, rust, 0, -0.156, 0, 0.326, 0.042, 0.293)
    box(parent, rust, post, top - 0.418, z, 0.21, 0.14, 0.271)
    for (const f of [-1, 1]) {
      const depth = f * 0.146
      for (const u of [-1, 1])
        mesh(a, cyl, peg, u * 0.12, 0, depth, 0.051, 0.034, 0.051).rotation.x = pi * 0.5
      mesh(parent, cyl, peg, post, top - 0.418, z + depth, 0.059, 0.042, 0.059).rotation.x = pi * 0.5
    }
  }
}
