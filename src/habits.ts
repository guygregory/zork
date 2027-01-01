import * as T from 'three'
import { type Kit, bend, eased, hoop, shaft, turn } from './craft'
import { tailor } from './wardrobe'

const { sin, cos, PI } = Math
const tau = PI * 2
type Panel = (u: number, v: number) => number[]

// A continuous patch with its own grain direction. Each side of a fold is
// lit separately. Keep the hems on the same parametric surface as the fabric.
export function cut(
  p: T.Object3D,
  cloth: T.Material,
  shape: Panel,
  cols: number,
  rows: number,
  s = 1,
  t = 1,
) {
  const geo = new T.BufferGeometry()
  const positions = [],
    uv = [],
    indices = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows
      positions.push(...shape(u, v))
      uv.push(u * s, v * t)
      if (j && i) {
        const at = j * (cols + 1) + i
        indices.push(at - cols - 2, at - cols - 1, at, at - cols - 2, at, at - 1)
      }
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const clothMesh = new T.Mesh(geo, cloth)
  clothMesh.castShadow = clothMesh.receiveShadow = true
  p.add(clothMesh)
  return clothMesh
}

function seam(p: T.Object3D, m: T.Material, shape: Panel, r: number, v = 0, n = 48) {
  const path = Array.from({ length: n + 1 }, (_, i) => shape(i / n, v))
  return bend(p, m, path, r, n, 5)
}

// The hood is cut from two panels sewn over a curved crown. An inner
// facing and two rows of brass-coloured stitching turn around the opening.
export function cowl(k: Kit, head: T.Group, cloak: T.MeshStandardMaterial) {
  const { mat } = k
  const edge = mat(0xb4884e, 'leather_white')
  const binding = mat(0x704834, 'brown_leather')
  const lining = mat(0x1a1c22, 'rough_linen', 1.4).clone()
  lining.side = T.DoubleSide
  const panel: Panel = (u, v) => {
    const a = (u - 0.5) * 3.966
    const r = cos(Math.max(0, v - 0.46) * 2.82)
    const crease = 0.0053 * sin(13 * a + v * 4) + 0.0024 * sin(25 * a - v * 7) + 0.0051 * cos(6 * a - 2 * v)
    const drop = 0.202 * v ** 3
    const band = 0.01 * Math.sin(v * PI)
    return [
      (0.139 + crease + band + 0.062 * v) * sin(a) * r + 0.012 * v,
      -0.141 + (0.211 + crease + band + 0.247 * v) * cos(a) - drop + 0.011 * sin(a) * v + 0.024 * sin(v * PI),
      0.114 -
        v * 0.349 +
        (0.079 - 0.041 * v) * cos(a) -
        0.069 * Math.abs(sin(a)) +
        0.012 * sin(7 * a + v * 4) +
        0.028 * (1 - v) ** 4,
    ]
  }
  cut(head, cloak, panel, 61, 28, 1.8, 1.24)
  cut(
    head,
    lining,
    (u, v) => {
      const [x, y, z] = panel(u, 0.92 * v)
      return [x * 0.91, y - 0.012, z - 0.006]
    },
    61,
    20,
  )
  for (let i = 0; i < 2; i++) {
    seam(head, i ? edge : binding, panel, i ? 0.0019 : 0.009, i ? 0.043 : 0, 73)
    const side: Panel = (u, v) => panel(i, u)
    seam(head, binding, side, 0.004, 0)
  }
  for (let i = 0; i < 73; i++) {
    const a = panel(i / 73, 0),
      b = panel((i + 0.5) / 73, 0)
    a[2] += 0.0087
    b[2] += 0.009
    shaft(k, head, edge, a, b, 0.0014)
  }
  // Bias folds across the mouth. Wrap a long, tapered strip of linen down
  // to the collar and let the free edge fall lower on the left.
  const scarf = mat(0x6d4a36, 'rough_linen', 1.76).clone()
  scarf.side = T.DoubleSide
  const wrap: Panel = (u, v) => {
    const a = (u - 0.5) * tau
    const wave = 0.011 * Math.sin(a * 4 + v * 27) + 0.006 * cos(a * 7 - v * 23) + 0.002 * sin(a * 9 + v * 72)
    const r = 0.11 + 0.089 * v * v + wave
    return [
      r * sin(a),
      -0.024 + 0.015 * sin(a + 0.352) - v * 0.17 - 0.018 * v * cos(2 * a),
      (0.116 + wave + 0.026 * v) * cos(a) + 0.019 - 0.036 * v,
    ]
  }
  cut(head, scarf, wrap, 60, 38, 1.52, 1)
  seam(head, binding, wrap, 0.0034)
  seam(head, scarf, wrap, 0.007, 1)
}

