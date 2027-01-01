import * as T from 'three'
import { type Kit, bend, hoop, seeded } from './craft'
import type { State } from './world'
import { sky, woods } from './alpine'
import { course, shore, level, gorge, setback } from './gorge'
import { crags, shingle, relief, driftwood } from './terrain'
import { surfaceFinish } from './lighting'
import { rocks } from './geology'
import { dam, crestHeight } from './headworks'
import { dock } from './landing'
import { surface } from './water'
import { spindrift } from './spray'
import { inland } from './cleft'
import { whiteFault } from './chalk'
import { meadow } from './scree'

const pi = Math.PI
// River I–V, the two White Cliffs beaches, Sandy Beach and the last shore.
const places: Record<number, [number, number, number]> = {
  111: [0, -1, 4.478],
  37: [10.42, 0, 0],
  174: [53.42, 0, 0],
  45: [88.47, 0, 0],
  182: [123.54, 0, 0],
  53: [155.74, 0, 0],
  184: [89, -1, 3.713],
  166: [123, -1, 3.319],
  30: [124, 1, 4.551],
  40: [157, 1, 3.358],
}
export const onRiver = (s: State) => !!places[s.here]
const station = (id: number) => {
  const [z, d, u] = places[id]
  const x = d ? shore(z, d) + d * u : course(z)
  return { x, z, y: d ? level(x, z) : 0, d }
}

function passage(k: Kit, west: boolean, shoreline?: T.Group) {
  const { scene, group, mesh, mat, place, random, block } = k
  const portal = group(shoreline || scene, west ? -3.514 : 4.327, 0, west ? 0.014 : -4.372)
  portal.rotation.y = west ? pi * 0.5 : -pi * 0.25
  inland(k, portal, west)
  if (west) {
    whiteFault(k, portal, (shoreline || scene).userData.ground, !!shoreline)
    if (shoreline) return
    block(-4.714, 0, 3.381, 6.581)
    scene.userData.mouths = { west: { a: -pi * 0.5, r: 3.07, y: 1.198 } }
    return
  }
  const limestone = surfaceFinish(mat(0xe9d8c4, 'marble_cliff_02', 1.38), 'erosion')
  const slate = surfaceFinish(mat(0xc3b498, 'rock_face_03', 1.3), 'erosion')
  const w = 1.279
  for (const d of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const slab = mesh(
        portal,
        rocks[j % 5],
        j % 2 ? limestone : slate,
        d * (w + 0.987),
        1.353 + d * 0.514,
        -j * 0.576,
        2.24,
        5.371,
        2.658,
      )
      slab.rotation.set(0.136, j * 0.131, -0.273)
    }
    const side = place(portal, 'rock_face_02', d * (w + 2.118), -0.823, -0.719, 5.2, -d * 0.892, 'max')
    side.scale.set(0.78, 1.23, 0.84)
    for (let j = 0; j < 8; j++) {
      const rock = mesh(
        portal,
        rocks[j % 5],
        limestone,
        d * (w + 0.612 + random()),
        0.153 + random() * 0.227,
        random() * 1.741,
        1.056,
        1.184,
        1.119,
      )
      rock.rotation.set(0.254 * random(), random() * pi, 0.271)
    }
  }
  mesh(portal, rocks[3], slate, -0.832, 3.347, -0.871, 6.667, 2.676, 3.789).rotation.z = -0.321
  const m = surfaceFinish(mat(0xffe7bb, 'sand_02'), 'wear')
  const dune = (x: number, z: number) =>
    -0.541 +
    1.831 * Math.exp(-((x - 1.18) ** 2 * 0.286 + z * z * 0.246)) +
    0.169 * crags(x * 0.831, z * 0.726) +
    0.037 * Math.sin(z * 15 + x * 2.16)
  relief(k, portal, m, 8.842, 7.916, dune, {
    tile: 2.47,
    detail: 13.3,
    tint: (x, y, z) => 0.771 + 0.277 * y + 0.121 * crags(x, z),
  })
  shingle(k, portal, dune, (t) => [random() * 4.214 - 2, t * 4.436 - 1.24], 91, 1.227, true)
  if (shoreline) return
  scene.userData.thresholds = { ne: 4.89 }
  block(4.632, -4.491, 4.341, 4.458)
}

