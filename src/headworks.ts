import * as T from 'three'
import { type Sluice, gateTravel } from './sluice'
import { type Kit, bend, eased, ember, hoop, localLight, seeded, shaft, tiling, turn } from './craft'
import { metals, pipe, gauge, pendant, tubing } from './foundry'
import { damPrint } from './print'
import { turbineHall } from './turbine'
import { lettering, splatter } from './inscription'
import { arcade } from './undercroft'
import { plunge } from './plunge'
import { canopy } from './foliage'
import type { State } from './world'

const pi = Math.PI
export const crestHeight = 17.684

function concrete(k: Kit) {
  const aged = tiling(k.mat(0xe4e3d6, 'cracked_concrete_wall'), 5.35, 5.24, 'erosion')
  const moss = tiling(k.mat(0x91b7a4, 'wet_mossy_concrete_wall'), 4.674, 4.86, 'erosion')
  const wall = tiling(k.mat(0xdbcdb6, 'concrete_wall_005'), 6.536, 6.57, 'erosion')
  const quoins = tiling(k.mat(0xb8afa2, 'seaworn_stone_tiles'), 2.66, 2.442, 'erosion')
  return { aged, moss, wall, quoins }
}

function finial(k: Kit, p: T.Group, x: number, y: number, z: number, lit = false) {
  const { mesh, group, mat, box, orb, cyl } = k
  const { verdigris, rust } = metals(k)
  const base = group(p, x, y, z)
  turn(base, verdigris, 0, 0, 0, [
    [0.173, 0],
    [0.183, 0.036],
    [0.139, 0.048],
    [0.094, 0.139],
    [0.089, 0.251],
    [0.166, 0.264],
    [0.159, 0.306],
    [0, 0.318],
  ])
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    box(base, rust, 0.147 * Math.sin(a), 0.512, 0.147 * Math.cos(a), 0.017, 0.455, 0.018)
  }
  mesh(base, cyl, lit ? ember(0xffcc7c, 7.296) : mat(0x725936), 0, 0.499, 0, 0.276, 0.384, 0.276)
  turn(base, verdigris, 0, 0.694, 0, [
    [0, 0],
    [0.211, 0],
    [0.189, 0.046],
    [0.139, 0.052],
    [0.096, 0.13],
    [0, 0.184],
  ])
  mesh(base, orb, verdigris, 0, 0.893, 0, 0.091, 0.134, 0.106)
  if (lit) localLight(base, 0, 0.501, 0.317, 0xffaf5c, 5.18)
}

// Open north entrance seen from the crown. The same posters, teal paint
// and brass rails continue through the tower into the waiting room.
function vestibule(k: Kit, g: T.Group) {
  const { group, mesh, box, mat, cyl, orb } = k
  const paint = tiling(mat(0xa1b3a4, 'blue_plaster_weathered'), 2.614)
  const brick = tiling(mat(0x989e9b, 'brick_wall_005'), 2.869)
  const { steel, copper, rubber, verdigris } = metals(k)
  const p = group(g, 0, 0.029, 2.672, k.stock ? 'north' : 0)
  for (const d of [-1, 1]) {
    box(p, brick, d * 1.443, 1.877, -0.867, 0.22, 3.754, 2.148)
    for (let i = 0; i < 3; i++) box(p, verdigris, d * 1.308, 0.14 + i * 1.592, -0.891, 0.093, 0.087, 2.154)
    box(p, paint, d * 2.338, 1.847, -1.891, 1.949, 3.756, 0.17)
    box(p, brick, d * 2.996, 1.831, -3.748, 0.358, 3.968, 4.326)
  }
  box(p, brick, 0, 1.861, -5.687, 6.311, 3.912, 0.337)
  box(p, paint, 0, 0.823, -5.481, 5.906, 1.636, 0.121)
  box(p, steel, 0, 1.653, -5.419, 5.957, 0.043, 0.142)
  box(p, steel, 0, 3.721, -2.571, 6.023, 0.283, 6.283)
  box(p, steel, 0, 0.008, 0.171, 2.662, 0.038, 0.216)
  const board = group(p, -0.696, 1.937, -5.341)
  box(board, verdigris, 0, 0, 0, 2.292, 1.538, 0.132)
  damPrint(k, board, -0.443, 0, 0.079, 0.852, 1.241)
  damPrint(k, board, 0.533, 0, 0.079, 0.588, 0.896, 'schedule')
  const desk = group(p, -1.157, 0.019, -4.641)
  box(desk, verdigris, 0, 0.488, 0, 2.631, 0.974, 1.241)
  box(desk, copper, 0, 0.997, 0, 2.663, 0.055, 1.284)
  lettering(k, desk, 'TOURS', 0, 0.576, 0.64, 1.263, 0.261, 'gold')
  for (let j = -1; j <= 1; j++) {
    const x = 0.142 + 1.123 * j
    for (const [r, h, y] of [
      [0.282, 0.044, 0.026],
      [0.061, 0.984, 0.53],
      [0.142, 0.107, 1.061],
    ])
      mesh(p, cyl, copper, x, y, -3.138, r, h, r)
    mesh(p, orb, copper, x, 1.169, -3.136, 0.131, 0.147, 0.131)
    if (j < 1)
      bend(
        p,
        rubber,
        [
          [x, 1.117, -3.128],
          [x + 0.571, 0.738, -3.129],
          [x + 1.123, 1.117, -3.13],
        ],
        0.047,
      )
  }
  pendant(k, p, 0.446, 3.576, -3.892, 0.441, true)
  localLight(p, -0.639, 2.04, -0.646, 0xe4b686, 4.71, 5.43)
}

