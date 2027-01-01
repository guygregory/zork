import * as T from 'three'
import { chipSeed } from './chips'
import { reuse } from './visit'
import { type Kit, bend, ember, hoop, localLight, shaft, turn } from './craft'

const tau = Math.PI * 2
const axes = new T.Vector3(0, 1, 0)
export function metals(k: Kit) {
  const steel = k.mat(0xb9bdba, 'metal_plate_02', 0.769)
  steel.metalness = 0.485
  steel.roughness = 0.473
  const rust = k.mat(0xd6ccba, 'rust_coarse_01', 0.74)
  const verdigris = k.mat(0x9fa6a8, 'green_metal_rust', 1.143)
  verdigris.metalness = 0.314
  verdigris.roughness = 0.556
  return { steel, rust, verdigris, copper: k.mat(0xbf8739), rubber: k.mat(0x271f1c, 'leather_white') }
}

export function flange(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  direction = [0, 1, 0],
  bolts = 8,
) {
  const { steel, rust, rubber } = metals(k)
  const g = k.group(p, x, y, z)
  g.quaternion.setFromUnitVectors(axes, new T.Vector3(...direction).normalize())
  k.mesh(g, k.cyl, rubber, 0, 0, 0, r * 2.61, r * 0.119, r * 2.61)
  for (const d of [-1, 1]) k.mesh(g, k.cyl, rust, 0, d * 0.14 * r, 0, 2.78 * r, r * 0.192, 2.78 * r)
  for (let i = 0; i < bolts; i++) {
    const a = (i * tau) / bolts
    k.mesh(g, k.cyl, steel, r * 1.184 * Math.sin(a), 0, r * 1.184 * Math.cos(a), 0.2 * r, 0.613 * r, 0.2 * r)
  }
  return g
}
// One circuit of the paint around the barrel, with the same scale up
// the shaft. A single UV square would stretch a spot into a long streak
// on the engine-house rail. Caps retain their circular mapping.
export function tubing(k: Kit, line: T.Mesh) {
  const m = line.material as T.MeshStandardMaterial
  if (!m.map || line.geometry !== k.cyl) return line
  const repeat = m.map.repeat.x
  const tile = Math.max(0.249, Math.PI * line.scale.x)
  const count = Math.max(1, Math.round(line.scale.y / tile))
  line.geometry = reuse(k, 'barrel/' + count + '/' + repeat, () => {
    const g = k.cyl.clone()
    const { uv, normal } = g.attributes
    for (let i = 0; i < uv.count; i++) {
      const side = Math.abs(normal.getY(i)) < 0.5
      uv.setXY(i, uv.getX(i) / repeat, (uv.getY(i) * (side ? count : 1)) / repeat)
    }
    return g
  })
  return line
}

export function pipe(k: Kit, p: T.Object3D, m: T.Material, a: number[], b: number[], r: number, rings = 1) {
  const line = shaft(k, p, m, a, b, 2 * r)
  if ([37, 111, 178].includes(k.lightField.room)) tubing(k, line)
  const start = new T.Vector3(...a),
    dir = new T.Vector3(...b).sub(start)
  for (let i = 0; i < rings; i++) {
    const pt = start.clone().addScaledVector(dir, (i + 0.5) / rings)
    flange(k, p, pt.x, pt.y, pt.z, r, dir.toArray(), r > 0.162 ? 10 : 6)
  }
  return line
}

export function valve(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  angle = 0,
  tilt = 0,
) {
  const { group, mesh, cyl, orb, box, mat } = k
  const { steel, rust, copper } = metals(k)
  const paint = mat(0xb12c14, 'leather_white', 1.732)
  const g = group(p, x, y, z)
  g.rotation.set(tilt, angle, 0, 'YXZ')
  mesh(g, cyl, rust, 0, 0, -0.44 * r, 0.64 * r, r * 1.14, 0.64 * r).rotation.x = tau * 0.25
  mesh(g, cyl, steel, 0, 0, -0.338 * r, 0.784 * r, 0.21 * r, 0.784 * r).rotation.x = tau * 0.25
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    const s = Math.sin(a),
      c = Math.cos(a)
    const arm = box(g, paint, s * 0.542 * r, c * 0.542 * r, 0, 0.097 * r, 0.92 * r, 0.112 * r)
    arm.rotation.z = -a
    const rivet = mesh(g, orb, rust, s * 0.953 * r, c * 0.953 * r, 0.011 * r, 0.183 * r, 0.195 * r, 0.17 * r)
    rivet.rotation.z = -a
  }
  hoop(g, paint, 0, 0, 0, r, r * 0.079, 37)
  turn(
    g,
    copper,
    0,
    0,
    0,
    [
      [0, -0.071 * r],
      [r * 0.196, -0.051 * r],
      [r * 0.196, 0.173 * r],
      [r * 0.156, 0.202 * r],
      [0, 0.208 * r],
    ],
    6,
  ).rotation.x = tau * 0.25
  return g
}

