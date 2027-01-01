import * as T from 'three'
import { type Kit, bend, eased, hoop, shaft, tiling, turn } from './craft'
import { brassLamp } from './equipment'
import { fillDecay } from './falloff'
import { metals } from './foundry'
import { lettering, layer } from './inscription'
import { cord } from './dome'
import type { Item } from './world'

const pi = Math.PI,
  tau = 2 * pi

function key(k: Kit, p: T.Group) {
  const { group, mat, mesh, orb } = k
  const iron = mat(0xedd68d, 'rust_coarse_01').clone()
  iron.roughness = 0.377
  const bright = mat(0xdfbe77).clone()
  bright.normalMap = iron.normalMap
  bright.normalScale.setScalar(0.128)
  bright.metalness = 0.63
  bright.roughness = 0.297
  const g = group(p, 0, 0.036, 0)
  g.rotation.set(-pi * 0.5, 0.12, -1.317)
  turn(
    g,
    iron,
    0,
    0,
    0,
    [
      [0.005, -0.213],
      [0.013, -0.211],
      [0.018, -0.201],
      [0.011, -0.181],
      [0.011, 0.057],
      [0.022, 0.079],
      [0.019, 0.092],
      [0, 0.119],
    ],
    16,
  )
  for (const h of [-0.18, -0.158, -0.072, -0.059, 0.035, 0.049, 0.072, 0.093]) {
    hoop(g, bright, 0, h, 0, h > 0.045 ? 0.019 : 0.014, 0.0041, 17).rotation.x = pi * 0.5
  }
  for (const [x, y, w, h] of [
    [0.022, -0.117, 0.039, 0.072],
    [0.047, -0.141, 0.031, 0.018],
    [0.057, -0.123, 0.018, 0.017],
    [0.052, -0.09, 0.031, 0.019],
  ])
    eased(g, iron, x, y, 0, w, h, 0.014, 0.002)
  hoop(g, bright, 0, 0.164, 0, 0.062, 0.012, 29)
  for (const d of [-1, 1]) {
    const bow = hoop(g, iron, d * 0.037, 0.158, 0, 0.032, 0.009)
    bow.scale.y = 1.339
    mesh(g, orb, bright, d * 0.066, 0.152, 0.004, 0.028, 0.029, 0.025)
    bend(
      g,
      iron,
      [
        [d * 0.032, 0.11, 0],
        [d * 0.024, 0.137, 0.006],
        [0, 0.149, 0.007],
        [d * 0.006, 0.178, 0],
      ],
      0.0051,
    )
  }
  hoop(g, iron, 0, 0.222, 0, 0.027, 0.007)
  hoop(g, bright, 0, 0.224, 0, 0.016, 0.004)
}

function pump(k: Kit, g: T.Group) {
  const { mat, box, group, mesh, cyl } = k
  const { copper, rust, rubber, steel } = metals(k)
  const enamel = mat(0xb83722, 'rusty_painted_metal')
  const oak = mat(0xcaa26a, 'dark_wood')
  const ivory = mat(0xf2cd82)
  turn(g, steel, 0, 0, 0, [
    [0, 0.013],
    [0.084, 0.013],
    [0.091, 0.032],
    [0.072, 0.049],
    [0.061, 0.054],
    [0.054, 0.089],
    [0, 0.091],
  ])
  turn(
    g,
    enamel,
    0,
    0,
    0,
    [
      [0.055, 0.046],
      [0.058, 0.064],
      [0.053, 0.091],
      [0.052, 0.519],
      [0.046, 0.566],
      [0, 0.579],
    ],
    32,
  )
  for (const d of [-1, 1]) {
    const foot = group(g, d * 0.113, 0.013, 0)
    eased(foot, steel, 0, 0, 0, 0.146, 0.019, 0.122, 0.009)
    for (let j = -3; j <= 3; j++) box(foot, rubber, 0.016 * j, 0.01, 0, 0.009, 0.008, 0.099)
    mesh(foot, cyl, copper, d * 0.043, 0.019, 0.051, 0.023, 0.009, 0.023)
  }
  for (const y of [0.061, 0.116, 0.388, 0.487, 0.517, 0.537, 0.561])
    hoop(g, y === 0.388 ? copper : steel, 0, y, 0, 0.053, 0.0043).rotation.x = pi * 0.5
  turn(
    g,
    copper,
    0,
    0,
    0,
    [
      [0.051, 0.527],
      [0.051, 0.56],
      [0.036, 0.572],
      [0.031, 0.587],
      [0.017, 0.597],
      [0.017, 0.736],
      [0, 0.736],
    ],
    24,
  )
  const knob = turn(
    g,
    oak,
    0,
    0.728,
    0,
    [
      [0, -0.189],
      [0.029, -0.177],
      [0.023, -0.151],
      [0.027, -0.066],
      [0.035, -0.028],
      [0.037, 0.036],
      [0.023, 0.078],
      [0.028, 0.17],
      [0.019, 0.185],
      [0, 0.186],
    ],
    24,
  )
  knob.rotation.z = pi * 0.5
  for (const x of [-0.175, -0.033, 0.035, 0.175])
    hoop(g, copper, x, 0.728, 0, 0.029, 0.005, 21).rotation.y = pi * 0.5
  bend(
    g,
    rubber,
    [
      [-0.066, 0.051, 0.011],
      [-0.178, 0.107, 0.079],
      [-0.247, 0.431, 0.031],
      [-0.12, 0.639, -0.031],
      [0.141, 0.604, -0.015],
      [0.253, 0.387, 0.153],
      [0.214, 0.149, 0.204],
      [0.155, 0.048, 0.157],
    ],
    0.014,
    44,
    10,
  )
  turn(
    g,
    rust,
    0.155,
    0.048,
    0.157,
    [
      [0.011, -0.044],
      [0.021, -0.041],
      [0.022, 0.004],
      [0.015, 0.013],
    ],
    12,
  )
  box(g, ivory, 0, 0.448, 0.05, 0.059, 0.041, 0.004)
  lettering(k, g, 'G.U.E.', 0, 0.448, 0.053, 0.057, 0.026, 'cut')
}

