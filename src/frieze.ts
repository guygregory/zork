import * as T from 'three'
import { reuse } from './visit'
import { type Kit, bend, hoop, tiling, turn, localLight, ember } from './craft'

const { sin, cos, PI: pi, abs, pow, hypot, atan2 } = Math
const tau = 2 * pi
const smooth = (a: number, b: number, z: number) => T.MathUtils.smoothstep(z, a, b)

// The east wall of the treasure room is a single mass of granite. Cut the
// landscape into that surface. Each nearer ridge stands a little prouder so
// the carving and the worn edges catch grazing light from the two brackets.
function carving() {
  const width = 9.762,
    height = 4.381
  const slab = new T.PlaneGeometry(width, height, 426, 181)
  const pos = slab.attributes.position
  const colours = []
  const ridge = (x: number, n: number) => {
    const u = x + 0.17 * n
    const crags =
      0.147 * sin(3.91 * u + n) * cos(2.917 * u + 2 * n) +
      0.053 * sin(11.16 * u + 5 * n) +
      0.022 * cos(34.34 * u + n)
    const spur = (1 - abs(sin(0.923 * u - 0.361 * n))) ** 2
    return 1.871 - 0.74 * n + 0.512 * spur + crags + Math.min(0.83, 0.117 * x * x)
  }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i) + height / 2
    const r = hypot(x, y - 2.889)
    const theta = atan2(y - 2.889, x)
    const radius = r + 0.011 * cos(theta * 28)
    const corona = smooth(0.743, 0.78, radius)
    let h = 0.028 + 0.065 * (1 - corona)
    const facet = pow(Math.max(0, cos(theta * 38)), 1.72)
    h += 0.023 * facet * corona
    h +=
      0.014 * pow(Math.max(0, sin(33 * r + 1.772)), 2) * smooth(0.704, 0.811, r) * (1 - smooth(1.21, 1.34, r))
    let cold = 0.061 * facet,
      wear = 0.02
    for (let n = 0; n < 3; n++) {
      const d = ridge(x, n) - y
      const lip = smooth(-0.018, 0.048, d)
      const plane =
        (n + 1) * 0.043 +
        0.089 +
        Math.max(0.01, 0.031 - 0.031 * d) +
        0.013 * cos(0.7 * x + 2.227 * y + 0.638 * n)
      h = T.MathUtils.lerp(h, plane, lip)
      cold = T.MathUtils.lerp(cold, -0.074 * n, lip)
      wear = T.MathUtils.lerp(wear, 0.176 * (1 - smooth(0.038, 0.17, d)), lip)
    }
    const border = Math.min(width * 0.5 - abs(x), height - y, y)
    h *= smooth(0, 0.067, border)
    h += 0.0046 * sin(x * 47 + y * 19) * cos(y * 38 + 13 * x)
    pos.setZ(i, h)
    const v = 0.69 + wear + 0.035 * sin(17 * x + 4.4 * y)
    colours.push(v - cold, v - 0.017, v + 0.08 + cold)
  }
  slab.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  slab.computeVertexNormals()
  return slab
}
export function easternWall(k: Kit, p: T.Group) {
  const { mat, mesh, box, group, cyl, orb } = k
  const stone = tiling(mat(0xacb6b5, 'granite_tile_03'), 3.834, 3.571, 'erosion')
  stone.vertexColors = true
  stone.normalScale.setScalar(0.372)
  const trim = mat(0x938166, 'worn_rock_natural_01', 1.24)
  const brass = mat(0xbf8739)
  const metal = mat(0x4c3931, 'rust_coarse_01')
  const gold = mat(0xa77d41).clone()
  gold.roughness = 0.359
  gold.metalness = 0.627
  const panel = reuse(k, 'stone frieze', carving)
  mesh(p, panel, stone, 0, 3.556, -5.804, 1, 1, 1)
  box(p, trim, 0, 5.813, -5.717, 10.046, 0.182, 0.358)
  box(p, gold, 0, 5.727, -5.693, 10.234, 0.036, 0.23)
  for (const x of [-4.916, 4.916]) box(p, trim, x, 3.563, -5.728, 0.129, 4.447, 0.257)
  const sun = group(p, 0, 4.254, -5.704)
  for (const r of [0.393, 0.611, 0.686]) hoop(sun, gold, 0, 0, 0, r, 0.016, 88)
  for (let i = 0; i < 38; i++) {
    const a = (tau * i) / 38
    const z = 0.669 + (i % 2) * 0.167
    const ray = group(sun)
    ray.rotation.z = a
    const tooth = mesh(ray, new T.ConeGeometry(0.031, z, 5), gold, 0, 0.457 + z / 2, 0, 1, 1, 0.573)
    tooth.rotation.y = 0.291
    mesh(ray, orb, brass, 0, 0.243, 0, 0.024, 0.071, 0.011)
  }
  const disk = mesh(sun, cyl, brass, 0, 0, 0, 0.217, 0.052, 0.217)
  disk.rotation.x = pi * 0.5
  for (const d of [-1, 1]) {
    const base = group(p, 3.288 * d, 2.571, -5.546)
    box(base, metal, 0, 0.036, 0.021, 0.236, 0.627, 0.133)
    for (const y of [-0.18, 0.228]) mesh(base, orb, brass, 0, y, 0.097, 0.067, 0.064, 0.053)
    bend(
      base,
      metal,
      [
        [0, -0.141, 0.039],
        [0, -0.194, 0.18],
        [0, -0.116, 0.37],
        [0, 0.136, 0.423],
      ],
      0.031,
      19,
    )
    turn(
      base,
      gold,
      0,
      0.1,
      0.423,
      [
        [0.024, 0],
        [0.068, 0.059],
        [0.154, 0.119],
        [0.161, 0.16],
        [0, 0.162],
      ],
      28,
    )
    turn(
      base,
      ember(0xffaa44, 2.863),
      0,
      0.25,
      0.423,
      [
        [0.079, 0],
        [0.104, 0.064],
        [0.114, 0.277],
        [0.081, 0.363],
        [0, 0.365],
      ],
      27,
    )
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3,
        c = cos(a),
        s = sin(a)
      bend(
        base,
        metal,
        [
          [0.113 * c, 0.257, 0.423 + 0.113 * s],
          [0.128 * c, 0.446, 0.423 + 0.128 * s],
          [0.116 * c, 0.604, 0.423 + 0.116 * s],
        ],
        0.009,
        9,
        5,
      )
    }
    turn(
      base,
      gold,
      0,
      0.588,
      0.423,
      [
        [0.126, 0],
        [0.143, 0.029],
        [0.091, 0.073],
        [0.033, 0.091],
        [0, 0.18],
      ],
      24,
    )
    localLight(base, 0.132 * d, 0.503, 0.489, 0xffb868, 5.567, 5.258)
  }
}
