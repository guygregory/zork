import * as T from 'three'
import { type Kit, bend, hoop, shaft, turn } from './craft'

const pi = Math.PI,
  tau = 2 * pi

function filigree(k: Kit) {
  const tint = (color: number, metalness: number, roughness: number) => {
    const m = k.mat(color, 'marble_01', 0.7).clone()
    m.metalness = metalness
    m.roughness = roughness
    m.normalScale.setScalar(0.057)
    return m
  }
  return {
    gold: k.mat(0xbf8739),
    gilt: tint(0xfed576, 0.597, 0.286),
    silver: tint(0xc5dcde, 0.834, 0.227),
    ruby: tint(0xb61019, 0.356, 0.19),
    blue: tint(0x183e93, 0.251, 0.116),
    turquoise: tint(0x19968c, 0.246, 0.214),
    pearl: tint(0xffefd9, 0.232, 0.272),
  }
}

export function egg(k: Kit, p: T.Group, open: boolean, broken: boolean) {
  const { mesh, group, orb, mat, cyl } = k
  const { gold, gilt, silver, ruby, blue, turquoise, pearl } = filigree(k)
  const lining = mat(0x791d1f, 'velour_velvet')
  // Both shells are hollow. Rotate the cap about a horizontal hinge on the
  // rear edge of the setting. The tiny bird fits between them when closed.
  turn(
    p,
    gold,
    0,
    0,
    0,
    [
      [0, 0.008],
      [0.055, 0.008],
      [0.072, 0.013],
      [0.079, 0.027],
      [0.063, 0.041],
      [0.078, 0.061],
      [0, 0.074],
    ],
    32,
  )
  turn(
    p,
    blue,
    0,
    0,
    0,
    [
      [0.032, 0.028],
      [0.085, 0.062],
      [0.132, 0.111],
      [0.153, 0.157],
      [0.161, 0.199],
      [0.16, 0.216],
      [0.141, 0.222],
      [0.139, 0.191],
      [0.124, 0.151],
      [0, 0.068],
    ],
    48,
  )
  turn(
    p,
    lining,
    0,
    0,
    0,
    [
      [0.149, 0.213],
      [0.128, 0.162],
      [0.096, 0.149],
      [0, 0.143],
    ],
    42,
  )
  const hinge = group(p, 0, 0.211, -0.163)
  hinge.userData = { hinge: 'x', angle: broken ? -2.123 : -1.776 }
  hinge.rotation.x = open || broken ? hinge.userData.angle : 0
  if (broken) {
    hinge.rotation.z = 0.483
    hinge.position.x = -0.058
  }
  const top = group(hinge, 0, -0.211, 0.163)
  const cap = turn(
    top,
    pearl,
    0,
    0,
    0,
    [
      [0.157, 0.219],
      [0.155, 0.259],
      [0.146, 0.3],
      [0.126, 0.346],
      [0.098, 0.391],
      [0.058, 0.428],
      [0, 0.445],
      [0, 0.427],
      [0.047, 0.412],
      [0.093, 0.373],
      [0.128, 0.302],
      [0.141, 0.219],
    ],
    56,
  )
  const inner = turn(
    top,
    gilt,
    0,
    0,
    0,
    [
      [0, 0.418],
      [0.043, 0.411],
      [0.087, 0.372],
      [0.123, 0.301],
      [0.139, 0.216],
    ],
    44,
  )
  for (const [r, h, w] of [
    [0.071, 0.025, 0.009],
    [0.117, 0.097, 0.004],
    [0.157, 0.181, 0.006],
    [0.158, 0.198, 0.009],
    [0.16, 0.215, 0.008],
    [0.157, 0.229, 0.006],
    [0.157, 0.247, 0.006],
    [0.125, 0.347, 0.005],
    [0.058, 0.427, 0.005],
  ]) {
    hoop(h < 0.218 ? p : top, h === 0.198 || h === 0.229 ? silver : gold, 0, h, 0, r, w, 46).rotation.x =
      pi * 0.5
  }
  const gem = new T.IcosahedronGeometry(1, 1)
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    const foot = group(p),
      crown = group(top)
    foot.rotation.y = crown.rotation.y = a
    const half = pi / 12
    for (const d of [-1, 1]) {
      const ridge = group(crown)
      ridge.rotation.y = d * half
      bend(
        ridge,
        gold,
        [
          [0, 0.23, 0.154],
          [0, 0.265, 0.153],
          [0, 0.347, 0.126],
          [0, 0.409, 0.081],
          [0, 0.436, 0.041],
        ],
        0.0041,
        21,
        6,
      )
      bend(
        foot,
        gilt,
        [
          [0, 0.03, 0.063],
          [d * 0.014, 0.064, 0.093],
          [d * 0.033, 0.131, 0.139],
          [0, 0.191, 0.159],
        ],
        0.0044,
        16,
      )
      bend(
        crown,
        gold,
        [
          [0, 0.252, 0.156],
          [d * 0.022, 0.286, 0.149],
          [0, 0.328, 0.139],
        ],
        0.0037,
        12,
      )
      mesh(foot, orb, pearl, d * 0.026, 0.213, 0.16, 0.013, 0.013, 0.012)
    }
    mesh(foot, gem, j % 2 ? turquoise : ruby, 0, 0.132, 0.147, 0.017, 0.029, 0.012)
    mesh(foot, gem, j % 3 ? blue : ruby, 0, 0.211, 0.164, 0.018, 0.021, 0.009)
    mesh(crown, gem, blue, 0, 0.285, 0.153, 0.014, 0.033, 0.012)
    mesh(crown, orb, j % 2 ? blue : ruby, 0, 0.359, 0.122, 0.013, 0.016, 0.011)
  }
  turn(
    top,
    gold,
    0,
    0,
    0,
    [
      [0, 0.432],
      [0.041, 0.431],
      [0.033, 0.447],
      [0.014, 0.452],
      [0, 0.452],
    ],
    18,
  )
  mesh(top, gem, ruby, 0, 0.451, 0, 0.041, 0.034, 0.041)
  for (let j = 0; j < 5; j++)
    mesh(p, cyl, j % 2 ? gold : gilt, (j - 2) * 0.017, 0.221, -0.16, 0.024, 0.016, 0.024).rotation.z =
      pi * 0.5
  const latch = group(top, 0, 0.231, 0.161)
  mesh(latch, orb, gold, 0, -0.009, 0, 0.047, 0.069, 0.018)
  mesh(latch, gem, ruby, 0, -0.004, 0.01, 0.023, 0.028, 0.016)
  hoop(latch, gold, 0, -0.039, 0.009, 0.012, 0.004)
  if (broken) {
    for (const target of [cap, inner]) {
      const pos = target.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        if (pos.getZ(i) > 0.1 && Math.abs(pos.getX(i)) < 0.099 && pos.getY(i) < 0.338)
          pos.setY(i, pos.getY(i) + 0.021 * Math.cos(pos.getX(i) * 177))
      }
      target.geometry.computeVertexNormals()
    }
  }
}