function tower(k: Kit, g: T.Group, entry: boolean, above: boolean) {
  const open = entry && above
  const { mat, box, mesh, cyl, orb } = k
  const { wall, moss, aged, quoins } = concrete(k)
  const { rust, steel, verdigris, copper } = metals(k)
  box(g, moss, 0, -10.7, 0, 6.734, 21.435, 12.4)
  if (open) {
    for (const d of [-1, 1]) {
      box(g, aged, d * 2.277, 2.944, 2.181, 1.886, 5.919, 0.497)
      box(g, aged, d * 3.027, 2.944, -0.827, 0.382, 5.919, 6.009)
    }
    box(g, aged, 0, 4.779, -0.699, 6.433, 2.269, 6.257)
    box(g, aged, 0, 2.944, -3.527, 6.434, 5.919, 0.601)
    vestibule(k, g)
  } else if (above) {
    // Recess the machinery behind the two banks of wired glass.
    box(g, aged, 0, 2.944, -2.143, 6.434, 5.919, 3.369)
    box(g, aged, 0, 5.132, 0.991, 6.434, 1.556, 2.891)
  } else box(g, aged, 0, 2.944, -0.699, 6.434, 5.919, 6.257)
  box(g, wall, 0, 7.421, -0.699, 6.089, 3.32, 6.018)
  for (const z of [-3.962, 2.447]) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.121
      const lights = mat(0x283637)
      box(g, lights, x, 7.241, z, 0.81, 2.347, 0.176)
      for (let j = -2; j <= 2; j++) box(g, verdigris, x, 7.19 + j * 0.391, z, 0.907, 0.057, 0.219)
      box(g, rust, x, 7.194, z, 0.076, 2.343, 0.236)
    }
    for (let d of [-1, 1]) {
      box(g, wall, d * 3.079, 4.524, z, 0.856, 9.14, 0.799)
      box(g, quoins, d * 3.089, 1.171, z, 1.07, 2.342, 1.028)
      for (let i = -1; i <= 1; i++)
        box(g, moss, d * 3.086 + i * 0.196, 5.446, z + Math.sign(z) * 0.426, 0.084, 5.752, 0.126)
      box(g, aged, d * 3.086, 8.595, z, 0.967, 0.362, 0.968)
      finial(k, g, d * 3.067, 9.764, z)
    }
  }
  for (let z = -2.571; z < 1.294; z += 1.11) {
    for (const d of [-1, 1]) {
      box(g, mat(0x17272c), d * 3.062, 7.342, z, 0.164, 2.511, 0.863)
      for (let j = -1; j <= 1; j++) box(g, rust, d * 3.249, 7.347 + j * 0.611, z, 0.222, 0.11, 1.01)
    }
  }
  for (const [h, w] of [
    [5.622, 7.226],
    [5.889, 6.956],
    [8.798, 6.547],
    [9.069, 7.644],
    [9.311, 7.885],
    [9.497, 7.413],
  ])
    box(g, h > 9.2 ? verdigris : wall, 0, h, -0.726, w, 0.285, w + 0.32)
  if (entry) {
    const door = k.group(g, 0, 0.006, 2.71)
    arcade(k, door, moss, quoins, 0, 2.144, 0.173, 1.341, 3.904, 0.544, 0.381)
    if (!open) {
      box(door, mat(0x0b171c), 0, 1.398, -0.016, 2.794, 2.84, 0.144)
      mesh(door, cyl, mat(0x0b171c), 0, 2.139, 0.031, 2.776, 0.16, 2.776).rotation.x = pi * 0.5
    }
    for (const d of [-1, 1]) {
      const leaf = k.group(door, d * 1.289, 0, 0.14)
      leaf.rotation.y = d * 1.27
      box(leaf, verdigris, -0.57 * d, 1.133, 0, 1.163, 2.267, 0.136)
      for (const h of [0.419, 1.219, 1.891]) box(leaf, rust, -0.571 * d, h, 0.084, 0.991, 0.491, 0.044)
      mesh(leaf, orb, copper, -1.048 * d, 1.083, 0.169, 0.151, 0.121, 0.147)
    }
    for (let t = -4; t <= 4; t++) {
      const x = t * 0.278,
        h = Math.sqrt(1.704 - x * x)
      box(door, steel, x, 2.176 + h * 0.5, 0.18, 0.032, h, 0.036)
    }
    box(door, steel, 0, 2.18, 0.182, 2.68, 0.077, 0.081)
    lettering(k, door, 'FLOOD CONTROL', 0, 4.869, 0.031, 4.87, 0.641, 'cut')
    lettering(k, door, 'DAM    No. 3', 0, 4.223, 0.023, 3.17, 0.537, 'cut')
    for (const d of [-1, 1]) {
      box(door, quoins, d * 2.207, 0.654, 0.021, 0.614, 1.336, 0.674)
      finial(k, door, d * 2.207, 1.304, 0.029, true)
    }
  } else if (above) {
    turbineHall(k, k.group(g, 0, 0, 2.436), false)
  } else {
    box(g, verdigris, 0, 3.191, 2.434, 4.661, 3.715, 0.15)
    for (let u = -4; u <= 4; u++)
      for (let v = -2; v <= 2; v++)
        box(g, mat(0x32403f), u * 0.454, 3.289 + v * 0.641, 2.533, 0.394, 0.582, 0.074)
    pipe(k, g, rust, [-2.519, 0.17, 2.791], [-2.519, 5.413, 2.791], 0.127, 4)
  }
}

