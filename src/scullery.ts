import { surfaceFinish } from './lighting'
import { packet } from './packet'
import { bottle } from './provisions'
import type { State } from './world'
import * as T from 'three'
import { type Kit, bend, eased, hoop, seeded, tiling, turn } from './craft'
const pi = Math.PI

// Cobalt transfer print. The body and a second ring on the inside of a
// shallow saucer use the same band, so the pieces read as one service.
let border: T.Texture | undefined
function vine() {
  if (border) return border
  const page = document.createElement('canvas')
  page.width = 2048
  page.height = 116
  const ctx = page.getContext('2d')!
  ctx.fillStyle = '#fffdf4'
  ctx.fillRect(0, 0, page.width, page.height)
  ctx.strokeStyle = '#234975'
  ctx.fillStyle = '#14395f'
  for (const y of [0, 106]) {
    ctx.fillRect(0, y, page.width, 8)
    ctx.fillRect(0, y === 0 ? 12 : 100, page.width, 2)
  }
  const dot = (x: number, y: number, r: number) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, pi * 2)
    ctx.fill()
  }
  for (let i = 0; i <= 16; i++) {
    ctx.save()
    ctx.translate(i * 128, 57)
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(38, -53, 87, 47, 128, 0)
    ctx.stroke()
    for (let d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, d)
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = j % 2 === 0 ? '#2a527d' : '#587a99'
        const x = 17 + j * 13,
          y = 1 + j * 3
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + 16, y + 3, x + 16, y + 23)
        ctx.quadraticCurveTo(x + 2, y + 18, x, y)
        ctx.fill()
        ctx.fillStyle = '#183a67'
        dot(x + 13, -31, 2)
      }
      ctx.restore()
    }
    ctx.fillStyle = '#123361'
    dot(0, 0, 9)
    for (let j = 0; j < 7; j++) {
      ctx.rotate((pi * 2) / 7)
      dot(0, -15, 5)
    }
    ctx.restore()
  }
  border = new T.CanvasTexture(page)
  border.anisotropy = 4
  border.colorSpace = T.SRGBColorSpace
  return border
}
const sets = new WeakMap<
  T.Scene,
  { ceramic: T.MeshStandardMaterial; blue: T.MeshStandardMaterial; print: T.MeshStandardMaterial }
>()
function porcelain(k: Kit) {
  const cache = sets.get(k.scene)
  if (cache) return cache
  const ceramic = new T.MeshStandardMaterial({ color: 0xe4dfc8, roughness: 0.239 })
  const blue = new T.MeshStandardMaterial({ color: 0x23416a, roughness: 0.188 })
  const print = new T.MeshStandardMaterial({ color: 0xe5dfcb, roughness: 0.21, map: vine() })
  const all = { ceramic, blue, print }
  sets.set(k.scene, all)
  return all
}

