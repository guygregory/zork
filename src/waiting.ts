import * as T from 'three'
import { type Kit, seeded, bend, eased, hoop, tiling } from './craft'
import { layer } from './inscription'
import { metals, pipe } from './foundry'
import { surfaceFinish } from './lighting'

const pi = Math.PI

// A three-colour travel print. The bleached sun, precipice and winding
// river pick out the landmarks of the valley on the other side of the dam.
function print(k: Kit, frame: T.Group) {
  const { random } = k
  layer(
    k,
    frame,
    0,
    0,
    0.054,
    2.13,
    1.18,
    (ctx, w, h) => {
      ctx.scale(w / 960, h / 536)
      const paper = '#f6dcb0',
        ink = '#163339',
        slate = '#487073',
        copper = '#c95c36'
      ctx.fillStyle = paper
      ctx.fillRect(0, 0, 960, 536)
      ctx.save()
      ctx.beginPath()
      ctx.rect(19, 18, 922, 401)
      ctx.clip()
      ctx.fillStyle = copper
      ctx.fillRect(0, 0, 960, 422)
      ctx.beginPath()
      ctx.arc(611, 176, 125, 0, 2 * pi)
      ctx.fillStyle = paper
      ctx.fill()
      function shape(color: string, ...points: number[]) {
        ctx.beginPath()
        for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
        ctx.closePath()
        ctx.fillStyle = color
        ctx.fill()
      }
      function spruce(x: number, y: number, h: number, color: string) {
        ctx.fillStyle = color
        ctx.fillRect(x - h * 0.013, y - h, h * 0.027, h * 1.03)
        for (let j = 0; j < 9; j++) {
          const w = h * (0.043 + j * 0.016) * (0.74 + random() * 0.51)
          const top = y - h + j * h * 0.087,
            low = top + h * (0.16 + 0.12 * random())
          shape(color, x - w, low, x, top, x + w, low + h * 0.021, x, low - h * 0.04)
        }
      }
      shape(
        slate,
        0,
        32,
        136,
        111,
        202,
        54,
        276,
        137,
        375,
        69,
        467,
        161,
        518,
        133,
        609,
        227,
        738,
        71,
        814,
        134,
        891,
        76,
        969,
        153,
        969,
        385,
        0,
        385,
      )
      shape(paper, 270, 139, 375, 69, 432, 130, 380, 95, 356, 124, 354, 103)
      shape(paper, 646, 181, 738, 71, 773, 99, 741, 86, 732, 118, 721, 105)
      for (let j = 0; j < 69; j++) {
        const x = random() * 960
        if (x < 360 || x > 674) spruce(x, 219 - Math.abs(x - 488) * 0.136, 32 + random() * 72, ink)
      }
      shape(ink, 0, 75, 260, 179, 391, 185, 457, 238, 597, 236, 727, 173, 960, 126, 960, 480, 0, 480)
      shape(
        slate,
        341,
        198,
        515,
        189,
        661,
        219,
        608,
        312,
        719,
        347,
        556,
        384,
        856,
        426,
        421,
        426,
        364,
        375,
        505,
        343,
        285,
        313,
      )
      for (let i = 0; i < 14; i++) {
        const x = 346 + i * 21,
          y = 213 + 13 * Math.sin(i * 0.39)
        shape(
          i % 3 === 1 ? slate : paper,
          x,
          y,
          x + 26,
          y + 2,
          x + 19,
          269,
          x + 18 - 13 * random(),
          312,
          x - 8,
          318,
          x + 4,
          274,
        )
      }
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 ? paper : slate
        ctx.beginPath()
        ctx.ellipse(
          365 + random() * 248,
          308 + random() * 17,
          9 + random() * 62,
          3 + random() * 15,
          0,
          0,
          2 * pi,
        )
        ctx.fill()
      }
      shape(paper, 322, 325, 684, 318, 548, 351, 476, 359, 822, 423, 705, 431, 409, 362, 568, 337)
      for (let i = 0; i < 53; i++) {
        const x = i % 2 ? random() * 272 : 960 - random() * 173
        spruce(x, 424, 126 + random() * 291, ink)
      }
      ctx.restore()
      ctx.font = 'bold 63px Georgia,serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = ink
      ctx.letterSpacing = '11px'
      ctx.fillText('ARAGAIN FALLS', 480, 494, 884)
      ctx.fillStyle = copper
      ctx.fillRect(102, 507, 756, 3)
      for (let i = 0; i < 18562; i++) {
        ctx.globalAlpha = random() * 0.151
        ctx.fillStyle = i % 2 ? paper : ink
        ctx.fillRect(random() * 960, random() * 536, 1.2 + random() * 4, 0.9 + random())
      }
    },
    0.407,
  )
}

