import * as T from 'three'
import type { State } from './world'
import { localLight, type Kit } from './craft'
import { daylightCleft } from './cleft'
import { gravel, rocks } from './geology'
import { chipSeed } from './chips'
import { spar } from './spar'
import { land } from './terrain'
import { surfaceFinish } from './lighting'
import type { Well } from './stonework'
const pi = Math.PI,
  tau = pi * 2

// An upward or downward maze exit has no compass bearing in the story.
// Put the incline in a free sector of the chamber. It keeps its UP / DOWN
// action while the compass continues to describe the horizontal passages.
export function slopes(k: Kit, s: State, exits: Set<number>) {
  const climbs = new Map<number, number>()
  const wells: Well[] = []
  if (!/Maze|Dead End/.test(s.name)) return { climbs, wells }
  const mouths = (k.scene.userData.mouths = {})
  for (const exit of s.exits) {
    const dir = exit.dir
    if (dir !== 'up' && dir !== 'down') continue
    let best = 0,
      index = -1
    for (let i = 0; i < 8; i++) {
      if (exits.has(i)) continue
      const f =
        Math.min(...[...exits].map((j) => Math.min(8 - Math.abs(i - j), Math.abs(i - j)))) +
        0.1 * Math.cos(s.here + i * 1.71)
      if (f > best) {
        best = f
        index = i
      }
    }
    if (index < 0) continue
    const a = index * pi * 0.25
    const sign = dir === 'up' ? 1 : -1
    Object.assign(mouths, { [dir]: { a, r: 4.612, y: sign === 1 ? 1.964 : 0.787 } })
    climbs.set(index, sign)
    exits.add(index)
    if (sign === -1)
      wells.push({ x: 6.484 * Math.sin(a), z: -6.484 * Math.cos(a), width: 2.162, length: 4.513, angle: -a })
  }
  return { climbs, wells }
}

// Draw through to the next bend. A ring follows the floor, then climbs
// the vertical flanks, rounding over the crown of the tunnel. Keep a low
// relief on the path so the wall coarsening never cuts across the opening.
export function tunnel(k: Kit, s: State, index: number, grade: number) {
  const { scene, group, mesh, random, mat } = k
  const maze = /Maze|Dead End/.test(s.name)
  const mouth = group(scene)
  mouth.rotation.y = -index * pi * 0.25
  const side = Math.cos(s.here + index * 2.377) > 0 ? 1 : -1
  if ((s.here === 25 && index === 2) || (s.here === 155 && index === 5))
    daylightCleft(k, mouth, s.here === 155, side)
  const fire = s.here === 13 || s.here === 38
  const damp = /Damp|Cold|Loud|Atlantis/.test(s.name)
  const dark = surfaceFinish(mat(fire ? 0xbd805f : maze ? 0xb2997e : 0xb8aca3, 'rock_face_03'), 'erosion')
  const gradeStone = surfaceFinish(
    mat(maze ? 0xd5ab82 : damp ? 0xb7dae1 : 0xe5d0b2, maze ? 'dry_riverbed_rock' : 'marble_cliff_02'),
    'erosion',
  )
  gradeStone.roughness = damp ? 0.347 : 0.61
  gradeStone.vertexColors = true
  gradeStone.side = T.DoubleSide
  const seed = 1.41 * index + s.here * 0.638
  const bend = (r: number) =>
    side *
    (0.47 * Math.sin(0.803 * r + seed) * T.MathUtils.smoothstep(r, 5.4, 10) +
      4.372 * T.MathUtils.smoothstep(r, 6.48, 13.671))
  const climb = (r: number) =>
    grade * (Math.max(0, r - 4.026) * 0.394 + T.MathUtils.smoothstep(r, 6.1, 9.83) * 1.843)
  const start = grade ? 3.747 : 5.449
  const positions: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    tri: number[] = []
  const N = 36,
    L = 31
  for (let j = 0; j <= L; j++) {
    const r = T.MathUtils.lerp(start, 14.748, j / L)
    const neck = 0.968 + 0.242 * Math.cos((r - 4.416) * 1.41) + 0.253 * T.MathUtils.smoothstep(r, 7.1, 11.316)
    const shoulder = 1.034 + neck * 0.131
    const dx = bend(r)
    const dz = (0.492 * (bend(r + 0.21) - bend(r - 0.21))) / 0.42
    const high = 2.379 + 0.581 * neck
    for (let i = 0; i <= N; i++) {
      const a = ((i % N) * tau) / N
      const z = -Math.cos(a),
        x = Math.sin(a)
      const ridge = land(2.37 * x + seed, z * 2.1 + r * 1.35)
      const seam = 0.093 * Math.sin(r * 3.25 + 2.719 * x + seed) + 0.067 * Math.cos(5.68 * r + 2.371 * z)
      const offset = Math.sign(x) * Math.abs(x) ** 0.573 * (shoulder + 0.183 * ridge + seam)
      const wall = 1 + Math.sign(z) * Math.abs(z) ** 0.748
      const y = climb(r) + (high * 0.5 + 0.138 * ridge) * wall - 0.121 + 0.071 * ridge
      const v = positions.length / 3
      positions.push(dx + offset, y, -r + dz * offset)
      uv.push((i * 2.49) / N, r * 0.247)
      const light = Math.max(
        0.008,
        (0.65 + 0.34 * ridge + 0.145 * Math.sin(r * 2.121 + z)) *
          (1 - T.MathUtils.smoothstep(r, 10.432, 14.74)),
      )
      colors.push(light, light, light * 0.962)
      if (!i || !j) continue
      tri.push(v - N - 2, v - N - 1, v - 1, v - N - 1, v, v - 1)
    }
  }
  // A few lines of sight, especially between two adjacent exits in the
  // Round Room, reach the end of the sweep. Continue behind the bend.
  // Closing the ring gives the fog and reflected view a finite depth.
  const end = positions.length / 3
  for (let i = 0; i <= N; i++) {
    const j = (L * (N + 1) + i) * 3
    const n = i % N
    const stone = land(n * 0.317 + seed, 0.42)
    positions.push(
      positions[j] + side * (0.53 + 0.22 * stone),
      positions[j + 1] + 0.52 * grade + 0.173 * stone,
      positions[j + 2] - 1.154 + 0.193 * stone,
    )
    uv.push((i * 2.49) / N, 3.957)
    colors.push(0.043, 0.049, 0.051)
    if (!i) continue
    const here = end + i
    tri.push(here - N - 2, here - N - 1, here - 1, here - N - 1, here, here - 1)
    tri.push(end + N + 1, here - 1, here)
  }
  positions.push(bend(14.748) + side * 1.563, climb(14.748) + 1.367 + 0.61 * grade, -16.621)
  uv.push(1.27, 4.382)
  colors.push(0.019, 0.027, 0.039)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  const throat = mesh(mouth, geo, gradeStone, 0, 0, 0, 1, 1, 1)
  throat.castShadow = true
  // Scalloped arch at the threshold, flaking rock and scree in the bend.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const a = j * 0.228
      const at = grade ? 4.873 : 5.906
      const shape = mesh(
        mouth,
        rocks[(j + index) % 5],
        dark,
        d * 1.418 * Math.cos(a),
        climb(at) + 1.503 + 1.583 * Math.sin(a),
        -at,
        1.051 + random() * 0.476,
        1.161,
        1.79 + random() * 0.5,
      )
      shape.rotation.set(0.157 * random(), d * 0.216, d * a)
    }
    for (let j = 0; j < 13; j++) {
      const r = start + (j + 0.673) * 0.571
      const radius = 1.21 + 0.241 * Math.sin(1.648 * r)
      const h = 0.819 + random() * 1.861
      const b = mesh(
        mouth,
        rocks[j % 5],
        dark,
        d * radius + bend(r),
        climb(r) + h * 0.397,
        -r,
        0.974,
        h,
        1.431,
      )
      b.rotation.z = d * (random() - 0.5) * 0.37
    }
  }
  for (let j = 0; j < 87; j++) {
    const r = start + random() * 5.713
    const w = 0.048 + random() ** 3 * 0.282
    const x = bend(r) + (random() - 0.5) * 2.01
    const stone = mesh(mouth, gravel[j % 5], dark, x, climb(r) + 0.017, -r, w * 1.7, w * 0.591, w)
    stone.rotation.y = random() * tau
    stone.castShadow = w > 0.174
  }
  if (grade) {
    for (let j = 0; j < 19; j++) {
      const r = 4.127 + j * 0.277
      const b = mesh(mouth, rocks[j % 5], dark, bend(r), climb(r) - 0.201, -r, 2.962, 0.526, 0.677)
      b.rotation.x = grade * 0.247
    }
  }
  // A shaft of glancing light reveals the elbow. It has the same hue in
  // every maze passage, independent of the importance of the destination.
  if (maze) {
    const sheen = mat(0xb9cfde, 'marble_cliff_02', 0.463)
    for (let i = 0; i < 20; i++) {
      const r = 6.815 + random() * 2.361
      const w = 0.044 + random() ** 2 * 0.207
      const h = 0.47 + random() * 2.476
      const x = bend(r) - side * (0.972 + 0.166 * Math.cos(r * 3))
      mesh(mouth, rocks[i % 5], sheen, x, climb(r) + h * 0.326, -r, w, h, w * 1.76)
    }
  }
}

