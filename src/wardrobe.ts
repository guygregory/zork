import { footing } from './footing'
import { axeblade } from './axeblade'
import * as T from 'three'
import { type Kit, bend, eased, hoop, turn } from './craft'

const tau = 2 * Math.PI

// Tailor a surface through elliptical cross sections. Carry folds through
// successive rows, with the seam at the back. Per-row drape makes the hem
// fall under its own weight and stretch over a shoulder, elbow or belt.
export function tailor(p: T.Object3D, m: T.Material, rows: number[][], fold = 0.005, n = 36, hem = 0) {
  const geo = new T.BufferGeometry()
  const positions = [],
    uv = [],
    indices = []
  for (let j = 0; j < rows.length; j++) {
    const [y, rx, rz, z = 0, x = 0] = rows[j]
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = tau * (u - 0.5),
        s = Math.sin(a),
        c = Math.cos(a)
      const drape =
        fold * (Math.sin(a * 7 + 2 * y) + 0.57 * Math.cos(a * 11 - 4 * y) + 0.27 * Math.sin(a * 21 + 7 * y))
      const tassel =
        hem *
        (1 - j / (rows.length - 1)) ** 3 *
        (0.6 * Math.sin(a * 6 + 0.3) + 0.32 * Math.sin(a * 11) + 0.13 * Math.sin(a * 22))
      positions.push(x + (rx + drape) * s, y + tassel, z + (rz + drape) * c)
      uv.push(u * 1.92, y * 1.841)
      if (j && i) {
        const at = j * (n + 1) + i
        indices.push(at - n - 2, at - n - 1, at, at - n - 2, at, at - 1)
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, m)
  mesh.castShadow = mesh.receiveShadow = true
  p.add(mesh)
  return mesh
}
export function outfit(k: Kit, p: T.Object3D, thief: boolean, giant: boolean, down = false, stride = false) {
  const { group, mat, mesh, box, orb } = k
  const cloth = mat(
    thief ? 0x494952 : giant ? 0xb58558 : 0x772d27,
    giant ? 'knitted_fleece' : 'poly_wool_herringbone',
    1.64,
  ).clone()
  cloth.side = T.DoubleSide
  const hide = mat(0x9c6643, 'brown_leather', 2)
  const boots = mat(0x81573e, 'brown_leather', 1.84)
  const plate = mat(0xeec796, 'rust_coarse_01')
  const metal = mat(0xbf8739)
  const black = mat(0x19191c, 'leather_white')
  const t = thief ? 0.744 : 1

  for (const d of [-1, 1]) {
    const hip = group(p, d * (thief ? 0.17 : 0.271), 0.842, d * (thief ? 0.119 : 0.167))
    const thigh = group(hip, 0, -0.842, 0)
    hip.userData.hip = d
    let g = thigh,
      foot = thigh
    if (stride) {
      // Each boot rotates about its own ankle and can stay planted while
      // the knee bends. The same tailoring is used in the rest pose.
      hip.userData.movable = true
      const knee = group(hip, 0, -0.357, 0)
      knee.userData.movable = true
      knee.userData.knee = true
      g = group(knee, 0, -0.485, 0)
      const ankle = group(knee, 0, -0.381, 0)
      ankle.userData.movable = true
      ankle.userData.ankle = true
      foot = group(ankle, 0, -0.104, 0)
    }
    if (down) {
      hip.userData.movable = true
      hip.rotation.set(d < 0 ? 0.011 : 0.213, d * 0.413, d < 0 ? -0.193 : 0.283, 'ZXY')
      hip.position.z = d < 0 ? -0.132 : 0.091
    } else hip.rotation.y = d * 0.219
    g.scale.set(t, 1, t)
    if (stride && thief) {
      thigh.scale.set(t, 1, t)
      foot.scale.set(t, 1, t)
    }
    if (!down) footing(foot)
    tailor(
      thigh,
      black,
      [
        [stride ? 0.384 : 0.303, 0.102, 0.121],
        [0.447, 0.113, 0.131, 0.019],
        [0.493, 0.137, 0.159, 0.043],
        [0.531, 0.129, 0.141, 0.021],
        [0.606, 0.156, 0.146, 0.02, -d * 0.018],
        [0.712, 0.146, 0.181, -d * 0.073, -d * 0.039],
        [0.811, 0.179, 0.195, -d * 0.101, -d * 0.067],
        [0.919, 0.143, 0.168, -d * 0.145, -d * 0.124],
      ],
      0.008,
    )
    if (stride)
      tailor(
        foot,
        boots,
        [
          [0.038, 0.122, 0.145, 0.034],
          [0.076, 0.124, 0.137, 0.027],
          [0.163, 0.111, 0.121],
          [0.207, 0.114, 0.135],
        ],
        0.006,
      )
    tailor(
      g,
      boots,
      [
        [stride ? 0.089 : 0.038, 0.122, 0.145, 0.034],
        [stride ? 0.124 : 0.076, 0.124, 0.137, 0.027],
        [0.163, 0.111, 0.121],
        [0.19, 0.114, 0.135],
        [0.221, 0.11, 0.121],
        [0.292, 0.127, 0.145],
        [0.347, 0.131, 0.151],
        [0.404, 0.141, 0.157],
        [0.429, 0.141, 0.148],
        [0.431, 0.113, 0.125],
      ],
      0.006,
    )
    const shoe = mesh(foot, orb, boots, 0, 0.105, 0.12, 0.265, 0.183, 0.479)
    shoe.rotation.x = 0.124
    eased(foot, black, 0, 0.043, 0.087, 0.263, 0.079, 0.511, 0.04)
    for (const h of [0.171, 0.307, 0.398]) {
      const r = h < 0.27 ? 0.12 : 0.147
      tailor(
        g,
        hide,
        [
          [h - 0.021, r, r * 1.102],
          [h + 0.021, r + 0.006, r * 1.13],
        ],
        0.002,
      )
      eased(g, plate, 0.049 * d, h, r * 1.107, 0.067, 0.049, 0.018, 0.005)
      box(g, hide, 0.049 * d, h, r * 1.107 + 0.011, 0.043, 0.027, 0.01)
    }
    if (giant) {
      // Knotted puttees cover the shins, with multiple crossed lashings.
      const coarse = mat(0xb5a989, 'rough_linen', 1.46)
      tailor(
        g,
        coarse,
        [
          [0.15, 0.129, 0.176, 0.031],
          [0.249, 0.16, 0.172],
          [0.419, 0.173, 0.195],
          [0.483, 0.163, 0.213, 0.029],
        ],
        0.008,
        37,
      )
      for (const dir of [-1, 1]) {
        const winding = []
        for (let i = 0; i <= 68; i++) {
          const t = i / 68,
            r = 0.159 + 0.016 * t,
            a = t * tau * 2.68 * dir + 0.067 * dir
          winding.push([r * Math.sin(a), 0.17 + 0.304 * t, (r + 0.031) * Math.cos(a) + 0.019])
        }
        bend(g, hide, winding, 0.011, 78, 6)
      }
    } else if (!thief) {
      mesh(g, orb, plate, 0, 0.499, 0.139, 0.255, 0.249, 0.117).rotation.x = -0.216
      for (let i = -1; i <= 1; i++)
        mesh(g, orb, metal, i * 0.071, 0.521, 0.198 - 0.019 * Math.abs(i), 0.024, 0.024, 0.016)
    }
  }
  const waist = group(p)
  waist.scale.set(thief ? 0.635 : t, 1, thief ? 0.683 : t)
  tailor(
    waist,
    cloth,
    [
      [0.607, 0.493, 0.341],
      [0.618, 0.495, 0.347],
      [0.727, 0.477, 0.338],
      [0.866, 0.408, 0.303],
      [0.971, 0.349, 0.279],
      [1.038, 0.302, 0.261],
    ],
    0.021,
    64,
    0.089,
  )
  if (giant) {
    const cord = mat(0xc39973, 'hessian_380', 1.27)
    const hem = mat(0x785236, 'knitted_fleece', 1.72)
    // Two overlapping lengths with a torn fringe at the knee.
    const hide = tailor(
      waist,
      hem,
      [
        [0.523, 0.502, 0.373],
        [0.579, 0.531, 0.371],
        [0.707, 0.502, 0.362],
        [0.838, 0.454, 0.327],
        [0.947, 0.389, 0.282],
      ],
      0.028,
      84,
      0.104,
    )
    hide.rotation.z = 0.131
    for (let i = 0; i < 4; i++) {
      const loop = []
      for (let j = 0; j <= 80; j++) {
        const a = (j * tau) / 80
        loop.push([
          0.413 * Math.sin(a),
          0.909 + 0.03 * i + 0.018 * Math.cos(a * 2.2 + i * 0.17),
          0.327 * Math.cos(a),
        ])
      }
      bend(waist, cord, loop, 0.023, 86, 6)
    }
    for (let i = -1; i <= 1; i++) {
      const xx = 0.021 * i
      bend(
        waist,
        cord,
        [
          [0.128, 0.979, 0.31],
          [0.132 + xx, 0.937, 0.382],
          [0.089 - xx, 0.847, 0.387],
          [0.146, 0.783, 0.364],
          [0.173 + xx, 0.64, 0.416],
          [0.14 + xx, 0.509 + 0.073 * i, 0.387],
        ],
        0.017,
        24,
      )
      mesh(waist, orb, cord, 0.14 + xx, 0.509 + 0.073 * i, 0.387, 0.063, 0.059, 0.059)
    }
    return
  }
  if (thief) {
    const pouch = group(waist, 0.236, 0.902, 0.267)
    pouch.rotation.z = -0.21
    tailor(
      pouch,
      hide,
      [
        [-0.198, 0.018, 0.028],
        [-0.167, 0.102, 0.057],
        [-0.14, 0.121, 0.074],
        [-0.036, 0.114, 0.065],
        [0.011, 0.081, 0.05],
        [0.032, 0.073, 0.039],
      ],
      0.009,
    )
    for (let i = 0; i < 3; i++)
      hoop(pouch, boots, 0, 0.01 - i * 0.011, 0, 0.093, 0.011, 18).rotation.x = 1.521
    mesh(pouch, orb, metal, 0, -0.071, 0.072, 0.034, 0.038, 0.026)
  }
  const w = thief ? 0.85 : 1
  if (!thief)
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.335
      const piece = group(waist, Math.sin(a) * 0.411, 0.787, 0.328 * Math.cos(a))
      piece.rotation.set(0.266 * Math.cos(a), a, -0.16 * Math.sin(a), 'YXZ')
      const h = 0.257 + 0.118 * Math.cos(a * 2 + 0.4)
      eased(piece, i % 3 ? hide : boots, 0, 0, 0, 0.126, h, 0.026, 0.016)
      for (const d of [-1, 1]) mesh(piece, orb, plate, d * 0.039, h * 0.33, 0.023, 0.017, 0.017, 0.017)
    }
  for (const [y, r] of [
    [0.941, 0.397],
    [1.007, 0.391],
  ]) {
    const band = tailor(
      waist,
      hide,
      [
        [y - 0.042, r, r * 0.789],
        [y + 0.041, r * 0.979, r * 0.816],
      ],
      0.002,
    )
    band.rotation.z = 0.031
  }
  for (const d of [-1, 1]) {
    eased(waist, plate, 0.009, 0.98 + d * 0.069, 0.323, 0.217, 0.024, 0.026, 0.009)
    eased(waist, plate, d * 0.093, 0.98, 0.324, 0.025, 0.125, 0.026, 0.009)
  }
  box(waist, plate, 0.053, 0.98, 0.335, 0.134, 0.016, 0.016)
  for (let i = 0; i < 19; i++) {
    const a = 0.42 + (i * (tau - 0.84)) / 18
    mesh(waist, orb, plate, 0.382 * Math.sin(a), 0.966, 0.301 * Math.cos(a), 0.029 * w, 0.03, 0.029)
  }
}

