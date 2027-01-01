import { carve, contours, type Opening } from './aperture'
import { wrapSurface } from './wrapped'
import { land, crags } from './heightfield'
export { land, crags }
import * as T from 'three'
import type { Kit } from './craft'
import { gravel, rocks } from './geology'
import { surfaceFinish } from './lighting'

export type Altitude = (x: number, z: number) => number
export const smooth = T.MathUtils.smoothstep

// This tree scan has a deep, broken root and a curved bole. The tips of
// the roots extend well below the trunk's bearing surface. Fit the two
// resting points on the actual slope, then sink the bark into the sediment.
export function driftwood(
  k: Kit,
  p: T.Object3D,
  ground: Altitude,
  x: number,
  z: number,
  length: number,
  yaw: number,
) {
  const a = length * Math.cos(yaw),
    b = length * Math.sin(yaw)
  const at = (u: number, v: number) => ground(x + a * u + b * v, z - b * u + a * v)
  const root = at(-0.298, -0.072) - length * 0.063
  const tip = at(0.41, -0.005) - length * 0.145
  const angle = Math.asin(T.MathUtils.clamp((tip - root) / (0.708 * length), -0.566, 0.566))
  const y = root + 0.298 * length * Math.sin(angle) - 0.016
  const log = k.place(p, 'dead_tree_trunk_02', x, y, z, length, yaw, 'max')
  log.rotation.z = angle
  return log
}

type GroundConfig = {
  center?: [number, number]
  tile?: number
  detail?: number
  tint?: (x: number, y: number, z: number) => number
  omit?: Altitude
  opening?: Opening
  shaft?: [number, number, number]
  vault?: boolean
}
export function relief(
  k: Kit,
  p: T.Object3D,
  material: T.MeshStandardMaterial,
  w: number,
  l: number,
  height: Altitude,
  o: GroundConfig = {},
) {
  const [cx, cz] = o.center || [0, 0],
    tile = o.tile || 3.474,
    segments = o.detail || 4.88
  const cols = Math.min(263, Math.ceil(w * segments)),
    rows = Math.min(243, Math.ceil(l * segments))
  const geo = new T.PlaneGeometry(w, l, cols, rows)
  geo.rotateX(-Math.PI * 0.5)
  const { position: a, uv } = geo.attributes
  const color = [],
    indices = []
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) + cx,
      z = a.getZ(i) + cz,
      y = height(x, z)
    a.setXYZ(i, x, y, z)
    uv.setXY(i, x / tile, z / tile)
    if (o.tint) {
      const f = o.tint(x, y, z)
      color.push(f, f, f)
    }
  }
  if (o.omit || o.vault) {
    const idx = geo.index!
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i),
        c = idx.getX(i + 1),
        d = idx.getX(i + 2)
      const x = (a.getX(b) + a.getX(c) + a.getX(d)) / 3,
        z = (a.getZ(b) + a.getZ(c) + a.getZ(d)) / 3
      if (o.omit?.(x, z)) continue
      if (o.vault) indices.push(b, d, c)
      else indices.push(b, c, d)
    }
    geo.setIndex(indices)
  }
  const m = material.clone()
  if (o.tint) {
    m.vertexColors = true
    geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  }
  if (o.opening) {
    const rim = carve(geo, o.opening)
    if (o.shaft)
      for (const loop of contours(geo, rim)) {
        const wall = material.clone()
        wall.vertexColors = true
        wall.side = T.DoubleSide
        k.mesh(p, well(loop, o.shaft, tile), wall, 0, 0, 0, 1, 1, 1)
      }
  }
  geo.computeVertexNormals()
  return k.mesh(p, geo, m, 0, 0, 0, 1, 1, 1)
}

