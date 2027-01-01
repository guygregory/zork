import { siding } from './clapboard'
import { slates, rainwater } from './slate'
import { enamel } from './enamel'
import { atticGlass } from './gable'
import { kitchenWindow } from './casement'
import * as T from 'three'
import { type Kit, seeded, bend, eased, ember, hoop, localLight, tiling, turn } from './craft'
import { canopy } from './foliage'

import type { State } from './world'
const pi = Math.PI

// The split grain of the rough joists over the windows runs lengthwise.
function cover(k: Kit, frame: T.Group, w: number, h: number, thick: number, variation: number) {
  const board = new T.BoxGeometry(w, h, thick, 12, 2, 1)
  const { position: p, uv } = board.attributes
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j)
    uv.setXY(
      j,
      ((variation % 9) + 0.49 + (0.841 * y) / h) / 9,
      (x / w + 0.5) * 0.872 + variation * 0.169 + z * 0.5,
    )
    const chip = Math.sin(x * 14.886 + variation) * 0.0031
    const tear = (Math.abs(x) > 0.477 * w ? 0.014 : 0) * Math.sin(31.73 * y + 11.432 * variation)
    p.setXYZ(j, x + tear, y + chip, z + 0.0041 * Math.cos(x * 3.64 + variation))
  }
  const timber = k.mat(0xf4e5cd, 'weathered_planks').clone()
  timber.color.setRGB(2.774, 2.435, 2.186)
  timber.userData.wear = true
  timber.normalScale.setScalar(0.483)
  const piece = k.mesh(frame, board, timber, 0, 0, 0, 1, 1, 1)
  return piece
}

