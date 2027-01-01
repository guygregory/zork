import * as T from 'three'
import { airReceiver } from './airway'
import { checkBoard, switchgear } from './pithead'
import { stores } from './stores'
import { type Kit, bend, hoop, localLight, shaft, tiling } from './craft'
import { metals, pipe, valve, pendant, spillage } from './foundry'
import { lettering } from './inscription'
import type { State } from './world'
const pi = Math.PI,
  tau = pi * 2

// Old winding gear, ragged backfill and lengths of cable left along the
// perimeter. Keep the centre of each junction clear of unpickable clutter.
function spool(k: Kit, x: number, z: number, r: number, yaw: number) {
  const { group, box, mesh, mat, cyl, scene, block } = k
  const { rust, rubber } = metals(k)
  const wood = mat(0xae875f, 'weathered_planks')
  const g = group(scene, x, r, z)
  g.rotation.y = yaw
  g.scale.setScalar(r)
  for (const d of [-1, 1]) {
    mesh(g, new T.CylinderGeometry(1, 1, 0.084, 28), wood, 0, 0, d * 0.663, 1, 1, 1).rotation.x = pi * 0.5
    hoop(g, rust, 0, 0, d * 0.663, 0.982, 0.051, 31)
    hoop(g, rust, 0, 0, d * 0.709, 0.389, 0.036, 26)
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      mesh(g, cyl, rust, 0.453 * Math.sin(a), 0.453 * Math.cos(a), d * 0.71, 0.069, 0.047, 0.069).rotation.x =
        pi * 0.5
    }
  }
  mesh(g, cyl, rust, 0, 0, 0, 0.616, 1.644, 0.616).rotation.x = pi * 0.5
  mesh(g, cyl, rubber, 0, 0, 0, 0.423, 1.665, 0.423).rotation.x = pi * 0.5
  mesh(g, cyl, rubber, 0, 0, 0, 1.533, 1.264, 1.523).rotation.x = pi * 0.5
  for (let i = -8; i < 9; i++) hoop(g, rubber, 0, 0, i * 0.069, 0.774 + 0.014 * Math.sin(i), 0.041, 31)
  bend(
    g,
    rubber,
    [
      [0.56, 0.571, 0.416],
      [0.761, 0.225, 0.373],
      [0.903, -0.574, 0.473],
      [1.247, -0.908, 0.467],
      [2.024, -0.956, 0.921],
      [3.67, -0.953, 0.346],
      [4.084, -0.942, -0.486],
    ],
    0.044,
    42,
  )
  box(g, wood, 0.776, -0.906, 0.628, 0.331, 0.179, 0.239).rotation.z = 0.493
  block(x, z, 2.156 * r, 2.136 * r)
}

function revetment(k: Kit, x: number, z: number, yaw: number, w: number, h: number) {
  const { scene, mat, box, group, random, mesh, orb, block } = k
  const wall = group(scene, x, 0, z)
  wall.rotation.y = yaw
  const { rust, steel } = metals(k)
  const oak = tiling(mat(0xc09d7e, 'medieval_wood'), 2.781, 2.613, 'erosion')
  const boards = tiling(mat(0xc99562, 'weathered_planks'), 2.786, 2.015, 'erosion')
  for (let j = 0; j < h / 0.184; j++) {
    const q = random()
    const plank = box(
      wall,
      boards,
      0.17 * (random() - 0.5),
      0.079 + 0.183 * j,
      0,
      w + random() * 0.213,
      0.153 + q * 0.03,
      0.143,
    )
    plank.rotation.x = q * 0.241
    plank.rotation.z = (random() - 0.5) * 0.013
  }
  for (const u of [-0.44, 0, 0.44]) {
    const g = group(wall, u * w, 0, 0.181)
    g.rotation.z = u * 0.111
    box(g, oak, 0, h * 0.486, 0, 0.172, h * 1.176, 0.226)
    for (const y of [0.176, h * 0.55, h - 0.177]) {
      box(g, steel, 0, y, 0, 0.209, 0.158, 0.274)
      mesh(g, orb, rust, 0, y, 0.139, 0.041, 0.048, 0.032)
    }
  }
  for (const d of [-1, 1]) {
    const beam = box(
      wall,
      oak,
      d * w * 0.219,
      h * 0.486,
      0.184,
      0.145,
      Math.hypot(w * 0.351, h * 0.853),
      0.152,
    )
    beam.rotation.z = -d * Math.atan2(w * 0.351, h * 0.853)
  }
  box(wall, rust, 0, h, 0.192, w + 0.169, 0.143, 0.208)
  const c = Math.abs(Math.cos(yaw)),
    s = Math.abs(Math.sin(yaw))
  block(x, z, c * w + s * 0.59, s * w + c * 0.59)
  return wall
}