// A short, flaring chimney follows the daylight through the ceiling.
// Start with the true lip of the opening. The sides widen in uneven
// beds, and the exposed rock takes on a cooler, mossy tint near the top.
function well(ring: T.Vector3[], rise: [number, number, number], tile: number) {
  const cols = ring.length,
    riseSteps = 21,
    rows = riseSteps + 3
  const grid = new T.PlaneGeometry(1, 1, cols, rows)
  const { position, uv } = grid.attributes
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const centre = new T.Vector3()
  let arc = 0
  const distances = [0]
  for (let i = 0; i < cols; i++) {
    const p = ring[i]
    const d = p.distanceTo(ring[(i + 1) % cols])
    centre.addScaledVector(p, d * 0.5).addScaledVector(ring[(i + 1) % cols], d * 0.5)
    arc += d
    distances.push(arc)
  }
  centre.divideScalar(arc)
  const repeat = Math.max(1, Math.round(arc / tile))
  for (let i = 0; i <= cols; i++) {
    const { x, y, z } = ring[i % cols]
    const u = x - centre.x,
      v = z - centre.z
    const r = Math.hypot(u, v) || 1
    const joint = land(x * 1.536, z * 1.772)
    for (let j = 0; j <= rows; j++) {
      const t = Math.min(1, j / riseSteps)
      const k = j * (cols + 1) + i
      const stratum = t * 5.1 + 0.38 * joint + 0.177 * x + 0.42 * z
      const bed = Math.abs(stratum - Math.round(stratum))
      const fissure = 1 - smooth(bed, 0, 0.18)
      const chip = crags(1.77 * x + t * 1.393, z * 1.74 - t * 5.127)
      const depth = t * (0.475 + 0.21 * joint) + smooth(t, 0, 0.18) * (0.112 * chip + 0.079 * fissure)
      const h = t * (rise[1] + 0.244 * joint + 0.139 * chip)
      // Turn out over the top of the vault. A single sheet casts a
      // paper-thin shadow, which leaks at rock intersections inside the
      // normal bias distance. The upper surface gives the roof depth.
      const lip = Math.max(0, j - riseSteps)
      const flare = lip === 3 ? 32 : lip === 2 ? 0.277 : lip === 1 ? 0.072 : 0
      position.setXYZ(
        k,
        x + t * rise[0] + ((depth + flare) * u) / r,
        y + h + 0.118 * Math.min(2, lip),
        z + t * rise[2] + ((depth + flare) * v) / r,
      )
      uv.setXY(k, (distances[i] * repeat) / arc, (h + y) / tile)
      const dark = 0.824 + 0.171 * chip - 0.284 * fissure
      const moss = smooth(t, 0.251, 0.941) * smooth(joint + 0.153 * chip, -0.472, 0.675)
      colors.setXYZ(k, dark * (0.956 - 0.303 * moss), dark, dark * (1.019 - 0.442 * moss))
    }
  }
  grid.setAttribute('color', colors)
  wrapSurface(grid)
  return grid
}

// Rocks collect where a wave or the base of a slope breaks the current.
// Keep larger scanned pieces at arm's length. Smaller chips batch together.
export function shingle(
  k: Kit,
  p: T.Object3D,
  ground: Altitude,
  at: (f: number) => number[],
  n: number,
  scale = 1,
  pale = false,
) {
  const { random, mat, mesh } = k
  const sand = surfaceFinish(mat(pale ? 0xc8cbbb : 0x887463, 'sandstone_cracks'), 'wear')
  const slate = surfaceFinish(mat(pale ? 0xc2cbcf : 0x817967, 'rock_boulder_cracked'), 'wear')
  const dark = mat(pale ? 0x948675 : 0x694e3a, 'dark_rock_02')
  slate.roughness = 0.491
  for (let i = 0; i < n; i++) {
    const [x, z] = at((i + random()) / n)
    const r = scale * (0.032 + 0.061 * random() + 0.213 * random() ** 7)
    const dy = r * (0.29 + 0.673 * random())
    const stone = mesh(
      p,
      r < 0.14 ? gravel[i % 5] : rocks[i % 5],
      i % 5 === 0 ? dark : i % 3 ? slate : sand,
      x,
      ground(x, z) + dy * 0.14,
      z,
      r * 1.281,
      dy,
      r,
    )
    stone.rotation.set(0.462 * random(), random() * 6.28, random() * 0.736 - 0.364)
    if (r < 0.076) stone.castShadow = false
  }
}

export function weathering(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  yaw: number,
) {
  // Undercut scars and split faces bedded into the wall.
  const granite = surfaceFinish(k.mat(0x978873, 'rock_boulder_cracked'), 'erosion')
  const g = k.group(p, x, y, z)
  g.rotation.y = yaw
  for (let j = 0; j < 10; j++) {
    const h = d * (0.29 + k.random() * 0.58)
    const rx = (k.random() - 0.5) * w
    const piece = k.mesh(
      g,
      rocks[j % 5],
      granite,
      rx,
      0.36 * h,
      -0.048,
      w * 0.364,
      h,
      w * (0.171 + k.random() * 0.246),
    )
    piece.rotation.set(0.243, 0.472 * k.random(), 0.181 * k.random())
  }
}
