import * as T from 'three'
import { type Kit, hoop, turn } from './craft'
import { metals } from './foundry'
import { lettering } from './inscription'
import { rocks } from './geology'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi
type Route = number[][]

// Lay the gauge along the tangent of a spline so rail profiles, fishplates,
// sleeper bolts and the position of the wheels all follow the same curve.
function track(k: Kit, points: Route, derelict = false) {
  const { mat, box, mesh, group, scene, random, cyl } = k
  const { rust, steel } = metals(k)
  const plate = mat(0x6e6452, 'rust_coarse_01')
  const oak = mat(0x986344, 'medieval_wood')
  const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
  const n = Math.round(path.getLength() / 0.542)
  const sleeper = group(scene)
  const at = (t: number) => {
    const p = path.getPointAt(t),
      v = path.getTangentAt(t)
    return { x: p.x, z: p.z, yaw: Math.atan2(v.x, v.z), sx: v.z, sz: -v.x }
  }
  for (let i = 0; i <= n; i++) {
    const { x, z, yaw } = at(i / n)
    if (derelict && random() < 0.15) continue
    const g = group(sleeper, x, -0.008 + random() * 0.018, z)
    g.rotation.y = yaw
    box(
      g,
      oak,
      (random() - 0.5) * 0.138,
      0,
      0,
      1.687 + 0.15 * random(),
      0.126,
      0.202 + random() * 0.054,
    ).rotation.y = (random() - 0.5) * 0.135
    for (const d of [-1, 1]) {
      box(g, rust, d * 0.536, 0.064, 0, 0.241, 0.036, 0.166)
      if (i % 4 === 0) {
        box(g, plate, d * 0.536, 0.139, 0, 0.054, 0.069, 0.41)
        for (const z of [-0.137, 0.137])
          mesh(g, cyl, steel, d * 0.536, 0.146, z, 0.043, 0.086, 0.043).rotation.z = pi * 0.5
      }
      if (i % 2 === 0)
        for (const x of [-0.084, 0.084])
          box(g, rust, d * 0.536 + x, 0.084, 0, 0.031, 0.061, 0.038).rotation.y = 0.317 * random()
    }
  }
  // Explicit rail cross section avoids joints at the bends.
  const section = [
    [0.071, 0.065],
    [0.071, 0.081],
    [0.011, 0.11],
    [0.011, 0.152],
    [0.037, 0.168],
    [0.036, 0.192],
    [-0.039, 0.192],
    [-0.039, 0.166],
    [-0.014, 0.155],
    [-0.014, 0.109],
    [-0.068, 0.08],
    [-0.067, 0.063],
  ]
  for (const d of [-1, 1]) {
    const rail = new T.BufferGeometry()
    const pos = [],
      uv = [],
      idx = [],
      colors = []
    const end = n * 3
    for (let i = 0; i <= end; i++) {
      const { x, z, sx, sz } = at(i / end)
      for (let j = 0; j < section.length; j++) {
        const [r, h] = section[j],
          offset = d * 0.536 + r
        pos.push(x + sx * offset, h, z + sz * offset)
        const light = j === 5 || j === 6 ? 1.47 : 0.817
        colors.push(light, light, light)
        uv.push(j * 0.062, i * 0.141)
        if (!i || !j) continue
        const a = i * section.length + j
        const b = a - section.length
        idx.push(a, b - 1, a - 1, b, a, b - 1)
      }
    }
    rail.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    rail.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    rail.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    rail.setIndex(idx)
    rail.computeVertexNormals()
    const metal = rust.clone()
    metal.side = T.DoubleSide
    metal.vertexColors = true
    mesh(sleeper, rail, metal, 0, 0, 0, 1, 1, 1)
  }
  return at
}

export function spoil(
  k: Kit,
  p: T.Object3D,
  n: number,
  distance: number,
  x: number,
  y: number,
  z: number,
  size = 1,
  scarce = false,
) {
  const { mat, mesh, random } = k
  const shale = mat(0x414249, 'dark_rock_02', 0.721)
  shale.roughness = 0.408
  const chert = mat(0x66625c, 'dry_riverbed_rock', 0.574)
  const ore = mat(0x38373b, 'volcanic_rock_tiles')
  ore.roughness = 0.351
  const mix = [shale, chert, shale, ore]
  for (let i = 0; i < n; i++) {
    const a = 2.399 * i,
      r = distance * Math.sqrt(random())
    const h = (scarce ? 0.0 : Math.max(0, 1 - r / Math.max(0.001, distance)) * 0.427) * size
    const w = (0.053 + random() * 0.264) * size
    const shape = mesh(
      p,
      i % 3 === 0 ? k.rock : rocks[i % 5],
      mix[i % 4],
      x + r * Math.sin(a),
      y + h + 0.087 * w,
      z + r * 0.742 * Math.cos(a),
      w * 1.141,
      w * 0.834,
      w,
    )
    shape.rotation.set(random() * 0.592, a * 0.774, random() * 0.34)
    shape.castShadow = w > 0.153
  }
}

