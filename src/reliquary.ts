import * as T from 'three'
import { type Kit, bend, eased, hoop, localLight, turn } from './craft'
import { handLight } from './equipment'
import { flame, firelight } from './combustion'
import { inscription, layer } from './inscription'
import type { Item } from './world'
const pi = Math.PI,
  tau = 2 * pi

// The book in the original is already open. Both illuminated leaves are
// curved meshes. Page 569 carries the actual text of Commandment 12592.
function lectionary(k: Kit, p: T.Group) {
  const { group, box, mesh, orb, mat } = k
  const binding = mat(0x151616, 'leather_white')
  const brass = mat(0xbf8739)
  const edge = mat(0xb99258, 'decrepit_wallpaper')
  const deep = mat(0x361714)
  const parchment = mat(0xe2c58e, 'worn_plaster_wall')
  eased(p, binding, 0, 0.063, 0, 0.082, 0.118, 0.49, 0.033)
  for (const side of [-1, 1]) {
    const book = group(p, side * 0.168, 0.016, 0)
    eased(book, binding, 0, 0, 0, 0.337, 0.032, 0.491, 0.013)
    for (const i of [-1, 1]) {
      box(book, brass, 0.142 * side, 0.011, 0.218 * i, 0.049, 0.019, 0.051)
      mesh(book, orb, brass, 0.143 * side, 0.021, 0.221 * i, 0.016, 0.011, 0.016)
    }
    for (let i = 0; i < 13; i++)
      box(
        book,
        i % 4 === 0 ? parchment : edge,
        0,
        0.021 + 0.005 * i,
        0.001 * side,
        0.298 + 0.007 * Math.sin(i * 31),
        0.0051,
        0.441 + 0.003 * Math.cos(i * 59),
      )
    const page = layer(
      k,
      book,
      0,
      0.087,
      0,
      0.321,
      0.449,
      (ctx, w, h) => {
        ctx.fillStyle = '#efd4a0'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#954322'
        ctx.lineWidth = 1.64
        ctx.strokeRect(w * 0.079, h * 0.053, w * 0.842, h * 0.893)
        ctx.lineWidth = 0.91
        ctx.strokeRect(w * 0.1, h * 0.065, w * 0.8, h * 0.871)
        ctx.textAlign = 'center'
        ctx.font = 'bold 11px Georgia,serif'
        ctx.fillStyle = '#792218'
        ctx.fillText(String(side === 1 ? 569 : 568), w * 0.5, h * 0.912)
        if (side === 1) {
          const passage = [
            'Oh ye who go about saying unto each:',
            '“Hello sailor”:',
            'Dost thou know the magnitude of',
            'thy sin before the gods?',
            'Yea, verily, thou shalt be ground',
            'between two stones.',
            'Shall the angry gods cast thy body',
            'into the whirlpool?',
            'Surely, thy eye shall be put out',
            'with a sharp stick!',
            'Even unto the ends of the earth',
            'shalt thou wander and',
            'Unto the land of the dead shalt',
            'thou be sent at last.',
            'Surely thou shalt repent of thy cunning.',
          ]
          ctx.fillText('Commandment  #12592', w * 0.5, h * 0.147, w * 0.72)
          ctx.font = '9px Georgia,serif'
          ctx.fillStyle = '#422418'
          passage.forEach((line, i) => ctx.fillText(line, w * 0.5, h * (0.204 + i * 0.045), w * 0.746))
        } else {
          ctx.translate(w * 0.5, h * 0.47)
          ctx.strokeStyle = '#665329'
          for (let i = 0; i < 16; i++) {
            ctx.beginPath()
            ctx.ellipse(34, 0, 52, 13, 0, 0, tau)
            ctx.stroke()
            ctx.rotate(pi / 8)
          }
          ctx.fillStyle = '#a8341c'
          ctx.beginPath()
          ctx.arc(0, 0, 19, 0, tau)
          ctx.fill()
          ctx.font = 'bold 23px Georgia'
          ctx.fillStyle = '#ecd6a3'
          ctx.fillText('Z', 0, 8)
        }
      },
      0.01,
    )
    const geometry = new T.PlaneGeometry(1, 1, 22, 4)
    const pts = geometry.attributes.position
    for (let i = 0; i < pts.count; i++) {
      const x = pts.getX(i)
      pts.setZ(i, 0.002 + 0.034 * Math.sin((x + 0.5) * pi) * (0.89 - 0.63 * x * side))
    }
    geometry.computeVertexNormals()
    page.geometry.dispose()
    page.geometry = geometry
    page.rotation.x = -pi * 0.5
    const sheet = page.material as T.MeshStandardMaterial
    sheet.transparent = false
    sheet.depthWrite = true
  }
  bend(
    p,
    deep,
    [
      [0.003, 0.104, -0.212],
      [0.008, 0.097, 0.093],
      [0.011, 0.099, 0.212],
      [0.018, 0.02, 0.258],
      [0.019, 0.006, 0.339],
    ],
    0.006,
  )
}