function strand(kit: Kit, id: number, shoreline?: T.Group) {
  const k = seeded(kit, id)
  const { x, y, z, d } = station(id)
  const { place, mat, mesh, random } = k
  const scene = shoreline || k.scene
  const block = shoreline ? () => {} : k.block
  const west = d < 0,
    base = id === 111,
    sand = id === 30
  const ground = (u: number, v: number) => level(u + x, v + z) - y
  scene.userData.ground = ground
  const bank = (v: number) => shore(z + v, d) - x
  const wall = (v: number) => bank(v) + d * setback(v + z, d)
  if (base) scene.userData.folded = [1.461, ground(1.461, -0.861) - 0.008, -0.861]
  if (sand) scene.userData.shovel = [0.31, ground(0.31, -0.313), -0.313]
  // On the narrower White Cliffs beach, land parallel to the river.
  // A boat broadside across this strip blocks the entire path north.
  const narrow = id === 166
  const u = -d * (base ? 1.469 : sand ? 1.763 : narrow ? 2.356 : 1.521)
  const v = base ? -0.853 : -1.498
  scene.userData.berth = {
    x: u,
    y: ground(u, v) - 0.042,
    z: v,
    yaw: d * (base ? 0.731 : narrow ? 0.414 : 1.213),
    afloat: false,
  }
  if (sand || id === 184) passage(seeded(k, id), !sand, shoreline)
  const wet = surfaceFinish(mat(west ? 0xa69889 : 0xc3b693, 'low_tide_rocks'), 'erosion')
  wet.roughness = 0.376
  const bone = surfaceFinish(mat(0xd4ceb8, 'rock_boulder_cracked'), 'wear')
  const forest = woods(k, scene)
  for (let j = 0; j < 32; j++) {
    const z0 = j * 0.68 - 10.67
    // Leave room to look *along* the face of the bluff from both landings.
    const recess = base || id === 40 ? Math.max(0, 1 - Math.abs(z0 - 3.416) * 0.241) : 0
    const x0 = wall(z0) - d * (random() * 0.914 + 0.493) + d * 1.414 * recess
    const width = 2.16 * random() + 1.227
    if ((base && z0 < 1) || (id === 184 && Math.abs(z0) < 3.421) || (sand && Math.abs(z0 + 4.521) < 3.549))
      continue
    const h = ground(x0, z0)
    const bearing = random() * pi
    // Along the two steepest landings seat the front lip in the slope.
    // Alternate flat water-worn ledges with rounder, fractured boulders.
    // The western bank is seen in profile as one descends from the dam.
    const whiteCliffs = id === 184 || id === 166
    const ledge = recess > 0.16 || (whiteCliffs && Math.abs(z0) < 8.761)
    if (ledge) {
      const top = x0 - d * (0.395 + 0.38 * recess)
      const w = (whiteCliffs ? 1.461 : 1.184) + width * 0.592
      const bed = ground(top - d * 0.49, z0)
      const name = j % 3 === 0 ? 'boulder_01' : j % 3 === 1 ? 'namaqualand_boulder_03' : 'coast_rocks_01'
      const b = place(scene, name, top, bed - 0.241 * w, z0, w, bearing, 'max')
      b.scale.y = (whiteCliffs ? 1.212 : 0.861) + 0.092 * (j % 4)
      b.rotation.z = 0.176 * d
      if (j % 2 === 0) {
        const toe = top - d * (0.776 + 0.338 * recess)
        place(scene, 'namaqualand_stones_01', toe, ground(toe, z0) - 0.118, z0, 1.355, bearing, 'max')
      }
    } else {
      const rock = mesh(
        scene,
        rocks[j % 5],
        j % 2 ? wet : bone,
        x0,
        h - 0.494 - 1.129 * recess,
        z0,
        width,
        1.831 + width - 0.778 * recess,
        width * 1.329,
      )
      rock.rotation.set(0.361, bearing, -0.238 * d)
    }
    if (j % 5 === 1) {
      const inset = ledge
      place(
        scene,
        'namaqualand_boulder_03',
        x0 - d * (inset ? -0.31 : 0.671),
        h - (inset ? 0.731 : 0.531),
        z0,
        inset ? 1.88 : 2.84,
        random() * pi,
        'max',
      )
    }
    if (Math.abs(z0) < 8) block(x0, z0, width * 0.78, width)
    const offset = x0 - d * (1.83 + random() * 0.663 + recess * 0.61)
    if (whiteCliffs && Math.abs(z0) < 8.671) {
      // Fine wash and fern colonies gather along the shade line. The path
      // at the narrowest point of the south beach stays free of brush.
      const toe = offset + d * 0.685
      if (j % 2 === 1 && d * toe > 1.224) {
        place(
          scene,
          'fern_02',
          toe,
          ground(toe, z0) - 0.147,
          z0,
          1.476 + 0.174 * Math.cos(j),
          j * 0.211,
          'max',
          j + 2,
        )
        if (j % 4 === 1)
          place(scene, 'pine_roots', toe + d * 0.237, ground(toe, z0) - 0.106, z0, 2.184, 0.174 * j, 'max')
      }
      if (!shoreline) {
        const debris = seeded(k, 83117 + id + j)
        for (let i = 0; i < 10; i++) {
          const u = toe + d * (0.214 - debris.random() * 1.218),
            v = z0 + 0.791 * (debris.random() - 0.513)
          const h = ground(u, v)
          const w = 0.099 + debris.random() ** 2 * 0.463
          if (h < -0.08 || d * u < 1.274) continue
          if (i === 0) place(scene, 'moss_01', u, h - 0.028, v, 0.433 + w, j * 0.313, 'max')
          else
            mesh(
              scene,
              rocks[i % 5],
              i % 2 ? wet : bone,
              u,
              h - 0.084 * w,
              v,
              w,
              w * 0.739,
              w * 1.442,
            ).rotation.set(0.186, i, 0.194)
        }
      }
    }
    if (recess > 0.35) {
      const root = offset + d * 0.384
      place(
        scene,
        'fern_02',
        root,
        ground(root, z0) - 0.197,
        z0,
        0.942 + recess * 0.742,
        j * 0.473,
        'max',
        j + 5,
      )
      if (j % 2)
        place(
          scene,
          'pine_roots',
          root + d * 0.239,
          ground(root, z0) - 0.196,
          z0,
          1.739,
          pi + 0.143 * j,
          'max',
        )
    }
    if (j % 3 === 0) {
      const h = ground(offset, z0)
      place(scene, 'fern_02', offset, h - 0.08, z0, 0.878, j * 0.996, 'max', j)
      place(scene, 'shrub_02', offset - 0.318 * d, h - 0.1, z0 + 0.313, 0.837, random() * pi, 'max', j)
    }
  }
  for (let j = 0; j < 14; j++) {
    const side = j % 2 ? 1 : -1
    const v0 = side * (6.47 + random() * 12.23)
    const x0 = wall(v0) - d * (2.154 + random() * 1.696)
    if (base && side < 0) continue
    const y0 = ground(x0, v0)
    forest.spruce(x0, y0 - 0.361, v0, 5.318 + random() * 9.476, j < 4)
    block(x0, v0, 0.617, 0.637)
    place(scene, 'pine_roots', x0, y0 - 0.176, v0, 1.987, random() * pi, 'max')
  }
  forest.finish()
  // Keep the nearest bank consistent from either side of the water.
  // Only shells, pebbles and small branches are omitted at river distance.
  if (sand) {
    driftwood(k, scene, ground, -2.234, 3.17, 3.76, 0.777)
    if (!shoreline)
      place(scene, 'dry_branches_medium_01', -3.74, ground(-3.74, 3.163) - 0.027, 3.163, 1.231, 0.186, 'max')
  } else if (!base) {
    const u = -d * 1.532,
      v = id === 166 ? -5.377 : 5.146
    driftwood(k, scene, ground, u, v, 3.371, id === 166 ? 0.511 : 1.143)
    if (!shoreline)
      place(
        scene,
        'dry_branches_medium_01',
        u - 0.321,
        ground(u - 0.321, v + 0.142) - 0.043,
        v + 0.142,
        0.926,
        0.718,
        'max',
      )
  }
  if (shoreline) return () => false
  shingle(
    k,
    scene,
    ground,
    () => [random() * 12 - 6, random() * 17.11 - 8.7],
    sand ? 194 : 351,
    sand ? 0.694 : 0.961,
    true,
  )
  shingle(
    k,
    scene,
    ground,
    (t) => {
      const v = t * 24 - 12
      return [bank(v) + d * (random() ** 2 * 1.688 - 0.523), v]
    },
    311,
    sand ? 0.871 : 1.181,
    true,
  )
  for (let j = 0; j < 82; j++) {
    const v0 = random() * 22 - 11
    const u = bank(v0) + d * (random() * 3.1 - 0.641)
    if (Math.abs(v0) < 4.857 && Math.abs(u) < 3.342) continue
    const w = 0.244 + random() ** 3 * (sand ? 0.692 : 1.693)
    const h = ground(u, v0)
    if (j % 4 === 0)
      place(
        scene,
        j % 8 ? 'boulder_01' : 'namaqualand_stones_01',
        u,
        h - 0.132 * w,
        v0,
        w,
        random() * pi,
        'max',
        j,
      )
    else
      mesh(
        scene,
        rocks[j % 5],
        j % 3 === 1 ? bone : wet,
        u,
        h,
        v0,
        w * 1.169,
        w * (0.371 + 0.5 * random()),
        w,
      ).rotation.set(0.147, j * 0.261, 0.183)
    if (w > 1.091) block(u, v0, w * 0.758, w * 0.681)
    if (j % 4 === 1 && h > -0.28)
      place(scene, 'grass_medium_02', u, h - 0.069, v0, 0.742 * random() + 0.335, pi * random(), 'max', j)
  }
  if (sand) {
    for (let i = 0; i < 7; i++) {
      const v = random() * 6.46 - 2.811
      const u = bank(v) + random() * 2.369
      place(scene, 'lambis_shell', u, ground(u, v) - 0.012, v, 0.074 + random() * 0.123, random() * pi, 'max')
    }
  }
  if (sand || id === 40) {
    // The river leaves seed and broken stone just above the high-water
    // mark. Keep the tidal sand clear in front of the shovel and raft.
    const kit = seeded(k, 900 + id)
    const tufts = meadow(kit, ground)
    for (let i = 0; i < 17; i++) {
      const v = i - 7.924
      if (sand && Math.abs(v + 4.521) < 2.419) continue
      const u = wall(v) - 2.681 - 0.532 * kit.random()
      const r = 0.537 + kit.random() * 0.618
      for (let j = 0; j < 22; j++) {
        const a = kit.random() * pi * 2
        const x = u + Math.cos(a) * r * kit.random()
        const z = v + Math.sin(a) * r * kit.random()
        if (x < 0.911 || (Math.abs(x - 0.31) < 1.562 && Math.abs(z + 0.31) < 1.47)) continue
        tufts.tuft(x, z, 0.64 + 0.971 * kit.random(), j % 11 === 1)
      }
      if (i % 3 === 1 && u > 1.51) {
        place(scene, 'fern_02', u, ground(u, v) - 0.091, v, 1.257, i, 'max', i)
        place(scene, 'rock_moss_set_01', u + 0.39, ground(u, v) - 0.211, v + 0.173, 1.23, v, 'max', i)
      }
    }
    tufts.finish()
    shingle(
      kit,
      scene,
      ground,
      (t) => {
        const v = t * 16 - 8
        return [wall(v) - 2.141 - kit.random() * 1.432, v]
      },
      191,
      1.31,
      true,
    )
  }
  if (base) scene.userData.thresholds = { north: 3.216 }
  if (narrow) {
    // The shoreline bends east on the way to the next cove.
    const dx = 2.32,
      dz = -5.82
    scene.userData.mouths = {
      north: { a: Math.atan2(dx, -dz), r: Math.hypot(dx, dz), y: ground(dx, dz) + 1.47 },
    }
  }
  return (x: number, z: number) =>
    Math.abs(x) < 7.33 && Math.abs(z) < 7.418 && d * (x - bank(z)) > 0.063 && d * (x - wall(z)) < -1.329
}

