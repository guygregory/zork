import * as T from 'three'
import { arch, bend, ember, hoop, localLight, tiling, turn, type Kit } from './craft'
import { flame, firelight } from './combustion'
import { surfaceFinish } from './lighting'
const pi = Math.PI,
  tau = 2 * pi

// Floor cut-outs are measured at the walk surface. Shafts and stairs stay
// visible from either lip of the opening and through the gaps in a balustrade.
export type Well =
  | { x: number; z: number; r: number }
  | { x: number; z: number; width: number; length: number; angle?: number }
export function pavement(k: Kit, floor: T.Material, wells: Well[], r = 8.9) {
  const shape = new T.Shape()
  shape.moveTo(-r, -r)
  // When a flight continues beyond the edge of the slab its cut must be
  // part of the outer contour. A closed hole leaves a lip above the steps.
  const open = wells.find((well) => 'length' in well && !well.angle && well.z + well.length / 2 >= r)
  if (open && 'length' in open) {
    const left = open.x - open.width / 2,
      right = left + open.width,
      edge = -open.z + open.length / 2
    shape.lineTo(left, -r)
    shape.lineTo(left, edge)
    shape.lineTo(right, edge)
    shape.lineTo(right, -r)
  }
  shape.lineTo(r, -r)
  shape.lineTo(r, r)
  shape.lineTo(-r, r)
  shape.closePath()
  for (const well of wells) {
    if (well === open) continue
    const path = new T.Path()
    if ('r' in well) {
      path.absarc(well.x, -well.z, well.r, 0, -tau, true)
    } else {
      const a = well.angle || 0
      for (const [u, v] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ]) {
        const x = 0.5 * well.width * u,
          z = 0.5 * well.length * v
        const X = well.x + x * Math.cos(a) - z * Math.sin(a),
          Y = -well.z + x * Math.sin(a) + z * Math.cos(a)
        if (u === -1 && v === -1) path.moveTo(X, Y)
        else path.lineTo(X, Y)
      }
      path.closePath()
    }
    shape.holes.push(path)
  }
  const geometry = new T.ExtrudeGeometry(shape, { bevelEnabled: false, depth: 0.219, curveSegments: 37 })
  const slab = k.mesh(k.scene, geometry, floor, 0, -0.219, 0, 1, 1, 1)
  slab.rotation.x = -pi * 0.5
  return slab
}