function scarf(k: Kit, bench: T.Group) {
  const { random, mesh, mat } = k
  const w = 39,
    h = 63
  const g = new T.PlaneGeometry(1, 1, w, h)
  const { position, uv } = g.attributes
  const colors = []
  const wool = surfaceFinish(mat(0xffffff, 'knitted_fleece', 2.221), 'wear')
  wool.vertexColors = true
  wool.side = T.DoubleSide
  const point = (t: number, v: number) => {
    const r = 0.016 * Math.sin(4.12 * pi * t + v * 0.931) + 0.008 * Math.cos(5.726 * pi * t - v * 3.663)
    const lip = T.MathUtils.smoothstep(v, 0.492, 0.578)
    const x = 0.417 + t * (0.246 - 0.038 * lip) + 0.045 * Math.sin(v * 6.1)
    const y =
      0.535 +
      r * (1 - lip) -
      0.754 * Math.max(0, v - 0.529) -
      0.013 * lip +
      0.018 * Math.sin(5 * v + 7 * t) * lip
    const z = -0.136 + 0.872 * Math.min(v, 0.537) + 0.023 * lip + r * lip + 0.023 * Math.sin(v * 8.661) * lip
    return [x, y, z]
  }
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const index = j * (w + 1) + i,
        t = i / w,
        v = j / h
      const [x, y, z] = point(t - 0.5, v)
      position.setXYZ(index, x, y, z)
      uv.setXY(index, t, v * 2.82)
      const stripe = (j >= 52 && j <= 53) || (j >= 56 && j <= 59) || i === 1 || i === w - 1
      const color = new T.Color(stripe ? 0xf4cf89 : 0x365965)
      colors.push(color.r, color.g, color.b)
    }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  mesh(bench, g, wool, 0, 0, 0, 1, 1, 1)
  const cotton = mat(0xb39662, 'rough_linen')
  for (let i = 0; i < 27; i++) {
    const [x, y, z] = point(i / 26 - 0.5, 1)
    bend(
      bench,
      cotton,
      [
        [x, y + 0.004, z],
        [x + 0.004, y - 0.038, z + 0.006],
        [x + 0.012 * random(), y - 0.077 - 0.034 * random(), z - 0.009],
      ],
      0.0037,
      6,
      4,
    )
  }
}