export function guardrail(k: Kit, p: T.Object3D, x: number, y: number, z: number, length: number, yaw = 0) {
  const { mesh, group, box, cyl, orb } = k
  const { rust, verdigris, copper, steel } = metals(k)
  const rail = group(p, x, y, z)
  rail.rotation.y = yaw
  const n = Math.ceil(length / 1.873)
  for (let j = 0; j <= n; j++) {
    const u = length * (j / n - 0.5)
    tubing(k, mesh(rail, cyl, rust, u, 0.541, 0, 0.079, 1.096, 0.079))
    box(rail, verdigris, u, 0.041, 0, 0.217, 0.074, 0.207)
    for (let d of [-1, 1]) mesh(rail, orb, copper, u + d * 0.069, 0.081, 0.061, 0.022, 0.017, 0.022)
    for (let h of [0.488, 1.04]) mesh(rail, cyl, verdigris, u, h, 0, 0.109, 0.113, 0.108)
    if (k.lightField.room === 178) {
      mesh(rail, orb, verdigris, u, 1.093, 0, 0.103, 0.054, 0.103)
      mesh(rail, cyl, copper, u, 1.12, 0, 0.049, 0.019, 0.049)
      for (const h of [0.476, 1.037]) mesh(rail, orb, steel, u, h, 0.049, 0.034, 0.037, 0.023)
    }
  }
  for (const h of [0.488, 1.04])
    tubing(k, mesh(rail, cyl, rust, 0, h, 0, 0.069, length + 0.044, 0.069)).rotation.z = pi * 0.5
  return rail
}

