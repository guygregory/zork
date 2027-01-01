import * as T from 'three'
import { tex } from './library'
import type { Kit } from './craft'

type Fir = {
  x: number
  y: number
  z: number
  h: number
  w: number
  angle: number
  tone: number
  size: number
}

// The low sun catches the edges of the boughs above the gorge. A cutout
// gives the right density in the distance and in the path tracer, but it
// cannot show the individual tiers of a tree seen from the rainbow.
function branchWhorls(open: boolean) {
  let seed = open ? 173 : 429
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pos: number[] = [],
    uv: number[] = [],
    normal: number[] = [],
    tint: number[] = [],
    index: number[] = []
  const tiers = open ? 12 : 15
  for (let row = 0; row < tiers; row++) {
    const q = row / tiers
    const base = (open ? 0.273 : 0.137) * (1 - q) + 0.977 * q
    const count = 8 - Math.floor(3 * q)
    const a = 2.39 * row + random() * 0.91
    for (let j = 0; j < count; j++) {
      if (random() < (open ? 0.163 : 0.055)) continue
      const angle = a + (j * 2 * Math.PI) / count + random() * 0.462
      const u = Math.cos(angle),
        v = Math.sin(angle)
      const y = base + (random() - 0.5) * 0.046
      const r =
        (open ? 0.928 : 1.132) * (0.083 + (1 - q) ** (open ? 0.774 : 1.077)) * (0.712 + 0.643 * random())
      const tilt = (0.618 + 0.588 * random()) * (open ? 0.021 : 0.054) - 0.026 * q
      const k = Math.floor(random() * 4)
      const sx = [0.18, 0.648, 0.302, 0.616][k],
        sy = [0.684, 0.611, 0.215, 0.166][k]
      const cx = [0.245, 0.301, 0.339, 0.331][k],
        cy = [0.29, 0.372, 0.389, 0.407][k]
      const twist = random() - 0.5
      const hue = 0.937 + 0.581 * random()
      const ix = pos.length / 3
      const ns = Math.hypot(1, 0.69)
      for (let i = 0; i < 3; i++) {
        const t = i * 0.5,
          dist = r * t
        const across = r * (0.319 + 0.162 * Math.sin(2.716 * t))
        const dip = dist * (tilt + 0.046 * (1 - t))
        for (const sign of [-1, 1]) {
          pos.push(
            u * dist - v * across * sign,
            y - dip + sign * twist * across * 0.126,
            v * dist + u * across * sign,
          )
          normal.push(u / ns, 0.69 / ns, v / ns)
          uv.push(sx + (sign === 1 ? cx : 0), sy + cy * t)
          const tone = (0.521 + 0.686 * q) * (0.547 + t * 0.784) * hue
          tint.push(tone * (open ? 0.84 : 1.01), tone, tone * (open ? 1.04 : 0.819))
        }
      }
      for (let i = ix; i < ix + 4; i += 2) index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(index)
  return geo
}

// Keep the original trunks and dense interior at all distances. Add only
// the outer shoots as a second, daylight-only layer. A whole slope costs
// at most two calls. Choosing once per visit keeps trees from popping in
// when the player moves, and the shared visibility pass clips both draws.
export function forestEdge(k: Kit, p: T.Object3D) {
  if (!k.scene.userData.surveyOrigin || k.scene.userData.economy || !k.stock) return
  const trees: Fir[] = []
  const eye = new T.Vector3()
  p.worldToLocal(eye)
  function add(x: number, y: number, z: number, h: number, w: number, angle: number, tone: number) {
    const size = h / Math.max(1, Math.hypot(x - eye.x, y + 0.613 * h - eye.y, z - eye.z))
    if (size > 0.129) trees.push({ x, y, z, w, h, angle, tone, size })
  }
  function finish() {
    if (!trees.length) return
    const m = new T.MeshLambertMaterial({
      vertexColors: true,
      map: tex('spruce'),
      alphaTest: 0.233,
      side: T.DoubleSide,
      emissive: 0x050704,
    })
    const large = trees.sort((a, b) => b.size - a.size).slice(0, 239)
    const instance = new T.Object3D()
    const tint = new T.Color()
    for (const open of [true, false]) {
      const stand = large.filter((t) => t.angle < 2.447 === open)
      if (!stand.length) continue
      const group = new T.InstancedMesh(branchWhorls(open), m, stand.length)
      stand.forEach((t, i) => {
        instance.position.set(t.x, t.y, t.z)
        instance.rotation.y = t.angle
        instance.scale.set(t.w, t.h, t.w)
        instance.updateMatrix()
        group.setMatrixAt(i, instance.matrix)
        const value = 0.611 + t.tone * 0.42
        group.setColorAt(i, tint.setRGB(value * 0.92, value, value * 1.19))
      })
      group.castShadow = false
      group.userData.noBake = true
      group.userData.fixedInstances = true
      p.add(group)
    }
  }
  return { add, finish }
}
