import { moraine } from './moraine'
import { landingBranch } from './oak'
import * as T from 'three'
import type { State } from './world'
import { type Kit, turn, seeded } from './craft'
import { peaks, sky, woods } from './alpine'
import { tex } from './library'
import { bough, canopy, trees } from './foliage'
import { crags, relief, smooth, land } from './terrain'
import { surfaceFinish } from './lighting'
import { gravel, rocks } from './geology'

const pi = Math.PI,
  tau = pi * 2

// The forest has three distinct boundaries in Release 119. The mountain
// wall lies due east, the path north to the clearing is overgrown, and two
// of the ways out of the southern wood are obstructed by fallen trees.
// The house sits above the tree line on a small spur. Use one survey
// around the building and rotate it to each of the four compass views.
export function ridge(kit: Kit, id: number) {
  const k = seeded(kit, 338)
  const { random, scene, group } = k
  const belt = group(scene)
  belt.rotation.y = id === 64 ? 0 : id === 137 ? -pi * 0.5 : id === 209 ? pi * 0.5 : pi
  scene.fog = new T.FogExp2(0xc1c5b8, 0.0163)
  sky(k, 0.942)
  peaks(k, belt, 92, -12.6, 43, 4.781, new T.Color(0.214, 0.258, 0.317))
  const timber = woods(k, belt)
  const floor = k.mat(0x686a43, 'forest_ground_04')
  const hills = (x: number, z: number) => {
    const r = Math.hypot(x, z)
    const fade = smooth(r, 11, 45)
    return -0.369 + fade * (7.1 + 4.2 * crags(x * 0.04 + 1.6, z * 0.051) + 1.41 * land(x * 0.181, z * 0.176))
  }
  const apron = relief(k, belt, floor, 112, 112, hills, {
    tile: 8.619,
    detail: 0.557,
    omit: (x, z) => Number(x * x + z * z < 10 * 10),
  })
  apron.castShadow = false
  apron.userData.noBake = true
  for (let i = 0; i < 661; i++) {
    const a = 2.4 * i + random() * 0.217
    const r = 16.71 + random() * 35.581,
      x = r * Math.sin(a),
      z = r * Math.cos(a)
    const notch = smooth(Math.abs(x) * 0.413 - z * 0.93, 4.3, 27.34)
    const h =
      (0.651 + 0.321 * notch) *
      (0.884 + 0.227 * Math.sin(a * 4.7) * Math.sin(a * 0.3)) *
      (7.746 + 8.557 * random())
    const y = hills(x, z) - 0.54
    if (i % 6 === 0 && r < 29) timber.spruce(x, y, z, h, i % 18 === 0)
    else if (r > 31.167) timber.silhouette(x, y, z, h * 0.931)
  }
  copse(k, belt, hills)
  const young = woods(seeded(kit, 2571), belt)
  for (let i = 0; i < 27; i++) {
    const a = i * 2.3999633 + 0.161 * Math.sin(i * 3.81)
    const r = 14.67 + 4.619 * (1 + Math.sin(a * 2.34))
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    young.spruce(x, hills(x, z), z, 7.813 + 5.413 * Math.pow(Math.sin(i * 3.57), 2), false)
  }
  young.finish()
  timber.finish()
}

