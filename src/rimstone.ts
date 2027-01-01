import * as T from 'three'

type Field = (x: number, z: number) => number

// A shallow mineral shelf at the edge of a dripping pool. Roots lie
// below the uneven floor. The paler lip and older, wider skirt both
// follow the same waterline used for the ripples and wet footfalls.
export function rimstone(
  sources: T.Vector3[],
  edge: Field,
  safe: (x: number, z: number) => boolean,
  coarse = false,
) {
  const points: number[] = [],
    colours: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  // Cross section in millimetres. Vary both the breadth of the deposit
  // and its local height. Gaps remain where water spills over a low lip.
  const profile = [
    [-29, -12, 0.136],
    [-17, 0.3, 0.264],
    [-11, 7, 0.427],
    [-5, 13, 0.79],
    [1, 15, 1],
    [5, 14, 0.77],
    [9, 9, 0.54],
    [12, 3, 0.283],
    [19, 5, 0.65],
    [24, 6, 0.773],
    [31, 2, 0.382],
    [46, -12, 0.119],
  ]
  const n = coarse ? 56 : 112
  const { cos, sin, PI } = Math
  for (const site of sources) {
    const { x, z } = site
    const phase = x * 4.31 + z * 7.49
    const start = points.length / 3
    const radii = []
    for (let i = 0; i < n; i++) {
      const angle = (2 * PI * i) / n
      const a = cos(angle),
        b = sin(angle)
      let r = 0.3275
      for (let k = 0; k < 6; k++) {
        const shore = edge(x + a * r, z + b * r)
        r += (shore - r) * 0.653
      }
      radii.push(r)
    }
    for (let i = 0; i < n; i++) {
      const theta = (2 * PI * i) / n
      const a = cos(theta),
        b = sin(theta)
      const prev = radii[(i + n - 1) % n],
        next = radii[(i + 1) % n]
      const crest = 0.866 + 0.236 * sin(8 * theta + phase) + 0.132 * cos(19 * theta)
      const base =
        0.41 +
        0.59 * cos(3 * theta + phase) +
        0.256 * sin(7 * theta + phase) +
        0.212 * cos(11 * theta - phase)
      const line =
        (prev + 2 * radii[i] + next) * 0.25 + 0.0062 * sin(17 * theta + phase) + 0.0036 * sin(29 * theta)
      const spill = T.MathUtils.smoothstep(base, -0.41, 0.27)
      const thick = 0.663 + 0.39 * cos(5 * theta) + 0.144 * sin(27 * theta + phase)
      const clear = safe(x + (line + 0.06) * a, z + (line + 0.06) * b) && safe(x + line * a, z + line * b)
      for (const [width, rise, light] of profile) {
        const r = line + width * (0.000826 + 0.00063 * thick)
        const dx = x + a * r,
          dz = z + b * r
        const h = rise * (0.000851 + 0.00112 * base) * crest
        const y = !clear || rise < 0 ? -0.015 : T.MathUtils.lerp(-0.012, h, spill)
        const lum = light * (0.45 + 0.455 * crest + 0.115 * cos(13 * theta + phase))
        points.push(dx, y, dz)
        colours.push(lum, lum * (0.778 + 0.219 * light), lum * (0.553 + 0.339 * light))
        uv.push(dx * 0.798 + rise * 0.002, dz * 0.798 - rise * 0.003)
      }
    }
    const size = profile.length
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < size - 1; j++) {
        const a = start + i * size + j,
          b = start + ((i + 1) % n) * size + j
        if ([a, b, a + 1, b + 1].every((v) => points[3 * v + 1] < -0.011)) continue
        faces.push(a, b, b + 1, b + 1, a + 1, a)
      }
    }
  }
  if (!faces.length) return
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
