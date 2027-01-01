import * as T from 'three'
import { caption, tatters } from './exhibition'
import { stores } from './stores'
import { type Kit, bend, eased, ember, hoop, localLight, shaft, tiling, turn } from './craft'
import { plinth, pavement } from './stonework'
import { hallFloor, fallout } from './vault'
import { arcade } from './undercroft'
import { layer } from './inscription'
import { tex } from './library'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi
// A glazed roof lantern. Set the deep curb, truss members and muntins at
// different heights. They project into the room under the actual sun.
function northLight(k: Kit, gallery: boolean) {
  const { scene, box, group, mat, random } = k
  const plaster = tiling(mat(0xe2dac3, 'damaged_plaster'), 4.85, 3.92, 'erosion')
  const timber = tiling(mat(0xb79b76, 'medieval_wood'), 3.28)
  const rib = mat(0x665a47, 'rust_coarse_01')
  const x = gallery ? 1.153 : 2.412,
    z = gallery ? -1.381 : -1.675
  const width = gallery ? 7.697 : 4.873,
    length = gallery ? 5.536 : 6.774
  const top = gallery ? 6.57 : 5.422
  const roof = group(scene, x, top, z)
  const slab = pavement(k, plaster, [{ x, z, width, length }], 6.662)
  slab.position.y = top + 0.219
  const glass = new T.MeshStandardMaterial({
    color: 0x9cbed6,
    roughness: 0.37,
    transparent: true,
    opacity: 0.142,
    side: T.DoubleSide,
    emissive: 0xc3e9f9,
    map: tex('worn_mossy_plasterwall'),
  })
  for (const d of [-1, 1]) {
    box(roof, plaster, d * (width * 0.5 + 0.058), 0.462, 0, 0.125, 1.23, length + 0.223)
    box(roof, plaster, 0, 0.463, d * (length * 0.5 + 0.059), width + 0.117, 1.251, 0.141)
    for (const h of [-0.161, 1.072]) {
      box(roof, timber, d * width * 0.5, h, 0, 0.211, 0.147, length + 0.367)
      box(roof, timber, 0, h, d * length * 0.5, width + 0.234, 0.229, 0.217)
    }
  }
  const stepsX = gallery ? 12 : 8,
    stepsZ = 10,
    dx = width / stepsX,
    dz = length / stepsZ
  for (let i = 0; i <= stepsX; i++) {
    const x = -width * 0.5 + dx * i
    box(roof, rib, x, 1, 0, i % 3 ? 0.047 : 0.099, 0.105, length)
    if (i % 4 === 0) {
      box(roof, timber, x, -0.127, 0, 0.168, 0.243, length)
      for (const d of [-1, 1])
        shaft(k, roof, rib, [x, 0.032, d * length * 0.477], [x, 0.923, d * length * 0.179], 0.039)
    }
    if (i === stepsX) break
    for (let j = 0; j < stepsZ; j += 2) {
      if (random() < 0.096) continue
      box(roof, glass, x + dx / 2, 1.047, -length * 0.5 + dz * (j + 1), dx, 0.012, dz * 2).castShadow = false
    }
  }
  for (let j = 0; j <= stepsZ; j++) {
    box(roof, rib, 0, 0.981, -length * 0.5 + j * dz, width, 0.084, j % 2 ? 0.033 : 0.066)
  }
  const bright = box(roof, ember(0xffebcc, 3.57), 0, 2.41, 0, width + 5, 0.031, length + 5)
  bright.castShadow = false
  bright.userData.noBake = true
  for (const d of [-1, 1]) {
    const beam = group(scene, d * 4.921, top - 0.148, 0)
    box(beam, timber, 0, 0, 0, 0.31, 0.312, 11.762)
    for (const x of [-0.143, 0.143]) box(beam, rib, x, -0.131, 0, 0.051, 0.052, 11.759)
  }
}