export function tableware(k: Kit, p: T.Object3D, x: number, y: number, z: number, type: number) {
  const { mat } = k
  const { ceramic, blue, print } = porcelain(k)
  const ring = (height: number, r: number, w: number) =>
    (hoop(p, blue, x, y + height, z, r, w, 34).rotation.x = pi * 0.5)
  if (type === 0) {
    turn(
      p,
      ceramic,
      x,
      y,
      z,
      [
        [0, 0.005],
        [0.061, 0.004],
        [0.062, 0],
        [0.073, 0],
        [0.075, 0.006],
        [0.095, 0.008],
        [0.122, 0.018],
        [0.139, 0.032],
        [0.155, 0.036],
        [0.16, 0.039],
        [0.159, 0.042],
        [0.151, 0.043],
        [0.136, 0.038],
        [0.117, 0.024],
        [0.091, 0.015],
        [0.064, 0.013],
        [0, 0.013],
      ],
      48,
    )
    ring(0.042, 0.159, 0.0014)
    ring(0.0136, 0.069, 0.001)
    turn(
      p,
      print,
      x,
      y,
      z,
      [
        [0.139, 0.0401],
        [0.119, 0.0265],
      ],
      48,
    )
  } else if (type === 1) {
    turn(
      p,
      ceramic,
      x,
      y,
      z,
      [
        [0, 0],
        [0.044, 0],
        [0.046, 0.008],
        [0.053, 0.012],
        [0.062, 0.031],
        [0.065, 0.092],
        [0.069, 0.14],
        [0.066, 0.143],
        [0.063, 0.14],
        [0.059, 0.091],
        [0.056, 0.03],
        [0.041, 0.014],
        [0, 0.014],
      ],
      38,
    )
    turn(
      p,
      print,
      x,
      y,
      z,
      [
        [0.0654, 0.091],
        [0.0683, 0.125],
      ],
      38,
    )
    ring(0.141, 0.067, 0.0018)
    ring(0.027, 0.0612, 0.0015)
    bend(
      p,
      ceramic,
      [
        [x + 0.065, y + 0.119, z],
        [x + 0.096, y + 0.122, z],
        [x + 0.122, y + 0.101, z],
        [x + 0.112, y + 0.064, z],
        [x + 0.078, y + 0.043, z],
        [x + 0.061, y + 0.037, z],
      ],
      0.0082,
      21,
      9,
    )
  } else {
    const h = type === 2 ? 0.281 : 0.21
    const glaze = mat(type === 2 ? 0x425a53 : 0x835631, 'leather_white', 0.44)
    glaze.roughness = 0.28
    turn(
      p,
      glaze,
      x,
      y,
      z,
      [
        [0, 0.002],
        [0.067, 0],
        [0.076, 0.006],
        [0.081, h * 0.19],
        [0.082, h * 0.67],
        [0.08, h * 0.76],
        [0.064, h * 0.84],
        [0.055, h * 0.856],
        [0.055, h * 0.934],
        [0.063, h * 0.954],
        [0.061, h],
        [0.047, h],
        [0.047, h * 0.87],
        [0, h * 0.85],
      ],
      27,
    )
    turn(
      p,
      print,
      x,
      y,
      z,
      [
        [0.082, h * 0.32],
        [0.0825, h * 0.534],
      ],
      27,
    )
    turn(
      p,
      ceramic,
      x,
      y + h,
      z,
      [
        [0, -0.019],
        [0.042, -0.019],
        [0.045, 0.001],
        [0.064, 0.003],
        [0.059, 0.012],
        [0.045, 0.019],
        [0.014, 0.025],
        [0.013, 0.036],
        [0.019, 0.043],
        [0.017, 0.049],
        [0, 0.051],
      ],
      27,
    )
    ring(h + 0.006, 0.064, 0.0017)
  }
}

