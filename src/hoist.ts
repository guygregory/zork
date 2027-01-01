import * as T from 'three'
import { stores } from './stores'
import { type Kit, bend, eased, hoop, localLight, shaft, tiling } from './craft'
import { type Well } from './stonework'
import { metals, gauge, gantry, pendant, pipe } from './foundry'
import { lettering } from './inscription'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi

export function sprocket(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  teeth = 19,
  full = false,
) {
  const { group, box, mesh, cyl } = k
  const { rust, steel, rubber, copper } = metals(k)
  const wheel = group(p, x, y, z)
  wheel.scale.setScalar(r)
  if (full) mesh(wheel, cyl, rust, 0, 0, 0, 1.907, 0.133, 1.907).rotation.x = pi * 0.5
  for (let i = 0; i < teeth; i++) {
    const a = (tau * i) / teeth
    box(wheel, steel, Math.sin(a), Math.cos(a), 0, pi / teeth, 0.173, 0.172).rotation.z = -a
  }
  for (let j = 0; j < 7; j++) {
    const a = (j * tau) / 7
    box(wheel, rust, 0.52 * Math.sin(a), 0.52 * Math.cos(a), 0, 0.113, 0.9, 0.14).rotation.z = -a
    mesh(wheel, cyl, copper, 0.806 * Math.sin(a), 0.806 * Math.cos(a), 0.093, 0.093, 0.112, 0.09).rotation.x =
      pi * 0.5
  }
  for (const [radius, wire] of [
    [0.926, 0.092],
    [0.237, 0.083],
    [0.758, 0.034],
  ])
    hoop(wheel, rust, 0, 0, 0.022, radius, wire, 42)
  mesh(wheel, cyl, steel, 0, 0, 0, 0.447, 0.574, 0.447).rotation.x = pi * 0.5
  mesh(wheel, cyl, rubber, 0, 0, 0.301, 0.31, 0.04, 0.31).rotation.x = pi * 0.5
  mesh(wheel, cyl, copper, 0, 0, 0.337, 0.22, 0.095, 0.22).rotation.x = pi * 0.5
  return wheel
}

function crib(k: Kit, p: T.Group, high: boolean) {
  const { group, box, mat, mesh, orb } = k
  const { rust, steel } = metals(k)
  const brick = tiling(mat(0x998679, 'castle_brick_07'), 2.433, 3.183, 'erosion')
  const iron = mat(0x684936, 'rust_coarse_01')
  const asphalt = mat(0x060d16, '', 1, true)
  const core = group(p)
  if (high) core.rotation.z = pi
  const h = high ? -0.057 : 0.192
  for (let i = 0; i < 28; i++) {
    const angle = (tau * i) / 28
    const g = group(core, 1.157 * Math.sin(angle), 0, 1.157 * Math.cos(angle))
    g.rotation.y = angle
    box(g, brick, 0, -4.691, 0, 0.271, 9.814, 0.473)
    box(g, steel, 0, h, 0, 0.266, 0.138, 0.448)
    if (i % 2 === 0) mesh(g, orb, rust, 0, h + 0.079, 0.057, 0.066, 0.041, 0.066)
  }
  for (let i = 0; i < 7; i++) {
    const y = h - 1.42 * i
    hoop(core, iron, 0, y, 0, 0.943, 0.066, 47).rotation.x = pi * 0.5
    hoop(core, rust, 0, y - 0.264, 0, 0.923, 0.034, 47).rotation.x = pi * 0.5
  }
  for (const d of [-1, 1]) {
    box(core, iron, d * 0.857, -4.312, 0.191, 0.081, 9.112, 0.107)
    box(core, steel, d * 0.846, -4.301, 0.267, 0.119, 9.128, 0.034)
  }
  mesh(core, k.cyl, asphalt, 0, -8.92, 0, 2.128, 0.122, 2.128)
  localLight(core, -0.115, -2.367, 0.271, 0x77a3d7, 1.533, 4.329)
}