function walls(k: Kit, s: State) {
  const gallery = s.here === 122
  const { group, box, mat, scene } = k
  const top = gallery ? 6.57 : 5.422
  const plaster = tiling(
    mat(gallery ? 0xca8573 : 0xdfcfb1, gallery ? 'red_plaster_weathered' : 'worn_cracked_plaster'),
    3.631,
    3.946,
    'erosion',
  )
  const trim = tiling(
    mat(gallery ? 0x7e6553 : 0xb0b8a2, gallery ? 'dark_wood' : 'wood_peeling_paint_weathered'),
    2.738,
    3.248,
  )
  const timber = tiling(mat(0x986a47, 'medieval_wood'), 2.879)
  const brass = mat(0xbf8739)
  const sides = []
  for (let i = 0; i < 4; i++) {
    const side = group(scene)
    side.rotation.y = -i * pi * 0.5
    sides.push(side)
    const door = gallery ? i === 0 || i === 3 : i === 2
    const base = door ? 1.374 : 0
    for (const d of [-1, 1]) {
      const x = (base + 6.177) * 0.5 * d,
        w = 6.177 - base
      box(side, plaster, x, top * 0.5, -5.963, w, top + 0.07, 0.373)
      box(side, trim, x, 0.538, -5.755, w, 1.136, 0.149)
      for (let j = 0; j < 6; j++) {
        const u = x + ((0.5 + j) * w) / 6 - w * 0.5
        box(side, timber, u, 0.528, -5.654, w / 6 - 0.061, 0.763, 0.091)
        box(side, trim, u, 0.525, -5.594, w / 6 - 0.137, 0.672, 0.057)
      }
      for (const [y, t, z] of [
        [0.069, 0.138, 0.317],
        [0.145, 0.049, 0.273],
        [0.979, 0.084, 0.241],
        [1.067, 0.049, 0.398],
        [1.112, 0.066, 0.233],
      ])
        box(side, y === 1.067 && gallery ? brass : trim, x, y, -5.71, w, t, z)
      for (const height of [top - 0.687, top - 0.353]) {
        box(side, timber, d * 2.976, height, -5.701, 6.012, 0.171, 0.307)
        box(side, trim, d * 2.976, height + 0.074, -5.618, 6.012, 0.133, 0.327)
      }
      box(side, trim, d * 5.366, top * 0.5, -5.668, 0.318, top, 0.333)
      if (gallery) {
        for (let j = -1; j <= 1; j++)
          box(side, brass, d * 5.367 + j * 0.081, top * 0.496, -5.478, 0.025, top - 0.817, 0.04)
      }
    }
    if (door) {
      arcade(k, side, plaster, timber, 0, 2.418, -5.941, 1.166, top, 0.446, 0.214)
      for (const d of [-1, 1]) box(side, plaster, d * 1.273, 1.757, -7.792, 0.301, 4.312, 3.28)
      box(side, trim, 0, 3.902, -7.783, 2.581, 0.618, 3.242)
      box(side, trim, 0, -0.097, -7.969, 2.653, 0.182, 3.879)
      box(side, mat(0x100f0e), 0, 1.761, -9.448, 2.937, 4.271, 0.16)
      localLight(side, -0.223, 2.381, -7.901, i === 0 ? 0xffc993 : 0x92b3cf, 4.796, 5.066)
    }
  }
  hallFloor(k, gallery ? 'marble_tiles' : 'wooden_floor_02', gallery ? 0x99917e : 0xba9d89, 3.491, [], 0.486)
  northLight(k, gallery)
  return sides
}

