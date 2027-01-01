import * as T from 'three'
import type { Kit } from './craft'
import { wrapSurface } from './wrapped'

const { sin, cos, PI } = Math

// Grow the tooth forwards through the lip, then back in towards the
// cheek. The right tip has sheared obliquely through the darker core.
function canine(side: number) {
  const n = 31,
    rows = 38
  const geo = new T.PlaneGeometry(1, 1, n, rows + 2)
  const { position, uv } = geo.attributes
  const pigment = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i <= n; i++) {
    const a = (2 * PI * (i % n)) / n
    const streak = 0.41 * cos(11 * a) + 0.16 * sin(9 * a) + 0.37 * cos(23 * a)
    const chip = side > 0 ? 0.846 + 0.052 * cos(a) + 0.014 * streak : 1
    for (let j = 0; j <= rows + 2; j++) {
      const index = j * (n + 1) + i
      const cap = Math.max(0, j - rows) / 2
      const t = Math.min(j / rows, 1) * T.MathUtils.lerp(chip, side > 0 ? 0.846 : 1, cap)
      const growth = sin(t * 73 + 0.347 * sin(a * 3) + a * 0.013)
      const width = 0.0184 * (1 - 0.932 * t ** 1.75) + 0.0021 * sin(t * PI * 2)
      const r = width * (1 + 0.042 * streak + 0.016 * growth) * (1 - cap)
      const x = side * (0.079 + 0.0076 * sin(t * PI) + 0.0013 * t)
      const y = -0.142 + 0.111 * t
      const z = 0.174 + 0.063 * (1 - (1 - t) ** 3) - 0.023 * t * t
      const angle = a + 0.28 * t
      position.setXYZ(
        index,
        x + r * cos(angle),
        y - 0.47 * r * sin(angle) * (1 - 1.7 * t) + 0.001 * cap,
        z + 0.879 * r * sin(angle),
      )
      uv.setXY(index, i / n, t + 0.018 * cap)
      const root = T.MathUtils.smoothstep(t + 0.018 * streak, 0.119, 0.418)
      const stain = 0.94 + 0.105 * streak + 0.058 * growth - 0.296 * cap
      pigment.setXYZ(
        index,
        stain * (0.25 + 0.692 * root),
        stain * (0.078 + 0.724 * root),
        stain * (0.038 + 0.53 * root),
      )
    }
  }
  // The last row closes at a single apex. Keep one triangle per spoke.
  const tip = (rows + 2) * (n + 1)
  const indices = Array.from(geo.index!.array.slice(0, (rows + 1) * n * 6))
  for (let i = 0; i < n; i++) indices.push(tip - n - 1 + i, tip, tip - n + i)
  geo.setIndex(indices)
  geo.setAttribute('color', pigment)
  wrapSurface(geo)
  return geo
}

export function tusks(k: Kit, head: T.Group) {
  const tooth = k.mat(0xe1d3b7, 'leather_white').clone()
  tooth.vertexColors = true
  tooth.roughness = 0.316
  tooth.normalScale.setScalar(0.19)
  for (const side of [-1, 1]) {
    const fang = k.mesh(head, canine(side), tooth, 0, 0, 0, 1, 1, 1)
    fang.name = side > 0 ? 'Broken tusk' : 'Tusk'
  }
}
