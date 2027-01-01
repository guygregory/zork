import * as T from 'three'
import { type Kit, seeded, turn } from './craft'
import { trees, canopy, bough } from './foliage'
import { perches } from './effects'

const tau = 2 * Math.PI
// The perch is four metres above the path. Keep all points in one
// coordinate system, including both sets of footholds, the small fork
// supporting the nest, the abraded handholds and the crown overhead.
export function oldOak(kit: Kit, base: number) {
  const k = seeded(kit, 10713)
  const { group, random, mesh, mat, orb } = k
  const tree = trees(k)
  const trunk = tree.trunk(-1.89, -2.45, 13.87, 0.728, true, base)
  tree.finish()
  const g = group(trunk, 1.89, 0, 2.45)
  const leaf = canopy(k, g)
  const wood = tree.bark
  const pale = mat(0xb6a784, 'weathered_planks', 0.67)
  const split = mat(0x5a3c26, 'bark_brown_02')
  const wet = mat(0x8c9059, 'mossy_rock', 1.7)
  const burr = mat(0x9a875e, 'jolcham_oak_bark_01', 1.46)
  function limb(line: number[][], radii: number[], sides = 12) {
    const pieces = radii[0] > 0.146 ? 4 : radii[0] > 0.05 ? 2 : 1
    return bough(g, wood, line, radii, sides, pieces)
  }
  // Long main limb and two crooks of the nest branch.
  limb(
    [
      [-1.89, 4.018, -2.45],
      [-0.48, 3.983, -1.42],
      [0.027, 3.735, 1.338],
      [0.079, 3.839, 4.882],
      [0.32, 3.94, 6.595],
    ],
    [0.544, 0.376, 0.293, 0.232, 0.093],
    22,
  )
  limb(
    [
      [-1.87, 4.133, -2.47],
      [-0.25, 4.401, -1.94],
      [1.31, 4.668, -1.608],
      [2.11, 4.871, -1.916],
    ],
    [0.304, 0.231, 0.112, 0.043],
    20,
  )
  limb(
    [
      [-1.279, 4.355, -2.156],
      [-0.62, 4.506, -2.143],
      [0.136, 4.648, -2.102],
      [0.646, 4.821, -2.349],
    ],
    [0.138, 0.103, 0.058, 0.019],
  )
  limb(
    [
      [0.17, 4.476, -1.858],
      [0.594, 4.643, -1.497],
      [1.082, 4.733, -0.909],
      [1.105, 4.94, -0.626],
    ],
    [0.093, 0.066, 0.036, 0.013],
  )
  // A secondary stem runs along each spray of leaves. Branching off an
  // arc rather than the endpoint keeps the silhouette open between forks.
  function shoots(
    a: number[],
    b: number[],
    radius: number,
    count: number,
    spread: number,
    brightness = 1.52,
  ) {
    const stem = new T.CatmullRomCurve3([
      new T.Vector3(...a),
      new T.Vector3(
        0.49 * a[0] + 0.51 * b[0] - 0.14 * spread,
        0.37 * a[1] + 0.63 * b[1],
        0.42 * a[2] + 0.58 * b[2] + 0.21 * spread,
      ),
      new T.Vector3(...b),
    ])
    const points = stem.getPoints(5).map((v) => v.toArray())
    limb(
      points,
      [1, 0.867, 0.68, 0.477, 0.231, 0.069].map((n) => n * radius),
      8,
    )
    const initial = random() * tau
    for (let j = 0; j < count; j++) {
      const q = (j + 0.6) / count,
        h = initial + 2.398 * j
      const start = stem.getPoint(0.12 + 0.87 * q)
      const dx = Math.cos(h),
        dz = Math.sin(h)
      const len = (0.436 + 0.586 * random()) * (1.073 - 0.497 * q) * spread
      const end = start.clone().add(new T.Vector3(dx * len, (random() - 0.29) * len, dz * len))
      const mid = start.clone().lerp(end, 0.637)
      mid.y += 0.121 * len
      limb(
        [start.toArray(), mid.toArray(), end.toArray()],
        [radius * 0.379, radius * 0.161, radius * 0.044],
        6,
      )
      for (let i = 0; i < 5; i++) {
        const at = mid.clone().lerp(end, i * 0.21)
        const across = (i % 2 ? 0.417 : -0.417) * (0.661 + 0.647 * random())
        const v = new T.Vector3(dx + across * dz, 0.153 + 0.71 * random(), dz - across * dx).normalize()
        const tip = at.clone().addScaledVector(v, spread * (0.381 + random() * 0.391))
        leaf.spray(
          at.toArray(),
          tip.toArray(),
          spread * (0.247 + random() * 0.198),
          2.562 * random() - 0.38,
          brightness * (0.79 + 0.47 * random()),
        )
      }
    }
  }
  shoots([0.97, 4.709, -0.944], [1.723, 5.169, -0.172], 0.038, 7, 0.401)
  shoots([1.861, 4.808, -1.855], [2.68, 5.214, -2.169], 0.056, 9, 0.732)
  shoots([0.136, 4.644, -2.102], [0.921, 5.238, -3.958], 0.049, 8, 0.686)
  shoots([-0.914, 4.244, -2.244], [-1.514, 5.412, -4.614], 0.083, 12, 0.713)
  // The low fork stands clear of eye height above the walkable trail.
  limb(
    [
      [-1.889, 1.584, -2.479],
      [-1.341, 1.722, -2.306],
      [-0.934, 1.961, -2.323],
      [-0.357, 2.064, -2.481],
      [0.369, 2.031, -2.42],
      [0.932, 2.104, -2.174],
      [1.421, 2.361, -1.951],
    ],
    [0.321, 0.254, 0.173, 0.158, 0.119, 0.087, 0.045],
    18,
  )
  limb(
    [
      [-0.595, 2.019, -2.439],
      [-0.153, 2.257, -2.878],
      [0.583, 2.426, -3.264],
      [1.157, 2.408, -3.555],
    ],
    [0.12, 0.104, 0.067, 0.035],
  )
  shoots([0.693, 2.04, -2.301], [1.923, 2.61, -0.958], 0.067, 11, 0.641, 1.81)
  shoots([1.32, 2.308, -1.982], [2.681, 2.284, -2.176], 0.053, 13, 0.643, 1.824)
  shoots([0.98, 2.415, -3.458], [2.101, 3.056, -4.323], 0.054, 9, 0.718)
  shoots([0.38, 2.383, -3.22], [0.208, 2.765, -4.28], 0.039, 6, 0.47)
  limb(
    [
      [-1.866, 2.301, -2.488],
      [-1.439, 2.528, -2.134],
      [-0.967, 2.782, -1.914],
      [-0.414, 2.837, -1.649],
      [0.215, 3.146, -1.437],
      [0.581, 3.723, -1.266],
    ],
    [0.248, 0.183, 0.154, 0.091, 0.077, 0.031],
    16,
  )
  shoots([-0.491, 2.831, -1.664], [0.682, 3.134, -0.791], 0.059, 10, 0.473)
  shoots([0.089, 3.055, -1.477], [1.043, 3.793, -1.746], 0.053, 8, 0.411)
  // A torn stub with a lighter inner ring and a few loose slivers.
  const knot = group(g, -1.551, 1.347, -1.913)
  knot.rotation.set(1.032, 0.516, 0.097, 'YXZ')
  turn(
    knot,
    split,
    0,
    0,
    0,
    [
      [0.211, -0.251],
      [0.217, 0.024],
      [0.163, 0.176],
      [0.111, 0.287],
      [0.094, 0.312],
      [0.081, 0.286],
    ],
    17,
  )
  turn(
    knot,
    pale,
    0,
    0,
    0,
    [
      [0.086, 0.278],
      [0.078, 0.298],
      [0.02, 0.291],
      [0, 0.28],
    ],
    17,
  )
  for (let i = 0; i < 5; i++) {
    const a = 0.526 * i + 1.96
    const x = 0.092 * Math.cos(a),
      z = 0.092 * Math.sin(a)
    const twig = mesh(
      knot,
      new T.ConeGeometry(0.013, 0.063 + random() * 0.082, 5),
      i % 2 ? split : pale,
      x,
      0.31,
      z,
      1,
      1,
      0.468,
    )
    twig.rotation.set(0.254 * Math.sin(a), a, 0.188 * Math.cos(a))
  }
  // Fluted roots and shaded moss around the foot. Small, high contrast
  // growth around a smooth contact makes the climbable side legible.
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9 + 0.14
    const x = Math.cos(a),
      z = Math.sin(a)
    const r = 1.143 + 0.56 * random()
    limb(
      [
        [-1.89 + 0.389 * x, 2.68 + random() * 0.57, -2.449 + 0.352 * z],
        [-1.849 + 0.697 * x, 1.439, -2.483 + 0.653 * z],
        [-1.885 + 0.815 * x, 0.779, -2.431 + 0.794 * z],
        [-1.826 + 1.103 * x, 0.296, -2.417 + 1.068 * z],
        [-1.823 + x * r, 0.082, -2.425 + z * r],
        [-1.89 + x * (r + 0.648), -0.147, -2.39 + z * (r + 0.648)],
      ],
      [0.012, 0.086, 0.148, 0.218, 0.144, 0.033],
    )
    for (let j = 0; j < 8; j++) {
      const u = random()
      const l = 0.875 + 0.323 * u
      const r = 0.104 + 0.181 * random()
      const q = mesh(g, k.rock, j % 3 ? wet : burr, 0, 0, 0, 1, 1, 1)
      q.position.set(-1.852 + x * l, 0.836 - 0.488 * u, -2.42 + z * l)
      q.rotation.set(0.4 * random(), -a, 0.733 * random())
      q.scale.set(r * 1.33, r, r * 1.14)
    }
  }
  for (let i = 0; i < 14; i++) {
    const height = 0.438 + i * 0.177,
      x = -1.812 + 0.642 * Math.sin(i * 0.5),
      z = -2.466 + 0.656 * Math.cos(i * 0.5)
    if (i % 3 === 1) continue
    const shelf = group(g, x, height, z)
    shelf.rotation.set(0.082 * random(), i * 0.5, 0.177 * random())
    mesh(shelf, orb, split, 0, 0, 0.076, 0.317, 0.092, 0.286)
    mesh(shelf, orb, pale, 0, -0.013, 0.09, 0.327, 0.058, 0.287)
  }
  leaf.finish()
  landingBranch(k, wood, 238, -1.774, -2.371, g)
  landingBranch(k, wood, 5, -1.825, -2.432, g)
}

