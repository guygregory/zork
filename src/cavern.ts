import * as T from 'three'
import type { State } from './world'
import { bearings } from './compass'
const tau = 2 * Math.PI
const rockPalette = (s: State) => {
  if (/Hades|Land of the Dead/.test(s.name)) return [0x8e5843, 0x503433, 0x4a1810]
  if (/Sandy|Egyptian/.test(s.name)) return [0xd5b384, 0xd4af80, 0x9c714e]
  if (/Gas Room|Bat Room|Squeaky|Smelly/.test(s.name)) return [0x716351, 0x6a614d, 0x535736]
  if (/Maze|Dead End/.test(s.name)) return [0x948773, 0x8e7661, 0x251c18]
  if (/Cold|Stream|Reservoir|Canyon|Loud|Chasm|Damp|Atlantis/.test(s.name))
    return [0x90a6a8, 0x78868a, 0x1f363f]
  return [0xaca497, 0x887c6e, 0x282323]
}
export const isMine = (s: State) =>
  /Mine|Shaft|Timber|Ladder|Machine|Slide Room/.test(s.name) || [249, 156].includes(s.here)
export const isHall = (s: State) =>
  /Temple|Egyptian|Altar|Dam|Gallery|Treasure|Studio|Mirror|Maintenance|Torch Room|Dome Room|Strange Passage/.test(
    s.name,
  )
export const isCave = (s: State) => ![27, 75, 187].includes(s.here) && !isMine(s) && !isHall(s)

