import { arcades } from './arcades'
import { cleft, chimney, vaultRock } from './karst'
import { sky } from './alpine'
import { crossroads } from './crossroads'
import { tunnel as passage, slopes, seep } from './tunnels'
import { excavation, rim } from './excavation'
import { shafts, sanctuary } from './sanctuaries'
import { pavement } from './stonework'
import { mineral } from './geology'
import { ember, tiling, type Kit } from './craft'
import * as T from 'three'
import { chipFloor } from './chips'
import type { State } from './world'
import { surfaceFinish } from './lighting'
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
  /Mine|Shaft|Timber|Ladder|Machine|Slide Room/.test(s.name) || [249, 156, 235, 171, 46, 93].includes(s.here)
export const isHall = (s: State) =>
  /Temple|Egyptian|Altar|Dam Lobby|Gallery|Treasure|Studio|Mirror|Maintenance|Torch Room|Dome Room|Strange Passage/.test(
    s.name,
  )
export const isCave = (s: State) => ![27, 75, 187].includes(s.here) && !isMine(s) && !isHall(s)

// Model the edges of each cave as stacked rings. Cut the entrances out of
// the wall itself. Portals inherit the same bearings as the eight ZIL exits.
export function cavern(k: Kit, s: State, previousDig?: number) {
  const { scene, mat, random, mesh, box } = k
  const [color, haze] = rockPalette(s)
  const maze = /Maze|Dead End/.test(s.name)
  const tunnel = /Passage|Maze|Dead End/.test(s.name)
  const shallow = /Sandy|Engravings|Bat Room|Maze|Dead End/.test(s.name)
  const vault = /Reservoir|Canyon|Chasm|Loud|Cyclops|Atlantis|Round Room/.test(s.name)
  const height = s.here === 205 ? 14.1 : vault ? 8.6 : s.here === 175 ? 7.35 : shallow ? 3.65 : 5.2
  const skylight = k.lightField.sun.intensity > 0
  const beam = k.lightField.sun.position.clone().sub(k.lightField.sun.target.position)
  const opening = beam.multiplyScalar((height + 0.57) / Math.max(1, beam.y))
  opening.x = T.MathUtils.clamp(opening.x, -2.54, 2.54)
  opening.z = T.MathUtils.clamp(opening.z, -2.54, 2.54)
  if (s.here === 216) opening.set(0, 0, -0.51)
  if ([127, 78].includes(s.here)) {
    opening.z = -3.04
    opening.x = -1.61
  }
  const aperture =
    s.here === 216 ? 1.936 : s.here === 127 ? 1.545 : s.here === 155 ? 1.286 : vault ? 1.471 : 0.967
  const geo = new T.BufferGeometry()
  const xyz: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    triangles: number[] = []
  const N = 144,
    sector = N / 8
  const gateway = s.here === 38 ? 4 : s.here === 13 ? 0 : -1
  const exits = new Set(s.exits.map((e) => bearings.indexOf(e.dir)).filter((n) => n >= 0))
  // The east wall is built as a continuous breakable face. Its pieces
  // occupy the same space on either side of the interpreter flag.
  if (s.here === 78) exits.delete(2)
  const { climbs, wells: slants } = slopes(k, s, exits)
  const outside = (a: number) => [Math.sin(a), -Math.cos(a)]
  const radii: number[] = []
  const twist = maze ? 0 : random() * tau
  const natural = skylight && s.here !== 216
  const radius = natural
    ? cleft(s.here, aperture, twist)
    : (a: number) => aperture * (1 + 0.23 * Math.cos(a * 3) + 0.215 * Math.sin(a * 7 + twist))
  for (let i = 0; i < N; i++) {
    const a = (i * tau) / N
    const lane = exits.has(Math.round(i / sector) % 8) && Math.abs(i - Math.round(i / sector) * sector) < 5
    const width = tunnel
      ? Math.min(...[...exits].map((j) => Math.abs(Math.sin(a - (j * Math.PI) / 4))), 1)
      : 0
    const run = s.here === 228 ? 3.854 : tunnel && !maze ? 3.137 : maze ? 2.612 : 2.15
    const r =
      (lane ? 6.05 : 6.35 - width * run) +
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
  for (let row = 0; row < (natural ? 12 : layers.length); row++) {
    for (let i = 0; i <= N; i++) {
      const n = i % N,
        a = (tau * n) / N
      const col = Math.round(n / sector)
      const door = exits.has(col % 8)
      const [x, z] = outside(a)
      const roof = Math.max(0, row - 11)
      const cut = skylight ? roof * 0.25 : 0
      const r0 = radii[n] * (1 - roof * 0.25) + (skylight && !natural ? cut * radius(a) : 0)
      const ridge = (lane: number) => 0.22 * Math.sin(7 * a + lane + twist) + 0.14 * Math.cos(13 * a - lane)
      // The Cyclops Room stair cuts through the north wall above the
      // normal tunnel portals. Leave room for its entire vaulted landing.
      const landing =
        s.here === 78 && row >= 8 && row <= 11
          ? 4.819 * T.MathUtils.smoothstep(Math.cos(a + 0.115), 0.912, 0.962)
          : 0
      const r = r0 + landing + (roof < 4 ? ridge(row * 0.8) + (random() - 0.5) * 0.55 : 0)
      const j = xyz.length / 3
      const level = layers[row] + (random() - 0.5) * (row < 7 ? 0.22 : 0.41)
      const y = row === 15 ? height + 1.35 : level
      const value = T.MathUtils.clamp(
        (0.56 + random() * 0.52) * (row === 0 ? 0.24 : row === 1 ? 0.68 : row > 10 ? 0.63 : 1),
        0.08,
        1,
      )
      if (i === N || (row === 15 && !skylight)) {
        const start = row === 15 && !skylight ? row * (N + 1) : j - N
        if (i === 0) {
          xyz.push(0, y, 0)
          colors.push(0.52, 0.52, 0.52)
        } else {
          xyz.push(...xyz.slice(3 * start, 3 * start + 3))
          colors.push(...colors.slice(3 * start, 3 * start + 3))
        }
      } else {
        xyz.push(x * r + opening.x * cut, y, z * r + opening.z * cut)
        rough.setRGB(value, value * 0.98, value * 0.91)
        colors.push(rough.r, rough.g, rough.b)
      }
      uv.push((i / N) * 8, y * 0.23 + roof * 0.32)
      if (!i || !row) continue
      const left = j - 1,
        down = j - (N + 1)
      const offset = Math.abs(i - 0.5 - Math.round((i - 0.5) / sector) * sector)
      if (((s.here === 228 && col % 4 === 0) || (s.here === 15 && col === 4)) && offset < 5 && row <= 9)
        continue
      if (s.here === 78 && col % 8 === 2 && offset < 7 && row <= 9) continue
      if (col % 8 === gateway && row <= 10 && offset < 9) continue
      if (door && row <= 7 && offset < (row <= 5 ? 4 : row === 6 ? 3 : 2)) continue
      if (climbs.get(col % 8) === 1 && row <= 10 && offset < 4) continue
      if ((s.here === 4 || s.here === 205) && col % 8 === 0 && offset < 5 && row < 11) continue
      triangles.push(down - 1, j, left, down - 1, down, j)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  const wall = surfaceFinish(
    mat(color, s.here === 155 ? 'marble_cliff_02' : s.here % 2 === 0 ? 'rock_face_03' : 'dry_riverbed_rock'),
    'erosion',
  )
  wall.vertexColors = true
  wall.side = T.DoubleSide
  wall.roughness = /Cold|Atlantis|Damp|Reservoir/.test(s.name) ? 0.43 : 0.74
  const shell = new T.Mesh(geo, wall)
  shell.castShadow = shell.receiveShadow = true
  if (skylight && !natural) {
    const light = ember(0xd0eaff, 2.613)
    const shine = mesh(scene, k.orb, light, opening.x, height + 3.18, opening.z, 8, 0.853, 8)
    shine.castShadow = false
    shine.userData.noBake = true
  }
  scene.add(shell)
  if (natural) {
    // The old cap used four rings with eleven draws per column.
    // Preserve the layout of the floor, even in a restored game.
    for (let i = 0; i < 11 * (N + 1); i++) random()
    vaultRock(k, wall, s.here, N, geo.attributes.position, opening.x, height + 1.35, opening.z, radius)
  }
  const key = s.here
  const groundType =
    key === 228
      ? 'seaworn_stone_tiles'
      : key === 25
        ? 'brown_mud_rocks_01'
        : key === 175
          ? 'stone_tiles_03'
          : key === 145
            ? 'red_sandstone_pavement'
            : key === 102
              ? 'wet_mossy_concrete_wall'
              : key === 155
                ? 'coast_sand_rocks_02'
                : key === 4
                  ? 'marble_tiles'
                  : [15, 205].includes(key)
                    ? 'slate_floor_03'
                    : /Stream|Reservoir|Damp|Chasm|Cold|Canyon/.test(s.name)
                      ? 'dark_rock_02'
                      : maze
                        ? 'forest_ground_06'
                        : 'dry_riverbed_rock'
  const ground = tiling(
    mat(maze ? 0xb6ad9d : 0xdbd1b9, groundType),
    maze ? 3.54 : 4.83,
    4.35,
    key === 155 ? 'wear' : 'polish',
  )
  ground.roughness = key === 155 ? 0.821 : key === 4 ? 0.38 : maze ? 0.67 : 0.61
  ground.normalScale.setScalar(maze ? 0.66 : 0.551)
  const wells = [...shafts(k, s), ...slants]
  if (key === 155) {
    rim(k, opening.x, height + 1.35, opening.z, radius)
    excavation(k, s, previousDig)
  } else if (wells.length) pavement(k, ground, wells)
  else box(scene, ground, 0, -0.116, 0, 18, 0.225, 18)
  for (const j of exits) {
    if (j === gateway || (s.here === 130 && j === 0) || s.here === 228 || (s.here === 15 && j === 4)) continue
    passage(k, s, j, climbs.get(j) ?? 0)
  }
  const safe = (x: number, z: number) =>
    key !== 155 &&
    !wells.some((w) => {
      const dx = x - w.x,
        dz = z - w.z
      if ('r' in w) return Math.hypot(dx, dz) < w.r
      const c = Math.cos(w.angle ?? 0),
        sn = Math.sin(w.angle ?? 0)
      return Math.abs(c * dx - sn * dz) < w.width * 0.5 && Math.abs(sn * dx + c * dz) < w.length * 0.5
    })
  chipFloor(k, 'slate', wells.length ? 0 : -0.0035, wells, safe)
  if (maze) seep(k, exits, climbs)
  mineral(k, s, height, radii, exits, safe)
  scene.fog = new T.FogExp2(
    s.here === 127 ? 0x4f6376 : maze ? 0x4d5364 : vault ? 0x425e69 : haze,
    key === 15 ? 0.029 : key === 78 ? 0.043 : maze ? 0.063 : vault ? 0.064 : 0.052,
  )
  if (natural) sky(k, 0, chimney(k, wall, s.here, N, opening.x, height + 1.35, opening.z, radius))
  sanctuary(k, s)
  crossroads(k, s.here)
  arcades(k, s)
  return (x: number, z: number) => {
    const a = Math.atan2(x, -z)
    const i = Math.round((a / tau + 1) * N) % N
    const j = Math.round(i / sector) % 8
    const r = Math.hypot(x, z)
    if (key === 78 && x > 4.729 && Math.abs(z) < 2.635) return false
    if (climbs.has(j) && r > 3.654) return false
    return r < radii[i] - 0.701 && (!exits.has(j) || r < 4.875)
  }
}
