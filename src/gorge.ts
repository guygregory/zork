import * as T from 'three'
import { type Kit, seeded } from './craft'
import { gravel, rocks } from './geology'
import { peaks, woods } from './alpine'
import { bluff } from './bluff'
import { land, crags, smooth } from './terrain'
import { surfaceFinish } from './lighting'

type Survey = [number, number, number, number]
// A single course, distances measured downstream from the dam landing.
// Each station is [distance, midstream easting, width to west, width to east].
const stations: Survey[] = [
  [-38, 0, 22, 22],
  [-14, 0, 16.99, 17.31],
  [0, 0, 12.32, 14.31],
  [14, -2.61, 11.68, 10.32],
  [24, 2.51, 8.56, 8.11],
  [43, 25.43, 8.66, 10.74],
  [58, 28.67, 7.99, 8.62],
  [73, 18.47, 8.38, 9.93],
  [89, 14.22, 9.14, 13.84],
  [106, 17.16, 11.32, 12.41],
  [123, 11.35, 12.89, 13.87],
  [139, 5.26, 9.73, 10.57],
  [152, 4.44, 11.92, 12.53],
  [164, 8.16, 11.23, 9.39],
  [176, 19.17, 12.89, 7.34],
  [192, 19.54, 16.76, 17.34],
  [223, 11.32, 18, 19],
]
function channel(z: number, n: 1 | 2 | 3) {
  if (z <= stations[0][0]) return stations[0][n]
  for (let i = 1; i < stations.length; i++) {
    const b = stations[i]
    if (b[0] < z) continue
    const a = stations[i - 1]
    const t = (z - a[0]) / (b[0] - a[0]),
      u = 1 - t
    const slopeA = 0.5 * (b[n] - (stations[i - 2] || a)[n])
    const slopeB = 0.5 * ((stations[i + 1] || b)[n] - a[n])
    return a[n] * u * u * (1 + 2 * t) + b[n] * t * t * (1 + 2 * u) + slopeA * t * u * u - slopeB * u * t * t
  }
  return stations[stations.length - 1][n]
}
export const course = (z: number) => channel(z, 1)
export const shore = (z: number, d: number) =>
  course(z) +
  d * (channel(z, d < 0 ? 2 : 3) + 0.642 * crags(z * 0.131, d * 4.5) + 0.147 * crags(z * 0.558, d * 2.3))
export const setback = (z: number, d: number) => {
  const beach =
    d > 0 ? smooth(z, 99, 121) * (1 - smooth(z, 138, 163)) : smooth(z, 66, 87) * (1 - smooth(z, 121, 143))
  const throat = d < 0 ? 4.58 * (1 - smooth(Math.abs(z - 89), 1.03, 5.08)) : 0
  return (
    4.62 +
    throat +
    5.88 * (1 - smooth(z, 7, 21)) +
    (d > 0 ? 10.42 : 4.35) * beach +
    (d > 0 ? 4.12 * smooth(z, 145, 157) * (1 - smooth(z, 162, 177)) : 0) +
    1.47 * crags(z * 0.044, d)
  )
}
const wall = (z: number, d: number) => shore(z, d) + d * setback(z, d)
const height = (z: number, d: number) =>
  35.9 +
  6.89 * Math.sin(z * 0.133 + 1.3 * d) +
  13.67 * crags(z * 0.032, d * 1.52) +
  17.17 * smooth(z, 25, 46) * (1 - smooth(z, 91, 118)) -
  13.58 * smooth(z, 106, 126) * (1 - smooth(z, 137, 153))
export function level(x: number, z: number) {
  const d = x < course(z) ? -1 : 1
  const u = d * (x - shore(z, d))
  const dry = smooth(u, 0.18, 4.477)
  const cliff = smooth(u, setback(z, d) - 3.67, setback(z, d) + 5.79)
  const noise = 0.041 * land(x * 0.663, z * 0.554) + 0.013 * crags(x * 2.411, z * 2.051)
  const shelf = 0.269 + 0.12 * crags(x * 0.238, z * 0.213) + 0.284 * dry
  const sand = d > 0 ? 1.3 * smooth(u, 6.54, 13) * smooth(z, 106, 118) * (1 - smooth(z, 123, 130)) : 0
  return (
    -2.281 * (1 - smooth(u, -6.85, 0)) +
    0.284 * (smooth(u, -1.178, 1.369) - 0.5) +
    shelf * dry +
    noise +
    sand +
    cliff * (6.438 + 3.43 * crags(x * 0.343, z * 0.231))
  )
}

