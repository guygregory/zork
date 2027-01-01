import * as T from 'three'
import { type Kit, bend, eased, ember, hoop, localLight, shaft, tiling, turn } from './craft'
import { skull } from './necropolis'
import { canopy } from './foliage'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi

// Both sides of the clearing use the same ironwork, clearance and hinge.
// The lock is on the underside. Its bow swings loose when GRUNLOCK changes.
export function grate(k: Kit, g: T.Group, s: State, open: boolean) {
  const { group, mesh, orb, mat, box, cyl } = k
  const rust = tiling(mat(0x9c8971, 'rust_coarse_01'), 1.5, 1.32, 'erosion')
  const shoe = mat(0x54483d, 'rusty_painted_metal', 0.36)
  const bronze = mat(0xc38a45)
  const bone = mat(0xcebd96, 'leather_white', 0.59)
  const lip = tiling(mat(0xc1b492, 'wet_mossy_concrete_wall'), 2.17, 1.78)
  const black = mat(0x060403)
  for (let i = 0; i < 4; i++) {
    const side = group(g)
    side.rotation.y = i * pi * 0.5
    for (let j = -2; j <= 2; j++) {
      box(side, lip, j * 0.419, -0.105, -0.926, 0.414, 0.187, 0.243)
    }
    box(side, shoe, 0, -0.038, -0.824, 1.71, 0.137, 0.051)
    box(side, rust, 0, -0.054, -0.782, 1.65, 0.034, 0.092)
    for (let j = -3; j <= 3; j++) mesh(side, cyl, bronze, j * 0.237, 0.032, -0.824, 0.023, 0.011, 0.022)
  }
  const grate = group(g, 0, 0.041, -0.782)
  grate.userData = { hinge: 'x', angle: -1.691 }
  grate.rotation.x = open ? -1.691 : 0
  for (let j = -5; j <= 5; j++) box(grate, rust, j * 0.143, 0, 0.779, 0.047, 0.075, 1.547)
  for (let i = 0; i < 3; i++) {
    const z = 0.038 + i * 0.741
    box(grate, shoe, 0, 0.002, z, 1.571, 0.102, 0.075)
    for (let j = -5; j <= 5; j++) {
      for (const d of [-1, 1]) mesh(grate, orb, bronze, j * 0.143, 0.049 * d, z, 0.023, 0.021, 0.023)
    }
  }
  for (const d of [-1, 1]) {
    const x = 0.524 * d
    box(grate, shoe, d * 0.761, 0, 0.776, 0.051, 0.092, 1.528)
    box(grate, shoe, x, 0.049, 0.206, 0.076, 0.012, 0.384)
    box(g, shoe, x, 0.003, -0.893, 0.113, 0.044, 0.193)
    shaft(k, g, rust, [x - 0.143, 0.041, -0.782], [x + 0.143, 0.041, -0.782], 0.112)
    for (const n of [-1, 1]) hoop(g, bronze, x + 0.078 * n, 0.041, -0.782, 0.056, 0.012).rotation.y = pi * 0.5
    hoop(grate, bronze, 0.13 * d, 0.051, 1.385, 0.063, 0.015).rotation.y = pi * 0.5
  }
  shaft(k, grate, bronze, [-0.15, 0.116, 1.385], [0.15, 0.116, 1.385], 0.038)
  // The shackle passes through a staple at the lip and a tang on the gate.
  const lock = group(grate, 0, -0.074, 1.472)
  lock.rotation.x = 0.631
  for (const d of [-1, 1]) box(lock, rust, d * 0.068, -0.019, 0, 0.051, 0.17, 0.097)
  hoop(lock, bronze, 0, -0.101, 0, 0.081, 0.027)
  const pad = group(lock, 0, -0.151, 0.017)
  pad.rotation.z = s.grateUnlocked ? -1.243 : 0.047
  if (s.grateUnlocked) pad.position.x = 0.104
  bend(
    pad,
    shoe,
    [
      [-0.114, -0.184, 0],
      [-0.116, -0.023, 0],
      [-0.073, 0.055, 0],
      [0, 0.083, 0],
      [0.073, 0.055, 0],
      [0.116, -0.023, 0],
      [0.116, -0.184, 0],
    ],
    0.03,
  )
  eased(pad, bronze, 0, -0.302, 0, 0.513, 0.448, 0.119, 0.065)
  eased(pad, shoe, 0, -0.301, 0.024, 0.443, 0.369, 0.114, 0.057)
  hoop(pad, shoe, 0, -0.291, -0.063, 0.157, 0.012)
  for (let i = 0; i < 12; i++)
    mesh(
      pad,
      orb,
      shoe,
      0.131 * Math.sin((i * pi) / 6),
      -0.291 + 0.131 * Math.cos((i * pi) / 6),
      -0.064,
      0.022,
      0.022,
      0.017,
    )
  for (const d of [-1, 1]) {
    const cross = group(pad, 0, -0.265, 0.101)
    cross.rotation.z = 0.509 * d
    shaft(k, cross, bone, [-0.22, 0, 0], [0.22, 0, 0], 0.031)
    for (const x of [-0.21, 0.21]) {
      for (const y of [-0.015, 0.015]) mesh(cross, orb, bone, x, y, 0, 0.048, 0.039, 0.043)
    }
  }
  skull(k, pad, 0, -0.234, 0.145, 1.176)
  const escutcheon = group(pad, 0, -0.415, 0.087)
  turn(escutcheon, bronze, 0, 0, 0, [
    [0, 0],
    [0.054, 0],
    [0.052, 0.025],
    [0.046, 0.031],
    [0, 0.031],
  ]).rotation.x = pi * 0.5
  mesh(escutcheon, orb, black, 0, 0.009, 0.034, 0.03, 0.03, 0.009)
  box(escutcheon, black, 0, -0.012, 0.034, 0.017, 0.034, 0.005)
  if (s.here === 160) {
    // Look straight down past the ladder and see the floor in the room below.
    const well = group(g, 0, -4.14, 0)
    const walls = tiling(mat(0x635946, 'brick_moss_001'), 3.11, 2.832)
    box(well, mat(0x15110c, 'dry_riverbed_rock'), 0, -0.203, 0, 5, 0.374, 5)
    for (let i = 0; i < 4; i++) {
      const side = group(well)
      side.rotation.y = i * pi * 0.5
      box(side, walls, 0, 2.006, -1.028, 2.533, 4.116, 0.432)
    }
    ladder(k, well, true)
    k.block(0, -1, 1.62, 1.62)
  }
}

