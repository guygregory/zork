import { windCurtain } from './airway'
import { hewn, knee } from './hewn'
import { heading } from './drift'
import { chipFloor } from './chips'
import { workings } from './workings'
import { roost } from './roost'
import { mineChute, ladders } from './pit'
import { press } from './press'
import { lift } from './hoist'
import * as T from 'three'
import { type Kit, bend, eased, ember, localLight, rubble, tiling } from './craft'
import { pendant, metals, pipe } from './foundry'
import { spoil, tracks } from './haulage'
import { lettering } from './inscription'
import { surfaceFinish } from './lighting'
import { rocks } from './geology'
import { ascent, lower, pavement, type Well } from './stonework'
import { bearings } from './compass'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi

const dimensions = (id: number) => {
  if (id === 89) return [6.307, 6.264, 6.258]
  if (id === 245) return [6.403, 5.94, 6.418]
  if (id === 249) return [4.038, 4.741, 4.083]
  if (id === 156) return [4.668, 4.859, 4.423]
  if (id === 188) return [6.24, 4.393, 5.803]
  if (id === 8) return [6.574, 3.54, 2.161]
  if (id === 16) return [3.986, 4.873, 4.391]
  if (id === 72) return [6.33, 5.791, 4.799]
  if (id === 31) return [5.539, 5.387, 5.916]
  if (id === 235) return [4.663, 3.861, 4.738]
  if (id === 46 || id === 93 || id === 171) return [4.694, 4.366, 5.132]
  return [5.195, 3.832, 5.744]
}