function ventilation(k: Kit) {
  const { scene, group, mesh, box, cyl, orb, block } = k
  const { verdigris, steel, rust, rubber } = metals(k)
  const g = group(scene, 2.711, 2.174, -3.231)
  g.rotation.y = -0.659
  const drum = mesh(g, cyl, verdigris, 0, 0, -0.687, 1.883, 1.361, 1.883)
  drum.rotation.x = pi * 0.5
  mesh(g, cyl, rubber, 0, 0, 0, 1.672, 0.114, 1.672).rotation.x = pi * 0.5
  const rotor = group(g)
  rotor.userData.movable = true
  const start = 0.74
  scene.userData.clock = (time: number) => {
    // An uneven, almost stalled drive behind the stationary safety grille.
    const phase = time * 0.00112
    rotor.rotation.z = start + phase + 0.496 * Math.sin(phase) + 0.174 * Math.sin(phase * 1.632)
  }
  scene.userData.clock(0)
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8
    const blade = group(rotor)
    blade.rotation.z = a
    mesh(blade, orb, steel, 0.136, 0.442, 0.097, 0.344, 0.735, 0.037).rotation.set(-0.07, 0.293, -0.467)
    box(blade, rust, 0, 0.519, 0.19, 0.046, 0.824, 0.036)
    mesh(blade, orb, rust, 0, 0.862, 0.131, 0.057, 0.058, 0.047)
  }
  for (let j = 0; j < 12; j++)
    hoop(g, j === 11 ? rust : steel, 0, 0, 0.186, 0.17 + 0.065 * j, j === 11 ? 0.064 : 0.008, 51)
  mesh(g, cyl, verdigris, 0, 0, 0.161, 0.314, 0.158, 0.315).rotation.x = pi * 0.5
  mesh(g, cyl, rust, 0, 0, 0.254, 0.193, 0.154, 0.193).rotation.x = pi * 0.5
  for (const d of [-1, 1]) {
    box(g, verdigris, d * 0.726, -0.941, -0.109, 0.139, 2.596, 0.206)
    box(g, rust, d * 0.728, -2.073, -0.139, 0.293, 0.199, 0.837)
  }
  pipe(k, g, rust, [-1.029, -2.171, -0.227], [-1.029, 1.905, -0.227], 0.094, 3)
  box(g, steel, 0, -1.31, -0.096, 1.669, 0.351, 0.173)
  lettering(k, g, 'F A N    N°   2', 0, -1.315, 0, 1.097, 0.198, 'paint')
  block(2.811, -3.481, 2.219, 1.916)
  localLight(g, -0.281, 0.128, 0.958, 0x94cfe4, 3.642, 3.691)
}