// The downstream sightline from the folded boat. Mount the deck on the
// same datum when viewed from the switch mechanism at the crown of the dam.
export function dam(k: Kit, p: T.Group, s: State, above = false) {
  const { group, box, mesh, mat, orb } = k
  const { aged, wall, quoins, moss } = concrete(k)
  const { steel, rust, verdigris } = metals(k)
  const h = crestHeight
  const span = 6.031
  const backdrop = mat(0x111616)
  box(p, moss, 0, 6.129, -0.736, 45.19, 22.923, 7.238)
  const leaves = canopy(k, p)
  for (let j = -2; j <= 2; j++) {
    const x = j * span
    const gate = group(p, x, -0.114, 3.641)
    arcade(k, gate, aged, quoins, 0, 5.522, 0.639, 2.291, h - 1.86, 1.212, 0.726)
    box(gate, backdrop, 0, 2.838, -0.06, 5.284, 10.12, 0.346)
    for (const d of [-1, 1]) {
      const slot = group(gate, 2.171 * d, 0, 0.596)
      box(slot, rust, 0, 4.576, 0.051, 0.192, 9.425, 0.199)
      for (let v = 1; v <= 12; v++) {
        box(slot, steel, 0, v * 0.668, 0.119, 0.247, 0.136, 0.287)
        mesh(slot, orb, rust, 0, v * 0.668, 0.257, 0.061, 0.069, 0.042)
      }
    }
    const slide = group(gate, 0, s.gatesOpen ? gateTravel : 0, 0.716)
    for (let i = 0; i <= 15; i++) {
      box(slide, i % 4 ? verdigris : rust, 0, i * 0.484, 0, 4.328, 0.452, 0.224)
      box(slide, steel, 0, i * 0.484 + 0.241, 0.231, 4.277, 0.064, 0.148)
    }
    for (const d of [-1, 1]) {
      box(slide, rust, 1.387 * d, 3.572, 0.249, 0.193, 7.41, 0.176)
      const edge = group(gate, d * 2.996, 0, 1.37)
      box(edge, wall, 0, 7.573, 0, 1.077, 15.631, 1.767)
      box(edge, moss, 0, 5.041, 1.109, 1.079, 11.417, 2.442).rotation.x = -0.316
      for (const y of [2.341, 7.51, 7.868, 12.764]) box(edge, quoins, 0, y, 0, 1.329, 0.371, 2.041)
      for (let t = -1; t <= 1; t++) box(edge, quoins, 0.247 * t, 10.26, 0.914, 0.126, 4.872, 0.132)
    }
    const gallery = group(gate, 0, 10.612, 1.436)
    for (let n = -1; n <= 1; n++) {
      const light = mat(n === 0 ? 0x141a19 : 0x1b2927)
      box(gallery, light, n * 1.296, 0, 0, 1.007, 2.291, 0.05)
      for (let v = 0; v < 5; v++)
        box(gallery, rust, n * 1.296, v * 0.46 - 0.923, 0.077, 1.048, 0.142, 0.12).rotation.x = 0.44
      for (let v of [-1, 1]) box(gallery, quoins, n * 1.296, 1.18 * v, 0.012, 1.186, 0.171, 0.151)
    }
    box(gate, quoins, 0, 8.71, 1.282, 6.031, 0.291, 1.849)
    guardrail(k, gate, 0, 8.854, 2.083, 6.028)
    // Switching a sluice creates thousands of random droplets. Do not
    // move the cliff, the crane or even a rivet when that happens.
    const flow = s.gatesOpen
      ? plunge(seeded(k, 4206 + j), gate, 0, -0.125, 0.923, 4.54, 4.116, 5.771)
      : undefined
    const spill =
      !s.gatesOpen && !s.lowTide && Math.abs(j) === 2
        ? plunge(seeded(k, 6391 + j), gate, 0, -0.118, 1.282, 4.69, 17.978, 5.464)
        : undefined
    const sluice: Sluice | undefined = above ? k.scene.userData.sluice : undefined
    if (sluice) {
      // Temporary sheets keep a separate seed so the crest and its forests
      // have identical geometry on arrival and after a control change.
      const jet = flow ?? plunge(seeded(k, 4206 + j), gate, 0, -0.125, 0.923, 4.54, 4.116, 5.771)
      slide.userData.movable = true
      sluice.drive.push(({ gate }) => {
        slide.position.y = gate * gateTravel
        jet.visible = gate > 0.004
        jet.scale.y = Math.max(0.004, gate)
        jet.scale.z = Math.max(0.024, Math.sqrt(gate))
        if (spill) {
          spill.visible = gate < 0.18
          spill.scale.y = Math.max(0.001, 1 - gate / 0.18)
        }
      })
    }
    for (let n = 0; n < 4; n++) {
      const u = x - 2.242 + n * 1.247
      for (let v = 0; v < 5; v++)
        leaves.spray(
          [u, h - 0.752, 5.085],
          [u + 0.516 * k.random() - 0.314, h - 0.996 - 1.719 * k.random(), 5.629],
          0.613,
          k.random() - 0.5,
          1.834,
        )
    }
  }
  leaves.finish()
  for (const d of [-1, 1]) {
    {
      const u = group(p, 18.347 * d, h, -0.421)
      u.rotation.y = -d * pi * 0.5
      if (above) u.position.x = d * 13.742
      tower(k, u, d === 1, above)
    }
    box(p, moss, 22.147 * d, 7.067, 0.621, 12.474, 20.493, 10.713)
  }
  for (const [y, l, d] of [
    [13.271, 0.513, 10.623],
    [15.81, 3.283, 9.942],
    [17.295, 0.389, 10.539],
  ]) {
    box(p, y < 14 ? wall : aged, 0, y, 0, 34.129, l, d)
  }
  box(p, quoins, 0, 14.919, 5.306, 20.741, 2.422, 0.331)
  // The buttresses project through the frieze. Lay the lettering out in
  // the clear stone between them so no stroke disappears behind a pier.
  for (const [j, text] of ['FLOOD', 'CONTROL', 'DAM No. 3'].entries())
    lettering(k, p, text, (j - 1) * span, 14.924, 5.499, 4.977, 1.519, 'cut')
  const deck = tiling(mat(0xc7c4b1, 'concrete_floor_damaged_01'), 3.84, 4.42, above ? 'polish' : 'wear')
  deck.roughness = 0.747
  box(p, deck, 0, h - 0.208, 0, 37.267, 0.416, 9.813)
  for (const d of [-1, 1]) {
    for (const q of [-1, 1]) {
      const rail = group(p, d * 8.327, h, q * 4.702)
      box(rail, quoins, 0, 0.139, 0, 13.617, 0.294, 0.351)
      guardrail(k, rail, 0, 0.289, 0, 13.479)
      for (let j = -1; j <= 1; j++) {
        box(rail, aged, j * 5.767, 0.639, 0, 0.577, 1.283, 0.596)
        if (j === 0) finial(k, rail, 0, 1.293, 0, above)
      }
    }
  }
}

