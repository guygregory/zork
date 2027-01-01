import * as T from 'three'
import { type Kit, bend, eased, ember, hoop, localLight, tiling, turn } from './craft'
import { metals, gauge, gantry, pendant, pipe, risers, spillage } from './foundry'
import { sprocket } from './hoist'
import { lettering } from './inscription'
import type { State } from './world'
const pi = Math.PI,
  tau = 2 * pi

function housing(k: Kit, body: T.Group) {
  const { mesh, box, mat, cyl, orb, group } = k
  const { rust, steel, verdigris, rubber, copper } = metals(k)
  const paint = mat(0x8cb1a2, 'green_metal_rust')
  const inside = mat(0x554942, 'metal_plate_02')
  const lining = mat(0x4f4d48, 'rust_coarse_01', 1.864)
  eased(body, verdigris, 0, 1.37, -0.339, 2.617, 2.452, 1.097, 0.123)
  for (const d of [-1, 1]) {
    box(body, paint, 1.253 * d, 1.417, 0.537, 0.124, 2.276, 0.744)
    box(body, rust, 1.269 * d, 0.754, 0.198, 0.111, 0.184, 1.531)
    box(body, steel, 1.259 * d, 1.897, 0.196, 0.092, 0.092, 1.58)
    for (const z of [-1, 1]) {
      const x = 1.183 * d
      box(body, rust, x, 0.179, z * 0.702, 0.183, 0.359, 0.237)
      box(body, steel, x, 0.063, z * 0.701, 0.298, 0.111, 0.345)
    }
  }
  eased(body, verdigris, 0, 2.498, 0.391, 2.618, 0.366, 1.223, 0.076)
  eased(body, rust, 0, 0.239, 0.022, 2.709, 0.175, 1.997, 0.044)
  box(body, steel, 0, 2.312, 0.529, 2.596, 0.051, 0.937)
  const fascia = new T.Shape()
  fascia.moveTo(-1.278, 0.254)
  fascia.lineTo(1.286, 0.254)
  fascia.lineTo(1.286, 2.376)
  fascia.lineTo(-1.278, 2.376)
  fascia.closePath()
  const port = new T.Path()
  port.absarc(-0.25, 1.274, 0.695, 0, -tau, true)
  fascia.holes.push(port)
  const face = new T.ExtrudeGeometry(fascia, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.023,
    bevelSize: 0.019,
    curveSegments: 42,
  })
  mesh(body, face, paint, 0, 0, 0.811, 1, 1, 1)
  const inner = group(body, -0.25, 1.274, 0.262)
  const liningMat = lining.clone()
  liningMat.side = T.DoubleSide
  mesh(
    inner,
    new T.CylinderGeometry(0.695, 0.695, 0.718, 64, 1, true),
    liningMat,
    0,
    0,
    0.313,
    1,
    1,
    1,
  ).rotation.x = pi * 0.5
  mesh(inner, cyl, rubber, 0, 0, 0, 1.383, 0.077, 1.383).rotation.x = pi * 0.5
  for (const r of [0.194, 0.341, 0.592, 0.679]) hoop(inner, steel, 0, 0, 0.04, r, 0.011, 34)
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24
    const rib = group(inner)
    rib.rotation.z = a
    box(rib, inside, 0, 0.672, 0.342, 0.025, 0.05, 0.612)
    box(rib, steel, 0, 0.447, 0.047, 0.027, 0.219, 0.009)
    mesh(rib, orb, rust, 0, 0.744, 0.781, 0.046, 0.044, 0.037)
  }
  for (const [r, z, t] of [
    [0.747, 0.634, 0.086],
    [0.709, 0.708, 0.063],
    [0.663, 0.749, 0.021],
    [0.808, 0.703, 0.018],
  ]) {
    hoop(inner, t === 0.021 ? copper : t === 0.063 ? rubber : steel, 0, 0, z, r, t, 72)
  }
  const drum = group(body, -0.246, 0.702, 0.722)
  box(drum, inside, 0, -0.047, -0.061, 0.776, 0.097, 0.451)
  box(drum, copper, 0, -0.007, 0.226, 0.773, 0.021, 0.061)
  k.scene.userData.drum = drum
  for (let i = 0; i < 8; i++) {
    box(body, inside, 0.904, 0.451 + i * 0.049, 0.929, 0.436, 0.027, 0.059)
    box(body, steel, 0.896, 0.465 + i * 0.049, 0.931, 0.472, 0.015, 0.062)
  }
}

