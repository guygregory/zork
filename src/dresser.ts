import * as T from 'three'
import { type Kit, bend, hoop, eased, turn, localLight, ember, tiling } from './craft'
import { layer } from './inscription'
import { tableware } from './scullery'

const { cos, sin, PI } = Math
const tau = 2 * PI
function clock(k: Kit, p: T.Group) {
  const { mat, group, box, mesh, cyl, orb } = k
  const oak = mat(0xb7895e, 'weathered_planks')
  const dark = mat(0x4a372d, 'wooden_floor_02')
  const brass = mat(0xbf8739)
  const iron = mat(0x221c18)
  const casework = group(p, 0.163, 2.342, -0.059)
  eased(casework, dark, 0, -0.394, 0.084, 0.533, 0.937, 0.17, 0.022)
  box(casework, iron, 0, -0.451, 0.174, 0.411, 0.694, 0.021)
  for (const d of [-1, 1]) {
    box(casework, oak, d * 0.217, -0.473, 0.193, 0.041, 0.702, 0.071)
    box(casework, brass, d * 0.197, -0.479, 0.216, 0.013, 0.646, 0.018)
    turn(casework, oak, d * 0.219, -0.864, 0.109, [
      [0, -0.147],
      [0.034, -0.08],
      [0.024, -0.061],
      [0.057, -0.024],
      [0.048, 0.003],
      [0, 0.005],
    ])
  }
  for (const [y, w, h] of [
    [-0.843, 0.579, 0.079],
    [-0.874, 0.633, 0.024],
    [-0.784, 0.506, 0.021],
  ])
    eased(casework, oak, 0, y, 0.147, w, h, 0.265, 0.008)
  const pendulum = group(casework, 0, -0.046, 0.219)
  pendulum.userData.movable = pendulum.userData.transient = true
  box(pendulum, brass, 0, -0.27, 0, 0.023, 0.584, 0.011)
  mesh(pendulum, orb, brass, 0, -0.569, 0, 0.155, 0.155, 0.037)
  hoop(pendulum, dark, 0, -0.568, 0.016, 0.054, 0.003, 35)
  const ears = group(casework)
  ears.rotation.x = PI * 0.5
  turn(
    ears,
    oak,
    0,
    0,
    0,
    [
      [0, 0.039],
      [0.383, 0.039],
      [0.419, 0.083],
      [0.417, 0.184],
      [0.443, 0.207],
      [0.437, 0.244],
      [0.388, 0.265],
      [0.384, 0.281],
      [0.341, 0.284],
      [0, 0.266],
    ],
    64,
  )
  for (const [r, h, a] of [
    [0.414, 0.251, 0.006],
    [0.344, 0.29, 0.019],
    [0.328, 0.299, 0.005],
  ]) {
    hoop(casework, brass, 0, 0, h, r, a, 68)
  }
  mesh(casework, cyl, mat(0xffebb5), 0, 0, 0.277, 0.675, 0.036, 0.675).rotation.x = PI * 0.5
  layer(
    k,
    casework,
    0,
    0,
    0.298,
    0.662,
    0.662,
    (c, w, h) => {
      c.translate(w * 0.5, h * 0.5)
      c.scale(w / 500, h / 500)
      c.fillStyle = '#151718'
      c.strokeStyle = '#44361f'
      c.font = 'bold 37px Georgia,serif'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      for (let i = 0; i < 60; i++) {
        const hour = i % 5 === 0
        c.fillRect(hour ? -2.5 : -1, -228, hour ? 5 : 2, hour ? 18 : 9)
        if (hour)
          c.fillText(
            ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i / 5],
            0,
            -186,
          )
        c.rotate(tau / 60)
      }
      for (const r of [126, 134, 232]) {
        c.beginPath()
        c.arc(0, 0, r, 0, tau)
        c.stroke()
      }
      for (let n = 0; n < 16; n++) {
        c.beginPath()
        c.moveTo(-5, 0)
        c.lineTo(0, n % 2 ? 61 : 92)
        c.lineTo(5, 0)
        c.stroke()
        c.rotate(tau / 16)
      }
    },
    0.389,
  )
  function hand(r: number, y: number, z: number, a: number, m: T.Material) {
    const pivot = group(casework, 0, 0, z)
    pivot.rotation.z = -a * tau
    pivot.userData.movable = pivot.userData.transient = true
    box(pivot, m, 0, 0.428 * y, 0, r, 1.199 * y, 0.008)
    hoop(pivot, m, 0, 0.686 * y, 0.001, 1.337 * r, r * 0.31, 18)
    mesh(pivot, orb, m, 0, -0.148 * y, 0, r * 2.01, r * 3.231, 0.011)
    return pivot
  }
  const hour = hand(0.017, 0.183, 0.306, 0, iron)
  const minute = hand(0.01, 0.268, 0.316, 0, iron)
  const second = hand(0.0044, 0.297, 0.324, 0, mat(0x802819))
  mesh(casework, orb, brass, 0, 0, 0.329, 0.043, 0.043, 0.013)
  k.scene.userData.clock = (time: number) => {
    const t = time * 0.001 + 17 * 3600 + 48 * 60 + 12
    second.rotation.z = (-tau * Math.floor(t)) / 60
    minute.rotation.z = (-tau * t) / 3600
    hour.rotation.z = (-tau * t) / 43200
    pendulum.rotation.z = 0.162 * sin(3.887 * t)
  }
}