// Model the edges of each cave as stacked rings. Cut the entrances out of
// the wall itself. Portals inherit the same bearings as the eight ZIL exits.
export function cavern(k: any, s: State) {
  const { scene, mat, random, mesh, rock, group, box } = k
  const [color, floorTint, haze] = rockPalette(s)
  const maze = /Maze|Dead End/.test(s.name)
  const tunnel = /Passage|Maze|Dead End/.test(s.name)
  const shallow = /Sandy|Engravings|Bat Room|Maze|Dead End/.test(s.name)
  const vault = /Reservoir|Canyon|Chasm|Loud|Cyclops|Atlantis|Round Room/.test(s.name)
  const drop = [106, 247, 162].includes(s.here)
  const height = vault ? 8.6 : shallow ? 3.65 : 5.2
  const geo = new T.BufferGeometry()
  const xyz: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    triangles: number[] = []
  const N = 144,
    sector = N / 8
  const exits = new Set(s.exits.map((e) => bearings.indexOf(e.dir)).filter((n) => n >= 0))
  const outside = (a: number) => [Math.sin(a), -Math.cos(a)]
  const radii: number[] = []
  const twist = maze ? 0 : random() * tau
  for (let i = 0; i < N; i++) {
    const a = (i * tau) / N
    const lane = exits.has(Math.round(i / sector) % 8) && Math.abs(i - Math.round(i / sector) * sector) < 5
    const width = tunnel
      ? Math.min(...[...exits].map((j) => Math.abs(Math.sin(a - (j * Math.PI) / 4))), 1)
      : 0
    const r =
      (lane ? 6.05 : 6.35 - width * 2.15) +
      Math.sin(5 * a + twist) * 0.23 +
      Math.sin(3 * a) * 0.22 +
      random() * 0.31
    radii.push(r)
  }
  const layers = [
    -0.32,
    0.15,
    0.55,
    1.23,
    1.94,
    2.34,
    2.65,
    2.91,
    3.24,
    3.24 + (height - 3.24) * 0.28,
    3.24 + (height - 3.24) * 0.68,
    height,
    height + 0.28,
    height + 0.58,
    height + 0.9,
    height + 1.35,
  ]
  const rough = new T.Color()
  for (let row = 0; row < layers.length; row++) {
    for (let i = 0; i <= N; i++) {
      const n = i % N,
        a = (tau * n) / N
      const col = Math.round(n / sector)
      const door = exits.has(col % 8)
      const [x, z] = outside(a)
      const roof = Math.max(0, row - 11)
      const r0 = radii[n] * (1 - roof * 0.25)
      const ridge = (lane: number) => 0.22 * Math.sin(7 * a + lane + twist) + 0.14 * Math.cos(13 * a - lane)
      const r = r0 + (roof < 4 ? ridge(row * 0.8) + (random() - 0.5) * 0.55 : 0)
      const j = xyz.length / 3
      const level = layers[row] + (random() - 0.5) * (row < 7 ? 0.22 : 0.41)
      const y = row === 15 ? height + 1.35 : level
      const value = T.MathUtils.clamp(
        (0.56 + random() * 0.52) * (row === 0 ? 0.24 : row === 1 ? 0.68 : row > 10 ? 0.63 : 1),
        0.08,
        1,
      )
      if (i === N || row === 15) {
        const start = row === 15 ? row * (N + 1) : j - N
        if (i === 0) {
          xyz.push(0, y, 0)
          colors.push(0.52, 0.52, 0.52)
        } else {
          xyz.push(...xyz.slice(3 * start, 3 * start + 3))
          colors.push(...colors.slice(3 * start, 3 * start + 3))
        }
      } else {
        xyz.push(x * r, y, z * r)
        rough.setRGB(value, value * 0.98, value * 0.91)
        colors.push(rough.r, rough.g, rough.b)
      }
      uv.push((i / N) * 8, y * 0.23 + roof * 0.32)
      if (!i || !row) continue
      const left = j - 1,
        down = j - (N + 1)
      const offset = Math.abs(i - 0.5 - Math.round((i - 0.5) / sector) * sector)
      if (door && row <= 7 && offset < (row <= 5 ? 4 : row === 6 ? 3 : 2)) continue
      triangles.push(down - 1, j, left, down - 1, down, j)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  const wall = mat(color, 'rock_face_03', 1).clone()
  wall.vertexColors = true
  wall.side = T.DoubleSide
  wall.roughness = /Cold|Atlantis|Damp|Reservoir/.test(s.name) ? 0.43 : 0.74
  const shell = new T.Mesh(geo, wall)
  shell.receiveShadow = true
  scene.add(shell)
  const stone = mat(color, 'rock_face_03', 1.25)
  const ground = mat(floorTint, s.here === 155 ? 'coast_sand_rocks_02' : 'rocky_terrain_02', 3.5)
  // Extend the floor under the entrance, leaving space for real chasms.
  const lip = drop ? 0 : -9
  const edge = new T.Group()
  scene.add(edge)
  if (drop) {
    edge.rotation.y = s.here === 247 ? Math.PI * 0.5 : s.here === 106 ? 0.7 : 0
    for (let i = -8; i <= 8; i++) {
      const b = mesh(edge, rock, stone, i * 0.77, -1 + random() * 0.18, -0.22, 1.2, 2.07, 1.26)
      b.rotation.y = random() * 0.4
      mesh(edge, rock, stone, i * 0.92, -4.65, -5.7, 1.53, 10, 1.2)
    }
    box(edge, mat(0x050907), 0, -8, 0, 20, 0.05, 20)
  }
  box(edge, ground, 0, -0.116, (9 + lip) / 2, 18, 0.225, 9 - lip)
  const black = mat(0x010203, '', 1, true)
  for (const j of exits) {
    const mouth = group(scene)
    mouth.rotation.y = (-j * Math.PI) / 4
    box(mouth, black, 0, 1.94, -9, 4.6, 4.6, 0.2)
    box(mouth, stone, 0, 3.3, -7.6, 3.3, 0.58, 3.4)
    for (const d of [-1, 1]) {
      box(mouth, stone, d * 1.31, 1.39, -7.6, 0.52, 3.3, 3.8)
      for (let q = 0; q < 5; q++) {
        const a = q * 0.31
        const b = mesh(
          mouth,
          rock,
          stone,
          d * 1.43 * Math.cos(a),
          1.62 + 1.73 * Math.sin(a),
          -5.87,
          1.07 + random() * 0.32,
          1.08,
          1.56,
        )
        b.rotation.z = d * a
      }
      mesh(mouth, rock, stone, 1.46 * d, 0.67, -5.9, 1.26, 2.27, 1.49)
    }
  }
  // Fluting, fallen debris and ceiling teeth follow the contour.
  const debris = new T.InstancedMesh(rock, stone, 190)
  const m = new T.Object3D()
  let n = 0
  for (let i = 0; i < 190; i++) {
    const a = random() * tau
    const idx = Math.floor((a * N) / tau)
    const onFloor = i % 4 !== 0
    const r = radii[idx] - (onFloor ? random() ** 2 * 2.9 + 0.36 : random() * 4.46)
    const [x, z] = outside(a)
    if (
      drop &&
      new T.Vector3(x * r, 0, z * r).applyAxisAngle(new T.Vector3(0, 1, 0), -edge.rotation.y).z < 0 &&
      onFloor
    )
      continue
    const w = 0.03 + random() ** 2 * 0.38
    m.scale.set(w, onFloor ? w * 0.63 : w * 5, w * 1.27)
    m.position.set(x * r, onFloor ? w * 0.09 : height + 0.22, z * r)
    m.rotation.set(0, random() * tau, random() * 0.32)
    m.updateMatrix()
    debris.setMatrixAt(n++, m.matrix)
  }
  debris.count = n
  scene.add(debris)
  scene.fog = new T.FogExp2(haze, maze ? 0.06 : vault ? 0.052 : 0.038)
  return (x: number, z: number) => {
    const a = Math.atan2(x, -z)
    const i = Math.round((a / tau + 1) * N) % N
    if (drop && Math.sin(edge.rotation.y) * x + Math.cos(edge.rotation.y) * z < 0.4) return false
    return Math.hypot(x, z) < radii[i] - 0.65
  }
}