function cart(k: Kit, x: number, z: number, yaw: number, full = true) {
  const { scene, group, mesh, box, mat, orb, cyl, block } = k
  const { steel, rust, verdigris } = metals(k)
  const iron = mat(0x716152, 'rust_coarse_01')
  const lining = mat(0x4c4d4f, 'metal_plate_02')
  const car = group(scene, x, 0.19, z)
  car.rotation.y = yaw
  for (const d of [-1, 1]) {
    box(car, iron, d * 0.418, 0.4, 0, 0.118, 0.137, 2.013)
    box(car, iron, d * 0.421, 0.373, 0, 0.215, 0.044, 2.044)
    for (const b of [-1, 1]) {
      const wheel = group(car, d * 0.545, 0.236, b * 0.606)
      const rim = turn(
        wheel,
        iron,
        0,
        0,
        0,
        [
          [0, -0.062],
          [0.113, -0.064],
          [0.229, -0.032],
          [0.265, -0.028],
          [0.242, 0.013],
          [0.237, 0.068],
          [0.201, 0.072],
          [0.176, 0.037],
          [0.082, 0.026],
          [0.076, 0.082],
          [0, 0.087],
        ],
        28,
      )
      rim.rotation.z = -pi * 0.5 * d
      hoop(wheel, steel, d * 0.054, 0, 0, 0.211, 0.012).rotation.y = pi * 0.5
      mesh(wheel, cyl, rust, d * 0.103, 0, 0, 0.092, 0.049, 0.092).rotation.z = pi * 0.5
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6
        box(
          wheel,
          steel,
          d * 0.036,
          0.137 * Math.sin(a),
          0.137 * Math.cos(a),
          0.021,
          0.037,
          0.164,
        ).rotation.x = -a
      }
    }
    mesh(car, cyl, iron, 0, 0.238, d * 0.606, 0.071, 1.23, 0.071).rotation.z = pi * 0.5
    box(car, iron, 0, 0.416, d * 0.969, 1.25, 0.186, 0.094)
    for (const f of [-1, 1]) {
      box(car, rust, f * 0.448, 0.394, d * 1.056, 0.201, 0.136, 0.119)
      box(car, iron, f * 0.427, 0.396, d * 1.115, 0.239, 0.169, 0.041)
    }
    hoop(car, iron, 0, 0.371, d * 1.062, 0.097, 0.023).rotation.x = pi * 0.5
  }
  box(car, lining, 0, 0.519, 0, 1.076, 0.106, 1.602)
  for (let j = 0; j < 4; j++) {
    const end = j % 2 === 0,
      w = end ? 1.219 : 1.853
    const side = group(car)
    side.rotation.y = j * pi * 0.5
    const wall = group(side, 0, 0.903, end ? 0.849 : 0.551)
    wall.rotation.x = 0.153
    box(wall, verdigris, 0, 0, 0, w, 0.823, 0.062)
    for (const d of [-1, 1]) {
      box(wall, rust, d * (w * 0.5 - 0.068), 0, 0.04, 0.058, 0.854, 0.056)
      box(wall, iron, 0, d * 0.399, 0.035, w + 0.071, 0.063, 0.083)
      const brace = box(wall, iron, d * 0.228 * w, 0, 0.051, 0.063, 0.857, 0.041)
      brace.rotation.z = d * 0.127
      for (let n = -3; n <= 3; n++) {
        mesh(wall, orb, steel, d * (w * 0.5 - 0.068), n * 0.118, 0.077, 0.027, 0.028, 0.017)
        mesh(wall, orb, rust, n * w * 0.12, d * 0.332, 0.054, 0.029, 0.032, 0.024)
      }
    }
    lettering(k, wall, end ? '07' : 'G.U.E.', 0, 0.073, 0.039, w * 0.344, 0.193, 'paint')
  }
  if (full) {
    const mound = group(car, 0, 1.277, 0)
    mound.rotation.y = pi * 0.5
    spoil(k, mound, 126, 0.789, 0, 0, 0, 0.934)
    mesh(mound, k.rock, mat(0x323238, 'dark_rock_02'), 0, -0.164, 0, 2.018, 0.574, 1.252)
  }
  const a = Math.abs(Math.cos(yaw)),
    b = Math.abs(Math.sin(yaw))
  block(x, z, 1.326 * a + 2.124 * b, 1.326 * b + 2.124 * a)
  return car
}