export function gauge(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  dial = 0,
  units = 'F.C.D.',
) {
  const { group, mesh, mat, box, cyl } = k,
    { steel, rust, copper } = metals(k)
  const g = group(p, x, y, z)
  const face = reuse(k, 'gauge/' + units, () => {
    const meter = document.createElement('canvas')
    meter.width = meter.height = 256
    const ctx = meter.getContext('2d')!
    ctx.translate(128, 128)
    ctx.fillStyle = '#ecd9ac'
    ctx.fillRect(-128, -128, 256, 256)
    ctx.strokeStyle = '#982d1e'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.arc(0, 0, 104, -0.316, 0.641)
    ctx.stroke()
    ctx.font = '600 21px Georgia'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#372e25'
    ctx.fillText(units, 0, 64)
    for (let i = 0; i <= 50; i++) {
      const a = (i / 50 - 0.5) * 4.514
      ctx.save()
      ctx.rotate(a)
      ctx.fillRect(-1.46, -112, 2.93, i % 5 ? 9 : 18)
      ctx.restore()
      if (i % 10 === 0) ctx.fillText('' + i, 72 * Math.sin(a), -72 * Math.cos(a))
    }
    const face = new T.CanvasTexture(meter)
    face.colorSpace = T.SRGBColorSpace
    return face
  })
  const instrument = mesh(
    g,
    new T.CircleGeometry(1, 40),
    new T.MeshStandardMaterial({ map: face }),
    0,
    0,
    0,
    r,
    r,
    1,
  )
  instrument.userData.localMap = true
  instrument.castShadow = false
  mesh(g, cyl, steel, 0, 0, -0.31 * r, r * 2.21, r * 0.61, r * 2.21).rotation.x = tau * 0.25
  hoop(g, copper, 0, 0, 0.024 * r, r * 0.983, 0.091 * r)
  hoop(g, rust, 0, 0, 0.029 * r, r * 0.917, 0.033 * r)
  const spindle = group(g, 0, 0, r * 0.056)
  spindle.rotation.z = dial
  mesh(spindle, cyl, copper, 0, 0, 0, r * 0.137, r * 0.12, r * 0.137).rotation.x = tau * 0.25
  box(spindle, mat(0x49130f), 0, 0.336 * r, 0, 0.044 * r, r * 0.917, 0.044 * r)
  return Object.assign(g, { needle: spindle })
}

// Paired pressure headers with fittings, bends, brackets and inspection taps.
export function risers(k: Kit, p: T.Object3D, x: number, z: number, h: number, n = 3, angle = 0) {
  const { box, mesh, group, cyl } = k,
    { steel, rust, verdigris, copper } = metals(k)
  const bank = group(p, x, 0, z)
  bank.rotation.y = angle
  for (let i = 0; i < n; i++) {
    const ex = (i - (n - 1) * 0.5) * 0.52
    const radius = i % 3 === 0 ? 0.153 : i % 3 === 1 ? 0.105 : 0.126
    const m = i % 2 ? verdigris : steel
    pipe(k, bank, m, [ex, -0.049, 0], [ex, h - 0.417, 0], radius, 3)
    bend(
      bank,
      m,
      [
        [ex, h - 0.429, 0],
        [ex, h - 0.139, -0.028],
        [ex, h, -0.239],
        [ex, h, -0.931],
      ],
      radius,
      14,
      16,
    )
    mesh(bank, cyl, rust, ex, 0.116, 0, radius * 2.479, 0.237, radius * 2.479)
    if (i % 3 === 0) {
      valve(k, bank, ex, 1.241, 0.316, 0.312)
      const upper = gauge(k, bank, ex, 1.926, 0.281, 0.143, -0.678 + i * 0.751)
      upper.rotation.y = -0.123
    } else {
      mesh(bank, cyl, copper, ex, 1.719, 0, radius * 2.153, 0.176, radius * 2.153)
      bend(
        bank,
        rust,
        [
          [ex, 1.71, 0.092],
          [ex, 1.711, 0.307],
          [ex + 0.147, 1.489, 0.318],
          [ex + 0.139, 0.12, 0.328],
          [ex + 0.173, 0.056, 0.728],
        ],
        0.023,
        15,
      )
    }
  }
  for (const y of [0.329, h - 0.732]) {
    box(bank, rust, 0, y, -0.137, 0.538 * n, 0.122, 0.123)
    for (let i = 0; i < n; i++) {
      const ex = (i - (n - 1) * 0.5) * 0.52
      bend(
        bank,
        rust,
        [
          [ex - 0.206, y, -0.194],
          [ex - 0.176, y, 0.113],
          [ex, y, 0.194],
          [ex + 0.176, y, 0.113],
          [ex + 0.207, y, -0.194],
        ],
        0.027,
        11,
      )
    }
  }
  return bank
}
export function gantry(k: Kit, p: T.Object3D, z: number, y: number, width: number, rise = 1.44) {
  const { rust, steel } = metals(k)
  const g = k.group(p, 0, y, z)
  const span = width * 0.5
  for (const d of [-1, 1]) {
    k.box(g, rust, 0, d * 0.079, 0, width, 0.042, 0.218)
    const beam = k.box(g, steel, d * span * 0.5, rise * 0.5, 0, Math.hypot(span, rise) + 0.18, 0.152, 0.171)
    beam.rotation.z = -d * Math.atan2(rise, span)
    for (let j = 0; j < 5; j++) {
      const h = rise * (1 - j / 5)
      const x = (d * j * span) / 5
      const strut = k.box(g, rust, x + d * span * 0.1, h * 0.5, 0, Math.hypot(h, span / 5), 0.071, 0.084)
      strut.rotation.z = -d * Math.atan2(h, span / 5)
      k.box(g, rust, x, h * 0.5, 0, 0.08, h, 0.096)
      k.box(g, rust, x, 0.068, 0.097, 0.182, 0.346, 0.037)
      for (const dy of [0, 0.149]) k.mesh(g, k.orb, steel, x, dy, 0.123, 0.049, 0.048, 0.031)
    }
  }
  k.box(g, rust, 0, 0, 0, width, 0.157, 0.057)
  return g
}