function hatch(k: Kit, body: T.Group, open: boolean) {
  const { mesh, box, mat, cyl, group } = k
  const { steel, rust, rubber, copper, verdigris } = metals(k)
  const arm = group(body, -1.128, 1.274, 1.128)
  arm.userData = { hinge: 'y', angle: -2.192 }
  arm.rotation.y = open ? arm.userData.angle : 0
  const lid = group(arm, 0.878, 0, 0)
  const iron = mat(0x88837c, 'rust_coarse_01')
  const dish = turn(
    lid,
    steel,
    0,
    0,
    0,
    [
      [0, -0.067],
      [0.661, -0.067],
      [0.716, -0.091],
      [0.799, -0.069],
      [0.821, -0.011],
      [0.797, 0.053],
      [0.744, 0.074],
      [0.703, 0.072],
      [0.668, 0.041],
      [0.631, 0.074],
      [0.558, 0.16],
      [0, 0.169],
    ],
    72,
  )
  dish.rotation.x = pi * 0.5
  mesh(lid, cyl, verdigris, 0, 0, 0.171, 1.072, 0.032, 1.072).rotation.x = pi * 0.5
  for (const [r, z, t] of [
    [0.798, 0.036, 0.022],
    [0.739, 0.073, 0.019],
    [0.651, 0.072, 0.041],
    [0.54, 0.174, 0.024],
    [0.414, 0.176, 0.031],
    [0.671, -0.097, 0.039],
  ]) {
    hoop(lid, t < 0.03 ? copper : rubber, 0, 0, z, r, t, 64)
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    const pin = group(lid, 0, 0, 0)
    pin.rotation.z = a
    mesh(
      pin,
      new T.CylinderGeometry(0.032, 0.032, 0.023, 6),
      i % 3 ? iron : copper,
      0,
      0.691,
      0.077,
      1,
      1,
      1,
    ).rotation.x = pi * 0.5
    box(pin, rust, 0, 0.466, 0.187, 0.014, 0.053, 0.017)
    if (i % 3 === 0) box(pin, steel, 0, 0.233, 0.224, 0.068, 0.364, 0.084)
  }
  const pinion = sprocket(k, lid, 0, 0, 0.261, 0.215, 13, true)
  pinion.userData.movable = true
  for (const d of [-1, 1]) {
    const holder = group(body, -1.128, 1.274 + d * 0.32, 1.052)
    mesh(holder, cyl, rust, 0, 0, 0.073, 0.142, 0.224, 0.142)
    mesh(holder, cyl, copper, 0, 0.129, 0.073, 0.106, 0.055, 0.107)
    box(holder, iron, -0.036, 0, -0.041, 0.227, 0.134, 0.212)
    box(arm, iron, 0.141, d * 0.32, 0.017, 0.368, 0.097, 0.089)
  }
  bend(
    lid,
    iron,
    [
      [0.547, -0.254, 0.137],
      [0.606, -0.198, 0.238],
      [0.621, -0.084, 0.248],
      [0.621, 0.172, 0.236],
      [0.554, 0.254, 0.137],
    ],
    0.032,
  )
  mesh(lid, cyl, rubber, 0.619, 0, 0.244, 0.089, 0.32, 0.089)
  return pinion
}

