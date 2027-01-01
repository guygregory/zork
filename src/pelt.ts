import * as T from 'three'
import { type Kit, bend, hoop, seeded, turn } from './craft'
import { tailor } from './wardrobe'

const { sin, cos, PI } = Math
const tau = PI * 2
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// Tapered, curved locks. One indexed draw for all the layers, including
// the stray hairs at the silhouette. Darken the roots under the top coat.
function locks(k: Kit, p: T.Object3D, tint: number, albedo = '') {
  const point: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    index: number[] = []
  const { random } = k
  const direction = v(0, 0, 0),
    right = v(0, 0, 0),
    front = v(0, 0, 0),
    centre = v(0, 0, 0)
  function add(root: T.Vector3, end: T.Vector3, r: number, wave: number, brightness = 1, curl = 0.5, n = 5) {
    const base = point.length / 3
    const h = end.length()
    const a = random() * tau
    direction.copy(end).normalize()
    right.set(0, 0, 1)
    if (Math.abs(direction.z) > 0.93) right.set(1, 0, 0)
    right.cross(direction).normalize().applyAxisAngle(direction, a)
    front.crossVectors(direction, right)
    const x = random() * 2
    const light = brightness * (0.43 + 1.09 * random())
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        radius = r * (0.41 + 0.73 * sin(t * PI)) * (1 - 0.984 * t ** 2)
      const d = PI * (t * curl * 2 + 0.086)
      centre
        .copy(root)
        .addScaledVector(end, t)
        .addScaledVector(right, wave * (cos(d) - 0.96))
        .addScaledVector(front, wave * (sin(d) - 0.267))
      for (let i = 0; i < 5; i++) {
        const b = (tau * i) / 5 + 0.817 * t
        const s = radius * cos(b),
          c = 0.811 * radius * sin(b)
        point.push(
          centre.x + s * right.x + c * front.x,
          centre.y + s * right.y + c * front.y,
          centre.z + s * right.z + c * front.z,
        )
        uv.push(x + i * 0.106, h * t * 6.87)
        const l = light * (0.217 + 0.799 * t) * (0.763 + 0.137 * cos(b * 2))
        color.push(l, l * (0.73 + 0.26 * t), l * (0.71 + 0.25 * t))
        if (j) {
          const here = base + j * 5 + i,
            next = base + j * 5 + ((i + 1) % 5)
          index.push(here - 5, next - 5, here, next - 5, next, here)
        }
      }
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(point, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const coat = k.mat(tint, albedo).clone()
    coat.roughness = 0.713
    coat.vertexColors = true
    return k.mesh(p, geo, coat, 0, 0, 0, 1, 1, 1)
  }
  return { add, finish }
}

// Short hairs stand up beside the bridge of the nose and lie nearly
// flat towards the temples. Fit their roots to the sloping brow ridge.
export function eyebrows(k: Kit, head: T.Group) {
  const kit = seeded(k, 714)
  const { random } = kit
  const brow = locks(kit, head, 0x3b271b)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 131; i++) {
      const t = Math.pow(random(), 1.13)
      const x = 0.009 + 0.049 * t
      const y = 0.023 + 0.013 * t + 0.0031 * sin(PI * t) + (0.0078 - 0.0033 * t) * (random() - 0.5)
      const z = 0.0913 + 0.00203 * Math.exp(-7 * t) - 0.00484 * t ** 4
      const root = v(side * x, y, z - 0.0018 * random())
      const reach = 0.0044 + 0.0032 * random() + 0.003 * t
      const lift = 0.0079 - 0.0091 * t + 0.0026 * random()
      const arch = 0.0035 - 0.005 * t ** 3
      brow.add(
        root,
        v(side * reach, lift, arch),
        0.00046 + 0.00032 * random(),
        0.00067,
        0.79 + 0.28 * random(),
        0.367,
        3,
      )
    }
  }
  brow.finish()
}

