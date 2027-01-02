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

// World metres per second before any reduction for a partial stick push.
export function travelSpeed(running: boolean) {
  return running ? 5.3 : 2.9
}

export function movementSeconds(ms: number) {
  return Math.min(60, ms) / 1000
}

const probeSpacing = 0.06
type Floor = (x: number, z: number) => boolean
type Arrival = { route: Passage; remaining: number; fx: number; fz: number }

// Find the first obstruction, including thin ones with free floor behind
// them. Return the walkable side of the boundary to within a few mm.
function edge(p: Point, fx: number, fz: number, reach: number, canStand: Floor) {
  const clear = (d: number) => canStand(p.x + d * fx, p.z + d * fz)
  let near = 0
  while (near < reach) {
    let far = Math.min(near + probeSpacing, reach)
    if (clear(far)) {
      near = far
      continue
    }
    while (far - near > 0.001) {
      const mid = (near + far) / 2
      if (clear(mid)) near = mid
      else far = mid
    }
    return near
  }
}

// Signs can hang over a ledge or stand inside the edge of a clearing.
// Aim through the sign, but time the walk to the actual end of the path.
function forecast(
  routes: Passage[],
  p: Point,
  fx: number,
  fz: number,
  reach: number,
  pitch: number,
  canStand: Floor,
  active?: Arrival,
): Arrival | undefined {
  let nearest: Arrival | undefined
  let boundary: number | undefined
  for (const route of routes) {
    if (route.dir !== 'down' && pitch < -0.92) continue
    if (route.dir !== 'up' && pitch > 0.86) continue
    if (route.lookDown && pitch > -0.36) continue
    // Keep a straight approach aimed at the same physical edge, even
    // when we pass the sign or change pace. Recheck after steering.
    if (active?.route === route && fx * active.fx + fz * active.fz > 1 - 1e-8) return active
    const dx = route.x - p.x,
      dz = route.z - p.z
    const forward = fx * dx + fz * dz
    const offset = Math.abs(fx * dz - fz * dx)
    if (offset > 0.72 || forward > reach + 2.8) continue
    let remaining: number
    if (route.approach) {
      // A landing or open hatch can be in the middle of the floor.
      // Stop at its entry plane even if more floor lies beyond.
      if (fz * route.approach < 0.85 || dz * route.approach < -0.001) continue
      const plane = Math.max(0, dz / fz)
      if (Math.abs(dx - fx * plane) > 0.68) continue
      remaining = edge(p, fx, fz, Math.min(plane, reach), canStand) ?? plane
      if (remaining > reach || Math.hypot(dx - fx * remaining, dz - fz * remaining) > 1.42) continue
    } else {
      // Require outward motion. The sign can be on either side of the
      // player after a stop and restart on a diagonal through the exit.
      const outward = fx * route.x + fz * route.z
      if (outward <= 0) continue
      if (Math.abs(forward) < 0.87 * Math.hypot(dx, dz) && outward < 0.87 * Math.hypot(route.x, route.z))
        continue
      boundary ??= edge(p, fx, fz, reach, canStand) ?? Infinity
      if (boundary > reach || forward - boundary > 2.8) continue
      remaining = boundary
    }
    // Reject furniture or a bend if there is more floor on the way to
    // the sign. Allow for the sign's own footing on the far bank.
    let obstructed = false
    for (let d = remaining + probeSpacing; d < forward - 0.24; d += probeSpacing) {
      if (canStand(p.x + fx * d, p.z + fz * d)) {
        obstructed = true
        break
      }
    }
    if (!obstructed && (!nearest || remaining < nearest.remaining)) nearest = { route, remaining, fx, fz }
  }
  return nearest
}

// Advance from rendered frames, never a delayed callback. A slow frame
// cannot consume the whole warning, nor can time spent in a hidden tab.
export function crossing() {
  let target: Arrival | undefined
  let elapsed = 0
  let startDistance = 0
  function cancel() {
    const pending = !!target
    target = undefined
    elapsed = 0
    return pending
  }
  function advance(routes: Passage[], p: Point, velocity: Point, pitch: number, canStand: Floor, ms: number) {
    const speed = Math.hypot(velocity.x, velocity.z)
    if (!speed) return
    // Include this frame's movement so the first visible warning is
    // within one step of exactly 1.25 seconds from the boundary.
    const step = speed * movementSeconds(ms)
    const reach = (speed * crossingTime) / 1000 + step
    const next = forecast(routes, p, velocity.x / speed, velocity.z / speed, reach, pitch, canStand, target)
    if (!next) return
    // On a tested path the camera and the bar can share the same clock,
    // even at low frame rates. Stop at the edge on shorter approaches.
    const continuing = target?.route === next.route
    const delta = Math.min(250, ms)
    const travel = Math.min(next.remaining, continuing ? (speed * delta) / 1000 : step)
    const x = p.x + travel * next.fx,
      z = p.z + travel * next.fz
    if (travel && !canStand(x, z)) return
    p.x = x
    p.z = z
    next.remaining -= travel
    if (!continuing) startDistance = next.remaining
    elapsed = continuing ? elapsed + delta : 0
    target = next
    // Easing off the stick must never transfer a player mid-room.
    const covered = next.remaining ? 1 - next.remaining / Math.max(startDistance, next.remaining) : 1
    return { dir: next.route.dir, travel, progress: Math.min(covered, elapsed / crossingTime) }
  }
  return { advance, cancel }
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
