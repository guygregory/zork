import * as T from 'three'
import { type Kit, seeded, localLight, eased, hoop, shaft, painting, tiling, turn } from './craft'
import { gravel } from './geology'
import { tableware } from './scullery'
import { rockingHorse } from './rocking'

const pi = Math.PI,
  tau = pi * 2

// The upstairs and downstairs rooms use the same dimensions for the cut in
// the floor. Use separate slabs, leaving an actual gap around the staircase.
export function opening(k: Kit, m: T.Material, up: boolean) {
  const { box, scene } = k
  const y = up ? -0.11 : 4.16,
    h = up ? 0.22 : 0.24
  const x = up ? -3.2 : -4.035,
    z = up ? 1.31 : 3.704
  const w = 0.876,
    d = 1.711
  for (const dir of [-1, 1]) {
    const outer = dir * 6.182
    const side = x + dir * w,
      end = z + dir * d
    box(scene, m, (side + outer) * 0.5, y, 0, Math.abs(outer - side), h, 12.364)
    box(scene, m, x, y, (end + outer) * 0.5, w * 2, h, Math.abs(outer - end))
  }
}

// Fine silk strung from three points. Partial arcs gather around a load-
// bearing thread. Gaps break the regularity of a newly spun web.
export function filaments(kit: Kit, corners: number[][][], density = 0.082) {
  const { scene, random } = seeded(kit, 153)
  const positions: number[] = [],
    tints: number[] = []
  const a = new T.Vector3(),
    b = new T.Vector3()
  function thread(from: T.Vector3, to: T.Vector3, sag: number) {
    const shade = 0.411 + 0.649 * random()
    const n = Math.ceil(from.distanceTo(to) * 18) + 1
    a.copy(from)
    for (let i = 1; i <= n; i++) {
      const u = i / n
      b.copy(from).lerp(to, u)
      b.y -= sag * u * (1 - u)
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z)
      tints.push(shade * 0.963, shade, shade, shade * 0.963, shade, shade)
      a.copy(b)
    }
  }
  for (const [x, y, z] of corners) {
    const origin = new T.Vector3(...x),
      one = new T.Vector3(...y),
      two = new T.Vector3(...z)
    const ribs = []
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      const end = one.clone().lerp(two, t)
      end.lerp(origin, t * (1 - t) * (0.947 + 0.283 * random()))
      ribs.push(end)
      thread(origin, end, 0.022 + random() * 0.019)
    }
    for (let i = 1; i <= 11; i++) {
      const r = i / 11
      for (let j = 0; j < 14; j++) {
        if (random() > 0.791 && i < 11) continue
        const first = origin.clone().lerp(ribs[j], r)
        const next = origin.clone().lerp(ribs[j + 1], r)
        first.y -= 0.035 * r * (1 - r)
        next.y -= 0.035 * r * (1 - r)
        thread(first, next, 0.017 + 0.023 * random())
      }
    }
    for (let j = 0; j < 4; j++) {
      const end = ribs[3 + j * 2]
      thread(end, end.clone().add(new T.Vector3(random() * 0.086, -0.472 * random(), -0.027)), 0.041)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const material = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: density,
    depthWrite: false,
  })
  const lines = new T.LineSegments(geometry, material)
  lines.userData.noBake = true
  scene.add(lines)
}

function reading(k: Kit, p: T.Group | T.Scene, x: number, y: number, z: number, n: number) {
  for (let j = 0; j < n; j++) {
    const book = k.place(
      p,
      'book_encyclopedia_set_01',
      x + 0.143,
      y + 0.019 + j * 0.034,
      z,
      0.301,
      0,
      'y',
      3 + j,
    )
    book.rotation.set(0, 0.29 * Math.cos(j * 1.91), pi * 0.5, 'YXZ')
  }
}
export function loftKeepsakes(kit: Kit) {
  const k = seeded(kit, 745)
  rockingHorse(k)
  const { scene, box, mat, mesh, cyl, random, group, place, block } = k
  const linen = mat(0xbdad8a, 'hessian_380', 0.3)
  const pine = mat(0xd2b899, 'weathered_planks')
  const rust = mat(0x72503c, 'rust_coarse_01')
  // A crate of old mouldings and two dusty portraits turned to the wall.
  const stack = group(scene, 1.147, 0, -4.603)
  stack.rotation.y = -0.317
  place(stack, 'wooden_crate_02', 0, 0, -0.218, 0.724, 0.047)
  const framed = painting(k, stack, -0.033, 0.819, 0.456, 0.923, 1.319, 10830)
  framed.rotation.set(-0.221, 0.31, 0.077)
  const oval = painting(k, stack, -0.711, 0.644, 0.481, 0.617, 0.847, 10784)
  oval.rotation.set(-0.347, 0.182, -0.179)
  block(1.047, -4.517, 1.917, 1.408)
  for (let j = 0; j < 13; j++) {
    const x = 3.922 + random() * 1.15
    const plank = box(scene, pine, x, 0.677, -1.32 + j * 0.087, 0.19, 1.517 + random() * 0.38, 0.061)
    plank.rotation.set(0.027, -0.078, -0.43 - random() * 0.319)
    mesh(scene, cyl, rust, x, 0.215, -1.265 + j * 0.087, 0.032, 0.059, 0.032).rotation.x = pi * 0.5
  }
  // Draw a quiet light patch onto the rope and knife without adding
  // a non-story lamp. It falls through the same holes as the sky beam.
  localLight(scene, -1.216, 3.193, -1.874, 0xc4ddff, 6.321, 5.38)
  const old = group(scene, -2.289, 0.001, -3.764)
  old.rotation.y = 0.397
  place(old, 'book_encyclopedia_set_01', -0.16, 0.017, 0.128, 0.313, pi - 0.34)
  reading(k, scene, -0.012, 0.897, -2.218, 4)
  // Folded linens over a little pine packing chest.
  const parcel = group(scene, 2.784, 0, 3.716)
  parcel.rotation.y = 0.217
  box(parcel, pine, 0, 0.363, 0, 1.216, 0.726, 0.861)
  eased(parcel, pine, 0, 0.739, 0, 1.274, 0.081, 0.905, 0.014)
  for (const d of [-1, 1]) {
    box(parcel, rust, d * 0.493, 0.374, 0, 0.086, 0.761, 0.884)
    box(parcel, rust, d * 0.493, 0.782, 0, 0.086, 0.016, 0.918)
  }
  for (let i = 0; i < 4; i++) {
    const fold = eased(
      parcel,
      linen,
      0.147 + random() * 0.097,
      0.831 + 0.089 * i,
      -0.079,
      0.74,
      0.118,
      0.517,
      0.05,
    )
    fold.rotation.y = random() * 0.113
  }
  block(2.803, 3.774, 1.294, 0.975)
  for (let j = 0; j < 127; j++) {
    const a = random() * tau,
      r = 1.7 * random()
    const x = -2.627 + r * Math.cos(a),
      z = -1.394 + r * Math.sin(a)
    if (z > -0.434 && x < -2.233) continue
    const size = 0.021 + random() ** 3 * 0.093
    mesh(scene, gravel[j % 3], pine, x, 0.012, z, size * 0.43, size * 0.289, size).rotation.y = a
  }
  filaments(k, [
    [
      [-3.698, 2.624, -1.639],
      [-2.49, 3.51, -1.638],
      [-3.695, 1.44, -1.651],
    ],
    [
      [3.631, 2.578, -1.642],
      [2.338, 3.552, -1.642],
      [3.638, 1.366, -1.625],
    ],
    [
      [-0.711, 3.779, -5.381],
      [0.799, 3.777, -5.379],
      [-0.676, 2.12, -5.391],
    ],
    [
      [-3.653, 2.558, 1.949],
      [-2.461, 3.54, 1.947],
      [-3.683, 1.798, 1.951],
    ],
  ])
}