// Marks left by stolen canvases. Some of the empty frames are still on
// their wires. The last one is a separate item and can be taken too.
function voids(
  k: Kit,
  p: T.Group,
  x: number,
  y: number,
  w: number,
  h: number,
  tilt: number,
  hasFrame: boolean,
  index: number,
) {
  const { group, box, mesh, mat, random, orb, place } = k
  const dark = mat(0x45352b, 'rust_coarse_01')
  const gold = mat(0xbf8739)
  const mount = group(p, x, y, -5.759)
  box(mount, tiling(mat(0xffd1bc, 'red_plaster_weathered'), 3.631, 3.946), 0, 0, 0, w, h, 0.009)
  const hook = h * 0.5 + 0.493
  mesh(mount, orb, dark, 0, hook, 0.015, 0.068, 0.068, 0.112)
  // Fix the plates to the wall below the lowest edge of even a tipped frame.
  const plaque = group(mount, 0, 1.294 - y, 0.027)
  plaque.rotation.z = random() * 0.05
  caption(k, plaque, index)
  if (!hasFrame) return
  const frame = group(mount, 0, 0, 0.096)
  frame.rotation.z = tilt
  tatters(k, frame, w, h, index)
  const mine = w / h > 1.24
  if (mine) {
    const out = place(frame, 'fancy_picture_frame_01', 0, -w * 0.386, 0, w * 1.03, 0, 'x', 0)
    out.scale.y = h / (0.768 * w)
  }
  for (const d of [-1, 1]) {
    bend(
      mount,
      dark,
      [
        [0, hook, 0.04],
        [w * d * 0.414, h * 0.289 + d * w * 0.4 * tilt, 0.082],
      ],
      0.007,
      3,
      4,
    )
    if (!mine) {
      for (let j = 0; j < 3; j++) {
        const t = j === 1 ? 0.11 : 0.019,
          Q = j * 0.059
        box(frame, j === 1 ? dark : gold, 0, d * (h * 0.5 + Q), 0.013, w + Q * 2, t, 0.094 + j * 0.03)
        box(frame, j === 1 ? dark : gold, d * (w * 0.5 + Q), 0, 0.014, t, h + Q * 2, 0.127 + j * 0.016)
      }
    }
  }
}

export function gallery(k: Kit, s: State) {
  const { box, group, scene, mat, block, place } = k
  const sides = walls(k, s)
  const gold = mat(0xbf8739),
    trim = mat(0x886345, 'dark_wood')
  const iron = mat(0x473730, 'rust_coarse_01')
  const cloth = mat(0xa22220, 'velour_velvet')
  const signature = sides[1]
  for (let i = 0; i < 4; i++) {
    const wall = sides[i]
    for (const d of [-1, 1]) {
      const portrait = i === 1 || (d === 1 && i !== 2)
      const x = (i === 1 ? 3.744 : 3.322) * d
      voids(
        k,
        wall,
        x,
        2.758,
        portrait ? 1.729 : 2.614,
        portrait ? 2.114 : 1.959,
        d === 1 ? 0.081 * i : -0.022,
        i === 1 || i === 3 || d > 0,
        i * 2 + (d > 0 ? 1 : 0),
      )
    }
  }
  voids(k, sides[2], 0, 3.014, 1.864, 2.687, 0.041, true, 8)
  voids(k, signature, 0, 2.703, 3.546, 2.338, 0, false, 9)
  const bars = group(signature, 0, 4.147, -5.414)
  for (const d of [-1, 1]) {
    bend(
      bars,
      gold,
      [
        [1.011 * d, 0, -0.362],
        [1.011 * d, 0.081, -0.143],
        [1.011 * d, 0.016, 0.106],
        [1.011 * d, -0.054, 0.236],
      ],
      0.019,
      8,
    )
  }
  box(bars, gold, 0, -0.043, 0.231, 2.773, 0.119, 0.144)
  box(bars, ember(0xffde94, 2.134), 0, -0.113, 0.237, 2.621, 0.033, 0.129).castShadow = false
  localLight(bars, 0, -0.481, 0.601, 0xffd594, 5.615, 6.695)
  for (const d of [-1, 1]) {
    const stanchion = group(signature, 1.878 * d, 0, -3.941)
    turn(stanchion, gold, 0, 0, 0, [
      [0, 0],
      [0.241, 0],
      [0.233, 0.047],
      [0.106, 0.082],
      [0.072, 0.132],
      [0.064, 0.204],
      [0.042, 0.279],
      [0.036, 0.904],
      [0.072, 0.933],
      [0.079, 0.983],
      [0.052, 1.036],
      [0, 1.076],
    ])
    k.mesh(stanchion, k.orb, gold, 0, 1.121, 0, 0.192, 0.192, 0.192)
    block(3.94, 1.878 * d, 0.399, 0.399)
    const base = group(signature, d * 4.714, 0, -4.477)
    base.rotation.y = -d * 0.843
    plinth(k, base, trim, 0.518, 1.098, gold)
    place(base, 'marble_bust_01', 0, 1.115, 0, 1.133)
    block(4.477, d * 4.714, 1.13, 1.13)
    place(scene, 'painted_wooden_bench', -1.464, 0, 3.887 * d, 1.673, d === 1 ? pi : 0, 'max')
    block(-1.464, 3.887 * d, 1.681, 0.689)
  }
  bend(
    signature,
    cloth,
    [
      [-1.889, 0.968, -3.943],
      [-1.04, 0.731, -3.907],
      [0, 0.624, -3.899],
      [1.04, 0.731, -3.915],
      [1.879, 0.968, -3.941],
    ],
    0.041,
    32,
    10,
  )
  block(3.953, 0, 0.056, 3.719)
  place(scene, 'Chandelier_02', -3.414, 3.616, 0, 1.621, 0.359)
  shaft(k, scene, iron, [-3.414, 5.16, 0], [-3.414, 6.676, 0], 0.043)
  localLight(scene, -3.413, 3.693, 0, 0xffd397, 6.65, 6.834)
  // Two discarded frames leaning against the back wall.
  for (const [x, height, tilt] of [
    [-4.428, 1.763, 0.033],
    [-3.508, 1.383, -0.151],
  ]) {
    const frame = group(scene, x, 0.033, 4.954 + tilt)
    frame.rotation.set(0.292, tilt, tilt)
    place(frame, 'fancy_picture_frame_01', 0, 0, 0, height, 0, 'y', 0)
  }
  fallout(k)
}