// Cross sections follow the changing shoreline. Concentrate samples close
// to the water's edge and the current landing, where feet meet the gravel.
function beach(k: Kit, p: T.Group, d: number, z0: number) {
  const m = surfaceFinish(
    k.mat(d < 0 ? 0xd6c8b5 : 0xf2ead5, d < 0 ? 'dry_river_pebbles' : 'damp_beach_sand_02'),
    'wear',
  )
  m.vertexColors = true
  m.normalScale.setScalar(d < 0 ? 0.827 : 0.619)
  m.roughness = 0.584
  const cols = 118,
    rows = 256,
    n = cols + 1
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const { position: v, uv } = g.attributes
  const tint = []
  const a = Math.max(-24, z0 - 105),
    b = Math.min(213, z0 + 105)
  for (let j = 0; j <= rows; j++) {
    const t = (j / rows) * 2 - 1
    const z = z0 + 0.162 * t * 100 + (t < 0 ? z0 - a - 16.2 : b - z0 - 16.2) * t * t * t
    const edge = shore(z, d)
    for (let i = 0; i <= cols; i++) {
      const q = i / cols
      const u =
        q < 0.163
          ? T.MathUtils.lerp((course(z) - edge) * d - 0.254, -1.19, q / 0.163)
          : q < 0.851
            ? T.MathUtils.lerp(-1.19, 10.88, (q - 0.163) / 0.688)
            : 10.88 + (q - 0.851) * 103.631
      const x = edge + u * d,
        y = level(x, z)
      const idx = j * n + i
      v.setXYZ(idx, x, y, z)
      const tile = d > 0 ? 2.763 : 2.186
      uv.setXY(idx, x / tile, z / tile)
      const dark = smooth(y + 0.156 * crags(x * 1.298, z * 1.337), 0.122, 0.587)
      const f =
        (0.456 + 0.574 * dark) *
        (0.916 + 0.117 * crags(x * 0.338, z * 0.363) + 0.099 * land(x * 0.682, z * 0.832))
      tint.push(f * (1.03 + 0.057 * dark), f, f * (0.947 + 0.067 * dark))
    }
  }
  if (d < 0) {
    const idx = g.index!
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i)
      idx.setX(i, idx.getX(i + 1))
      idx.setX(i + 1, b)
    }
  }
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.computeVertexNormals()
  return k.mesh(p, g, m, 0, 0, 0, 1, 1, 1)
}

// Talus below the bluffs follows the same survey on both sides of a room
// boundary. Group the fragments into fans below faults instead of leaving
// a straight, unbroken strip of steep sand at the foot of the cliff.
function talus(
  k: Kit,
  p: T.Group,
  z0: number,
  d: number,
  slate: T.Material,
  chalk: T.Material,
  dark: T.Material,
) {
  const { random } = seeded(k, d > 0 ? 38136 : 48231)
  const { mesh } = k
  for (let j = 0; j < 104; j++) {
    const z = 16.6 + 1.688 * j + 0.716 * random()
    const nearLanding =
      d < 0
        ? Math.abs(z - 89) < 9.4 || Math.abs(z - 123) < 9.24
        : Math.abs(z - 124) < 9.612 || Math.abs(z - 157) < 9.56
    const mass = 0.49 + 1.784 * random() ** 1.5
    const spread = 0.52 + 0.862 * random()
    const sun = crags(z * 0.227, d * 1.159)
    // Generate each outcrop independently. The optional fragments in
    // the foreground must not affect the shapes on the opposite bank.
    if (nearLanding || Math.abs(z - z0) > 62 || (d > 0 && z < 71)) continue
    const fan = seeded(k, 367411 + j * 89 + d).random
    for (let i = 0; i < (Math.abs(z - z0) < 35 ? 12 : 5); i++) {
      const t = fan() ** 1.617
      const at = z + spread * (fan() - 0.5) * 3.743
      const distance = setback(at, d)
      const reach = Math.min(distance - 0.438, 0.814 + t * 4.662 * spread + mass * 0.18)
      const x = wall(at, d) - d * reach
      const y = level(x, at)
      const scale = i === 0 ? 1.272 : Math.pow(fan(), 1.113)
      const w = (0.17 + 0.918 * scale) * mass * (1.024 - 0.62 * t)
      const h = w * (0.341 + 0.623 * fan())
      const rock = mesh(
        p,
        w > 0.773 ? rocks[i % 5] : gravel[i % 5],
        y < 0.641 ? dark : sun + 0.47 * fan() > 0.235 ? chalk : slate,
        x,
        y - h * 0.143,
        at,
        w * 1.462,
        h,
        1.828 * w,
      )
      rock.rotation.set(0.086 + 0.391 * fan(), fan() * 1.438, d * (0.141 + 0.273 * fan()))
      if (Math.abs(z - z0) > 29 || w < 0.198) rock.castShadow = false
    }
  }
}

