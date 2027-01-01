import { type Kit, bend, eased, hoop, seeded, tiling, turn } from './craft'
import { metals, pipe } from './foundry'
import { lettering } from './inscription'

const pi = Math.PI

// Check-in board at the pit head. Some tallies never made it back from
// the lower levels. Each disc is suspended below its own little hook.
export function checkBoard(kit: Kit) {
  const k = seeded(kit, 1882)
  const { box, scene, mesh, mat, group, random, cyl, block } = k
  const { steel, rust, copper, rubber } = metals(k)
  const g = group(scene, 5.052, 0, 1.389)
  g.rotation.y = -pi * 0.5 - 0.134
  const board = tiling(mat(0xaa7752, 'weathered_planks'), 1.583, 2.436)
  const oak = mat(0x68492e, 'medieval_wood')
  for (const d of [-1, 1]) {
    const post = box(g, oak, d * 1.221, 2.17, -0.131, 0.158, 4.73, 0.254)
    post.rotation.z = -d * 0.032
    box(g, steel, d * 1.148, 0.363, -0.119, 0.257, 0.165, 0.271)
    box(g, board, 0, 1.882 + 0.782 * d, 0.016, 2.664, 0.113, 0.164)
    box(g, rust, d * 1.317, 1.901, 0.037, 0.071, 1.711, 0.191)
  }
  for (let i = 0; i < 9; i++) box(g, board, 0, 1.205 + i * 0.168, 0, 2.632, 0.166, 0.088)
  box(g, oak, 0, 2.447, 0.066, 2.536, 0.261, 0.074)
  lettering(k, g, 'P I T    C H E C K S', 0, 2.448, 0.109, 1.897, 0.165, 'gold')
  for (let row = 0; row < 6; row++) {
    const y = 2.211 - 0.183 * row
    for (let col = 0; col < 14; col++) {
      const x = (col - 6.5) * 0.172
      mesh(g, cyl, rust, x, y, 0.087, 0.017, 0.083, 0.018).rotation.x = pi * 0.42
      if (random() < (row === 3 ? 0.727 : 0.331)) continue
      const tag = group(g, x, y, 0.098)
      tag.rotation.z = (random() - 0.5) * 0.382
      tag.rotation.x = 0.117 + random() * 0.44
      const round = random() < 0.731
      if (round) mesh(tag, cyl, copper, 0, -0.046, 0, 0.113, 0.011, 0.113).rotation.x = pi * 0.5
      else box(tag, steel, 0, -0.043, 0, 0.086, 0.108, 0.013)
      mesh(tag, cyl, rubber, 0, -0.009, 0.007, 0.018, 0.003, 0.018).rotation.x = pi * 0.5
      box(tag, rust, 0, -0.05, 0.008, 0.047, 0.013, 0.002)
    }
  }
  box(g, oak, 0, 1.079, 0.103, 2.633, 0.058, 0.412)
  for (let j = 0; j < 9; j++)
    hoop(
      g,
      copper,
      random() * 0.674 - 0.973,
      1.116 + random() * 0.017,
      0.139 + 0.102 * random(),
      0.036,
      0.005,
      13,
    ).rotation.x = pi * 0.5
  bend(
    g,
    rubber,
    [
      [-1.334, 1.476, 0.174],
      [-1.448, 1.026, 0.211],
      [-1.421, 0.183, 0.214],
      [-1.18, 0.031, 0.152],
      [-0.486, 0.026, 0.497],
    ],
    0.017,
  )
  block(5.052, 1.389, 0.839, 2.939)
}