export function breakfast(k: Kit) {
  const { ceramic, blue, print } = porcelain(k)
  const { scene, group, mesh, mat, orb } = k
  const { random } = seeded(k, 3290)
  const tray = group(scene, -1.311, 0.893, -2.001)
  tray.rotation.y = 0.194
  // A rumpled tea towel. The bowl holds it down, and only the corners
  // beyond the contact ring lift clear of the tabletop.
  const cloth = mat(0xc4d9ea, 'hessian_380', 0.753).clone()
  cloth.side = T.DoubleSide
  cloth.normalScale.setScalar(0.39)
  cloth.vertexColors = true
  const sheet = new T.PlaneGeometry(0.519, 0.583, 56, 44)
  const pos = sheet.attributes.position
  const dye = []
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i)
    const loose = T.MathUtils.smoothstep(Math.hypot(u, v), 0.126, 0.256)
    const fold = 0.019 + 0.007 * Math.sin(u * 51 - 8 * v) + 0.008 * Math.cos(34 * v + 27 * u)
    const shift = 0.009 * Math.sin(u * 23 + v * 15) * loose
    pos.setXYZ(i, u + shift, 0.005 + fold * loose, 0.018 - v + shift)
    const line = Math.abs(Math.abs(u) - 0.211)
    const dark = line < 0.011 || Math.abs(line - 0.028) < 0.004
    dye.push(...(dark ? [0.091, 0.226, 0.324] : [1, 1, 1]))
  }
  sheet.setAttribute('color', new T.Float32BufferAttribute(dye, 3))
  sheet.computeVertexNormals()
  mesh(tray, sheet, cloth, 0, 0, 0, 1, 1, 1).castShadow = false
  turn(
    tray,
    ceramic,
    0,
    0.006,
    0,
    [
      [0, 0],
      [0.069, 0],
      [0.072, 0.014],
      [0.103, 0.034],
      [0.124, 0.056],
      [0.143, 0.097],
      [0.148, 0.118],
      [0.149, 0.125],
      [0.143, 0.127],
      [0.137, 0.114],
      [0.116, 0.061],
      [0.099, 0.044],
      [0.066, 0.029],
      [0.038, 0.025],
      [0, 0.024],
    ],
    56,
  )
  turn(
    tray,
    print,
    0,
    0.006,
    0,
    [
      [0.133, 0.075],
      [0.144, 0.097],
      [0.149, 0.12],
    ],
    56,
  )
  for (const [h, r] of [
    [0.132, 0.148],
    [0.028, 0.083],
  ])
    hoop(tray, blue, 0, h, 0, r, 0.0022, 47).rotation.x = pi * 0.5
  const silver = mat(0xb5b6ae, 'rust_coarse_01', 0.428).clone()
  silver.metalness = 0.788
  silver.roughness = 0.318
  silver.normalScale.setScalar(0.031)
  const spoon = group(tray, 0.013, 0.041, 0.009)
  spoon.rotation.set(0, 0.49, -0.051)
  mesh(spoon, orb, silver, 0, 0.001, 0, 0.087, 0.016, 0.052)
  bend(
    spoon,
    silver,
    [
      [0.028, 0.002, 0],
      [0.067, 0.03, 0],
      [0.147, 0.109, 0],
      [0.224, 0.162, 0],
    ],
    0.0066,
    18,
    9,
  )
  mesh(spoon, orb, silver, 0.217, 0.158, 0, 0.073, 0.008, 0.026).rotation.z = 0.594
  const cup = group(scene, 1.279, 0.893, -1.914)
  cup.rotation.y = -0.56
  tableware(k, cup, 0, 0, 0, 0)
  tableware(k, cup, 0, 0.014, 0, 1)
  const tea = mat(0x451d09).clone()
  tea.roughness = 0.104
  mesh(cup, k.cyl, tea, 0, 0.118, 0, 0.125, 0.002, 0.125)
  const crumb = mat(0xe8c285, 'decrepit_wallpaper')
  for (let j = 0; j < 55; j++) {
    const x = random(),
      r = 0.003 + random() ** 3 * 0.013
    const q = mesh(
      scene,
      k.rock,
      crumb,
      -1.219 + x * 0.891,
      0.891 + r * 0.259,
      -1.49 + Math.sin(x * 6.284) * 0.054 + random() * 0.183,
      r,
      0.63 * r,
      r * 1.46,
    )
    q.rotation.set(0, x * 43, r * 15)
  }
}
// Same vertical tongue-and-groove boards in all three views of the
// kitchen. Keep their width in metres through bends and narrow returns.
export function wainscot(k: Kit) {
  const paint = tiling(k.mat(0xb2e7e6, 'distressed_painted_planks'), 2.564, 3.448)
  paint.normalScale.setScalar(0.462)
  paint.roughness = 0.631
  return paint
}
export function pantry(k: Kit, p: T.Object3D, x: number, z: number, length: number) {
  const { box, mat, mesh, orb, random, group } = k
  const wood = wainscot(k)
  wood.color.multiplyScalar(0.782)
  const inset = mat(0x344c49)
  const timber = mat(0xb48c63, 'weathered_planks')
  const shelf = group(p, x, 0, z)
  const n = Math.ceil(length / 0.75)
  box(shelf, wood, 0, 0.487, 0, length, 0.976, 0.724)
  for (let i = 0; i < n; i++) {
    const cx = length * ((i + 0.5) / n - 0.5)
    box(shelf, inset, cx, 0.453, 0.363, length / n - 0.042, 0.66, 0.049)
    box(shelf, wood, cx, 0.451, 0.394, length / n - 0.153, 0.553, 0.043)
    box(shelf, wood, cx, 0.854, 0.397, length / n - 0.038, 0.14, 0.09)
    for (let y of [0.624, 0.857]) mesh(shelf, orb, mat(0xbf8739), cx, y, 0.465, 0.067, 0.067, 0.071)
  }
  eased(shelf, timber, 0, 1, 0.012, length + 0.16, 0.09, 0.917)
  for (const a of [-1, 1]) box(shelf, wood, a * (length * 0.5 - 0.052), 2.02, -0.12, 0.08, 1.97, 0.514)
  for (let row = 0; row < 3; row++) {
    const y = 1.79 + row * 0.56
    box(shelf, timber, 0, y, -0.12, length + 0.043, 0.078, 0.587)
    for (let i = 0; i < length / 0.284; i++) {
      const cx = -length * 0.5 + 0.219 + i * 0.259
      if (random() < 0.25 || cx > length * 0.5 - 0.17) continue
      if (i % 6 === 2) {
        const plate = mesh(shelf, k.cyl, mat(0xbecfce), cx, y + 0.203, -0.18, 0.31, 0.04, 0.31)
        plate.rotation.x = 1.28
        hoop(shelf, mat(0x315f72), cx, y + 0.208, -0.16, 0.138, 0.008, 22).rotation.x = -0.29
      } else tableware(k, shelf, cx, y + 0.04, -0.109, 1 + Math.floor(random() * 3))
    }
  }
}