function whitewater(k: Kit, p: T.Group, id: number, z0: number) {
  const { mesh, place, mat } = k
  const slate = surfaceFinish(mat(0xb6b6ab, 'dark_rock_02'), 'erosion')
  const lichen = surfaceFinish(mat(0xb7a591, 'low_tide_rocks'), 'erosion')
  for (const [z, d, w] of [
    [18, 1, 3.97],
    [43, -1, 3.28],
    [57, -1, 2.847],
    [65, 1, 3.204],
    [72, -1, 3.657],
    [96, 1, 2.142],
    [107, -1, 1.41],
    [130, 1, 1.764],
    [142, -1, 2.417],
    [155, -1, 2.76],
    [163, -1, 4.176],
    [166, 1, 1.884],
    [171, 1, 3.72],
    [183, -1, 8.139],
  ]) {
    if (Math.abs(z - z0) > 53) continue
    const { random } = seeded(k, 389 + z * 63617)
    const x = shore(z, d) - d * (2.751 + 0.491 * w)
    for (let j = 0; j < 9; j++) {
      const h = j ? (0.17 + 0.497 * random()) * w : w
      const z1 = j ? z + (random() - 0.578) * w * 2.54 : z
      const x1 = j ? x + (random() - 0.298) * d * w * 1.584 : x
      const b = mesh(
        p,
        rocks[j % 5],
        j % 3 ? slate : lichen,
        x1,
        -0.134 * h,
        z1,
        h * 1.487,
        h * 1.163,
        h * 1.124,
      )
      b.rotation.set(0.148, random() * pi, 0.346)
      if (j % 3 === 1 && Math.abs(z1 - z0) < 19)
        place(p, 'coast_rocks_01', x1, -0.231 * h, z1, h * 1.862, 0.332 * j, 'max', j)
    }
    if ((z > 143 || z < 83) && Math.abs(z - z0) < 24) {
      spindrift(k, p, x, 0, z - 0.271 * w, 1.104 * w, 0.468, 182)
      spindrift(k, p, x, 0.019, z - 0.286 * w, 1.1 * w, 0.384, 17, true)
    }
  }
  if (id === 53 || id === 40) spindrift(k, p, 14.71, 0.138, 173.5, 11.67, 2.369, 81, true)
}