export function seep(k: Kit, exits: Set<number>, climbs: Map<number, number>) {
  // A common band of calcite seams and miniature rimstone pools. Let the
  // lantern catch the different tilts of crystals at the edge of the path.
  const { mat, mesh, scene, random } = k
  const vein = surfaceFinish(mat(0xd9c9ab, 'marble_cliff_02', 0.431), 'erosion')
  vein.userData.spar = 'needle'
  vein.flatShading = true
  vein.normalScale.set(0.183, 0.117)
  vein.roughness = 0.264
  const shell = mat(0xc6ad84, 'rock_face_03', 0.39)
  const anchors: number[][] = []
  const crystal = new T.CylinderGeometry(0.018, 0.5, 1, 6)
  for (let j = 0; j < 18; j++) {
    const a = tau * random()
    if (
      exits.has(Math.round((a * 8) / tau) % 8) &&
      Math.abs(a - (Math.round((a * 8) / tau) * tau) / 8) < 0.296
    )
      continue
    const r = 3.18 + 1.143 * random()
    const x = Math.sin(a) * r,
      z = -Math.cos(a) * r
    anchors.push([x, z])
    for (let i = 0; i < 11; i++) {
      const u = random() * tau,
        ro = random() * 0.52
      const h = 0.078 + 0.802 * random() ** 2,
        w = 0.059 + 0.157 * random()
      const b = mesh(
        scene,
        i % 2 ? rocks[i % 5] : crystal,
        i % 2 ? shell : vein,
        x + Math.sin(u) * ro,
        h * 0.35,
        z + Math.cos(u) * ro,
        w,
        h,
        w * 1.37,
      )
      chipSeed(k, b.position.x, b.position.z, w)
      b.rotation.set(0.182 * Math.cos(u), a, 0.397 * Math.sin(u))
    }
  }
  spar(k, anchors)
  for (const [n, d] of climbs) {
    const a = n * pi * 0.25
    localLight(scene, 6.719 * Math.sin(a), 1.741 + d, -6.719 * Math.cos(a), 0x819cb6, 5.467, 6.39)
  }
}