export function mountainSky(k: Kit) {
  const { scene } = k
  scene.fog = new T.FogExp2(0xb5c8d4, 0.0137)
  sky(k)
  peaks(k, scene, 92, -16, 99.7, 1.846)
  const edge = seeded(k, 8731)
  const foothills = edge.group(scene)
  const slopes = (x: number, z: number) => {
    const rise = smooth(Math.hypot(x, z), 14.88, 42)
    return -0.437 + rise * (7.406 + 4.486 * crags(x * 0.061, z * 0.046) + 1.673 * land(x * 0.157, z * 0.183))
  }
  const bed = relief(edge, foothills, k.mat(0x697349, 'forest_ground_04'), 98, 98, slopes, {
    detail: 0.561,
    tile: 7.41,
    omit: (x, z) => Number(x * x + z * z < 14 * 14 || x > 0.61 * Math.abs(z)),
  })
  bed.castShadow = false
  bed.userData.noBake = true
  copse(edge, foothills, slopes, true)
  const stand = woods(edge, foothills)
  for (let i = 0; i < 518; i++) {
    const a = i * 2.39996 + 0.113 * edge.random()
    if (Math.cos(a) > 0.681) continue
    const r = 16.863 + 29.141 * edge.random(),
      x = r * Math.cos(a),
      z = r * Math.sin(a)
    const h = 8.679 + edge.random() * 9.617
    const y = slopes(x, z) - 0.423
    if (r < 22.5 && i % 6 === 0) stand.spruce(x, y, z, h, false)
    else if (r > 24.1) stand.silhouette(x, y, z, h)
  }
  stand.finish()
}