function shovel(k: Kit, g: T.Group) {
  const { mat, mesh, orb, group } = k
  const { steel, rust, copper } = metals(k)
  const hickory = mat(0xe2ae74, 'medieval_wood')
  const iron = mat(0xb8b09e, 'metal_plate_02').clone()
  iron.metalness = 0.617
  iron.roughness = 0.376
  const blade = new T.Shape()
  blade.moveTo(-0.127, 0.356)
  blade.lineTo(-0.154, 0.154)
  blade.quadraticCurveTo(-0.155, 0.074, 0, 0)
  blade.quadraticCurveTo(0.157, 0.077, 0.157, 0.156)
  blade.lineTo(0.135, 0.359)
  blade.bezierCurveTo(0.096, 0.375, 0.072, 0.348, 0.034, 0.354)
  blade.bezierCurveTo(0.01, 0.327, -0.052, 0.371, -0.127, 0.356)
  blade.closePath()
  const geo = new T.ExtrudeGeometry(blade, {
    curveSegments: 30,
    depth: 0.009,
    bevelSegments: 2,
    bevelSize: 0.005,
    bevelThickness: 0.003,
  })
  const pts = geo.attributes.position
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i),
      y = pts.getY(i)
    pts.setZ(i, pts.getZ(i) + x * x * 1.152 + 0.115 * (0.357 - y) ** 2)
  }
  geo.computeVertexNormals()
  mesh(g, geo, iron, 0, 0.006, 0, 1, 1, 1)
  turn(g, hickory, 0, 0, 0, [
    [0.023, 0.241],
    [0.027, 0.386],
    [0.019, 0.598],
    [0.016, 0.933],
    [0.021, 1.117],
    [0, 1.131],
  ])
  turn(
    g,
    rust,
    0,
    0,
    0,
    [
      [0, 0.146],
      [0.019, 0.236],
      [0.03, 0.346],
      [0.031, 0.457],
      [0.023, 0.471],
      [0, 0.477],
    ],
    14,
  )
  for (const d of [-1, 1]) {
    const wing = group(g, 0.088 * d, 0.36, 0.043)
    k.box(wing, steel, 0, 0, 0, 0.105, 0.021, 0.072).rotation.x = 0.09
    bend(
      g,
      steel,
      [
        [d * 0.012, 1.064, 0],
        [d * 0.016, 1.101, 0],
        [d * 0.075, 1.144, 0],
        [d * 0.091, 1.219, 0],
        [d * 0.089, 1.267, 0],
      ],
      0.013,
    )
    mesh(g, orb, copper, d * 0.089, 1.254, 0, 0.035, 0.043, 0.04)
  }
  for (const y of [0.288, 0.376, 0.431, 1.074, 1.11]) mesh(g, orb, copper, 0, y, 0.025, 0.012, 0.014, 0.012)
  shaft(k, g, hickory, [-0.099, 1.253, 0], [0.098, 1.253, 0], 0.043)
}

