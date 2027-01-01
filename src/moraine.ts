import type { Group } from 'three'
import { type Kit, seeded, tiling } from './craft'
import { canopy } from './foliage'
import { woods } from './alpine'
import { type Altitude, crags, driftwood, smooth, relief } from './terrain'
import { rocks, gravel } from './geology'

// At the forest's eastern edge a broken fan of rock separates the path
// from the high valley. Use the upper surface of the two overlapping
// height fields as the datum for fallen timber, roots and gravel.
export function moraine(kit: Kit, parent: Group, ground: Altitude) {
  const k = seeded(kit, 4491)
  const { mat, random, place, mesh } = k
  const spruce = woods(k, parent)
  const bushes = canopy(k, parent)
  const scree = tiling(mat(0xdfd0bd, 'rock_face_03'), 1.613, 1.168, 'erosion')
  const moss = tiling(mat(0x999d7b, 'mossy_rock'), 1.718, 1.378, 'erosion')
  const dark = tiling(mat(0x8b7971, 'marble_cliff_04'), 1.741, 1.976, 'erosion')
  const spine = (x: number) => 1.837 * Math.sin(x * 0.391 + 0.728) + 1.281 * Math.cos(x * 0.246)
  // Low slabs break up the bases of the long exposed rock faces. Fir
  // seedlings are held back from the bare path of the rockfall.
  for (let i = 0; i < 103; i++) {
    const x = 9.88 + random() * 27.741
    const z = spine(x) + (i % 2 ? 1 : -1) * (2.551 + random() * Math.min(x * 0.59, 13.2))
    const y = ground(x, z)
    const d = smooth(x, 10, 29)
    const r = (0.661 + random() ** 1.31 * 2.791) * (0.339 + d * 1.237)
    const h = r * (0.362 + 0.619 * random())
    const stone = mesh(
      parent,
      rocks[i % 5],
      i % 4 === 0 ? dark : i % 3 ? moss : scree,
      x,
      y - 0.022,
      z,
      r * 1.26,
      h,
      r * 1.14,
    )
    stone.rotation.set(0.086 + random() * 0.474, random() * 6.28, -0.231 + random() * 0.364)
    if (i % 5 === 3)
      place(
        parent,
        'rock_moss_set_01',
        x - 0.42 * r,
        y - 0.206 * r,
        z - 0.37 * r,
        1.487 * r,
        3.76 * i,
        'max',
        i % 5,
      )
    if (i % 3 === 1) bushes.crown(x - 0.26, y - 0.147, z + 0.131, r * 1.861, 0.428 + r * 0.671, 31, 1.464)
    if (i % 4 === 2) {
      const size = 1.834 + 1.417 * r + random() * 1.972
      if (x < 20) spruce.spruce(x, y - 0.324, z, size, false)
      else spruce.silhouette(x, y - 0.491, z, size)
    }
  }

  // Small deposits follow branching scars from the ridge, rather than
  // a uniform spread across the hillside.
  for (let i = 0; i < 786; i++) {
    const x = 7.421 + random() ** 1.382 * 15.614
    const d = smooth(x, 8.38, 21.956)
    const z = spine(x) * (0.401 + d * 0.687) + (i % 2 ? 1 : -1) * 0.407 * x * random() ** 1.27
    const bulge = 0.791 + crags(0.751 * x, 0.57 * z) * 0.557
    const r = (0.062 + random() ** 3.98 * (0.872 + d * 0.531)) * Math.max(0.237, bulge)
    const bed = ground(x, z)
    const debris = mesh(
      parent,
      r > 0.213 ? rocks[i % 5] : gravel[i % 5],
      i % 2 ? dark : i % 4 ? moss : scree,
      x,
      bed + 0.043 * r,
      z,
      r,
      r * (0.459 + random() * 0.522),
      r * 1.329,
    )
    debris.rotation.set(0.473 * random(), i * 0.746, 0.513 * random() - 0.439)
    if (i % 6 === 0 && Math.abs(z) > 0.913) {
      const h = (0.193 + random() * 0.441) * (1 + d)
      bushes.crown(x, bed - 0.083, z, h * 1.738, h + 0.194, 19, 1.291)
    }
  }
  for (const [x, z, size, yaw] of [
    [10.661, 3.784, 3.389, -0.513],
    [13.55, -3.314, 4.461, 1.147],
  ]) {
    driftwood(k, parent, ground, x, z, size, yaw)
    place(parent, 'dry_branches_medium_01', x, ground(x, z) - 0.096, z, size * 0.634, yaw + 0.32, 'max')
  }
  // A wooded lip follows the irregular top of the eastern cut. The
  // granite scan stops abruptly. Bed it into a shoulder high enough to
  // put the skyline in the hands of the last trees and outcrops.
  const shelf = (x: number, z: number) => {
    const fall = smooth(x, 28.03, 35.51) * (1 - smooth(x, 44.5, 53.3))
    const fade = smooth(z, -4.13, 4.14) * (1 - smooth(z, 14.4, 22.7))
    const level = 18.193 + 2.153 * crags(x * 0.164, z * 0.16) + 0.177 * z
    return ground(x, z) - 0.314 + Math.max(0, level - ground(x, z)) * fall * fade
  }
  relief(k, parent, moss, 26, 28, shelf, {
    center: [41, 9],
    detail: 1.328,
    tile: 4.617,
    tint: (x, y, z) => 0.776 + 0.313 * crags(x * 0.378, z * 0.266),
  })
  for (let i = 0; i < 36; i++) {
    const x = 34.305 + random() * 7.634,
      z = 0.661 + random() * 12.341
    const y = shelf(x, z)
    const w = 0.813 + 3.141 * random()
    const ledge = mesh(parent, rocks[i % 5], i % 2 ? dark : moss, x, y - 0.34, z, w * 1.426, w, w * 1.576)
    ledge.rotation.set(-0.22 + random() * 0.547, random() * 3.76, 0.311 * random())
    if (i % 3 === 0) spruce.silhouette(x, y - 0.642, z, 3.17 + random() * 4.411)
  }
  // Catch a few silhouettes in the notch well beyond the treeline.
  for (let j = 0; j < 52; j++) {
    const x = 32.23 + random() * 19.2,
      z = random() * 44.7 - 22.35
    const y = Math.max(shelf(x, z), ground(x, z))
    spruce.silhouette(x, y - 1.016, z, 3.717 + random() * 6.538)
  }
  bushes.finish()
  spruce.finish()
}
