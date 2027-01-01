import * as T from 'three'
import { type Kit, bend, ember, hoop, localLight, tiling, turn } from './craft'
import { pantry, distantTable, wainscot } from './scullery'
import type { State } from './world'

const pi = Math.PI
// Inside the right-hand bay, the kitchen table faces the viewer from the
// other side. Place a real door and a short return of the drawing room
// behind it. The table, chair backs and far wall shift by different amounts
// as the player moves from one end of the sill to the other.
export function inside(k: Kit, win: T.Group, s: State) {
  const { group, mat, box, cyl, mesh, orb, place } = k
  const g = group(win, 0, -1.462, -0.279)
  g.scale.setScalar(0.67)
  const floor = tiling(mat(0xb89e84, 'weathered_planks'), 3.28)
  const brass = mat(0xbf8739)
  const iron = mat(0x675547, 'rust_coarse_01')
  const paint = tiling(mat(0xe7d7bd, 'worn_plaster_wall'), 3.84, 3.056)
  const wood = tiling(mat(0x70452a, 'dark_wood'), 2.478)
  const blue = wainscot(k)
  const green = mat(0x435d54)
  const ash = mat(0x2f231d)
  const paper = tiling(mat(0xd3b985, 'decrepit_wallpaper'), 3.11, 2.94)
  const left = -5.704,
    right = 2.346,
    back = -5.672
  const mid = 0.5 * (left + right)
  box(g, floor, mid, -0.005, -3.385, right - left + 0.21, 0.129, 7.032)
  box(g, floor, mid, 3.979, -3.385, right - left + 0.21, 0.129, 7.032)
  for (const x of [-4.029, -1.99, 0.032, 2.041]) box(g, wood, x, 3.804, -3.337, 0.147, 0.221, 6.942)
  for (const z of [-1.211, -3.306, -5.432]) box(g, wood, mid, 3.811, z, right - left, 0.189, 0.146)
  // Trim and panel the returns as well as the wall directly in sight.
  function panels(x: number, z: number, length: number, yaw: number) {
    const p = group(g, x, 0, z)
    p.rotation.y = yaw
    box(p, paint, 0, 2.414, -0.065, length, 3.134, 0.151)
    box(p, blue, 0, 0.534, -0.031, length, 0.956, 0.158)
    box(p, green, 0, 1.003, 0.047, length, 0.091, 0.176)
    box(p, wood, 0, 1.06, 0.054, length, 0.038, 0.187)
    box(p, green, 0, 0.123, 0.039, length, 0.134, 0.146)
    const count = Math.ceil(length / 0.724)
    for (let i = 0; i < count; i++)
      box(p, green, (i / count - 0.5) * length, 0.544, 0.063, 0.052, 0.848, 0.046)
    return p
  }
  panels(left, -2.819, 5.961, pi * 0.5)
  const facing = panels(right, -2.819, 5.961, -pi * 0.5)
  // Daylight catches on the exposed edges of the boards in the north wall.
  const daylight = ember(0xffdeb2, 3.148)
  const paintwork = mat(0xd8ceb7)
  for (const x of [-1.22, 0.817]) {
    const frame = group(facing, x, 2.277, 0.071)
    box(frame, daylight, 0, 0, 0, 1.548, 2.198, 0.035)
    for (const d of [-1, 1]) {
      box(frame, paintwork, d * 0.797, 0, 0.075, 0.111, 2.438, 0.234)
      box(frame, paintwork, 0, d * 1.142, 0.078, 1.751, 0.117, 0.237)
      box(frame, paintwork, d * 0.246, 0, 0.063, 0.032, 2.278, 0.061)
      box(frame, paintwork, 0, d * 0.516, 0.06, 1.532, 0.046, 0.061)
    }
    box(frame, paintwork, 0, 0, 0.116, 1.536, 0.093, 0.129)
    for (let i = -1; i <= 1; i++) {
      box(frame, wood, 0, i * 0.644, 0.036, 1.556, 0.173, 0.032).rotation.z = 0.084 * (i ? 1 : -1)
    }
  }
  localLight(g, 1.967, 2.476, -3.691, 0xffdeb0, 5.492, 4.066)
  // The cooking range and shelves run along the same hand as in the
  // playable kitchen. From the garden, the stair is behind the reveal.
  const shelf = group(g, left + 0.581, 0, -2.419)
  shelf.rotation.y = pi * 0.5
  pantry(k, shelf, 0, 0, 4.17)
  const rack = group(g, -2.866, 1.883, -1.242)
  box(rack, wood, 0, 0.839, 0, 1.613, 0.065, 0.133)
  for (let j = -1; j <= 1; j++) {
    const pan = group(rack, 0.457 * j, 0, 0.017)
    pan.rotation.z = 0.037 + j * 0.047
    mesh(pan, cyl, brass, 0, 0.246, 0, 0.408, 0.094, 0.408).rotation.x = pi * 0.5
    mesh(pan, cyl, iron, 0, 0.245, 0.052, 0.326, 0.025, 0.326).rotation.x = pi * 0.5
    box(pan, iron, 0, 0.572, 0, 0.059, 0.372, 0.051)
    hoop(pan, brass, 0, 0.798, 0, 0.043, 0.01, 15)
  }
  for (const [a, b] of [
    [left, -0.993],
    [0.993, right],
  ]) {
    panels(0.5 * (a + b), back, b - a, 0)
  }
  box(g, paint, 0, 3.394, back, 2.032, 1.086, 0.147)
  for (const d of [-1, 1]) {
    box(g, wood, d * 1.016, 1.477, back, 0.19, 2.972, 0.345)
    box(g, green, d * 1.146, 1.522, back + 0.132, 0.058, 3.017, 0.087)
    box(g, wood, 0, 2.974 + d * 0.077, back + 0.077, 2.444, 0.087, 0.259)
  }
  const next = group(g, 0, 0, -6.274)
  box(next, paper, 0, 1.971, -0.491, 3.146, 3.956, 0.149)
  box(next, wood, 0, 0.471, -0.367, 3.151, 0.944, 0.181)
  for (const d of [-1, 1]) {
    box(next, paper, d * 1.482, 2.027, 0.051, 0.172, 4, 1.168)
    box(next, wood, d * 0.921, 1.442, -0.159, 0.097, 2.752, 0.394)
  }
  for (let j = 0; j < 4; j++) {
    const h = 0.681 + 0.413 * j
    box(next, wood, 0, h, -0.162, 1.871, 0.061, 0.39)
    for (let i = 0; i < 19; i++) {
      const u = Math.sin(i * 3.7 + 5.481 * j)
      if (u < -0.897) continue
      const w = 0.294 + u * 0.061
      const x = (i - 9) * 0.091
      box(next, i % 3 ? ash : green, x, h + 0.031 + w * 0.5, -0.151, 0.083, w, 0.312)
      box(next, brass, x, h + 0.067, 0.007, 0.071, 0.008, 0.008)
    }
  }
  localLight(next, -0.596, 2.451, 0.42, 0xffb26a, 2.016, 1.79)
  const table = group(g, 0, 0.058, -3.167)
  table.rotation.y = pi
  distantTable(k, table, s)
  for (const [x, z, yaw] of [
    [-1.429, -4.052, -0.052],
    [0.794, -4.426, 0.243],
    [-2.056, -2.427, 2.033],
  ]) {
    place(g, 'painted_wooden_chair_02', x, 0.065, z, 1.187, yaw)
  }
  const light = group(g, 0.096, 2.774, -3.27)
  mesh(light, cyl, iron, 0, 0.657, 0, 0.031, 1.138, 0.031)
  for (const y of [0.111, 0.277, 1.007]) mesh(light, cyl, brass, 0, y, 0, 0.112, 0.061, 0.112)
  turn(light, iron, 0, 0, 0, [
    [0.398, -0.023],
    [0.391, 0.016],
    [0.284, 0.082],
    [0.197, 0.217],
    [0.099, 0.236],
    [0.088, 0.288],
    [0.021, 0.308],
  ])
  hoop(light, brass, 0, -0.012, 0, 0.397, 0.017).rotation.x = pi * 0.5
  mesh(light, orb, ember(0xffd38c, 5.434), 0, -0.036, 0, 0.262, 0.221, 0.255).castShadow = false
  bend(
    light,
    ash,
    [
      [0, 1.097, 0],
      [0.083, 0.702, 0.004],
      [0, 0.19, 0],
    ],
    0.011,
    9,
    5,
  )
  localLight(light, 0, -0.104, -0.158, 0xffbc77, 9.731, 4.361)
}