export const post = [
  [0.044, 0],
  [0.071, 0.022],
  [0.064, 0.126],
  [0.032, 0.165],
  [0.038, 0.3],
  [0.067, 0.37],
  [0.041, 0.42],
  [0.033, 0.54],
  [0.058, 0.59],
  [0.054, 0.628],
  [0.074, 0.69],
  [0.07, 0.753],
  [0.064, 0.78],
  [0.064, 0.89],
]

export function worktable(k: Kit, p: T.Object3D) {
  const { box, mat, mesh, orb } = k
  const trim = mat(0x8b6845, 'wooden_floor_02')
  const pine = surfaceFinish(mat(0xc0b6aa, 'wood_floor_worn').clone(), 'wear')
  pine.roughness = 0.623
  pine.normalScale.setScalar(0.37)
  const tack = mat(0x42352b)
  for (const x of [-1.423, 1.423]) {
    for (const z of [-0.543, 0.543]) {
      turn(p, trim, x, 0, z, post, 14).scale.set(1, 0.96, 1)
      box(p, trim, x, 0.72, z, 0.138, 0.232, 0.138)
      mesh(p, orb, tack, x, 0.731, Math.sign(z) * 0.616, 0.034, 0.034, 0.014)
    }
    box(p, trim, x, 0.194, 0, 0.077, 0.079, 1.094)
    box(p, trim, x, 0.729, 0, 0.097, 0.17, 1.036)
  }
  box(p, trim, 0, 0.197, 0, 2.85, 0.064, 0.074)
  for (const d of [-1, 1]) box(p, trim, 0, 0.747, d * 0.55, 2.75, 0.147, 0.094)
  // Use a single cut of timber across each top, with a separate seam
  // and a different grain direction and offset on every board.
  for (let i = -2; i <= 2; i++) {
    const slab = eased(p, pine, 0, 0.851, i * 0.301, 3.417, 0.078, 0.299, 0.006)
    const { position: v, uv } = slab.geometry.attributes
    const offset = [0.729, 0.084, 0.546, 0.921, 0.242][i + 2]
    for (let j = 0; j < v.count; j++) {
      const x = v.getX(j),
        y = v.getY(j),
        z = v.getZ(j)
      const end = Math.abs(x) > 1.707
      const along = end ? z * (x > 0 ? -1 : 1) : x
      const across = Math.abs(y) < 0.033 && !end ? y : z
      uv.setXY(j, along * (i % 2 ? 0.221 : -0.207) + offset, 0.543 + across * 0.198 + 0.077 * i)
    }
  }
}

// From outside the window and across the living room the same table
// is visible, including the current placement of the two story props.
// This distant copy never becomes an inventory container or a hit target.
export function distantTable(k: Kit, table: T.Group, s: State) {
  worktable(k, table)
  const food = k.group(table)
  food.userData.transient = true
  const here = s.houseView
  if (here.sack) packet(k, k.group(food, -0.65, 0.893, 0.2), here.unfolded, true)
  if (here.bottle) bottle(k, k.group(food, 0.65, 0.893, 0.2), here.uncorked, here.water)
  tableware(k, table, -1.187, 0.892, -0.283, 2)
  tableware(k, table, -0.827, 0.892, -0.288, 0)
  tableware(k, table, 1.18, 0.892, -0.22, 1)
  tableware(k, table, 1.054, 0.892, 0.114, 0)
}
