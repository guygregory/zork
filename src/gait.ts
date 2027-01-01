// Progress belongs to the distance travelled after resolving collisions.
// A change of speed must not move an existing footprint, add a strike or
// change the phase of either hand. The sign identifies the planted foot.
const turn = 2 * Math.PI
export class Gait {
  private fraction = 0
  private side = 1
  private heel = 1
  private effort = 0
  private breath = 0
  private sprint = 0
  weight = 0
  get phase() {
    return turn * (this.fraction + Number(this.side < 0))
  }
  reset() {
    this.fraction = this.effort = this.weight = this.sprint = this.breath = 0
    this.side = this.heel = 1
  }
  step(travel: number, running: boolean) {
    if (travel <= 0) return 0
    this.fraction += travel / (running ? 1.45 : 1.08)
    if (this.fraction < 1) return 0
    this.fraction %= 1
    this.heel = 0
    return (this.side = -this.side)
  }
  // The trunk rises through the middle of a step. The heel adds a short
  // compression at contact. The vertical camera damper in world.ts then
  // smooths the impulse. Breathing slows as exertion decays after a run.
  lift(dt: number, travel: number, running: boolean, crouch: boolean) {
    const speed = dt > 0 ? travel / dt : 0
    const stride = Math.min(1, speed / (running ? 5.3 : 2.9))
    const effort = stride * (running ? 1 : 0.235)
    this.weight += (stride - this.weight) * (1 - Math.exp(-15 * dt))
    this.sprint += (Number(running) - this.sprint) * (1 - Math.exp(-8 * dt))
    this.effort += (effort - this.effort) * (1 - Math.exp(-(effort > this.effort ? 1.23 : 0.73) * dt))
    this.breath = (this.breath + turn * (0.228 + 0.548 * this.effort) * dt) % turn
    const dip = this.heel < 0.15 ? Math.sin((this.heel * Math.PI) / 0.15) ** 2 : 0
    this.heel += dt
    const rise = -Math.cos(this.phase - 0.193) * (0.472 + 0.241 * this.sprint)
    const catchBreath = 0.19 * this.effort * Math.sin(this.breath)
    return (this.weight * rise - 0.267 * dip + catchBreath) * (crouch ? 0.53 : 1)
  }
}