function ladder(k: Kit, p: T.Object3D, inside = false) {
  const { group, box, mesh, mat, cyl } = k
  const oak = tiling(mat(0xc29e6d, 'medieval_wood'), 2.642, 2.268, 'erosion')
  const iron = mat(0x665542, 'rust_coarse_01', 0.46)
  const h = 4.018
  const z0 = inside ? -0.608 : -1.674
  const lean = Math.atan2(-0.63 - z0, h)
  const flight = group(p, 0, 0, z0, 29)
  flight.rotation.x = lean
  const length = h / Math.cos(lean)
  for (const d of [-1, 1]) {
    const x = 0.423 * d
    box(flight, oak, x, length * 0.49, 0, 0.113, length * 1.011, 0.154)
    for (let j = 0; j < 4; j++) {
      box(
        flight,
        iron,
        x,
        j === 0 ? 0.19 : length - 0.13 * j + 0.02,
        0,
        0.127,
        j === 0 ? 0.394 : 0.079,
        0.169,
      )
    }
    if (!inside) {
      box(flight, iron, x, length - 0.236, -0.112, 0.093, 0.083, 0.376)
      box(flight, iron, x, length - 0.179, -0.274, 0.184, 0.221, 0.048)
    }
  }
  for (let j = 0; j < 14; j++) {
    const y = 0.226 + ((length - 0.419) * j) / 13
    box(flight, oak, 0, y, 0, 0.877, 0.069, 0.121)
    for (const d of [-1, 1])
      mesh(flight, cyl, iron, 0.48 * d, y, 0, 0.033, 0.019, 0.034).rotation.z = pi * 0.5
  }
}

