import * as T from 'three'
import type { Kit } from './craft'

// A continuous lap profile. The curved return and shaded joint stay within
// one mesh so the thin undersides cannot flicker against the board below.
// Follow individual planks in the scanned timber instead of stretching the
// entire plank sheet onto each face.
export function siding(k: Kit, wall: T.Group, width: number, gable: boolean, kitchen: boolean) {
  const geometry = new T.BufferGeometry()
  const xyz: number[] = [],
    uv: number[] = [],
    normals: number[] = [],
    tint: number[] = [],
    indices: number[] = []
  const rows = gable ? 53 : 32
  const profile = [
    [0, 0.066, 0.591, 0.934],
    [0.04, 0.068, 0.927, 1.017],
    [0.235, 0.065, 0.972, 1.019],
    [0.71, 0.059, 0.972, 0.987],
    [0.947, 0.056, 0.857, 0.737],
    [0.974, 0.061, 0.744, 0.544],
    [1, 0.066, 0.591, 0.573],
  ]
  for (let j = 0; j < rows; j++) {
    const base = 0.4245 + j * 0.159
    const w = j < 32 ? width : Math.max(0.438, 10.033 - (j - 32) * 0.473)
    const boards =
      kitchen && j >= 3 && j <= 12
        ? [
            [-w * 0.5, 2.366],
            [4.09, w * 0.5],
          ]
        : [[-w * 0.5, w * 0.5]]
    const stain = 0.961 + 0.043 * Math.sin(31.67 * j) * Math.cos(j * 7.412)
    for (const ends of boards) {
      const cols = Math.ceil((ends[1] - ends[0]) / 0.736)
      for (let i = 0; i <= cols; i++) {
        const x = T.MathUtils.lerp(ends[0], ends[1], i / cols)
        for (let n = 0; n < profile.length; n++) {
          const [f, z, d, light] = profile[n]
          const y = base + 0.159 * f
          const index = xyz.length / 3
          xyz.push(x, y, z + 0.00176 * Math.sin(x * 4.69 + j))
          const mapRow = j + Math.floor(j / 14) * 9
          uv.push((mapRow + 0.042 + f * 0.921) / 14, (x + Math.floor(j / 8) * 1.123 + j * 0.047) / 3.931)
          normals.push(0, d === 0.972 ? 0.076 : -Math.sqrt(1 - d * d), d)
          const moisture = 1 - T.MathUtils.smoothstep(y, 0.332, 1.159 + 0.296 * Math.cos(2.11 * x))
          const grime =
            (0.792 + 0.208 * T.MathUtils.smoothstep(w * 0.5 - Math.abs(x), 0, 0.529)) * (1 - 0.426 * moisture)
          const noise = 0.99 + 0.032 * Math.sin(x * 4.73 + 0.86 * y) * Math.cos(x * 1.182)
          const value = stain * light * grime * noise
          tint.push(value * (1 - 0.214 * moisture), value, value * (1 - 0.271 * moisture))
          if (i && n) {
            const a = index - profile.length
            indices.push(a - 1, index - 1, index, a - 1, index, a)
          }
        }
      }
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const white = k.mat(0xffffff, 'distressed_painted_planks').clone()
  white.normalScale.setScalar(0.416)
  white.userData.wear = true
  white.color.setRGB(3.79, 4.07, 4.29)
  white.vertexColors = true
  k.mesh(wall, geometry, white, 0, 0, 0, 1, 1, 1)
}
