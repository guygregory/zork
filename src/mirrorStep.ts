import { Quaternion, Vector3, MathUtils } from 'three'

// Distances match the animated knees in wardrobe.ts. Track the soles in
// room coordinates so a body turn or a strafe cannot drag both feet in
// the same direction. Angles in this file face down the model's +Z axis.
const clamp = MathUtils.clamp
const up = new Vector3(0, 1, 0),
  down = new Vector3(0, -1, 0)
const thigh = 0.357,
  shin = 0.381,
  heel = 0.104
export const dressScale = 0.984
export const hipLevel = 0.803
const stride = thigh + shin
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export class Leg {
  readonly hip = new Quaternion()
  readonly knee = new Quaternion()
  readonly ankle = new Quaternion()
  readonly target = new Vector3()
  private direction = new Vector3()
  private bend = new Vector3()
  private lower = new Vector3()
  private second = new Quaternion()

  // Find the circle where two spheres of known bone length meet. Pick
  // the point facing the toe, a little outward, for the front of the knee.
  solve(side: number, yaw: number) {
    const length = clamp(this.target.length(), shin - thigh + 0.001, stride - 0.00001)
    const axis = this.direction.copy(this.target).normalize()
    if (axis.lengthSq() === 0) axis.copy(down)
    const projection = (length * length + thigh * thigh - shin * shin) / (2 * length)
    const altitude = Math.sqrt(Math.max(0, thigh * thigh - projection * projection))
    const knee = this.bend.set(0.183 * side, 0, 1).applyAxisAngle(up, yaw)
    knee.addScaledVector(axis, -knee.dot(axis))
    if (knee.lengthSq() < 1e-10) {
      knee.set(0, 1, 0)
      knee.addScaledVector(axis, -knee.dot(axis))
    }
    knee.setLength(altitude).addScaledVector(axis, projection)
    const lower = this.lower.copy(axis).multiplyScalar(length).sub(knee)
    this.hip.setFromUnitVectors(down, knee.normalize())
    this.second.setFromUnitVectors(down, lower.normalize())
    this.knee.copy(this.hip).invert().multiply(this.second)
    this.ankle.setFromAxisAngle(up, yaw).premultiply(this.second.invert())
  }
}

class Boot extends Leg {
  readonly center = 0.147
  x = 0
  z = 0
  yaw = 0
  lift = 0
  hipX: number
  homeX = 0
  homeZ = 0
  homeYaw = 0
  error = 0
  readonly side: number
  constructor(side: number) {
    super()
    this.side = side
    this.hipX = 0.134 * side
  }
  aim(x: number, z: number, yaw: number, cs: number, sn: number) {
    this.homeX = x + this.side * (cs * this.center + sn * 0.05)
    this.homeZ = z + this.side * (cs * 0.05 - sn * this.center)
    this.homeYaw = yaw + this.side * 0.129
    this.error = Math.hypot(this.x - this.homeX, this.z - this.homeZ, 0.218 * angle(this.yaw - this.homeYaw))
  }
  stand() {
    this.x = this.homeX
    this.z = this.homeZ
    this.yaw = this.homeYaw
    this.lift = this.error = 0
  }
}

export class MirrorStep {
  readonly boots = [new Boot(-1), new Boot(1)]
  height = hipLevel
  lean = 0
  setback = 0
  arm = 0
  private lastX = NaN
  private lastZ = 0
  private lastYaw = 0
  private swing: Boot | null = null
  private next = 1
  private elapsed = 0
  private length = 0
  private fromX = 0
  private fromZ = 0
  private fromYaw = 0
  private clearance = 0