export function drawingRoom(kit: Kit) {
  const k = seeded(kit, 6154)
  const { group, box, mesh, cyl, mat, place, scene, block } = k
  const brass = mat(0xbf8739),
    coal = mat(0x211c17)
  const walnut = mat(0xb5875e, 'dark_wood')
  const small = group(scene, 3.97, 0, -1.374)
  turn(small, walnut, 0, 0, 0, [
    [0, 0],
    [0.361, 0],
    [0.363, 0.041],
    [0.313, 0.089],
    [0.082, 0.171],
    [0.063, 0.465],
    [0.151, 0.573],
    [0.138, 0.609],
    [0.401, 0.636],
    [0.418, 0.69],
    [0, 0.691],
  ])
  reading(k, small, -0.023, 0.696, -0.083, 3)
  tableware(k, small, -0.218, 0.698, 0.186, 1)
  block(3.97, -1.374, 0.738, 0.718)
  const stool = group(scene, -3.871, 0, 3.819)
  stool.rotation.y = -0.318
  for (const s of [-1, 1])
    for (const d of [-1, 1])
      turn(stool, walnut, s * 0.297, 0, d * 0.193, [
        [0.054, 0],
        [0.068, 0.02],
        [0.032, 0.138],
        [0.042, 0.171],
        [0.049, 0.309],
      ])
  eased(stool, mat(0xb37e59, 'brown_leather'), 0, 0.377, 0, 0.791, 0.197, 0.603, 0.086)
  block(-3.871, 3.819, 0.882, 0.733)
  const mantelshelf = group(scene, 0.0, 1.599, 4.324)
  mantelshelf.rotation.y = pi
  for (const d of [-1, 1]) {
    const g = group(mantelshelf, d * 1.237, 0, 0)
    turn(g, brass, 0, 0, 0, [
      [0, 0],
      [0.104, 0],
      [0.127, 0.031],
      [0.062, 0.072],
      [0.047, 0.164],
      [0.069, 0.241],
      [0.046, 0.318],
      [0.073, 0.349],
      [0.084, 0.387],
      [0, 0.387],
    ])
    mesh(g, cyl, mat(0xdacaa9), 0, 0.472, 0, 0.083, 0.207, 0.083)
    mesh(g, cyl, coal, 0, 0.589, 0, 0.006, 0.036, 0.006)
    hoop(g, brass, 0, 0.355, 0, 0.093, 0.008).rotation.x = pi * 0.5
  }
  // Sword brackets on the wall remain visible when the blade is taken.
  for (const x of [-0.317, 0.226]) {
    const g = group(scene, x, 2.836, -5.52)
    box(g, walnut, 0, 0, 0, 0.127, 0.357, 0.121)
    shaft(k, g, brass, [0, -0.071, 0], [0, -0.071, 0.21], 0.022)
    mesh(g, cyl, brass, 0, -0.03, 0.211, 0.032, 0.114, 0.032)
  }
  place(scene, 'book_encyclopedia_set_01', -3.61, 0.0, -4.329, 0.314, pi + 0.191)
  reading(k, scene, -3.192, 0.0, -4.186, 4)
  localLight(scene, 0.678, 3.146, -3.932, 0xffc777, 2.232, 3.13)
  localLight(scene, -3.843, 3.212, 0.381, 0xffd9a1, 4.171, 3.297)
}