// Staves, offset wicker courses, iron hoops, crossed straps and a hinged bail.
// The basket is the parent of everything placed in it, even while in transit.
function basket(k: Kit, bin: T.Group) {
  const { mat, mesh, box, cyl, orb } = k
  const wood = mat(0xb4834c, 'medieval_wood')
  const willow = mat(0xbd9a65, 'hessian_380')
  const { rust, steel, copper } = metals(k)
  mesh(bin, cyl, wood, 0, 0.049, 0, 1.021, 0.081, 1.021)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    const side = k.group(bin, 0.516 * Math.sin(a), 0, 0.516 * Math.cos(a))
    side.rotation.y = a
    box(side, wood, 0, 0.294, 0.023, 0.038, 0.569, 0.052).rotation.x = 0.19
    if (i % 4 === 0) {
      box(side, rust, 0, 0.304, 0.049, 0.055, 0.603, 0.057).rotation.x = 0.19
      for (const y of [0.114, 0.481])
        mesh(side, orb, copper, 0, y, 0.066 + 0.19 * (y - 0.187), 0.027, 0.031, 0.03)
    }
  }
  const tube = (j: number) => {
    const pts = []
    for (let i = 0; i <= 96; i++) {
      const a = (i * tau) / 96
      const r = 0.493 + 0.0083 * j + 0.0195 * Math.cos(12 * a + j * pi)
      pts.push([r * Math.sin(a), 0.095 + j * 0.0435, r * Math.cos(a)])
    }
    bend(bin, j % 3 ? willow : wood, pts, 0.024, 112, 5)
  }
  for (let j = 0; j < 11; j++) tube(j)
  for (const [y, r] of [
    [0.058, 0.519],
    [0.27, 0.551],
    [0.54, 0.603],
    [0.595, 0.609],
  ])
    hoop(bin, rust, 0, y, 0, r, 0.031, 48).rotation.x = pi * 0.5
  for (const d of [-1, 1]) {
    hoop(bin, steel, d * 0.589, 0.594, 0, 0.081, 0.023)
    mesh(bin, cyl, copper, d * 0.589, 0.581, 0, 0.076, 0.151, 0.076).rotation.x = pi * 0.5
    bend(
      bin,
      steel,
      [
        [0.589 * d, 0.597, 0],
        [0.582 * d, 0.71, 0],
        [0.409 * d, 0.994, 0],
        [0.112 * d, 1.259, 0],
        [0, 1.315, 0],
      ],
      0.0312,
    )
    box(bin, rust, 0.45 * d, 0.9, 0, 0.112, 0.134, 0.089).rotation.z = d * 0.647
  }
  hoop(bin, rust, 0, 1.369, 0, 0.107, 0.026)
}

