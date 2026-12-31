import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { waterfall } from './cascade'
import type { State } from './world'

// Geometry keyed to the original Release 119 objects and room actions.
export function features(k: any, s: State) {
  const { scene, box, mesh, group, mat, random, block, cyl, rock, orb } = k
  const metal = mat(0x5a5750, 'rust_coarse_01'),
    wood = mat(0x885332, 'worn_planks'),
    brass = mat(0xbf8739)
  const marble = mat(0xe7d6ba, 'stone_wall_02'),
    granite = mat(0x797e82, 'rock_face_03'),
    voidMat = mat(0x040606, '', 1, true)
  const wet = mat(0x405b58, 'rock_face_03')
  const tau = Math.PI * 2
  const plaque = (
    parent: T.Object3D,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
  ) => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#1d251f'
    ctx.fillRect(0, 0, 512, 128)
    ctx.lineWidth = 4
    ctx.strokeStyle = '#b58e5d'
    ctx.strokeRect(6, 6, 500, 116)
    ctx.font = '600 58px Cinzel, Georgia'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffdf9d'
    ctx.fillText(text, 256, 66, 452)
    const tx = new T.CanvasTexture(canvas)
    tx.colorSpace = T.SRGBColorSpace
    const sign = mesh(parent, new T.PlaneGeometry(), new T.MeshBasicMaterial({ map: tx }), x, y, z, w, h, 1)
    sign.userData.localMap = true
    return sign
  }
  const lantern = (x: number, y: number, z: number, tint: number, intensity: number, range: number) => {
    const l = new T.PointLight(tint, intensity, range)
    l.position.set(x, y, z)
    scene.add(l)
  }
  const column = (parent: T.Object3D, m: T.Material, x: number, z: number, r: number, h: number) => {
    mesh(parent, cyl, m, x, h / 2, z, r, h, r)
    for (const y of [0.15, h - 0.15]) box(parent, m, x, y, z, r * 1.32, 0.31, r * 1.32)
    for (const y of [0.34, h - 0.34]) mesh(parent, cyl, brass, x, y, z, r * 1.12, 0.076, r * 1.12)
  }
  if ([52, 110].includes(s.here)) {
    const id = s.visible.find((o) => [183, 234].includes(o.id))?.id
    const frame = group(scene, 0, 2.15, 5.39, id)
    frame.rotation.y = Math.PI
    for (const x of [-4.68, 4.68]) column(scene, granite, x, 5.39, 0.66, 4.34)
    for (const d of [-1, 1]) {
      box(frame, brass, 0, d * 1.96, 0, 9.46, 0.155, 0.2)
      box(frame, brass, d * 4.41, 0, 0, 0.18, 3.94, 0.2)
      box(frame, marble, 0, d * 2.066, 0, 10.18, 0.088, 0.24)
    }
    box(frame, voidMat, 0, 0, -0.12, 8.81, 3.93, 0.15)
    block(0, 5.4, 10, 0.22)
    if (!s.mirrorBroken) {
      const glass = new Reflector(new T.PlaneGeometry(8.7, 3.85), {
        textureWidth: 768,
        textureHeight: 512,
        color: 0x789094,
        clipBias: 0.003,
        multisample: 0,
      })
      glass.position.z = 0.014
      frame.add(glass)
      for (let i = -7; i <= 7; i++) {
        const g = box(frame, brass, i * 0.55, 1.96, 0.16, 0.098, 0.098, 0.11)
        g.rotation.z = 0.785
      }
    } else {
      const glass = mat(0x97afbe)
      for (let i = 0; i < 95; i++) {
        const r = 0.035 + random() * 0.35
        const shard = mesh(
          frame,
          rock,
          glass,
          (random() - 0.5) * 8.7,
          -2.12,
          random() * 1.76 + 0.31,
          r,
          0.06,
          r * 1.27,
        )
        shard.rotation.y = random() * tau
      }
    }
    lantern(0, 3.7, 3.69, 0xa0def1, 17, 8)
  }
  if (s.here === 33) {
    const slide = group(scene, -3.39, 0, 0.22, 231)
    slide.rotation.z = -0.89
    box(slide, metal, 0, 0.076, 0, 7, 0.11, 1.26)
    for (const d of [-1, 1]) box(slide, metal, 0, 0.28, d * 0.59, 7, 0.46, 0.07)
    const ladder = group(scene, -1.26, 0, 0, 177)
    for (const i of [-1, 1]) {
      const leg = mesh(ladder, cyl, wood, i * 0.67, 1.85, -0.09, 0.112, 4.05, 0.112)
      leg.rotation.x = 0.258
    }
    for (let i = 0; i < 13; i++) box(ladder, wood, 0, 0.22 + i * 0.293, -0.53 + i * 0.079, 1.43, 0.077, 0.144)
    block(-1.26, 0, 1.45, 0.23)
    for (let i = 0; i < 7; i++) {
      const b = group(scene, 3.05 + random() * 1.39, 0, -0.9 - i * 0.58)
      const r = 0.7 + random() * 0.22
      mesh(b, cyl, wood, 0, 0.52, 0, r, 1.04, r)
      for (const y of [0.11, 0.87]) mesh(b, cyl, metal, 0, y, 0, r + 0.043, 0.074, r + 0.043)
      block(b.position.x, b.position.z, r, r)
    }
  }
  if (s.here === 127) {
    const marks = group(scene, 0, 0, -5.3)
    for (let i = 0; i < 15; i++) {
      box(
        marks,
        i % 2 ? mat(0x571e11) : mat(0x261a15),
        -2.95 + random() * 0.94,
        1 + random() * 1.43,
        0.04,
        0.015 + random() * 0.039,
        0.41 + random() * 0.54,
        0.015,
      ).rotation.z = 0.45 + random() * 0.24
    }
    for (let i = 0; i < 34; i++) {
      const r = 0.024 + random() * 0.23
      mesh(
        scene,
        orb,
        mat(0x431810),
        1.2 + random() * 0.76,
        0.009,
        -1.13 + random() * 1.52,
        r,
        0.008,
        r * 1.36,
      )
    }
  }
  if (s.here === 78) {
    const stairs = group(scene, 0, 0, 0, 177)
    for (let i = 0; i < 17; i++) {
      const a = i * 0.11
      const tread = box(
        stairs,
        granite,
        -3.35 + 0.99 * Math.sin(a),
        0.128 + i * 0.239,
        -2.77 + 1.94 * Math.cos(a),
        1.55,
        0.245,
        0.44,
      )
      tread.rotation.y = -a * 0.65
    }
  }
  if (s.here === 82) {
    for (let i = 0; i < 15; i++) {
      const x = (i % 2 ? 1 : -1) * (2.75 + random() * 1.86)
      const z = random() * 6 - 3.4
      const bag = group(scene, x, 0, z)
      mesh(bag, orb, wood, 0, 0.26, 0, 0.68, 0.57, 0.61)
      mesh(bag, cyl, wood, 0, 0.51, 0, 0.28, 0.21, 0.27)
      mesh(bag, cyl, metal, 0, 0.44, 0, 0.34, 0.041, 0.34)
      bag.rotation.y = random() * tau
    }
  }
  if (s.here === 122) {
    // Stolen artworks leave paler rectangles and empty gilded frames.
    for (let i = 0; i < 4; i++) {
      const side = group(scene)
      side.rotation.y = -Math.PI * 0.5 * i
      for (const x of [-3, 3]) {
        const frame = group(side, x, 1.95, -5.66)
        box(frame, mat(0x81644e), 0, 0, -0.009, 1.83, 1.38, 0.044)
        for (const sign of [-1, 1]) {
          box(frame, brass, sign * 0.96, 0, 0, 0.11, 1.57, 0.11)
          box(frame, brass, 0, sign * 0.747, 0, 2.03, 0.11, 0.124)
        }
        box(frame, metal, 0, 1, 0, 0.66, 0.087, 0.43)
      }
    }
    lantern(-3, 2.65, -4.7, 0xffd08a, 13, 6.7)
    lantern(3, 2.65, -4.7, 0xffd08a, 13, 6.7)
    for (const x of [-1.35, 1.35]) {
      column(scene, brass, x, -3.45, 0.105, 1)
      mesh(scene, orb, brass, x, 1.07, -3.45, 0.18, 0.18, 0.18)
    }
    for (let j = -8; j <= 8; j++)
      box(scene, mat(0x751b1b), j * 0.155, 0.66 + j * j * 0.0045, -3.45, 0.163, 0.042, 0.042).rotation.z =
        j * 0.052
  }
  if (s.here === 220) {
    const easel = group(scene, -0.66, 0, -2.57)
    for (const x of [-1, 1]) box(easel, wood, x * 0.47, 1.19, 0, 0.11, 2.52, 0.095).rotation.z = 0.306 * x
    box(easel, wood, 0, 1.04, 0, 0.091, 2.42, 0.091).rotation.x = 0.59
    box(easel, wood, 0, 1.02, 0.156, 1.69, 0.12, 0.28)
    box(easel, marble, 0, 1.58, 0.169, 1.36, 1.014, 0.087)
    for (let i = 0; i < 69; i++) {
      const pigment = mat(new T.Color().setHSL(i / 69, 0.7, 0.45).getHex())
      const a = random() * 0.26 + 0.05
      mesh(scene, orb, pigment, random() * 9 - 4.5, 0.014, -random() * 7 + 3, a, 0.017, a * 1.4)
      mesh(scene, orb, pigment, random() * 8 - 4, random() * 2.81, -5.71, a, a * 0.73, 0.05)
      if (i % 2 === 0)
        box(
          easel,
          pigment,
          random() - 0.5,
          1.26 + random() * 0.61,
          0.22 + i * 0.00016,
          0.179,
          0.065,
          0.01,
        ).rotation.z = random() * 1.94
    }
  }
  if (s.here === 4) {
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 10 + Math.PI * 0.22,
        x = Math.sin(a) * 4.95,
        z = Math.cos(a) * 4.95
      if (z > 3.3 && Math.abs(x) < 1.78) continue
      column(scene, wet, x, z, 0.66, 1.45 + random() * 4.3)
      block(x, z, 0.75, 0.75)
    }
    lantern(0, 3.2, -2.2, 0x2dd5be, 24, 10)
    const dais = mesh(scene, cyl, wet, -1.82, 0.19, -2.24, 1.33, 0.37, 1.33)
    dais.rotation.z = 0.035
  }
  if (s.here === 15 || s.here === 205) {
    for (let i = 0; i < 5; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(1.49 + i * 0.87, 0.066, 6, 80), i % 2 ? granite : brass)
      ring.rotation.x = Math.PI * 0.5
      ring.position.y = 0.025
      scene.add(ring)
    }
    if (s.here === 205) lantern(0, 2.9, -2.42, 0x5ecaca, 14, 7)
  }
  if (s.here === 31 || s.here === 117) {
    if (s.here === 31) {
      plaque(scene, 'Granite Wall', 0, 1.88, 5.59, 2.16, 0.57).rotation.y = Math.PI
      const ramp = group(scene, -2, 0, 0, 231)
      ramp.rotation.x = -0.23
      box(ramp, metal, 0, 0.29, 0, 1.4, 0.071, 5.1)
      for (let d of [-1, 1]) box(ramp, metal, d * 0.66, 0.53, 0, 0.12, 0.52, 5.1)
    } else {
      for (let d of [-1, 1])
        for (let i = 0; i < 12; i++) {
          box(scene, wood, 4.96, 1.48, d * (1.36 + 0.25 * i), 0.16, 3.2, 0.216).rotation.x =
            d * random() * 0.17
        }
    }
  }
  if ([2, 241, 69].includes(s.here)) {
    const wall = group(
      scene,
      s.here === 69 ? 0 : 5.36,
      1.94,
      s.here === 69 ? -4.86 : 0,
      s.here === 69 ? 84 : s.here === 2 ? 71 : 0,
    )
    wall.rotation.y = s.here === 69 ? 0 : -Math.PI / 2
    box(wall, marble, 0, 0, 0, 2.799, 2.38, 0.17)
    for (let i = 0; i < 72; i++) {
      const x = (i % 12) * 0.21 - 1.155,
        y = 0.83 - Math.floor(i / 12) * 0.35
      const glyph = group(wall, x, y, 0.116)
      box(glyph, metal, 0, 0, 0, 0.024, 0.175, 0.032).rotation.z = ((i % 4) - 2) * 0.39
      box(glyph, metal, 0, 0.045, 0.003, 0.129, 0.018, 0.028).rotation.z = random() * 2 - 0.7
      if (i % 5 === 0) mesh(glyph, orb, metal, 0, -0.079, 0.02, 0.101, 0.05, 0.03)
    }
  }
  if (s.here === 241) {
    for (const d of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        box(scene, j % 2 ? brass : mat(0x134966), 0, 3.24 + j * 0.193, d * 5.66, 11.32, 0.12, 0.106)
      column(scene, marble, 2.3 * d, -3.97, 0.81, 4.27)
      for (let j = 0; j < 8; j++)
        mesh(scene, cyl, j % 2 ? brass : mat(0x134966), 2.3 * d, 1.9 + 0.16 * j, -3.97, 0.86, 0.087, 0.86)
    }
    box(scene, granite, 0, 0.42, -2.73, 2.79, 0.83, 1.57)
    box(scene, marble, 0, 0.88, -2.73, 2.96, 0.13, 1.74)
    block(0, -2.73, 2.96, 1.74)
    lantern(0, 2.5, -2.5, 0xffc051, 14, 7)
  }
  if (s.here === 11) {
    mesh(scene, cyl, voidMat, 0, 0.009, -0.9, 5.4, 0.05, 5.4)
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24
      const railing = group(scene, 3 * Math.sin(a), 0, 3 * Math.cos(a) - 0.9, 57)
      railing.rotation.y = a
      box(railing, wood, 0.394, 0.518, 0, 0.088, 1.15, 0.088)
      for (let h of [0.57, 1.04]) box(railing, wood, 0, h, 0, 0.832, 0.1, 0.111)
      block(railing.position.x, railing.position.z, 0.58, 0.53)
    }
    if (s.ropeTied) {
      const rope = group(scene, 0, 0, 2.1, 58)
      mesh(rope, cyl, mat(0xab8350), 0, 0.547, -0.15, 0.053, 1.093, 0.053)
      for (let i = 0; i < 6; i++)
        mesh(rope, cyl, wood, i * 0.032, 1.04, 0, 0.159, 0.043, 0.159).rotation.z = Math.PI * 0.5
    }
  }
  if (s.here === 18 && s.ropeTied)
    mesh(group(scene, 0, 0, 0, 58), cyl, mat(0xa58350), 0, 3.54, 0, 0.065, 1.89, 0.065)
  if (s.here === 120) {
    const desk = group(scene, -3.18, 0, -2.99)
    box(desk, wood, 0, 0.553, 0, 3.14, 1.103, 1.32)
    box(desk, marble, 0, 1.14, 0, 3.35, 0.124, 1.51)
    block(-3.18, -2.99, 3.35, 1.51)
    plaque(desk, 'FCD No. 3', 0, 0.779, 0.674, 1.61, 0.398)
    plaque(scene, 'PRIVATE', 0, 3.35, -5.62, 1.68, 0.389)
    plaque(scene, 'PRIVATE', 5.62, 3.35, 0, 1.68, 0.389).rotation.y = -Math.PI * 0.5
  }
  if (s.here === 224) {
    box(scene, metal, 0, 1.44, -4.25, 3.39, 1.41, 0.31)
    for (const x of [-1.54, 1.54]) box(scene, metal, x, 0.53, -4.25, 0.13, 1.07, 0.29)
    plaque(scene, 'FLOOD CONTROL', 0, 1.878, -4.07, 2.42, 0.328)
    block(0, -4.25, 3.39, 0.46)
  }
  if (s.here === 89) plaque(scene, 'START', -1.88, 1.32, -2.293, 0.355, 0.101)
  if (s.here === 245 || s.here === 249) {
    for (let d of [-1, 1]) {
      box(scene, metal, d * 0.937, 2.03, -1.35, 0.146, 4.1, 0.146)
      block(d * 0.937, -1.35, 0.15, 0.15)
    }
    box(scene, metal, 0, 4, -1.35, 2.28, 0.178, 0.29)
    mesh(scene, cyl, metal, 0, 3.86, -1.35, 0.671, 0.17, 0.671).rotation.x = Math.PI * 0.5
    if (s.here === 245) {
      mesh(scene, cyl, voidMat, 0, 0.128, -1.35, 1.614, 0.031, 1.614)
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12
        box(
          scene,
          granite,
          Math.sin(a) * 0.85,
          0.129,
          -1.35 + Math.cos(a) * 0.85,
          0.425,
          0.27,
          0.204,
        ).rotation.y = a
      }
      block(0, -1.35, 1.66, 1.66)
    }
    for (let i = 0; i < 34; i++) {
      const link = new T.Mesh(new T.TorusGeometry(0.058, 0.012, 5, 8), metal)
      link.position.set(0.04, 3.97 - i * 0.107, -1.35)
      link.rotation.y = (i % 2) * Math.PI * 0.5
      scene.add(link)
    }
  }
  if (s.here === 111 || s.here === 37) {
    const dam = group(scene, 0, 0, s.here === 37 ? -17 : -10, 223)
    box(dam, marble, 0, 4.12, 0, 23, 9.6, 2.8)
    for (let n = -3; n <= 3; n++) {
      box(dam, granite, n * 3, 4.08, 1.56, 0.75, 9, 1.53)
      if (n < 3) {
        box(dam, voidMat, n * 3 + 1.5, 1.92, 1.47, 1.98, 4.08, 0.36)
        if (s.gatesOpen) dam.add(waterfall(n * 3 + 1.5, 0, 1.91, 2.1, 3.94))
        else
          for (let j = 0; j < 10; j++) box(dam, metal, n * 3 + 1.5, j * 0.38 + 0.12, 1.76, 1.96, 0.346, 0.14)
      }
    }
    plaque(dam, 'FLOOD CONTROL DAM  No. 3', 0, 7.09, 2.39, 7.5, 1.26)
  }
  if (s.here === 178) {
    box(scene, marble, 0, -0.15, 0, 14, 0.31, 19)
    for (const d of [-1, 1])
      for (const z of [-5.17, 5.17]) {
        box(scene, granite, 5.55 * d, 0.65, z, 0.39, 1.31, 7.82)
        for (let j = -3; j <= 3; j++) box(scene, metal, 5.55 * d, 1.51, z + j * 0.975, 0.079, 0.456, 0.078)
        box(scene, metal, 5.55 * d, 1.73, z, 0.099, 0.085, 6.01)
        block(5.55 * d, z, 0.4, 7.82)
      }
    for (const x of [-3.49, 3.49]) {
      box(scene, granite, x, 3.6, -10.09, 3.37, 7.2, 4.8)
      box(scene, metal, x, 7.27, -10.09, 3.73, 0.16, 5.26)
      for (const j of [-1, 0, 1]) box(scene, voidMat, x + j * 0.82, 5.91, -7.66, 0.623, 1.28, 0.117)
    }
    box(scene, marble, 0, 3.18, -9.71, 4.71, 6.38, 3.72)
    box(scene, voidMat, 0, 1.96, -7.78, 2.79, 3.92, 0.189)
    plaque(scene, 'FLOOD CONTROL  No. 3', 0, 4.97, -7.65, 4.37, 0.81)
    if (!s.lowTide) {
      const lake = box(scene, mat(0x3e868c), -16, -0.88, -2.26, 22, 0.088, 42)
      lake.receiveShadow = true
    }
    if (s.gatesOpen) scene.add(waterfall(10, -6.58, -9.8, 6.28, 6.84))
  }
}
