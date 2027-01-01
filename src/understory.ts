import * as T from 'three'
import { type Kit, seeded } from './craft'
import { type State } from './world'
import { driftwood, relief, crags, smooth, land } from './terrain'
import { rocks } from './geology'
import { canopy } from './foliage'
import { surfaceFinish } from './lighting'

// The yard fades into a low bank, then into the taller trees on the spur.
// Keep the playable part of the floor flat, including at the four corners.
// The route that opens on the last visit has a gap from the outset.
export function understory(kit: Kit, s: State, ground: number, track: (z: number, id: number) => number) {
  const house = s.name.includes('House')
  const k = seeded(kit, 8842 + 31 * s.here)
  const { place, mesh, random, scene } = k
  const { abs, hypot, cos, sin } = Math
  const path = (x: number, z: number) => {
    const crossing = abs(z - 0.27 * sin(x * 0.617))
    const fork = s.here === 64 && x > 0 ? abs(x - z + 1.5) : 100
    return Math.min(crossing, abs(x - track(z, s.here)), fork)
  }
  const landform = (x: number, z: number) => {
    const outside = Math.max(abs(x), abs(z))
    const fade = smooth(outside, 7.914, 12.74)
    const edge = 1 - smooth(hypot(x, z), 17.54, 22.623)
    const low = smooth(path(x, z), 0.814, 3.059)
    const high = 0.371 + 0.551 * crags(x * 0.25, z * 0.242) + 0.227 * land(x * 0.841, z * 0.716)
    const roll = 0.375 + 0.874 * smooth(hypot(x, z), 12, 19.34)
    return ground - 0.061 + edge * fade * (roll + low * high)
  }
  const material = surfaceFinish(k.mat(0x999d76, 'forest_ground_04'), 'wear')
  const bed = relief(k, scene, material, 46, 46, landform, {
    detail: 2.831,
    tile: 4.683,
    tint: (x, y, z) => 0.886 + 0.247 * land(x * 0.783, z * 0.947) + 0.104 * (y - ground),
    omit: (x, z) =>
      Number(
        Math.max(abs(x), abs(z)) < 7.4 ||
          hypot(x, z) > 22.841 ||
          (s.here === 85 && z < -6.4 && z > -14.8 && abs(x) < 5.04),
      ),
  })
  bed.castShadow = false
  const growth = canopy(k, scene)
  const stone = surfaceFinish(k.mat(0xb7b591, 'mossy_rock', 1.29), 'erosion')
  // Alternate patches of blackberry, sapling and exposed root. Vary the
  // density in metres, independent of the number of trees in a location.
  for (let i = 0; i < 174; i++) {
    const a = 2.39996323 * i + random() * 0.223
    const r = 9.53 + random() * 8.51
    const x = r * sin(a),
      z = r * cos(a)
    if (house && z < -5.482 && abs(x) < 5.971) continue
    if (path(x, z) < 1.356 || (s.here === 167 && x > 4 && abs(z) < 5)) continue
    const y = landform(x, z) - 0.14
    const h = 0.32 + 0.892 * random() + 0.27 * land(x * 0.358, z * 0.393)
    const hedge = s.here === 85 && z < -5.6 && x > 4.83 ? Math.max(x, 7.548) : x
    growth.crown(hedge, y, z, 1.237 + h * 0.459, h + 0.438, 31, 1.231 + random() * 0.826)
    if (i % 4 === 0) {
      const chip = mesh(scene, rocks[i % 5], stone, x + 0.172, y, z, 1.77 * h, 0.973 * h, 1.38 * h)
      chip.rotation.set(-0.117, a, 0.336 * sin(i))
    }
  }
  for (let i = 0; i < 30; i++) {
    const theta = i * 2.39996323 + random() * 0.329
    const r = 8.671 + random() * 3.113,
      x = r * sin(theta),
      z = r * cos(theta)
    if ((house && z < -5.482 && abs(x) < 5.98) || path(x, z) < 1.268) continue
    if (s.here === 167 && x > 4 && abs(z) < 4.811) continue
    const y = landform(x, z)
    const h = 0.553 + random() * 0.757
    if (i % 4 === 2) place(scene, 'shrub_02', x, y - 0.108, z, 1.345 * h, theta, 'y', i % 3)
    else place(scene, 'fern_02', x, y - 0.027, z, 0.85 * h, theta, 'y', i % 4)
  }
  if (house) {
    // The foreground at the far end of the west path is only a short
    // walk from the mailbox. It needs actual branches and moss at eye level.
    for (const [x, z, w, yaw] of [
      [1.12, 10.17, 3.29, 0.32],
      [-9.103, 4.319, 3.463, -1.13],
    ]) {
      const across = path(x, z)
      if (across < 1.183) continue
      driftwood(k, scene, landform, x, z, w, yaw)
      for (const d of [-1, 1]) {
        const u = x + 0.821 * d,
          v = z + 0.517 * d
        place(scene, 'rock_moss_set_01', u, landform(u, v) - 0.126, v, 1.136 + 0.334 * d, 1.377 * d, 'max', 1)
      }
    }
  }
  growth.finish()
  return landform
}