export function mantle(k: Kit, body: T.Group, cloak: T.MeshStandardMaterial) {
  const { mesh, orb, mat, group } = k
  const lining = mat(0x6d6360, 'poly_wool_herringbone', 1.4)
  const leather = mat(0xcf9158, 'brown_leather', 1.8)
  const edge = mat(0x9d8565, 'leather_white', 1.56)
  const brass = mat(0xbf8739)
  const plate = mat(0xd0b295, 'metal_plate_02')
  tailor(
    body,
    lining,
    [
      [0.74, 0.269, 0.217],
      [0.827, 0.249, 0.208],
      [0.946, 0.201, 0.166],
      [0.973, 0.207, 0.18],
      [1.076, 0.232, 0.179],
      [1.11, 0.226, 0.195],
      [1.143, 0.217, 0.191],
      [1.222, 0.241, 0.187],
      [1.33, 0.271, 0.196],
      [1.392, 0.274, 0.167],
      [1.489, 0.234, 0.141],
      [1.574, 0.097, 0.085],
    ],
    0.008,
    48,
  )
  const cape: Panel = (u, v) => {
    const a = (u - 0.5) * tau
    const fold =
      (0.019 + 0.021 * v) * sin(7 * a + v) +
      0.026 * v * cos(13 * a - v * 3) +
      0.013 * v * sin(16 * a + 6 * v) +
      0.006 * sin(7 * a - v * 22) +
      0.005 * sin(34 * a + v * 5)
    const front = (1 + cos(a)) * 0.5
    const span = 1 - (1 - v) ** 3
    const dx = 0.128 + 0.295 * span
    const dz = 0.107 + 0.123 * span + 0.093 * v
    return [
      (dx + fold) * sin(a),
      1.581 -
        0.138 * v -
        0.222 * v ** 1.6 -
        0.661 * (1 - front) ** 4 * v ** 2 +
        0.024 * sin(a + 1.2) +
        0.06 * v * sin(3 * a + 0.9) +
        0.011 * v * sin(11 * a - 2 * v),
      (dz + fold) * cos(a) - 0.087 * v ** 2 + 0.062 * front,
    ]
  }
  cut(body, cloak, cape, 84, 29, 2.01, 1.6)
  seam(body, leather, cape, 0.008, 1, 92)
  seam(body, edge, cape, 0.002, 0.97, 92)
  for (let i = 0; i < 31; i++) {
    const a = 0.345 + i * 0.01
    shaft(k, body, edge, cape(a, 0.968), cape(a + 0.007, 0.941), 0.0024)
  }
  // Buckled shoulder belt and its visible stitches.
  const path: Panel = (u, v) => {
    const d = v - 0.5
    return [
      0.245 - u * 0.526 + 0.044 * d,
      1.581 - 0.681 * u - 0.052 * d,
      0.158 +
        0.144 * sin(PI * u) -
        0.182 * u ** 8 -
        0.198 * (1 - u) ** 16 +
        0.012 * sin(u * 11) -
        0.081 * (1 - T.MathUtils.smoothstep(u, 0.327, 0.53)),
    ]
  }
  const belt = leather.clone()
  belt.side = T.DoubleSide
  cut(body, belt, path, 32, 7, 0.91, 0.155)
  for (const v of [0, 1]) {
    seam(body, leather, path, 0.004, v, 32)
    for (let i = 0; i < 30; i++) {
      const inset = 0.087 + 0.826 * v
      shaft(k, body, edge, path(i / 30, inset), path((i + 0.4) / 30, inset), 0.002)
    }
  }
  const brooch = group(body, 0.104, 1.393, 0.363)
  brooch.rotation.y = 0.485
  brooch.rotation.x = -0.133
  mesh(brooch, orb, leather, 0, 0, -0.044, 0.081, 0.084, 0.137)
  mesh(brooch, orb, plate, 0, 0, 0, 0.092, 0.092, 0.019)
  hoop(brooch, brass, 0, 0, 0.008, 0.043, 0.005)
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7
    mesh(brooch, orb, brass, 0.031 * sin(a), 0.031 * cos(a), 0.01, 0.009, 0.009, 0.009)
  }
  const gem = mat(0x096559).clone()
  gem.roughness = 0.117
  mesh(brooch, orb, gem, 0, 0, 0.011, 0.044, 0.044, 0.027)
}

export function sleeve(
  k: Kit,
  arm: T.Group,
  d: number,
  cloak: T.MeshStandardMaterial,
  leather: T.MeshStandardMaterial,
) {
  const { group, mat, mesh, orb } = k
  const brass = mat(0xbf8739)
  const welt = mat(0x886948, 'leather_white')
  const sleeve = group(arm)
  sleeve.rotation.z = d * 0.305
  tailor(
    sleeve,
    cloak,
    [
      [-0.355, 0.081, 0.078, 0.042],
      [-0.298, 0.101, 0.094, 0.025],
      [-0.269, 0.117, 0.1, 0.018],
      [-0.245, 0.102, 0.108, 0.014],
      [-0.215, 0.113, 0.117, 0.021],
      [-0.183, 0.103, 0.099, 0.014],
      [-0.117, 0.111, 0.117],
      [-0.081, 0.108, 0.105],
      [0.019, 0.12, 0.114],
      [0.098, 0.068, 0.083],
      [0.113, 0.012, 0.016],
    ],
    0.007,
  )
  const joint = group(arm, 0.088 * d, -0.293, 0.035)
  joint.rotation.set(-1.012, 0.062 * d, 0.036 * d, 'YXZ')
  mesh(joint, orb, cloak, 0, 0, 0, 0.186, 0.162, 0.179)
  turn(
    joint,
    leather,
    0,
    0,
    0,
    [
      [0.047, -0.354],
      [0.056, -0.353],
      [0.073, -0.314],
      [0.063, -0.298],
      [0.071, -0.213],
      [0.086, -0.123],
      [0.096, -0.081],
      [0.101, -0.034],
      [0.093, -0.025],
      [0.073, -0.058],
    ],
    18,
  )
  for (let i = 0; i < 3; i++) {
    const h = -0.28 + 0.11 * i,
      r = 0.072 + 0.014 * i
    turn(
      joint,
      leather,
      0,
      h,
      0,
      [
        [r - 0.007, -0.023],
        [r + 0.003, -0.02],
        [r + 0.004, 0.021],
        [r - 0.008, 0.024],
      ],
      18,
    )
    for (const dir of [-1, 1])
      hoop(joint, welt, 0, h + 0.017 * dir, 0, r + 0.003, 0.0022, 18).rotation.x = PI / 2
    eased(joint, brass, 0, h, r + 0.004, 0.021, 0.024, 0.012, 0.005)
  }
  const glove = group(joint, 0, -0.369, 0.01)
  glove.rotation.x = 1.012
  return glove
}