// A single pigment layer per surface keeps the draw count independent of
// the hundreds of flecks and the 69 different hues in the source description.
function pigment(
  k: Kit,
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  count: number,
  wall = true,
) {
  const { random } = k
  const layerMesh = layer(
    k,
    g,
    x,
    y,
    z,
    w,
    h,
    (c, W, H) => {
      const blot = (x: number, y: number, u: number, v: number) => {
        c.beginPath()
        c.ellipse(x, y, Math.max(0.1, u), Math.max(0.1, v), pi * random(), 0, tau)
        c.fill()
      }
      for (let j = 0; j < count; j++) {
        const a = W * (random() * 0.947 + 0.021)
        const b = H * (random() * 0.939 + 0.033)
        const index = (j * 29 + 5) % 69
        c.fillStyle =
          'hsl(' +
          (index * 360) / 69 +
          'deg ' +
          (47 + (j % 4) * 11) +
          '% ' +
          (37 + 14 * Math.sin(0.8 * index)) +
          '%)'
        const spread = (0.009 + random() ** 3 * 0.034) * Math.min(W, H)
        const slant = random() * tau
        for (let i = 0; i < 112; i++) {
          const d = random() ** 2 * spread * 3
          const r = 0.391 + random() ** 3 * spread * 0.57 * Math.max(0, 1 - d / (spread * 3))
          const phi = (random() - 0.5) * 4.89 + slant
          const x = a + d * Math.cos(phi) + d * Math.cos(slant)
          const y = b + d * Math.sin(phi) + d * Math.sin(slant)
          blot(x, y, r, r * (0.53 + random() * 0.638))
          if (wall && i % 19 === 0) {
            const v = random() * spread * 3 + 0.5
            c.fillRect(x, y, 1.8, v)
            blot(x + 1, y + v, 2, 3)
          }
        }
        if (j % 5 === 0) {
          c.save()
          c.translate(a, b)
          c.rotate(slant)
          for (let i = 0; i < 36; i++)
            c.fillRect(
              random() * spread * 0.6,
              spread * (random() - 0.5),
              spread * (0.5 + random() * 3.4),
              0.66 + random() * 2,
            )
          c.restore()
        }
      }
    },
    0.562,
  )
  if (!wall) layerMesh.rotation.x = -pi * 0.5
  return layerMesh
}

