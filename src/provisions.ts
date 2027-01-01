import { clearware } from './glass'
import * as T from 'three'
import { type Kit, bend, hoop, turn } from './craft'
import { tailor } from './wardrobe'

const pi = Math.PI,
  tau = 2 * pi

function water(k: Kit, p: T.Group) {
  const fluid = clearware(0.692, true)
  const fill = turn(
    p,
    fluid,
    0,
    0,
    0,
    [
      [0, 0.016],
      [0.056, 0.017],
      [0.076, 0.028],
      [0.078, 0.043],
      [0.078, 0.238],
      [0.076, 0.234],
      [0.068, 0.232],
      [0, 0.233],
    ],
    46,
  )
  fill.renderOrder = 1
  const ripple = k.mat(0x76cada).clone()
  ripple.transparent = true
  ripple.roughness = 0.047
  ripple.metalness = 0.321
  ripple.depthWrite = false
  ripple.color.setHex(0x76cada)
  ripple.opacity = 0.953
  hoop(p, ripple, 0, 0.233, 0, 0.075, 0.0018, 39).rotation.x = pi * 0.5
  for (let j = 0; j < 15; j++) {
    const t = j * 2.39,
      r = 0.0013 + (j % 4) * 0.0018
    const bubble = k.mesh(
      p,
      k.orb,
      ripple,
      0.071 * Math.cos(t),
      0.035 + 0.011 * j,
      0.071 * Math.sin(t),
      r,
      r * 1.124,
      r,
    )
    bubble.renderOrder = 2
  }
}

export function bottle(k: Kit, g: T.Group, open: boolean, full: boolean, quantity = false) {
  const { mat } = k
  if (full) water(k, g)
  const glass = clearware(quantity ? 0.117 : 0.218)
  const outline = clearware(0.473)
  const wall = turn(
    g,
    glass,
    0,
    0,
    0,
    [
      [0, 0.013],
      [0.052, 0.009],
      [0.071, 0.005],
      [0.076, 0.005],
      [0.083, 0.017],
      [0.086, 0.031],
      [0.086, 0.039],
      [0.085, 0.044],
      [0.085, 0.259],
      [0.084, 0.27],
      [0.081, 0.28],
      [0.075, 0.291],
      [0.046, 0.319],
      [0.032, 0.332],
      [0.026, 0.343],
      [0.024, 0.353],
      [0.025, 0.414],
      [0.027, 0.422],
      [0.032, 0.428],
      [0.032, 0.448],
      [0.028, 0.455],
      [0.019, 0.455],
      [0.018, 0.452],
      [0.018, 0.349],
      [0.022, 0.338],
      [0.043, 0.307],
      [0.07, 0.286],
      [0.078, 0.272],
      [0.079, 0.256],
      [0.079, 0.042],
      [0.076, 0.029],
      [0.074, 0.023],
      [0.058, 0.017],
      [0, 0.027],
    ],
    64,
  )
  wall.castShadow = false
  wall.renderOrder = 4
  for (const [y, r, w] of [
    [0.016, 0.078, 0.006],
    [0.043, 0.086, 0.002],
    [0.249, 0.086, 0.002],
    [0.344, 0.025, 0.002],
    [0.421, 0.027, 0.002],
    [0.45, 0.029, 0.003],
  ]) {
    const band = hoop(g, outline, 0, y, 0, r, w, 51)
    band.rotation.x = pi * 0.5
    band.renderOrder = 5
    band.castShadow = false
  }
  if (!open && !quantity) {
    const cork = mat(0xc08f5b, 'leather_white', 0.617)
    turn(
      g,
      cork,
      0,
      0,
      0,
      [
        [0, 0.421],
        [0.017, 0.424],
        [0.018, 0.455],
        [0.024, 0.456],
        [0.026, 0.46],
        [0.025, 0.484],
        [0.023, 0.49],
        [0.019, 0.491],
        [0, 0.491],
      ],
      32,
    )
    for (const y of [0.463, 0.482])
      hoop(g, mat(0x866040), 0, y, 0, y < 0.47 ? 0.0257 : 0.025, 0.00054, 31).rotation.x = pi * 0.5
  }
}

