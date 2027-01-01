import * as T from 'three'
import { type Kit, bend, eased, hoop, localLight, tiling } from './craft'

const pi = Math.PI

// A 15.5 mm clearance under the rug rules out a surface-mounted pull.
// Cut a pocket through the middle board, line it in iron and hang the
// ring flat inside it. All coordinates here are relative to the hinge.
function recessedPull(k: Kit, lid: T.Group, oak: T.Material, iron: T.Material, bronze: T.Material) {
  const { box, mesh, orb } = k
  const base = k.mat(0x241d17)
  const recess = k.mat(0x504134, 'rust_coarse_01')
  eased(lid, oak, 0, -0.033, 0.707, 0.225, 0.067, 1.391, 0.004)
  eased(lid, oak, 0, -0.033, 1.8275, 0.225, 0.067, 0.17, 0.004)
  box(lid, oak, 0, -0.0545, 1.5725, 0.225, 0.021, 0.346)
  box(lid, base, 0, -0.041, 1.5725, 0.231, 0.009, 0.344)
  for (const d of [-1, 1]) {
    box(lid, recess, 0.106 * d, -0.019, 1.5725, 0.017, 0.04, 0.343)
    box(lid, recess, 0, -0.02, 1.5725 + d * 0.15, 0.219, 0.041, 0.046)
    eased(lid, iron, 0.119 * d, 0.002, 1.5725, 0.044, 0.006, 0.256, 0.002)
    eased(lid, iron, 0, 0.002, 1.5725 + d * 0.156, 0.282, 0.006, 0.056, 0.002)
    for (const s of [-1, 1]) {
      const x = d * 0.114,
        z = 1.5725 + s * 0.156
      mesh(lid, orb, bronze, x, 0.005, z, 0.021, 0.008, 0.021)
      box(lid, base, x, 0.0088, z, 0.012, 0.001, 0.002).rotation.y = s * d * 0.53
    }
  }
  bend(
    lid,
    iron,
    [
      [-0.034, -0.035, 1.656],
      [-0.029, -0.005, 1.649],
      [0.029, -0.005, 1.649],
      [0.034, -0.035, 1.656],
    ],
    0.009,
  )
  const ring = hoop(lid, bronze, 0, -0.019, 1.572, 0.077, 0.011, 48)
  ring.rotation.x = -pi * 0.5 + 0.046
}

