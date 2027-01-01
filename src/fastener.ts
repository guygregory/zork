import type * as T from 'three'
import { type Kit, bend, eased, hoop, turn } from './craft'

// A swivel catch on the top of the lower sash. Its foot can be seen
// from below in the attic. The garden window has already been unlatched.
export function fastener(k: Kit, leaf: T.Group, y: number, brass: T.MeshStandardMaterial, free: boolean) {
  const { mat, box, mesh, cyl, orb } = k
  // Retain the base envelope for the ray tracer. Fine castings, screw
  // slots and the swing of the lever affect the direct shadow only.
  if (!k.stock) {
    box(leaf, brass, 0, y, 0.063, 0.152, 0.035, 0.082)
    return
  }
  const patina = mat(0x775435)
  patina.roughness = 0.423
  patina.metalness = 0.754
  const dark = mat(0x2b1e16)
  const catchPlate = k.group(leaf, 0, y, 0.042)
  eased(catchPlate, patina, 0, 0, 0, 0.154, 0.043, 0.014, 0.006)
  eased(catchPlate, brass, 0, 0, 0.008, 0.147, 0.036, 0.006, 0.0025)
  for (const d of [-1, 1]) {
    const x = d * 0.06
    mesh(catchPlate, cyl, patina, x, 0, 0.012, 0.016, 0.004, 0.016).rotation.x = Math.PI * 0.5
    mesh(catchPlate, orb, brass, x, 0, 0.014, 0.014, 0.014, 0.005)
    box(catchPlate, dark, x, 0, 0.0165, 0.012, 0.0014, 0.0008).rotation.z = 0.21 + d * 0.827
  }
  const swivel = k.group(catchPlate, 0, 0.005, 0.029)
  swivel.rotation.x = Math.PI * 0.5
  turn(
    swivel,
    patina,
    0,
    -0.024,
    0,
    [
      [0.022, 0],
      [0.025, 0.01],
      [0.024, 0.013],
      [0.02, 0.017],
      [0.016, 0.02],
      [0.016, 0.031],
      [0.014, 0.033],
      [0, 0.033],
    ],
    18,
  )
  hoop(catchPlate, brass, 0, 0.005, 0.019, 0.023, 0.0027, 23)
  const lever = k.group(catchPlate, 0, 0.005, 0.039)
  lever.rotation.z = free ? -0.19 : 1.24
  turn(
    swivel,
    brass,
    0,
    0.004,
    0,
    [
      [0.014, 0],
      [0.015, 0.014],
      [0.012, 0.017],
      [0.006, 0.019],
      [0, 0.019],
    ],
    18,
  )
  bend(
    lever,
    brass,
    [
      [0.006, 0, 0],
      [0.026, 0.002, 0.005],
      [0.049, 0.013, 0.012],
      [0.065, 0.021, 0.012],
    ],
    0.0067,
    13,
    9,
  )
  mesh(lever, orb, brass, 0.068, 0.023, 0.012, 0.033, 0.02, 0.023).rotation.z = 0.306
  box(catchPlate, dark, 0, 0.005, 0.0522, 0.014, 0.002, 0.001).rotation.z = -0.794
}

// The sill comes 48 mm up the sash. Seat the pull in a moulded rail
// above that line so the bottom of the ring doesn't sink into the sill.
export function liftRail(
  k: Kit,
  leaf: T.Group,
  w: number,
  h: number,
  paint: T.MeshStandardMaterial,
  brass: T.MeshStandardMaterial,
) {
  const { box, mesh, orb } = k
  const high = !!k.stock
  const foot = high ? 0.076 - 0.25 * h : -0.24 * h
  if (high) {
    box(leaf, paint, 0, foot - 0.011, 0.003, w - 0.131, 0.075, 0.066)
    box(leaf, paint, 0, foot + 0.025, 0.004, w - 0.14, 0.013, 0.051)
    const back = k.mat(0x775435)
    eased(leaf, back, 0, foot, 0.04, 0.145, 0.047, 0.012, 0.005)
    eased(leaf, brass, 0, foot, 0.049, 0.137, 0.04, 0.014, 0.005)
  } else {
    box(leaf, brass, 0, foot, 0.047, 0.137, 0.041, 0.017)
  }
  for (const d of [-1, 1]) {
    mesh(leaf, orb, brass, d * 0.052, foot, 0.057, 0.013, 0.013, 0.006)
    if (high)
      box(leaf, k.mat(0x2b1e16), d * 0.052, foot, 0.0598, 0.01, 0.0013, 0.001).rotation.z = -0.49 + d * 0.8
    hoop(leaf, brass, d * 0.017, foot + 0.009, 0.064, 0.014, 0.004, 15).rotation.y = Math.PI * 0.5
  }
  hoop(leaf, brass, 0, foot + 0.049, 0.071, 0.043, 0.0075, 28).rotation.x = 0.173
}