function control(k: Kit, body: T.Group) {
  const { group, box, mesh, orb, cyl } = k
  const { rust, rubber, copper, steel } = metals(k)
  const panel = group(body, 0.919, 1.507, 0.937, 101)
  eased(panel, rubber, 0, 0, 0, 0.558, 1.186, 0.111, 0.039)
  box(panel, steel, 0, 0, 0.054, 0.521, 1.142, 0.033)
  box(panel, rust, 0, -0.089, 0.067, 0.461, 0.691, 0.033)
  gauge(k, panel, 0, 0.313, 0.124, 0.179, 1.409, 'PSI')
  box(panel, rubber, 0, 0.023, 0.102, 0.418, 0.172, 0.056)
  lettering(k, panel, 'START', 0, 0.023, 0.133, 0.424, 0.146, 'gold')
  const seat = group(panel, 0, -0.232, 0.147)
  mesh(seat, cyl, rubber, 0, 0, 0, 0.307, 0.106, 0.307).rotation.x = pi * 0.5
  hoop(seat, copper, 0, 0, 0.047, 0.132, 0.017, 28)
  mesh(seat, cyl, copper, 0, 0, 0.067, 0.126, 0.079, 0.126).rotation.x = pi * 0.5
  const slot = box(seat, rubber, 0, 0, 0.111, 0.095, 0.018, 0.012)
  slot.rotation.z = 0.16
  slot.userData.keepSeparate = true
  for (const d of [-1, 1])
    for (const j of [-1, 1]) {
      mesh(panel, orb, copper, d * 0.222, j * 0.526, 0.078, 0.041, 0.041, 0.017)
    }
  const lights: T.Color[] = []
  const bulbs: T.MeshBasicMaterial[] = []
  for (let j = 0; j < 10; j++) {
    const bulb = group(body, -1.029 + j * 0.163, 2.491, 1.007)
    const tint = [0xff3e18, 0xffb63b, 0x4cb269, 0x65a6fd, 0xc74220][(13 * j) % 5]
    const material = ember(tint, j === 0 || j === 9 ? 1.276 : 0.193)
    lights.push(material.color.clone())
    bulbs.push(material)
    mesh(bulb, cyl, rubber, 0, 0, 0.01, 0.114, 0.038, 0.114).rotation.x = pi * 0.5
    hoop(bulb, steel, 0, 0, 0.039, 0.057, 0.009, 18)
    mesh(bulb, orb, material, 0, 0, 0.033, 0.094, 0.095, 0.081).castShadow = false
  }
  lettering(k, body, 'P D P   ·   1 0', 0.916, 2.511, 1.011, 0.486, 0.136, 'paint')
  const blue = localLight(body, -0.862, 2.412, 1.473, 0x62b6ff, 0, 3.587)
  const amber = localLight(body, 0.671, 2.527, 1.481, 0xff762e, 0, 3.166)
  blue.userData.portable = amber.userData.portable = true
  return (t: number) => {
    const power = Math.sin(pi * t) ** 2
    blue.intensity = power * (5.271 + 3.372 * Math.sin(t * 8.9))
    amber.intensity = power * (6.718 - 4.857 * Math.sin(t * 8.9))
    slot.rotation.z = 0.16 + pi * t
    for (let j = 0; j < 10; j++) {
      const u = Math.cos(j * 0.973 - 12.4 * t)
      bulbs[j].color.copy(lights[j]).multiplyScalar(1 + power * (1 + u) ** 2 * 9.722)
    }
  }
}

