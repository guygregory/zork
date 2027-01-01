import { wraiths } from './wraiths'
import { blinkAt, eye, glance } from './iris'
import { stagger } from './encounter'
import { tusks } from './ivory'
import { bearded, eyebrows, fleece, crest } from './pelt'
import { stiletto as dagger } from './armory'
import * as T from 'three'
import { type Kit, bend, hoop, localLight, turn } from './craft'
import { sculpt } from './library'
import { outfit, tailor, weapon } from './wardrobe'
import { cowl, mantle, sleeve } from './habits'
import type { State } from './world'

const pi = Math.PI

function complexion(k: Kit, tone: number) {
  const skin = k.mat(tone).clone()
  skin.vertexColors = true
  skin.roughness = 0.57
  skin.userData.skin = true
  return skin
}

function brute(k: Kit, body: T.Group, giant: boolean, armed: boolean, sleeping: boolean) {
  const { mat, mesh, group, orb, random } = k
  const tone = giant ? 0x995f40 : 0x646b46
  const skin = complexion(k, tone)
  const leather = mat(giant ? 0xc47551 : 0xd19573, 'brown_leather', 0.92)
  const plates = mat(0xacc2cf, 'rust_coarse_01', 0.69).clone()
  plates.metalness = 0.57
  plates.roughness = 0.435
  const spikes = mat(0x95825c, 'leather_white')
  const brass = mat(0xbf8739)
  const teeth = mat(0xfff1c8, 'leather_white')
  const gum = mat(0x301714)
  const core = sculpt(body, 'torso', skin)
  core.scale.x = giant ? 0.972 : 1
  const head = group(body, 0, 1.844, 0.15)
  head.userData.look = sleeping ? 0.391 : giant ? 0.215 : 0.117
  head.rotation.x = head.userData.look
  head.scale.setScalar(giant ? 1.047 : 0.974)
  sculpt(head, giant ? 'cyclops' : 'troll', skin)
  head.userData.tone = tone
  if (giant) eye(k, head, 0, 0.072, 0.171, 0.059, 0xc35b1e, sleeping)
  else for (const d of [-1, 1]) eye(k, head, d * 0.074, 0.033, 0.173, 0.027, 0xd78a18, sleeping)
  const mouth = []
  for (let i = -6; i <= 6; i++) {
    const u = i / 6
    mouth.push([u * 0.113, -0.093 - 0.019 * u * u + 0.004 * Math.sin(6 * u), 0.205 - 0.038 * u * u])
  }
  bend(head, gum, mouth, 0.008, 32, 7)
  for (let j = -5; j <= 5; j++) {
    if (j === 2 || (!giant && j === -4)) continue
    const x = 0.0148 * j
    const tooth = turn(
      head,
      teeth,
      x,
      -0.091 - 0.011 * (j / 5) ** 2,
      0.208 - 0.013 * (j / 5) ** 2,
      [
        [0.003, -0.009 - random() * 0.004],
        [0.006, -0.007],
        [0.007, 0.004],
        [0, 0.006],
      ],
      7,
    )
    tooth.rotation.x = 0.18 * random()
  }
  for (const d of [-1, 1]) {
    mesh(head, orb, gum, 0.031 * d, -0.043, 0.228, 0.023, 0.012, 0.018)
    if (!giant) {
      hoop(head, brass, d * 0.203, -0.054, 0, 0.028, 0.004, 14).rotation.y = d * 0.119
    }
  }
  if (giant) {
    bearded(k, head)
    fleece(k, body)
  } else {
    tusks(k, head)
    crest(k, head)
  }
  // Leather baldric shaped to the rib cage. Three close cords form a raised
  // edge either side of the pebbled hide, with individually inset rivets.
  for (const d of giant ? [1] : [-1, 1]) {
    const path = [
      [-0.327 * d, 1.588, 0.048],
      [-0.281 * d, 1.553, 0.206],
      [-0.183 * d, 1.441, 0.266],
      [0.004, 1.307, 0.266],
      [0.182 * d, 1.132, 0.248],
      [0.267 * d, 1.016, 0.197],
    ]
    for (let i = -2; i <= 2; i++) {
      const strip = path.map(([x, y, z]) => [x + i * 0.019 * d, y + i * 0.018, z])
      bend(body, Math.abs(i) === 2 ? plates : leather, strip, Math.abs(i) === 2 ? 0.011 : 0.022, 22)
    }
    for (const [x, y, z] of path.slice(1, -1)) mesh(body, orb, brass, x, y, z + 0.023, 0.033, 0.033, 0.022)
  }
  for (const d of [-1, 1]) {
    const arm = group(body, 0.415 * d, 1.488, 0.004)
    arm.userData.arm = d
    arm.rotation.x = arm.userData.relaxed = sleeping
      ? 0.496
      : d === 1 && armed
        ? -0.133
        : d === 1
          ? 0.582
          : 0.794
    arm.rotation.y = d === 1 && armed ? 0.039 : -d * 0.113
    const limb = group(arm)
    limb.scale.x = d
    sculpt(limb, 'arm', skin)
    const palm = group(limb, 0.068, -0.437, 0.477)
    palm.rotation.y = -0.09
    sculpt(palm, 'fist', skin)
    // Laminated vambrace and forged bands follow the axis of the forearm.
    const bracer = group(limb, 0.11, -0.398, 0.308)
    bracer.rotation.x = 1.811
    bracer.rotation.z = 0.213
    turn(
      bracer,
      leather,
      0,
      0,
      0,
      [
        [0.059, -0.138],
        [0.144, -0.136],
        [0.142, -0.077],
        [0.109, 0.089],
        [0.097, 0.124],
        [0.073, 0.131],
      ],
      16,
    )
    for (const [r, h] of [
      [0.148, -0.112],
      [0.138, -0.027],
      [0.117, 0.091],
    ]) {
      turn(
        bracer,
        giant ? spikes : plates,
        0,
        h,
        0,
        [
          [r - 0.012, -0.015],
          [r, -0.014],
          [r, 0.015],
          [r - 0.018, 0.016],
        ],
        12,
      )
      mesh(bracer, orb, brass, r * 0.71, h, r * 0.73, 0.024, 0.024, 0.024)
    }
    if (!giant) {
      const shell = group(limb, 0, 0.021, -0.01)
      shell.rotation.z = -0.357
      for (let j = 0; j < 3; j++) {
        const r = 0.193 - 0.011 * j
        const y = 0.108 - j * 0.073
        turn(
          shell,
          plates,
          0,
          y,
          0,
          [
            [r - 0.023, -0.073],
            [r, -0.071],
            [r - 0.007, -0.016],
            [0.108, 0.069],
            [0.016, 0.085],
            [0, 0.086],
          ],
          13,
        )
        hoop(shell, leather, 0, y - 0.061, 0, r - 0.002, 0.009, 13).rotation.x = pi * 0.5
        for (let i = 0; i < 7; i++) {
          const a = i * 0.464
          mesh(shell, orb, brass, Math.sin(a) * r, y - 0.032, Math.cos(a) * r, 0.019, 0.019, 0.019)
        }
      }
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.758
        const x = Math.cos(a) * 0.147,
          z = Math.sin(a) * 0.145
        turn(
          shell,
          spikes,
          x,
          0.108,
          z,
          [
            [0.031, 0],
            [0.021, 0.073],
            [0, 0.116 + 0.052 * random()],
          ],
          9,
        ).rotation.set(0.47 * Math.sin(a), 0, -0.647 * Math.cos(a))
      }
    }
    if (d === 1 && armed) weapon(k, palm).name = 'Axe grip'
  }
}

