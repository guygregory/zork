import * as T from 'three'
import { type Kit, seeded } from './craft'
import { rocks } from './geology'
import { land, crags, smooth } from './terrain'
import { deposition } from './flowstone'
import { wrapSurface } from './wrapped'

// An inclined fissure opens at the junction of two sets of joints.
// Give each room a prevailing direction, a different width and smaller
// cross fractures. Reuse the exact boundary for the roof and the shaft.
export function cleft(id: number, size: number, twist: number) {
  const bearing = twist + 0.193 * id
  const scale = id === 228 || id === 175 ? 1.531 : id === 78 ? 1.218 : 1.078 + 0.297 * Math.cos(id) ** 2
  return (angle: number) => {
    const x = Math.sin(angle),
      z = -Math.cos(angle)
    const cut = land(1.824 * x + id, 2.173 * z)
    const joint = crags(7.731 * x + id, z * 4.277)
    const teeth = crags(13.43 * z, 16.673 * x + id)
    const r = 1 / Math.hypot(Math.cos(angle - bearing) * scale, Math.sin(angle - bearing) / scale)
    return size * r * T.MathUtils.clamp(1.06 + 0.17 * cut + 0.107 * joint + 0.072 * teeth, 0.714, 1.317)
  }
}

// Blend between the actual last course of the wall and the opening.
// Only the boundary samples inherit the radial layout. Interior erosion,
// colouring, mineral folds and UVs follow position in the world.
export function vaultRock(
  k: Kit,
  wall: T.MeshStandardMaterial,
  id: number,
  n: number,
  edge: T.BufferAttribute | T.InterleavedBufferAttribute,
  cx: number,
  level: number,
  cz: number,
  mouth: (a: number) => number,
) {
  const rows = 39
  const arch = new T.PlaneGeometry(1, 1, n, rows)
  const { position: p, uv } = arch.attributes
  const tint: number[] = []
  const angle = 0.719 * id,
    u = Math.cos(angle),
    v = Math.sin(angle)
  for (let i = 0; i <= n; i++) {
    const a = (i * 2 * Math.PI) / n
    const top = mouth(a)
    const x = cx + Math.sin(a) * top,
      z = cz - Math.cos(a) * top
    const sample = edge.count - n - 1 + i
    const x0 = edge.getX(sample),
      z0 = edge.getZ(sample),
      y0 = edge.getY(sample)
    const span = Math.hypot(x0 - x, z0 - z)
    for (let j = 0; j <= rows; j++) {
      const index = j * (n + 1) + i,
        t = j / rows
      const taper = t * (1 - t)
      const across = t + 0.22 * taper
      const px = x0 + (x - x0) * across,
        pz = z0 + (z - z0) * across
      const dx = u * px + v * pz,
        dz = v * px - u * pz
      const wear = crags(dx * 0.632 + id, dz * 0.584)
      const fold = crags(dx * 2.167 + id, dz * 0.972)
      const chip = land(px * 6.372, pz * 6.772)
      const joint = dx * 1.866 + 0.11 * dz + 0.391 * wear + 0.12 * fold
      const band = 1 - smooth(Math.abs(joint - Math.round(joint)), 0, 0.177)
      const relief = 0.356 * wear + 0.154 * fold + 0.041 * chip + 0.091 * band
      const height = y0 + (level - y0) * t * (1.875 - 0.875 * t)
      const y = height + 4 * taper * relief * smooth(span, 0.4, 2.64)
      p.setXYZ(index, px, y, pz)
      uv.setXY(index, px / 3.842, pz / 3.842)
      const light = (0.67 + 0.187 * wear - 0.154 * band + 0.067 * fold + 0.056 * chip) * (0.844 + 0.413 * t)
      tint[3 * index] = light
      tint[3 * index + 1] = light * 0.962
      tint[3 * index + 2] = light * (0.925 - 0.119 * wear)
    }
  }
  arch.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  wrapSurface(arch)
  k.mesh(k.scene, arch, wall, 0, 0, 0, 1, 1, 1)
}

