import { tex } from './library'
import { enamel } from './enamel'
import { glazing } from './windowglass'
import { fastener, liftRail } from './fastener'
import * as T from 'three'
import { type Kit, bend, tiling } from './craft'
import type { State } from './world'
import { inside } from './backroom'

// In Release 119 the sash is initially ajar. Closing it after first use
// brings it all the way to the sill. Both views use the same travel.
export function lowerSash(leaf: T.Group, h: number, open: boolean, ajar: boolean) {
  leaf.userData.movable = true
  leaf.userData.travel = h
  leaf.position.y = windowHeight(h, open, ajar)
}
export const windowHeight = (height: number, open: boolean, ajar: boolean) =>
  height * (open ? 0.205 : ajar ? -0.184 : -0.25)

const pi = Math.PI

export function kitchenWindow(k: Kit, s: State, win: T.Group, w: number, h: number) {
  const { box, mat, group, cyl, mesh } = k
  const white = tiling(mat(0xf2ebdb, 'distressed_painted_planks'), 1.384)
  const cream = tiling(mat(0xddd2ba, 'distressed_painted_planks'), 1.76)
  const brass = mat(0xbf8739)
  const stained = mat(0x51432e)
  const open = s.visible.some((item) => item.id === 243 && item.open)
  for (const sign of [-1, 1]) {
    const y = sign * h * 0.5
    box(win, stained, 0, y, -0.121, w + 0.124, 0.149, 0.43)
    box(win, cream, 0, y - 0.044 * sign, -0.179, w - 0.039, 0.062, 0.397)
    box(win, stained, sign * w * 0.5, 0, -0.141, 0.116, h, 0.461)
    for (let j = 0; j < 3; j++)
      box(win, white, sign * (w * 0.5 - 0.058), 0, 0.036 - 0.082 * j, 0.069, h, 0.029)
    box(win, cream, sign * (w * 0.5 - 0.058), 0, -0.204, 0.071, h, 0.133)
  }
  function leaf(y: number, z: number) {
    const glass = glazing('outside', w, h, z * 13)
    const frame = group(win, 0, y, z)
    const pane = box(frame, glass, 0, 0, 0, w - 0.161, h * 0.5 - 0.084, 0.009)
    pane.castShadow = false
    for (const d of [-1, 1]) {
      box(frame, white, d * (w * 0.5 - 0.098), 0, 0, 0.054, h * 0.5, 0.068)
      box(frame, white, 0, d * (h * 0.25 - 0.028), 0, w - 0.157, 0.059, 0.073)
    }
    for (let i = 1; i < 4; i++) box(frame, cream, w * (i * 0.25 - 0.5), 0, 0, 0.027, h * 0.5 - 0.063, 0.049)
    box(frame, white, 0, 0, 0, w - 0.163, 0.028, 0.046)
    return frame
  }
  leaf(h * 0.25, 0.048)
  const lower = leaf(0, -0.039)
  lowerSash(lower, h, open, s.windowAjar)
  const y = -h * 0.25 + 0.034
  for (const d of [-1, 1])
    mesh(lower, cyl, brass, d * 0.096, y, 0.047, 0.053, 0.036, 0.053).rotation.x = pi * 0.5
  bend(
    lower,
    brass,
    [
      [-0.097, y, 0.044],
      [-0.086, y, 0.087],
      [0.086, y, 0.087],
      [0.097, y, 0.044],
    ],
    0.014,
  )
  // The opening itself stays a valid target when the lower pane is up.
  const opening = box(win, white, 0, 0, -0.251, w, h, 0.011)
  opening.visible = false
  opening.userData.noBake = true
  inside(k, win, s)
}

