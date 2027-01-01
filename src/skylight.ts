import { wrapSurface } from './wrapped'
import * as T from 'three'
import { type Kit, seeded, bend } from './craft'
import { canopy, bough } from './foliage'
import { land, crags, smooth, type Altitude } from './terrain'
import { sky } from './alpine'

// The barrow's vault turns up into a natural limestone shaft. The upper
// rim leans towards the sun so the sloping light reaches the footbridge.
// Use rings of roughly equal arc length around the lip. A square grid with
// missing cells gives a sawtooth silhouette and a paper-thin roof.
export function skylight(kit: Kit, rock: T.MeshStandardMaterial, ceiling: Altitude) {
  const k = seeded(kit, 631541)
  const { scene, mesh, mat, random } = k
  const cols = 211,
    rows = 93,
    stride = cols + 1
  const arch = new T.PlaneGeometry(1, 1, cols, rows)
  const { position, uv } = arch.attributes
  const tint = new Float32Array(position.count * 3)
  const barrel = rock.clone()
  barrel.userData.outcrop = true
  barrel.vertexColors = true
  barrel.side = T.DoubleSide
  for (let i = 0; i <= cols; i++) {
    const a = (i / cols) * 2 * Math.PI
    const u = Math.cos(a),
      v = Math.sin(a)
    const width =
      3.361 +
      0.984 * land(u * 1.861, v * 2.661) +
      0.429 * land(u * 6.34, v * 6.828) +
      0.223 * crags(u * 16.234, v * 13.711)
    const joint = land(u * 2.718, v * 2.718) * 0.818 + land(u * 7.3, v * 7.211) * 0.21
    for (let j = 0; j <= rows; j++) {
      const rise = Math.max(0, 1 - j / 32)
      const t = Math.max(0, (j - 32) / (rows - 32))
      const ring = t * (0.227 + 0.773 * t)
      const crown = 1 - smooth(t, 0.21, 0.647)
      const depth = land(u * 4.862 + rise * 2.12, v * 4.133 - t * 4.7)
      const splinter = crags(u * 9.41 + 0.119 * j, v * 9.41 - 0.073 * j)
      const seam = j * 0.117 + joint + depth * 0.417 + 0.083 * splinter
      const split = 1 - smooth(Math.abs(seam - Math.round(seam)), 0, 0.137)
      const r =
        width + (21.8 - width) * ring + 1.152 * rise ** 2 + 0.346 * depth + 0.156 * splinter - 0.116 * split
      const x = 1.792 + u * r * (1 + 0.186 * crown) + 1.17 * rise
      const z = -3.914 + v * r - 1.216 * rise
      const y =
        ceiling(x, z) + 4.793 * rise + 0.416 * joint * crown + 0.168 * splinter + 0.247 * depth * split
      const ix = j * stride + i
      position.setXYZ(ix, x, y, z)
      uv.setXY(ix, (x + 0.67 * rise * y * u) / 5.25, (z + 0.67 * rise * y * v) / 5.13)
      const moss = smooth(rise, 0.186, 0.983) * smooth(depth + j * 0.004, -0.178, 0.716)
      const light = (0.952 - 0.374 * split + 0.133 * splinter + 0.128 * depth) * (1 - 0.35 * moss)
      tint[ix * 3] = light * (1.138 - 0.536 * moss)
      tint[ix * 3 + 1] = light * 1.074
      tint[ix * 3 + 2] = light * (0.994 - 0.631 * moss)
    }
  }
  arch.setAttribute('color', new T.BufferAttribute(tint, 3))
  wrapSurface(arch)
  mesh(scene, arch, barrel, 0, 0, 0, 1, 1, 1)
  sky(k)
  const vines = canopy(k, scene)
  const root = mat(0x756247, 'jolcham_oak_bark_01')
  // Root each vine on the actual lip. Side shoots share the curve of
  // the stem rather than growing along a second, parallel line.
  for (let i = 0; i < 58; i++) {
    const ix = Math.floor(random() * cols) + stride * (18 + Math.floor(16 * random()))
    const x = position.getX(ix),
      y = position.getY(ix),
      z = position.getZ(ix)
    const a = Math.atan2(z + 3.914, x - 1.792)
    const u = Math.cos(a),
      v = Math.sin(a)
    const length = 0.381 + random() ** 1.67 * 3.641
    const tip = random() * 0.433
    const knots = [
      [x + 0.613 * u, y + 0.419, z + 0.613 * v],
      [x - 0.334 * u, y, z - 0.334 * v],
      [x - 0.483 * u + tip * v, y - 0.46 * length, z - 0.483 * v - tip * u],
      [x - 0.528 * u, y - length, z - 0.528 * v],
    ]
    const size = 0.012 + 0.033 * random()
    if (i % 4) bough(scene, root, knots, [size * 1.76, size, size * 0.461, 0.003], 6, 4)
    else bend(scene, root, knots, 0.009, 9, 4)
    const path = new T.CatmullRomCurve3(knots.map((p) => new T.Vector3(...p)))
    const count = 4 + Math.ceil(length * 7)
    for (let j = 0; j < count; j++) {
      const t = j / count
      const p = path.getPoint(0.292 + 0.707 * t)
      const r = (0.38 - 0.221 * t) * (0.463 + random())
      const b = a + Math.PI + (j % 2 ? 1 : -1) * random() * 1.73
      vines.spray(p.toArray(), [p.x + r * Math.cos(b), p.y - r * 0.682, p.z + r * Math.sin(b)], r, b, 1.67)
    }
    if (i % 2 === 0)
      vines.crown(x - 0.245 * u, y - 0.493, z - 0.245 * v, 0.65 + random() * 0.431, 0.964, 28, 1.983)
  }
  vines.finish()
}