// Fit the timber seats to human scale while retaining enough length for
// a tour group. Worn iron straps extend the backs above the panel.
export function waiting(kit: Kit) {
  const k = seeded(kit, 4921)
  const { scene, place, group, box, mesh, mat, orb, random, block } = k
  const { steel, copper, verdigris } = metals(k)
  const wood = tiling(mat(0x784434, 'dark_wood'), 1.87, 0.468)
  const paper = mat(0xffe3ad, 'worn_plaster_wall')
  for (const [x, z, angle] of [
    [-4.98, 2.638, pi * 0.5],
    [2.995, 1.093, -pi * 0.5],
    [3.011, -1.971, -pi * 0.5],
    [3.171, 4.266, -pi * 0.527],
  ]) {
    const bench = group(scene, x, 0, z)
    bench.rotation.y = angle
    place(bench, 'painted_wooden_bench', 0, 0.005, 0, 2.171, 0, 'max').scale.set(1, 0.402, 0.686)
    for (const d of [-1, 1]) {
      const u = d * 0.903
      box(bench, steel, u, 0.683, -0.322, 0.041, 0.644, 0.044)
      for (const y of [0.784, 0.926]) mesh(bench, orb, copper, u, y, -0.23, 0.028, 0.028, 0.012)
    }
    for (const y of [0.781, 0.923]) {
      eased(bench, wood, 0, y, -0.27, 2.125, 0.126, 0.064, 0.009)
      box(bench, copper, 0, y + 0.057, -0.239, 2.091, 0.007, 0.006)
    }
    block(x, z, 0.68, 2.148)
    if (z > 4) {
      scarf(k, bench)
      for (let i = 0; i < 6; i++) {
        const note = group(bench, -0.512 + random() * 0.162, 0.502 + i * 0.003, 0.054 + random() * 0.113)
        note.rotation.y = -0.714 + 1.324 * random()
        box(note, paper, 0, 0, 0, 0.234, 0.002, 0.171)
        box(note, verdigris, 0, 0.0014, -0.058, 0.193, 0.0007, 0.016)
        for (let j = 0; j < 6; j++)
          box(
            note,
            wood,
            -0.014 + random() * 0.021,
            0.0014,
            -0.031 + 0.013 * j,
            0.141 + random() * 0.028,
            0.0007,
            0.004,
          )
      }
    }
    if (z < 0) place(bench, 'vintage_suitcase', 0.419, 0.498, 0.011, 0.671, -0.081, 'max')
  }
  const frame = group(scene, 3.006, 2.287, 5.604)
  frame.rotation.y = pi
  box(frame, wood, 0, 0, 0, 2.268, 1.249, 0.094)
  for (const d of [-1, 1]) {
    eased(frame, wood, 0, d * 0.606, 0.052, 2.234, 0.075, 0.104)
    box(frame, copper, 0, d * 0.558, 0.083, 2.128, 0.016, 0.013)
    eased(frame, wood, d * 1.1, 0, 0.052, 0.089, 1.29, 0.104)
    box(frame, copper, d * 1.049, 0, 0.083, 0.018, 1.113, 0.013)
  }
  print(k, frame)
  pipe(k, frame, verdigris, [1.33, -2.286, 0.036], [1.33, 3.226, 0.036], 0.037, 5)
  for (const y of [-1.531, 0.313, 1.74])
    hoop(frame, copper, 1.33, y, 0.042, 0.048, 0.005).rotation.x = pi * 0.5
}

