import * as T from 'three'
import { wainscot } from './scullery'
import { atticCorner, roofPitch } from './garret'
import { type Kit, turn, eased, tiling } from './craft'

// Measure the flight from the finished floor of the kitchen to the
// boards over its ceiling. The last rise is the step onto the landing.
const rise = 4.28 / 18,
  going = (5.415 - 0.236) / 16.5
const incline = rise / going,
  angle = -Math.atan(incline)
const length = Math.hypot(1, incline)
const deck = 16.5 * going
const end = 1.711
const handHeight = (z: number) => 1.169 + incline * z

function woodwork(k: Kit) {
  const oak = tiling(k.mat(0xedc094, 'weathered_planks'), 3.114, 2.816)
  const tread = oak.clone()
  tread.userData.quarterTurn = true
  const nosing = k.mat(0xffd09c, 'weathered_planks')
  const dark = k.mat(0x987157, 'medieval_wood')
  const ivory = tiling(k.mat(0xfff8d9, 'distressed_painted_planks'), 3.176, 3.741)
  ivory.color.multiplyScalar(1.937)
  ivory.normalScale.setScalar(0.354)
  const panel = wainscot(k)
  const shadow = k.mat(0x354442)
  const brass = k.mat(0xbf8739)
  const spindle = new T.LatheGeometry(
    [
      [0.031, 0],
      [0.031, 0.119],
      [0.039, 0.137],
      [0.039, 0.163],
      [0.028, 0.169],
      [0.027, 0.191],
      [0.036, 0.208],
      [0.041, 0.247],
      [0.034, 0.283],
      [0.026, 0.327],
      [0.019, 0.458],
      [0.016, 0.644],
      [0.019, 0.699],
      [0.028, 0.738],
      [0.032, 0.754],
      [0.027, 0.769],
      [0.021, 0.782],
      [0.036, 0.801],
      [0.031, 0.845],
      [0.03, 1],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  )
  return { oak, tread, nosing, dark, ivory, panel, shadow, brass, spindle }
}

type Joinery = ReturnType<typeof woodwork>
function newel(k: Kit, p: T.Group, w: Joinery, x: number, z: number, h: number) {
  k.box(p, w.oak, x, 0.26 * h, z, 0.153, 0.52 * h, 0.153)
  for (const [y, r] of [
    [0.087, 0.192],
    [0.168, 0.177],
    [0.392, 0.175],
    [0.476, 0.188],
  ]) {
    eased(p, w.dark, x, h * y, z, r, 0.037, r, 0.007)
  }
  turn(
    p,
    w.dark,
    x,
    0.478 * h,
    z,
    [
      [0.098, 0],
      [0.098, 0.034],
      [0.073, 0.051],
      [0.084, 0.071],
      [0.065, 0.094],
      [0.049, 0.171],
      [0.051, 0.257],
      [0.079, 0.309],
      [0.082, 0.336],
      [0.064, 0.361],
      [0.08, 0.385],
      [0.076, 0.443],
      [0.068, 0.468],
      [0.086, 0.478],
      [0.086, 0.506],
      [0.074, 0.522],
      [0, 0.522],
    ],
    20,
  ).scale.y = h
  for (const y of [0.526, 0.898, 0.935]) k.mesh(p, k.cyl, w.brass, x, h * y, z, 0.166, 0.017, 0.166)
  k.mesh(p, k.orb, w.oak, x, h + 0.062, z, 0.152, 0.165, 0.152)
  turn(
    p,
    w.brass,
    x,
    h + 0.129,
    z,
    [
      [0, 0],
      [0.054, 0],
      [0.046, 0.01],
      [0.021, 0.018],
      [0.018, 0.03],
      [0, 0.041],
    ],
    16,
  )
}

function rake(k: Kit, p: T.Group, w: Joinery, x: number) {
  const { box, mesh } = k
  const start = -0.106
  const centre = (start + deck) * 0.5
  const span = (deck - start) * length
  newel(k, p, w, x, start, handHeight(start) + 0.101)
  for (const [y, width, height] of [
    [-0.081, 0.078, 0.067],
    [-0.031, 0.109, 0.029],
    [0.006, 0.13, 0.056],
  ]) {
    const rail = eased(p, w.dark, x, handHeight(centre) + y, centre, width, height, span, 0.013)
    rail.rotation.x = angle
  }
  for (let i = 0; i < 17; i++) {
    for (const v of [-0.21, 0.244]) {
      if (i === 0 && v < 0) continue
      const z = (i + v) * going,
        y = (i + 1) * rise
      const h = handHeight(z) - y - 0.088
      mesh(p, w.spindle, w.ivory, x, y - 0.009, z, 1, h, 1)
      box(p, w.oak, x, y + 0.042, z, 0.078, 0.093, 0.078)
    }
  }
}

// The panelling is made from narrow boards, with a sloping cap under
// the tread returns. Each panel ends below that cap, even at the toe.
function panelling(k: Kit, p: T.Group, w: Joinery, side: number) {
  const x = side * 0.753
  const { box } = k
  const height = (z: number) => 0.031 + incline * z
  for (const [y, d, b] of [
    [0.068, 0.114, 0.048],
    [0.158, 0.033, 0.038],
  ]) {
    box(p, w.dark, x, y, (deck + 0.217) * 0.5, b, d, deck - 0.217)
  }
  const start = 0.036,
    mid = (deck + start) * 0.5
  for (const [y, tall, wide] of [
    [-0.137, 0.214, 0.072],
    [-0.008, 0.051, 0.084],
    [0.043, 0.049, 0.089],
  ]) {
    const board = box(
      p,
      y === -0.137 ? w.panel : w.dark,
      x + side * 0.012,
      height(mid) + y,
      mid,
      wide,
      tall,
      (deck - start) * length,
    )
    board.rotation.x = angle
  }
  const n = 8,
    step = (deck - 0.425) / n
  for (let i = 0; i <= n; i++) {
    const z = 0.425 + i * step,
      top = height(z) - 0.194
    box(p, w.panel, x + 0.006 * side, (top + 0.101) * 0.5, z, 0.084, top - 0.101, 0.066)
    if (i === n) continue
    const m = z + step * 0.5,
      right = step - 0.078
    for (const e of [-1, 1]) {
      const v = m + e * right * 0.5,
        h = height(v) - 0.293
      if (h > 0.166) box(p, w.shadow, x + 0.018 * side, (h + 0.151) * 0.5, v, 0.047, h - 0.151, 0.019)
    }
    box(p, w.shadow, x + 0.018 * side, height(m) - 0.287, m, 0.047, 0.019, right * length).rotation.x = angle
    if (i < 2) continue
    // Slightly raised inset with a small square peg at each corner.
    const h = height(z) - 0.56
    const xf = x + side * 0.009
    box(p, w.panel, xf, 0.245 + h * 0.5, m, 0.058, h, right - 0.151)
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        const zz = m + dx * (right - 0.221) * 0.5,
          y = 0.245 + h * 0.5 + dy * (h - 0.069) * 0.5
        k.mesh(p, k.cyl, w.brass, xf + 0.03 * side, y, zz, 0.018, 0.009, 0.018).rotation.z = Math.PI * 0.5
      }
    }
  }
}