export function lift(k: Kit, s: State, wells: Well[]) {
  const { scene, group, box, mat, mesh, cyl, orb, place, block } = k
  const { steel, rust, verdigris, copper, rubber } = metals(k)
  const top = s.here === 245
  const access = top === s.basketRaised
  const height = top ? 3.981 : 12.6
  const base = top ? 0.514 : 0.238
  const travel = 8.63
  const target = access ? base : base + (top ? -travel : travel)
  const well = group(scene, 0, top ? 0 : 4.755, 0)
  crib(k, well, !top)
  const anchor = group(scene, 0, 0, 0, access ? 108 : 203)
  const bin = group(anchor)
  bin.userData.movable = true
  basket(k, bin)
  scene.userData.basket = bin
  const links = new T.InstancedMesh(new T.TorusGeometry(0.048, 0.016, 6, 14), rust, 128)
  links.receiveShadow = links.castShadow = true
  links.frustumCulled = false
  links.userData.keepSeparate = true
  anchor.add(links)
  const dummy = new T.Object3D()
  let main: T.Group | undefined, pinion: T.Group | undefined
  if (top) {
    wells.push({ x: 0, z: 0, r: 1.077 })
    const rig = group(scene)
    const bed = tiling(mat(0x8d7e70, 'concrete_wall_005'), 1.681)
    for (const d of [-1, 1]) {
      const frame = group(rig, d * 1.513, 0, 0)
      box(frame, bed, 0, 0.188, 0, 0.683, 0.373, 2.014)
      box(frame, rust, 0, 0.398, 0, 0.623, 0.079, 1.731)
      for (const q of [-1, 1]) {
        const post = group(frame, 0, 0.419, d * 0.001 + q * 0.762)
        post.rotation.x = -q * 0.174
        box(post, verdigris, 0, 1.846, 0, 0.131, 3.821, 0.144)
        for (const u of [-1, 1]) {
          box(post, steel, 0.073 * u, 1.873, 0, 0.036, 3.847, 0.238)
          box(post, rust, 0.161 * u, 0.031, 0, 0.062, 0.136, 0.083)
        }
        for (let i = 0; i < 14; i++)
          mesh(post, orb, rust, 0, 0.21 + i * 0.249, d * 0.078, 0.043, 0.042, 0.032)
        for (const y of [0, 0.43, 1.629, 3.122]) box(post, rust, 0, y + 0.062, 0, 0.239, 0.076, 0.281)
      }
      for (let j = 0; j < 5; j++) {
        const w = 1.442 - 0.229 * j
        box(frame, steel, 0, 0.751 + j * 0.5, 0, 0.126, 0.103, w)
        box(frame, rust, 0, 1.004 + j * 0.5, 0, 0.064, 0.087, Math.hypot(w, 0.519)).rotation.x =
          (j % 2 ? 1 : -1) * Math.atan2(0.561, w)
      }
      block(d * 1.513, 0, 0.686, 1.964)
    }
    box(rig, steel, 0, 4.19, 0, 3.616, 0.413, 0.177)
    for (const y of [4.015, 4.391]) box(rig, verdigris, 0, y, 0, 3.767, 0.063, 0.528)
    for (const d of [-1, 1]) {
      const brace = box(rig, rust, d * 1.159, 3.683, 0, 1.063, 0.146, 0.214)
      brace.rotation.z = -d * 0.761
      for (const x of [-1.561, -0.629, 0.629, 1.561]) {
        box(rig, rust, x, 4.187, d * 0.126, 0.231, 0.348, 0.061)
        for (const dy of [-0.093, 0.093])
          mesh(rig, orb, copper, x, 4.184 + dy, d * 0.159, 0.051, 0.049, 0.037)
      }
      box(rig, steel, 0.376, 3.863, d * 0.218, 0.633, 0.628, 0.081)
      bend(
        rig,
        rust,
        [
          [0.323, 4.047, d * 0.13],
          [0.74, 4.238, d * 0.129],
          [1.207, 4.146, d * 0.139],
          [1.457, 3.929, d * 0.148],
        ],
        0.042,
      )
    }
    main = sprocket(k, rig, 0.407, 3.916, 0.312, 0.439, 24)
    pinion = sprocket(k, rig, 1.054, 3.931, 0.343, 0.214, 13, true)
    mesh(rig, cyl, rust, 0.416, 3.915, 0, 0.83, 0.468, 0.83).rotation.x = pi * 0.5
    shaft(k, rig, steel, [0.407, 3.916, -0.368], [0.407, 3.916, 0.619], 0.125)
    // Winch and drum on the right support.
    const motor = group(rig, 1.498, 1.469, 0.478)
    eased(motor, verdigris, 0, 0, 0.359, 0.697, 0.811, 0.408, 0.054)
    for (let j = 0; j < 9; j++) {
      box(motor, rubber, 0.069, 0.168 - j * 0.049, 0.575, 0.387, 0.022, 0.051)
    }
    mesh(motor, cyl, rust, 0.114, 0.591, 0.104, 0.481, 0.732, 0.481).rotation.z = pi * 0.5
    for (let j = 0; j < 12; j++)
      hoop(motor, steel, -0.136 + j * 0.047, 0.59, 0.103, 0.239, 0.021, 27).rotation.y = pi * 0.5
    bend(
      rig,
      rubber,
      [
        [1.038, 3.931, 0.2],
        [1.181, 3.636, 0.221],
        [1.327, 3.052, 0.279],
        [1.408, 2.042, 0.568],
      ],
      0.036,
    )
    gauge(k, motor, -0.041, 0.623, 0.411, 0.148, -0.937)
    lettering(k, motor, 'L I F T', 0, 0.289, 0.569, 0.478, 0.143, 'paint')
    place(scene, 'overhead_crane', -0.413, 4.697, -0.113, 7.651, 0, 'max')
    gantry(k, scene, -2.816, 4.761, 11.578, 1.046)
    pendant(k, scene, -1.416, 4.749, -2.816, 1.617, true)
    stores(k, place(scene, 'steel_frame_shelves_01', 4.813, 0.015, -1.879, 2.673, -pi * 0.5), 2.673, 'hoist')
    place(scene, 'metal_toolbox', 4.012, 0.002, -0.768, 0.782, -0.926, 'max')
    block(4.813, -1.879, 1.25, 2.881)
    block(0, 0, 1.874, 1.856)
  } else {
    block(0, 0, 1.316, 1.19)
    for (let i = 0; i < 3; i++) {
      const x = -2.074 - i * 0.281
      pipe(k, scene, i % 2 ? verdigris : rust, [x, 0, -2.312], [x, 4.912, -2.312], i === 1 ? 0.176 : 0.091, 3)
    }
    place(scene, 'oil_tin', -2.641, 0, -1.811, 0.387, 0.037)
    for (const z of [-1.831, 1.832]) gantry(k, scene, z, 3.844, 7.919, 0.797)
    localLight(scene, 0.584, 3.412, 0.105, 0x7db1d8, 4.384, 6.61)
  }
  // Re-use the link geometry as the winch reels it in. The number of visible
  // links changes, while their scale, pitch and individual aspect never do.
  const update = (t: number) => {
    const f = t * t * (3 - 2 * t)
    const y = target + (1 - f) * (s.basketRaised ? -travel : travel)
    bin.position.y = y
    bin.rotation.y = 0.027 + 0.12 * Math.sin(4 * pi * f) * (1 - f)
    const start = y + 1.474
    links.count = Math.max(0, Math.min(128, Math.floor((height - start) / 0.118) + 1))
    for (let i = 0; i < links.count; i++) {
      dummy.position.set(0, start + 0.118 * i, 0)
      dummy.scale.set(1, 1.636, 1)
      dummy.rotation.y = (i % 2) * pi * 0.5 + 0.317
      dummy.updateMatrix()
      links.setMatrixAt(i, dummy.matrix)
    }
    links.instanceMatrix.needsUpdate = true
    if (main && pinion) {
      main.rotation.z = -(y - base) / 0.431
      pinion.rotation.z = (-main.rotation.z * 24) / 13
    }
  }
  if (main && pinion) main.userData.movable = pinion.userData.movable = true
  scene.userData.liftMotion = update
  update(1)
}
