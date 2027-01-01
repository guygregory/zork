import * as T from 'three'
import { type Kit, bend, ember, localLight, tiling } from './craft'
import { sculpt } from './library'
import { metals, pendant } from './foundry'
import { surfaceFinish } from './lighting'

const pi = Math.PI

// Each membrane stretches from one finger to the next, with a shallow bow
// running lengthwise and a scalloped free edge. The wing folds toward the feet.
function web(k: Kit, p: T.Group, ribs: number[][][]) {
  const { mat, mesh } = k
  const fingers = ribs.map((r) => new T.CatmullRomCurve3(r.map((pt) => new T.Vector3(...pt))))
  const skin = surfaceFinish(mat(0x6e342d, 'leather_white', 0.754), 'wear')
  skin.vertexColors = true
  skin.side = T.DoubleSide
  skin.roughness = 0.484
  const vein = mat(0x502b1f, 'leather_white')
  const pos = [],
    uv = [],
    idx = [],
    colors = []
  const N = 18,
    M = 12
  for (let i = 0; i < fingers.length; i++) {
    bend(p, vein, ribs[i], i < 2 ? 0.024 : 0.015, 23)
    if (!i) continue
    for (let v = 0; v <= N; v++) {
      const t = v / N
      const a = fingers[i - 1].getPoint(t),
        b = fingers[i].getPoint(t)
      for (let u = 0; u <= M; u++) {
        const w = u / M
        const c = a.clone().lerp(b, w)
        const amp = Math.sin(w * pi)
        const spread = amp * a.distanceTo(b)
        c.y += spread * 0.366 * t ** 4
        c.z -= spread * (0.211 + 0.033 * Math.sin(13 * w + 0.842 * t) + 0.015 * Math.sin(26 * w + 5.31 * t))
        c.z += 0.007 * Math.cos(4.72 * t + 12.961 * w) * amp
        const th = pos.length / 3
        pos.push(...c.toArray())
        const shade = 0.44 + 0.56 * amp ** 0.657
        colors.push(shade, shade * 0.842, shade * 0.875)
        uv.push((i - 1 + w) * 0.25, t)
        if (!v || !u) continue
        idx.push(th - M - 2, th - 1, th, th, th - M - 1, th - M - 2)
      }
    }
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  sheet.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  sheet.setIndex(idx)
  sheet.computeVertexNormals()
  mesh(p, sheet, skin, 0, 0, 0, 1, 1, 1)
}

// Tufts grow along the body, part at the keel, and turn back at the neck.
function fur(k: Kit, p: T.Group) {
  const { mesh, mat, random } = k
  const leather = mat(0x473025, 'leather_white')
  const fleece = mat(0xab7961).clone()
  fleece.side = T.DoubleSide
  fleece.vertexColors = true
  fleece.roughness = 0.903
  mesh(p, new T.SphereGeometry(0.5, 34, 26), leather, 0, 0.712, -0.011, 0.443, 0.789, 0.387)
  const pos = [],
    col = []
  for (let i = 0; i < 3544; i++) {
    const a = random() * 2 * pi
    const b = Math.acos(2 * random() - 1),
      s = Math.sin(b),
      c = Math.cos(b)
    const x = 0.222 * Math.cos(a) * s,
      y = 0.712 + 0.394 * c,
      z = 0.194 * s * Math.sin(a) - 0.011
    const l = random() ** 2 * 0.086 + 0.022
    const w = 0.004 + random() * 0.017
    const h = 2.13 * c - 0.207
    const end = [x + x * l * 1.7, y + h * l - l * 0.441, z + z * l * 1.816]
    const dx = Math.cos(a + 0.5 * pi) * w,
      dz = Math.sin(a + 0.5 * pi) * w
    pos.push(x - dx, y - 0.001, z - dz, ...end, x + dx, y - 0.001, z + dz)
    const tint = (0.351 + 0.461 * random()) * (0.592 + 0.441 * s)
    col.push(
      tint * 0.4,
      tint * 0.35,
      tint * 0.341,
      tint * 1.543,
      tint * 1.317,
      tint,
      tint * 0.387,
      tint * 0.349,
      tint * 0.314,
    )
  }
  const tuft = new T.BufferGeometry()
  tuft.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  tuft.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  tuft.computeVertexNormals()
  mesh(p, tuft, fleece, 0, 0, 0, 1, 1, 1)
}

export function vampire(k: Kit, g: T.Group) {
  const { mat, mesh, group, orb } = k
  const coat = surfaceFinish(mat(0x986450), 'wear')
  coat.vertexColors = true
  const horn = mat(0xe8d5af, 'leather_white')
  const leather = mat(0x8d5940, 'leather_white')
  const ebony = mat(0x1f130e)
  ebony.roughness = 0.131
  const body = group(g)
  body.rotation.z = pi
  fur(k, body)
  const head = group(body, 0, 1.176, 0.084)
  head.rotation.set(-0.126, 0.054, -0.124)
  sculpt(head, 'bat', coat)
  mesh(head, orb, mat(0x341410), 0, -0.116, 0.177, 0.149, 0.071, 0.053)
  for (const d of [-1, 1]) {
    mesh(head, orb, ebony, d * 0.086, 0.037, 0.149, 0.094, 0.079, 0.091)
    mesh(head, orb, ember(0xa3380f, 1.579), d * 0.083, 0.034, 0.191, 0.048, 0.041, 0.028)
    mesh(head, orb, ebony, d * 0.081, 0.034, 0.203, 0.029, 0.035, 0.022)
    mesh(head, orb, ember(0xfdebc8, 2.61), d * 0.082 - 0.008, 0.042, 0.214, 0.009, 0.01, 0.005)
    const fang = mesh(head, new T.ConeGeometry(0.012, 0.071, 12), horn, d * 0.053, -0.129, 0.227, 1, 1, 1)
    fang.rotation.z = pi - d * 0.141
    mesh(head, orb, ebony, d * 0.035, -0.011, 0.269, 0.021, 0.026, 0.023)
    // Hocks, curling digits and small hooks grasping the beam.
    bend(
      body,
      leather,
      [
        [d * 0.096, 0.546, 0],
        [d * 0.216, 0.274, -0.009],
        [d * 0.158, 0.099, 0.078],
      ],
      0.037,
    )
    for (let j = -1; j <= 1; j++) {
      const x = d * 0.158 + j * 0.029
      bend(
        body,
        leather,
        [
          [d * 0.158, 0.116, 0.078],
          [x, 0.082, 0.096],
          [x, 0.016, 0.108],
          [x, -0.084, 0.083],
        ],
        0.013,
      )
      bend(
        body,
        horn,
        [
          [x, -0.074, 0.095],
          [x, -0.1, 0.081],
          [x, -0.124, 0.053],
        ],
        0.008,
        8,
      )
    }
  }
  bend(
    body,
    leather,
    [
      [0.124, 0.934, 0.02],
      [0.369, 0.694, -0.06],
      [0.612, 0.804, 0.022],
      [0.816, 1.086, 0.053],
    ],
    0.041,
  )
  web(k, body, [
    [
      [0.158, 0.997, 0.036],
      [0.153, 0.823, 0.002],
      [0.165, 0.621, -0.005],
      [0.175, 0.314, 0.014],
    ],
    [
      [0.289, 0.758, 0.007],
      [0.357, 0.53, 0.035],
      [0.361, 0.289, 0.005],
      [0.271, 0.161, 0.042],
    ],
    [
      [0.817, 1.09, 0.057],
      [0.541, 0.802, 0.071],
      [0.439, 0.502, 0.068],
      [0.488, 0.164, 0.09],
    ],
    [
      [0.817, 1.09, 0.057],
      [0.675, 0.76, 0.117],
      [0.632, 0.429, 0.092],
      [0.796, 0.137, 0.056],
    ],
    [
      [0.817, 1.09, 0.057],
      [0.819, 0.737, 0.066],
      [0.991, 0.456, 0.066],
      [1.114, 0.263, -0.054],
    ],
    [
      [0.817, 1.09, 0.057],
      [1.134, 0.876, 0.126],
      [1.273, 0.682, 0.011],
      [1.39, 0.531, -0.136],
    ],
  ])
  bend(
    body,
    horn,
    [
      [0.806, 1.032, 0.05],
      [0.819, 1.148, 0.059],
      [0.786, 1.215, 0.107],
    ],
    0.011,
  )
  // Garlic in the room makes the bat hold its nose with its free thumb.
  bend(
    body,
    leather,
    [
      [-0.166, 0.934, 0.061],
      [-0.418, 0.732, 0.081],
      [-0.336, 0.841, 0.216],
      [-0.144, 1.097, 0.369],
    ],
    0.039,
  )
  web(k, body, [
    [
      [-0.141, 0.982, 0],
      [-0.14, 0.741, 0.016],
      [-0.194, 0.499, 0.021],
      [-0.187, 0.201, 0.042],
    ],
    [
      [-0.131, 1.086, 0.366],
      [-0.228, 0.767, 0.279],
      [-0.249, 0.459, 0.177],
      [-0.298, 0.142, 0.136],
    ],
    [
      [-0.131, 1.086, 0.366],
      [-0.324, 0.791, 0.221],
      [-0.379, 0.481, 0.128],
      [-0.494, 0.163, 0.054],
    ],
    [
      [-0.131, 1.086, 0.366],
      [-0.486, 0.804, 0.157],
      [-0.593, 0.505, 0.081],
      [-0.739, 0.281, -0.031],
    ],
    [
      [-0.131, 1.086, 0.366],
      [-0.527, 0.872, 0.101],
      [-0.741, 0.611, 0.076],
      [-0.767, 0.403, -0.04],
    ],
  ])
  bend(
    body,
    leather,
    [
      [-0.152, 1.091, 0.356],
      [-0.089, 1.127, 0.367],
      [-0.058, 1.172, 0.376],
      [-0.017, 1.184, 0.373],
      [0.051, 1.166, 0.351],
    ],
    0.017,
  )
  bend(
    body,
    horn,
    [
      [0.039, 1.174, 0.359],
      [0.067, 1.164, 0.347],
      [0.071, 1.144, 0.327],
    ],
    0.009,
  )
  bend(
    body,
    leather,
    [
      [-0.143, 1.077, 0.364],
      [-0.092, 1.09, 0.365],
      [-0.046, 1.126, 0.36],
    ],
    0.014,
  )
  g.rotation.y = 0.656
  g.userData.restYaw = 0.656
  k.orbiting.push(g)
}

export function roost(k: Kit) {
  const { scene, group, box, mat, place, block, random } = k
  const beam = tiling(mat(0xa77b53, 'medieval_wood'), 2.163)
  const { rust } = metals(k)
  const g = group(scene, -1.872, 3.549, -2.222)
  g.rotation.y = 0.656
  box(g, beam, 0, 0.051, 0, 7.226, 0.139, 0.159)
  for (const x of [-1.649, 1.618]) {
    box(g, beam, x, -1.718, 0, 0.175, 3.729, 0.196).rotation.z = x * 0.045
    box(g, beam, x * 0.884, -0.431, 0, 0.141, 1.331, 0.142).rotation.z = -x * 0.344
    box(g, rust, x, 0, 0, 0.279, 0.187, 0.193)
    block(-1.872 + x * 0.792, -2.222 - x * 0.611, 0.367, 0.437)
  }
  for (let i = 0; i < 7; i++) {
    place(
      scene,
      'dry_branches_medium_01',
      -1.873 + random() * 0.912,
      0.002,
      -1.874 + random() - 1,
      1.56,
      random() * pi,
      'max',
    )
  }
  place(scene, 'wooden_crate_02', -1.467, 0, -1.604, 0.815, 0.7)
  block(-1.467, -1.604, 0.947, 0.953)
  pendant(k, g, 2.013, 0.094, 0, 1.352, true)
  localLight(g, -0.466, -1.646, 0.948, 0xffc185, 4.241, 4.781)
  localLight(g, 0.22, -0.66, -0.611, 0x8aaaff, 5.411, 4.184)
}