// Porcelain insulators and cloth-covered mains branching off the mine's
// ventilation duct. Slack between supports follows the sag of the copper.
export function switchgear(k: Kit) {
  const { group, scene, box, mesh, mat, cyl, block } = k
  const { steel, verdigris, rubber, copper, rust } = metals(k)
  const white = mat(0xc9c5ab, 'marble_01')
  const g = group(scene, -1.946, 0, 4.116)
  g.rotation.y = pi - 0.452
  const wood = tiling(mat(0x946c4b, 'weathered_planks'), 2.548)
  for (let i = 0; i < 9; i++) box(g, wood, -1.022 + i * 0.259, 1.774, -0.066, 0.253, 2.519, 0.149)
  for (const d of [-1, 1]) {
    const x = d * 1.161
    box(g, rust, x, 2.134, -0.094, 0.128, 4.6, 0.169)
    box(g, steel, 0, 1.797 + d * 1.217, 0.028, 2.526, 0.106, 0.114)
    pipe(k, g, verdigris, [x, 0.024, 0.136], [x, 3.51, 0.136], 0.057, 3)
    bend(
      g,
      verdigris,
      [
        [x, 3.5, 0.136],
        [x, 3.751, 0.134],
        [x + 0.19 * d, 3.956, 0.167],
        [x + 2.74 * d, 4.091, 0.461],
      ],
      0.057,
    )
  }
  eased(g, verdigris, -0.141, 1.691, 0.092, 1.44, 1.421, 0.192, 0.029)
  box(g, rubber, -0.141, 1.696, 0.188, 1.236, 1.248, 0.011)
  const labels = group(g, 0.759, 1.46, 0.11)
  eased(labels, steel, 0, 0, 0, 0.208, 0.466, 0.118)
  for (let j = 0; j < 9; j++) box(labels, rubber, 0, 0.143 - j * 0.037, 0.061, 0.148, 0.013, 0.011)
  for (let i = 0; i < 5; i++) {
    const x = -0.601 + 0.231 * i
    for (const d of [-1, 1]) {
      const fixture = group(g, x, 1.656 + 0.413 * d, 0.208)
      fixture.rotation.x = pi / 2
      turn(
        fixture,
        white,
        0,
        0,
        0,
        [
          [0.067, 0],
          [0.073, 0.039],
          [0.047, 0.06],
          [0.079, 0.095],
          [0.064, 0.117],
          [0.042, 0.121],
          [0.041, 0.154],
          [0.068, 0.171],
          [0.052, 0.196],
          [0, 0.196],
        ],
        15,
      )
      mesh(fixture, cyl, copper, 0, 0.202, 0, 0.051, 0.024, 0.051)
      const end = 1.656 + d * 0.413
      bend(
        g,
        i % 2 ? rubber : copper,
        [
          [x, end, 0.409],
          [x, end + 0.091 * d, 0.408],
          [x + 0.043 * d, end + 0.312 * d, 0.241],
          [x + 0.077 * d, end + 0.629 * d, 0.188],
          [x + 0.196 * d, end + 1.043 * d, 0.096],
          [x + 0.548 * d, end + (d > 0 ? 1.879 : 1.432) * d, 0.089],
        ],
        0.014,
        22,
        6,
      )
    }
    mesh(g, cyl, rust, x, 1.66, 0.406, 0.027, 0.826, 0.027)
    for (const y of [1.416, 1.874]) mesh(g, cyl, copper, x, y, 0.406, 0.058, 0.117, 0.058)
    mesh(g, cyl, i === 2 ? rust : white, x, 1.643, 0.406, 0.056, 0.364, 0.056)
  }
  lettering(k, g, 'HIGH   VOLTAGE', -0.116, 2.698, 0.027, 1.29, 0.237, 'enamel')
  for (let j = 0; j < 4; j++) {
    const x = -0.923 + j * 0.068
    bend(
      g,
      rubber,
      [
        [x, 0.87, 0.12],
        [x - 0.105, 0.114, 0.271],
        [x - 0.328, 0.026, 0.369],
        [x - 0.76, 0.019, 0.153],
        [x - 1.128, 0.023, 0.074],
      ],
      0.021,
    )
  }
  block(-1.891, 4.043, 2.561, 1.264)
}