// Both views of the oak see both branches. In the surrounding woods,
// attach the lower one to a nearby tree of the same species. The last
// straight section is just wide enough for the bird's feet.
export function landingBranch(
  kit: Kit,
  bark: T.Material,
  id: number,
  x: number,
  z: number,
  root: T.Object3D = kit.scene,
) {
  const k = seeded(kit, id * 32747)
  const { random } = k
  const sprays = canopy(k, root)
  const { branch, yaw } = perches[id]!
  const point = new T.Vector3(...branch)
  point.y += (id === 5 ? 4 : 0) - 0.031
  const toward = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
  const across = new T.Vector3(toward.z, 0, -toward.x)
  const base = new T.Vector3(x, point.y + (id === 5 ? 0.274 : id === 238 ? 0.659 : 1.261), z)
  if (across.dot(base.clone().sub(point)) > 0) across.negate()
  const here = (a: T.Vector3, u: number, v: number, w: number) => {
    const p = a.clone().addScaledVector(toward, w).addScaledVector(across, u)
    p.y += v
    return p
  }
  const p1 = here(base.clone().lerp(point, 0.32), -0.163, -0.227, 0.317)
  const p2 = here(base.clone().lerp(point, 0.611), -0.291, -0.068, 0.227)
  const p3 = here(point, -0.413, 0.034, -0.009)
  const p4 = here(point, 0.524, 0.126, -0.082)
  const p5 = here(point, 0.865, 0.197, -0.263)
  const p6 = here(p2, 0.285, 0.328, -0.373)
  function spur(pts: T.Vector3[], sizes: number[], n = 8) {
    bough(
      root,
      bark,
      pts.map((p) => p.toArray()),
      sizes,
      n,
      n > 8 ? 3 : 1,
    )
  }
  const width = id === 5 ? 0.107 : id === 238 ? 0.186 : 0.242
  spur([base, p1, p2, p3, point, p4, p5], [width, width * 0.818, 0.086, 0.048, 0.031, 0.022, 0.009], 14)
  spur([p2, p6, here(p6, 0.051, 0.367, -0.283)], [0.061, 0.027, 0.008], 11)
  spur([p3, here(p3, -0.165, 0.149, 0.194), here(p3, -0.131, 0.244, 0.322)], [0.021, 0.01, 0.004])
  const clusters = [p5, p6, here(p6, 0.051, 0.367, -0.283), p1]
  for (const [index, from] of clusters.entries()) {
    const size = (index === 3 ? 1.217 : index === 0 ? 0.626 : 0.746) * (id === 5 ? 0.711 : 1)
    const count = index === 3 ? 13 : index === 2 ? 7 : 5
    for (let i = 0; i < count; i++) {
      const a = 2.398 * i + id * 0.056
      const u = Math.cos(a) * 0.531 + (index === 0 ? 0.623 : -0.561)
      const w = Math.sin(a) * 0.793 - 0.136
      const len = (0.571 + random() * 0.684) * size
      const to = here(from, u * len, (random() - 0.22) * len, w * len)
      const mid = from.clone().lerp(to, 0.546)
      mid.y -= 0.131 * len
      spur([from, mid, to], [0.022 * size, 0.013 * size, 0.003 * size])
      for (let j = 0; j < 7; j++) {
        const start = mid.clone().lerp(to, j * 0.162)
        const across = (j % 2 ? 0.617 : -0.617) * (0.447 + random())
        const w1 = u + across * w,
          w2 = w - across * u
        const tip = here(start, w1 * 0.53 * size, (random() - 0.32) * 0.61 * size, w2 * 0.53 * size)
        sprays.spray(
          start.toArray(),
          tip.toArray(),
          size * (0.187 + random() * 0.179),
          2.451 * random() - 0.19,
          1.257 + random() * 0.723,
        )
      }
    }
  }
  // A hanging spray above the dappled trail and a wind-bent fork at
  // the clearing. Leave the storm-damaged wood in the south bare.
  if (id === 87 || id === 32) {
    const direction = id === 87 ? 1 : -1
    const attach = id === 87 ? p3 : p2
    const fork = here(attach, -0.198, 0.136, direction * 0.32)
    const end = here(attach, -0.815, -0.081, direction * 0.623)
    spur(
      [attach, fork, here(attach, -0.467, 0.008, direction * 0.486), end],
      [0.027, 0.021, 0.013, 0.007],
      10,
    )
    for (let i = 0; i < 8; i++) {
      const node = fork.clone().lerp(end, i / 7)
      const tip = here(node, -0.13 - random() * 0.281, 0.27 - random() * 0.507, random() * 0.6 - 0.3)
      spur([node, tip], [0.01, 0.003])
      for (let j = 0; j < 6; j++) {
        const start = node.clone().lerp(tip, 0.39 + 0.117 * j)
        const edge = here(
          start,
          -0.119 - random() * 0.267,
          0.172 - random() * 0.336,
          (j % 2 ? 1 : -1) * random() * 0.337,
        )
        sprays.spray(
          start.toArray(),
          edge.toArray(),
          0.15 + random() * 0.099,
          random() * 1.956,
          1.567 + random() * 0.69,
        )
      }
    }
  }
  sprays.finish()
}
