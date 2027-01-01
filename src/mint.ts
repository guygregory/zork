import * as T from 'three'
import { type Kit, bend, eased, hoop, turn } from './craft'
import { lettering } from './inscription'
import { tailor } from './wardrobe'
import { surfaceFinish } from './lighting'
import type { Item } from './world'

const pi = Math.PI,
  tau = pi * 2

function mint(k: Kit, p: T.Group, amount: number, r: number, y: number) {
  const { group, mat, cyl, mesh, box, orb, random } = k
  const gold = mat(0xbf8739)
  const bright = mat(0xf3cb6b)
  bright.metalness = 0.65
  bright.roughness = 0.263
  const border = new T.TorusGeometry(0.036, 0.0019, 5, 19)
  border.userData.noBake = true
  for (let i = 0; i < amount; i++) {
    const a = i * 2.39996
    const width = r * Math.sqrt(1 - i / amount)
    const h = y + 0.049 * (1 - width / r) + 0.023 * Math.cos(a * 13.593)
    const coin = group(p, Math.sin(a) * width, h, Math.cos(a) * width)
    coin.rotation.set(random() * 0.628 - 0.217, random() * tau, random() * 0.741 - 0.381, 'XYZ')
    const alloy = i % 4 ? gold : bright
    mesh(coin, cyl, alloy, 0, 0, 0, 0.082, 0.011, 0.082)
    mesh(coin, border, alloy, 0, 0.005, 0, 1, 1, 1).rotation.x = pi * 0.5
    if (i % 3 === 2) continue
    // Raised Z and a knurled rim. Most coins are instanced across the heap.
    for (const d of [-1, 1]) box(coin, bright, 0, 0.0065, 0.022 * d, 0.032, 0.0026, 0.0047)
    box(coin, bright, 0, 0.0065, 0, 0.0043, 0.0026, 0.051).rotation.y = -0.581
    if (i % 5 === 0)
      for (let j = 0; j < 17; j++) {
        const t = (tau * j) / 17
        mesh(coin, orb, alloy, 0.031 * Math.sin(t), 0.005, 0.031 * Math.cos(t), 0.0037, 0.004, 0.0037)
      }
  }
}

function bag(k: Kit, p: T.Group) {
  const { mat, mesh, orb, cyl } = k
  const hide = mat(0x905e47, 'brown_leather', 0.687)
  const cord = mat(0xd59864, 'hessian_380')
  const brass = mat(0xbf8739)
  const inside = mat(0x2f1407)
  tailor(
    p,
    hide,
    [
      [0.002, 0.039, 0.064],
      [0.009, 0.152, 0.149],
      [0.061, 0.196, 0.173],
      [0.133, 0.201, 0.184],
      [0.214, 0.189, 0.164],
      [0.271, 0.145, 0.128],
      [0.291, 0.107, 0.112],
      [0.324, 0.121, 0.119],
      [0.364, 0.163, 0.148],
      [0.379, 0.14, 0.126],
      [0.313, 0.094, 0.086],
    ],
    0.013,
    63,
    0.014,
  )
  hide.side = T.DoubleSide
  for (let i = 0; i < 4; i++)
    hoop(p, cord, 0, 0.281 + i * 0.012, 0, 0.117 + 0.006 * Math.cos(i * 1.337), 0.007, 39).rotation.x =
      pi * 0.5 + 0.013 * i
  for (const d of [-1, 1]) {
    const pts = [
      [0, 0.305, 0.12],
      [0.076 * d, 0.33, 0.151],
      [0.091 * d, 0.291, 0.162],
      [0.068 * d, 0.264, 0.149],
      [0, 0.295, 0.124],
      [0.04 * d, 0.234, 0.158],
      [0.051 * d, 0.176, 0.191],
      [0.039 * d, 0.091, 0.176],
    ]
    bend(p, cord, pts, 0.006, 35)
    mesh(p, cyl, brass, 0.039 * d, 0.103, 0.174, 0.017, 0.032, 0.017)
    for (let i = 0; i < 9; i++) {
      const a = d * (0.163 * i + 0.17)
      mesh(p, orb, brass, 0.136 * Math.sin(a), 0.33, 0.123 * Math.cos(a), 0.012, 0.011, 0.013)
    }
  }
  mesh(p, cyl, inside, 0, 0.332, 0, 0.263, 0.027, 0.233)
  mint(k, p, 29, 0.109, 0.371)
}