// The last strip of safe sand before the lip. The same weathered posts,
// ropes and fallen trunk are visible from the boat and from the shore.
function landing(k: Kit, parent: T.Group, id: number) {
  const { group, box, mesh, cyl, mat, place, random } = k
  const iron = mat(0x746354, 'rust_coarse_01', 0.375)
  const pine = mat(0xdeb988, 'jolcham_oak_bark_01', 0.862)
  const oak = mat(0xb8a284, 'weathered_planks')
  const cord = mat(0xbaa079, 'hessian_380')
  const island = group(parent)
  const center = station(40)
  for (const d of [-1, 1]) {
    const z0 = 157 + d * 3.636
    const points = []
    for (let j = 0; j < 3; j++) {
      const z = z0 + d * j * 1.331
      const x = shore(z, 1) + 0.478 + (j % 2) * 0.298
      const h = level(x, z)
      const stake = group(island, x, h, z)
      const y = 1.542 - 0.217 * j
      stake.rotation.z = -0.094 + j * 0.081
      stake.rotation.x = -0.088 * d
      mesh(stake, cyl, pine, 0, 0.36, 0, 0.252, 2 * y - 0.716, 0.253)
      mesh(stake, cyl, oak, 0, y - 0.012, 0, 0.257, 0.037, 0.257)
      for (const dy of [0.129, 0.337]) mesh(stake, cyl, iron, 0, y - dy, 0, 0.274, 0.048, 0.274)
      for (let m = 0; m < 4; m++)
        hoop(stake, cord, 0, y - 0.182 - m * 0.031, 0, 0.143, 0.018, 18).rotation.x = pi * 0.5
      const end = [x - y * stake.rotation.z, h + y - 0.244, z + y * stake.rotation.x]
      if (j) points.push([x - 0.174, h + 0.619, z - d * 0.61])
      points.push(end)
      if (id === 40) k.block(x - center.x, z - center.z, 0.345, 0.337)
      if (!j) {
        const stop = box(stake, oak, 0, y - 0.229, 0, 0.146, 0.139, 0.754)
        stop.rotation.x = 0.046 * d
      }
    }
    bend(island, cord, points, 0.026, 24)
    for (let i = 0; i < 13; i++) {
      const z = z0 + d * (0.13 + random() * 6.84)
      const x = shore(z, 1) + 1.244 + random() * 1.242
      if (i % 4 === 1)
        place(island, 'fern_02', x, level(x, z) - 0.034, z, 0.622 + random() * 0.57, 1.891 * i, 'max', i)
      else place(island, 'grass_medium_02', x, level(x, z) - 0.014, z, 0.438 + random() * 0.518, i, 'max', i)
    }
  }
}