export function boundary(
  k: Kit,
  s: State,
  b: ReturnType<typeof trees>,
  shrubs: ReturnType<typeof canopy>,
  shelf: (x: number, z: number) => number,
) {
  const { scene, group, random, mat, mesh, place, block } = k
  const id = s.here
  if (id === 167) {
    const rockslope = group(scene, 0, 0, 0, 118)
    const timber = woods(k, rockslope)
    const granite = surfaceFinish(mat(0xc5b59e, 'rock_face_03'), 'erosion')
    const mark = (x: number, z: number) =>
      smooth(x, 7, 27) * (4.677 + 3.763 * crags(0.111 * x, z * 0.064)) + smooth(x, 16, 51) * 6.17 - 0.739
    const bed = (x: number, z: number) => Math.max(-0.006, shelf(x, z), mark(x, z))
    relief(k, rockslope, granite, 54, 103, mark, { center: [30.87, 0], tile: 6.782, detail: 1.281 })
    for (let i = 0; i < 34; i++) {
      const x = 13.81 + random() * 21,
        z = random() * 74 - 37
      const w = (3.74 + 6.62 * random()) * (0.372 + 0.674 * smooth(Math.abs(z), 2.28, 11.868))
      const boulder = mesh(rockslope, rocks[i % 5], granite, x, mark(x, z), z, w, w * 1.123, w * 1.696)
      boulder.rotation.y = i
      if (i % 2 === 0)
        place(
          rockslope,
          i % 4 ? 'namaqualand_cliff_02' : 'rock_face_02',
          x,
          mark(x, z) - 2.271,
          z,
          w * 1.88,
          -pi * 0.41 + random() * 0.172,
          'max',
        )
    }
    for (let i = 0; i < 219; i++) {
      const u = random()
      const x = 8.932 + 31.383 * u,
        z = (random() - 0.5) * 69.333
      if (Math.abs(z) < 9.31 && i % 11 !== 1) continue
      const y = bed(x, z)
      const height = 3.221 + random() * 14.711
      if (i % 23 === 5) timber.spruce(x, y - 0.682, z, height, false)
      else timber.silhouette(x, y - 0.421, z, height)
    }
    for (const d of [-1, 1]) {
      const z = d * 5.431
      timber.spruce(6.023, 0, z, 16.442 + d * 4, true)
      block(6.023, z, 1.124, 1.124)
      place(rockslope, 'rock_moss_set_01', 5.663, -0.279, d * 3.349, 3.176, 1.843 * d, 'max', 2)
      block(5.663, d * 3.349, 1.793, 1.973)
    }
    timber.finish()
    moraine(k, rockslope, bed)
    // A margin of loose scree at the end of the footpath.
    for (let j = 0; j < 260; j++) {
      const x = 4.467 + random() * 4.31,
        z = random() * 8 - 4
      const w = 0.06 + 0.034 * (x - 4.467) + 0.963 * random() ** 4
      const chip = mesh(
        rockslope,
        w > 0.341 ? rocks[j % 5] : gravel[j % 5],
        granite,
        x,
        0.063 * w,
        z,
        w,
        w * 0.851,
        w * 1.32,
      )
      chip.rotation.y = j
    }
  }

  if ([32, 221].includes(id)) {
    const layers = canopy(k, scene)
    for (let j = 0; j < 9; j++) {
      const x = j % 2 ? 4.667 + random() * 3.618 : -4.387 - random() * 3.437
      const z = (j - 4) * 1.936
      if (Math.abs(z) < 1.237) continue
      const h = 12.017 + random() * 6.413
      b.trunk(x, z, h, 0.393 + random() * 0.399)
      if ((id === 32 && j === 2) || (id === 221 && j === 5))
        landingBranch(k, b.bark, id, x + 0.118, z + 0.084)
      for (let i = 0; i < 7; i++) {
        const branch = [x + 0.083, h * 0.414, z]
        const tip = [x * 0.49 + random() * 0.863, h * 0.561 + random() * 1.334, z + (random() - 0.5) * 4]
        bough(scene, b.bark, [branch, tip], [0.111, 0.014])
        layers.crown(tip[0], tip[1], tip[2], 2.671, 1.387, 25, 1.061)
      }
    }
    layers.finish()
    if (id === 32) {
      for (let j = 0; j < 5; j++)
        b.trunk(j * 1.576 - 3, -8.176 - random() * 1.32, 13.024 + random() * 4.228, 0.383 + 0.214 * random())
      place(scene, 'pine_roots', -2.187, -0.19, -3.272, 2.74, 1.434, 'max')
      block(-2.187, -3.272, 1.414, 1.234)
      for (let j = 0; j < 14; j++) {
        const x = j * 0.659 - 4.11
        shrubs.crown(x, -0.166, -6.086 - random(), 1.56, 2.472, 72)
      }
    } else {
      // Storm-felled trees, still holding a few branches.
      for (let j = 0; j < 2; j++) {
        const east = j === 0
        const snag = group(scene, east ? 5.32 : 0, 0.113, east ? 0 : 5.816)
        snag.rotation.y = east ? pi * 0.5 : -0.091
        place(snag, 'dead_tree_trunk_02', 0, -0.022, 0, 6.391, -0.089, 'max')
        bough(
          snag,
          b.bark,
          [
            [-4.76, 1.858, -0.482],
            [-3.644, 1.413, -0.119],
            [0.117, 0.835, 0.153],
            [4.841, 0.283, -0.573],
          ],
          [0.406, 0.381, 0.331, 0.172],
          16,
        )
        for (let i = 0; i < 14; i++) {
          const x = i * 0.64 - 4.46
          const y = 0.83 - 0.147 * x
          const pt = [x - 0.976, y + 0.326 + 0.851 * random(), 0.362 + random()]
          bough(
            snag,
            b.bark,
            [[x, y, -0.084], pt, [pt[0] - 0.434, pt[1] + 0.601, pt[2] - 0.074]],
            [0.093, 0.059, 0.008],
          )
          place(snag, 'dry_branches_medium_01', x, 0.053, 0.681, 1.453 + random(), i, 'max')
        }
        place(snag, 'pine_roots', -3.626, -0.419, 0.141, 3.93, 1.13, 'max')
        block(snag.position.x, snag.position.z, east ? 1.943 : 8.851, east ? 8.851 : 1.943)
      }
    }
  }
  if (id === 87) {
    for (let j = 0; j < 13; j++) {
      const z = -8.56 + j * 1.484
      const x = 15.312 + 1.472 * Math.cos(j * 3)
      const w = 3.47 + 1.781 * Math.cos(j * 1.372)
      mesh(
        scene,
        rocks[j % 5],
        mat(0x755d43, 'forest_ground_06'),
        x,
        -0.452,
        z,
        w * 1.553,
        1.294,
        w * 1.242,
      ).rotation.y = j
      if (Math.abs(z) > 1.632) shrubs.crown(x - 1.14, 0.074, z, 1.691, 1.241, 52, 1.69)
    }
    b.trunk(3.913, -3.286, 17.513, 0.704)
    b.trunk(2.063, 4.466, 12.154, 0.643)
    landingBranch(k, b.bark, 87, 2.161, 4.542)
    for (let i = 0; i < 10; i++) {
      const a = tau * random()
      const z = 5.62 * Math.sin(a),
        x = 7.433 * Math.cos(a)
      if (x > 0 && Math.abs(z) < 3.21) continue
      shrubs.crown(x, 0, z, 1.51, 1.247, 93, 1.421)
    }
  }
  if (id === 238) {
    shrubs.crown(0.231, 4.169, 6.208, 2.467, 1.622, 143, 1.51)
    place(scene, 'pine_roots', -2.088, -0.13, -2.161, 2.876, -0.39, 'max')
  }
  if ([32, 238, 221, 87, 160].includes(id)) {
    const ivory = mat(0xe4bc8b, 'leather_white', 0.431)
    const cap = mat(0xad502a, 'leather_white', 0.513)
    // Nested shelves of old bracket fungi on the exposed tree roots.
    const base =
      id === 238 ? [-1.316, -1.977] : id === 87 ? [3.386, -2.773] : [id % 2 ? 2.715 : -2.741, -2.33]
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39
      const r = random() * 0.612
      const g = group(scene, base[0] + r * Math.sin(a), 0.003, base[1] + r * Math.cos(a))
      const w = 0.322 + 0.571 * random()
      g.scale.setScalar(w)
      g.rotation.z = 0.417 * Math.sin(a)
      turn(
        g,
        ivory,
        0,
        0,
        0,
        [
          [0.027, 0],
          [0.021, 0.077],
          [0.011, 0.147],
          [0.017, 0.211],
          [0.11, 0.223],
        ],
        10,
      )
      turn(
        g,
        i % 3 ? cap : ivory,
        0,
        0.219,
        0,
        [
          [0.109, 0],
          [0.11, 0.019],
          [0.084, 0.066],
          [0.036, 0.084],
          [0, 0.088],
        ],
        14,
      )
    }
  }
}
// The broad-leaf crowns on the near side of the ridge are from the same
// species seen through the windows. One camera-independent cross per tree
// and a light gradient from the lower trunk to the sunlit crown.
function copse(k: Kit, p: T.Group, ground: (x: number, z: number) => number, pass = false) {
  const { random } = seeded(k, 463)
  for (let kind = 0; kind < 3; kind++) {
    const map = tex('tree' + kind)
    const pos = [],
      uv = [],
      index = [],
      color = []
    for (let i = 0; i < 76; i++) {
      const a = i * 2.399963 + kind * 1.37
      const r = 17.273 + random() * 19.443
      const x = r * Math.sin(a),
        z = r * Math.cos(a)
      if (pass && x > Math.abs(z) * 0.641) continue
      const h = (9.173 + random() * 10.219) * (kind === 1 ? 0.712 : 1)
      const y = ground(x, z) - 1.49
      const sun = 0.534 + random() * 0.776
      const tint = kind === 1 ? [1.62, 1.32, 0.941] : [0.937, 1.104, 0.957]
      for (let j = 0; j < 2; j++) {
        const angle = a + j * pi * 0.5
        const width = h * (0.331 + 0.059 * random())
        const dx = width * Math.cos(angle),
          dz = -width * Math.sin(angle)
        const offset = pos.length / 3
        pos.push(x - dx, y, z - dz, x + dx, y, z + dz, x - dx, y + h, z - dz, x + dx, y + h, z + dz)
        uv.push(0, 0, 1, 0, 0, 1, 1, 1)
        for (const f of [0.329, 0.413, 1.417, 1.072]) color.push(...tint.map((t) => t * f * sun))
        index.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    geo.setIndex(index)
    const m = new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true, alphaTest: 0.322 })
    p.add(new T.Mesh(geo, m))
  }
}