function flue(k: Kit) {
  const { scene, mat, box, place, block, group, mesh, rock, random } = k
  const g = group(scene, 2.387, 0, -5.177, 43)
  const brick = tiling(mat(0xa57460, 'brick_wall_005'), 2.331, 2.421, 'erosion')
  const soot = tiling(mat(0x493b34, 'brick_wall_005'), 2.583, 2.727, 'erosion')
  const limestone = tiling(mat(0xafa493, 'concrete_wall_005'), 3.441, 2.692, 'erosion')
  const black = mat(0x231b18, 'dark_rock_02')
  const iron = mat(0x584d45, 'rust_coarse_01')
  const char = mat(0x100f0e, 'medieval_wood')
  for (const d of [-1, 1]) {
    box(g, brick, d * 1.321, 0.873, 0.112, 0.61, 1.782, 1.431)
    box(g, soot, d * 1.076, 1.549, 0.076, 0.214, 3.466, 1.342)
    box(g, limestone, d * 1.344, 0.741, 0.912, 0.423, 1.491, 0.193)
    for (const h of [0.171, 1.371, 1.501]) box(g, limestone, d * 1.343, h, 0.956, 0.531, 0.135, 0.264)
    box(g, soot, d * 0.747, 3.51, 0, 0.639, 3.664, 0.657)
  }
  box(g, soot, 0, 2.344, -0.413, 2.069, 4.872, 0.164)
  box(g, limestone, 0, 0.086, 0.564, 3.913, 0.174, 1.84)
  box(g, soot, 0, 0.179, 0.337, 2.163, 0.096, 1.357)
  box(g, brick, 0, 3.613, 0.632, 2.991, 3.891, 0.518)
  box(g, limestone, 0, 1.633, 0.873, 3.27, 0.233, 0.246)
  for (const [h, w] of [
    [1.745, 3.421],
    [1.896, 3.613],
    [2.007, 3.667],
  ])
    box(g, limestone, 0, h, 0.958, w, 0.129, 0.328 + h * 0.063)
  box(g, mat(0x070609, '', 1, true), 0, 2.913, 0.106, 1.823, 0.053, 1.556)
  box(g, soot, 0, 1.637, 0.656, 2.056, 0.177, 0.813)
  for (const d of [-1, 1]) {
    turn(
      g,
      iron,
      d * 0.616,
      0.209,
      1.014,
      [
        [0.074, 0],
        [0.081, 0.106],
        [0.033, 0.131],
        [0.027, 0.426],
        [0.061, 0.475],
        [0.034, 0.548],
        [0, 0.551],
      ],
      14,
    )
    box(g, iron, d * 0.612, 0.299, 0.567, 0.051, 0.067, 1.047)
  }
  for (let j = -5; j <= 5; j++) box(g, iron, j * 0.134, 0.348, 0.592, 0.045, 0.038, 0.814)
  for (let i = 0; i < 44; i++) {
    const c = mesh(
      g,
      rock,
      black,
      random() * 1.881 - 0.913,
      0.218,
      0.171 + random() * 0.832,
      0.178,
      0.102,
      0.171,
    )
    c.rotation.y = tau * random()
  }
  for (let i = 0; i < 4; i++)
    shaft(
      k,
      g,
      char,
      [-0.77, 0.398 + i * 0.066, 0.648 + random() * 0.29],
      [0.798, 0.409 + i * 0.054, 0.51 + random() * 0.219],
      0.138,
    )
  place(g, 'antique_ceramic_vase_01', 1.174, 2.071, 0.91, 0.643)
  place(g, 'ceramic_vase_01', -1.111, 2.071, 0.953, 0.413)
  place(g, 'brass_vase_03', -0.759, 2.071, 0.942, 0.326)
  localLight(g, -1.113, 2.584, 2.061, 0xffc784, 6.672, 5.71)
  block(2.387, -4.564, 3.766, 1.816)
}