// Compute a local axis-aligned collision rectangle for a run rotated by 90°.
export function lower(
  k: Kit,
  x: number,
  z: number,
  width = 1.51,
  length = 3.41,
  angle = 0,
  tag = 177,
  below?: 'atlantis' | 'hades',
) {
  const { mat, box, group, scene, block } = k
  const steps = group(scene, x, 0, z, tag)
  steps.rotation.y = angle
  const sea = below === 'atlantis',
    inferno = below === 'hades'
  const stone = tiling(
    mat(sea ? 0xc8c09c : inferno ? 0x876455 : 0xb4a095, sea ? 'seaworn_stone_tiles' : 'castle_brick_07'),
    2.39,
    2.81,
    'erosion',
  )
  const slab = tiling(
    mat(sea ? 0x7da6a1 : inferno ? 0x795545 : 0xe3d5bf, sea ? 'marble_01' : 'wet_mossy_concrete_wall'),
    2.54,
    2.66,
    'erosion',
  )
  const iron = mat(0x7c6147, 'rust_coarse_01', 0.461)
  const brass = mat(0xbf8739)
  const n = Math.round(length / 0.286)
  for (let i = 0; i < n; i++) {
    const rise = -0.149 - i * 0.218
    const h = length / n
    const cz = length * 0.5 - (i + 0.5) * h
    box(steps, slab, 0, rise - 0.126, cz, width, 0.25, h + 0.017)
    box(steps, stone, 0, rise - 0.256, cz + 0.029, width - 0.075, 0.293, h)
    for (const d of [-1, 1]) {
      if (!i) box(steps, stone, d * (width * 0.5 + 0.137), -0.981, 0.043, 0.38, 3.148, length + 0.286)
      box(steps, slab, d * (width * 0.5 + 0.137), 0.61, cz, 0.452, 0.19, h - 0.008)
    }
  }
  const end = -length / 2 + 0.147
  const height = -0.149 - (n - 1) * 0.218
  const landing = group(steps, 0, height, end)
  box(landing, stone, 0, -0.17, -1.092, width + 0.742, 0.36, 2.677)
  box(landing, mat(0x060709, '', 1, true), 0, 1, -2.271, width + 0.417, 2.876, 0.308)
  for (const d of [-1, 1]) {
    const px = d * (width * 0.5 + 0.169)
    box(landing, stone, px, 1.147, -1.067, 0.39, 2.412, 2.38)
    for (let j = 0; j <= 4; j++) {
      const z = length * 0.481 - j * length * 0.243
      const bar = group(steps, px, 0.681, z)
      box(bar, slab, 0, 0.077, 0, 0.312, 0.251, 0.302)
      turn(
        bar,
        iron,
        0,
        0.201,
        0,
        [
          [0, 0],
          [0.091, 0],
          [0.084, 0.059],
          [0.041, 0.082],
          [0.033, 0.354],
          [0.06, 0.403],
          [0, 0.405],
        ],
        12,
      )
      hoop(bar, brass, 0, 0.572, 0, 0.054, 0.011, 12).rotation.x = pi * 0.5
      if (j < 4) {
        bend(
          bar,
          iron,
          [
            [0, 0.596, 0],
            [0, 0.583, -length * 0.127],
            [0, 0.596, -length * 0.243],
          ],
          0.038,
          6,
          6,
        )
        bend(
          bar,
          brass,
          [
            [0, 0.47, 0],
            [-0.025 * d, 0.28, -length * 0.117],
            [0, 0.47, -length * 0.243],
          ],
          0.017,
          7,
          5,
        )
      }
    }
    box(steps, stone, px, (height + 1.589) * 0.5 + 0.072, end, 0.481, 1.723 - height, 1.163)
    box(steps, slab, px, 1.546, end, 0.573, 0.229, 1.214)
    box(steps, brass, px, 1.409, end + 0.597, 0.294, 0.043, 0.063)
  }
  arch(k, steps, slab, 0, 1.637, end, width * 0.5, 0.447, 1.087, 15)
  // The lower arch is recessed and follows the last visible step.
  arch(k, landing, stone, 0, 1.381, -1.524, width * 0.492, 0.336, 1.365, 11)
  box(steps, stone, 0, 1.051, end - 0.758, width + 0.781, 0.694, 1.371)
  box(steps, slab, 0, 0.762, end - 0.047, width + 0.256, 0.143, 0.374)
  box(landing, stone, 0, 2.546, -1.727, width + 0.911, 0.492, 1.291)
  const glow = inferno ? 0xff380f : sea ? 0x39ffdc : 0x79bbf3
  localLight(steps, 0.15, -0.654, -length * 0.231, glow, below ? 10.721 : 4.784, below ? 5.639 : 3.712)
  localLight(
    steps,
    -0.456,
    1.016,
    end + 1.231,
    inferno ? 0xff4217 : sea ? 0x76e5ee : 0xf0be76,
    below ? 6.471 : 2.832,
    4.363,
  )
  if (below) {
    for (const d of [-1, 1]) {
      const at = d * (width * 0.5 + 0.237)
      if (sea) {
        column(k, steps, at, end + 0.881, 0.212, 2.421, slab, brass)
        k.place(steps, 'bronze_ray_statue', at, 2.467, end + 0.835, 0.64, -d * 0.347, 'max')
        for (let j = 0; j < 4; j++) {
          k.place(
            steps,
            'lambis_shell',
            d * (width * 0.5 + 0.133),
            0.701,
            0.883 - 0.431 * j,
            0.147 + 0.125 * Math.sin(j * 1.738) ** 2,
            4.496 * j,
            'max',
          )
        }
      } else {
        // Blackened iron spikes, with smoldering embers built into the arch.
        for (let j = 0; j <= 8; j++) {
          const f = j / 8
          const x = d * (0.831 + 0.063 * Math.cos(j))
          const y = 1.815 + f * 0.162
          const h = 0.311 + 0.292 * Math.cos(j * 0.735) ** 2
          turn(
            steps,
            iron,
            x,
            y - 0.396,
            end + f * 1.042,
            [
              [0.021, 0],
              [0.023, h * 0.54],
              [0.061, h * 0.63],
              [0, h],
            ],
            5,
          )
        }
        box(steps, iron, at, 1.45, end + 0.534, 0.126, 0.113, 1.351)
        box(steps, brass, at, 0.886, end + 0.586, 0.263, 0.319, 0.263)
        flame(steps, at, 1.041, end + 0.606, 0.311, 0.469, d * 1.761)
      }
    }
  }
  const W = width + 0.47,
    L = length + 0.04,
    s = Math.abs(Math.sin(angle)),
    c = Math.abs(Math.cos(angle))
  block(x, z, W * c + L * s, L * c + W * s)
  return { x, z, width, length, angle }
}