function pot(k: Kit, p: T.Group) {
  const { mesh, orb, mat, cyl } = k
  const iron = surfaceFinish(mat(0x55453b, 'metal_plate_02'), 'wear')
  iron.metalness = 0.633
  iron.roughness = 0.316
  const rim = mat(0x917253, 'rust_coarse_01')
  const brass = mat(0xbf8739)
  turn(
    p,
    iron,
    0,
    0,
    0,
    [
      [0, 0.036],
      [0.124, 0.039],
      [0.208, 0.102],
      [0.266, 0.162],
      [0.292, 0.234],
      [0.285, 0.291],
      [0.239, 0.365],
      [0.233, 0.397],
      [0.251, 0.414],
      [0.218, 0.416],
      [0.211, 0.355],
      [0, 0.32],
    ],
    49,
  )
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3
    mesh(p, orb, iron, 0.137 * Math.sin(a), 0.043, 0.137 * Math.cos(a), 0.084, 0.104, 0.067)
  }
  for (const [r, y] of [
    [0.283, 0.215],
    [0.282, 0.29],
    [0.249, 0.404],
    [0.251, 0.422],
  ])
    hoop(p, rim, 0, y, 0, r, 0.013, 42).rotation.x = pi * 0.5
  for (const d of [-1, 1]) {
    mesh(p, cyl, iron, 0.264 * d, 0.32, 0, 0.067, 0.082, 0.064).rotation.z = pi * 0.5
    mesh(p, orb, brass, 0.304 * d, 0.32, 0, 0.042, 0.041, 0.044)
  }
  for (let j = 0; j < 25; j++) {
    const a = (tau * j) / 25
    mesh(p, orb, brass, 0.292 * Math.sin(a), 0.25, 0.292 * Math.cos(a), 0.021, 0.023, 0.019)
  }
  bend(
    p,
    iron,
    [
      [-0.297, 0.32, 0.011],
      [-0.274, 0.157, 0.183],
      [-0.162, 0.105, 0.294],
      [0, 0.087, 0.314],
      [0.17, 0.117, 0.298],
      [0.267, 0.167, 0.194],
      [0.301, 0.319, 0.014],
    ],
    0.014,
    39,
  )
  mesh(p, cyl, brass, 0, 0.388, 0, 0.434, 0.046, 0.421)
  mint(k, p, 113, 0.209, 0.434)
}

function bar(k: Kit, p: T.Group) {
  const { mat, group, box } = k
  const metal = surfaceFinish(mat(0xdce0e6), 'wear')
  metal.normalMap = mat(0xd2d3ce, 'metal_plate_02').normalMap
  metal.normalScale.setScalar(0.096)
  metal.roughness = 0.264
  metal.metalness = 0.697
  const bar = eased(p, metal, 0, 0.086, 0, 0.574, 0.169, 0.26, 0.021)
  const geo = bar.geometry,
    a = geo.attributes.position
  for (let i = 0; i < a.count; i++) {
    const y = a.getY(i)
    const x = a.getX(i) * (1 - 0.364 * y),
      z = a.getZ(i) * (1 - 0.962 * y)
    a.setXYZ(i, x, y + 0.00057 * Math.sin(117 * x - 239 * z), z)
  }
  geo.computeVertexNormals()
  const face = group(p, 0, 0.174, 0)
  face.rotation.x = -pi * 0.5
  lettering(k, face, 'G.U.E.', 0, 0.058, 0.001, 0.197, 0.047, 'cut')
  lettering(k, face, 'PLATINUM', 0, 0, 0, 0.341, 0.061, 'cut')
  lettering(k, face, '999.5', 0, -0.067, 0, 0.136, 0.044, 'cut')
  for (const d of [-1, 1]) {
    box(face, metal, d * 0.226, 0, 0.002, 0.005, 0.132, 0.002)
    box(face, metal, 0, d * 0.092, 0.002, 0.451, 0.005, 0.002)
  }
}