function easel(k: Kit, x: number, z: number, yaw: number, draw: boolean) {
  const { scene, group, mat, mesh, box, orb, block } = k
  const g = group(scene, x, 0, z)
  g.rotation.y = yaw
  const oak = mat(0xaf7850, 'medieval_wood')
  const edge = mat(0x483429, 'dark_wood')
  const canvas = mat(0xffefce, 'hessian_380')
  const brass = mat(0xbf8739)
  const stand = group(g, 0, 0, 0.415)
  stand.rotation.x = -0.155
  for (const d of [-1, 1]) {
    box(stand, oak, d * 0.406, 1.219, 0, 0.108, 2.527, 0.089).rotation.z = d * 0.205
    box(stand, edge, d * 0.331, 1.211, 0.062, 0.016, 2.391, 0.026).rotation.z = d * 0.205
    mesh(stand, orb, brass, d * 0.432, 0.97, 0.089, 0.062, 0.053, 0.03)
  }
  box(stand, oak, 0, 1.661, 0, 0.122, 2.431, 0.113)
  box(stand, oak, 0, 0.824, 0.141, 1.635, 0.087, 0.312)
  box(stand, edge, 0, 0.824, 0.306, 1.659, 0.117, 0.036)
  box(stand, oak, 0, 2.122, 0.12, 0.422, 0.079, 0.283)
  turn(stand, brass, 0, 2.224, 0.046, [
    [0, -0.074],
    [0.041, -0.067],
    [0.042, 0.036],
    [0.064, 0.048],
    [0.028, 0.068],
    [0, 0.065],
  ])
  box(g, oak, 0, 1.207, -0.493, 0.117, 2.612, 0.123).rotation.x = 0.399
  box(stand, oak, 0, 2.42, 0, 0.517, 0.089, 0.173)
  bend(
    g,
    edge,
    [
      [0.06, 0.644, -0.712],
      [0.304, 0.47, -0.214],
      [0.485, 0.667, 0.128],
    ],
    0.01,
    11,
  )
  if (draw) {
    eased(stand, canvas, 0, 1.477, 0.151, 1.641, 1.221, 0.087, 0.013)
    // The four brass tacks gather the corners of the paper against
    // the backing board. Leave a slight curl along the exposed edges.
    const paper = new T.MeshStandardMaterial({
      map: tex('west-study'),
      color: 0xf5ede2,
      roughness: 0.814,
      normalMap: tex('hessian_380.nr', 2.913),
      normalScale: new T.Vector2(0.089, 0.086),
      side: T.DoubleSide,
    })
    const sheet = new T.PlaneGeometry(1.552, 1.164, 46, 33)
    const pos = sheet.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / 0.776,
        v = pos.getY(i) / 0.582
      const radius = Math.hypot(Math.abs(u) - 0.945, Math.abs(v) - 0.924)
      const strain = T.MathUtils.smoothstep(radius, 0.021, 0.213)
      const curl = (0.019 + 0.016 * Math.cos(v * 6 + u)) * u ** 12 + 0.012 * v ** 10
      const ripple = 0.003 * Math.sin(9 * u + v * 6) + 0.0038 * Math.cos(14 * u - 3 * v)
      pos.setZ(i, strain * (0.008 + curl + ripple))
    }
    sheet.computeVertexNormals()
    mesh(stand, sheet, paper, 0, 1.476, 0.198, 1, 1, 1)
    for (const x of [-0.733, 0.733])
      for (const y of [-0.538, 0.538]) {
        mesh(stand, k.cyl, edge, x, 1.476 + y, 0.201, 0.013, 0.017, 0.013).rotation.x = pi * 0.5
        mesh(stand, k.orb, brass, x, 1.476 + y, 0.21, 0.041, 0.041, 0.014)
      }
  }
  block(x, z, 1.421, 1.051)
  return g
}

