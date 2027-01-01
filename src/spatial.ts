import type { SoundPoint } from './effects'

export type Locate = () => SoundPoint | undefined

// The Web Audio listener stays at the origin looking down -Z. Re-evaluate
// each anchored sound in the camera frame. A short ramp avoids zipper noise
// during fast turns or if a frame is missed. Do not enqueue automation at rest.
export function follow(pan: PannerNode, locate: Locate, previous: SoundPoint) {
  return () => {
    const next = locate()
    // A destroyed object may leave a short tail. Keep its last good position.
    if (!next) return false
    const [x, y, z] = next
    const dx = x - previous[0],
      dy = y - previous[1],
      dz = z - previous[2]
    if (dx * dx + dy * dy + dz * dz > 0.000025) {
      const now = pan.context.currentTime
      pan.positionX.setTargetAtTime(x, now, 0.013)
      pan.positionY.setTargetAtTime(y, now, 0.013)
      pan.positionZ.setTargetAtTime(z, now, 0.013)
      previous = next
    }
    return true
  }
}