function rogue(k: Kit, body: T.Group, has: (id: number) => boolean, down: boolean) {
  const { mat, group } = k
  const cloak = mat(0x677e8a, 'poly_wool_herringbone', 1.42).clone()
  cloak.side = T.DoubleSide
  const hide = mat(0xd69768, 'brown_leather', 1.1)
  const leather = mat(0x91725b, 'brown_leather', 1.32)
  mantle(k, body, cloak)
  const head = group(body, 0, 1.721, 0.093)
  head.userData.look = 0.093
  head.userData.tone = 0x512f22
  head.scale.set(1.238, 1.228, 1.245)
  sculpt(head, 'rogue', complexion(k, head.userData.tone))
  cowl(k, head, cloak)
  eyebrows(k, head)
  for (const d of [-1, 1]) eye(k, head, d * 0.033, 0.0106, 0.0796, 0.01325, 0x63776a, down, true)
  for (const d of [-1, 1]) {
    const arm = group(body, 0.305 * d, 1.408, -0.039)
    arm.userData.arm = d
    arm.userData.relaxed = arm.rotation.x = down ? 0.491 : d < 0 ? 0.269 : -0.352
    arm.rotation.y = d < 0 ? -0.054 : -0.091
    const glove = sleeve(k, arm, d, cloak, leather)
    const gloveMaterial = complexion(k, 0x452918)
    sculpt(glove, 'fist', gloveMaterial).scale.set(0.638 * d, 0.629, 0.62)
    if (d === 1 && has(246)) {
      const stiletto = group(glove, 0, 0, 0, 246)
      stiletto.rotation.z = -0.712
      stiletto.rotation.y = -0.131
      dagger(k, stiletto)
    }

    if (d === -1 && has(94)) {
      const bag = group(glove, 0, -0.417, 0.033, 94)
      tailor(
        bag,
        hide,
        [
          [-0.27, 0.072, 0.082],
          [-0.226, 0.211, 0.19],
          [-0.067, 0.233, 0.239],
          [0.114, 0.207, 0.179],
          [0.247, 0.09, 0.089],
          [0.279, 0.055, 0.064],
          [0.357, 0.132, 0.096],
        ],
        0.018,
        43,
        0.03,
      )
      for (let j = 0; j < 5; j++)
        hoop(bag, leather, 0, 0.241 + j * 0.009, 0, 0.103 - j * 0.008, 0.01).rotation.x = 1.57
      bend(
        bag,
        hide,
        [
          [-0.04, 0.282, 0],
          [-0.083, 0.416, 0],
          [-0.031, 0.43, 0.024],
          [0.074, 0.421, 0],
          [0.067, 0.276, 0],
        ],
        0.019,
      )
    }
  }
}