// Replacement dies and gears for the carbon press. The wall bench sits
// clear of the end stop so that the hopper can be tipped on its side.
function tooling(k: Kit) {
  const { scene, mesh, box, mat, group, place, cyl, block } = k
  const { steel, copper, verdigris, rust, rubber } = metals(k)
  const wood = tiling(mat(0x9a7147, 'medieval_wood'), 1.328, 2.48)
  const g = group(scene, -0.501, 0, 5.074)
  g.rotation.y = pi
  for (const d of [-1, 1]) {
    for (const v of [0.09, 0.827]) {
      box(g, rust, d * 1.439, 0.463, v, 0.082, 0.937, 0.109)
      box(g, steel, d * 1.439, 0.074, v, 0.139, 0.125, 0.146)
    }
    box(g, rust, 1.468 * d, 1.837, -0.011, 0.079, 1.704, 0.132)
    box(g, steel, d * 1.439, 0.614, 0.442, 0.073, 0.071, 1.031).rotation.x = 0.682 * d
    mesh(g, cyl, steel, d * 1.436, 0.839, 0.929, 0.046, 0.038, 0.046).rotation.x = pi * 0.5
  }
  box(g, verdigris, 0, 0.84, 0.447, 3.079, 0.192, 0.921)
  box(g, rust, 0, 0.178, 0.453, 2.91, 0.073, 0.74)
  for (let i = 0; i < 4; i++) box(g, wood, 0, 0.966, 0.125 + 0.246 * i, 3.167, 0.076, 0.242)
  for (let i = 0; i < 7; i++) box(g, wood, 0, 1.183 + i * 0.196, -0.019, 2.812, 0.19, 0.049)
  box(g, verdigris, 0, 2.442, 0.021, 2.933, 0.248, 0.071)
  lettering(k, g, 'PRESS  •  SPARES', 0, 2.451, 0.06, 1.682, 0.144, 'paint')
  for (const [x, y, r, n] of [
    [-0.864, 1.73, 0.444, 31],
    [-0.126, 1.929, 0.232, 18],
    [0.369, 1.701, 0.164, 13],
    [0.934, 1.82, 0.335, 25],
  ]) {
    mesh(g, cyl, steel, x, y, 0.092, r * 0.16, 0.268, r * 0.16).rotation.x = pi * 0.5
    sprocket(k, g, x, y, 0.093, r, n).rotation.z = x
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.044 + i * 0.426
    const top = 1.184 + (i % 3) * 0.061
    turn(
      g,
      i % 2 ? steel : rust,
      x,
      0,
      0.479,
      [
        [0, 1.003],
        [0.166, 1.003],
        [0.17, 1.029],
        [0.158, 1.067],
        [0.136, 1.08],
        [0.136, top - 0.029],
        [0.126, top],
        [0.092, top],
        [0.091, top - 0.122],
        [0, top - 0.122],
      ],
      24,
    )
    hoop(g, copper, x, 1.084, 0.479, 0.139, 0.008, 23).rotation.x = pi * 0.5
    if (i !== 2) mesh(g, cyl, rubber, x, top - 0.013, 0.479, 0.172, 0.013, 0.172)
  }
  // The vise has one movable jaw, a rack and a sliding tommy bar.
  const vise = group(g, 1.133, 1.003, 0.741)
  mesh(vise, cyl, rust, 0, 0.034, 0, 0.303, 0.068, 0.31)
  eased(vise, steel, 0, 0.104, 0, 0.178, 0.11, 0.377, 0.024)
  for (const d of [-1, 1]) {
    eased(vise, verdigris, 0, 0.162, 0.129 * d, 0.234, 0.149, 0.123, 0.031)
    box(vise, steel, 0, 0.221, 0.085 * d, 0.256, 0.062, 0.044)
    mesh(vise, cyl, steel, 0, 0.104, d * 0.225, 0.059, 0.134, 0.059).rotation.x = pi * 0.5
    mesh(vise, cyl, copper, d * 0.038, 0.106 - d * 0.14, 0.269, 0.043, 0.042, 0.043)
  }
  mesh(vise, cyl, steel, 0, 0.104, 0.269, 0.022, 0.297, 0.022).rotation.z = 0.263
  place(g, 'oil_tin', -0.252, 1.008, 0.206, 0.317, 0.442, 'max')
  place(g, 'cross_pein_hammer', 0.487, 1.006, 0.647, 0.524, -0.41, 'max')
  place(g, 'metal_toolbox', 1.007, 0.214, 0.429, 0.624, 0.047, 'max')
  place(g, 'wooden_crate_02', -0.706, 0.214, 0.476, 0.733, -0.137, 'max')
  bend(
    g,
    rubber,
    [
      [-1.432, 3.837, -0.076],
      [-1.237, 3.311, 0.072],
      [0.174, 2.66, 0.263],
      [1.358, 3.422, 0.079],
      [1.442, 3.81, -0.039],
    ],
    0.016,
    23,
  )
  box(g, rust, 0.036, 2.658, 0.213, 1.707, 0.131, 0.377)
  mesh(g, cyl, ember(0xe0f4ec, 3.2), 0.036, 2.567, 0.339, 0.051, 1.52, 0.051).rotation.z = pi * 0.5
  localLight(g, 0.037, 2.479, 0.418, 0xb1e4f7, 4.283, 3.816)
  block(-0.501, 4.573, 3.18, 1.274)
}

