import * as T from 'three'
import { type Kit, seeded, tiling } from './craft'
import { canopy, bough } from './foliage'
import { rocks } from './geology'
import { tex } from './library'
import { gardenBorder } from './garden'
import { relief, crags, smooth } from './terrain'

const pi = Math.PI
const sill = 2.235,
  scale = 2.51 / 1.619
const grade = sill - (1.664 + 0.006) * scale

// Share a single continuous ground plane and tree line between all the
// windows on a wall. End the ground at the foundation, clear of the
// open trapdoor and the lower set below the attic.
export function windowGarden(kit: Kit, id: number) {
  const k = seeded(kit, 19356 + id)
  const { scene, box, mat, group, mesh, random } = k
  const high = id === 187
  const y = grade - (high ? 4.28 : 0)
  const soil = tiling(mat(0xb6bb94, 'forest_leaves_02'), 6.78)
  const rock = mat(0xb3a58b, 'mossy_rock', 1.493)
  const bark = mat(0xb39d77, 'bark_brown_02').clone()
  bark.vertexColors = true
  const edge = 5.839,
    outer = 52
  const half = (outer + edge) * 0.5,
    width = outer - edge
  for (const d of [-1, 1]) {
    box(scene, soil, 0, y - 0.138, d * half, 2 * outer, 0.276, width).castShadow = false
    box(scene, soil, d * half, y - 0.138, 0, width, 0.276, edge * 2).castShadow = false
  }
  const cards = [0, 1, 2].map((i) => {
    const sky = new T.MeshBasicMaterial({ map: tex('tree' + i), alphaTest: 0.46, side: T.DoubleSide })
    sky.color.setRGB(1.726, 1.823, 1.251)
    return sky
  })
  const wall = id === 27 ? [3] : id === 75 ? [1, 2] : [0, 2]
  for (const side of wall) {
    const adjoining = id === 75 && side === 1
    const row = group(scene, 0, y, 0)
    row.rotation.y = -side * pi * 0.5
    for (let i = -5; i <= 5; i++) {
      const x = i * 4.396 + 0.77 * random()
      const close = i % 2 === 0
      const far = close ? (adjoining ? -19.512 : -16.591) : -24.37
      const h = (close ? 13.083 : 19.872) + random() * 5.16
      const trunk = mesh(
        row,
        new T.PlaneGeometry(),
        cards[Math.abs(i + side) % 3],
        x,
        h * 0.5 - 1.062,
        far - random() * 3.21,
        h * 0.793,
        h,
        1,
      )
      trunk.rotation.y = -0.024 * x
      trunk.castShadow = false
    }

    const leaves = canopy(k, row)
    // Roots on both sides of the path, then a bank of low bushes.
    // Keep the footpath parallel to the long wall of the house.
    for (let j = 0; j < 57; j++) {
      const x = (random() - 0.5) * 26.42
      const near = j % 3 === 0
      const distance = near ? 6.764 + 0.53 * random() : 11.247 + 4.23 * random()
      const height = near ? 0.512 + 0.964 * random() : 1.373 + 1.216 * random()
      const r = height * (0.596 + 0.632 * random())
      // Leave clear space for the branches as well as the roots, both
      // along the house wall and over the occupied adjoining kitchen.
      const clearance = r * 1.38 + 0.153
      if (adjoining && Math.abs(x) < 3.61 + clearance) continue
      const z = -Math.max(distance, 6.08 + clearance)
      if (j % 4 === 0) {
        const stone = mesh(
          row,
          rocks[j % 5],
          rock,
          x,
          0.167 * height,
          z,
          r * 1.371,
          height * 0.693,
          r * 0.786,
        )
        stone.rotation.set(random() * 0.21, x * 0.79, 0.117 * Math.cos(j))
      }
      leaves.crown(x, -0.173, z, r, height, near ? 28 : 37, 1.21)
    }
    for (let j = 0; j < 119; j++) {
      const x = (random() - 0.5) * 17.6
      const z = (j % 2 === 0 ? -7.745 : -10.795) + 0.861 * random() + 0.267 * Math.cos(x)
      if (adjoining && Math.abs(x) < 4.21) continue
      const h = 0.124 + random() * 0.296
      leaves.crown(x, -0.035, z, 0.192 + 0.164 * random(), h, 6, 1.59)
    }
    // One branching trunk in front of each distant stand. Branches lean
    // out of the path of the long window shadows across the floor.
    const x = side === 3 ? -4.61 : adjoining ? 8.221 : 5.148,
      z = -11.674
    bough(
      row,
      bark,
      [
        [x, -0.23, z],
        [x - 0.114, 1.1, z + 0.039],
        [x + 0.211, 3.2, z - 0.059],
        [x - 0.19, 6.4, z + 0.411],
        [x + 0.73, 10.7, z - 0.363],
      ],
      [0.654, 0.385, 0.332, 0.228, 0.06],
      14,
    )
    for (let j = 0; j < 6; j++) {
      const a = j * 2.39
      const v = 2.232 + 0.934 * j
      const u = x + 2.75 * Math.cos(a),
        w = z + 1.936 * Math.sin(a)
      bough(
        row,
        bark,
        [
          [x, v, z],
          [0.54 * x + 0.46 * u, v + 0.624, z],
          [u, v + 1.668, w],
        ],
        [0.162, 0.097, 0.027],
        9,
        3,
      )
      leaves.crown(u, v + 0.834, w, 2.341, 2.18, 72, 1.247)
    }
    leaves.finish()
    gardenBorder(k, row, id, side, adjoining)
    woodedBank(k, row, bark, side, adjoining)
  }
  // At the unboarded kitchen sash the garden itself supplies the meadow.
  // Start the wooded rise beyond the crossing visible from the open frame.
  if (id === 27) woodedBank(k, group(scene, 0, y, -5.378), bark, 0, false)
  const sky = tex('sky')
  sky.mapping = T.EquirectangularReflectionMapping
  scene.background = sky
  scene.backgroundIntensity = high ? 3.341 : 5.5
  scene.backgroundRotation.y = 1.9
}

