import * as T from 'three'
import { type Kit, bend, eased, hoop, localLight, shaft, tiling, turn } from './craft'

const pi = Math.PI

// Saw and round the edges of a profiled board. The runners, legs and neck
// share a timber grain, but the cuts follow their own outlines.
function cut(
  k: Kit,
  parent: T.Object3D,
  material: T.Material,
  z: number,
  profile: number[][],
  thickness: number,
  bevel: number,
) {
  const shape = new T.Shape(profile.map(([x, y]) => new T.Vector2(x, y)))
  const stock = new T.ExtrudeGeometry(shape, {
    depth: thickness - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
  })
  return k.mesh(parent, stock, material, 0, 0, z - thickness / 2 + bevel, 1, 1, 1)
}

export function rockingHorse(k: Kit) {
  const { group, mesh, mat, scene, block, orb } = k
  const p = group(scene, -1.651, 0, 4.831)
  p.rotation.y = 0.121
  const cherry = tiling(mat(0xb86439, 'medieval_wood'), 0.926, 0.617)
  const paint = tiling(mat(0xffe2b5, 'leather_white'), 0.51, 0.531, 'erosion')
  paint.normalScale.setScalar(0.191)
  const oak = tiling(mat(0x7f512e, 'weathered_planks'), 0.417, 0.688, 'erosion')
  const gold = mat(0xbf8739),
    onyx = mat(0x120e09).clone()
  onyx.roughness = 0.15
  const saddle = mat(0x893126, 'brown_leather', 1.138)
  const harness = mat(0x4e291d, 'brown_leather')
  const iron = mat(0x8f795a, 'rust_coarse_01')
  for (const d of [-1, 1]) {
    const a = d * 0.237
    const rocker = (x: number) => 0.01 + 0.19 * x * x + 0.036 * x ** 4
    const board = Array.from({ length: 33 }, (_, i) => 0.059 * (i - 16))
    cut(
      k,
      p,
      cherry,
      a,
      [...board.map((x) => [x, rocker(x)]), ...board.reverse().map((x) => [x, rocker(x) + 0.076])],
      0.065,
      0.009,
    )
    bend(
      p,
      gold,
      board.map((x) => [x, rocker(x) + 0.037, a + d * 0.034]),
      0.0031,
      43,
    )
    for (const f of [-1, 1]) {
      for (const x of [0.606, 0.699, 0.806, 0.898])
        mesh(p, orb, gold, x * f, rocker(x) + 0.036, a + d * 0.035, 0.025, 0.027, 0.006)
      const hoof = group(p)
      hoof.scale.x = f
      const leg = group(hoof, 0, 0, d * 0.218)
      leg.rotation.x = -0.14 * d
      cut(
        k,
        leg,
        paint,
        0,
        [
          [0.186, 0.711],
          [0.309, 0.771],
          [0.366, 0.631],
          [0.358, 0.538],
          [0.411, 0.426],
          [0.449, 0.374],
          [0.443, 0.332],
          [0.491, 0.19],
          [0.408, 0.176],
          [0.369, 0.294],
          [0.327, 0.359],
          [0.294, 0.49],
          [0.236, 0.579],
        ],
        0.109,
        0.019,
      )
      mesh(leg, orb, paint, 0.291, 0.66, 0.003, 0.212, 0.305, 0.153).rotation.z = 0.231
      mesh(leg, orb, gold, 0.293, 0.643, d * 0.083, 0.069, 0.069, 0.015)
      mesh(leg, orb, iron, 0.293, 0.643, d * 0.093, 0.032, 0.032, 0.011)
      cut(
        k,
        leg,
        oak,
        0,
        [
          [0.377, 0.181],
          [0.4, 0.244],
          [0.488, 0.233],
          [0.552, 0.188],
          [0.544, 0.151],
          [0.388, 0.149],
        ],
        0.117,
        0.01,
      )
      shaft(k, leg, gold, [0.387, 0.176, d * 0.06], [0.542, 0.187, d * 0.06], 0.008)
      eased(leg, saddle, 0.285, 0.723, d * 0.072, 0.038, 0.044, 0.014, 0.006)
    }
  }
  for (const x of [-0.461, 0.461]) eased(p, cherry, x, 0.118, 0, 0.217, 0.065, 0.582, 0.014)

  mesh(p, orb, paint, -0.009, 0.698, 0, 0.912, 0.369, 0.418)
  mesh(p, orb, paint, 0.254, 0.746, 0, 0.367, 0.423, 0.37).rotation.z = -0.418
  cut(
    k,
    p,
    paint,
    0,
    [
      [0.117, 0.836],
      [0.18, 1.011],
      [0.223, 1.104],
      [0.273, 1.144],
      [0.351, 1.171],
      [0.419, 1.178],
      [0.513, 1.135],
      [0.492, 1.027],
      [0.427, 0.962],
      [0.419, 0.803],
      [0.38, 0.743],
      [0.296, 0.731],
    ],
    0.221,
    0.039,
  )
  const head = group(p, 0.406, 1.122, 0)
  head.rotation.z = -0.443
  mesh(head, orb, paint, 0.084, 0, 0, 0.392, 0.257, 0.246)
  mesh(head, orb, paint, 0.234, 0.017, 0, 0.247, 0.17, 0.172)
  mesh(head, orb, oak, 0.327, 0.019, 0, 0.126, 0.144, 0.152)
  for (const d of [-1, 1]) {
    const ear = mesh(head, orb, paint, -0.041, 0.158, d * 0.074, 0.086, 0.199, 0.057)
    ear.rotation.set(d * 0.34, 0.2, -0.231)
    mesh(head, orb, harness, -0.016, 0.166, d * 0.105, 0.05, 0.123, 0.02).rotation.set(d * 0.34, 0.2, -0.216)
    mesh(head, orb, onyx, 0.081, 0.035, d * 0.118, 0.032, 0.039, 0.024)
    hoop(head, gold, 0.081, 0.035, d * 0.123, 0.019, 0.0038, 22)
    mesh(head, orb, onyx, 0.337, 0.047, d * 0.072, 0.033, 0.015, 0.011)
    bend(
      head,
      harness,
      [
        [0.232, 0.103, 0],
        [0.241, 0.067, d * 0.074],
        [0.241, 0.013, d * 0.092],
        [0.234, -0.055, d * 0.084],
        [0.217, -0.075, 0],
      ],
      0.011,
    )
    bend(
      head,
      harness,
      [
        [0.24, 0.019, d * 0.086],
        [0.122, -0.023, d * 0.118],
        [0.004, -0.016, d * 0.114],
        [-0.054, 0.079, d * 0.092],
      ],
      0.0136,
    )
    hoop(head, gold, 0.239, -0.032, d * 0.103, 0.032, 0.006)
    bend(
      p,
      harness,
      [
        [0.598, 0.989, d * 0.118],
        [0.411, 0.856, d * 0.23],
        [0.143, 0.877, d * 0.211],
        [0.117, 0.972, d * 0.159],
      ],
      0.0086,
    )
  }
  for (let i = 0; i < 19; i++) {
    const a = (i - 9) * 0.009
    const fall = 0.096 + 0.042 * Math.sin(i * 1.27)
    bend(
      p,
      i % 4 === 2 ? cherry : oak,
      [
        [0.401, 1.187, a],
        [0.297, 1.214, a],
        [0.194, 1.139, a * 1.2],
        [0.173, 1.047, a * 1.53],
        [0.211 - fall, 0.997, a * 1.74],
        [0.161 - fall, 0.882, a * 1.849],
      ],
      0.0181,
      19,
      6,
    )
    bend(
      p,
      i % 5 === 2 ? cherry : oak,
      [
        [-0.29, 0.744, a],
        [-0.446, 0.782, a],
        [-0.536, 0.689, a * 0.831],
        [-0.548, 0.534, a * 1.027],
        [-0.599, 0.423, a * 1.184],
        [-0.641 - fall, 0.399 + a * 0.871, a * 1.329],
      ],
      0.021,
      21,
      6,
    )
  }
  const seat = group(p, -0.061, 0.861, 0)
  eased(seat, saddle, 0, 0, 0, 0.379, 0.084, 0.339, 0.04)
  for (const d of [-1, 1]) {
    const skirt = eased(seat, saddle, 0, -0.081, d * 0.176, 0.344, 0.224, 0.051, 0.021)
    skirt.rotation.x = d * -0.284
    bend(
      seat,
      gold,
      [
        [-0.171, -0.077, d * 0.204],
        [-0.126, -0.168, d * 0.225],
        [0.12, -0.168, d * 0.225],
        [0.171, -0.063, d * 0.204],
      ],
      0.004,
    )
    eased(seat, harness, 0, -0.198, d * 0.233, 0.045, 0.299, 0.016, 0.007)
    hoop(seat, iron, 0, -0.433, d * 0.239, 0.098, 0.012)
    eased(seat, iron, 0, -0.513, d * 0.238, 0.164, 0.024, 0.049, 0.009)
    mesh(seat, orb, gold, 0, -0.079, d * 0.242, 0.036, 0.036, 0.012)
  }
  turn(
    p,
    cherry,
    0.278,
    0.962,
    0,
    [
      [0, -0.341],
      [0.023, -0.33],
      [0.026, -0.302],
      [0.018, -0.287],
      [0.018, 0.287],
      [0.026, 0.302],
      [0.023, 0.33],
      [0, 0.341],
    ],
    22,
  ).rotation.x = pi / 2
  block(-1.648, 4.857, 1.989, 0.767)
  localLight(scene, -0.357, 2.021, 4.276, 0xc8e1f7, 1.144, 3.517)
}