export function manual(k: Kit, g: T.Group) {
  const paper = k.mat(0xe4c08d, 'leather_white')
  const page = k.mesh(g, new T.PlaneGeometry(), paper, 0, 0, 0, 0.427, 0.594, 1)
  paper.side = T.DoubleSide
  page.castShadow = false
  layer(
    k,
    g,
    0,
    0,
    0.003,
    0.41,
    0.583,
    (ctx, W, H) => {
      ctx.fillStyle = '#231914'
      ctx.textAlign = 'center'
      ctx.font = 'bold 39px Georgia'
      ctx.fillText('Z O R K   I', W / 2, H * 0.192, W * 0.844)
      ctx.font = 'bold 12px Georgia'
      ctx.fillText('O W N E R ’ S    M A N U A L', W / 2, H * 0.286, W * 0.917)
      ctx.fillRect(W * 0.109, H * 0.333, W * 0.782, 1.49)
      ctx.font = 'bold 17px Georgia'
      ctx.fillText('Congratulations!', W / 2, H * 0.476, W * 0.782)
      ctx.font = '11px Georgia'
      const lines = [
        'You are the privileged owner of ZORK I:',
        'The Great Underground Empire, a self-contained',
        'and self-maintaining universe. If used and',
        'maintained in accordance with normal operating',
        'practices for small universes, ZORK will provide',
        'many months of trouble-free operation.',
      ]
      lines.forEach((t, i) => ctx.fillText(t, W * 0.5, H * (0.601 + i * 0.053), W * 0.833))
    },
    0.014,
  )
  k.mesh(g, k.orb, k.mat(0xbf8739), 0, 0.27, 0.007, 0.027, 0.027, 0.023)
}

