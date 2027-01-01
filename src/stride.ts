import * as T from 'three'
const smooth = T.MathUtils.smootherstep
const pi = Math.PI
const speed = 7.93
export const scale = 1.659
const acceleration = 0.53
const reaction = 0.204
export const impact = reaction + acceleration * 0.5 + 4.42 / speed
export const duration = 3.46

// A step consists of support, toe-off, swing and contact. In support,
// the ankle travels backwards at precisely the speed of the character.
// Solve a triangle for the two joints instead of scaling a rigid leg.
const upper = 0.357,
  lower = 0.381,
  stride = 2.31,
  support = 0.367
export function plant(phase: number, height: number) {
  const stance = phase < support
  const t = stance ? phase / support : (phase - support) / (1 - support)
  const arc = Math.sin(t * pi)
  const travel = stride * support
  const z = stance
    ? travel * (0.5 - t)
    : travel * (smooth(t, 0, 1) - 0.5) - (stride * (1 - support) * Math.sin(t * pi * 2)) / (2 * pi)
  const y = height - 0.104 - (stance ? 0 : arc * arc * (0.271 + 0.117 * Math.cos(t * pi)))
  const distance = Math.min(upper + lower, Math.hypot(y, z))
  const angle = Math.atan2(-z, y)
  const limit = (n: number) => Math.acos(T.MathUtils.clamp(n, -1, 1))
  const hip = angle - limit((distance * distance + upper * upper - lower * lower) / (2 * distance * upper))
  const knee = limit((distance * distance - upper * upper - lower * lower) / (2 * upper * lower))
  // Raise the toe on the same squared arc as the ankle's clearance.
  // Otherwise the end of this long boot can swing into the floor.
  const ankle = (stance ? 0 : arc * arc * (0.339 + 0.512 * Math.cos(t * pi))) - hip - knee
  return { hip, knee, ankle }
}

export function runPose(seconds: number) {
  const t = Math.max(0, seconds - reaction)
  const ramp = Math.min(t / acceleration, 1)
  const forward = t < acceleration ? acceleration * (ramp ** 3 - 0.5 * ramp ** 4) : t - acceleration * 0.5
  const distance = speed * forward
  const phase = distance / (stride * scale)
  const moving = smooth(seconds, 0.181, 0.612)
  const height = 0.665 + 0.045 * Math.sin(pi * 4 * phase - 0.741)
  const legs = [plant(phase % 1, height), plant((phase + 0.5) % 1, height)]
  return { distance, phase, height, legs, moving }
}