function wax(k: Kit, p: T.Group, lit: boolean, onAltar: boolean) {
  const { mat, group, mesh, orb } = k
  const material = mat(0xffe1a4, 'worn_plaster_wall')
  const wick = mat(0x1a100a)
  const metal = mat(0xbf8739)
  for (const d of [-1, 1]) {
    const candle = group(p, d * (onAltar ? 1.257 : 0.122), 0, 0)
    const h = 0.473 + d * 0.043
    turn(
      candle,
      metal,
      0,
      0,
      0,
      [
        [0, 0.002],
        [0.111, 0.002],
        [0.115, 0.018],
        [0.11, 0.032],
        [0.081, 0.044],
        [0.056, 0.073],
        [0.047, 0.089],
        [0.059, 0.139],
        [0.076, 0.158],
        [0.101, 0.169],
        [0.094, 0.183],
        [0, 0.17],
      ],
      32,
    )
    turn(
      candle,
      material,
      0,
      0,
      0,
      [
        [0, 0.17],
        [0.052, 0.169],
        [0.055, 0.194],
        [0.054, h],
        [0.042, h + 0.003],
        [0.031, h - 0.009],
        [0, h - 0.017],
      ],
      28,
    )
    for (let i = 0; i < 17; i++) {
      const a = (i * tau) / 17,
        l = 0.014 + 0.053 * (1 + Math.cos(9 * i + 0.61 * d))
      mesh(candle, orb, material, 0.052 * Math.sin(a), h - l * 0.48, 0.052 * Math.cos(a), 0.013, l, 0.013)
    }
    bend(
      candle,
      wick,
      [
        [0, h - 0.014, 0],
        [0.004, h + 0.017, 0],
        [0, h + 0.031, 0],
      ],
      0.0031,
      5,
    )
    if (lit) {
      flame(candle, 0, h + 0.009, 0, 0.085, 0.121, d * 0.791, 'taper')
      const glow = localLight(candle, 0, h + 0.079, 0, 0xff992e, 1.819, 3.7)
      glow.userData.portable = true
      firelight(k.scene, glow, 0.42, d * 0.791)
    }
  }
}

function chalice(k: Kit, p: T.Group) {
  const { mat, mesh, orb } = k
  const silver = mat(0xe1e6eb).clone(),
    gold = mat(0xbf8739)
  silver.roughness = 0.186
  silver.metalness = 0.794
  const tarnish = mat(0x5e5547, 'rust_coarse_01')
  const ruby = mat(0x901525)
  turn(
    p,
    silver,
    0,
    0,
    0,
    [
      [0, 0],
      [0.126, 0.003],
      [0.128, 0.018],
      [0.117, 0.026],
      [0.091, 0.029],
      [0.086, 0.045],
      [0.064, 0.058],
      [0.033, 0.083],
      [0.018, 0.121],
      [0.021, 0.166],
      [0.045, 0.183],
      [0.047, 0.201],
      [0.029, 0.219],
      [0.021, 0.231],
      [0.035, 0.256],
      [0.076, 0.269],
      [0.103, 0.294],
      [0.128, 0.329],
      [0.146, 0.384],
      [0.157, 0.466],
      [0.164, 0.499],
      [0.157, 0.497],
      [0.126, 0.361],
      [0.082, 0.293],
      [0.027, 0.281],
      [0, 0.289],
    ],
    52,
  )
  for (const [y, r] of [
    [0.017, 0.125],
    [0.039, 0.091],
    [0.192, 0.047],
    [0.273, 0.081],
    [0.382, 0.146],
    [0.465, 0.158],
    [0.489, 0.162],
  ])
    hoop(p, gold, 0, y, 0, r, 0.0044, 46).rotation.x = pi * 0.5
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28,
      b = a + pi / 28
    const x = Math.sin(a),
      z = Math.cos(a)
    bend(
      p,
      silver,
      [
        [0.078 * x, 0.269, 0.078 * z],
        [0.128 * x, 0.315, 0.128 * z],
        [0.148 * Math.sin(b), 0.378, 0.148 * Math.cos(b)],
      ],
      0.0042,
      8,
      5,
    )
    for (const d of [-1, 1])
      bend(
        p,
        tarnish,
        [
          [0.148 * x, 0.392, 0.148 * z],
          [0.154 * Math.sin(a + 0.109 * d), 0.427, 0.154 * Math.cos(a + 0.109 * d)],
          [0.157 * x, 0.459, 0.157 * z],
        ],
        0.0023,
        6,
        4,
      )
    if (i % 2 === 0) mesh(p, orb, i % 4 === 0 ? ruby : gold, 0.158 * x, 0.423, 0.158 * z, 0.019, 0.027, 0.019)
  }
}

