import * as T from 'three'
import { type Kit, seeded, bend, hoop, eased } from './craft'

// A scan holds nine slates across by eleven high. Each strip of roof
// samples one course. Repeating the whole scan on a narrow board would
// reduce it to the average grey of the coarsest mip when seen from below.
export function slates(kit: Kit, roof: T.Group, sign: number, porch = false) {
  const { mat, mesh, random } = seeded(kit, 7913 + 49 * sign + (porch ? 91 : 0))
  const length = porch ? 2.326 : 6.516
  const breadth = porch ? 2.67 : 9.131
  const rows = porch ? 8 : 21
  const cols = porch ? 7 : 24
  const pitch = length / rows,
    span = breadth / cols
  const h = porch ? 0.071 : 0.089
  const xyz: number[] = [],
    uv: number[] = [],
    tints: number[] = [],
    indices: number[] = []
  // Both X and Z reverse across the ridge so UVs keep their winding.
  function quad(corners: number[][], u: number, v: number, w: number, tone: number, moss: number) {
    const base = xyz.length / 3
    for (let i = 0; i < 4; i++) {
      const [x, y, z] = corners[i]
      xyz.push(sign * x, y, sign * z)
      uv.push((u + (i === 1 || i === 2 ? w : 0)) / 9, 1 - (v + (i >= 2 ? 0.954 : 0.039)) / 11)
      const brightness = tone * (i < 2 ? 0.83 : 1)
      tints.push(
        brightness * (1 - 0.38 * moss),
        brightness * (1 - 0.12 * moss),
        brightness * (1 - 0.64 * moss),
      )
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  for (let n = 0; n < rows; n++) {
    const s = -0.5 * length + n * pitch
    const offset = n % 2 ? 0.5 : 0
    for (let i = 0; i < cols + offset; i++) {
      const start = Math.max(0, i - offset),
        end = Math.min(i + 1 - offset, cols)
      const a = (start - cols * 0.5) * span + 0.0025
      const b = (end - cols * 0.5) * span - 0.0025
      const u = ((i + Math.floor(n / 11) * 4) % 9) + 0.014
      const v = n % 11
      const w = n === 0 || n === rows - 1 ? 0.006 : 0.024
      const lower = s + pitch + 0.011 + random() * w
      const lip = h + 0.04 + 0.013 * random()
      const left = [lower, lip, a],
        right = [lower + 0.011 * (random() - 0.5), lip + 0.012 * (random() - 0.5), b]
      const near = [s - 0.022, h + 0.006, a],
        far = [s - 0.022, h + 0.006, b]
      const depth = 0.036 + 0.005 * random()
      const drop = (p: number[]) => [p[0], p[1] - depth, p[2]]
      const hue = (0.783 + random() * 0.407) * (random() < 0.029 ? 0.66 : 1)
      const moss = random() * 0.28 + Math.max(0, Math.sin(i * 1.73 + n * 0.261) - 0.71) * 1.73
      quad([near, far, right, left], u, v, end - start - 0.026, hue, moss)
      quad([left, right, drop(right), drop(left)], u, v, end - start - 0.026, hue * 0.513, moss)
      quad([near, left, drop(left), drop(near)], u, v, 0.39, hue * 0.537, moss)
      quad([right, far, drop(far), drop(right)], u, v, 0.39, hue * 0.537, moss)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const m = mat(0xb9c5d3, 'grey_roof_tiles_02')
  m.vertexColors = true
  m.normalScale.set(0.49, 0.49)
  mesh(roof, geo, m, 0, 0, 0, 1, 1, 1)
}

export function rainwater(k: Kit, wall: T.Group, iron: T.MeshStandardMaterial) {
  const { mesh, cyl, group, mat } = k
  const rim = mat(0x59544e)
  const dark = mat(0x201d1b)
  const gutter = group(wall, 0, 5.362, 0.527)
  mesh(gutter, cyl, iron, 0, -0.065, 0, 0.188, 9.128, 0.169).rotation.z = Math.PI * 0.5
  mesh(gutter, cyl, rim, 0, 0.003, 0.057, 0.044, 9.189, 0.038).rotation.z = Math.PI * 0.5
  mesh(gutter, cyl, dark, 0, -0.006, -0.016, 0.108, 9.12, 0.111).rotation.z = Math.PI * 0.5
  for (let i = -6; i <= 6; i++) {
    const x = 0.73 * i
    hoop(gutter, rim, x, -0.062, 0, 0.098, 0.013, 14).rotation.y = Math.PI * 0.5
    eased(gutter, iron, x, -0.131, -0.182, 0.041, 0.045, 0.337)
  }
  for (const sign of [-1, 1]) {
    const x = sign * 3.686
    mesh(gutter, cyl, rim, x, -0.157, 0, 0.138, 0.113, 0.14)
    bend(
      gutter,
      iron,
      [
        [x, -0.156, 0],
        [x, -0.248, -0.026],
        [x, -0.37, -0.311],
        [x, -0.469, -0.374],
        [x, -0.616, -0.374],
      ],
      0.061,
      16,
      8,
    )
    mesh(wall, cyl, iron, x, 2.612, 0.153, 0.119, 4.369, 0.119)
    bend(
      wall,
      iron,
      [
        [x, 0.464, 0.153],
        [x, 0.318, 0.161],
        [x, 0.242, 0.254],
        [x, 0.197, 0.423],
      ],
      0.061,
      12,
      8,
    )
    for (const y of [0.491, 1.943, 3.837, 4.77]) {
      mesh(wall, cyl, rim, x, y, 0.153, 0.149, 0.061, 0.149)
      eased(wall, iron, x, y, 0.061, 0.186, 0.061, 0.091)
    }
  }
}
