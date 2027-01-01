import type * as T from 'three'
import { type Kit, bend, ember, localLight, shaft, tiling } from './craft'
import { gauge, metals, pendant, pipe, valve } from './foundry'
import { lettering } from './inscription'
import { turbineHall } from './turbine'
import { damPrint } from './print'
import type { State } from './world'

// Both private passageways lead to the same machine room. The view from
// the north door takes in the panel, the east door looks along the headers.
// Keep these distant fixtures outside the selection and collision trees.
export function throughDoor(k: Kit, p: T.Group, s: State, n: number) {
  const { group, mat, box, mesh, cyl, orb } = k
  const { rust, steel, rubber, verdigris, copper } = metals(k)
  const toWorks = s.here === 120
  const day = toWorks && n === 2
  const stone = tiling(mat(0xc9bdab, 'concrete_wall_005'), 2.81)
  const back = group(p, 0, 0, -4.498)
  const sign = toWorks ? -1 : 1
  box(back, stone, 0, -0.129, -1.77, 6.91, 0.231, 5.81)
  // The double sill hides the joint between the tiled floor and bricks.
  box(p, steel, 0, 0.009, 0.062, 2.267, 0.027, 0.384)
  for (const z of [-0.054, 0.185]) box(p, copper, 0, 0.027, z, 2.142, 0.011, 0.018)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const y = 2.914 - 0.151 * j
      pipe(k, p, j % 2 ? rust : verdigris, [d * 1.001, y, 0.03], [d * 1.001, y, -4.718], 0.043, 1)
    }
    for (const z of [-0.922, -3.202]) {
      box(p, steel, d * 1.017, 2.73, z, 0.169, 0.603, 0.042)
      box(p, rust, d * 0.921, 2.728, z, 0.043, 0.667, 0.028)
    }
    box(back, rust, d * 1.115, 1.668, 0.112, 0.148, 3.35, 0.193)
    box(back, verdigris, d * 1.11, 0.16, 0.124, 0.226, 0.323, 0.247)
  }
  box(back, steel, 0, 3.11, 0.116, 2.264, 0.219, 0.181)
  // The local coordinates below are relative to the far end of the passage.
  if (day) {
    // A slice of the bright dam crest and the same rails as on the crown.
    for (const d of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        box(back, stone, d * 1.392, 0.178, -j * 1.314, 0.439, 0.364, 0.394)
        box(back, rust, d * 1.392, 0.681, -j * 1.314, 0.082, 1.139, 0.077)
      }
      for (const h of [0.734, 1.211])
        shaft(k, back, verdigris, [d * 1.392, h, 0.09], [d * 1.392, h, -4.122], 0.078)
    }
    box(back, stone, 0, -0.173, -10.159, 9.261, 0.287, 13.441)
    // The southern turbine tower and a pair of silhouetted trusses. Keep
    // a strip of blue behind them to show the height of the dam.
    for (const d of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        box(back, rust, d * 3.673, 0.681, -4.176 - i * 2.32, 0.074, 1.337, 0.087)
        for (const h of [0.729, 1.211])
          box(back, verdigris, d * 3.673, h, -5.307 - i * 2.32, 0.061, 0.058, 2.343)
      }
      const span = group(back, d * 3.18, 0, -8.336)
      for (const x of [-0.19, 0.19]) box(span, steel, x, 2.444, 0, 0.123, 4.923, 0.121)
      for (let j = 0; j < 11; j++) {
        const cross = box(span, rust, 0, 0.227 + j * 0.429, 0, 0.082, 0.604, 0.081)
        cross.rotation.z = (j % 2 ? 1 : -1) * 0.713
      }
      for (let j = 0; j < 2; j++) {
        const sill = box(back, steel, d * 2.616, 1.353 + j * 0.342, -14.371, 0.52, 0.121, 0.354)
        sill.rotation.y = d * 0.056
      }
    }
    const turbine = group(back, 0, 0, -15.707)
    const masonry = tiling(mat(0xd4c3ac, 'concrete_wall_005'), 3.163, 3.183, 'erosion')
    box(turbine, masonry, 0, 6.23, -0.783, 6.683, 3.798, 2.022)
    for (const y of [4.924, 5.094, 7.931, 8.254]) box(turbine, rust, 0, y, -0.022, 7.542, 0.194, 1.342)
    for (let i = -2; i <= 2; i++) {
      const x = 1.118 * i
      box(turbine, rubber, x, 6.473, 0.251, 0.86, 2.216, 0.242)
      for (let j = -2; j <= 2; j++) box(turbine, steel, x, 6.478 + j * 0.382, 0.394, 0.951, 0.068, 0.126)
    }
    turbineHall(k, group(turbine, 0, 0, 0.236), true)
    for (const d of [-1, 1]) box(turbine, masonry, d * 2.984, 4.036, 0.437, 0.506, 8.258, 0.737)
    box(back, steel, 0, 4.861, -8.352, 6.816, 0.197, 0.481)
    for (let i = 0; i < 6; i++) {
      box(back, rust, 0, -0.014, -2.111 - i * 2.367, 8.281, 0.012, 0.047)
    }
    pipe(k, back, steel, [-3.417, 1.746, -8.31], [-3.417, 1.761, -14.31], 0.236, 2)
    // Looking over the pressure console from behind.
    box(back, verdigris, -1.127, 0.931, -6.576, 1.153, 1.813, 0.474)
    for (let i = 0; i < 5; i++) box(back, rust, -1.125, 0.814 + i * 0.143, -6.29, 0.812, 0.041, 0.056)
    for (const d of [-1, 1]) box(back, copper, -1.127 + d * 0.536, 1.179, -6.321, 0.027, 1.303, 0.044)
    mesh(back, cyl, rust, -1.127, 1.898, -6.576, 0.276, 0.293, 0.276)
    mesh(back, cyl, copper, -1.127, 2.088, -6.576, 0.336, 0.141, 0.336)
    pipe(k, back, rust, [1.151, 0.072, -6.751], [1.151, 1.549, -6.751], 0.121, 2)
    valve(k, back, 1.151, 1.534, -6.341, 0.336, 0.074)
    localLight(back, 1.328, 3.166, -12.622, 0xffdeac, 44.23, 8.37)
    const cable = bend(
      back,
      rubber,
      [
        [-3.7, 3.41, -3.67],
        [0.03, 2.67, -3.737],
        [3.611, 3.13, -3.721],
      ],
      0.026,
    )
    cable.castShadow = false
    const sun = box(back, ember(0xcadfff, 2.829), 0, 4.178, -18.931, 46, 24, 0.026)
    sun.castShadow = false
    sun.userData.noBake = true
    return
  }
  const teal = tiling(mat(0x75aea9, 'blue_plaster_weathered'), 2.71, 2.964, 'erosion')
  const brick = tiling(mat(0xd7c3a9, 'damaged_plaster'), 3.14, 3.2, 'erosion')
  box(back, brick, 0, 2.381, -3.863, 7.864, 5.002, 0.443)
  box(back, teal, 0, 0.833, -3.62, 7.493, 1.716, 0.185)
  box(back, steel, 0, 1.699, -3.496, 7.26, 0.069, 0.166)
  box(back, stone, 0, 4.451, -1.876, 7.439, 0.318, 4.61)
  for (const d of [-1, 1]) {
    box(back, teal, d * 2.512, 2.211, 0.027, 2.678, 4.468, 0.161)
    box(back, brick, d * 3.489, 2.211, -1.834, 0.341, 4.693, 4.056)
  }
  box(back, teal, 0, 3.836, 0.034, 2.61, 1.531, 0.146)
  const lit = !toWorks || s.maintenanceLit
  // A little daylight from the broken panes continues across the threshold.
  localLight(back, -sign * 2.136, 2.719, -2.073, 0x93c9f6, 18.26, 6.51)
  pendant(k, back, 0.483 * sign, 4.376, -1.637, 1.344, lit)
  if (toWorks && n === 0) {
    const panel = group(back, 0.127, 0, -3.171)
    box(panel, steel, 0, 1.732, 0, 3.806, 2.281, 0.514)
    box(panel, verdigris, 0, 1.733, 0.268, 3.674, 2.176, 0.072)
    for (let i = -1; i <= 1; i++) {
      gauge(k, panel, 0.602 * i, 2.159, 0.413, 0.186, i === 0 && s.gateReady ? -1.108 : 0.228 + i * 0.72)
      for (const d of [-1, 1])
        pipe(k, panel, steel, [i * 1.214 + 0.18 * d, 2.813, 0], [i * 1.214 + 0.18 * d, 4.268, 0], 0.063, 1)
    }
    lettering(k, panel, 'FLOOD CONTROL   •   No. 3', 0, 2.523, 0.316, 2.211, 0.217, 'paint')
    for (const [j, color] of [0x2654c7, 0xeeb322, 0x75432d, 0xc32818].entries()) {
      const x = (j - 1.5) * 0.743
      box(panel, steel, x, 1.436, 0.327, 0.669, 0.803, 0.063)
      mesh(panel, cyl, copper, x, 1.369, 0.412, 0.458, 0.118, 0.458).rotation.x = Math.PI / 2
      mesh(panel, cyl, mat(color), x, 1.369, 0.477, 0.371, 0.06, 0.371).rotation.x = Math.PI / 2
    }
    for (const d of [-1, 1]) box(panel, steel, d * 1.69, 0.412, -0.098, 0.22, 0.933, 0.469)
  } else if (toWorks) {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.923
      pipe(k, back, j % 2 ? rust : steel, [x, 0.046, -2.387], [x, 4.376, -2.387], 0.116, 3)
      if (j % 2 === 0) valve(k, back, x, 1.617, -2.026, 0.381)
      else gauge(k, back, x, 2.308, -2.206, 0.174, 0.327 * j)
    }
    box(back, rust, 0.957, 0.575, -1.136, 1.614, 1.149, 0.613)
    for (let i = 0; i < 6; i++) box(back, steel, 0.951, 0.146 + i * 0.171, -0.819, 1.406, 0.043, 0.036)
  } else if (n === 2) {
    // Looking back across the queue with the same posters as the tour desk.
    box(back, steel, -0.734, 1.963, -3.421, 2.34, 1.714, 0.113)
    damPrint(k, back, -1.194, 1.976, -3.353, 0.882, 1.276)
    damPrint(k, back, -0.173, 2.144, -3.351, 0.641, 0.897, 'schedule')
    for (let j = -1; j <= 1; j++) {
      const x = j * 1.456
      mesh(back, cyl, copper, x, 0.593, -1.384, 0.089, 1.143, 0.089)
      mesh(back, orb, copper, x, 1.174, -1.384, 0.193, 0.193, 0.193)
      if (j < 1)
        bend(
          back,
          rubber,
          [
            [x, 1.124, -1.38],
            [x + 0.705, 0.731, -1.38],
            [x + 1.456, 1.124, -1.38],
          ],
          0.047,
        )
    }
    box(back, verdigris, 1.807, 0.601, -2.31, 2.046, 1.214, 0.983)
    box(back, stone, 1.809, 1.209, -2.314, 2.143, 0.071, 1.11)
  } else {
    box(back, verdigris, 0, 1.319, -3.117, 3.481, 2.694, 0.654)
    for (let i = -2; i <= 2; i++) {
      box(back, steel, i * 0.659, 1.34, -2.781, 0.649, 2.487, 0.123)
      lettering(k, back, '0' + (i + 3), i * 0.659, 1.74, -2.711, 0.218, 0.194, 'paint')
      box(back, copper, i * 0.659 + 0.22, 1.19, -2.694, 0.037, 0.214, 0.037)
    }
    const wood = mat(0x654736, 'medieval_wood')
    for (let i = 0; i < 5; i++) box(back, wood, -0.141, 0.513 + i * 0.112, -1.897, 2.779, 0.101, 0.092)
    box(back, wood, -0.149, 0.476, -1.653, 2.841, 0.099, 0.572)
    for (const d of [-1, 1]) box(back, steel, d * 1.229, 0.239, -1.651, 0.094, 0.466, 0.436)
  }
}