function mineGate(k: Kit, s: State, bearing: number, reach: number, w: number) {
  const { scene, box, mat, group, mesh, orb, block, random } = k
  const id = s.here
  const { steel, rust, rubber } = metals(k)
  const stockSeed = id * 997 + bearing * 121
  const boards = tiling(mat(0x88583b, 'weathered_planks'), 2.642, 2.652, 'erosion')
  const rock = tiling(mat(0x717474, 'dark_rock_02'), 3.283, 2.853, 'erosion')
  const m = group(scene)
  m.rotation.y = -bearing * pi * 0.25
  const end = reach + 3.713
  const r = w - 0.131
  const top = w < 1 ? 2.136 : 2.787
  const depth = reach - 0.457
  const span = end - depth
  const near = Math.min(4.94, depth - 0.091)
  m.userData.threshold = near
  const door = group(m, 0, 0, -depth)
  const bracing = id === 188 && bearing === 6
  const local = new T.Vector3()
  for (const d of [-1, 1]) {
    box(door, rock, d * (w + 0.269), 1.444, -span * 0.5, 0.524, 3.657, span + 0.041)
    for (let j = 0; j < 9; j++) {
      const stone = mesh(
        door,
        rocks[j % 4],
        rock,
        d * (w + 0.323),
        random() * 1.872,
        -random() * span,
        0.641 + random() * 0.557,
        1.483,
        0.927,
      )
      stone.rotation.x = random() * 0.98
    }
    if (w > 1) {
      for (let j = 0; j < 14; j++) {
        const y = 0.089 + j * 0.224
        const batten = box(
          door,
          boards,
          d * (w + 0.049),
          y,
          -span * 0.485,
          0.099,
          0.181 + random() * 0.038,
          span * k.random() * 0.09 + span * 0.983,
        )
        batten.rotation.x = (random() - 0.5) * 0.025
      }
    }
    for (let j = 0; j < 4; j++) {
      const z = -j * span * 0.257
      const post = group(door, d * r, 0, z)
      const beam = hewn(k, post, 0, top * 0.49, 0, 0.179, top * 1.026, 0.234, stockSeed + d * 4 + j)
      beam.rotation.z = d * 0.047
      box(post, steel, d * 0.052, 0.166, 0, 0.238, 0.252, 0.264)
      for (const h of [0.391, top - 0.182]) {
        box(post, rust, d * (0.062 - h * 0.045), h, 0.011, 0.217, 0.144, 0.284)
        mesh(post, orb, steel, d * (0.062 - h * 0.045), h, 0.158, 0.044, 0.039, 0.022)
      }
      if (!j && w > 0.96) {
        const x = d * (r - 0.069)
        local.set(x, 0, -depth).applyAxisAngle(new T.Vector3(0, 1, 0), m.rotation.y)
        if (reach < 5.91) block(local.x, local.z, 0.173, 0.237)
      }
      if (j > 1) continue
      // Draw the two braces back to the jambs in the crawlway. At the
      // usual size their tips would meet at eye height in the opening.
      const spanX = w < 1 ? 0.288 : 0.62
      const heel = top - spanX - 0.011
      const cut = knee(-d * (heel - top * 0.49) * Math.tan(0.047), heel, -d * spanX, top - 0.011)
      hewn(
        k,
        post,
        cut.x,
        cut.y,
        0,
        w < 1 ? 0.121 : 0.167,
        cut.length,
        0.163,
        stockSeed - d * 9 - j,
      ).rotation.z = cut.angle
      mesh(post, k.cyl, rust, cut.pinX, cut.pinY, 0.085, 0.061, 0.017, 0.061).rotation.x = pi * 0.5
      mesh(post, orb, steel, cut.pinX, cut.pinY, 0.094, 0.034, 0.034, 0.025)
    }
    if (!bracing && d === -1) {
      bend(
        door,
        rubber,
        [
          [d * (r - 0.04), top - 0.321, -3.931],
          [d * (r - 0.38), top - 0.677, -2.483],
          [d * (r - 0.37), top - 0.379, -1.071],
          [d * (r - 0.23), top - 0.271, 0.127],
          ...(id === 249 && w < 1
            ? [
                [-1.321, 2.196, 1.28],
                [-1.715, 2.503, 1.548],
                [-1.831, 3.462, 1.617],
              ]
            : [[d * (w + 0.459), top + 0.092, id === 8 && w < 1 ? -0.052 : 1.614]]),
        ],
        0.019,
        id === 249 && w < 1 ? 31 : 17,
      )
    }
  }
  for (let j = 0; j < 4; j++) {
    const z = -j * span * 0.257
    hewn(k, door, 0, top, z, j ? 0.18 : 0.284, 2 * w + 0.613, 0.327, stockSeed + 33 + j).rotation.z = pi * 0.5
    for (const d of [-1, 1]) {
      box(door, rust, d * r, top, 0.174 + z, 0.302, 0.194, 0.027)
      for (const b of [-1, 1]) mesh(door, orb, steel, d * r + 0.087 * b, top, z + 0.201, 0.041, 0.041, 0.023)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * w * 0.322
    box(door, boards, x, top + 0.269, -span * 0.485, w * 0.299, 0.153, span + 0.293)
  }
  box(door, rock, 0, top + 0.752, -span * 0.512, w * 2 + 0.54, 0.995, span + 0.423)
  heading(k, door, id, bearing, span, w, top)
  if (w < 1) windCurtain(k, door, id === 249)
  if (bracing) {
    hewn(k, door, 0, top + 0.33, 0.342, 0.367, w * 2 + 0.71, 0.199, stockSeed + 61).rotation.z = pi * 0.5
    lettering(k, door, 'C O A L    M I N E', 0, top + 0.338, 0.449, 2.437, 0.289, 'paint')
    for (const d of [-1, 1]) {
      box(door, mat(0xb49b37, 'rust_coarse_01'), d * r, 1.422, 0.136, 0.213, 0.47, 0.039)
      for (const h of [-1, 0, 1]) {
        box(door, rubber, d * r, 1.422 + h * 0.139, 0.156, 0.231, 0.066, 0.013).rotation.z = 0.424
      }
    }
  }
  if ((id + bearing) % 3 || bracing) {
    const lamp = group(door, -r * 0.65, 0, -0.761)
    if (w > 1 && id !== 46 && id !== 93) {
      k.place(lamp, 'industrial_caged_sconce', 0, 1.704, 0, 0.394, 0.43)
      localLight(lamp, 0.117, 1.868, 0.23, 0xff963f, 4.248, 5.966)
    } else localLight(door, 0.18, 1.664, -1.096, id === 46 ? 0x96c687 : 0x87acce, 2.877, 4.911)
  }
  return { bearing, reach: near }
}

// Irregular, continuous excavation with a lower coal seam, stepped roof
// fractures and a cut to the heading at every bearing used by the story.
// Return each gate's depth so exit markers sit just in front of the posts.
function shell(k: Kit, s: State) {
  const { scene, random, mesh, mat } = k
  const id = s.here
  const [a, height, b] = dimensions(id)
  const headings = s.exits.map((e) => bearings.indexOf(e.dir)).filter((i) => i >= 0)
  const slim = (j: number) => (id === 8 && j === 6) || (id === 249 && j === 2)
  const aperture = (j: number) =>
    slim(j) ? 0.779 : id === 31 && j === 0 ? 1.051 : id === 188 && j === 6 ? 1.614 : 1.413
  const N = 192
  const range = (r: number) => 1 / Math.pow((Math.sin(r) / a) ** 4 + (Math.cos(r) / b) ** 4, 0.25)
  const hits = headings.map((i) => mineGate(k, s, i, range(i * pi * 0.25), aperture(i)))
  scene.userData.thresholds = Object.fromEntries(hits.map(({ bearing, reach }) => [bearings[bearing], reach]))
  const shaft = id === 249 || id === 72
  const light = shaft || k.lightField.sun.intensity > 0
  const ray = k.lightField.sun.position.clone().sub(k.lightField.sun.target.position)
  const axis = ray.multiplyScalar((height + 0.768) / Math.max(1, ray.y))
  axis.x += id === 245 ? 0.743 : id === 188 ? -1.59 : id === 89 ? -1.869 : 0
  axis.z += id === 89 ? -1.49 : 0
  axis.x = T.MathUtils.clamp(axis.x, -a + 1.5, a - 1.5)
  axis.z = T.MathUtils.clamp(axis.z, -b + 1.5, b - 1.5)
  if (id === 249) axis.set(0, 0, 0)
  if (id === 72) axis.set(2.08, 0, -1.261)
  const hole = shaft
    ? id === 249
      ? 1.036
      : 0.978
    : id === 89
      ? 1.566
      : id === 245
        ? 1.318
        : 0.731 + (id % 4) * 0.101
  const data: number[] = [],
    colors: number[] = [],
    uv = [],
    idx = [],
    limits: number[] = []
  const elevations = [
    -0.29,
    0.02,
    0.419,
    0.913,
    1.233,
    1.411,
    1.71,
    2.153,
    2.636,
    3.193,
    height - 0.032,
    height + 0.223,
    height + 0.507,
    height + 0.427,
    height + 0.647,
    height + 0.876,
    height + 0.83,
  ]
  const coords = (i: number) => {
    const t = (i * tau) / N,
      r = range(t)
    const j = Math.round((i * 8) / N)
    const offset = Math.abs(Math.sin(t - j * pi * 0.25) * r)
    return { t, r, j: j % 8, offset, gate: headings.includes(j % 8) }
  }
  const heights = Array.from({ length: N }, (_, i) => random() * 0.313 + 0.114 * Math.sin(i * 0.221 + id))
  for (let j = 0; j < elevations.length; j++) {
    const f = Math.max(0, (j - 10) / 6)
    for (let i = 0; i <= N; i++) {
      const { t, r, j: sector, gate, offset } = coords(i)
      const angle = gate && offset < aperture(sector) + 0.692
      const shear = heights[i % N] + 0.124 * Math.sin(t * 8 + id)
      const crag = angle
        ? 0.033
        : random() * 0.389 + 0.187 * Math.cos(11 * t + j * 0.847) + 0.04 * Math.sin(t * 38 + 6 * j)
      let radius = r + shear + crag - Math.max(0, j - 7) * 0.064
      if (angle) radius += 0.211
      if (!j) limits.push(radius - 0.579)
      const jump = shaft ? 0.012 : 0.211
      radius = radius * (1 - f) + (hole + (random() - 0.5) * jump) * f
      const y = elevations[j] + (j > 9 ? 1 : 0.424) * (random() - 0.5) * 0.294 + (j === 1 ? 0.003 : shear)
      const dark = j === 4 || j === 5 ? 0.49 : j === 10 ? 0.547 : 0.849
      const value = (angle ? 0.619 : dark) * (0.653 + 0.478 * random())
      const p = data.length / 3
      if (j === 16 && !light) data.push(0, height + 0.397, 0)
      else if (i === N) data.push(...data.slice((p - N) * 3, (p - N) * 3 + 3))
      else data.push(radius * Math.sin(t) + axis.x * f, y, -radius * Math.cos(t) + axis.z * f)
      colors.push(value, value * 0.961, value * 0.895)
      uv.push((i / N) * 8, (y + f * 4.169) * 0.328)
      if (!i || !j) continue
      const portal = coords(i - 0.5)
      if (portal.gate && portal.offset <= aperture(portal.j) + 0.168 && j <= (slim(portal.j) ? 7 : 9))
        continue
      idx.push(p - N - 2, p, p - 1, p - N - 2, p - N - 1, p)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const rock = surfaceFinish(mat(0xaaa196, id % 3 === 0 ? 'rock_face_03' : 'dark_rock_02'), 'erosion')
  rock.side = T.DoubleSide
  rock.vertexColors = true
  rock.roughness = 0.619
  mesh(scene, g, rock, 0, 0, 0, 1, 1, 1)
  if (light && !shaft) {
    const sun = mesh(
      scene,
      k.orb,
      ember(0xd2e7ff, 3.26),
      axis.x,
      height + 2.74,
      axis.z,
      hole * 9,
      0.671,
      hole * 9,
    )
    sun.castShadow = false
    sun.userData.noBake = true
  }
  // A bed of coal crosses the exposed faces and the rough-cut wall
  // behind them. The angle of dip varies gradually between workings.
  const strata = [
    surfaceFinish(mat(0x858895, 'rock_face_03', 0.872), 'erosion'),
    surfaceFinish(mat(0xcbbfb7, 'dark_rock_02', 0.742), 'erosion'),
    surfaceFinish(mat(0xaf9e87, 'dry_riverbed_rock'), 'erosion'),
  ]
  const dip = new T.Vector3(0.094 * Math.sin(id), 1, 0.138 * Math.cos(id * 0.614))
  for (const m of [rock, ...strata]) {
    m.userData.bedding = dip
    m.normalScale.setScalar(0.957)
  }
  for (let i = 0; i < 76; i++) {
    const t = ((i + random() * 0.71) * N) / 76
    const { t: angle, j, offset, gate } = coords(t)
    if (gate && offset < aperture(j) + 0.834) continue
    const r = limits[Math.round(t) % N] + 0.526
    const x = Math.sin(angle),
      z = -Math.cos(angle)
    const n = 2 + Math.floor(random() * 5)
    for (let b = 0; b < n; b++) {
      const t = ((b + 0.296) * height) / n
      const depth = (0.592 + random() * 0.72) * (b > n - 2 ? 1.18 : 1)
      const stone = mesh(
        scene,
        rocks[(i + b) % 5],
        strata[(i + b) % 3],
        r * x,
        t,
        r * z,
        1.337 + random() * 0.629,
        (height / n) * 1.72,
        depth,
      )
      stone.rotation.set(random() * 0.106, -angle, 0.043 * Math.cos(i + 7 * b), 'YXZ')
    }
    if (i % 3 === 0) spoil(k, scene, 11, 0.655, (r - 0.773) * x, -0.01, (r - 0.773) * z, 0.829, true)
  }
  return (x: number, z: number) => {
    const i = Math.round((Math.atan2(x, -z) / tau + 1) * N) % N
    return Math.hypot(x, z) < Math.min(5.793, limits[i] - 0.083)
  }
}

function struts(k: Kit, p: T.Object3D, width: number, top: number, lit: boolean, seed: number) {
  const { mesh, cyl } = k
  const { rust, steel } = metals(k)
  const nut = new T.CylinderGeometry(0.5, 0.5, 1, 6)
  hewn(k, p, 0, top, 0, 0.261, width + 0.227, 0.333, seed).rotation.z = -pi * 0.5
  for (const d of [-1, 1]) {
    const x = d * (width * 0.5 - 0.214)
    // Extend the feet below grade even on a raked frame.
    hewn(k, p, x, top * 0.5 - 0.087, 0, 0.251, top + 0.174, 0.287, seed + d).rotation.z = d * 0.064
    const heel = top - 0.907
    const cut = knee(x - d * (heel - top * 0.5 + 0.087) * Math.tan(0.064), heel, x - d * 1.046, top - 0.037)
    hewn(k, p, cut.x, cut.y, 0, 0.167, cut.length, 0.186, seed + 3 * d).rotation.z = cut.angle
    const foot = x + d * (top * 0.5 - 0.397) * 0.064
    eased(p, rust, foot, 0.289, 0, 0.329, 0.412, 0.359, 0.017)
    for (const h of [0.138, 0.451]) {
      eased(p, steel, foot, h, 0, 0.349, 0.047, 0.381, 0.009)
    }
    const bolt = (x: number, y: number, z: number, side: number) => {
      mesh(p, cyl, rust, x, y, z + side * 0.005, 0.069, 0.012, 0.069).rotation.x = pi * 0.5
      mesh(p, nut, steel, x, y, z + side * 0.022, 0.045, 0.025, 0.045).rotation.set(
        pi * 0.5,
        seed * 0.493 + y,
        0,
      )
      mesh(p, cyl, rust, x, y, z + side * 0.036, 0.026, 0.015, 0.026).rotation.x = pi * 0.5
    }
    for (const side of [-1, 1]) {
      // Both faces are visible from the path, including the reverse side
      // of the last frame when leaving the mine.
      const u = x - d * (top * 0.5 - 0.066) * 0.064
      eased(p, steel, u, top - 0.137, side * 0.163, 0.267, 0.476, 0.052, 0.011)
      for (const t of [-0.283, 0.013]) bolt(u, top + t, side * 0.188, side)
      for (const h of [0.138, 0.451]) bolt(foot, h, side * 0.19, side)
      bolt(cut.pinX, cut.pinY, side * 0.092, side)
    }
  }
  if (lit) pendant(k, p, -0.331, top, 0, 0.236, true)
}

function joists(k: Kit, s: State) {
  const { scene, group, box, mat, random, block } = k
  const id = s.here
  const [a, height, b] = dimensions(id)
  const width = a * 2
  const top = height - 0.283
  const rust = mat(0x957255, 'rust_coarse_01')
  const cable = mat(0x2b2520, 'leather_white')
  if ([89, 245, 249, 72, 16, 8].includes(id)) return
  const cols = id === 156 ? 4 : 3
  const yaw = id === 188 ? pi * 0.5 : 0
  const g = group(scene)
  g.rotation.y = yaw
  for (let i = -cols; i <= cols; i++) {
    const z = (i * (b - 0.835)) / cols
    if ((cols - i) % 2 === 1 || i === 1) {
      hewn(k, g, 0, top + 0.041, z, 0.265, width + 0.531, 0.282, id * 31 + i).rotation.z = pi * 0.5
      continue
    }
    const brace = group(g, 0, 0, z)
    struts(
      k,
      brace,
      width - 0.668,
      top,
      (id === 188 || id === 171 || id === 90) && i === -1,
      id * 383 + i * 17,
    )
    for (const d of [-1, 1]) {
      const x = d * (a - 0.548)
      block(x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw), 0.263, 0.315)
    }
  }
  for (const d of [-1, 1]) {
    for (const q of [0.736, 0.918])
      hewn(
        k,
        g,
        a * d * q,
        top - 0.048,
        0,
        0.174,
        b * 2 + 0.34,
        0.205,
        Math.round((id + d) * q * 721),
      ).rotation.x = pi * 0.5
    const h = top - 0.315 - random() * 0.084
    for (let i = 0; i < 4; i++) {
      const x = d * (a * 0.712 + 0.221 * random())
      const cablePoints = []
      for (let j = -cols; j <= cols; j++) {
        const end = (j * (b - 0.835)) / cols
        cablePoints.push([x, h, end])
        if (j < cols)
          cablePoints.push([
            x + 0.184 * (random() - 0.5),
            h - 0.39 - random() * 0.596,
            end + (0.5 * (b - 0.835)) / cols,
          ])
      }
      bend(g, i ? cable : rust, cablePoints, i ? 0.011 : 0.028, 59, 6)
    }
  }
}

export function mine(k: Kit, s: State) {
  const { scene, mat, box, group, random, place, block } = k
  const id = s.here
  const test = shell(k, s)
  const [a, h, b] = dimensions(id)
  const wells: Well[] = []
  if (id === 235) roost(k)
  if (id === 89) press(k, s)
  if (id === 31) wells.push(mineChute(k))
  if (id === 16 || id === 72) ladders(k, s, wells)
  if (id === 245 || id === 249) lift(k, s, wells)
  if (id === 93) wells.push(lower(k, 0.169, -1.945, 1.382, 3.181))
  if (id === 46) ascent(k, 0, -1.113, 1.661, 0, 10, 0.216, 0.271)
  if (id === 3) wells.push(lower(k, 2.97, 0.374, 1.317, 3.519, pi))
  const surface =
    id === 89
      ? 'concrete_floor_damaged_01'
      : [245, 249, 16, 72].includes(id)
        ? 'slate_floor_03'
        : [31, 171, 235].includes(id)
          ? 'rocky_terrain_02'
          : 'gravel_floor_03'
  const floor = tiling(mat(0xae9e88, surface), 4.023, 4.337, 'polish')
  floor.roughness = id === 89 ? 0.507 : 0.692
  floor.normalScale.setScalar(0.541)
  chipFloor(k, 'coal', wells.length ? 0 : -0.0025, wells)
  if (wells.length) pavement(k, floor, wells, 12.471)
  else box(scene, floor, 0, -0.149, 0, 25, 0.293, 25)
  joists(k, s)
  tracks(k, s)
  workings(k, s, a, b, h)
  const wood = mat(0xb28857, 'medieval_wood')
  const coal = mat(0x30383d, 'dark_rock_02')
  const slate = mat(0x6b6a63, 'dry_riverbed_rock')
  rubble(k, 372, Math.min(a, b) * 0.906, [coal, slate, wood], 0.761)
  if (id === 188) {
    place(scene, 'wooden_crate_02', 2.564, 0, -2.427, 1.059, 0.519)
    place(scene, 'wooden_crate_02', 2.663, 1.057, -2.472, 0.842, -0.16)
    place(scene, 'oil_tin', 1.839, 0, -1.81, 0.583)
    block(2.464, -2.427, 1.229, 1.248)
    spoil(k, scene, 93, 0.897, 0.693, 0, -4.261, 1.522)
  }
  if (id === 156) {
    for (let j = 0; j < 9; j++) {
      const z = 3.17 + 0.946 * random()
      const x = (j - 4) * 0.779
      spoil(k, scene, 89, 0.781, x, 0, z, 2.132 + random())
    }
    block(0, 3.644, 8, 1.862)
    for (const d of [-1, 1]) {
      place(scene, 'wooden_crate_02', 3.693 * d, 0.016, 1.677, 0.991, 0.517)
      box(scene, wood, 3.276 * d, 1.154, 2.651, 0.245, 3.051, 0.235).rotation.z = 0.577 * d
    }
    localLight(scene, 0.13, 2.86, 2.569, 0x93caff, 5.449, 6.271)
  }
  if (id === 8) {
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 1.621
      const frame = group(scene, x, 0, 0)
      frame.rotation.set(0.116 * (random() - 0.5), pi * 0.5, 0.104 * (random() - 0.5), 'YXZ')
      struts(k, frame, 3.61, 3.018, i === 1, 2179 + i * 41)
      for (const d of [-1, 1]) block(x, d * 1.624, 0.37, 0.423)
    }
    // The cut ends bear on the floor or on the length below them.
    // Keep the centre of the passage and the place for the lamp clear.
    const sliver = mat(0xffca84, 'rough_wood')
    for (let j = 0; j < 12; j++) {
      const d = j % 2 ? -1 : 1
      const x = (Math.floor(j / 2) - 2.5) * 1.621 + 0.065 * (random() - 0.5)
      const z = d * (1.422 + 0.097 * random())
      const span = 0.794 + random() * 0.431
      const base = hewn(k, scene, x, 0.073, z, 0.152, span, 0.182, 1022 + j * 31, true)
      base.rotation.set(0, (random() - 0.5) * 0.266, pi * 0.5 * d, 'YXZ')
      if ((j * 5) % 12 < 6) {
        const piece = hewn(k, scene, x + 0.094, 0.207, z, 0.124, span * 0.721, 0.148, 3190 + j * 7, true)
        piece.rotation.set(0, 0.533 * (random() - 0.5), -pi * 0.5 * d, 'YXZ')
      }
      for (let i = 0; i < 7; i++) {
        const shard = k.mesh(
          scene,
          k.rock,
          sliver,
          x + 0.92 * (random() - 0.5),
          0.008,
          z - d * (0.132 + random() * 0.326),
          0.036 + 0.181 * random(),
          0.018 + random() * 0.014,
          0.017 + random() * 0.023,
        )
        shard.rotation.y = (random() - 0.5) * 2
      }
    }
    for (const x of [-3.943, -1.13, 3.762]) {
      const pitch = -0.131,
        tilt = 0.442 + 0.079 * Math.sin(x * 2.626),
        length = 3.469
      const y = 0.5 * length * Math.cos(pitch) * Math.cos(tilt) - 0.024
      const timber = hewn(k, scene, x, y, -1.621, 0.216, length, 0.247, Math.floor(x * 388), true)
      timber.rotation.set(pitch, 0, tilt)
    }
  }
  if (id === 46 || id === 93) {
    const gas = id === 46
    localLight(scene, gas ? -1.626 : 0.357, 1.914, -3.671, 0x9aaf49, gas ? 6.948 : 3.452, 6.383)
    place(scene, 'wooden_crate_02', -3.213, 0, -1.013, 0.758, -0.104)
    place(scene, 'oil_tin', -3.218, 0.763, -1.34, 0.336, 0.659)
    block(-3.213, -1.013, 0.939, 0.961)
    pipe(k, scene, metals(k).rust, [-3.344, 0.117, -2.19], [-3.344, h + 0.523, -2.19], 0.091, 2)
    pipe(k, scene, metals(k).verdigris, [-3.646, 0.056, -1.966], [-3.646, h + 0.438, -1.966], 0.146, 2)
  }
  scene.fog = new T.FogExp2(id === 46 ? 0x656347 : id === 89 ? 0x5c6774 : 0x635f5a, id === 46 ? 0.096 : 0.063)
  return (x: number, z: number) =>
    test(x, z) && !wells.some((w) => 'r' in w && Math.hypot(x - w.x, z - w.z) < w.r + 0.179)
}