function cog(k: Kit, g: T.Group, brass: T.Material, x: number, y: number, z: number, r: number, n: number) {
  const node = k.group(g, x, y, z)
  hoop(node, brass, 0, 0, 0, r * 0.814, r * 0.139, n)
  for (let j = 0; j < n; j++) {
    const a = (tau * j) / n
    k.box(
      node,
      brass,
      r * 0.951 * Math.sin(a),
      r * 0.951 * Math.cos(a),
      0,
      (2.81 * r) / n,
      r * 0.241,
      r * 0.181,
    ).rotation.z = -a
  }
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3
    k.box(
      node,
      brass,
      0.38 * r * Math.sin(a),
      0.38 * r * Math.cos(a),
      0,
      0.141 * r,
      r * 0.74,
      0.139 * r,
    ).rotation.z = -a
  }
  k.mesh(node, k.cyl, brass, 0, 0, 0, 0.417 * r, 0.347 * r, 0.417 * r).rotation.x = pi * 0.5
}

export function canary(k: Kit, p: T.Group, broken = false) {
  const { mesh, group, orb, cyl, mat } = k
  const { gold, gilt, ruby, silver } = filigree(k)
  const bird = group(p)
  bird.rotation.y = -0.224
  if (broken) {
    bird.rotation.z = 0.706
    bird.position.x = 0.04
  }
  const breast = mesh(bird, new T.SphereGeometry(0.5, 29, 22), gold, 0.016, 0.151, 0, 0.293, 0.188, 0.169)
  breast.rotation.z = 0.439
  mesh(bird, orb, gilt, 0.091, 0.184, 0, 0.163, 0.161, 0.148)
  const head = group(bird, 0.107, 0.251, 0)
  head.rotation.z = broken ? -0.833 : 0.042
  mesh(head, new T.SphereGeometry(0.5, 26, 18), gilt, 0, 0, 0, 0.146, 0.139, 0.136)
  for (const d of [-1, 1]) {
    const z = d * 0.057
    hoop(head, gold, 0.038, 0.007, z, 0.019, 0.005, 20)
    mesh(head, new T.IcosahedronGeometry(0.016, 1), ruby, 0.038, 0.007, z, 1, 1, 0.713)
    mesh(head, orb, mat(0xffedcb), 0.044, 0.015, z * 1.129, 0.006, 0.006, 0.006)
    const beak = mesh(
      head,
      new T.ConeGeometry(0.022, 0.067, 7),
      silver,
      0.096,
      -0.011 + d * 0.007,
      0,
      1,
      1,
      1,
    )
    beak.scale.x = 0.47
    beak.rotation.z = -pi * 0.5 + 0.147 * d
    for (let j = 0; j < 5; j++) {
      const x = 0.027 - j * 0.016
      const quill = mesh(
        bird,
        orb,
        j % 2 ? gold : gilt,
        x,
        0.199 - j * 0.011,
        d * (0.074 + j * 0.001),
        0.137 + j * 0.021,
        0.035,
        0.024,
      )
      quill.rotation.z = (broken && d === 1 ? 1.23 : 0.233) + 0.035 * j
    }
    shaft(k, bird, silver, [d * 0.022, 0.108, d * 0.03], [d * 0.024, 0.034, d * 0.043], 0.012)
    for (let i = -1; i <= 1; i++)
      bend(
        bird,
        gold,
        [
          [d * 0.025, 0.036, d * 0.043],
          [0.039, 0.019, d * 0.044 + 0.019 * i],
          [0.069, 0.012, d * 0.05 + 0.024 * i],
        ],
        0.0049,
        9,
      )
  }
  for (let j = -2; j <= 2; j++) {
    const feather = mesh(bird, orb, j % 2 ? gold : gilt, -0.158, 0.115, 0.018 * j, 0.237, 0.024, 0.021)
    feather.rotation.set(0.069 * j, 0.097 * j, -0.117 + 0.049 * j)
  }
  const disk = group(bird, 0.043, 0.135, 0.079)
  mesh(disk, cyl, mat(0x171516), 0, 0, 0, 0.102, 0.014, 0.102).rotation.x = pi * 0.5
  hoop(disk, gold, 0, 0, 0.006, 0.052, 0.006, 26)
  cog(k, disk, gilt, -0.016, 0.011, 0.009, 0.026, 12)
  cog(k, disk, silver, 0.019, -0.012, 0.01, 0.016, 10)
  cog(k, disk, gold, -0.014, -0.024, 0.012, 0.012, 7)
  if (!broken) {
    const glass = mat(0x5aaac1).clone()
    glass.transparent = true
    glass.opacity = 0.189
    glass.depthWrite = false
    glass.roughness = 0.036
    mesh(disk, orb, glass, 0, 0, 0.013, 0.094, 0.094, 0.017).castShadow = false
  } else {
    bend(
      disk,
      silver,
      [
        [0.013, 0.012, 0.016],
        [0.064, -0.04, 0.017],
        [0.078, -0.071, 0.039],
        [0.092, -0.06, 0.054],
      ],
      0.002,
    )
  }
  shaft(k, bird, gold, [-0.045, 0.19, -0.086], [-0.039, 0.257, -0.094], 0.012)
  for (const d of [-1, 1]) hoop(bird, gilt, -0.038 + d * 0.016, 0.256, -0.094, 0.017, 0.005, 16)
}