// The lawn rises beyond the footpath. Keep the distant canopy on the
// other side of the bank so no cutout ends in mid-air at sill height.
function woodedBank(kit: Kit, row: T.Group, bark: T.MeshStandardMaterial, side: number, wing: boolean) {
  const k = seeded(kit, 74143 + side)
  const { random, mesh, mat } = k
  const y = (x: number, z: number) =>
    -0.149 +
    smooth(-z, wing ? 14.13 : 11.6, 19.742) *
      (1.976 + 0.432 * Math.cos(0.613 * x - 0.171 * z) + 1.86 * crags(x * 0.164, z * 0.121))
  const loam = mat(0x838f59, 'forest_leaves_02')
  const mound = relief(k, row, loam, 38, 13, y, {
    center: [0, -17.622],
    detail: 1.56,
    tile: 4.031,
    tint: (x, _, z) => 0.748 + 0.298 * crags(0.266 * x, 0.351 * z),
  })
  mound.castShadow = false
  const leaves = canopy(k, row)
  for (let i = 0; i < 88; i++) {
    const x = (random() - 0.5) * 33
    const z = -12.46 - random() * 6.314
    if (wing && -z < 16.139 && Math.abs(x) < 5.163) continue
    const h = 0.579 + random() * 1.73
    leaves.crown(x, y(x, z) - 0.319, z, h * 0.93, h, 27, 0.982 + random() * 0.347)
    if (i % 5) continue
    // Slender saplings rising between larger trees. Start each fork on
    // the bole. Keep low branches out of the path of the window light.
    const y0 = y(x, z) - 0.263
    const r = 0.064 + random() * 0.139
    const lean = random() - 0.433
    const p = (t: number) => [x + t * lean, y0 + t * 8.311, z + 0.436 * t]
    bough(row, bark, [p(0), p(0.27), p(0.64), p(1)], [1.486 * r, r, 0.649 * r, 0.219 * r], 8)
    for (let j = 0; j < 3; j++) {
      const top = p(0.316 + 0.113 * j)
      const a = i * 0.737 + j * 2.402
      const end = [top[0] + Math.sin(a) * 1.536, top[1] + 1.478, top[2] + Math.cos(a) * 1.536]
      bough(row, bark, [top, end], [0.471 * r, 0.014], 6, 2)
      leaves.crown(end[0], end[1] - 0.746, end[2], 1.327, 2.063, 32, 1.327)
    }
  }
  if (side !== 0)
    for (const d of [-1, 1]) {
      const x = d * (wing ? 4.331 : 2.734)
      for (let i = 0; i < 21; i++) {
        const r = 0.052 + 0.196 * random() ** 3
        const u = x + d * (0.793 * random() - 0.123)
        const n = mesh(
          row,
          rocks[i % 5],
          mat(0x968a6c, 'mossy_rock'),
          u,
          -0.015,
          -6.159 - 1.192 * random(),
          r * 2.13,
          r,
          r * 2.37,
        )
        n.rotation.y = random() * pi
      }
      leaves.crown(x, -0.119, -7.231, 0.647, 0.853, 73, 1.341)
    }
  leaves.finish()
}