// Painted silhouettes are all that is left on the tool rack. Bent pegs and
// a few short lengths of hose remain after the equipment was carried off.
export function toolRack(kit: Kit) {
  const k = seeded(kit, 344)
  const { scene, group, mat, box, mesh, random, orb } = k
  const { steel, verdigris, copper, rubber, rust } = metals(k)
  const rack = group(scene, -2.836, 0, 5.611)
  rack.rotation.y = pi
  const timber = tiling(mat(0x8c6950, 'weathered_planks'), 1.761, 0.892)
  for (let j = 0; j < 7; j++) box(rack, timber, 0, 1.187 + j * 0.173, 0, 2.316, 0.17, 0.07)
  for (const d of [-1, 1]) {
    box(rack, steel, d * 1.158, 1.706, 0.008, 0.051, 1.269, 0.118)
    box(rack, verdigris, 0, 1.706 + d * 0.633, 0.009, 2.351, 0.041, 0.117)
    for (let i = 0; i < 4; i++)
      mesh(rack, orb, rust, d * 1.156, 1.156 + i * 0.349, 0.069, 0.028, 0.031, 0.022)
  }
  layer(
    k,
    rack,
    0,
    1.712,
    0.041,
    2.229,
    1.144,
    (ctx, W, H) => {
      ctx.scale(W / 800, H / 409)
      ctx.textAlign = 'center'
      ctx.letterSpacing = '6px'
      ctx.fillStyle = '#e6dab0'
      ctx.font = 'bold 35px Georgia,serif'
      ctx.fillText('PUMP  HOUSE    /    III', 400, 48, 667)
      ctx.fillRect(56, 67, 688, 4)
      for (let j = 0; j < 7; j++) {
        const x = 86 + j * 98
        const y = 129
        const length = 201 - j * 16
        ctx.fillStyle = 'rgba(15,17,15,.88)'
        ctx.strokeStyle = 'rgba(233,209,157,.74)'
        ctx.lineWidth = 3.5
        ctx.beginPath()
        ctx.moveTo(x - 13, y + 25)
        ctx.lineTo(x - 13, y + length - 18)
        ctx.moveTo(x + 13, y + 25)
        ctx.lineTo(x + 13, y + length - 18)
        ctx.stroke()
        ctx.fillRect(x - 12, y, 24, length)
        ctx.beginPath()
        ctx.ellipse(x, y, 31, 35, 0.3, -0.304 * pi, 1.279 * pi)
        ctx.lineTo(x - 15, y + 2)
        ctx.lineTo(x + 15, y + 2)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y + length, 24, 0, 2 * pi)
        ctx.moveTo(x + 14, y + length)
        ctx.arc(x, y + length, 14, 0, 2 * pi)
        ctx.fill('evenodd')
        ctx.stroke()
        ctx.fillStyle = '#eddfb0'
        ctx.font = 'bold 17px monospace'
        ctx.fillText(String(7 - j).padStart(2, '0'), x, 385)
      }
    },
    0.73,
  )
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.273
    for (const d of [-1, 1]) {
      const u = x + d * 0.056
      bend(
        rack,
        rust,
        [
          [u, 1.866, 0.018],
          [u, 1.866, 0.086],
          [u + 0.007, 1.879, 0.112],
          [u + 0.003, 1.911, 0.125],
        ],
        0.008,
        9,
        5,
      )
    }
  }
  for (let j = 0; j < 6; j++) {
    const hose = hoop(rack, rubber, 0.763 + 0.077 * random(), 1.646, 0.129 + 0.025 * j, 0.249, 0.016, 38)
    hose.rotation.set(0.118 - 0.057 * random(), 0.173 * j - 0.437, 0.314 * random())
    hose.scale.set(0.752, 1 + 0.22 * random(), 1)
  }
  bend(
    rack,
    rubber,
    [
      [0.664, 1.677, 0.216],
      [0.561, 1.419, 0.209],
      [0.644, 1.083, 0.256],
      [0.591, 0.745, 0.29],
      [0.541, 0.573, 0.201],
    ],
    0.016,
    29,
  )
  bend(
    rack,
    copper,
    [
      [0.548, 0.634, 0.229],
      [0.541, 0.553, 0.184],
    ],
    0.022,
    5,
  )
  const tray = group(rack, 0, 0.979, 0.093)
  box(tray, verdigris, 0, 0, 0, 2.481, 0.053, 0.269)
  // A return lip laps over the front edge. The old two faces both
  // ended at 134.5 mm and traded depth when the camera moved.
  box(tray, rust, 0, 0.025, 0.144, 2.492, 0.112, 0.023)
  for (let j = 0; j < 32; j++) {
    const ring = hoop(
      tray,
      j % 5 === 1 ? copper : steel,
      -1.139 + 1.813 * random(),
      0.042 + random() * 0.014,
      0.055 * random(),
      0.019 + random() * 0.046,
      0.006,
      13,
    )
    ring.rotation.set(pi * 0.5, 0.067, random() * 0.32)
  }
  for (const h of [0.173, 0.404]) {
    pipe(k, rack, h > 0.2 ? rust : verdigris, [-1.907, h, 0.013], [1.394, h, 0.013], 0.068, 3)
  }
  pipe(k, rack, steel, [1.349, 0, 0.014], [1.349, 4.651, 0.014], 0.109, 5)
  bend(
    rack,
    rubber,
    [
      [-1.274, 4.618, 0],
      [-1.287, 3.176, 0.112],
      [-1.279, 1.694, 0.101],
      [-1.218, 0.744, 0.128],
      [-0.944, 0.557, 0.204],
      [0.612, 0.687, 0.114],
      [1.211, 0.783, 0.089],
    ],
    0.029,
    42,
  )
}