function loaf(k: Kit, g: T.Group, top: boolean) {
  const bread = k.mat(0xffe5b0, 'worn_plaster_wall', 0.412)
  const crust = k.mat(0xf6a568, 'bark_brown_02', 0.389)
  bread.normalScale.setScalar(0.379)
  const s = new T.Shape()
  s.moveTo(0.137, -0.068)
  s.quadraticCurveTo(0.141, -0.096, 0.108, -0.101)
  s.lineTo(-0.113, -0.099)
  s.quadraticCurveTo(-0.143, -0.102, -0.143, -0.078)
  s.lineTo(-0.14, 0.037)
  s.bezierCurveTo(-0.185, 0.073, -0.12, 0.122, -0.026, 0.114)
  s.bezierCurveTo(0.084, 0.124, 0.177, 0.098, 0.139, 0.042)
  s.closePath()
  const base = k.group(g, 0, top ? 0.087 : 0.009, 0)
  base.rotation.y = top ? -0.082 : 0.071
  const cut = new T.ExtrudeGeometry(s, {
    depth: 0.019,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 27,
  })
  k.mesh(base, cut, crust, 0, 0, 0, 1, 1, 1).rotation.x = -pi * 0.5
  const inner = new T.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelThickness: 0.005,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 21,
  })
  const slice = k.mesh(base, inner, bread, 0, -0.002, 0, 0.982, 1, 1)
  slice.rotation.x = -pi * 0.5
  const pts = inner.attributes.position
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i),
      y = pts.getY(i),
      z = pts.getZ(i)
    const curl = 0.0026 * Math.sin(27 * x + 5 * y) * Math.sin(42 * y - 2 * x)
    pts.setZ(i, z + curl)
  }
}

export function sandwich(k: Kit, g: T.Group) {
  const { mesh, mat, random, group, orb } = k
  loaf(k, g, false)
  const colors = [0xd83613, 0xed6129, 0x8b160e, 0x637222].map((c) => mat(c, 'leather_white').clone())
  colors.forEach((m) => (m.roughness = 0.248))
  const seed = mat(0xe5be72)
  for (let i = 0; i < 13; i++) {
    const t = (tau * i) / 13
    const slice = group(g, 0.112 * Math.cos(t), 0.056 + (i % 2) * 0.011, 0.088 * Math.sin(t))
    slice.rotation.set(pi * 0.5 + 0.246 * (random() - 0.5), 0.147 * Math.cos(t), random() * 7)
    const r = 0.034 + random() * 0.022
    const q = hoop(slice, colors[i % 4], 0, 0, 0, r, 0.011, 27)
    q.scale.set(1, random() * 0.412 + 0.583, 1.294)
    const point = q.geometry.attributes.position
    for (let j = 0; j < point.count; j++) {
      const x = point.getX(j),
        y = point.getY(j)
      const z = point.getZ(j)
      const f = 1 + 0.117 * Math.cos(4 * Math.atan2(x, y))
      point.setXYZ(j, x * f, y * f, z + 0.004 * Math.sin(y * 36 + x * 27))
    }
    q.geometry.computeVertexNormals()
    for (let j = 0; j < 4; j++) {
      const a = 1.47 * j
      mesh(
        slice,
        orb,
        seed,
        (r - 0.009) * Math.cos(a),
        (r - 0.009) * Math.sin(a),
        0.003,
        0.0031,
        0.0071,
        0.0091,
      )
    }
  }
  loaf(k, g, true)
}

export function garlic(k: Kit, g: T.Group) {
  const { mat, random, mesh, orb } = k
  const skin = mat(0xffe6d0, 'worn_plaster_wall', 0.31)
  const root = mat(0xae734d, 'hessian_380')
  const blush = mat(0xb36062, 'decrepit_wallpaper')
  const sections = [
    [0.004, 0.018, 0.02],
    [0.007, 0.041, 0.039],
    [0.015, 0.057, 0.051],
    [0.037, 0.071, 0.062, 0.005, 0.009],
    [0.066, 0.069, 0.057, 0.009, 0.017],
    [0.089, 0.054, 0.048, 0.017, 0.018],
    [0.118, 0.036, 0.03, 0.018, 0.011],
    [0.157, 0.018, 0.019, 0.022, -0.012],
    [0.178, 0.013, 0.014, 0.023, -0.024],
    [0.201, 0.005, 0.006, 0.018, -0.027],
  ]
  const clove = tailor(g, skin, sections, 0.0032, 47)
  clove.rotation.z = -0.677
  clove.position.set(-0.032, 0.029, 0.043)
  mesh(clove, orb, root, 0.007, 0.011, 0.004, 0.084, 0.02, 0.076)
  for (let i = 0; i < 34; i++) {
    const a = (tau * i) / 34,
      s = Math.sin(a),
      c = Math.cos(a)
    const steps = sections.map(([y, w, d, z = 0, x = 0]) => [x + s * w, y, z + c * d])
    bend(clove, i % 5 === 0 ? blush : skin, steps, 0.0005 + random() * 0.0011, 14, 5)
    if (i % 2) continue
    bend(
      clove,
      root,
      [
        [0.021 * s, 0.011, 0.021 * c],
        [0.026 * s, 0.003, 0.023 * c],
        [0.033 * s, -0.003, 0.031 * c],
      ],
      0.0013,
      6,
      4,
    )
  }
}