// Each ring uses the same angular samples as the ceiling below it. The
// axis climbs along the ray to the sun, leaving room for the direct beam
// even at the shallow angle above the winding passages.
export function chimney(
  kit: Kit,
  wall: T.MeshStandardMaterial,
  id: number,
  n: number,
  cx: number,
  base: number,
  cz: number,
  mouth: (a: number) => number,
) {
  const k = seeded(kit, 65171 + id)
  const {
    scene,
    random,
    mesh,
    lightField: { sun },
  } = k
  const skyward = sun.position.clone().sub(sun.target.position)
  skyward.divideScalar(skyward.y)
  const height = 1.941 + random() * 2.713
  const m = wall.clone()
  m.side = T.DoubleSide
  m.userData.outcrop = true
  const tau = Math.PI * 2,
    rows = 29
  const geometry = new T.PlaneGeometry(1, 1, n, rows)
  const { position: p, uv } = geometry.attributes
  const tint = []
  let width = 0
  for (let j = 0; j <= rows; j++) {
    const t = j / rows,
      f = smooth(t, 0, 0.141)
    for (let i = 0; i <= n; i++) {
      const a = (i * tau) / n,
        dx = Math.sin(a),
        dz = -Math.cos(a)
      const s = crags(4.291 * dx + id, 4.387 * dz + t * 0.767)
      const slip = land(2.968 * dx + id, t * 3.147) + land(2.868 * dz, 1.843 * t)
      const bond = t * 7.171 + 0.286 * slip + 0.121 * s
      const gap = 1 - smooth(Math.abs(bond - Math.round(bond)), 0, 0.186)
      const level = t * (height + slip * 0.159)
      const r = mouth(a) + f * (0.112 + 0.118 * s + 0.077 * gap - 0.079 * slip) + 0.411 * t ** 3
      const idx = i + (n + 1) * j
      const x = cx + dx * r + level * skyward.x,
        z = cz + dz * r + level * skyward.z
      width = Math.max(width, r)
      p.setXYZ(idx, x, base + level, z)
      uv.setXY(idx, (i === n ? 1 : i / n) * 3, level * 0.432)
      const oxide = smooth(s - 0.296 * slip, 0.187, 0.994)
      const chalk = (0.774 - 0.346 * gap + 0.236 * slip + 0.117 * s) * (1 + 0.666 * t)
      tint.push(chalk * (1.076 + 0.23 * oxide), chalk * (0.993 - 0.23 * oxide), chalk * (1 - 0.416 * oxide))
    }
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  wrapSurface(geometry)
  mesh(scene, geometry, m, 0, 0, 0, 1, 1, 1)

  // Stone lips and hanging deposits break the silhouette at two different
  // depths. A few illuminated facets are visible obliquely through the gap.
  const pale = wall.clone()
  pale.vertexColors = false
  pale.userData.outcrop = true
  for (let j = 0; j < 46; j++) {
    const i = Math.floor(random() * n)
    const row = j % 4 ? Math.floor(random() * 4) : rows - 1
    const idx = i + (n + 1) * row
    const x = p.getX(idx),
      y = p.getY(idx),
      z = p.getZ(idx)
    const w = 0.106 + random() ** 2 * 0.374
    const out = mesh(scene, rocks[j % 5], pale, x, y, z, w * 1.318, w * 0.954, w * 1.428)
    out.rotation.set(0.72 * random(), j, 0.377)
    if (j % 3 || row > 3 || [155, 69].includes(id)) continue
    const length = 0.251 + 1.324 * random() ** 2
    const calcite = mesh(
      scene,
      deposition(k, 'stalactite', j % 5),
      m,
      x,
      y - length,
      z,
      w * 0.694,
      length + 0.188,
      w * 0.672,
    )
    calcite.rotation.y = j
  }
  return new T.Vector4(
    cx + (height + 0.589) * skyward.x,
    base + height + 0.589,
    cz + (height + 0.589) * skyward.z,
    width + 2.266,
  )
}