// Each leaf has a creased midrib, asymmetric lobes and a rolled tip. A low
// core of compressed litter keeps the gate concealed until the pile is moved.
export function leaves(k: Kit, p: T.Object3D, heap = true) {
  const { random, mat, mesh } = k
  const scale = heap ? 1 : 1.81
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const tints = [0xc25c23, 0xad873e, 0xe6a947, 0x7e5128, 0x937326, 0xca732d, 0x664125, 0x9f3622, 0xdb9c5f]
  const tint = new T.Color()
  const count = heap ? 1319 : 267
  for (let j = 0; j < count; j++) {
    const r = Math.sqrt(random())
    const a = random() * tau,
      b = random() * tau
    const x = Math.sin(a) * r * 1.529 * scale,
      z = Math.cos(a) * r * 1.366 * scale
    const y = 0.012 + (heap ? (0.341 + 0.144 * random()) * (1 - r * r) : 0)
    const len = 0.096 + random() * 0.173,
      w = len * (0.18 + 0.117 * random())
    const ca = Math.cos(b),
      sa = Math.sin(b)
    const curl = 0.103 * random() - 0.043,
      twist = (random() - 0.5) * 0.613
    const shine = 0.422 + 0.729 * random()
    tint.setHex(tints[j % tints.length])
    const offset = vertices.length / 3
    for (let i = 0; i < 7; i++) {
      const v = i / 6,
        f = (v - 0.5) * len
      const lobe = i % 2 === 0 ? 0.722 : 1.071
      for (let d = -1; d <= 1; d++) {
        const dx = d * w * (0.028 + Math.sin(v * pi) ** 0.732) * lobe * (0.834 + random() * 0.238)
        vertices.push(
          x + f * ca - dx * sa,
          y + f * twist + v * v * curl + Math.abs(dx) * 0.416,
          z + f * sa + dx * ca,
        )
        const l = shine * (0.521 + 0.651 * v) * (d === 0 ? 1.186 : 1)
        colors.push(tint.r * l, tint.g * l, tint.b * l)
        if (i && d > -1) {
          const n = offset + i * 3 + d + 1
          indices.push(n - 4, n - 3, n, n - 4, n, n - 1)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.713 })
  mesh(p, g, m, 0, 0, 0, 1, 1, 1).castShadow = heap
  if (heap) mesh(p, k.orb, mat(0x8c5328, 'forest_leaves_02'), 0, -0.029, 0, 2.916, 0.638, 2.415)
}

export function shaftRoom(k: Kit, s: State) {
  const { scene, group, mat, random, box, mesh, orb, block, place } = k
  const open = s.visible.some((o) => o.id === 29 && o.open)
  const root = group(scene, 0, 0, -0.51)
  const walls = tiling(mat(0xcdbb93, 'brick_moss_001'), 3.177, 3.208, 'erosion')
  const jamb = tiling(mat(0xbbaa88, 'castle_brick_07'), 2.47, 2.57)
  const stone = tiling(mat(0xbdbe9c, 'wet_mossy_concrete_wall'), 2.357, 2.472, 'erosion')
  const bark = mat(0x917452, 'jolcham_oak_bark_01')
  const roof = group(root, 0, 4.091, 0)
  for (let i = 0; i < 4; i++) {
    const side = group(roof)
    side.rotation.y = i * pi * 0.5
    box(side, walls, 0, 0.616, -2.413, 5.423, 1.421, 3.118)
    box(side, walls, 0, -0.119, -1.853, 3.841, 0.329, 2.042)
    for (let j = 0; j < 7; j++) {
      box(side, stone, (j - 3) * 0.399, -0.298, -1.118, 0.393, 0.218, 0.596)
    }
    for (let j = 0; j < 8; j++) {
      const b = box(side, j % 2 ? jamb : stone, (j - 3.5) * 0.803, -0.287, -2.772, 0.798, 0.436, 1.714)
      b.rotation.x = -0.182
    }
    const arch = group(side, 0, -0.531, -2.094)
    box(arch, stone, 0, 0, 0, 4.671, 0.246, 0.254)
    for (const d of [-1, 1]) {
      box(arch, jamb, 1.999 * d, -1.819, 0, 0.414, 3.521, 0.486)
      for (const y of [-0.205, -0.481, -3.329]) box(arch, stone, 1.997 * d, y, 0, 0.585, 0.166, 0.583)
      box(arch, stone, 1.737 * d, -0.514, 0, 0.291, 1.156, 0.383).rotation.z = d * 0.752
      block(
        1.999 * d * Math.cos(i * pi * 0.5) - 2.094 * Math.sin(i * pi * 0.5),
        -2.094 * Math.cos(i * pi * 0.5) - 1.999 * d * Math.sin(i * pi * 0.5) - 0.51,
        0.542,
        0.54,
      )
    }
  }
  // The sky disc, branches and leaves sit above the actual opening. Only
  // direct light and shadow travel through the gaps between the iron bars.
  const sky = mesh(root, orb, ember(0xfff5dc, open ? 6.547 : 1.31), 0, 6.729, 0, 15, 0.062, 15)
  sky.castShadow = false
  sky.userData.noBake = true
  const shoots = canopy(k, root)
  shoots.crown(-1.621, 5.062, -0.877, 1.912, 1.34, 77, 2.09)
  shoots.crown(1.686, 5.131, 1.419, 1.942, 1.013, 79, 1.846)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    const x = Math.sin(a),
      z = Math.cos(a)
    const h = random() ** 2 * 1.494 + 0.241
    const r = 1.389 + random() * 1.584
    const l = [
      [x * r, 3.95, z * r],
      [x * r - 0.071, 3.54, z * r + 0.127],
      [x * r - 0.189, 3.61 - h * 0.63, z * r - 0.091],
      [x * r + 0.084, 3.63 - h, z * r + 0.016],
    ]
    bend(root, bark, l, 0.011 + random() * 0.016, 9, 5)
    for (let j = 0; j < 5; j++) {
      const v = l[(j % 3) + 1]
      shoots.spray(
        v,
        [v[0] + random() * 0.43 - 0.227, v[1] - 0.213 - random() * 0.179, v[2] + random() * 0.382 - 0.219],
        0.235,
        j,
        1.34,
      )
    }
  }
  shoots.finish()
  ladder(k, root)
  block(0, -1.85, 1.038, 1.117)
  leaves(k, root, false)
  for (let i = 0; i < 14; i++) {
    const a = tau * random()
    const r = 1.466 + random() * 1.316
    place(root, 'fern_02', r * Math.sin(a), -0.069, r * Math.cos(a), 0.31 + random() * 0.41, a, 'y', i)
  }
  localLight(root, 0.156, 2.871, 0.509, 0xffd49e, open ? 9.482 : 3.447, 5.436)
  localLight(root, -2.745, 1.665, -2.934, 0x79aff3, 8.243, 6.872)
  scene.fog = new T.FogExp2(0x46484d, 0.067)
}
