import * as T from 'three'
import type { State } from './world'
import type { Kit } from './craft'
import { bend, hoop, eased } from './craft'
import { sculpt } from './library'
import { tailor, weapon } from './wardrobe'
import { elvish, knife, stiletto } from './armory'

const gear = new Map([
  [36, 'axe'],
  [165, 'nasty knife'],
  [232, 'rusty knife'],
  [246, 'stiletto'],
  [227, 'sword'],
])
const opposed = (s: State) => s.visible.some((o) => [70, 150, 164, 199, 211].includes(o.id))
const up = new T.Vector3(0, 1, 0)

// The lantern is in the right hand. Grip each weapon at its actual handle
// and rotate the wrist, letting a separate forearm follow the glove. The
// entire assembly is drawn in the reserved first-person depth range.
export function grip(k: Kit, s: State, prev?: State) {
  if (!opposed(s) && !(prev && opposed(prev))) return null
  const carried = s.inventory.filter((o) => gear.has(o.id) && !(s.swordGlow && o.id === 227))
  if (!carried.length) return null
  const { mat, mesh, orb, group } = k
  const root = new T.Group()
  root.visible = false
  const wrist = group(root),
    arm = group(root)
  wrist.userData.movable = arm.userData.movable = true
  const glove = mat(0x613720).clone()
  glove.vertexColors = true
  glove.roughness = 0.55
  const hand = sculpt(wrist, 'fist', glove, 0, -0.009, 0.003)
  hand.rotation.y = Math.PI
  hand.scale.setScalar(0.711)
  const cuff = mat(0x87512f, 'brown_leather', 1.92)
  const leather = mat(0x503024, 'brown_leather', 1.3)
  const trim = mat(0x99744a).clone()
  trim.metalness = 0.53
  trim.roughness = 0.402
  const wool = mat(0x3a494a, 'poly_wool_herringbone', 2.29)
  tailor(
    arm,
    wool,
    [
      [-0.55, 0.093, 0.096],
      [-0.327, 0.074, 0.073],
      [-0.304, 0.067, 0.075],
      [-0.281, 0.078, 0.074],
      [-0.257, 0.071, 0.068],
      [-0.242, 0.079, 0.072],
      [-0.208, 0.068, 0.061],
      [-0.18, 0.053, 0.054],
    ],
    0.0042,
  )
  tailor(
    arm,
    cuff,
    [
      [-0.233, 0.078, 0.077],
      [-0.227, 0.075, 0.075],
      [-0.196, 0.067, 0.069],
      [-0.109, 0.046, 0.053],
      [-0.063, 0.045, 0.049],
      [-0.042, 0.049, 0.052],
      [-0.03, 0.047, 0.049],
      [0.008, 0.051, 0.052],
      [0.04, 0.035, 0.04],
    ],
    0.0018,
  )
  for (const [y, r] of [
    [-0.214, 0.075],
    [-0.092, 0.053],
  ]) {
    tailor(
      arm,
      leather,
      [
        [y - 0.016, r, r + 0.003],
        [y + 0.016, r - 0.004, r],
      ],
      0.0006,
    )
    for (const d of [-1, 1]) {
      const band = hoop(arm, trim, 0, y + 0.014 * d, 0, r + 0.001 - d * 0.0025, 0.0012, 32)
      band.rotation.x = Math.PI / 2
    }
    eased(arm, trim, 0.002, y, r + 0.002, 0.039, 0.026, 0.004, 0.002)
    for (const d of [-1, 1]) mesh(arm, orb, trim, d * 0.023, y, r - 0.002, 0.007, 0.007, 0.004)
  }
  for (const d of [-1, 1]) {
    bend(
      arm,
      trim,
      [
        [d * 0.016, -0.191, 0.067],
        [d * 0.009, -0.152, 0.06],
        [0, -0.118, 0.055],
      ],
      0.0013,
      14,
      5,
    )
  }

  const blades = new Map<string, T.Group>()
  for (const o of carried) {
    const g = group(wrist)
    g.userData.movable = true
    g.visible = false
    blades.set(gear.get(o.id)!, g)
    // Edge and hilt have different scales and zero points on the shelf.
    if (o.id === 36) {
      const edge = weapon(k, g, 0)
      edge.rotation.z = -0.014
      edge.rotation.y = 0.631
      edge.scale.setScalar(0.691)
    } else if (o.id === 227) {
      elvish(k, g)
      g.scale.setScalar(0.61)
      g.position.y = 0.354
    } else if (o.id === 246) {
      stiletto(k, g)
      g.scale.setScalar(0.858)
      g.position.y = -0.004
    } else {
      knife(k, g, o.id === 232)
      g.scale.setScalar(0.874)
      g.position.y = 0.106
    }
  }
  const aim = new T.Vector3()
  function swing(tool: string, aspect: number) {
    const chosen = blades.get(tool)
    if (!chosen) return
    const axe = tool === 'axe'
    const draw = axe ? 0.36 : 0.312
    const peak = axe ? 0.63 : 0.554
    const shoulder = -0.304 * Math.min(1.82, aspect)
    for (const model of blades.values()) model.visible = model === chosen
    const ease = (t: number, a: number, b: number) => T.MathUtils.smootherstep(t, a, b)
    return (t: number) => {
      const raise = ease(t, 0, draw) - ease(t, peak + 0.056, 1)
      const pass = ease(t, draw - 0.099, peak + 0.061) - ease(t, peak + 0.15, 1)
      root.visible = t > 0 && t < 1
      wrist.position.set(
        shoulder + 0.083 * raise + (0.19 - shoulder * 0.402) * pass,
        -0.499 + 0.336 * raise - 0.038 * pass,
        -0.434 - 0.103 * raise - 0.197 * pass,
      )
      wrist.rotation.set(
        -0.241 - 0.172 * raise - 0.494 * pass,
        0.372 - 0.606 * pass,
        0.136 + 0.144 * raise - 1.19 * pass,
        'YXZ',
      )
      arm.position.copy(wrist.position)
      arm.position.y -= 0.011
      arm.position.z += 0.037
      aim.set(shoulder - 0.024, -0.556, -0.232)
      arm.quaternion.setFromUnitVectors(up, aim.sub(arm.position).normalize().negate())
    }
  }
  return { root, swing }
}