// Rising runs with sloped, inset retaining walls and individually worn ends.
export function ascent(
  k: Kit,
  x: number,
  z: number,
  width: number,
  yaw: number,
  n = 13,
  rise = 0.226,
  tread = 0.292,
  tag = 177,
  sand = false,
) {
  const { box, mat, group, random, block, scene } = k
  const run = group(scene, x, 0, z, tag)
  run.rotation.y = yaw
  const stone = tiling(
    mat(0xb9ae98, sand ? 'large_sandstone_blocks_01' : 'castle_brick_07'),
    2.63,
    2.48,
    'erosion',
  )
  const steps = tiling(mat(0xc7bda5, 'worn_rock_natural_01'), 2.15, 2.31)
  for (let i = 0; i < n; i++) {
    const y = (i + 1) * rise,
      at = -(i + 0.5) * tread
    box(run, stone, 0, y * 0.5 - 0.048, at, width, y + 0.039, tread)
    box(run, steps, 0, y - 0.049, at + 0.017, width - 0.027 * random(), 0.093, tread + 0.029)
    for (const d of [-1, 1]) {
      const sx = d * (width * 0.5 + 0.127)
      box(run, stone, sx, y * 0.5 + 0.13, at, 0.269, y + 0.328, tread)
      box(run, steps, sx, y + 0.318, at, 0.318, 0.113, tread - 0.005)
    }
  }
  const length = n * tread
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  block(
    x - s * length * 0.5,
    z - c * length * 0.5,
    Math.abs(c) * (width + 0.358) + Math.abs(s) * length,
    Math.abs(c) * length + Math.abs(s) * (width + 0.358),
  )
  const entrance = group(run, 0, n * rise, -length + 0.047)
  const r = width * 0.49
  arch(k, entrance, steps, 0, 1.518, 0, r, 0.264, 0.647)
  for (const d of [-1, 1]) box(entrance, stone, d * (r + 0.142), 0.753, 0, 0.316, 1.526, 0.623)
  // A series of darker arches and a turning landing retain depth when
  // looking up from the first step or across a submerged hall.
  const bronze = mat(0xbd883c)
  const iron = mat(0x806d53, 'rust_coarse_01')
  for (const d of [-1, 1]) {
    const px = d * (r + 0.163)
    box(entrance, steps, px, 1.443, 0.04, 0.414, 0.16, 0.811)
    box(entrance, bronze, px, 1.353, 0.39, 0.348, 0.038, 0.066)
    box(entrance, stone, px, 1.177, -1.89, 0.376, 2.503, 3.279)
    for (let i = 0; i < 3; i++) {
      const post = group(run, d * (width * 0.5 + 0.13), rise * (1 + 4 * i) + 0.354, -(0.5 + 4 * i) * tread)
      turn(
        post,
        iron,
        0,
        0,
        0,
        [
          [0.09, 0],
          [0.083, 0.127],
          [0.05, 0.162],
          [0.056, 0.587],
          [0.072, 0.616],
          [0, 0.68],
        ],
        10,
      )
      k.mesh(post, k.orb, bronze, 0, 0.669, 0, 0.109, 0.101, 0.109)
    }
    bend(
      run,
      iron,
      [
        [px, rise + 0.919, -0.5 * tread],
        [px, rise * 5 + 0.919, -4.5 * tread],
        [px, rise * 9 + 0.919, -8.5 * tread],
        [px, rise * n + 0.97, -length + 0.227],
      ],
      0.035,
      15,
      7,
    )
  }
  arch(k, entrance, stone, 0, 1.52, -1.021, r, 0.297, 1.643, 13)
  arch(k, entrance, steps, 0, 1.539, -2.311, r, 0.297, 0.362, 13)
  box(entrance, stone, 0, 2.191 + r, -1.902, width + 1.384, 1.028, 4.076)
  box(entrance, steps, 0, -0.132, -1.784, width + 0.499, 0.273, 3.651)
  for (let i = 0; i < 6; i++) {
    const dz = i * 0.261
    box(entrance, stone, 0, i * 0.087, -2.134 - dz, width + 0.25, 0.231 * i + 0.17, 0.276)
  }
  box(entrance, mat(0x040509, '', 1, true), 0, 1.61, -3.647, width + 0.572, 3.522, 0.21)
  localLight(entrance, -0.13, 1.124, -0.941, 0xffba78, 8.618, 5.42)
  return run
}