// Model carried equipment as part of the current owner. The story can also
// put each item on the floor, so raycasts retain the original object IDs.
export function actor(k: Kit, id: number, s: State, escaping = false) {
  const { scene, group, block, orbiting } = k
  const has = (i: number) => s.visible.some((o) => o.id === i && o.parent === id)
  const thief = id === 164,
    giant = id === 199
  const subject = s.visible.find((o) => o.id === id)
  const asleep = giant ? s.sleeping : !!subject?.fallen
  const scale = thief ? 1.013 : giant ? 1.659 : 1.19
  if (id === 211) return wraiths(k, s.ritual)
  const root = group(scene, thief ? -0.58 : 0, 0, asleep ? -2.16 : -1.6, escaping ? 0 : id)
  root.scale.setScalar(scale)
  if (asleep) {
    const origin = new T.Vector3(thief ? -0.58 : 0, 0, -1.6)
    root.rotation.set(-1.566, giant ? 1.922 : 1.331, 0, 'YXZ')
    root.rotateY(-0.076)
    root.position.set(scale, scale * (thief ? 0.225 : 0.244), giant ? -1.716 : -1.632)
    root.userData.fall = stagger(root, origin, 0)
    block(0, root.position.z, 2.21 * scale, 1.14 * scale)
  } else {
    // When he isn't guarding his hoard, the robber waits in the shadows.
    if (thief && !subject?.fighting) {
      root.position.set(-2.638, 0, -2.024)
      root.rotation.y = 0.713
    }
    if (!escaping) block(root.position.x, root.position.z, giant ? 1.58 : 1.072, 1.04)
  }
  if (thief) root.scale.x *= 0.863
  const body = group(root)
  if (!escaping) orbiting.push(body)
  body.userData.restYaw = asleep ? 0 : thief ? 0.095 : giant ? -0.079 : 0.081
  outfit(k, root, thief, giant, asleep, escaping)
  if (thief) rogue(k, body, has, asleep)
  else brute(k, body, giant, has(36), asleep)
  const head = body.children.find((c) => c.userData.look)!
  const arms = body.children.filter((c) => c.userData.arm)
  if (escaping) {
    root.userData.transient = true
    body.userData.movable = true
    return { root, body, head, arms }
  }
  if (asleep) {
    head.position.z -= 0.072
    for (const arm of arms) {
      const inward = arm.userData.arm < 0
      arm.rotation.order = 'ZXY'
      arm.position.z += inward ? 0.03 : 0.109
      arm.userData.relaxed = arm.rotation.x = inward ? 0.072 : 1.206
      arm.rotation.y = inward ? 1.186 : 0.083
      arm.rotation.z = inward ? 0.146 : 0.467
    }
  }
  const rest = root.rotation.y
  const target = new T.Vector3()
  const baseYaw = body.userData.restYaw
  const bodyAngle = asleep ? 0 : thief ? (subject?.fighting ? -0.113 : 0.123) : giant ? -0.041 : 0.018
  const headHeight = head.position.y * scale
  const clamp = T.MathUtils.clamp
  body.userData.perform = (now: number, player: T.Vector3) => {
    const t = now * 0.001
    const recoil = root.userData.recoil || 0,
      counter = root.userData.counter || 0
    const breath = Math.sin(t * (asleep ? 1.312 : giant ? 1.647 : 2.116))
    const sway = Math.sin(0.81 * t + 0.51)
    target.subVectors(player, root.position)
    const yaw = Math.atan2(target.x, target.z) - rest
    const horizontal = Math.hypot(target.x, target.z)
    const look = asleep ? 0 : glance(yaw)
    const pitch = Math.atan2(headHeight - target.y, Math.max(0.95, horizontal))
    body.rotation.y = baseYaw + 0.413 * look + (asleep ? 0.008 : 0.036) * sway
    body.rotation.x =
      (asleep ? -0.043 : bodyAngle) + (asleep ? 0.006 : 0.016) * breath - 0.145 * recoil + 0.118 * counter
    body.rotation.z = thief && !asleep ? (subject?.fighting ? 0.059 : 0.142) + 0.023 * sway : 0.007 * sway
    body.scale.y = 1 + 0.007 * breath
    body.scale.z = 1 + 0.014 * breath
    body.position.x = asleep ? 0 : 0.026 * sway - 0.036 * counter + 0.037 * recoil
    head.rotation.y = asleep ? -0.645 : 0.867 * look - body.rotation.y + 0.033 * Math.sin(t * 0.781)
    head.rotation.x = asleep
      ? -0.191
      : clamp(pitch * 0.76 + 0.031, -0.39, 0.609) - bodyAngle + 0.017 * Math.sin(t * 0.98)
    head.rotation.z = asleep ? 0.18 : -body.rotation.z * 0.72 + 0.037 * Math.sin(t * 0.964)
    const openness = blinkAt(t, giant)
    for (const wink of head.userData.eyes) {
      wink(openness, look * 0.127 - 0.029 * Math.sin(t * 0.781), clamp(0.177 * pitch - 0.036, -0.19, 0.213))
    }
    for (const arm of arms) {
      const sign = arm.userData.arm
      arm.rotation.x =
        (arm.userData.relaxed || 0) +
        (asleep ? 0.006 : 0.037) * Math.sin(t * 1.52 + sign) +
        (sign === 1 ? -0.418 * counter + 0.056 * recoil : 0)
      if (!asleep) arm.rotation.z = sign * (0.012 + 0.011 * breath)
    }
  }
  const key = localLight(
    scene,
    root.position.x + 1.563,
    giant ? 3.05 : 2.461,
    0.046,
    0xffb985,
    thief ? 1.346 : giant ? 5.137 : 3.018,
    4.17,
  )
  const rim = localLight(
    scene,
    root.position.x - 0.91,
    giant ? 3.68 : 2.741,
    -2.487,
    thief ? 0x88c2ea : giant ? 0xf99551 : 0xb6defc,
    thief ? 7.423 : giant ? 17.474 : 12.738,
    4.871,
  )
  key.userData.portable = rim.userData.portable = true
  const hips = root.children.filter((o) => o.userData.hip)
  root.userData.fallJoints = () => [body, head, ...arms, ...hips, key, rim]
}