export function pendant(
  k: Kit,
  p: T.Object3D,
  x: number,
  top: number,
  z: number,
  length: number,
  lit: boolean,
) {
  const { steel, verdigris, rust } = metals(k)
  const { mesh, group, cyl, orb, mat } = k
  const g = group(p, x, top - length, z)
  mesh(g, cyl, rust, 0, length * 0.5, 0, 0.021, length, 0.021)
  mesh(g, cyl, steel, 0, length, 0, 0.19, 0.083, 0.196)
  turn(
    g,
    verdigris,
    0,
    0,
    0,
    [
      [0, 0.013],
      [0.113, 0.014],
      [0.172, -0.012],
      [0.191, -0.112],
      [0.178, -0.119],
      [0.289, -0.196],
      [0.341, -0.213],
      [0.351, -0.246],
      [0.306, -0.251],
      [0, -0.177],
    ],
    32,
  )
  hoop(g, steel, 0, -0.243, 0, 0.342, 0.013).rotation.x = tau * 0.25
  const bulb = lit ? ember(0xffcf84, 5.673) : mat(0xbcb7a6, 'leather_white')
  mesh(g, orb, bulb, 0, -0.261, 0, 0.231, 0.269, 0.232).castShadow = false
  for (let j = 0; j < 7; j++) {
    const a = (tau * j) / 7,
      s = Math.sin(a),
      c = Math.cos(a)
    bend(
      g,
      rust,
      [
        [0, -0.426, 0],
        [0.114 * s, -0.413, 0.114 * c],
        [0.147 * s, -0.297, 0.147 * c],
        [0.17 * s, -0.176, 0.17 * c],
      ],
      0.008,
      9,
      5,
    )
  }
  hoop(g, rust, 0, -0.402, 0, 0.121, 0.009).rotation.x = tau * 0.25
  if (lit) localLight(g, 0, -0.548, 0, 0xffc184, 17.271, 8.27)
}

// Debris is clustered against the wall, with isolated screws, plaster chips,
// chalky tile fragments and the odd sheet that has blown into the aisle.
export function spillage(k: Kit, p: T.Object3D, x: number, z: number, radius: number, n: number, angle = 0) {
  const { steel, rust } = metals(k)
  const { random, mesh, box, mat, rock, group, cyl } = k
  const fragments = [
    mat(0x99978a, 'wet_mossy_concrete_wall'),
    mat(0xab9578, 'damaged_plaster'),
    steel,
    mat(0xb6c7ad, 'blue_plaster_weathered'),
    rust,
  ]
  const spill = group(p, x, 0, z)
  spill.rotation.y = angle
  for (let i = 0; i < n; i++) {
    const a = random() * tau,
      r = radius * random() ** 0.667
    const xx = r * Math.cos(a),
      zz = 0.646 * r * Math.sin(a)
    const size = 0.011 + random() ** 4 * 0.226 * (1 - (r / radius) * 0.66)
    if (p === k.scene)
      chipSeed(
        k,
        x + xx * Math.cos(angle) + zz * Math.sin(angle),
        z - xx * Math.sin(angle) + zz * Math.cos(angle),
        size,
      )
    const height = size * (0.161 + random() * 0.514)
    const piece = mesh(
      spill,
      i % 7 === 3 ? cyl : rock,
      fragments[i % 5],
      xx,
      height * 0.277,
      zz,
      size,
      height,
      size * (0.7 + 0.611 * random()),
    )
    piece.rotation.set((random() - 0.5) * 0.731, a, 0.241 * random())
    piece.castShadow = size > 0.105
    piece.userData.noBake = true
    if (i % 61 === 0) {
      const sheet = box(spill, fragments[1], xx, 0.012, zz, 0.166, 0.004, 0.239)
      sheet.rotation.set(random() * 0.093, a, random() * 0.061)
      sheet.userData.noBake = true
    }
    if (i % 39 === 0) {
      const bolt = mesh(spill, cyl, rust, xx + 0.036, 0.017, zz, 0.026, 0.129, 0.029)
      bolt.rotation.x = 1.577
      bolt.rotation.y = a
    }
  }
}