function tube(k: Kit, p: T.Group, open: boolean) {
  const { mat, mesh, group, box } = k
  const foil = mat(0xe5dbc2, 'leather_white')
  const red = mat(0xb43419, 'leather_white')
  const silver = mat(0xad9a75)
  const g = group(p, 0, 0.024, 0)
  const shell = new T.CylinderGeometry(0.055, 0.04, 0.231, 36, 18, true)
  const xyz = shell.attributes.position
  for (let i = 0; i < xyz.count; i++) {
    const x = xyz.getX(i),
      y = xyz.getY(i),
      z = xyz.getZ(i)
    const f = T.MathUtils.smoothstep(y, -0.119, -0.016)
    const ripple = 0.0015 * Math.sin(217 * y + 25 * x) * (1 - f)
    xyz.setXYZ(i, x * (1.53 - 0.52 * f), y, z * (0.049 + 0.934 * f) + ripple)
  }
  shell.computeVertexNormals()
  mesh(g, shell, foil, 0, 0.121, 0, 1, 1, 1)
  for (let j = 0; j < 4; j++) box(g, silver, 0, 0.003 + j * 0.004, 0, 0.127, 0.003, 0.009)
  turn(
    g,
    red,
    0,
    0,
    0,
    [
      [0.054, 0.23],
      [0.056, 0.237],
      [0.022, 0.261],
      [0.022, 0.297],
      [0.014, 0.297],
      [0.014, 0.273],
      [0, 0.269],
    ],
    26,
  )
  if (!open) {
    turn(g, red, 0, 0, 0, [
      [0, 0.262],
      [0.033, 0.262],
      [0.031, 0.309],
      [0.023, 0.315],
      [0, 0.315],
    ])
    for (let j = 0; j < 18; j++) {
      const a = (tau * j) / 18
      box(g, red, 0.032 * Math.cos(a), 0.286, 0.032 * Math.sin(a), 0.0036, 0.043, 0.004)
    }
  } else
    turn(g, silver, 0, 0, 0, [
      [0.022, 0.271],
      [0.023, 0.294],
      [0.016, 0.297],
      [0.015, 0.283],
    ])
  const print = layer(
    k,
    g,
    0,
    0.148,
    0.056,
    0.119,
    0.147,
    (ctx, w, h) => {
      ctx.fillStyle = '#71261c'
      ctx.textAlign = 'center'
      ctx.font = 'bold 41px Georgia'
      ctx.fillText('FROBOZZ', w * 0.5, h * 0.161, w * 0.91)
      ctx.font = 'bold 18px Georgia'
      ctx.fillText('MAGIC GUNK COMPANY', w * 0.5, h * 0.351, w * 0.86)
      ctx.fillStyle = '#244431'
      ctx.fillText('ALL-PURPOSE', w * 0.5, h * 0.55, w * 0.846)
      ctx.font = 'bold 52px Georgia'
      ctx.fillText('GUNK', w * 0.5, h * 0.811, w * 0.861)
    },
    0.172,
  )
  const label = new T.PlaneGeometry(0.119, 0.147, 27, 7)
  const v = label.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i) / 0.054,
      y = v.getY(i)
    const r = 0.0512 + y * 0.077
    v.setXYZ(i, Math.sin(x) * r, y, Math.cos(x) * r - 0.054)
  }
  label.computeVertexNormals()
  print.scale.setScalar(1)
  print.geometry.dispose()
  print.geometry = label
}

function coil(k: Kit, g: T.Group) {
  const hemp = k.mat(0xc49964, 'hessian_380', 0.44)
  const dark = k.mat(0x785331, 'hessian_380', 0.61)
  const pts = Array.from({ length: 147 }, (_, i) => {
    const t = i / 146,
      a = t * tau * 6.046
    const r = 0.184 + 0.056 * t + 0.009 * Math.sin(a)
    return [r * Math.cos(a), 0.028 + 0.213 * t + 0.004 * Math.sin(3 * a), r * Math.sin(a)]
  })
  pts.push(
    [0.21, 0.253, 0.178],
    [0.099, 0.211, 0.272],
    [0.04, 0.098, 0.285],
    [-0.081, 0.027, 0.341],
    [-0.296, 0.027, 0.312],
    [-0.453, 0.032, 0.14],
  )
  cord(g, hemp, pts, 0.023, 62)
  for (let j = 0; j < 6; j++) {
    const x = -0.243 + 0.009 * j
    bend(
      g,
      j % 3 ? dark : hemp,
      [
        [x + 0.132, 0.026, 0],
        [x + 0.133, 0.187, 0],
        [x + 0.096, 0.257, 0],
        [x - 0.024, 0.261, 0],
        [x - 0.044, 0.224, 0],
        [x - 0.023, 0.052, 0],
        [x + 0.064, 0.006, 0],
        [x + 0.131, 0.023, 0],
      ].map(([a, b]) => [a, b, (j - 3) * 0.016]),
      0.009,
      29,
    )
  }
}