export function bauble(k: Kit, p: T.Group) {
  const { mesh, group, orb } = k
  const { gold, ruby, gilt, silver, blue } = filigree(k)
  const body = group(p, 0, 0.161, 0)
  mesh(body, new T.SphereGeometry(0.139, 34, 21), gold, 0, 0, 0, 1, 1, 1)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const g = group(body)
    g.rotation.y = a
    bend(
      g,
      gilt,
      [
        [0, -0.135, 0.031],
        [0.026, -0.097, 0.096],
        [0.035, 0, 0.14],
        [0.018, 0.091, 0.106],
        [0, 0.139, 0.024],
      ],
      0.006,
      24,
    )
    mesh(g, orb, i % 2 ? blue : ruby, 0, 0.011, 0.14, 0.026, 0.034, 0.016)
    const setting = hoop(g, silver, 0, 0.014, 0.14, 0.017, 0.003, 17)
    setting.scale.x = 0.811
  }
  for (const y of [-0.12, -0.029, 0.045, 0.123])
    hoop(body, gold, 0, y, 0, Math.abs(y) > 0.1 ? 0.069 : 0.137, 0.006).rotation.x = pi * 0.5
  turn(
    body,
    gilt,
    0,
    0,
    0,
    [
      [0, 0.123],
      [0.052, 0.134],
      [0.033, 0.149],
      [0.031, 0.164],
      [0, 0.164],
    ],
    16,
  )
  hoop(body, silver, 0, 0.187, 0, 0.027, 0.006)
}