export function weapon(k: Kit, p: T.Object3D, tag = 36) {
  const { group, mat, box, mesh, orb } = k
  const iron = mat(0xffeadc, 'metal_plate_02').clone()
  iron.roughness = 0.263
  iron.metalness = 0.455
  iron.emissive.setHex(0x151920)
  const grip = mat(0x512d21, 'brown_leather')
  const wood = mat(0x674835, 'medieval_wood')
  const gold = mat(0xbf8739)
  const axe = group(p, 0, 0, 0.008, tag)
  axe.rotation.z = -0.287
  turn(
    axe,
    wood,
    0,
    0,
    0,
    [
      [0, -0.52],
      [0.041, -0.517],
      [0.038, -0.442],
      [0.032, 0.43],
      [0.051, 0.68],
      [0.041, 0.808],
      [0, 0.811],
    ],
    15,
  )
  for (let i = -9; i <= 9; i++) hoop(axe, grip, 0, i * 0.022, 0, 0.035, 0.011, 14).rotation.x = 1.693
  for (const y of [-0.484, -0.431, 0.229, 0.506, 0.794])
    turn(
      axe,
      iron,
      0,
      y,
      0,
      [
        [0.035, -0.016],
        [0.048, -0.014],
        [0.048, 0.012],
        [0.031, 0.016],
      ],
      16,
    )
  eased(axe, iron, 0, 0.675, 0, 0.235, 0.195, 0.134, 0.026)
  for (const z of [-0.076, 0.076]) mesh(axe, orb, gold, 0, 0.688, z, 0.079, 0.079, 0.029)
  axeblade(k, axe)
  return axe
}