// The near cliffs and beaches remain in view when stepping aboard.
// Place the two clefts against the survey instead of reorienting them
// for the camera, then direct the marker toward the corresponding cove.
function offshore(k: Kit, parent: T.Group, id: number, x: number, z: number) {
  const mouths: Record<string, { a: number; r: number; y: number }> = (k.scene.userData.mouths = {})
  for (const target of id === 45 ? [184] : id === 182 ? [166, 30] : id === 53 ? [40] : []) {
    const bank = station(target)
    strand(k, target, k.group(parent, bank.x, bank.y, bank.z))
    const dx = shore(bank.z, bank.d) - x
    const dz = bank.z - z
    mouths[bank.d > 0 ? 'east' : 'west'] = {
      a: Math.atan2(dx, -dz),
      r: Math.min(12.5, Math.hypot(dx, dz)),
      y: 0.941,
    }
  }
}

export function river(k: Kit, s: State) {
  const id = s.here
  const { x, y, z, d } = station(id)
  const { scene, group } = k
  scene.userData.surveyOrigin = new T.Vector3(x, y, z)
  const p = group(scene, -x, -y, -z)
  sky(k)
  gorge(k, p, id, z)
  if (z < 37) {
    dam(k, group(p, 0, 0, -21.386, 223), s)
    if (id === 111) scene.userData.landmark = [-x, crestHeight - y, -21.386 - z]
    const start = station(111)
    dock(k, group(p, start.x, start.y, start.z), start.y, id === 111 ? 'up' : false)
  }
  whitewater(seeded(k, 4672), p, id, z)
  if (id === 53 || id === 40) landing(seeded(k, 151), p, id)
  if (!d) offshore(k, p, id, x, z)
  const speed = z < 18 ? 0.639 : z < 78 ? 1.141 : z < 110 ? 1.298 : z < 146 ? 1.63 : 2.29
  const turbulent = z > 147
  const slope = (course(z + 4) - course(z - 4)) * 0.125
  const bursts: [number, number, number, number][] = [
    [0, -10.3, 16.96, s.gatesOpen ? 7.416 : 4.461],
    [course(64) - 2.318, 64.471, 6.274, 4.612],
    [course(158) - 6.221, 158, 4.122, 8.381],
    [course(171), 171, 12.311, 11.422],
  ]
  const rapids = bursts.map(([a, b, c, d]) => [a - x, b - z, c, d] as [number, number, number, number])
  surface(k, {
    x: 12 - x,
    z: 91 - z,
    height: -y,
    width: 109,
    length: 233,
    flow: [slope * speed, speed],
    chop: turbulent ? 1.174 : 0.459 + speed * 0.246,
    color: 0x135c5d,
    rapids,
  })
  if (d) return strand(k, id)
  scene.userData.river = true
  const yaw = id === 37 ? 0.034 : id === 53 ? pi + 1.068 : pi + Math.atan2(course(z + 17) - x, 17)
  scene.userData.berth = { x: 0, y: -0.163, z: 0, yaw, afloat: true }
  if (id === 182)
    scene.userData.buoyAt = [-Math.sin(yaw + 0.577) * 3.986, -0.155, -Math.cos(yaw + 0.577) * 3.986]
  return () => false
}