function sceptre(k: Kit, g: T.Group) {
  const { mat, mesh, orb } = k
  const colors = [0x9e1b1b, 0xd36821, 0xfcaf28, 0x1a8554, 0x206898, 0x4a3672, 0x972969].map((c) => {
    const enamel = mat(c).clone()
    enamel.roughness = 0.242
    enamel.metalness = 0.267
    return enamel
  })
  const gold = mat(0xbf8739)
  turn(
    g,
    gold,
    0,
    0,
    0,
    [
      [0, 0],
      [0.027, 0.139],
      [0.016, 0.177],
      [0.021, 0.217],
      [0.018, 0.584],
      [0.038, 0.643],
      [0.021, 0.663],
      [0, 0.672],
    ],
    16,
  )
  for (let i = 0; i < 26; i++)
    hoop(g, i % 3 ? gold : colors[i % 7], 0, 0.218 + i * 0.013, 0, 0.02, 0.0045, 18).rotation.x = pi * 0.5
  for (let i = 0; i < 7; i++) {
    const a = (pi * i) / 6,
      x = 0.129 * Math.cos(a),
      y = 0.639 + 0.129 * Math.sin(a)
    mesh(g, orb, colors[i], x, y, 0, 0.056, 0.056, 0.035)
    hoop(g, gold, x, y, 0, 0.029, 0.0054, 18)
    for (const d of [-1, 1]) {
      const q = bend(
        g,
        gold,
        [
          [0, 0.576, 0],
          [x * 0.716, y * 0.74 + 0.151, d * 0.023],
          [x, y, 0],
        ],
        0.006,
        9,
        5,
      )
      q.castShadow = false
    }
  }
  mesh(g, orb, gold, 0, 0.669, 0, 0.063, 0.091, 0.071)
  mesh(g, orb, colors[4], 0, 0.684, 0.03, 0.046, 0.042, 0.022)
}

