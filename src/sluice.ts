// The story decides when the gates and the reservoir change. Between
// turns the pressure gauge responds to the pilot valve, then the drum
// takes up the slack, and finally the water follows the sluice.
type Setting = { gatesOpen: boolean; lowTide: boolean }
export const damLevel = (s: Setting) =>
  s.lowTide ? (s.gatesOpen ? -9.13 : -6.992) : s.gatesOpen ? -1.41 : -0.433
export const damSeconds = 2.72
export const gateTravel = 4.328
export const barrelRadius = 0.345
const turn = Math.PI * 2 + 1.064

function ease(t: number, start: number, duration: number) {
  const f = Math.max(0, Math.min(1, (t - start) / duration))
  return f * f * (3 - 2 * f)
}

export function settled(s: Setting) {
  const gate = Number(s.gatesOpen)
  return { angle: 0.086 - gate * turn, pressure: gate, gate, level: damLevel(s) }
}
type Motion = ReturnType<typeof settled>

export class Sluice {
  private target: Motion
  private initial: Motion
  readonly drive: ((motion: Motion) => void)[] = []
  readonly start: number
  constructor(start: number, before: Setting, after: Setting, prior?: Motion) {
    this.start = start
    this.initial = prior ?? settled(before)
    this.target = settled(after)
  }
  sample(now: number) {
    const t = (now - this.start) * 0.001
    const from = this.initial,
      to = this.target
    const dt = Math.max(0, t - 0.136)
    const pressure =
      ease(dt, 0, 0.666) +
      Math.sin(16.621 * dt) * dt * Math.exp(-3.47 * dt) * 1.692 * (1 - ease(dt, 1.276, 0.461))
    return {
      angle: from.angle + (to.angle - from.angle) * ease(t, 0, 0.827),
      pressure: from.pressure + (to.pressure - from.pressure) * pressure,
      gate: from.gate + (to.gate - from.gate) * ease(t, 0.289, 1.89),
      level: from.level + (to.level - from.level) * ease(t, 0.491, damSeconds - 0.491),
    }
  }
  run = (now: number) => {
    const motion = this.sample(now)
    for (const f of this.drive) f(motion)
    return now < this.start + damSeconds * 1000
  }
}

// A second action on the crest, e.g. dropping the wrench, can rebuild
// the entire scene while the winches are still moving. Keep the clock,
// never the callbacks that point into the previous scene graph.
export function retarget(now: number, before: Setting, after: Setting, prior?: Sluice) {
  if (prior && now >= prior.start + damSeconds * 1000) prior = undefined
  if (before.gatesOpen !== after.gatesOpen || before.lowTide !== after.lowTide)
    return new Sluice(now, before, after, prior?.sample(now))
  if (prior) {
    prior.drive.length = 0
    return prior
  }
}