function splitTimber(k: Kit, g: T.Group) {
  const { mat, box, mesh, cyl, random } = k
  const beam = tiling(mat(0xd1a175, 'weathered_planks'), 1.882, 1.232)
  const iron = mat(0x897d68, 'rust_coarse_01')
  const rough = mat(0xb4906a, 'medieval_wood')
  eased(g, rough, 0, 0.091, 0, 1.399, 0.19, 0.182, 0.011)
  for (const x of [-0.596, 0.454]) {
    box(g, iron, x, 0.092, 0, 0.071, 0.204, 0.198)
    for (const z of [-0.052, 0.051]) mesh(g, cyl, iron, x, 0.199, z, 0.016, 0.018, 0.016)
  }
  for (let j = 0; j < 24; j++) {
    const shard = mesh(
      g,
      new T.ConeGeometry(0.019, 0.273 * random() + 0.073, 4),
      rough,
      0.727,
      random() * 0.154 + 0.003,
      random() * 0.144 - 0.072,
      1,
      1,
      1,
    )
    shard.rotation.z = -pi * 0.5 + random() * 0.178
  }
  box(g, beam, 0.72, 0.066, 0.019, 0.097, 0.081, 0.122).rotation.z = 0.113
  g.rotation.y = 0.628
}

export function tool(k: Kit, p: T.Group, o: Item, inspecting: boolean) {
  switch (o.id) {
    case 96:
      key(k, p)
      break
    case 109:
      pump(k, p)
      break
    case 132:
      shovel(k, p)
      if (!inspecting) {
        p.rotation.set(-1.492, 0.991, -0.081, 'YXZ')
        p.position.y = (k.scene.userData.ground?.(p.position.x, p.position.z) ?? 0) + 0.071
      }
      break
    case 195:
      tube(k, p, o.open)
      break
    case 136: {
      const m = k.mat(0xbd986b, 'leather_white')
      m.roughness = 0.244
      turn(p, m, 0, 0, 0, [
        [0, 0.002],
        [0.082, 0.002],
        [0.104, 0.011],
        [0.092, 0.034],
        [0.058, 0.054],
        [0.029, 0.061],
        [0.021, 0.082],
        [0.014, 0.063],
        [0, 0.071],
      ])
      break
    }
    case 58:
      coil(k, p)
      break
    case 181:
      splitTimber(k, p)
      break
    case 91:
    case 146:
    case 163: {
      const lamp = k.group(p, 0, 0.042, 0)
      lamp.scale.setScalar(2.12)
      const on = o.id === 146 && o.lit
      brassLamp(lamp, on, o.id !== 146, o.id === 163)
      if (on && !inspecting) {
        const field = k.lightField
        const power = field.outdoors ? 0.118 : field.room === 27 || field.room === 75 ? 1.206 : 6.823
        const bulb = new T.PointLight(0xffc78a, power, 9, fillDecay)
        bulb.userData.portable = true
        bulb.position.y = 0.082
        lamp.add(bulb)
        // The near plane clears the glass globe and support wires. Use one
        // static cube for all directions until something in the room moves.
        bulb.castShadow = !field.outdoors
        bulb.shadow.mapSize.setScalar(k.scene.userData.economy ? 192 : 448)
        bulb.shadow.camera.near = 0.167
        bulb.shadow.normalBias = 0.014
        bulb.shadow.bias = -0.00026
        bulb.shadow.radius = 1.54
        bulb.shadow.autoUpdate = false
        bulb.shadow.needsUpdate = true
        field.placedLamp = bulb
      }
      if (o.id === 163) {
        lamp.rotation.z = -1.237
        lamp.position.y = 0.147
        for (let j = 0; j < 8; j++) {
          const piece = k.mesh(
            p,
            k.rock,
            k.mat(0x8c9d91),
            0.476 * k.random() - 0.14,
            0.019,
            0.413 * k.random() - 0.252,
            0.051,
            0.019,
            0.077,
          )
          piece.rotation.y = k.random() * tau
        }
      }
      break
    }
    default:
      return false
  }
  return true
}