// A balance with two suspended hammered pans. Keep the silhouette distinct
// from the portable tools that the interpreter places in the workshops.
function balance(k: Kit, p: T.Group) {
  const { mat, group, mesh, orb } = k
  const scale = group(p, 0.635, 1.036, 0.366)
  scale.rotation.y = 0.216
  const brass = mat(0xbf8739)
  const iron = mat(0x373e39, 'rust_coarse_01')
  const cord = mat(0xae8352)
  eased(scale, iron, 0, 0.039, 0, 0.588, 0.078, 0.295, 0.031)
  turn(
    scale,
    brass,
    0,
    0,
    0,
    [
      [0.073, 0.068],
      [0.072, 0.086],
      [0.04, 0.103],
      [0.036, 0.192],
      [0.017, 0.216],
      [0.016, 0.423],
      [0.029, 0.447],
      [0.022, 0.484],
      [0.009, 0.5],
      [0, 0.52],
    ],
    21,
  )
  const beam = group(scale, 0, 0.421, 0)
  beam.rotation.z = 0.054
  for (const sign of [-1, 1]) {
    const x = sign * 0.223
    bend(
      beam,
      iron,
      [
        [0, 0, 0],
        [sign * 0.133, -0.021, 0],
        [x, 0, 0],
      ],
      0.014,
      11,
      7,
    )
    mesh(beam, orb, brass, x, 0, 0, 0.039, 0.043, 0.042)
    const pan = group(beam, x, 0, 0)
    pan.rotation.z = -beam.rotation.z
    turn(
      pan,
      brass,
      0,
      -0.294,
      0,
      [
        [0, 0],
        [0.089, 0.021],
        [0.137, 0.064],
        [0.135, 0.071],
        [0.071, 0.026],
        [0, 0.011],
      ],
      34,
    )
    for (let i = 0; i < 3; i++) {
      const a = tau * (i / 3 + 0.139)
      const x = cos(a) * 0.131,
        z = sin(a) * 0.131
      bend(
        pan,
        cord,
        [
          [0, -0.007, 0],
          [x * 0.51, -0.119, z * 0.51],
          [x, -0.228, z],
        ],
        0.0028,
        5,
        4,
      )
    }
  }
}