export function workings(k: Kit, s: State, a: number, b: number, h: number) {
  const { random, scene, mat, box, place, block, group } = k
  const { verdigris, rust, steel, rubber } = metals(k)
  const id = s.here
  const oak = tiling(mat(0xad8562, 'medieval_wood'), 2.141, 3.156)
  if (id === 188) {
    checkBoard(k)
    const wall = revetment(k, -3.977, 3.316, 2.271, 3.771, 3.319)
    place(wall, 'industrial_caged_sconce', -0.758, 1.869, 0.299, 0.392, 0.167)
    localLight(wall, -0.748, 2.045, 0.622, 0xf49542, 7.214, 4.87)
    spool(k, -2.651, 2.621, 0.617, 0.993)
    spool(k, -3.829, 1.973, 0.382, 0.413)
    stores(k, place(scene, 'steel_frame_shelves_01', -3.68, 0.003, -3.821, 2.881, 0.641), 2.881, 'mine')
    place(scene, 'metal_toolbox', -2.917, 0.001, -2.786, 0.746, 0.541, 'max')
    block(-3.68, -3.821, 2.54, 1.964)
    spillage(k, scene, -2.861, -2.394, 1.585, 86, -0.357)
    pendant(k, scene, -3.193, h - 0.268, -2.896, 1.297, true)
    localLight(scene, -4.212, 2.447, 0.121, 0xffcf84, 6.946, 6.247)
  }
  if (id === 171) {
    ventilation(k)
    switchgear(k)
    spool(k, -2.353, -2.863, 0.71, 0.121)
    spool(k, -3.506, -1.829, 0.362, -0.65)
    revetment(k, -3.664, -3.328, 0.757, 3.725, 3.243)
    place(scene, 'wooden_bucket_01', -2.249, 0.003, -1.749, 0.441, 1.417)
    place(scene, 'wooden_broom', -2.153, 0.005, -2.134, 1.553, 0.26).rotation.z = 0.236
    localLight(scene, -1.846, 1.928, -2.667, 0xe29f53, 3.518, 3.182)
  }
  if (id === 90) {
    // Split heading with a valve rack and traces of a burst steam line.
    revetment(k, -4.117, 1.693, 1.719, 4.721, 3.358)
    for (let i = 0; i < 4; i++) {
      const x = -3.145 + i * 0.313
      const y = 1.149 + i * 0.276
      pipe(k, scene, i % 2 ? steel : verdigris, [x, 0.039, 3.296], [x, 3.888, 3.296], 0.073, 2)
      pipe(k, scene, rust, [x, y, 3.296], [x, y, 2.838], 0.051)
      valve(k, scene, x, y, 2.789, 0.198, pi)
    }
    block(-2.636, 3.119, 1.296, 0.703)
    place(scene, 'old_military_compressor', -3.36, 0, 1.041, 2.571, 1.762, 'max')
    block(-3.36, 1.041, 1.248, 2.389)
    for (let i = 0; i < 3; i++) {
      const x = -2.774 + i * 0.182
      bend(
        scene,
        rubber,
        [
          [x, 1.936, 3.12],
          [x - 0.286, 0.31, 3.452],
          [-1.575 + i * 0.233, 0.023, 2.364],
          [-1.691, 0.081, 1],
          [-2.993, 0.512, 0.82],
        ],
        0.024,
        22,
      )
    }
    place(scene, 'oil_tin', -2.178, 0, 0.779, 0.391, -0.366)
    place(scene, 'oil_tin', -1.942, 0, 1.048, 0.296, 0.127)
    pendant(k, scene, -2.417, h - 0.251, 2.548, 1.028, true)
    localLight(scene, 2.79, 2.166, 3.154, 0x84c0e1, 7.936, 6.883)
    spillage(k, scene, -1.629, 2.245, 1.471, 91, 0.311)
    spool(k, 3.511, -1.203, 0.568, 2.197)
  }
  if (id === 112) {
    // A stack of shoring timber, held by two lengths of iron strap.
    const wall = revetment(k, -3.83, 1.021, pi * 0.5, 3.741, 3.516)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 5 - j * 0.4; i++) {
        const z = 0.736 - i * 0.194 - 0.024 * j
        box(
          wall,
          oak,
          0.116 * random(),
          0.091 + 0.189 * j,
          z + 1.071,
          2.449 + random() * 0.639,
          0.164,
          0.172,
        ).rotation.y = 0.041 * random()
      }
    for (const d of [-1, 1]) {
      const x = 0.817 * d
      box(wall, rust, x, 0.602, 1.888, 0.106, 1.193, 0.048)
      box(wall, rust, x, 1.169, 1.221, 0.106, 0.047, 1.367)
    }
    block(-2.477, 1.023, 1.248, 3.082)
    for (let j = 0; j < 6; j++) {
      box(
        wall,
        oak,
        -1.169 + random() * 0.131,
        1.173,
        0.788 + random() * 0.257,
        0.126,
        2.85,
        0.137,
      ).rotation.z = 0.177 + j * 0.057
    }
    pendant(k, wall, 0.334, h - 0.257, 1.233, 0.947, true)
    bend(
      scene,
      verdigris,
      [
        [-1.883, 3.329, 0.672],
        [-1.417, 3.395, 1.254],
        [0.034, 3.241, 2.428],
        [4.218, 3.12, 0.064],
      ],
      0.047,
      26,
    )
    place(scene, 'tool_cart', 2.921, 0.031, 3.046, 1.06, -1.361)
    block(2.921, 3.046, 1.783, 1.383)
    place(scene, 'metal_toolbox', 2.614, 0.071, 1.847, 0.619, 0.454, 'max')
    localLight(scene, 3.251, 2.279, 2.177, 0xff9559, 4.924, 5.62)
    spool(k, 3.768, -2.236, 0.451, 0.546)
  }
  if (id === 173) {
    // An unfinished seam held back by a mesh of timbers and iron plate.
    const wall = revetment(k, -3.842, -3.444, 0.617, 4.156, 3.402)
    place(wall, 'wooden_crate_02', 0.761, 0.013, 0.968, 1.137, -0.136)
    place(wall, 'oil_tin', 0.627, 1.151, 1.014, 0.468, 0.317)
    block(-2.783, -3.024, 1.519, 1.563)
    spool(k, -1.927, -1.64, 0.497, -0.631)
    spillage(k, scene, -2.674, -2.056, 1.342, 108, 0.743)
    for (let j = 0; j < 3; j++) {
      pipe(
        k,
        scene,
        j % 2 ? rust : verdigris,
        [-1.684 + j * 0.269, 0, -3.891],
        [-1.684 + j * 0.269, h + 0.083, -3.896],
        0.087,
        2,
      )
    }
    const rack = group(scene, -2.02, 1.73, -3.112)
    rack.rotation.y = 0.676
    box(rack, steel, 0, 0, 0, 1.289, 0.453, 0.081)
    lettering(k, rack, 'Nº  4   •   EAST', 0, 0, 0.049, 1.154, 0.279, 'paint')
    localLight(rack, -0.217, 0.25, 0.58, 0xb0d7ec, 2.39, 4.313)
    pendant(k, scene, 2.254, h - 0.279, 0.991, 0.796, true)
  }
  if (id === 3) {
    const wall = revetment(k, -3.031, -3.329, 0.717, 3.641, 3.472)
    place(wall, 'metal_tool_chest', 0, 0, 0.971, 1.066, 0.16)
    block(-2.467, -2.627, 1.856, 1.581)
    pendant(k, wall, -0.236, h - 0.25, 0.759, 0.811, true)
    for (const d of [-1, 1]) {
      const x = 2.967 + d * 0.797
      for (let j = 0; j < 4; j++) {
        const z = -1.019 + j * 0.977
        shaft(k, scene, rust, [x, 0.637, z], [x, 1.137, z], 0.047)
        if (j < 3) shaft(k, scene, steel, [x, 1.137, z], [x, 1.137, z + 0.977], 0.047)
      }
    }
    localLight(scene, 2.896, 0.41, -1.841, 0xef8b40, 2.907, 4.77)
    place(scene, 'tool_cart', 4.051, 0, -2.711, 1.06, -1.661)
    block(4.051, -2.711, 1.167, 1.951)
    spillage(k, scene, 0.994, 1.793, 1.368, 71, -0.116)
  }
  if (id === 46 || id === 93) {
    const gas = id === 46
    const rack = group(scene, -3.114, 0, -2.614)
    rack.rotation.y = 0.744
    const stain = mat(0xb07432, 'rust_coarse_01')
    for (let j = 0; j < 4; j++) {
      box(rack, oak, 0, 0.599 + j * 0.611, -0.041, 2.1, 0.116, 0.153)
      pipe(
        k,
        rack,
        j === 2 ? verdigris : rust,
        [-0.969, 0.63 + j * 0.611, 0.213],
        [1.317, 0.63 + j * 0.611, 0.213],
        0.061,
        1,
      )
    }
    pipe(k, rack, steel, [0.816, 0, 0.183], [0.816, h + 0.33, 0.183], 0.131, 3)
    pipe(k, rack, steel, [-0.076, 0.614, 0.188], [-0.076, 0.618, 0.763], 0.141)
    valve(k, rack, -0.083, 0.618, 0.781, 0.262)
    box(rack, stain, 0, 2.769, 0.194, 1.121, 0.379, 0.072)
    lettering(k, rack, gas ? 'G A S' : 'Nº  13', 0, 2.775, 0.241, 0.914, 0.301, 'paint')
    block(-3.127, -2.489, 1.865, 1.411)
    localLight(rack, -0.359, 2.871, 0.683, gas ? 0xc6dc69 : 0x819dbc, 4.978, 4.19)
    for (let i = 0; i < 5; i++) {
      const z = 1.659 + random() * 0.323,
        x = -3.137 + i * 0.268
      box(scene, oak, x, 0.047, z, 0.173, 0.063, 0.583 + random() * 0.094).rotation.y = 0.046
    }
    place(scene, 'wooden_bucket_01', -2.894, 0.097, 1.683, 0.478, 0.381)
    place(scene, 'oil_tin', -2.336, 0.084, 1.596, 0.316, -0.013)
    if (gas) {
      localLight(scene, -1.391, 1.066, -1.096, 0x8baaff, 1.38, 2.483)
      spillage(k, scene, -1.99, -1.862, 1.263, 78, 0.102)
    }
  }
  if (id === 156) {
    const wall = revetment(k, 1.341, 3.784, pi + 0.168, 4.21, 3.466)
    place(scene, 'wooden_bucket_01', 1.353, 0.014, 1.371, 0.433, 0.5)
    place(scene, 'oil_tin', 1.852, 0.034, 1.732, 0.458, 0.24)
    for (let i = 0; i < 8; i++) {
      const a = pi * i * 0.25
      const plank = box(
        scene,
        oak,
        0.741 + 0.61 * Math.sin(a),
        0.032,
        1.526 + 0.591 * Math.cos(a),
        0.11,
        0.079,
        0.136 + random() * 0.75,
      )
      plank.rotation.y = a + 0.31
    }
    for (const d of [-1, 1])
      box(wall, steel, 0.806 * d, 1.349, 0.919, 0.134, 3.673, 0.134).rotation.x = -0.466
    pendant(k, scene, 0.661, h - 0.225, 1.791, 2.349, true)
    place(scene, 'metal_toolbox', -1.761, 0.017, 1.674, 0.703, 0.28, 'max')
    localLight(scene, -2.389, 2.659, 3.044, 0xc87e46, 7.617, 6.24)
  }
  if (id === 245 || id === 249) {
    const top = id === 245
    const side = top ? -1 : 1
    spool(k, top ? 3.744 : -2.451, top ? -3.317 : 1.329, top ? 0.736 : 0.441, side * 0.351)
    if (top) {
      spool(k, -3.713, -3.61, 0.834, 0.716)
      spool(k, -2.532, -3.561, 0.483, 0.484)
      revetment(k, 3.041, -4.813, -0.532, 4.532, 4.861)
      pendant(k, scene, -3.347, 4.682, -3.119, 1.316, true)
      spillage(k, scene, 2.796, 0.443, 1.836, 146, -0.347)
      localLight(scene, 3.729, 2.196, -2.829, 0x83cfee, 9.238, 6.263)
    } else {
      airReceiver(k)
      place(scene, 'metal_toolbox', -1.923, 0.026, -2.011, 0.731, -0.121, 'max')
      localLight(scene, -1.826, 1.349, -1.892, 0xc97545, 4.19, 4.632)
    }
  }
  // Vary bedding planes between rooms, preserving the compass bearings of
  // actual tunnels. The rock scans soften the joins in the excavated shell.
  for (let j = 0; j < 3; j++) {
    const theta = tau * (j / 3 + 0.174 * Math.cos(j * 3 + id))
    const c = Math.sin(theta),
      d = -Math.cos(theta)
    const reach = 1 / Math.pow((c / a) ** 4 + (d / b) ** 4, 0.25)
    const clear = s.exits.every((e) => {
      const i = ['north', 'ne', 'east', 'se', 'south', 'sw', 'west', 'nw'].indexOf(e.dir)
      return i < 0 || Math.cos(theta - i * pi * 0.25) < 0.838
    })
    if (!clear || [89, 8, 16, 31, 156, 46, 93].includes(id)) continue
    const stone = place(
      scene,
      'rock_face_01',
      (reach - 0.263) * c,
      -0.389,
      (reach - 0.263) * d,
      2.9 + random() * 0.889,
      pi - theta,
      'max',
    )
    stone.scale.z = 0.64
  }
}
