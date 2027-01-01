import * as T from 'three'
import type { State } from './world'
import { type Kit, bend, eased, hoop, turn } from './craft'
import { tailor, outfit } from './wardrobe'
import { sculpt } from './library'
import { brassLamp, handLight } from './equipment'
import { matchstick } from './matchstick'
import { inHand } from './combustion'
import { MirrorStep, dressScale, hipLevel } from './mirrorStep'

const pi = Math.PI
function portrait(k: Kit, head: T.Group) {
  const { mat, mesh, orb, group } = k
  const skin = mat(0xb07551).clone()
  skin.vertexColors = true
  skin.userData.skin = true
  skin.roughness = 0.562
  sculpt(head, 'traveller', skin)
  const hair = mat(0x291915, 'brown_leather', 3)
  const ivory = mat(0xb9a791)
  const pupil = mat(0x090708)
  const iris = mat(0x665137)
  const glint = mat(0xd9cfbd, '', 1, true)
  const brim = mat(0x8b613c, 'leather_white', 2)
  const band = mat(0x593729, 'brown_leather')
  const brass = mat(0xbf8739)
  const lens = mat(0x6dabad).clone()
  lens.roughness = 0.161
  lens.metalness = 0.641
  const crown = group(head)
  crown.rotation.set(-0.044, 0.036, 0.086, 'ZXY')
  crown.scale.set(0.948, 1, 1.061)
  turn(
    crown,
    brim,
    0,
    0,
    0,
    [
      [0, 0.037],
      [0.102, 0.04],
      [0.197, 0.056],
      [0.204, 0.064],
      [0.202, 0.068],
      [0.125, 0.059],
      [0.117, 0.075],
      [0.114, 0.112],
      [0.103, 0.163],
      [0.098, 0.177],
      [0.067, 0.169],
      [0, 0.154],
    ],
    56,
  )
  hoop(crown, band, 0, 0.064, 0, 0.201, 0.0042, 60).rotation.x = pi * 0.5
  turn(
    crown,
    band,
    0,
    0,
    0,
    [
      [0.127, 0.058],
      [0.121, 0.067],
      [0.118, 0.078],
      [0.114, 0.12],
      [0.106, 0.126],
    ],
    44,
  )
  for (const [r, h] of [
    [0.121, 0.074],
    [0.113, 0.118],
  ]) {
    hoop(crown, band, 0, h, 0, r, 0.0027, 48).rotation.x = pi * 0.5
  }
  // Smoked goggles tucked into the band, with separate horn eyecups.
  for (const d of [-1, 1]) {
    const goggle = group(crown, d * 0.048, 0.101, 0.108)
    goggle.rotation.y = d * 0.372
    mesh(goggle, orb, hair, 0, 0, 0, 0.086, 0.084, 0.049)
    mesh(goggle, orb, lens, 0, 0, 0.023, 0.067, 0.067, 0.013)
    hoop(goggle, brass, 0, 0, 0.026, 0.035, 0.0037, 36)
    hoop(goggle, brass, 0, 0, 0.014, 0.039, 0.0022, 36)
    eased(goggle, brass, d * 0.045, 0, 0, 0.016, 0.013, 0.018, 0.003)
    mesh(goggle, orb, brass, d * 0.046, 0, 0.007, 0.006, 0.006, 0.006)
    mesh(head, orb, hair, d * 0.063, -0.004, -0.048, 0.061, 0.142, 0.124).rotation.x = -0.24
    mesh(head, orb, hair, d * 0.073, 0.018, 0.017, 0.018, 0.094, 0.029).rotation.x = -0.236
    const eye = group(head, d * 0.033, 0.0008, 0.078)
    eye.rotation.y = d * 0.059
    mesh(eye, orb, ivory, 0, 0, 0, 0.035, 0.017, 0.023)
    mesh(eye, orb, iris, -d * 0.002, 0, 0.01, 0.013, 0.013, 0.0048)
    mesh(eye, orb, pupil, -d * 0.002, 0, 0.0117, 0.0073, 0.0081, 0.0025)
    mesh(eye, orb, glint, -d * 0.002 - 0.0025, 0.002, 0.0129, 0.0019, 0.0016, 0.0009)
    bend(
      head,
      hair,
      [
        [d * 0.011, 0.016, 0.096],
        [d * 0.021, 0.02, 0.096],
        [d * 0.038, 0.023, 0.091],
        [d * 0.057, 0.015, 0.079],
      ],
      0.0034,
    )
    bend(
      head,
      hair,
      [
        [d * 0.014, -0.001, 0.087],
        [d * 0.03, 0.007, 0.09],
        [d * 0.044, 0.006, 0.087],
        [d * 0.05, 0.001, 0.084],
      ],
      0.0012,
    )
  }
  bend(
    crown,
    brass,
    [
      [-0.013, 0.102, 0.125],
      [0, 0.107, 0.132],
      [0.013, 0.102, 0.125],
    ],
    0.0031,
  )
  mesh(head, orb, hair, 0, -0.008, -0.075, 0.172, 0.163, 0.107)
}