// Lid of the gilded coffin. The mask and crossed crooks are independent
// reliefs, anchored to the hinge and readable from above or when it opens.
function deathMask(k: Kit, g: T.Group, gold: T.Material, blue: T.Material) {
  const { mesh, orb, mat, box } = k
  const eye = mat(0x191d1f),
    ivory = mat(0xede0ba)
  mesh(g, orb, gold, 0, 0.036, 0, 0.447, 0.543, 0.278)
  mesh(g, orb, gold, 0, -0.043, 0.039, 0.307, 0.383, 0.263)
  for (const d of [-1, 1]) {
    const wing = mesh(g, orb, blue, d * 0.197, 0.017, -0.019, 0.133, 0.51, 0.197)
    wing.rotation.z = d * 0.24
    for (let i = 0; i < 10; i++) {
      const y = i * 0.046 - 0.202,
        x = (0.202 - y * 0.244) * d
      mesh(g, orb, gold, x, y, 0.034, 0.121, 0.026, 0.094)
    }
    const x = 0.063 * d
    mesh(g, orb, ivory, x, 0.018, 0.158, 0.087, 0.031, 0.019)
    mesh(g, orb, eye, x, 0.017, 0.168, 0.021, 0.022, 0.009)
    for (const y of [0.027, 0.067]) {
      bend(
        g,
        eye,
        [
          [x * 0.37, y - 0.011, 0.168],
          [x, y, 0.168],
          [x * 1.62, y - 0.004, 0.146],
          [x * 2.1, y + 0.003, 0.134],
        ],
        0.0051,
        8,
      )
    }
    bend(
      g,
      eye,
      [
        [x * 0.39, 0.009, 0.169],
        [x, -0.001, 0.167],
        [x * 1.68, 0.015, 0.146],
      ],
      0.0034,
      8,
    )
    hoop(g, gold, d * 0.162, -0.062, 0.119, 0.025, 0.006)
  }
  mesh(g, orb, gold, 0, -0.019, 0.172, 0.036, 0.104, 0.046)
  mesh(g, orb, gold, 0, -0.068, 0.17, 0.056, 0.027, 0.05)
  bend(
    g,
    eye,
    [
      [-0.046, -0.106, 0.151],
      [0, -0.102, 0.162],
      [0.046, -0.106, 0.151],
    ],
    0.0041,
  )
  for (let i = 0; i < 9; i++) box(g, i % 2 ? blue : gold, 0, -0.162 - i * 0.014, 0.134, 0.083, 0.015, 0.056)
  for (let i = 0; i < 4; i++) {
    const y = 0.106 + i * 0.026
    bend(
      g,
      i % 2 ? blue : gold,
      [
        [-0.188, y - 0.015, 0.047],
        [-0.121, y, 0.101],
        [0, y + 0.011, 0.141],
        [0.121, y, 0.101],
        [0.188, y - 0.015, 0.047],
      ],
      0.014,
      18,
    )
  }
  mesh(g, orb, gold, 0, 0.163, 0.158, 0.047, 0.139, 0.038)
}

function coffin(k: Kit, g: T.Group, open: boolean) {
  const { box, group, mat, mesh, orb } = k
  const gold = mat(0xbf8739)
  const metal = mat(0xe8af55).clone()
  metal.metalness = 0.684
  metal.roughness = 0.292
  const blue = mat(0x14395a, 'leather_white')
  const turquoise = mat(0x148583)
  const burgundy = mat(0x8d2b20)
  const inlay = [metal, blue, turquoise, burgundy]
  const lining = mat(0x391723, 'quatrefoil_jacquard_fabric')
  eased(g, gold, 0, 0.053, 0, 2.218, 0.104, 0.885, 0.035)
  eased(g, lining, 0, 0.127, 0, 2.049, 0.146, 0.733, 0.051)
  for (const d of [-1, 1]) {
    eased(g, metal, 0, 0.244, d * 0.396, 2.129, 0.364, 0.06, 0.014)
    eased(g, metal, d * 1.045, 0.249, 0, 0.065, 0.363, 0.787, 0.019)
    for (const y of [0.109, 0.174, 0.349, 0.394]) {
      box(g, y === 0.349 ? blue : gold, 0, y, d * 0.431, 2.143, 0.026, 0.033)
      box(g, y === 0.349 ? blue : gold, d * 1.086, y, 0, 0.029, 0.026, 0.858)
    }
    const stripe = group(g, 0, 0.261, d * 0.428)
    if (d === -1) stripe.rotation.y = pi
    inscription(k, stripe, 0, 0, 0, 2.012, 0.154, 'tomb')
    for (let i = -17; i <= 17; i++) {
      box(g, inlay[(i + 19) % 4], i * 0.06, 0.141, d * 0.427, 0.057, 0.046, 0.014)
      box(g, inlay[(i + 21) % 4], i * 0.06, 0.372, d * 0.427, 0.057, 0.023, 0.014)
    }
  }
  const top = group(g, 0, 0.432, -0.431)
  top.userData = { hinge: 'x', angle: -1.862 }
  top.rotation.x = open ? -1.862 : 0
  const face = group(top, 0, 0, 0.431)
  eased(face, gold, 0, 0.027, 0, 2.194, 0.081, 0.891, 0.021)
  eased(face, metal, 0, 0.076, 0, 2.144, 0.047, 0.829, 0.024)
  const mask = group(face, -0.694, 0.127, 0)
  mask.rotation.set(-pi * 0.5, 0, pi * 0.5)
  deathMask(k, mask, metal, blue)
  for (const d of [-1, 1]) {
    for (let i = -21; i <= 21; i++)
      box(face, inlay[(Math.abs(i) + 1) % 4], i * 0.047, 0.104, d * 0.363, 0.044, 0.017, 0.061)
    bend(
      face,
      blue,
      [
        [-0.821, 0.111, 0.291 * d],
        [-0.372, 0.113, 0.302 * d],
        [0.364, 0.113, 0.172 * d],
        [0.936, 0.111, 0.162 * d],
      ],
      0.016,
    )
    bend(
      face,
      metal,
      [
        [-0.376, 0.121, 0.244 * d],
        [-0.21, 0.216, 0.134 * d],
        [-0.138, 0.23, -0.109 * d],
      ],
      0.047,
    )
    const crook = group(face, -0.098, 0.257, -d * 0.107)
    crook.rotation.y = -d * 0.84
    for (let i = -9; i < 11; i++) box(crook, i % 2 ? blue : metal, 0.027 * i, 0, 0, 0.026, 0.036, 0.036)
    hoop(crook, metal, -0.246, 0.004, 0.05 * d, 0.051, 0.012).rotation.x = pi * 0.5
  }
  for (let i = 0; i < 6; i++) {
    const r = 0.192 + 0.029 * i,
      x = -0.52
    const points = Array.from({ length: 17 }, (_, j) => {
      const a = (j - 8) * 0.185
      return [x + r * 0.68 * Math.cos(a), 0.135, r * Math.sin(a)]
    })
    bend(face, inlay[i % 4], points, 0.014, 24, 7)
  }
  const plate = inscription(k, face, 0.589, 0.108, 0, 0.767, 0.283, 'tomb')
  plate.rotation.x = -pi * 0.5
  for (let i = 0; i < 3; i++) {
    mesh(face, orb, gold, -0.596 + 0.592 * i, 0.024, 0.449, 0.111, 0.085, 0.028)
  }
}