export function nest(k: Kit, p: T.Group) {
  const { mat, mesh, random, orb } = k
  const woods = [
    mat(0x9a6841, 'medieval_wood'),
    mat(0xd4a779, 'bark_brown_02'),
    mat(0xa77d53, 'weathered_planks'),
  ]
  const twigs = mat(0x937055, 'bark_brown_02', 0.306)
  for (let i = 0; i < 110; i++) {
    const y = 0.067 + random() * 0.023,
      a = random() * tau
    const r = 0.159 * random(),
      span = 0.067 + random() * 0.119
    const shoot = mesh(
      p,
      orb,
      woods[i % 3],
      Math.sin(a) * r,
      y + 0.053 * (r / 0.16) ** 3,
      Math.cos(a) * r,
      span,
      0.007,
      0.013,
    )
    shoot.rotation.set(0.177, a + 0.124 * Math.cos(3 * i), 0.176 * Math.sin(i), 'YXZ')
  }
  turn(
    p,
    twigs,
    0,
    0,
    0,
    [
      [0.001, 0.004],
      [0.116, 0.016],
      [0.209, 0.078],
      [0.24, 0.144],
      [0.206, 0.147],
      [0.155, 0.073],
      [0.118, 0.057],
      [0, 0.054],
    ],
    38,
  )
  for (let j = 0; j < 124; j++) {
    const a = random() * tau,
      y = 0.033 + random() * 0.132
    const r = 0.131 + 0.637 * y + 0.017 * random()
    const span = 0.37 + 0.891 * random()
    const points = Array.from({ length: 8 }, (_, i) => {
      const t = a + (i * span) / 7
      const size = r + 0.018 * (random() - 0.5) + 0.035 * (i / 7) ** 4
      return [Math.sin(t) * size, y + 0.018 * Math.cos(t * 7 + j), Math.cos(t) * size]
    })
    bend(p, woods[j % 3], points, 0.003 + random() * 0.006, 11, 5)
    if (j % 3 === 0) {
      const [x, h, z] = points[7]
      const leaf = mesh(p, orb, j % 2 ? woods[0] : woods[2], x, h, z, 0.019, 0.004, 0.073)
      leaf.rotation.set(-0.31, a, 0.391)
      leaf.castShadow = false
    }
  }
}