function pack(k: Kit, p: T.Group) {
  const { mat, orb, mesh, box } = k
  const strap = mat(0x58362a, 'brown_leather', 1.27)
  const canvas = mat(0xb1966a, 'hessian_380', 2.223)
  const brass = mat(0xbf8739)
  eased(p, strap, 0, 1.207, -0.189, 0.426, 0.528, 0.237, 0.052)
  turn(
    p,
    canvas,
    0,
    1.469,
    -0.181,
    [
      [0, -0.24],
      [0.076, -0.24],
      [0.092, -0.218],
      [0.088, 0.221],
      [0.084, 0.241],
      [0, 0.241],
    ],
    36,
  ).rotation.z = pi * 0.5
  for (const d of [-1, 1]) {
    hoop(p, strap, d * 0.158, 1.469, -0.181, 0.087, 0.011).rotation.y = pi * 0.5
    for (const r of [0.028, 0.051, 0.068])
      hoop(p, canvas, d * 0.241, 1.469, -0.181, r, 0.0034).rotation.y = pi * 0.5
    bend(
      p,
      strap,
      [
        [d * 0.144, 1.46, -0.086],
        [d * 0.146, 1.439, 0.087],
        [d * 0.138, 1.217, 0.136],
        [d * 0.183, 1.093, 0.036],
        [d * 0.146, 1.063, -0.226],
      ],
      0.021,
    )
    for (const b of [-1, 1]) {
      box(p, brass, d * 0.138 + b * 0.023, 1.213, 0.159, 0.005, 0.062, 0.009)
      box(p, brass, d * 0.138, 1.213 + b * 0.029, 0.159, 0.046, 0.005, 0.009)
    }
    box(p, brass, d * 0.138, 1.227, 0.165, 0.004, 0.033, 0.004)
    for (let j = 0; j < 4; j++)
      mesh(p, orb, brass, d * 0.138, 1.26 + j * 0.032, 0.16 - j * 0.005, 0.007, 0.007, 0.006)
  }
}