function porch(k: Kit, p: T.Object3D) {
  const { group, mat, box, mesh, cyl, orb } = k
  const door = group(p, 0, 0, 0.124, 121)
  const varnish = tiling(mat(0xc5a67c, 'dark_wood'), 2.26, 2.68)
  varnish.roughness = 0.51
  const bead = enamel(mat(0x442b1e))
  const paint = enamel(mat(0xdfdec9), false)
  const brass = mat(0xbf8739)
  const hinge = mat(0x4e4a46, 'rust_coarse_01')
  const stone = tiling(mat(0xccbfa6, 'castle_wall_slates'), 2.639)
  const deck = tiling(mat(0xddd1bb, 'weathered_planks'), 2.3, 3.02)
  box(door, varnish, 0, 1.613, 0, 1.48, 2.503, 0.13)
  for (let j = 0; j < 3; j++) {
    for (let sign of [-1, 1]) {
      const x = sign * 0.349,
        y = 0.856 + 0.774 * j
      box(door, bead, x, y, 0.083, 0.572, 0.671, 0.044)
      box(door, varnish, x, y, 0.118, 0.518, 0.615, 0.061)
      box(door, bead, x, y, 0.151, 0.467, 0.562, 0.012)
    }
  }
  for (const sign of [-1, 1]) {
    box(door, paint, sign * 0.792, 1.584, 0.031, 0.138, 2.589, 0.289)
    box(door, bead, sign * 0.835, 1.55, 0.188, 0.017, 2.54, 0.016)
    box(door, hinge, -0.694, 1.552 + sign * 0.947, 0.168, 0.093, 0.28, 0.03)
    const plank = group(door, 0, 1.654, 0.269 + 0.058 * sign, 77)
    plank.rotation.z = sign * 0.654
    cover(k, plank, 2.467, 0.235, 0.09, 3 + sign)
    for (let d of [-1, 1])
      for (let j of [-1, 1])
        mesh(plank, cyl, hinge, 1.007 * d, 0.062 * j, 0.05, 0.029, 0.016, 0.029).rotation.x = pi * 0.5
  }
  box(door, paint, 0, 2.894, 0.049, 1.898, 0.147, 0.354)
  box(door, paint, 0, 2.991, 0.084, 2.087, 0.076, 0.419)
  box(door, brass, 0.599, 1.442, 0.155, 0.121, 0.273, 0.047)
  mesh(door, orb, brass, 0.599, 1.481, 0.225, 0.121, 0.111, 0.094)
  hoop(door, brass, 0, 2.19, 0.192, 0.093, 0.019)
  mesh(door, orb, brass, 0, 2.269, 0.171, 0.127, 0.154, 0.099)
  // Stepped plinth, worn tread lips and separately turned posts.
  box(p, stone, 0, 0.173, 0.919, 3.81, 0.346, 1.833)
  box(p, deck, 0, 0.366, 0.937, 3.895, 0.095, 1.955)
  for (let n = 0; n < 3; n++) {
    box(p, stone, 0, 0.056 + 0.065 * n, 2.756 - n * 0.332, 2.954, 0.139 + 0.131 * n, 0.437)
    box(p, deck, 0, 0.132 + n * 0.119, 2.756 - n * 0.332, 3.022, 0.066, 0.468)
  }
  const post = [
    [0, 0.4],
    [0.196, 0.4],
    [0.196, 0.475],
    [0.174, 0.517],
    [0.161, 0.587],
    [0.16, 0.629],
    [0.127, 0.638],
    [0.116, 0.723],
    [0.111, 1.25],
    [0.103, 2.491],
    [0.119, 2.61],
    [0.155, 2.662],
    [0.138, 2.712],
    [0.175, 2.789],
    [0.201, 2.818],
    [0.201, 2.966],
    [0, 2.966],
  ]
  const spindle = [
    [0.021, 0],
    [0.043, 0.082],
    [0.024, 0.21],
    [0.02, 0.38],
    [0.037, 0.507],
    [0.024, 0.58],
    [0.038, 0.645],
    [0.03, 0.784],
  ]
  for (const sign of [-1, 1]) {
    const x = sign * 1.573
    turn(p, paint, x, 0, 1.546, post)
    for (const y of [0.46, 2.974]) box(p, paint, x, y, 1.546, 0.441, 0.151, 0.446)
    for (let j = 0; j < 7; j++) turn(p, paint, x, 0.48, 0.23 + 0.176 * j, spindle, 10)
    for (let y of [0.479, 1.236]) box(p, paint, x, y, 0.779, 0.121, 0.093, 1.321)
    const wallLamp = group(p, sign * 1.184, 2.081, 0.169)
    box(wallLamp, hinge, 0, 0.059, -0.062, 0.145, 0.332, 0.087)
    bend(
      wallLamp,
      hinge,
      [
        [0, 0.142, -0.075],
        [0, 0.345, 0.071],
        [0, 0.343, 0.279],
        [0, 0.228, 0.279],
      ],
      0.018,
    )
    turn(
      wallLamp,
      hinge,
      0,
      0,
      0.258,
      [
        [0.18, 0.124],
        [0.189, 0.147],
        [0.086, 0.226],
        [0.044, 0.231],
        [0.027, 0.288],
        [0, 0.295],
      ],
      6,
    )
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3
      box(wallLamp, hinge, 0.128 * Math.sin(a), -0.032, 0.258 + 0.128 * Math.cos(a), 0.016, 0.335, 0.019)
    }
    mesh(wallLamp, cyl, hinge, 0, -0.198, 0.258, 0.31, 0.048, 0.307)
    mesh(wallLamp, cyl, ember(0xffba52, 3.059), 0, -0.033, 0.258, 0.218, 0.291, 0.219)
    localLight(wallLamp, 0, -0.033, 0.326, 0xffad4c, 1.72, 2.482)
  }
  box(p, deck, 0, 3.207, 0.988, 4.145, 0.198, 2.295)
  box(p, paint, 0, 3.087, 0.963, 4.042, 0.147, 2.18)
  box(p, paint, 0, 3.241, 2.137, 4.243, 0.117, 0.149)
  const roof = mat(0x383735)
  for (let sign of [-1, 1]) {
    const slope = group(p, sign * 1.02, 3.668, 0.934)
    slope.rotation.z = -sign * 0.363
    box(slope, roof, 0, 0, 0, 2.334, 0.14, 2.69)
    slates(k, slope, sign, true)
    box(p, paint, sign * 1.025, 3.645, 2.255, 2.304, 0.189, 0.159).rotation.z = -sign * 0.363
    for (let j = 0; j < 7; j++) box(p, paint, sign * 1.889, 3.001, 0.209 + j * 0.278, 0.113, 0.207, 0.092)
  }
  for (let j = 0; j < 6; j++) box(p, paint, 0, 3.354 + j * 0.113, 2.122, 3.21 - j * 0.553, 0.13, 0.131)
}
function climbing(k: Kit, p: T.Object3D, x: number, h: number) {
  const { random, mat } = k
  const twig = mat(0x463a28)
  const ivy = canopy(k, p)
  for (let j = 0; j < 6; j++) {
    const offset = x + (random() - 0.5) * 0.654
    const pts: number[][] = []
    let pos = offset
    for (let row = 0; row <= 17; row++) {
      const y = 0.122 + (row * (h - 0.147 * j)) / 17
      pos = T.MathUtils.clamp(pos + (random() - 0.5) * 0.397, offset - 0.587, offset + 0.587)
      const z = 0.162 + 0.044 * Math.sin(row * 0.778 + j)
      pts.push([pos, y, z])
      for (let q = 0; q < 5; q++) {
        const side = q % 2 === 0 ? 1 : -1
        const spread = (0.121 + random() * 0.389) * (1 - row * 0.021)
        ivy.spray(
          [pos, y, z],
          [pos + side * spread, y + 0.171 + random() * 0.167, z + random() * 0.094],
          0.218,
          1.31 + random() * 0.664,
          1.051,
        )
      }
    }
    bend(p, twig, pts, 0.016, 34, 5)
  }
  ivy.finish()
}
export function homestead(kit: Kit, s: State) {
  const k = seeded(kit, 4100 + s.here)
  const { box, mat, mesh, scene, cyl, block, group, random } = k
  const behind = s.here === 85
  const side = s.here === 137 || s.here === 209
  const g = group(scene, 0, 0, side ? -11.138 : -10.6, 65)
  g.rotation.y = side ? (s.here === 137 ? -pi * 0.5 : pi * 0.5) : behind ? pi : 0
  block(0, g.position.z, side ? 8.272 : 10.147, side ? 10.388 : 8.17)
  const slate = mat(0x7f8b98, 'grey_roof_tiles_02', 4)
  const clapboard = mat(0x977955, 'weathered_planks', 2.493)
  const trim = enamel(mat(0xe7e0cb)),
    louver = enamel(mat(0x31413b))
  const edgePaint = enamel(mat(0xdcd4bc))
  const brick = tiling(mat(0xc4aa9c, 'brick_wall_005'), 2.654)
  const iron = mat(0x474337, 'rust_coarse_01')
  const pane = new T.MeshStandardMaterial({ color: 0x354049, metalness: 0.62, roughness: 0.16 })
  const shadow = mat(0x121614)
  const foundation = tiling(mat(0xbeb8a8, 'castle_wall_slates'), 2.519)
  function windowAt(p: T.Group, x: number, y: number, upper = false, kitchen = false, staff = false) {
    const wid = kitchen ? 1.703 : upper ? 0.984 : 1.311
    const h = upper ? 1.26 : 1.619
    const id = kitchen ? 243 : staff ? 213 : 0
    const win = group(p, x, y, 0.108, id)
    if (kitchen) kitchenWindow(k, s, win, wid, h)
    else {
      box(win, shadow, 0, 0, -0.037, wid + 0.181, h + 0.17, 0.151)
      const glass = upper ? atticGlass() : pane
      box(win, glass, 0, 0, 0.043, wid, h, 0.024)
    }
    for (const sign of [-1, 1]) {
      box(win, trim, sign * wid * 0.5, 0, 0.074, 0.107, h + 0.176, 0.194)
      box(win, trim, 0, sign * h * 0.5, 0.062, wid + 0.235, 0.087, 0.147)
      box(win, trim, 0, sign * (h * 0.5 + 0.074), 0.091, wid + 0.446, 0.097, 0.296)
      box(win, trim, 0, sign * (h * 0.5 + 0.136), 0.104, wid + 0.539, 0.046, 0.341)
      box(win, louver, sign * (wid * 0.5 + 0.256), 0, 0.052, 0.359, h + 0.079, 0.1)
      box(win, edgePaint, sign * (wid * 0.5 + 0.441), 0, 0.103, 0.028, h + 0.097, 0.081)
      for (let n = 0; n < 14; n++)
        box(
          win,
          louver,
          sign * (wid * 0.5 + 0.256),
          (n / 14 - 0.46) * h,
          0.11,
          0.316,
          0.031,
          0.061,
        ).rotation.x = 0.43
      if (!kitchen) {
        box(win, trim, (sign * wid) / 6, 0, 0.081, 0.034, h - 0.076, 0.057)
        box(win, trim, 0, sign * h * 0.231, 0.083, wid, 0.033, 0.061)
      }
    }
    if (!kitchen) box(win, trim, 0, 0, 0.108, wid + 0.031, 0.054, 0.097)
    if (!kitchen && !upper) {
      for (let q = 0; q < 3; q++) {
        const timber = group(win, 0, (q - 1) * 0.433, 0.223 + 0.036 * q, staff ? 77 : 0)
        timber.rotation.z = (random() - 0.5) * 0.37
        cover(k, timber, wid + 0.304, 0.197 + random() * 0.087, 0.051, Math.floor(17 + x * 3.4 + y + q))
        for (const d of [-1, 1])
          mesh(timber, cyl, iron, d * wid * 0.5, 0, 0.029, 0.034, 0.016, 0.034).rotation.x = pi * 0.5
      }
    }
  }
  if (!behind) box(g, foundation, 0, 0.212, 0, 10.21, 0.553, 8.178)
  else {
    // The kitchen floor is lower than the masonry sill. Use a perimeter
    // plinth so the table legs and cabinets reach the floor inside.
    for (const d of [-1, 1]) {
      box(g, foundation, 0, 0.212, d * 3.982, 10.21, 0.553, 0.214)
      box(g, foundation, d * 5.018, 0.212, 0, 0.174, 0.553, 7.761)
    }
    box(g, foundation, 0, 0.037, 0, 9.863, 0.139, 7.752)
  }
  const kitchenX = 3.228,
    kitchenY = 1.664
  if (!behind) box(g, clapboard, 0, 2.969, 0, 9.916, 5.064, 7.927)
  else {
    // Cut the solid core and the lap siding through to the kitchen.
    box(g, clapboard, 0, 2.969, 2.548, 9.916, 5.064, 2.815)
    box(g, clapboard, 0, 4.249, -1.421, 9.916, 2.589, 5.036)
    box(g, clapboard, 0, 0.62, -3.836, 9.916, 0.398, 0.206)
  }
  for (let n = 0; n < 4; n++) {
    const slope = n % 2 === 0
    if ((!side && n === (behind ? 0 : 2)) || (side && n === (s.here === 137 ? 3 : 1))) continue
    const plane = group(g)
    plane.rotation.y = n * pi * 0.5
    const wide = slope ? 10 : 8
    const wall = group(plane, 0, 0, slope ? 4 : 5)
    siding(k, wall, wide, slope, behind && n === 2)
    for (const sign of [-1, 1]) {
      box(wall, trim, sign * (wide * 0.5 - 0.038), 2.906, 0.076, 0.166, 5.108, 0.133)
      windowAt(
        wall,
        sign * (slope ? kitchenX : 1.898),
        kitchenY,
        false,
        behind && n === 2 && sign === 1,
        !slope,
      )
      windowAt(wall, sign * (slope ? 3.228 : 1.898), 4.22, false, false, !slope)
    }
    if (!slope) {
      // Tuck the rafter tails against the underside of the sloping
      // deck, clear of both the courses and the gutter.
      for (let i = 0; i < 19; i++) box(wall, trim, -3.93 + i * 0.437, 5.123, 0.161, 0.115, 0.183, 0.334)
      rainwater(k, wall, iron)
      climbing(k, wall, 2.814, 4.281)
      continue
    }
    for (let i = 0; i < 3; i++)
      box(wall, trim, 0, 5.366 + i * 0.064, 0.098, 10.176 + 0.123 * i, 0.074, 0.186 + 0.075 * i)
    for (let i = 0; i < 38; i++) box(wall, trim, i * 0.265 - 4.903, 5.287, 0.127, 0.096, 0.109, 0.157)
    if (n === 0) {
      porch(k, wall)
      if (s.here === 64) {
        block(0, -5.57, 3.811, 1.952)
        block(0, -4.213, 2.737, 0.976)
      }
    }
    windowAt(wall, 0, 6.764, true)
    climbing(k, wall, n === 0 ? -4.613 : -4.486, 4.628)
    climbing(k, wall, n === 0 ? 2.034 : 1.043, 2.743)
  }
  for (let d of [-1, 1]) {
    const half = group(g, d * 2.673, 7.054, 0)
    half.rotation.z = -d * 0.592
    box(half, slate, 0, 0, 0, 6.513, 0.176, 9.086)
    slates(k, half, d)
    for (let sign of [-1, 1]) {
      box(half, trim, 0, -0.092, sign * 4.525, 6.579, 0.254, 0.158)
      box(half, trim, 0, 0.031, sign * 4.582, 6.633, 0.067, 0.105)
      box(half, louver, 0, -0.236, sign * 4.397, 6.512, 0.081, 0.347)
    }
  }
  mesh(g, cyl, slate, 0, 9.001, 0, 0.241, 9.318, 0.243).rotation.x = pi * 0.5
  box(g, brick, 3.162, 7.646, -1.12, 0.973, 4.343, 0.978)
  for (const y of [9.412, 9.667, 9.804]) box(g, brick, 3.162, y, -1.12, 1.172, 0.137, 1.181)
  for (const x of [2.944, 3.377]) {
    mesh(g, cyl, brick, x, 10.011, -1.12, 0.328, 0.453, 0.328)
    mesh(g, cyl, brick, x, 10.211, -1.12, 0.371, 0.109, 0.371)
    mesh(g, cyl, shadow, x, 10.259, -1.12, 0.267, 0.021, 0.267)
  }
  // Step the flashing up the courses at both exposed returns.
  for (let d of [-1, 1]) {
    box(g, iron, 3.162 + d * 0.49, 7.019 - d * 0.319, -1.12, 0.094, 0.286, 1.127)
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 0.17
      box(g, iron, 3.162 + x, 7.036 - 0.665 * x, -1.12 + 0.516 * d, 0.181, 0.293, 0.047)
    }
  }
}