export function bearded(k: Kit, head: T.Group) {
  const kit = seeded(k, 7942)
  const { random, mat, mesh, orb } = kit
  const hair = locks(kit, head, 0x552f1b)
  const shade = mat(0x281914)
  // The exposed front is deliberately irregular, with a cleft chin and
  // shorter tufts along the sideburns.
  mesh(head, orb, shade, 0, -0.173, 0.112, 0.271, 0.176, 0.198)
  for (let i = 0; i < 317; i++) {
    const a = (random() - 0.5) * 2.91
    const t = random()
    const length = 0.102 + 0.115 * cos(a) ** 2 - 0.064 * t - 0.037 * cos(a * 6) + 0.045 * random()
    const root = v(
      0.154 * sin(a),
      -0.112 + 0.049 * a * a + 0.041 * t - 0.017 * cos(a),
      0.207 * cos(a) - 0.038 * t,
    )
    const d = v(-0.018 * sin(a), -length, 0.028 * cos(a) + random() * 0.026)
    hair.add(
      root,
      d,
      0.006 + 0.013 * random(),
      0.004 + 0.0095 * random(),
      0.69 + 0.52 * t,
      1 + random() * 0.42,
      7,
    )
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 46; i++) {
      const t = random()
      hair.add(
        v(side * (0.006 + 0.081 * t), -0.059 - 0.026 * t, 0.213 - 0.031 * t),
        v(side * 0.044, -0.026 - 0.03 * t, 0.009 - 0.018 * t),
        0.008,
        0.006,
        0.916,
        0.61,
      )
    }
    for (let i = 0; i < 36; i++) {
      const a = random()
      hair.add(
        v(side * 0.074 * a, 0.142 - 0.018 * (a - 0.66) ** 2, 0.209 - 0.018 * a),
        v(side * 0.048, 0.023 * (1 - 2 * a), -0.027 * a),
        0.006,
        0.003,
        0.71,
        0.4,
      )
    }
  }
  // A thinning crown with a heavy curl over each ear.
  for (let i = 0; i < 207; i++) {
    const a = random() * tau
    const h = random() * 0.106
    const s = sin(a),
      c = cos(a),
      recede = 1 - Math.max(0, c) ** 2
    const radius = 0.125 + 0.06 * h * 8
    hair.add(
      v(radius * s, 0.211 - h * recede, 0.125 * c - 0.025),
      v(s * 0.067, -0.034 - recede * (h + 0.048), c * 0.078 - 0.019),
      0.018 + random() * 0.016,
      0.012 + random() * 0.019,
      1,
      0.86 + random() * 0.74,
      8,
    )
  }
  hair.finish()
}

// A single heavy, ragged fleece passes over one shoulder. The pin, a
// loosely braided cord and a little necklace of horn hold the hide closed.
export function fleece(k: Kit, p: T.Group) {
  const kit = seeded(k, 159)
  const { random, mat, mesh, group, orb } = kit
  const fur = locks(kit, p, 0xf6e2bf, 'wool_boucle')
  const skin = mat(0xbfa889, 'knitted_fleece', 1.36)
  const horn = mat(0xe4cca6, 'leather_white')
  const cord = mat(0x936e52, 'brown_leather', 1.29)
  const brass = mat(0xbf8739)
  tailor(
    p,
    skin,
    [
      [1.19, 0.123, 0.157, -0.007, -0.431],
      [1.29, 0.197, 0.245, 0, -0.393],
      [1.466, 0.248, 0.261, 0.013, -0.351],
      [1.538, 0.247, 0.25, 0, -0.346],
      [1.62, 0.206, 0.214, -0.012, -0.302],
      [1.706, 0.121, 0.126, -0.018, -0.243],
      [1.709, 0.018, 0.027, 0, -0.201],
    ],
    0.015,
    47,
    0.071,
  )
  for (let i = 0; i < 549; i++) {
    const a = random() * tau
    const t = random(),
      thickness = t > 0.717 ? 0.197 - 0.138 * (t - 0.717) * 3.2 : 0.213 + 0.023 * sin(t * 3)
    const x = -(0.427 - t * 0.19)
    const z = 0.015
    const r = 0.008 + random() * 0.018
    const root = v(x + thickness * sin(a), 1.295 + t * 0.427, z + (thickness + 0.025) * cos(a))
    const d = v(0.061 * sin(a) - 0.045, -0.137 - random() * 0.081 + 0.09 * t, 0.06 * cos(a))
    fur.add(root, d, r, 0.008 + 0.015 * random(), 0.976 + 0.464 * t, 0.45 + random(), 5)
  }
  fur.finish()
  for (let j = 0; j < 3; j++) {
    const points = []
    for (let i = 0; i <= 32; i++) {
      const a = ((i - 16) / 16) * 1.738
      const f = 3.3 * i + (tau * j) / 3
      points.push([
        0.193 * sin(a),
        1.634 - 0.137 * cos(a) + 0.006 * sin(f),
        0.029 + 0.259 * cos(a) + 0.006 * cos(f),
      ])
    }
    bend(p, cord, points, 0.008, 63, 5)
  }
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.142
    const x = 0.194 * sin(a),
      y = 1.634 - 0.137 * cos(a),
      z = 0.035 + 0.258 * cos(a)
    const mount = group(p, x, y, z)
    mount.rotation.set(-0.152, 0.368 * a, 0.318 * a, 'YXZ')
    mesh(mount, orb, i % 2 ? horn : brass, 0, 0, 0, 0.027, 0.03, 0.03)
    if (i % 2 === 0) {
      const len = 0.098 - 0.011 * Math.abs(i) + 0.024 * random()
      turn(
        mount,
        horn,
        0,
        0,
        0,
        [
          [0.001, -len],
          [0.012, -len * 0.6],
          [0.017, -0.018],
          [0.012, -0.009],
          [0, -0.004],
        ],
        9,
      )
      hoop(mount, cord, 0, -0.021, 0, 0.017, 0.004, 9).rotation.x = PI / 2
    }
  }
  const pin = group(p, -0.236, 1.416, 0.321)
  pin.rotation.x = -0.139
  pin.rotation.y = -0.209
  mesh(pin, orb, cord, 0, 0, -0.007, 0.208, 0.197, 0.052)
  for (const r of [0.054, 0.076]) hoop(pin, brass, 0, 0, 0.012, r, 0.006, 24)
  for (let j = 0; j < 9; j++)
    mesh(pin, orb, brass, 0.066 * sin((j * tau) / 9), 0.066 * cos((j * tau) / 9), 0.018, 0.013, 0.016, 0.013)
  turn(
    pin,
    horn,
    0,
    0,
    0.029,
    [
      [0, -0.151],
      [0.008, -0.105],
      [0.008, 0.064],
      [0.019, 0.077],
      [0.004, 0.108],
    ],
    12,
  ).rotation.z = 0.394
}

