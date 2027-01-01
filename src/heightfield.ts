import * as T from 'three'
function lattice(x: number, y: number) {
  let v = Math.imul(x, 679123) + Math.imul(y, 199777)
  v ^= v >>> 8
  v = Math.imul(v, 90233651)
  v ^= v >>> 7
  v = Math.imul(v, 1566083941)
  return (v ^ (v >>> 11)) / 2147483648
}
// Stable on both sides of a scene boundary. A different number of small
// props in the next room cannot move a cliff, path or shoreline.
export function land(x: number, y: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b
  const s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v)
  return (
    (lattice(a, b) * (1 - s) + lattice(a + 1, b) * s) * (1 - t) +
    (lattice(a, b + 1) * (1 - s) + lattice(a + 1, b + 1) * s) * t
  )
}
export function crags(x: number, y: number) {
  return (
    land(x, y) +
    0.481 * land(x * 2.079 - 2, y * 2.06 + 2) +
    0.22 * land(x * 4.31 + 3, y * 4.507) +
    0.116 * land(x * 8.712, y * 8.4)
  )
}

// The mountains are a ring outside the playable terrain. The heights
// sample continuous *horizontal* distances in both directions. Folds
// taper where they meet, and break up into finer tributaries downhill.
export function highRange(
  radius: number,
  foot: number,
  height: number,
  seed: number,
  sun: T.Vector3,
  economy: boolean,
) {
  const tau = Math.PI * 2
  const cols = economy ? 411 : 879,
    rows = economy ? 38 : 65
  const grid = new T.PlaneGeometry(1, 1, cols, rows)
  const stride = cols + 1
  const position = grid.attributes.position
  const shape = new Float32Array(position.count * 3)
  const start = 0.449,
    span = 0.986
  const smooth = T.MathUtils.smoothstep
  for (let i = 0; i <= cols; i++) {
    const angle = ((i % cols) / cols) * tau
    const dx = Math.sin(angle),
      dz = -Math.cos(angle)
    const high = land(dx * 2.731 + seed * 3.15, dz * 2.731)
    const mass = 0.797 + 0.194 * high + 0.147 * land(dx * 4.436 + seed, dz * 4.436)
    const shift = 0.062 * high + 0.038 * land(dx * 6.89, dz * 6.89 + seed)
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        r = start + t * span
      const x = dx * r,
        z = dz * r
      const index = j * stride + i
      // Warp the largest drainages at the shoulders. Finer ribs cut
      // through them but have decreasing influence on the silhouette.
      const a = land(x * 4.269 + seed, z * 4.269 - 3.1),
        b = land(x * 5.262 - 7.132, z * 5.262 + seed)
      const u = x + 0.052 * b + 0.022 * a + seed,
        v = z - 0.043 * a + 0.023 * b - seed
      const first = Math.abs(land(u * 5.713, v * 5.713))
      const second = Math.abs(land(u * 12.381 + v * 3.14, v * 12.381 - u * 3.14))
      const split = Math.abs(land(u * 25.317 - 4.031, v * 25.317 + 9.112))
      const chip = land(x * 54.718 + seed, z * 54.718)
      const split2 = land(u * 93.15, v * 93.15)
      const ridge =
        0.246 * (0.291 - first) +
        0.143 * (0.314 - second) +
        0.082 * (0.236 - split) +
        0.027 * chip +
        0.014 * split2
      const shoulder =
        smooth(t, 0.03, 0.574 + shift + 0.052 * a) * (1 - smooth(t, 0.636 + shift + 0.072 * b, 1))
      const h = shoulder * (mass + a * 0.096 + b * 0.086 + ridge) - 0.047
      position.setXYZ(index, x * radius, foot + h * height, z * radius)
      shape[index * 3] = smooth(h + 0.031 * chip - 0.051 * second, 0.512, 1.061)
      shape[index * 3 + 1] = 0.903 + 0.129 * a + 0.937 * ridge + 0.054 * split2
    }
  }
  // Far beyond the camera's shadow map, sample the actual height field
  // toward the sun. Express clearance as a slope so the penumbra widens
  // on the valley floor. Fill the wrapped meridian from the same column.
  const colsPerRad = cols / tau
  const climb = (x: number, z: number) => {
    const row = ((Math.hypot(x, z) - start) * rows) / span
    if (row < 0 || row >= rows) return -Infinity
    const u = Math.atan2(x, -z) * colsPerRad
    const col = u < 0 ? u + cols : u
    const i = Math.min(cols - 1, Math.floor(col)),
      j = Math.floor(row),
      k = j * stride + i
    const s = col - i,
      t = row - j
    return (
      (1 - t) * ((1 - s) * position.getY(k) + s * position.getY(k + 1)) +
      t * ((1 - s) * position.getY(k + stride) + s * position.getY(k + stride + 1))
    )
  }
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / radius,
      y = position.getY(i),
      z = position.getZ(i) / radius
    let visibility = 1
    for (let d = 0.014; d < 0.72 && visibility > 0; d *= 1.556) {
      const top = climb(x + sun.x * d, z + sun.z * d)
      const angle = (y - top) / (d * radius) + sun.y
      visibility = Math.min(visibility, smooth(angle, -0.095, 0.044))
    }
    shape[i * 3 + 2] = visibility
  }
  grid.setAttribute('shape', new T.BufferAttribute(shape, 3))
  return grid
}
