import * as T from 'three'
import type { Kit } from './craft'
import { surfaceFinish } from './lighting'

const tau = 2 * Math.PI
type Profile = number[][]

// Sweep across the actual arc, keeping the grain and the two brass lines
// parallel to the fingers. A shared vertex at each change in curvature
// gives the hand-worn roundover a continuous highlight in grazing light.
function course(radius: number, profile: Profile, count: number, straps = false) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const parts = straps ? 2 : 11,
    rows = profile.length
  for (let j = 0; j < count; j++) {
    for (let i = 0; i <= parts; i++) {
      const a = straps
        ? ((j - 0.5) * tau) / count + ((i / parts - 0.5) * 0.034) / radius
        : ((j - 0.5 + i / parts) * tau) / count
      let path = 0
      for (let k = 0; k < rows; k++) {
        const [z, y] = profile[k],
          r = radius + z
        const n = pos.length / 3
        if (k) {
          const [x, h] = profile[k - 1]
          path += Math.hypot(z - x, y - h)
          if (i) idx.push(n - rows - 1, n - rows, n - 1, n - 1, n - rows, n)
        }
        uv.push(0.261 * j + (0.637 * i) / parts, 0.312 * j + 1.304 * path)
        pos.push(r * Math.sin(a), y, r * Math.cos(a))
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function handrail(k: Kit, parent: T.Group, radius: number, count: number) {
  const { group, mat, box, mesh, orb, cyl } = k
  const walnut = mat(0xa79687, 'dark_wood')
  walnut.roughness = 0.521
  walnut.normalScale.setScalar(0.315)
  const brass = surfaceFinish(mat(0xd9a258), 'wear')
  brass.roughness = 0.392
  brass.metalness = 0.704
  const shadow = mat(0x291912)
  const profile = [
    [-0.067, 1.057],
    [-0.078, 1.06],
    [-0.083, 1.066],
    [-0.082, 1.073],
    [-0.076, 1.077],
    [-0.078, 1.083],
    [-0.089, 1.09],
    [-0.088, 1.094],
    [-0.081, 1.101],
    [-0.064, 1.107],
    [-0.049, 1.108],
    [0, 1.111],
  ]
  for (let i = profile.length - 2; i >= 0; i--) profile.push([-profile[i][0], profile[i][1]])
  mesh(parent, course(radius, profile, count), walnut, 0, 0, 0, 1, 1, 1)
  for (const side of [-1, 1]) {
    for (const [off, w] of [
      [0.049, 0.0043],
      [0.041, 0.00156],
    ]) {
      const z = off * side,
        h = 1.11178 - off * 0.06122
      mesh(
        parent,
        course(
          radius,
          [
            [z - w * 0.5, h + w * 0.03 * side],
            [z, h + 0.00046],
            [z + w * 0.5, h - w * 0.03 * side],
          ],
          count,
        ),
        brass,
        0,
        0,
        0,
        1,
        1,
        1,
      )
    }
  }
  // Join the lengths over the balusters. The screws have a countersunk
  // shoulder and shallow screwdriver slot, each with a different heading.
  const plates = profile.slice(5, -5).map(([z, y]) => [z * 1.022, y + 0.00173])
  mesh(parent, course(radius, plates, count, true), brass, 0, 0, 0, 1, 1, 1)
  for (let j = 0; j < count; j++) {
    const angle = ((j + 0.5) * tau) / count
    const clip = group(parent, radius * Math.sin(angle), 0, radius * Math.cos(angle))
    clip.rotation.y = angle
    for (const sign of [-1, 1]) {
      const cap = group(clip, 0, 1.1103, sign * 0.036)
      cap.rotation.x = 0.063 * sign
      cap.rotation.y = j * 1.878 + sign
      mesh(cap, cyl, shadow, 0, 0.001, 0, 0.018, 0.002, 0.018)
      mesh(cap, orb, brass, 0, 0.002, 0, 0.016, 0.005, 0.016)
      box(cap, shadow, 0, 0.0043, 0, 0.012, 0.00062, 0.0018)
    }
  }
}
