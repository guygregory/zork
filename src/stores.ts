import * as T from 'three'
import { type Kit, bend, eased, hoop, seeded } from './craft'
import { metals } from './foundry'
import { gravel } from './geology'

type Stock = 'mill' | 'gallery' | 'hoist' | 'mine'

// Top faces measured on the five shelves of steel_frame_shelves_01. Build
// the displays for a 2.5 m unit and fit everything with the same anchor.
export function stores(kit: Kit, unit: T.Group, height: number, stock: Stock) {
  const k = seeded(kit, stock === 'mine' ? 188 : stock === 'mill' ? 224 : stock === 'hoist' ? 245 : 220)
  const { mat, mesh, cyl, random, group, box } = k
  const { steel, rust, rubber, verdigris, copper } = metals(k)
  const frame = group(unit)
  frame.scale.setScalar(height / 2.5)
  const [foot, low, waist, high, crown] = [0.06256, 0.29887, 0.5354, 0.77189, 0.99554].map((x) => 2.5 * x)
  const wood = mat(0x956e42, 'weathered_planks')
  const paper = mat(0xe1c58b, 'leather_white')
  const cord = mat(0x97704a, 'hessian_380')
  function tray(y: number, x: number, w: number, z: number) {
    const t = group(frame, x, y, z)
    box(t, wood, 0, 0.02, 0, w, 0.039, 0.416)
    for (const d of [-1, 1]) {
      box(t, wood, d * (w / 2 - 0.015), 0.093, 0, 0.031, 0.162, 0.409)
      box(t, wood, 0, 0.089, 0.198 * d, w, 0.135, 0.027)
      for (const s of [-1, 1]) box(t, rust, s * (w / 2 - 0.028), 0.094, d * 0.214, 0.038, 0.139, 0.011)
    }
    eased(t, steel, 0, 0.094, 0.221, w * 0.263, 0.053, 0.021, 0.007)
    box(t, paper, 0, 0.092, 0.235, w * 0.214, 0.031, 0.011)
    return t
  }
  function grease(x: number, y: number, z: number, h: number, paint: T.Material) {
    const tin = group(frame, x, y, z)
    tin.rotation.y = 0.273 - random() * 0.416
    tin.scale.setScalar(h / 0.24)
    mesh(tin, cyl, paint, 0, 0.117, 0, 0.203, 0.227, 0.203)
    for (const y of [0.008, 0.212, 0.229])
      hoop(tin, steel, 0, y, 0, 0.106, 0.008, 19).rotation.x = Math.PI * 0.5
    mesh(tin, cyl, rust, 0, 0.233, 0, 0.188, 0.009, 0.188)
    box(tin, paper, 0, 0.121, 0.101, 0.068, 0.093, 0.004)
    for (let j = 0; j < 4; j++)
      box(
        tin,
        j === 0 ? rust : rubber,
        0,
        0.147 - j * 0.014,
        0.104,
        0.047 - j * 0.004,
        j === 0 ? 0.009 : 0.003,
        0.003,
      )
    bend(
      tin,
      steel,
      [
        [-0.101, 0.174, 0],
        [-0.112, 0.09, 0.063],
        [0, 0.04, 0.113],
        [0.112, 0.09, 0.063],
        [0.101, 0.174, 0],
      ],
      0.004,
      15,
      4,
    )
    return tin
  }
  function spool(x: number, y: number, r: number, finish: T.Material) {
    const reel = group(frame, x, y, -0.038)
    for (const h of [0.019, 0.248]) {
      mesh(reel, cyl, wood, 0, h, 0, r * 2, 0.035, r * 2)
      mesh(reel, cyl, copper, 0, h, 0, r * 0.581, 0.038, r * 0.581)
    }
    mesh(reel, cyl, finish, 0, 0.131, 0, r * 1.723, 0.206, r * 1.723)
    for (let j = 0; j < 13; j++)
      hoop(reel, finish, 0, 0.046 + 0.0146 * j, 0, r * (0.832 + 0.032 * random()), 0.009, 19).rotation.x =
        Math.PI * 0.5
    bend(
      reel,
      finish,
      [
        [r * 0.68, 0.114, r * 0.541],
        [r * 0.484, 0.119, r * 0.916],
        [0, 0.083, 0.241],
        [-0.046, 0.036, 0.349],
        [-0.07, -0.102, 0.373],
        [-0.08, -0.194, 0.321],
      ],
      0.008,
      16,
      5,
    )
  }
  function gaskets(level: number, count: number) {
    for (let j = 0; j < count; j++) {
      const ring = hoop(
        frame,
        j % 4 ? rubber : copper,
        (random() - 0.5) * 0.92,
        level + 0.008 + random() * 0.014,
        (random() - 0.42) * 0.33,
        0.021 + random() * 0.076,
        0.008,
        18,
      )
      ring.rotation.x = Math.PI * 0.5 + 0.036 * random()
    }
  }
  if (stock === 'mill') {
    // Most of the valuable equipment has disappeared. One overturned tin,
    // a discarded seal and the old hose remain on the otherwise bare rack.
    gaskets(waist, 9)
    const tin = grease(0.11, foot + 0.116, 0.074, 0.241, rust)
    tin.rotation.set(0, -0.53, Math.PI * 0.5)
    const coil = group(frame, -0.293, low, -0.036)
    for (let j = 0; j < 4; j++) {
      const turn = hoop(coil, rubber, 0.002, j * 0.031 + 0.017, 0.011, 0.186, 0.016, 26)
      turn.rotation.x = Math.PI * 0.5
      turn.scale.set(1 + 0.097 * random(), 0.899, 1)
    }
    bend(
      coil,
      rubber,
      [
        [0.157, 0.087, 0.106],
        [0.271, 0.081, 0.132],
        [0.469, 0.046, 0.261],
        [0.542, 0.009, 0.361],
        [0.613, -0.226, 0.372],
        [0.521, -0.499, 0.424],
      ],
      0.016,
      21,
      7,
    )
    const label = box(frame, paper, -0.554, high - 0.134, 0.272, 0.077, 0.168, 0.003)
    label.rotation.z = 0.156
    hoop(frame, copper, -0.563, high - 0.044, 0.271, 0.018, 0.003, 12)
    return
  }
  if (stock === 'gallery') {
    const pigments = [0x413428, 0x612727, 0x506248, 0x244050, 0xbe8533].map((c) => mat(c, 'leather_white'))
    for (let j = 0; j < 5; j++) {
      const x = -0.462 + j * 0.224
      grease(x, waist, -0.081, 0.204 + random() * 0.041, pigments[j])
      grease(x + 0.01, waist, 0.117, 0.145 + random() * 0.052, pigments[(3 + j) % 5])
    }
    const trayBox = tray(low, -0.21, 0.633, 0)
    for (let j = 0; j < 17; j++) {
      const roll = group(trayBox, -0.232 + (j % 6) * 0.091, 0.04, -0.103 + Math.floor(j / 6) * 0.094)
      const h = 0.247 + random() * 0.229
      const theta = ((j % 6) - 2.5) * 0.062
      roll.rotation.set(0.126 * random(), 0.134 * random(), -theta)
      mesh(roll, cyl, j % 5 ? paper : cord, 0, h * 0.5, 0, 0.071, h, 0.071)
      mesh(roll, cyl, rubber, 0, h, 0, 0.047, 0.002, 0.047)
    }
    for (let j = 0; j < 6; j++) {
      const z = 0.037 * (j - 3)
      box(frame, cord, 0.033, foot + 0.236, z, 0.797, 0.469, 0.033)
    }
    for (let i = 0; i < 9; i++) {
      const x = -0.489 + i * 0.069
      const m = pigments[i % 5]
      const h = 0.258 + 0.123 * random()
      box(frame, m, x, high + h * 0.5, -0.003, 0.064, h, 0.31)
      for (const dh of [0.037, h - 0.04]) box(frame, copper, x, high + dh, 0.153, 0.058, 0.007, 0.009)
      box(frame, paper, x, high + h - 0.091, 0.153, 0.039, 0.067, 0.009)
    }
    for (let j = 0; j < 2; j++) grease(0.246 + j * 0.219, high, 0.091, 0.211 - j * 0.019, verdigris)
    return
  }
  const mine = stock === 'mine'
  const bin = tray(foot, -0.081, 0.941, 0.012)
  for (let i = 0; i < 28; i++) {
    const x = (random() - 0.5) * 0.802,
      z = (random() - 0.5) * 0.311
    const y = 0.113 + random() * 0.054
    if (mine) {
      const piece = mesh(bin, gravel[i % 5], i % 5 ? rubber : rust, x, y, z, 0.149, 0.142, 0.167)
      piece.rotation.set(random(), i, 0.47)
    } else
      mesh(bin, cyl, i % 3 ? steel : rust, x, y, z, 0.071, 0.163, 0.071).rotation.z = 1.2 + 0.62 * random()
  }
  gaskets(low, 6)
  spool(-0.289, waist, 0.219, mine ? cord : copper)
  if (!mine) {
    spool(0.207, waist, 0.204, rubber)
    spool(0.223, waist + 0.268, 0.187, copper)
  } else {
    grease(0.161, waist, -0.079, 0.314, verdigris)
    grease(0.371, waist, 0.122, 0.172, steel)
    tray(crown, 0.21, 0.618, -0.031)
  }
  // Numbered sample drawers and strap hinges.
  const count = mine ? 3 : 2
  for (let i = 0; i < count; i++) {
    const x = 0.381 - i * 0.387
    for (let j = 0; j < 2; j++) {
      const y = high + j * 0.172
      eased(frame, j === 0 ? rust : verdigris, x, y + 0.085, 0, 0.372, 0.168, 0.428, 0.011)
      box(frame, paper, x - 0.084, y + 0.087, 0.216, 0.109, 0.051, 0.012)
      bend(
        frame,
        steel,
        [
          [x + 0.032, y + 0.093, 0.216],
          [x + 0.056, y + 0.095, 0.254],
          [x + 0.119, y + 0.095, 0.254],
          [x + 0.14, y + 0.094, 0.211],
        ],
        0.008,
        7,
        6,
      )
    }
  }
}