export function studio(k: Kit, s: State) {
  const { scene, box, mat, group, place, mesh, orb, block, random } = k
  const side = walls(k, s)
  const wood = tiling(mat(0x8a7862, 'wood_peeling_paint_weathered'), 2.471)
  const gold = mat(0xbf8739)
  const cloth = mat(0xe2d4b9, 'hessian_380')
  const brass = mat(0xaba090, 'metal_plate_02')
  const palette = [0x8e3323, 0x212f4c, 0xb8751f, 0xc9bf98, 0x264432, 0x245959, 0x522130].map((c) => mat(c))
  pigment(k, scene, 0, 0.007, 0, 10.819, 10.853, 193, false)
  for (let i = 0; i < 4; i++) {
    if (i === 2) continue
    pigment(k, side[i], 0, 2.788, -5.761, 10.298, 3.251, 69)
    for (const d of [-1, 1]) pigment(k, side[i], d * 3.159, 0.562, -5.548, 3.667, 0.764, 16)
  }
  for (const d of [-1, 1]) pigment(k, side[2], d * 3.373, 2.838, -5.76, 3.66, 3.326, 21)
  const door = group(side[2], 1.135, 0, -5.564, 'south')
  door.rotation.y = 1.246
  box(door, wood, -1.146, 1.546, 0, 2.31, 3.099, 0.124)
  for (const d of [-1, 1]) {
    box(door, wood, -1.156 + d * 0.948, 1.557, 0.093, 0.135, 3.021, 0.112)
    box(door, wood, -1.156, 1.532 + d * 1.354, 0.105, 2.072, 0.157, 0.142)
  }
  pigment(k, door, -1.156, 1.562, 0.068, 1.749, 2.56, 44)
  mesh(door, orb, gold, -2.087, 1.214, 0.172, 0.105, 0.111, 0.118)
  block(-0.746, 4.484, 0.684, 2.421)
  flue(k)
  easel(k, -0.566, -0.263, 0.127, true)
  easel(k, -4.573, -1.551, 1.083, false)
  place(scene, 'painted_wooden_stool', -0.066, 0.004, 1.264, 0.586, 0.643)
  block(-0.066, 1.264, 0.53, 0.53)
  const desk = group(scene, -2.261, 0, -3.973)
  place(desk, 'painted_wooden_table', 0, 0, 0, 1.041)
  block(-2.261, -3.973, 2.647, 1.267)
  pigment(k, desk, 0, 1.046, 0, 2.443, 1.168, 29, false)
  place(desk, 'spray_paint_bottles', -0.623, 1.049, 0.116, 0.243, -0.73)
  place(desk, 'jug_01', 0.137, 1.042, -0.133, 0.398, 0.736)
  place(desk, 'marble_bust_01', 0.898, 1.045, 0.029, 0.793, -0.843)
  place(scene, 'wooden_bucket_01', -2.73, 0.004, -2.573, 0.469, 0.214)
  place(scene, 'wooden_broom', -5.064, 0, -4.119, 1.615, 0.637).rotation.z = 0.35
  place(scene, 'painted_wooden_chair_02', -3.792, 0, -2.648, 1.052, 0.721)
  stores(k, place(scene, 'steel_frame_shelves_01', 5.191, 0.022, 1.614, 2.637, -pi * 0.5), 2.637, 'gallery')
  block(5.191, 1.614, 0.842, 2.483)
  for (let i = 0; i < 6; i++) {
    const stack = group(scene, 3.21 + i * 0.222, 0.028, 4.96 - random() * 0.763)
    stack.rotation.set(0.224, -0.72 - random() * 0.92, 0.007)
    const h = 1.249 + random() * 0.776
    box(stack, cloth, 0, h / 2, 0, 1.086, h, 0.046)
    for (const d of [-1, 1]) {
      box(stack, wood, d * 0.47, h / 2, 0.036, 0.046, h, 0.045)
      box(stack, wood, 0, h / 2 + d * (h * 0.5 - 0.044), 0.036, 0.974, 0.07, 0.043)
    }
    box(stack, wood, 0, h / 2, 0.046, 0.055, h, 0.033)
  }
  block(3.985, 4.118, 1.776, 2.354)

  // Paint tins, a water jar full of brushes and a thumb-hole palette.
  for (let j = 0; j < 12; j++) {
    const near = j < 6
    const tin = near
      ? group(scene, 0.549 + random() * 0.741, 0.006, -0.703 + random() * 0.827)
      : group(desk, -1.1 + random() * 0.851, 1.05, -0.483 + random() * 0.536)
    const size = 0.449 + random() * 0.893
    tin.scale.setScalar(size)
    turn(tin, brass, 0, 0, 0, [
      [0, 0.002],
      [0.109, 0.002],
      [0.106, 0.164],
      [0.104, 0.173],
      [0.091, 0.169],
      [0.097, 0.046],
      [0, 0.027],
    ])
    const paint = palette[j % 7]
    mesh(tin, k.cyl, paint, 0, 0.134, 0, 0.198, 0.018, 0.198)
    hoop(tin, brass, 0, 0.164, 0, 0.105, 0.009, 19).rotation.x = pi * 0.5
    for (let i = 0; i < 5; i++) {
      const a = random() * tau,
        h = random() * 0.098
      mesh(tin, orb, paint, 0.107 * Math.sin(a), 0.165 - h * 0.5, 0.107 * Math.cos(a), 0.013, h, 0.017)
    }
    if (j === 0 || j === 6) {
      for (let i = 0; i < 7; i++) {
        const brush = group(tin, (random() - 0.5) * 0.072, 0.112, (random() - 0.5) * 0.073)
        brush.rotation.set((random() - 0.5) * 0.453, 0, (random() - 0.5) * 0.612)
        brush.scale.y = 0.663 + random() * 0.923
        box(brush, wood, 0, 0.119, 0, 0.012, 0.249, 0.013)
        box(brush, gold, 0, 0.26, 0, 0.022, 0.054, 0.016)
        box(brush, palette[i], 0, 0.311, 0, 0.023, 0.051, 0.019)
      }
    }
  }
  const board = group(scene, -1.786, 0.034, 0.731)
  board.rotation.y = -0.38
  const shape = new T.Shape()
  shape.absellipse(0, 0, 0.339, 0.213, 0, tau, false, 0)
  const slot = new T.Path()
  slot.absarc(0.153, -0.063, 0.051, 0, -tau, true)
  shape.holes.push(slot)
  mesh(
    board,
    new T.ExtrudeGeometry(shape, { depth: 0.012, bevelSize: 0.002, bevelThickness: 0.001 }),
    wood,
    0,
    0,
    0,
    1,
    1,
    1,
  ).rotation.x = -pi * 0.5
  for (let j = 0; j < 7; j++)
    mesh(
      board,
      orb,
      palette[j],
      0.269 * Math.sin(j * 0.633 - 2.415),
      0.016,
      0.166 * Math.cos(j * 0.633 - 2.415),
      0.091,
      0.022,
      0.058,
    )
  localLight(scene, -0.556, 2.565, -3.987, 0xf4dfba, 6.767, 5.842)
  fallout(k)
}