function flight(k: Kit, g: T.Group, w: Joinery, upstairs: boolean) {
  const { box, mesh } = k
  for (let i = 0; i < 17; i++) {
    const y = (i + 1) * rise,
      z = i * going
    box(g, w.panel, 0, (y - 0.048) * 0.5, z, 1.497, y - 0.048, going)
    box(g, w.ivory, 0, y - 0.135, z - going * 0.491, 1.507, 0.199, 0.031)
    box(g, w.tread, 0, y - 0.027, z - 0.019, 1.602, 0.054, going + 0.038)
    const nose = mesh(g, k.cyl, w.nosing, 0, y - 0.026, z - going * 0.5 - 0.036, 0.053, 1.607, 0.053)
    nose.rotation.z = Math.PI * 0.5
    for (const side of [-1, 1]) {
      mesh(g, k.cyl, w.dark, 0.586 * side, y, z + 0.092, 0.017, 0.002, 0.017)
      box(g, w.dark, side * 0.778, y - 0.048, z - 0.021, 0.078, 0.032, going + 0.041)
    }
  }
  // The landing boards continue behind this threshold. Bury the
  // vertical riser below the oak cap so two finishes never share a face.
  box(g, w.ivory, 0, 4.136, deck + 0.005, 1.626, 0.213, 0.031)
  eased(g, w.tread, 0, 4.263, deck + 0.032, 1.742, 0.047, 0.117, 0.012)
  for (const d of [-1, 1]) mesh(g, k.cyl, w.brass, d * 0.584, 4.286, deck + 0.024, 0.018, 0.003, 0.018)
  for (const side of [-1, 1]) {
    rake(k, g, w, 0.706 * side)
    // Return the raked handrail into the side of the landing newel.
    eased(g, w.dark, side * 0.788, handHeight(deck) - 0.044, deck - 0.019, 0.294, 0.132, 0.133, 0.017)
    mesh(g, k.cyl, w.brass, side * 0.694, handHeight(deck) + 0.024, deck - 0.018, 0.052, 0.009, 0.052)
    if (!upstairs) panelling(k, g, w, side)
  }
}