export function trunk(k: Kit, p: T.Group) {
  const { mesh, mat, box, orb, group, cyl, random } = k
  const gold = mat(0xbf8739)
  const oak = mat(0x9c6f46, 'dark_wood')
  const verdigris = mat(0x91ac99, 'green_metal_rust')
  const silk = mat(0x7f171d, 'velour_velvet')
  const lining = mat(0x4e3727, 'brown_leather')
  const iron = mat(0x574b38, 'rust_coarse_01')
  const clasp = mat(0xf7d192, 'metal_plate_02').clone()
  clasp.roughness = 0.303
  clasp.metalness = 0.659
  const w = 0.923,
    l = 0.512
  eased(p, oak, 0, 0.039, 0, w, 0.077, l, 0.017)
  for (const d of [-1, 1]) {
    box(p, lining, 0, 0.184, d * 0.229, 0.891, 0.279, 0.046)
    box(p, lining, d * 0.439, 0.181, 0, 0.034, 0.284, 0.481)
    box(p, iron, 0, 0.319, d * 0.228, 0.922, 0.046, 0.063)
    for (const q of [-1, 1]) {
      for (const [y, r] of [
        [0.024, 0.091],
        [0.309, 0.057],
      ]) {
        box(p, verdigris, d * 0.416, y, 0.237 * q, 0.11, r, 0.048)
        box(p, verdigris, d * 0.451, y, 0.196 * q, 0.041, r, 0.113)
      }
    }
    for (const z of [-0.181, 0, 0.181]) {
      box(p, oak, d * 0.458, 0.175, z, 0.023, 0.258, 0.155)
    }
    const handle = group(p, d * 0.464, 0.186, 0)
    handle.rotation.y = d * pi * 0.5
    for (const q of [-1, 1])
      mesh(handle, cyl, gold, q * 0.073, 0, 0.01, 0.049, 0.036, 0.049).rotation.x = pi * 0.5
    bend(
      handle,
      iron,
      [
        [-0.078, 0, 0.016],
        [-0.072, -0.062, 0.055],
        [0, -0.087, 0.074],
        [0.069, -0.064, 0.055],
        [0.077, 0, 0.016],
      ],
      0.011,
    )
    for (const x of [-0.34, 0.34]) {
      box(p, verdigris, x, 0.171, d * 0.255, 0.059, 0.321, 0.018)
      for (let i = 0; i < 5; i++) mesh(p, orb, clasp, x, 0.048 + 0.057 * i, d * 0.266, 0.019, 0.02, 0.012)
    }
  }
  box(p, silk, 0, 0.285, 0, 0.84, 0.073, 0.391)
  const lid = group(p, 0, 0.327, -0.237)
  lid.rotation.x = -0.652
  box(lid, silk, 0, 0.036, 0.233, 0.846, 0.045, 0.412)
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * 0.132
    const plank = box(
      lid,
      oak,
      0,
      0.121 + 0.383 * (Math.cos(a) - 1),
      0.236 + 0.362 * Math.sin(a),
      0.921,
      0.056,
      0.051,
    )
    plank.rotation.x = a
    for (const x of [-0.348, 0.346]) {
      const side = group(lid, x, 0, 0)
      box(
        side,
        verdigris,
        0,
        0.128 + 0.409 * (Math.cos(a) - 1) + 0.027,
        0.237 + 0.392 * Math.sin(a),
        0.072,
        0.018,
        0.057,
      ).rotation.x = a
      mesh(
        side,
        orb,
        gold,
        0,
        0.17 + 0.424 * (Math.cos(a) - 1),
        0.239 + 0.39 * Math.sin(a),
        0.017,
        0.016,
        0.019,
      )
    }
  }
  for (const d of [-1, 1]) box(lid, oak, 0.439 * d, 0.061, 0.236, 0.042, 0.101, 0.465)
  box(p, clasp, 0, 0.276, 0.262, 0.121, 0.146, 0.017)
  mesh(p, orb, iron, 0, 0.298, 0.268, 0.037, 0.039, 0.011)
  box(p, iron, 0, 0.268, 0.271, 0.014, 0.034, 0.012)
  box(lid, gold, 0, 0.017, 0.487, 0.094, 0.096, 0.017)
  const gems = [0xbe1827, 0x157554, 0xe2dfcd, 0x12487a, 0x6d2a79, 0x32a5bd].map((c) => {
    const m = mat(c).clone()
    m.metalness = 0.47
    m.roughness = 0.109
    m.flatShading = true
    return m
  })
  const geo = new T.IcosahedronGeometry(0.5, 0)
  for (let i = 0; i < 132; i++) {
    const x = random() * 0.793 - 0.395,
      z = 0.38 * random() - 0.18
    const y = 0.333 + 0.094 * (1 - z * z * 21 - x * x * 3.14) + 0.036 * random()
    const size = 0.039 + 0.062 * random()
    mesh(p, geo, gems[i % 6], x, y, z, size, size * 0.811, size * 0.817).rotation.set(
      i * 2.31,
      i * 1.63,
      i * 0.538,
    )
  }
  for (let j = 0; j < 21; j++) {
    const x = -0.24 + j * 0.019
    mesh(
      p,
      orb,
      gems[2],
      x,
      0.393 - 0.196 * Math.sin((j * pi) / 22),
      0.135 + 0.16 * Math.sin((j * pi) / 22),
      0.024,
      0.025,
      0.024,
    )
  }
  mint(k, group(p, 0.23, 0, 0.173), 17, 0.081, 0.351)
  hoop(p, gold, -0.207, 0.385, 0.136, 0.096, 0.012).rotation.x = 1.267
}

export function wealth(k: Kit, p: T.Group, o: Item) {
  switch (o.id) {
    case 97:
      bag(k, p)
      break
    case 154:
      pot(k, p)
      break
    case 201:
      bar(k, p)
      break
    case 229:
      trunk(k, p)
      break
    default:
      return false
  }
  return true
}