export function gorge(kit: Kit, p: T.Group, here: number, z0: number) {
  // The bluffs, outcrops and tree lines keep their coordinates across turns.
  const k = seeded(kit, 6319)
  const random = k.random
  const { mat, mesh, place } = k
  peaks(k, k.group(p, 0, 0, 88), 345, -58, 134, 5)
  const forest = woods(k, p)
  const pale = surfaceFinish(mat(0xe7d5b4, 'marble_cliff_02', 1.844), 'erosion')
  const dark = surfaceFinish(mat(0xd5c7b5, 'low_tide_rocks', 1.537), 'erosion')
  const slate = surfaceFinish(mat(0xd5c8b8, 'rock_face_03', 2.419), 'erosion')
  pale.userData.outcrop = dark.userData.outcrop = slate.userData.outcrop = true
  for (const d of [-1, 1]) {
    const base = k.group(p, 0, 0, 0, [184, 166].includes(here) ? 103 : 0)
    beach(k, p, d, z0)
    talus(k, base, z0, d, slate, pale, dark)
    const edge = (z: number) => wall(z, d)
    const crown = (z: number) => Math.max(12.1, height(z, d))
    bluff(k, base, {
      side: d,
      edge,
      crown,
      foot: -6.64,
      from: -39,
      to: 219,
      scale: 3.619,
      pale: true,
      bank: true,
    })
    for (let i = 0; i < 43; i++) {
      const z = i * 5.9 - 32.8
      const x = edge(z),
        h = crown(z)
      const w = 11.146 + random() * 8.714
      const b = mesh(
        base,
        rocks[i % 5],
        pale,
        x + d * (5.794 + 0.321 * w),
        0.263 * h,
        z,
        w * 1.41,
        h * 1.679,
        w * 1.419,
      )
      b.rotation.set(0.067, 0.312 * random(), -0.106 * d)
      b.castShadow = false
      b.userData.noBake = true
      for (let j = 0; j < 17; j++) {
        const z1 = z + random() * 6.05
        const y = crown(z1)
        forest.silhouette(edge(z1) + d * (2.488 + random() * 4.911), y - 5.982, z1, 7.46 + random() * 11.235)
      }
    }
    for (let i = 0; i < 115; i++) {
      const z = i * 1.886 - 11.19 + random()
      const hz = height(z, d)
      const g = z > 25 && z < 79
      const safe = (d < 0 && (z < 9 || (z > 77 && z < 142))) || (d > 0 && z > 106 && z < 171)
      const w = 3.638 + random() ** 2 * 9.692
      const x = wall(z, d) + d * (0.267 * w + (safe ? 1.92 : -1.2))
      const h = (g ? 0.673 : 0.39) * hz * (0.33 + 0.668 * random())
      const y = -0.84 + 0.061 * h
      const at = random()
      if (Math.abs(z - z0) < 74) {
        const b = mesh(base, rocks[i % 5], i % 4 ? slate : pale, x, y, z, w * 1.232, h * 1.228, w * 1.073)
        b.rotation.set(0.129, 0.331 * at - 0.114, -0.163 * d)
        if (Math.abs(z - z0) > 31) b.castShadow = false
        if (i % 6 === 0 && Math.abs(z - z0) < 46 && !safe) {
          const scan = place(
            base,
            i % 12 ? 'rock_face_02' : 'coastal_cliff_04',
            x - d * 1.75,
            -3.168,
            z,
            12.347 + at * 8.158,
            -pi * 0.5 * d + 0.294 * at,
            'max',
          )
          // The bottom of this outcrop is a flat survey cut. The long
          // projecting toe in the narrows needs deeper bedding to hide it.
          if (d > 0 && z > 64 && z < 71) scan.position.y -= 6.48
          scan.scale.set(1.13, 1.562, 0.931)
        }
      }
    }
    for (let j = 0; j < 214; j++) {
      const z = -9 + 208 * random()
      const near =
        (d < 0 && (z < 10 || Math.abs(z - 89) < 13 || Math.abs(z - 124) < 12)) ||
        (d > 0 && (Math.abs(z - 124) < 18 || Math.abs(z - 157) < 12))
      const delta = near ? 0.553 + random() * 4.84 : random() * 6.51 - 3.541
      const x = shore(z, d) + d * delta
      const scale = near ? 0.49 : 1
      const w = (0.41 + random() ** 2 * 4.34) * scale
      const h = w * (0.238 + random() * 0.924)
      const y = level(x, z)
      const yaw = random() * pi
      if (Math.abs(z - z0) > 66 || (near && Math.abs(z - z0) < 9.219)) continue
      const rock = mesh(
        base,
        rocks[j % 5],
        delta < 2.2 ? dark : j % 2 ? pale : slate,
        x,
        y - 0.081 * h,
        z,
        w * 1.24,
        h,
        w,
      )
      rock.rotation.set(0.156, yaw, 0.182 * scale)
      if (Math.abs(z - z0) > 24.31) rock.castShadow = false
    }
  }
  forest.finish()
  // The rumbling becomes deafening just before the last possible landing.
  // Downstream disappears through this opening on the other side of the bend.
  if (z0 > 70) {
    const tunnel = k.group(p, 19.541, 0, 198)
    const black = mat(0x060c0d, '', 1, true)
    mesh(tunnel, rocks[2], black, 0, 0, 1, 64, 46, 12)
    for (let j = 0; j <= 18; j++) {
      const a = (pi * j) / 18
      const w = 14.81 + random() * 6.46
      const x = 19.241 * Math.cos(a)
      const y = 16.31 * Math.sin(a) - 1.441
      const piece = mesh(tunnel, rocks[j % 5], slate, x, y, -4 - random() * 5, w, w * 1.17, w * 1.459)
      piece.rotation.set(0.161, a * 0.432, 0.106)
    }
  }
}

const pi = Math.PI
