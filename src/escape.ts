import { impact, duration, scale, runPose } from './stride'
import * as T from 'three'
import { actor } from './actors'
import { seeded, localLight, type Kit } from './craft'
import type { State } from './world'

const pi = Math.PI
const smooth = T.MathUtils.smootherstep
const mix = T.MathUtils.lerp
// The interpreter has already removed the Cyclops. His last appearance
// has no interaction or collision targets. Restores and reduced motion
// show the fully opened wall and the settled debris immediately.
export function escape(kit: Kit, previous: State, eye: T.Vector3) {
  const { root, body, head, arms } = actor(seeded(kit, 1984), 199, previous, true)!
  const wall = kit.scene.userData.breakWall
  const rim = localLight(root, -0.91 / scale, 3.68 / scale, -0.887 / scale, 0xf99551, 17.474, 4.871)
  const fill = localLight(root, 1.563 / scale, 3.05 / scale, 1.646 / scale, 0xffb985, 5.137, 4.17)
  rim.userData.portable = fill.userData.portable = true
  const legs = root.children
    .filter((c) => c.userData.hip)
    .map((hip) => {
      const knee = hip.children.find((c) => c.userData.knee)!
      const foot = knee.children.find((c) => c.userData.ankle)!
      return { hip, knee, foot, sign: hip.userData.hip }
    })
  const pivot = new T.Vector3(0, 0.931, 0)
  const twist = new T.Vector3()
  const gaze = T.MathUtils.clamp(Math.atan2(eye.x, eye.z + 1.6), -1.226, 1.226)
  const dodge =
    eye.x > 0.06 && eye.x < 4.62 && eye.z < 0.611 && eye.z > -2.724 ? (eye.z < -1.09 ? 1.282 : -1.029) : 0
  const lane = (x: number) =>
    -1.6 * (1 - T.MathUtils.smoothstep(x, 0, 5.74)) +
    dodge * Math.sin(pi * T.MathUtils.smoothstep(x, 0, 5.63))
  const sample = (seconds: number) => {
    const { distance, phase, moving, height, legs: pose } = runPose(seconds)
    const spin = smooth(seconds, 0.142, 0.562)
    const brace =
      smooth(seconds, impact - 0.284, impact - 0.031) - smooth(seconds, impact + 0.081, impact + 0.44)
    const shock = smooth(seconds, 0, 0.14) - smooth(seconds, 0.162, 0.334)
    const cycle = Math.sin(pi * 2 * phase + 0.34)
    const steer = Math.atan2(lane(distance + 0.01) - lane(distance - 0.01), 0.02)
    root.position.set(distance, (height - 0.842) * scale * moving, lane(distance))
    root.rotation.y = spin * (pi * 0.5 - steer)
    root.visible = seconds < duration - 0.064
    const light = 1 - smooth(distance, 0.241, 4.51)
    rim.intensity = 17.474 * light
    fill.intensity = 5.137 * light
    for (let i = 0; i < legs.length; i++) {
      const { hip, sign, knee, foot } = legs[i]
      hip.position.z = 0.167 * sign * (1 - moving)
      hip.position.x = sign * mix(0.271, 0.196, moving)
      hip.rotation.set(moving * pose[i].hip, sign * 0.219 * (1 - moving), 0)
      knee.rotation.x = moving * pose[i].knee
      foot.rotation.x = moving * pose[i].ankle
    }
    body.rotation.set(
      -0.041 * (1 - spin) + 0.293 * moving + 0.314 * brace - 0.18 * shock,
      0.402 * gaze * (1 - spin) + 0.312 * shock + moving * cycle * 0.194,
      -0.156 * brace - 0.042 * moving * cycle,
      'YXZ',
    )
    body.position.copy(pivot).sub(twist.copy(pivot).applyQuaternion(body.quaternion))
    head.rotation.set(
      0.226 * (1 - spin) - 0.244 * moving + 0.406 * brace,
      0.534 * gaze * (1 - spin) + 0.78 * shock - cycle * moving * 0.133,
      0.065 * shock,
    )
    for (const wink of head.userData.eyes) wink(1 - 0.957 * brace, 0.128 * shock, 0)
    for (const arm of arms) {
      const d = arm.userData.arm
      const swing = mix(arm.userData.relaxed, 0.149 + 0.813 * d * cycle, moving)
      arm.rotation.set(
        mix(swing, -0.843, brace) - 0.323 * shock,
        -d * 0.113,
        d * (shock * 0.24 + 0.177 * moving),
      )
    }
    wall(seconds - impact)
    kit.scene.userData.flight = distance
    return seconds < duration
  }
  let start = -1
  return (now: number) => {
    if (start < 0) start = now
    return sample((now - start) * 0.001)
  }
}