function bumper(k: Kit, p: T.Group, yaw: number, x: number, z: number) {
  const { group, box, mat } = k
  const oak = mat(0x936851, 'medieval_wood'),
    rust = mat(0x735243, 'rust_coarse_01')
  const g = group(p, x, 0.086, z)
  g.rotation.y = yaw
  for (const d of [-1, 1]) {
    box(g, oak, d * 0.513, 0.403, 0, 0.157, 0.931, 0.112).rotation.x = 0.689
    box(g, rust, d * 0.516, 0.713, 0.194, 0.071, 0.212, 0.331)
  }
  box(g, oak, 0, 0.706, 0.317, 1.711, 0.219, 0.25)
  for (let j = -2; j <= 2; j++)
    box(g, mat(0xd7962f, 'worn_plaster_wall'), j * 0.314, 0.705, 0.446, 0.117, 0.211, 0.009).rotation.z =
      -0.433
}

export function tracks(k: Kit, s: State) {
  const id = s.here
  const runs: Record<number, Route> = {
    188: [
      [-8.682, 0],
      [-3.984, 0],
      [-1.983, 0.038],
      [-0.651, 0.59],
      [-0.057, 2.14],
      [0, 4.597],
      [0, 8.74],
    ],
    171: [
      [8.411, 0],
      [3.123, 0],
      [1.055, -0.086],
      [0.171, -0.929],
      [0, -3.275],
      [0, -8.453],
    ],
    173: [
      [0, -8.38],
      [0, -3.127],
      [0.596, -1.114],
      [2.622, -0.029],
      [8.535, 0],
    ],
    90: [
      [0, 8.377],
      [0, 3.175],
      [0.063, 0.628],
      [0.684, 0.028],
      [2.39, 1.929],
      [5.781, 5.781],
    ],
    112: [
      [8.477, 0],
      [3.183, 0],
      [1.261, 0.124],
      [0.312, 1.014],
      [0, 3.517],
      [0, 8.183],
    ],
    3: [
      [0, -8.089],
      [0, -3.427],
      [-0.347, -1.244],
      [-1.919, -0.106],
      [-3.315, 0],
      [-8.513, 0],
    ],
    72: [
      [-8.674, 0],
      [-2.719, 0],
      [-0.923, 0.159],
      [-0.103, 1.326],
      [0, 3.57],
      [0, 8.429],
    ],
    156: [
      [0, -8.332],
      [0, -3.317],
      [-0.792, -1.448],
      [-2.134, -0.483],
      [-3.597, -0.404],
    ],
    245: [
      [-8.51, 0],
      [-4.026, 0],
      [-3.644, 0.247],
      [-2.336, 2.544],
      [0.014, 2.899],
      [3.377, 2.839],
    ],
    89: [
      [0, -8.52],
      [0, -3.645],
      [0.514, -1.161],
      [1.574, 0.728],
      [2.464, 2.709],
      [2.531, 4.291],
    ],
  }
  if (!runs[id]) return
  const at = track(k, runs[id], [245, 156].includes(id))
  if (id === 173)
    track(
      k,
      [
        [5.941, -5.941],
        [2.763, -2.743],
        [1.931, -1.762],
        [1.371, -0.728],
        [1.977, -0.291],
      ],
      true,
    )
  if (id === 112)
    track(k, [
      [-5.873, 5.873],
      [-2.395, 2.381],
      [-1.215, 1.137],
      [-0.914, 0.375],
      [0.253, 0.177],
      [1.157, 0.185],
    ])
  if ([188, 245, 173, 3, 156, 89, 112].includes(id)) {
    const t = (
      { 188: 0.292, 245: 0.898, 173: 0.806, 3: 0.71, 156: 0.482, 89: 0.832, 112: 0.297 } as Record<
        number,
        number
      >
    )[id]
    const { x, z, yaw } = at(t)
    cart(k, x, z, yaw, id !== 245 && id !== 112 && id !== 3)
  }
  if ([245, 156, 89].includes(id)) {
    const { x, z, yaw } = at(1)
    bumper(k, k.group(k.scene), yaw + pi, x, z)
  }
}