export function plinth(
  k: Kit,
  g: T.Object3D,
  stone: T.Material,
  r: number,
  height: number,
  trim: T.Material = stone,
) {
  const { box } = k
  box(g, stone, 0, 0.5 * height, 0, r * 1.74, height * 0.91, r * 1.736)
  for (const [y, f, t] of [
    [0.114, 1.923, 0.089],
    [0.044, 2.017, 0.092],
    [height - 0.079, 1.889, 0.081],
    [height - 0.023, 1.992, 0.073],
  ])
    box(g, t < 0.085 ? trim : stone, 0, y, 0, r * f, t, r * f)
}

export function column(
  k: Kit,
  p: T.Object3D,
  x: number,
  z: number,
  r: number,
  h: number,
  stone: T.MeshStandardMaterial,
  trim: T.Material,
  ruin = false,
) {
  const g = k.group(p, x, 0, z)
  const n = 96
  const levels = [0, 0.013, 0.105, 0.24, 0.375, 0.449, 0.601, 0.834, 0.93, 0.983, 1]
  const xyz = [],
    uv = [],
    indices = [],
    colors = []
  // Narrow curved flutes continue through the drums. A broken column has a
  // sheared top rather than a decorative capital at the point of fracture.
  for (let j = 0; j < levels.length; j++) {
    const h0 = levels[j]
    for (let i = 0; i <= n; i++) {
      const a = (i * tau) / n
      const flute = 0.5 - 0.5 * Math.cos(a * 16)
      const depth = Math.pow(flute, 0.562)
      const w = r * (1.018 - 0.068 * h0 - 0.108 * depth + 0.044 * Math.sin(h0 * pi))
      const edge = ruin
        ? (Math.max(0, h0 - 0.73) / 0.27) *
          (0.54 * Math.cos(a - 0.42) + 0.37 * Math.sin(5 * a) + k.random() * 0.349) *
          r
        : 0
      const y = r * 0.852 + (h - r * (ruin ? 0.853 : 1.94)) * h0 + edge
      xyz.push(w * Math.sin(a), y, w * Math.cos(a))
      uv.push((2 * i) / n, y / 2.827)
      const light = (0.994 - 0.34 * depth) * (0.86 + 0.21 * k.random())
      colors.push(light, light, light * 0.974)
      if (j * i) {
        const id = j * (n + 1) + i
        indices.push(id - n - 2, id - n - 1, id, id - n - 2, id, id - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const shaft = surfaceFinish(stone, 'erosion')
  shaft.vertexColors = true
  k.mesh(g, geo, shaft, 0, 0, 0, 1, 1, 1)
  const b = r
  k.box(g, stone, 0, b * 0.142, 0, 2.859 * b, b * 0.285, 2.859 * b)
  turn(
    g,
    stone,
    0,
    0,
    0,
    [
      [1.478 * b, 0.273 * b],
      [1.461 * b, 0.404 * b],
      [1.332 * b, 0.473 * b],
      [1.17 * b, 0.58 * b],
      [1.129 * b, 0.812 * b],
      [1.022 * b, 0.914 * b],
      [0, 0.918 * b],
    ],
    32,
  )
  for (const y of [0.444 * b, 0.796 * b]) {
    hoop(g, trim, 0, y, 0, (y < b * 0.6 ? 1.37 : 1.109) * b, 0.071 * b, 28).rotation.x = pi * 0.5
  }
  if (!ruin) {
    turn(
      g,
      stone,
      0,
      h,
      0,
      [
        [0.845 * b, -1.24 * b],
        [1.027 * b, -1.16 * b],
        [1.066 * b, -1.05 * b],
        [1.044 * b, -0.919 * b],
        [1.28 * b, -0.653 * b],
        [1.419 * b, -0.52 * b],
        [1.441 * b, -0.382 * b],
        [0, -0.342 * b],
      ],
      32,
    )
    for (const y of [-1.099, -0.413])
      hoop(g, trim, 0, h + y * b, 0, (y < -1 ? 1.047 : 1.414) * b, 0.078 * b, 28).rotation.x = pi * 0.5
    k.box(g, stone, 0, h - 0.138 * b, 0, 2.945 * b, 0.45 * b, 2.945 * b)
  } else k.mesh(g, k.rock, stone, 0, h - 0.114, 0, 2.267 * b, 0.73 * b, 2.19 * b)
  return g
}

export function brazier(k: Kit, p: T.Object3D, x: number, z: number, h = 1.47, scale = 1) {
  const { mat, mesh, group, orb, rock, random } = k
  const iron = mat(0xada696, 'rust_coarse_01')
  const bronze = mat(0xbf8739)
  const charcoal = mat(0x190f0b, 'dark_rock_02')
  const glow = ember(0xff5911, 3.876)
  const g = group(p, x, h, z)
  g.scale.setScalar(scale)
  const bowl = turn(
    g,
    iron,
    0,
    0,
    0,
    [
      [0, -0.391],
      [0.071, -0.398],
      [0.128, -0.326],
      [0.104, -0.303],
      [0.231, -0.267],
      [0.352, -0.186],
      [0.418, -0.121],
      [0.445, -0.036],
      [0.401, -0.03],
      [0.326, -0.096],
      [0.236, -0.18],
      [0, -0.204],
    ],
    24,
  )
  bowl.material.side = T.DoubleSide
  for (const [y, r] of [
    [-0.29, 0.164],
    [-0.116, 0.419],
    [-0.048, 0.447],
  ])
    hoop(g, bronze, 0, y, 0, r, 0.014).rotation.x = pi * 0.5
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8,
      d = Math.sin(a),
      e = Math.cos(a)
    mesh(g, orb, bronze, 0.438 * d, -0.082, 0.438 * e, 0.051, 0.052, 0.049)
    bend(
      g,
      iron,
      [
        [0.13 * d, -0.301, 0.13 * e],
        [0.341 * d, -0.235, 0.341 * e],
        [0.432 * d, -0.074, 0.432 * e],
        [0.453 * d, 0.12, 0.453 * e],
      ],
      0.019,
      9,
    )
  }
  mesh(g, orb, glow, 0, -0.064, 0, 0.682, 0.093, 0.679).castShadow = false
  for (let i = 0; i < 33; i++) {
    const a = i * 2.39,
      r = 0.302 * random()
    const coal = mesh(
      g,
      rock,
      i % 7 === 0 ? glow : charcoal,
      r * Math.sin(a),
      -0.056 + 0.089 * random(),
      r * Math.cos(a),
      0.169,
      0.078 + random() * 0.097,
      0.158,
    )
    coal.rotation.y = a
  }
  const fires: T.PointLight[] = (k.scene.userData.braziers ??= [])
  const phase = 1.317 * fires.length
  flame(g, 0, 0.009, 0, 1.13, 1.178, phase, 'bowl')
  for (const d of [-1, 1])
    flame(g, d * 0.161, -0.053, 0.041, 0.526, 0.581 + random() * 0.512, phase + 0.379 * d, 'coals')
  flame(g, 0.066, 0, -0.128, 0.751, 0.877, phase + 0.711, 'coals')
  const fire = localLight(g, 0, 0.243, 0, 0xff802c, 14.77 * scale, 8.41)
  firelight(k.scene, fire, 1, phase)
  fires.push(fire)
  return g
}
