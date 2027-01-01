import * as T from 'three'

// The eyes can move over the balustrade while the feet stay on the walk.
// Derive the offset from the view angle, never by integrating over time.
// Collision, footsteps, saves and the next turn use the original stance.
export function balconyView(camera: T.PerspectiveCamera) {
  const feet = new T.Vector2()
  let active = false
  function stand() {
    if (!active) return
    camera.position.x = feet.x
    camera.position.z = feet.y
    active = false
  }
  function look() {
    stand()
    const { position: p, rotation: r } = camera
    const distance = Math.hypot(p.x, p.z)
    if (distance <= 3.172 || distance > 4.2 || r.x >= -0.298 || p.y < 1.28) return
    const x = Math.sin(r.y),
      z = Math.cos(r.y)
    const toward = (p.x * x + p.z * z) / distance
    const { smoothstep } = T.MathUtils
    const delta =
      Math.min(0.416, distance - 3.172) *
      smoothstep(-r.x, 0.298, 0.783) *
      smoothstep(toward, 0.42, 0.925) *
      (1 - smoothstep(distance, 3.67, 4.2)) *
      smoothstep(p.y, 1.28, 1.54)
    if (delta <= 0) return
    active = true
    feet.set(p.x, p.z)
    p.x -= x * delta
    p.z -= z * delta
  }
  function pose() {
    return [
      active ? feet.x : camera.position.x,
      active ? feet.y : camera.position.z,
      camera.rotation.x,
      camera.rotation.y,
    ]
  }
  return { stand, look, pose }
}