  update(x: number, eye: number, z: number, yaw: number, dt: number, animate: boolean) {
    const dx = x - this.lastX,
      dz = z - this.lastZ
    const sn = Math.sin(yaw),
      cs = Math.cos(yaw)
    const distance = Math.hypot(dx, dz)
    const reset =
      !animate || !Number.isFinite(distance) || distance > 0.5 || Math.abs(angle(yaw - this.lastYaw)) > 1.2
    this.lastX = x
    this.lastZ = z
    this.lastYaw = yaw
    for (const foot of this.boots) foot.aim(x, z, yaw, cs, sn)
    const crouch = clamp((1.57 - eye) / 0.57, 0, 1)
    this.lean = crouch * 0.523
    this.setback = -0.337 * crouch
    if (reset) {
      for (const foot of this.boots) foot.stand()
      this.swing = null
      this.arm = 0
    } else if (dt > 0) {
      const speed = distance / dt
      if (!this.swing) {
        const first = this.boots[this.next]
        const other = this.boots[1 - this.next]
        const swing = other.error > first.error * 1.29 ? other : first
        if (swing.error > (speed > 0.6 ? 0.018 : 0.084)) {
          this.swing = swing
          this.next = swing.side === 1 ? 0 : 1
          this.elapsed = 0
          // Both feet start under the hips. Take a shorter first
          // step to avoid stretching the rear leg before it lifts.
          const split = Math.hypot(first.x - other.x, first.z - other.z)
          const span = split < 0.347 ? 0.295 : 0.393
          const duration = clamp(span / Math.max(0.01, speed), 0.06, 0.215)
          this.length = dt * Math.max(2, Math.round(duration / dt))
          this.fromX = swing.x
          this.fromZ = swing.z
          this.fromYaw = swing.yaw
          this.clearance = clamp(0.069 + 0.016 * speed, 0.063, 0.156)
        }
      }
      if (this.swing) {
        const shoe = this.swing
        this.elapsed += dt
        const t = Math.min(1, this.elapsed / this.length)
        const f = MathUtils.smoothstep(t, 0, 1)
        // Aim ahead of the chest, continuing to steer the airborne
        // foot if the player turns. The opposite boot stays fixed.
        const ahead = Math.min(
          ((1 - t) * this.length + 0.194 / Math.max(0.964, speed)) / dt,
          0.465 / Math.max(0.0001, distance),
        )
        shoe.x = MathUtils.lerp(this.fromX, shoe.homeX + ahead * dx, f)
        shoe.z = MathUtils.lerp(this.fromZ, shoe.homeZ + ahead * dz, f)
        shoe.yaw = this.fromYaw + angle(shoe.homeYaw - this.fromYaw) * f
        shoe.lift = this.clearance * Math.sin(t * Math.PI) ** 2
        if (t === 1) {
          shoe.lift = 0
          this.swing = null
        }
      }
    }

    // Limit the pelvis height by the two reachable ankle positions. The
    // helmet tracks the camera, independently of the small pelvic bounce.
    const bias = clamp(eye - 1.6, -0.033, 0.035) * 0.25
    this.height = hipLevel - 0.498 * crouch + bias
    for (const foot of this.boots) {
      const x0 = foot.x - x,
        z0 = foot.z - z
      const v = foot.target.set(
        (cs * x0 - sn * z0) / dressScale - foot.hipX,
        0,
        (sn * x0 + cs * z0 - this.setback) / dressScale,
      )
      // Shorten an overextended stride on abrupt reversals, slow
      // frames and simultaneous crouching and sprinting.
      if (v.lengthSq() > 0.601 ** 2) {
        v.setLength(0.601)
        const a = (v.x + foot.hipX) * dressScale,
          b = v.z * dressScale + this.setback
        foot.x = x + cs * a + sn * b
        foot.z = z - sn * a + cs * b
      }
      const maxY = Math.sqrt((stride - 0.0001) ** 2 - v.lengthSq())
      this.height = Math.min(this.height, foot.lift + dressScale * (heel + maxY))
    }
    for (const foot of this.boots) {
      foot.target.y = heel + (foot.lift - this.height) / dressScale
      foot.solve(foot.side, angle(foot.yaw - yaw))
    }
    const swing = (this.boots[1].target.z - this.boots[0].target.z - 0.1 / dressScale) * 0.674
    if (!reset) this.arm += (clamp(swing, -0.32, 0.32) - this.arm) * (1 - Math.exp(-dt * 22))
  }
}
