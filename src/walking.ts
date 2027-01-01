import type { State } from './world'

type Point = { x: number; z: number }
type Passage = Point & { dir: string; approach?: 1 | -1; lookDown?: boolean }
export const crossingTime = 1250

// Only directions already offered by the story can be walked. Some
// remain on the compass when an attempt costs a turn but goes nowhere.
// Keep those, boat travel and the one-way maze drops deliberate clicks.
export function passages(s: State, markers: Passage[]): Passage[] {
  if (s.dark || s.boat || s.quit || s.epilogue) return []
  const room = s.here
  const visible = (id: number) => s.visible.find((o) => o.id === id)
  const troll = visible(150)
  const routes = markers.filter(({ dir }) => {
    const exit = s.exits.find((e) => e.dir === dir)
    if (!exit?.to) return false
    if (room === 127 && dir !== 'south' && troll && !troll.fallen) return false
    if (room === 38 && dir === 'south' && visible(211)) return false
    if (exit.to === 202 && !s.rainbow) return false
    if (exit.to === 95 && !s.lowTide) return false
    if (exit.to === 86) return false
    if ((exit.to === 249 && room === 8) || (exit.to === 8 && room === 249)) return !s.inventory.length
    return true
  })
  // A window or flight of stairs can only be entered from the front.
  // Never derive a command from the primary action on a nearby object.
  function climb(dir: string, x: number, z: number, approach: 1 | -1) {
    if (s.exits.some((e) => e.dir === dir)) routes.push({ x, z, dir, approach, lookDown: room === 75 })
  }
  if (visible(243)?.open) {
    if (room === 85) climb('in', 3.228, -6.492, -1)
    if (room === 27) climb('out', 0, -5.662, -1)
  }
  if (room === 27) climb('up', -4.035, 0.236, 1)
  if (room === 187) climb('down', -3.2, 3.021, -1)
  if (visible(240)?.open) {
    if (room === 75) climb('down', 0, 0.98, -1)
    if (room === 33) climb('up', 2.201, 1.112, -1)
  }
  return routes
}

export function straightAhead(keys: Set<string>) {
  return (
    keys.has('KeyW') &&
    !keys.has('KeyS') &&
    !keys.has('KeyA') &&
    !keys.has('KeyD') &&
    !keys.has('ArrowLeft') &&
    !keys.has('ArrowRight')
  )
}

// Work in metres, independent of the canvas size and field of view.
// Stop just inside the approach so even a sprint leaves the full time
// to cancel. A sign may hang over steps or a ledge beyond solid ground.
export function approach(
  routes: Passage[],
  p: Point,
  yaw: number,
  pitch: number,
  canStand: (x: number, z: number) => boolean,
) {
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw)
  let nearest: Passage | undefined
  let limit = 2.8
  for (const route of routes) {
    const dx = route.x - p.x,
      dz = route.z - p.z
    const distance = Math.hypot(dx, dz)
    if (distance >= limit) continue
    const forward = fx * dx + fz * dz
    const offset = Math.abs(fx * dz - fz * dx)
    if (route.approach) {
      if (distance > 1.42 || fz * route.approach < 0.85 || dz * route.approach < 0) continue
      if (Math.abs(dx) > 0.68 || offset > 0.68) continue
      // Descending through the middle of the living room also requires
      // looking down into the open hatch.
      if (route.lookDown && pitch > -0.36) continue
    } else {
      if (forward < 0.87 * distance || offset > 0.72 || distance < 0.01) continue
      if (distance > 1.32) {
        // If more floor lies beyond an obstacle, the player has reached
        // furniture or a bend in the path, not the edge of the room.
        let floor = false
        for (let d = 0.32; d < distance; d += 0.24) {
          if (canStand(p.x + (d * dx) / distance, p.z + (d * dz) / distance)) {
            floor = true
            break
          }
        }
        if (floor) continue
      }
    }
    if (route.dir !== 'down' && pitch < -0.92) continue
    if (route.dir !== 'up' && pitch > 0.86) continue
    nearest = route
    limit = distance
  }
  return nearest
}

// Advance from rendered frames, never a delayed callback. A slow frame
// cannot consume the whole warning, nor can time spent in a hidden tab.
export function crossing() {
  let target: Passage | undefined
  let elapsed = 0
  function cancel() {
    const pending = !!target
    target = undefined
    elapsed = 0
    return pending
  }
  function step(next: Passage, delta: number) {
    if (target !== next) {
      target = next
      elapsed = 0
    } else {
      elapsed += Math.min(250, delta)
    }
    return Math.min(1, elapsed / crossingTime)
  }
  return { step, cancel }
}

const climbs: Record<string, string> = {
  in: 'Climbing inside',
  out: 'Climbing outside',
  up: 'Climbing up',
  down: 'Climbing down',
}
export function direction(dir: string) {
  return dir.length === 2 ? dir.toUpperCase() : dir.charAt(0).toUpperCase() + dir.slice(1)
}
export function walkingLabel(dir: string) {
  return climbs[dir] || 'Going ' + direction(dir)
}