// Both sides share the same rim, lid and descending flight. In the cellar
// the pivot lines up with the hole between the floor beams.
export function hatch(k: Kit, g: T.Group, view: 'living room' | 'cellar' | 'kitchen', open: boolean) {
  const { mat, box, mesh, group, cyl, orb, block } = k
  const oak = mat(0xdbac7b, 'medieval_wood')
  const strap = mat(0x897763, 'rust_coarse_01')
  const bronze = mat(0xbf8739)
  const ends = mat(0x8b734d, 'dark_wood')
  const edge = tiling(mat(0xb99873, 'weathered_planks'), 2.177)
  const iron = mat(0x392d23)
  const felt = new T.MeshLambertMaterial({ color: 0x31241a })
  const lid = group(g, 0, 0.002, -0.966)
  lid.userData = { hinge: 'x', angle: -2.947 }
  lid.rotation.x = open ? lid.userData.angle : 0
  for (const d of [-1, 1]) {
    // A stepped jamb overlaps the closed leaf on all four sides. The
    // reveal stays dark even at a glancing angle over the floorboards.
    box(g, ends, d * 0.859, -0.084, 0, 0.096, 0.172, 2.121)
    box(g, ends, 0, -0.085, d * 1.015, 1.711, 0.173, 0.111)
    box(g, ends, d * 0.7895, -0.104, 0, 0.117, 0.07, 2.021)
    box(g, ends, 0, -0.106, d * 0.953, 1.463, 0.072, 0.133)
    // The lining covers the vertical cut ends inside the narrow joint.
    box(g, felt, d * 0.8055, -0.034, 0, 0.012, 0.066, 1.919)
    for (let i = 0; i < 3; i++) {
      mesh(g, cyl, strap, d * 0.546 + 0.061 * (i - 1), 0.002, -0.966, 0.021, 0.058, 0.021).rotation.z =
        pi * 0.5
      mesh(lid, cyl, iron, d * 0.546, 0.004, 0.196 + i * 0.592, 0.033, 0.012, 0.033)
    }
    eased(lid, iron, d * 0.546, 0.002, 0.94, 0.084, 0.006, 1.873, 0.002)
    for (let i = 0; i < 10; i++)
      mesh(lid, orb, i % 4 ? strap : bronze, d * 0.546, 0.005, 0.132 + i * 0.182, 0.031, 0.009, 0.032)
    box(lid, ends, 0, -0.093, 0.962 + d * 0.666, 1.426, 0.091, 0.148)
    for (const end of [-1, 1]) {
      box(lid, strap, d * 0.546, -0.143, 0.962 + end * 0.666, 0.164, 0.014, 0.152)
      mesh(lid, orb, iron, d * 0.546, -0.153, 0.962 + end * 0.666, 0.055, 0.021, 0.053)
    }
  }
  box(g, felt, 0, -0.035, 0.956, 1.6, 0.066, 0.012)
  box(g, felt, 0, -0.035, -0.96, 1.6, 0.066, 0.006)
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue
    const plank = eased(lid, oak, i * 0.228, -0.033, 0.962, 0.225, 0.067, 1.901, 0.005)
    if (i % 2) plank.rotation.y = pi
  }
  // Tongues inside the oak close the 3 mm seams without covering either face.
  box(lid, ends, 0, -0.057, 0.962, 1.58, 0.006, 1.886)
  box(lid, ends, 0, -0.124, 0.964, 0.123, 0.062, 1.728).rotation.y = 0.887
  recessedPull(k, lid, oak, iron, bronze)
  if (view === 'cellar' || (view === 'kitchen' && !open)) return
  // The next story state arrives before the hinge finishes closing.
  // Keep the stairs behind it, with a travel target only while open.
  const hole = group(g, 0, 0, 0, view === 'living room' && open ? 177 : 0)
  const stone = tiling(mat(0x75655b, 'castle_brick_07'), 2.355)
  const well = mat(0x0a0a07)
  for (const d of [-1, 1]) {
    box(hole, stone, d * 0.938, -1.983, 0.043, 0.219, 3.924, 2.219)
    box(hole, stone, 0, -1.981, d * 1.127, 1.84, 3.934, 0.228)
    box(hole, edge, 0.644 * d, -1.164, 0.136, 0.094, 0.227, 3.139).rotation.x = 0.695
  }
  for (let i = 0; i < 8; i++) {
    const z = -0.821 + 0.272 * i,
      y = -0.221 - i * 0.227
    eased(hole, oak, 0, y, z, 1.398, 0.087, 0.31, 0.014)
    for (const d of [-1, 1]) mesh(hole, cyl, strap, d * 0.545, y + 0.044, z, 0.032, 0.008, 0.032)
  }
  box(hole, well, 0, -2.216, 0, 1.849, 0.127, 2.219)
  if (view === 'living room') {
    // Admit light to the stairs in proportion to the uncovered area.
    // Opening and closing use the same curve, including after a pause.
    const fill = localLight(hole, 0.144, -0.55, 0.036, 0x91c4fb, 0, 2.279)
    fill.name = 'Stairwell bounce'
    fill.userData.portable = true
    lid.userData.onSwing = () => {
      const angle = Math.min(Math.abs(lid.rotation.x), pi * 0.5)
      fill.intensity = 0.447 * (1 - Math.cos(angle))
    }
    lid.userData.onSwing()
    if (open) block(0, 0, 1.677, 1.996)
  }
}