// In the first-person pass the camera obscures the whole body. The mirror
// needs a complete costume with its own articulated hands and boots.
export function traveller(k: Kit, s: State) {
  const { scene, group, mesh, mat, orb } = k
  const person = group(scene)
  person.name = 'Traveller'
  person.userData.noBake = true
  person.visible = false
  const joint = (p: T.Object3D, x = 0, y = 0, z = 0) => {
    const j = group(p, x, y, z)
    j.userData.movable = true
    return j
  }
  const leather = mat(0x885638, 'brown_leather', 1.913)
  const edge = mat(0x563726, 'leather_white')
  const cloth = mat(0xa43822, 'quatrefoil_jacquard_fabric', 1.694)
  const coat = mat(0xad9362, 'poly_wool_herringbone', 2.15)
  const brass = mat(0xbf8739)
  const glove = mat(0x754332).clone()
  glove.vertexColors = true
  glove.roughness = 0.57
  const legs = joint(person)
  legs.scale.setScalar(dressScale)
  outfit(k, legs, true, false, false, true)
  const walk = new MirrorStep()
  const joints = walk.boots.map((boot) => {
    const hip = legs.children.find((node) => node.userData.hip === boot.side)!
    hip.position.set(boot.hipX, 0.842, 0)
    const knee = hip.children.find((node) => node.userData.knee)!
    const ankle = knee.children.find((node) => node.userData.ankle)!
    return { boot, hip, knee, ankle }
  })
  const body = joint(person)
  const torso = group(body, 0, -hipLevel, 0)
  tailor(
    torso,
    leather,
    [
      [0.841, 0.214, 0.137],
      [0.997, 0.206, 0.124],
      [1.156, 0.186, 0.136],
      [1.28, 0.221, 0.158],
      [1.364, 0.226, 0.132],
      [1.441, 0.097, 0.086],
      [1.521, 0.079, 0.077],
    ],
    0.009,
  )
  for (let i = 0; i < 5; i++) {
    mesh(torso, orb, brass, 0.02, 1.026 + 0.068 * i, 0.133 + i * 0.007, 0.021, 0.02, 0.011)
  }
  bend(
    torso,
    edge,
    [
      [-0.009, 0.98, 0.132],
      [-0.008, 1.124, 0.142],
      [-0.01, 1.288, 0.167],
      [-0.006, 1.413, 0.118],
    ],
    0.006,
  )
  const sleeves: { d: number; arm: T.Group; holds: boolean }[] = []
  const source = inHand(s)
  const lamp = source === 146,
    torch = source === 12
  let wick: T.Group | undefined
  for (const d of [-1, 1]) {
    const holds = d === -1 && source !== undefined
    const arm = joint(torso, d * 0.218, 1.355, 0)
    sleeves.push({ arm, d, holds })
    const elbow = group(arm, 0.078 * d, -0.268, -0.021)
    mesh(arm, orb, coat, 0, 0, 0, 0.18, 0.181, 0.202)
    tailor(
      arm,
      coat,
      [
        [-0.311, 0.069, 0.071, -0.024, d * 0.073],
        [-0.279, 0.085, 0.084, -0.021, d * 0.076],
        [-0.236, 0.089, 0.087, -0.013, d * 0.065],
        [-0.218, 0.077, 0.076, -0.012, d * 0.064],
        [-0.186, 0.082, 0.084, -0.009, d * 0.059],
        [-0.096, 0.086, 0.089, -0.006, d * 0.033],
        [-0.018, 0.088, 0.089, 0, 0],
        [0.063, 0.061, 0.064, 0, 0],
      ],
      0.004,
    )
    mesh(elbow, orb, coat, 0, 0, 0, 0.159, 0.16, 0.158)
    const wrist = group(elbow)
    wrist.rotation.set(
      holds ? (lamp ? -2.26 : -1.967) : -0.337,
      holds ? 0.23 : 0,
      holds ? 0 : d * 0.078,
      'YXZ',
    )
    tailor(
      wrist,
      leather,
      [
        [-0.295, 0.05, 0.051],
        [-0.223, 0.055, 0.055],
        [-0.165, 0.064, 0.065],
        [-0.091, 0.079, 0.073],
        [-0.067, 0.078, 0.074],
        [-0.054, 0.067, 0.066],
        [-0.022, 0.072, 0.071],
        [0.018, 0.071, 0.061],
      ],
      0.004,
    )
    tailor(
      wrist,
      edge,
      [
        [-0.27, 0.053, 0.056],
        [-0.225, 0.057, 0.059],
      ],
      0.002,
    )
    for (const y of [-0.27, -0.225, -0.078]) {
      hoop(wrist, edge, 0, y, 0, y < -0.1 ? 0.054 : 0.079, 0.0045).rotation.x = pi * 0.5
      mesh(wrist, orb, brass, d * (y < -0.1 ? 0.055 : 0.079), y, 0, 0.012, 0.013, 0.014)
    }
    if (holds) {
      const fist = joint(wrist, 0, -0.322, 0)
      fist.userData.keepSeparate = true
      if (source === 17) {
        wick = matchstick(k, fist)
        sculpt(fist, 'match-grip', glove)
      } else {
        const item = group(fist, 0, lamp ? -0.26 : 0.115, 0)
        wick = group(item, 0, lamp ? 0.088 : 0.107, 0)
        if (lamp) brassLamp(item, true)
        else handLight(item, torch)
        sculpt(fist, lamp ? 'lamp-grip' : 'torch-grip', glove)
      }
      // Orient the wire along the curled fingers, with the base of
      // the palm at the visible edge of the cuff.
      fist.rotation.set(-wrist.rotation.x, pi * 0.5, 0, 'XYZ')
    } else {
      const fist = sculpt(wrist, 'fist', glove, 0, -0.329, 0)
      fist.scale.set(d * 0.543, 0.495, 0.484)
      fist.rotation.y = d * 1.167
    }
  }
  pack(k, torso)
  const head = joint(torso, 0, 1.579, 0.027)
  head.name = 'Traveller gaze'
  portrait(k, head)
  const collar = joint(torso, 0, 1.579, 0.017)
  const lining = mat(0x761d11, 'knitted_fleece', 2.32)
  // Pull the scarf under the jaw. Close each fold underneath, where
  // shadows separate the overlapping turns of cloth from the jacket.
  for (let i = 0; i < 4; i++) {
    const h = -0.201 + i * 0.032,
      r = 0.158 - i * 0.016
    const loop = tailor(
      collar,
      i === 1 ? lining : cloth,
      [
        [h - 0.016, r - 0.034, r - 0.042],
        [h - 0.013, r - 0.006, r + 0.001],
        [h + 0.004, r + 0.011, r + 0.019],
        [h + 0.021, r + 0.016, r + 0.014],
        [h + 0.044, r + 0.001, r - 0.001],
        [h + 0.047, r - 0.029, r - 0.033],
      ],
      0.0043,
      56,
      0.008,
    )
    loop.rotation.set(0.182 - i * 0.061, 0.219 * i, (i % 2 ? -0.081 : 0.127) + i * 0.046)
  }
  // One end of the knot hangs loose over the shoulder strap.
  const scarf = group(collar, 0.105, -0.156, 0.117)
  scarf.rotation.set(-0.169, 0.298, 0.416)
  mesh(scarf, orb, lining, 0, 0, 0.006, 0.091, 0.083, 0.072)
  tailor(
    scarf,
    cloth,
    [
      [-0.279, 0.049, 0.006, 0.014, -0.018],
      [-0.146, 0.051, 0.009, 0.024, 0.019],
      [-0.082, 0.044, 0.017, 0.018, 0.007],
      [-0.006, 0.034, 0.023],
    ],
    0.006,
    32,
    0.028,
  )
  for (let i = 0; i < 12; i++) {
    const x = i * 0.008 - 0.061
    bend(
      scarf,
      lining,
      [
        [x, -0.249, 0.018],
        [x + 0.004, -0.292, 0.011],
        [x - 0.01, -0.313 - 0.017 * Math.sin(12 * i), 0.013],
      ],
      0.0018,
      5,
      4,
    )
  }

  scene.userData.traveller = (eye: T.PerspectiveCamera, dt: number, animate: boolean) => {
    const yaw = eye.rotation.y + pi
    person.position.set(eye.position.x, 0, eye.position.z)
    person.rotation.y = yaw
    walk.update(eye.position.x, eye.position.y, eye.position.z, yaw, dt, animate)
    legs.position.set(0, walk.height - 0.842 * dressScale, walk.setback)
    for (const { boot, hip, knee, ankle } of joints) {
      hip.quaternion.copy(boot.hip)
      knee.quaternion.copy(boot.knee)
      ankle.quaternion.copy(boot.ankle)
    }
    body.position.set(0, walk.height, walk.setback)
    body.rotation.x = walk.lean
    head.position.y =
      hipLevel +
      (eye.position.y - 0.021 - walk.height + head.position.z * Math.sin(walk.lean)) / Math.cos(walk.lean)
    head.rotation.x = T.MathUtils.clamp(-eye.rotation.x * 0.681 - walk.lean, -0.87, 0.694)
    collar.position.y = head.position.y
    collar.rotation.x = -walk.lean * 0.655
    for (const { arm, d, holds } of sleeves) {
      arm.rotation.x = -walk.lean + (holds ? 0.117 : 1) * walk.arm * d
    }
  }
  return { person, wick }
}