export function press(k: Kit, s: State) {
  tooling(k)
  const { group, box, mat, scene, block, place } = k
  const open = s.visible.some((o) => o.id === 207 && o.open)
  const equipment = group(scene, -2.367, 0, -2.913)
  equipment.rotation.y = 0.43
  const body = group(equipment, 0, 0, 0, 207)
  housing(k, body)
  const rotor = hatch(k, body, open)
  const charge = control(k, body)
  scene.userData.pressure = (t: number) => {
    charge(t)
    rotor.rotation.z = 4 * pi * (t * t * (3 - 2 * t))
  }
  const drum = localLight(body, -0.25, 1.72, 0.786, 0xc5e9ff, open ? 0.716 : 0, 1.856)
  drum.userData.portable = true
  const { rust, steel, rubber, verdigris } = metals(k)
  const plaster = tiling(mat(0xaeaaa4, 'concrete_wall_005'), 3.541, 3.34, 'erosion')
  const tiles = tiling(mat(0x8aada8, 'dirty_tiles'), 2.983, 3.826, 'erosion')
  block(-2.367, -2.913, 3.322, 2.86)
  for (let i = 0; i < 3; i++) {
    const side = group(scene)
    side.rotation.y = -pi * 0.5 * (i + 1)
    box(side, plaster, 0, 3.342, -5.542, 11.51, 6.953, 0.389)
    box(side, tiles, 0, 1.287, -5.317, 11.39, 2.577, 0.141)
    box(side, rust, 0, 0.173, -5.209, 11.312, 0.33, 0.134)
    box(side, steel, 0, 2.624, -5.253, 11.286, 0.112, 0.126)
    for (let j = -2; j <= 2; j++) {
      box(side, plaster, j * 2.26, 3.196, -5.245, 0.212, 6.539, 0.313)
    }
    for (const d of [-1, 1]) {
      pipe(
        k,
        side,
        d === 1 ? rust : verdigris,
        [-5.077, 3.94 + 0.191 * d, -4.916],
        [5.077, 3.94 + 0.191 * d, -4.916],
        0.094 + d * 0.018,
        4,
      )
    }
  }
  for (const d of [-1, 1]) {
    const x = d * 3.548
    box(scene, plaster, x, 3.173, -5.54, 4.158, 6.551, 0.43)
    box(scene, tiles, x, 1.296, -5.331, 4.173, 2.613, 0.124)
    risers(k, scene, x, -4.732, 5.845, 4)
  }
  risers(k, scene, -4.56, 1.511, 4.743, 4, pi * 0.5)
  for (let i = 0; i < 3; i++) {
    gantry(k, scene, (i - 1) * 3.641, 4.987, 10.623, 1.105)
    const x = -0.812 - i * 0.511
    const material = i % 2 ? verdigris : rust
    pipe(k, equipment, material, [x * 0.621, 2.56, -0.432], [x * 0.621, 4.571, -0.432], 0.106, 2)
    bend(
      equipment,
      material,
      [
        [x * 0.621, 4.57, -0.432],
        [x * 0.621, 4.767, -0.49],
        [x * 0.621, 4.809, -1.892],
        [x * 0.621, 4.814, -4.321],
      ],
      0.106,
      16,
      10,
    )
    const u = -1.176 + i * 0.218
    bend(
      equipment,
      rubber,
      [
        [u, 2.593, -0.17],
        [u - 0.743, 3.634, -0.749],
        [u - 1.819, 3.053, 1.342],
        [u - 2.727, 4.729, 2.91],
      ],
      0.026,
      22,
    )
  }
  place(scene, 'old_military_compressor', 2.981, 0, -3.741, 2.896, 0.17, 'max')
  place(scene, 'metal_tool_chest', -4.607, 0, 1.27, 1.201, pi * 0.5)
  place(scene, 'hanging_industrial_lamp', -0.453, 3.486, -0.537, 1.627, 0.14)
  block(2.981, -3.741, 2.941, 1.449)
  block(-4.607, 1.27, 0.825, 1.923)
  localLight(scene, -0.453, 3.419, -0.537, 0xffbb74, 16.786, 7.963)
  localLight(scene, -4.18, 2.29, -0.819, 0xf57128, 7.978, 5.433)
  localLight(scene, 4.312, 2.731, -3.616, 0x8cdfff, 8.127, 6.321)
  for (const z of [-3.543, 3.618]) pendant(k, scene, 2.549, 4.965, z, 1.187, z > 0)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      bend(
        scene,
        rubber,
        [
          [d * 1.769, 0.083, -3.437],
          [d * 1.556, 0.074, -0.942],
          [d * (2.06 + i * 0.167), 0.033, 0.264],
          [d * (3.684 + 0.209 * i), 0.058, 1.135],
          [d * 4.883, 0.885, 1.91],
        ],
        0.019 + 0.008 * i,
        36,
      )
    }
    spillage(k, scene, d * 3.144, -0.411, 1.636, 127, d * 0.711)
  }
  localLight(equipment, 0.596, 1.764, 1.594, 0xffd08c, 1.676, 2.816)
}