export function panel(k: Kit, s: State) {
  const { group, scene, mat, mesh, box, orb, cyl, block } = k
  const { rust, steel, copper, verdigris } = metals(k)
  const { wall, quoins } = concrete(k)
  const color = mat(0x457575, 'rusty_painted_metal').clone()
  color.metalness = 0.216
  color.roughness = 0.368
  const panel = group(scene, 1.373, 0, -2.872, 9)
  panel.rotation.y = -0.334
  const bolt = group(panel, 0, 1.214, 0.181, 210)
  bolt.rotation.z = s.gatesOpen ? -0.978 : 0.086
  const sluice: Sluice | undefined = scene.userData.sluice
  sluice?.drive.push(({ angle }) => {
    bolt.rotation.z = angle
  })
  const bubble = group(panel, 0, 1.768, 0.188, 200)
  const lamp = s.gateReady ? ember(0x3bff66, 3.94) : mat(0x0b4824)
  const bulb = mesh(bubble, orb, lamp, 0, 0, 0, 0.258, 0.247, 0.231)
  for (const h of [0, 0.031]) hoop(bubble, copper, 0, 0, h, 0.129 - h * 0.39, 0.016, 35)
  if (s.gateReady) localLight(bubble, 0, 0, 0.148, 0x39ff68, 1.707, 1.973).userData.portable = true
  else {
    bulb.material = mat(0x0e4a31)
    const glass = bulb.material as T.MeshStandardMaterial
    glass.roughness = 0.117
    glass.metalness = 0.36
  }
  mesh(bolt, cyl, rust, 0, 0, 0.037, 0.546, 0.132, 0.546).rotation.x = pi * 0.5
  mesh(bolt, cyl, steel, 0, 0, 0.096, 0.466, 0.082, 0.466).rotation.x = pi * 0.5
  for (let i = 0; i < 8; i++) {
    const a = pi * 0.25 * i
    mesh(
      bolt,
      new T.CylinderGeometry(0.026, 0.026, 0.044, 6),
      copper,
      0.201 * Math.sin(a),
      0.201 * Math.cos(a),
      0.141,
      1,
      1,
      1,
    ).rotation.x = pi * 0.5
  }
  mesh(bolt, cyl, verdigris, 0, 0, 0.174, 0.286, 0.156, 0.286).rotation.x = pi * 0.5
  mesh(bolt, new T.CylinderGeometry(0.164, 0.176, 0.129, 6), copper, 0, 0, 0.288, 1, 1, 1).rotation.set(
    pi * 0.5,
    0.14,
    0,
  )
  box(bolt, steel, 0, 0.071, 0.356, 0.037, 0.134, 0.009)
  eased(panel, color, 0, 1.44, -0.151, 1.781, 1.643, 0.557, 0.072)
  box(panel, verdigris, 0, 1.414, 0.137, 1.652, 1.537, 0.074)
  for (let d of [-1, 1]) {
    box(panel, rust, d * 0.43, 0.337, -0.019, 0.322, 0.656, 0.37)
    box(panel, wall, d * 0.521, 0.168, -0.029, 0.764, 0.345, 0.911)
    box(panel, quoins, d * 0.522, 0.332, -0.028, 0.859, 0.107, 0.994)
    const { needle } = gauge(k, panel, 0.53 * d, 1.681, 0.186, 0.189, d * (s.gatesOpen ? 0.84 : -0.53), 'psi')
    if (sluice) {
      needle.userData.movable = true
      sluice.drive.push(({ pressure }) => {
        needle.rotation.z = d * (-0.53 + 1.37 * pressure)
      })
    }
    for (const y of [0.76, 1.99]) {
      mesh(panel, cyl, copper, d * 0.749, y, 0.181, 0.039, 0.039, 0.039).rotation.x = pi * 0.5
      box(panel, rust, d * 0.881, y, -0.037, 0.089, 0.189, 0.143)
    }
    bend(
      panel,
      rust,
      [
        [d * 0.632, 0.703, -0.151],
        [d * 0.667, 0.638, -0.152],
        [d * 0.886, 0.391, -0.166],
        [d * 1.618, 0.179, -0.182],
        [d * 1.762, 0.143, -0.182],
        [d * 1.842, 0.084, -0.184],
        [d * 1.854, -0.049, -0.184],
      ],
      0.057,
    )
    box(panel, steel, d * 1.823, 0.032, -0.181, 0.317, 0.082, 0.291)
    mesh(panel, cyl, copper, d * 1.841, 0.084, -0.184, 0.193, 0.069, 0.182)
    for (const q of [-1, 1]) mesh(panel, cyl, rust, d * 1.719, 0.075, -0.183 + 0.102 * q, 0.043, 0.029, 0.043)
    lettering(k, panel, d === -1 ? 'OPEN' : 'CLOSE', d * 0.499, 1.144, 0.183, 0.343, 0.101, 'paint')
    shaft(k, panel, copper, [d * 0.392, 1.237, 0.193], [d * 0.581, 1.291, 0.192], 0.021)
    for (let j = -1; j <= 1; j++) box(panel, steel, d * 0.511, 0.886 + j * 0.043, 0.179, 0.323, 0.018, 0.034)
  }
  lettering(k, panel, 'SLUICE GATES', 0, 2.061, 0.182, 1.18, 0.139, 'paint')
  lettering(k, panel, 'F.C.D.     III', 0, 0.782, 0.189, 0.416, 0.098, 'gold')
  splatter(k, panel, 0.583, 1.362, 0.188, 0.449, 0.301, '#542c15', true)
  block(1.381, -2.882, 2.094, 0.853)
  scene.userData.bolt = bolt
}