// Make each opening a real cut through the room. Sashes and boards are
// shadow casters. The exterior trees are beyond the sill on every floor.
export function sash(
  k: Kit,
  p: T.Object3D,
  x: number,
  w: number,
  base: number,
  h: number,
  story: boolean | 'distant',
  open = false,
  boarded = false,
  ajar = false,
) {
  const { mat, mesh, box, group } = k
  const paint = enamel(mat(0xdbd2ad)),
    dark = tiling(mat(0x917761, 'weathered_planks'), 1.642, 1.24),
    hardware = mat(0xbf8739)
  const sash = group(p, x, base + h * 0.5, -5.662, story === true ? 243 : 0)
  for (const sign of [-1, 1]) {
    box(sash, paint, sign * w * 0.5, 0, 0, 0.109, h + 0.12, 0.39)
    box(sash, paint, 0, h * 0.5 * sign, 0, w + 0.2, 0.096, 0.41)
    box(sash, dark, sign * (w * 0.5 + 0.086), 0, 0.199, 0.13, h + 0.26, 0.112)
    // The narrow fillet stands proud of the horizontal rail at the joint.
    box(sash, paint, sign * (w * 0.5 + 0.118), 0, 0.27, 0.045, h + 0.32, 0.05)
    box(sash, dark, 0, sign * (h * 0.5 + 0.085), 0.194, w + 0.45, 0.108, 0.19)
    box(sash, paint, 0, sign * (h * 0.5 + 0.13), 0.251, w + 0.52, 0.048, 0.181)
  }
  box(sash, paint, 0, -h * 0.5 - 0.012, 0.25, w + 0.53, 0.088, 0.46)
  box(sash, dark, 0, h * 0.5 + 0.164, 0.151, w + 0.57, 0.034, 0.27)
  const leaf = (y: number, z: number) => {
    const pane = glazing('inside', w, h, x + z * 13, y < 0)
    const part = group(sash, 0, y, z)
    const glass = box(part, pane, 0, 0, 0, w - 0.09, h * 0.5 - 0.065, 0.009)
    glass.castShadow = false
    for (const side of [-1, 1]) {
      box(part, paint, 0, side * h * 0.24, 0, w - 0.09, 0.055, 0.076)
      box(part, paint, side * (w * 0.5 - 0.076), 0, 0, 0.058, h * 0.5, 0.069)
    }
    for (let i = 1; i < 4; i++) box(part, paint, -w * 0.5 + w * i * 0.25, 0, 0, 0.027, h * 0.5, 0.048)
    box(part, paint, 0, 0, 0, w - 0.09, 0.028, 0.044)
    return part
  }
  leaf(h * 0.25, -0.055)
  const lower = leaf(-h * 0.25, 0.045)
  if (story) lowerSash(lower, h, open, ajar)
  if (story === true) {
    const target = box(sash, paint, 0, 0, -0.138, w, h, 0.018)
    target.visible = false
    target.userData.noBake = true
  }
  fastener(k, lower, h * 0.24, hardware, !!story)
  liftRail(k, lower, w, h, paint, hardware)
  if (boarded) {
    for (let q = 0; q < 3; q++) {
      const plank = box(
        sash,
        dark,
        0,
        (q - 1) * h * 0.27,
        -0.264 - 0.04 * q,
        w + 0.32,
        0.17 + q * 0.04,
        0.068,
      )
      plank.rotation.z = q * 0.109 - 0.135
    }
  }
  // All nearby windows see one shared garden. Only the east window
  // and its distant view from the living room face the longer trail.
  if (!story) return sash
  const recess = group(p, x, 0, -5.76)
  // Evergreen silhouettes are far behind the glass. A second layer gives
  // parallax as the player approaches or crosses the window reveal.
  for (let i = 0; i < 4; i++) {
    const far = i % 2 === 0
    const c = new T.MeshBasicMaterial({ map: tex('tree' + (i % 3)), alphaTest: 0.46, side: T.DoubleSide })
    c.color.setRGB(far ? 2.94 : 1.13, far ? 3.08 : 1.32, far ? 2.16 : 0.7)
    const card = mesh(
      recess,
      new T.PlaneGeometry(),
      c,
      (i - 1.56) * 5.96,
      far ? 5.55 : 3.72,
      far ? -17 : -10.23,
      far ? 16 : 10.4,
      far ? 22 : 14.1,
      1,
    )
    if (story === true) {
      card.position.x *= 1.72
      card.position.y = far ? 8.42 : 6.21
      card.position.z = far ? -32.7 : -25.8
      card.scale.multiplyScalar(1.72)
    }
    card.castShadow = false
    card.rotation.y = (i - 1.53) * -0.23
  }
  return sash
}