export function treasure(k: Kit, p: T.Group, o: Item, inspecting: boolean) {
  const { mat } = k
  switch (o.id) {
    case 196:
      lectionary(k, p)
      break
    case 26:
      wax(k, p, o.lit, !inspecting && (o.parent === 35 || o.parent === 129))
      break
    case 83:
    case 168: {
      const brass = o.id === 83 ? mat(0xbf8739) : mat(0xff5413).clone()
      if (o.id === 168) {
        brass.emissive.set(0xff3100)
        brass.emissiveIntensity = 2.28
      }
      const ebony = mat(0x4a2b18, 'medieval_wood')
      turn(
        p,
        brass,
        0,
        0,
        0,
        [
          [0.153, 0],
          [0.181, 0.002],
          [0.177, 0.021],
          [0.139, 0.042],
          [0.114, 0.081],
          [0.087, 0.177],
          [0.077, 0.204],
          [0.046, 0.219],
          [0.046, 0.242],
          [0, 0.249],
        ],
        38,
      )
      for (const y of [0.019, 0.034, 0.187, 0.196])
        hoop(p, brass, 0, y, 0, y > 0.1 ? 0.085 : 0.194 - y * 1.32, 0.0041, 36).rotation.x = pi * 0.5
      turn(p, ebony, 0, 0, 0, [
        [0, 0.224],
        [0.043, 0.227],
        [0.025, 0.286],
        [0.021, 0.371],
        [0.032, 0.405],
        [0.031, 0.429],
        [0, 0.437],
      ])
      hoop(p, brass, 0, 0.451, 0, 0.033, 0.008)
      break
    }
    case 242:
      chalice(k, p)
      break
    case 179:
      coffin(k, p, o.open)
      break
    case 204:
      sceptre(k, p)
      break
    default:
      return false
  }
  return true
}

export function ivoryTorch(k: Kit, p: T.Group) {
  const head = k.group(p, 0, 0.614, 0)
  head.scale.setScalar(2.377)
  handLight(head, true)
  turn(p, k.mat(0xf3dda4, 'marble_01'), 0, 0, 0, [
    [0, 0],
    [0.076, 0.007],
    [0.059, 0.051],
    [0.046, 0.069],
    [0.041, 0.117],
    [0.043, 0.428],
    [0.056, 0.481],
    [0, 0.491],
  ])
  for (const y of [0.044, 0.137, 0.412, 0.465])
    hoop(p, k.mat(0xbf8739), 0, y, 0, y > 0.43 || y < 0.06 ? 0.055 : 0.044, 0.008).rotation.x = pi * 0.5
  const glow = localLight(p, 0, 0.932, 0, 0xff8e3a, 6.149, 6.654)
  glow.userData.portable = true
  firelight(k.scene, glow)
}