export function dresser(k: Kit) {
  const { scene, box, mat, mesh, group, orb, block } = k
  const wood = tiling(mat(0x9a7752, 'wooden_floor_02'), 2.747, 1.984)
  const apple = tiling(mat(0x618082, 'wood_peeling_paint_weathered'), 1.882, 1.936)
  const frame = mat(0x485952, 'weathered_planks')
  const trim = mat(0xb7885e, 'weathered_planks')
  const brass = mat(0xbf8739)
  const back = group(scene, 3.34, 0, 5.492)
  back.rotation.y = PI
  block(3.34, 5.148, 3.211, 0.757)
  box(back, frame, 0, 0.543, 0.304, 3.011, 0.891, 0.617)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.597
    box(back, apple, x, 0.841, 0.618, 0.587, 0.213, 0.073)
    eased(back, wood, x, 0.841, 0.655, 0.461, 0.117, 0.019, 0.009)
    mesh(back, orb, brass, x, 0.841, 0.676, 0.032, 0.048, 0.053)
    box(back, apple, x, 0.412, 0.618, 0.587, 0.592, 0.073)
    box(back, frame, x, 0.412, 0.657, 0.468, 0.502, 0.027)
    box(back, apple, x, 0.412, 0.671, 0.416, 0.445, 0.017)
    bend(
      back,
      brass,
      [
        [x - 0.052, 0.517, 0.668],
        [x - 0.05, 0.485, 0.731],
        [x + 0.043, 0.48, 0.729],
        [x + 0.056, 0.516, 0.668],
      ],
      0.008,
      13,
      6,
    )
  }
  for (const [w, h, y] of [
    [3.11, 0.096, 0.107],
    [3.206, 0.061, 0.056],
    [3.139, 0.074, 0.996],
  ]) {
    eased(back, y > 0.2 ? wood : trim, 0, y, 0.334, w, h, 0.743, 0.012)
  }
  clock(k, back)
  balance(k, back)
  // A small enamel-shaded sconce picks out the woodwork under the clock.
  const sconce = group(back, 1.143, 2.581, 0.071)
  bend(
    sconce,
    brass,
    [
      [0, 0.056, -0.132],
      [0, 0.327, 0.086],
      [0, 0.249, 0.355],
      [0, 0.088, 0.368],
    ],
    0.021,
  )
  turn(
    sconce,
    apple,
    0,
    0,
    0.368,
    [
      [0, 0.113],
      [0.051, 0.109],
      [0.071, 0.02],
      [0.181, -0.034],
      [0.185, -0.06],
      [0.179, -0.061],
      [0.041, 0.068],
      [0, 0.068],
    ],
    38,
  )
  mesh(sconce, orb, ember(0xffc879, 3.071), 0, -0.029, 0.369, 0.109, 0.119, 0.109).castShadow = false
  localLight(sconce, 0, -0.154, 0.531, 0xffcd88, 5.062, 3.724)
  const iron = mat(0x422e1f, 'rust_coarse_01')
  box(back, wood, -1.102, 2.74, 0.018, 1.434, 0.122, 0.133)
  box(back, brass, -1.102, 2.731, 0.137, 1.346, 0.034, 0.048)
  for (let i = 0; i < 4; i++) {
    const x = -1.561 + 0.322 * i
    const handle = group(back, x, 2.678, 0.183)
    handle.rotation.z = 0.119 * sin(4 * i + 1.97)
    hoop(handle, iron, 0, 0, 0, 0.046, 0.012)
    bend(
      handle,
      trim,
      [
        [0, -0.051, 0],
        [0, -0.274, 0],
        [0, -0.531, 0],
      ],
      0.019,
      7,
      8,
    )
    if (i % 2 === 1) mesh(handle, orb, trim, 0, -0.572, 0, 0.131, 0.216, 0.051)
    else {
      const pan = group(handle, 0, -0.617, 0)
      pan.rotation.x = PI * 0.5
      turn(
        pan,
        brass,
        0,
        0,
        0,
        [
          [0, -0.041],
          [0.154, -0.041],
          [0.176, -0.028],
          [0.184, 0.071],
          [0.171, 0.082],
          [0.131, -0.023],
          [0, -0.023],
        ],
        25,
      )
    }
    tableware(k, back, x + 0.091, 1.037, 0.294, (i % 3) + 1)
  }
}