export function kitchenStair(k: Kit) {
  const gate = k.group(k.scene, -4.035, 0, 0.236, 177)
  const w = woodwork(k)
  flight(k, gate, w, false)
  k.block(-4.035, 2.722, 1.652, 5.424)
  const loft = k.group(k.scene, -4.035 + 3.2, 4.28, 0.236 + deck - end - 1.31)
  guard(k, k.group(loft, -3.2, 0, 1.31, 177), w)
  const wall = tiling(k.mat(0xd1b891, 'weathered_planks'), 2.31, 3.67)
  const { box } = k
  // Carry the boards beyond the top step and enclose the visible half
  // of the loft. The other side of this landing is a separate location.
  box(loft, wall, -2.71, -0.103, 4.817, 6.289, 0.206, 2.058)
  box(loft, wall, -5.736, 0.834, 0, 0.276, 1.77, 12)
  box(loft, wall, 0.079, 2.714, 0, 0.176, 5.664, 11.76)
  for (const d of [-1, 1]) box(loft, wall, -2.863, 2.713, d * 5.79, 5.808, 5.464, 0.298)
  roofPitch(k, loft, -1)
  atticCorner(k, loft)
}

function guard(k: Kit, p: T.Group, w: Joinery) {
  // Rail past the open well to the head of the stairs. Leave the
  // landing itself clear between the two newels.
  for (const d of [-1, 1]) {
    const x = d * 0.92
    for (const z of [-end, end]) newel(k, p, w, x, z, 1.076)
    for (let j = 0; j < 17; j++) {
      k.mesh(p, w.spindle, w.ivory, x, 0, (j - 8) * 0.193, 1, 0.968, 1)
    }
    eased(p, w.dark, x, 0.994, 0, 0.119, 0.104, 2 * end, 0.018)
    k.box(p, w.oak, x, 0.067, 0, 0.111, 0.093, 2 * end)
  }
}
export function atticStair(k: Kit, p: T.Group) {
  const w = woodwork(k)
  flight(k, k.group(p, 0, -4.28, end - deck), w, true)
  guard(k, p, w)
  k.box(p, w.panel, 0, -2.263, end + 0.089, 1.687, 4.034, 0.174)
  // Invert the transform used by kitchenStair. Keep the lower room
  // outside the target group so its contents cannot act as a stair.
  return k.group(k.scene, p.position.x + 4.035, -4.28, p.position.z + end - deck - 0.236)
}
