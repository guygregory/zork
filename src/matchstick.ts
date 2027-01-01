import type * as T from 'three'
import { type Kit, ember } from './craft'
import { flame } from './combustion'

// The flat match sits between the thumb and the first finger. Cant the
// splint towards the object being lit. The flame still rises vertically.
export function matchstick(k: Kit, grip: T.Group) {
  const { group, mesh, box, mat, orb } = k
  const stick = group(grip, -0.045, 0.022, 0.013)
  const angle = 0.287
  stick.rotation.z = angle
  box(stick, mat(0xf5cb87), 0, 0.019, 0, 0.0042, 0.074, 0.0036)
  box(stick, mat(0x9a471b), 0, 0.057, 0, 0.0043, 0.005, 0.0036)
  box(stick, mat(0x37211a), -0.0004, 0.064, 0, 0.0046, 0.01, 0.0037).rotation.z = 0.065
  const tip = group(stick, -0.0008, 0.071, 0)
  tip.rotation.z = -angle
  mesh(tip, orb, ember(0xff4620, 2.36), 0, 0, 0, 0.0082, 0.011, 0.0071)
  for (const [x, y, z] of [
    [-0.0023, -0.0024, 0.0015],
    [0.0013, -0.003, 0.0017],
    [0.0004, 0.002, -0.0027],
  ]) {
    const coal = mesh(tip, k.rock, mat(0x26110b), x, y, z, 0.0043, 0.0057, 0.0036)
    coal.rotation.z = y * 530
  }
  flame(tip, 0, -0.001, 0, 0.053, 0.067, 0.443, 'taper')
  return tip
}