// Bristles laid along the two radii of the troll's skull. Shorter,
// paler hairs at the edges separate the silhouette against the opening.
export function crest(k: Kit, head: T.Group) {
  const local = seeded(k, 11472)
  const { random } = local
  const coat = locks(local, head, 0x482b1b)
  for (let i = 0; i < 386; i++) {
    const z = -0.155 + 0.273 * random()
    const u = 2 * random() - 1
    const x = (0.041 + 0.021 * cos(z * 13)) * u
    const line = 1 - (x / 0.176) ** 2 - ((z + 0.02) / 0.172) ** 2
    const y = 0.064 + 0.162 * Math.sqrt(Math.max(0.014, line))
    const h = (0.119 - 0.747 * (z + 0.023) ** 2) * (1 - 0.56 * u * u) * (0.58 + 0.621 * random())
    const fine = i % 4 === 1
    const root = v(x, y - 0.013, z)
    const end = v(h * (0.192 * u + 0.193 * (random() - 0.5)), h, -h * (0.451 + 0.48 * random()))
    const radius = (fine ? 0.0011 : 0.0048) * (0.54 + 0.83 * random())
    coat.add(root, end, radius, 0.002 + 0.008 * random(), fine ? 1.68 : 0.963, 0.41 + 0.31 * random(), 6)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 148; i++) {
      const t = random(),
        x = 0.017 + 0.112 * t
      const lift = (random() - 0.5) * 0.015
      const y = 0.071 + 0.304 * (x - 0.071) + lift
      const z = 0.177 + 0.043 * Math.sqrt(1 - ((x - 0.071) / 0.087) ** 2 - ((0.005 + lift) / 0.03) ** 2)
      // Part the near brow at the old cut across the temple.
      if (side < 0 && Math.abs(x - 0.117) < 0.007) continue
      const lean = side * (0.011 + 0.02 * t + 0.005 * random())
      const root = v(side * x, y, z - 0.005)
      const end = v(lean, 0.011 - 0.018 * t + 0.014 * random(), 0.01 - 0.009 * t + 0.01 * random())
      coat.add(root, end, 0.00091 + 0.00102 * random(), 0.00111, 0.83 + 0.35 * random(), 0.482, 4)
    }
  }
  coat.finish()
}
