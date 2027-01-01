import * as T from 'three'
import { type Kit, seeded, eased, arch, hoop, turn, ember, tiling, localLight, painting } from './craft'
import { layer } from './inscription'
import { tableware, distantTable, wainscot } from './scullery'
import { hatch } from './hatch'
import { breachDoor } from './hideout'
import { sash } from './casement'
import { siding } from './clapboard'
import { enamel } from './enamel'
import { rainwater } from './slate'
import type { State } from './world'
import { tex } from './library'
const pi = Math.PI

// The inscription outlasts the Cyclops. The story translates the blackletter
// into English when the player reads the surviving wood.
export function lintel(k: Kit, p: T.Object3D, x: number, y: number, z: number, interactive = true) {
  const { box, group, mesh, mat } = k
  const frame = group(p, x, y, z, interactive ? 100 : 0)
  const wood = tiling(mat(0x906b4f, 'dark_wood'), 1.391)
  const bronze = mat(0xbf8739)
  eased(frame, wood, 0, 0, 0, 2.179, 0.314, 0.164, 0.034)
  box(frame, mat(0x322320), 0, 0, 0.084, 2.023, 0.249, 0.016)
  for (const d of [-1, 1]) {
    box(frame, bronze, 0, d * 0.128, 0.098, 2.021, 0.012, 0.016)
    mesh(frame, k.orb, bronze, d * 0.954, 0, 0.101, 0.035, 0.035, 0.018)
  }
  layer(
    k,
    frame,
    0,
    0,
    0.099,
    1.791,
    0.216,
    (ctx, w, h) => {
      ctx.font = '400 ' + h * 0.49 + 'px UnifrakturMaguntia,serif'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      const line = 'Hoc spatium consulto vacat.'
      ctx.fillStyle = '#080603'
      ctx.fillText(line, w * 0.5 + 1, h * 0.466 - 1, w * 0.969)
      ctx.fillStyle = '#e9bd75'
      ctx.fillText(line, w * 0.5, h * 0.466, w * 0.969)
    },
    0.316,
  )
  return frame
}

export function nailed(kit: Kit, p: T.Group) {
  const k = seeded(kit, 745)
  const { mat, box, cyl, mesh, group, orb, random } = k
  const poplar = mat(0xb4875b, 'weathered_planks')
  const oak = mat(0x805740, 'dark_wood')
  const iron = mat(0x594f46, 'rust_coarse_01')
  const gold = mat(0xbf8739)
  const gunmetal = mat(0x27251f)
  box(p, gunmetal, 0, 0, -0.032, 1.984, 2.96, 0.133)
  for (let i = 0; i < 13; i++) {
    const a = i - 6
    const face = eased(p, poplar, a * 0.151, -0.016, 0.052, 0.149, 2.954, 0.081 + random() * 0.008, 0.005)
    face.rotation.z = (random() - 0.5) * 0.0014
  }
  for (const d of [-1, 1]) {
    box(p, oak, d * 0.909, 0, 0.119, 0.154, 2.858, 0.093)
    box(p, oak, 0, d * 1.37, 0.117, 1.81, 0.14, 0.087)
    box(p, gold, 0, d * 1.317, 0.163, 1.64, 0.014, 0.011)
    for (const up of [-1, 1]) {
      const strap = group(p, 0, d * 0.996, 0.124)
      const x = up * 0.901
      box(strap, iron, x, 0.0, 0.062, 0.187, 0.301, 0.049)
      box(strap, iron, x * 0.653, 0, 0.051, 0.687, 0.119, 0.048)
      box(strap, iron, x * 0.31, 0, 0.067, 0.154, 0.154, 0.042).rotation.z = pi * 0.25
      mesh(strap, cyl, iron, up * 0.971, 0, 0.073, 0.075, 0.338, 0.075)
      for (let j = 0; j < 5; j++) {
        mesh(strap, orb, gunmetal, up * (0.271 + j * 0.151), 0, 0.096, 0.052, 0.052, 0.026)
      }
    }
  }
  // Nail heads along the jambs and the particularly stubborn crosspiece.
  const slat = group(p, 0, 0.228, 0.22)
  slat.rotation.z = -0.089
  eased(slat, oak, 0, 0, 0, 2.253, 0.176, 0.089, 0.009)
  for (const x of [-1.007, -0.933, -0.817, 0.838, 0.992, 1.059]) {
    const spike = mesh(slat, cyl, iron, x, random() * 0.107 - 0.054, 0.053, 0.038, 0.029, 0.041)
    spike.rotation.x = pi * 0.459 + random() * 0.262
  }
  const latch = group(p, 0.627, -0.321, 0.122)
  eased(latch, iron, 0, 0, 0, 0.192, 0.338, 0.068, 0.016)
  hoop(latch, gold, 0, -0.073, 0.097, 0.089, 0.018)
  mesh(latch, orb, gold, 0, 0.035, 0.071, 0.083, 0.081, 0.097)
  box(latch, gunmetal, 0, -0.087, 0.041, 0.027, 0.061, 0.012)
  mesh(latch, orb, gunmetal, 0, -0.051, 0.041, 0.044, 0.044, 0.017)
}

// Join the east and west sightlines of the two main rooms. Only the
// player's own side of the threshold owns targets or story objects.
export function adjoining(kit: Kit, p: T.Group, view: 'kitchen' | 'parlour' | 'passage', s: State) {
  const k = seeded(kit, 914)
  const { mat, mesh, box, group, cyl, orb } = k
  const g = group(p, 0, 0, -7.284)
  const dark = mat(0x674b33, 'weathered_planks')
  const beam = mat(0x563720, 'dark_wood')
  const brass = mat(0xbf8739)
  const floor = tiling(mat(0xb8b597, 'wood_floor_worn'), 3.77)
  const passage = view === 'passage'
  const width = passage ? 1.541 : 3.414
  const kitchen = view === 'kitchen'
  const wall = passage
    ? tiling(mat(0x9a8672, 'castle_brick_01'), 2.71, 2.462, 'erosion')
    : kitchen
      ? tiling(mat(0xf3ecdc, 'worn_plaster_wall'), 4.17)
      : tiling(mat(0xd7d2ca, 'decrepit_wallpaper'), 4.08, 3.16)
  const paving = passage ? tiling(mat(0x947e68, 'stone_floor'), 2.659, 2.839, 'wear') : floor
  const trapZ = -2.762
  if (view === 'parlour' && s.houseView.rugMoved) {
    // From the kitchen the hatch is seen side-on. Leave a real aperture
    // under the recessed pull and the open stairwell in this view too.
    const far = -6.886,
      near = 0.162
    const left = trapZ - 0.827,
      right = trapZ + 0.827
    box(g, paving, 0, -0.107, (far + left) * 0.5, width * 2, 0.225, left - far)
    box(g, paving, 0, -0.107, (near + right) * 0.5, width * 2, 0.225, near - right)
    for (const d of [-1, 1])
      box(g, paving, d * (width + 0.9755) * 0.5, -0.107, trapZ, width - 0.9755, 0.225, 1.655)
  } else box(g, paving, 0, -0.107, -3.362, width * 2, 0.225, 7.048)
  box(g, dark, 0, 3.884, -3.43, width * 2, 0.27, 7.08)
  for (const d of [-1, 1]) {
    if (passage || d !== (kitchen ? -1 : 1)) box(g, wall, d * width, 1.907, -3.351, 0.211, 3.863, 6.943)
    else {
      // Continue the window shadows over the table and the rug. The
      // doorway is bright only along real paths to the morning sky.
      const side = group(g, d * width, 0, -3.41)
      side.rotation.y = -d * pi * 0.5
      for (const t of [-1, 1]) {
        box(side, wall, t * 2.743, 1.913, 0, 1.438, 3.927, 0.222)
        box(side, wall, 0, t === 1 ? 3.501 : 0.607, 0, 4.085, t === 1 ? 0.726 : 1.233, 0.213)
      }
      const frame = mat(0xd6c6a1)
      for (let n = -4; n <= 4; n++)
        box(side, frame, n * 0.504, 2.176, 0.019, n === 0 ? 0.127 : 0.041, 1.963, 0.15)
      for (let j = -2; j <= 2; j++) box(side, frame, 0, 2.176 + j * 0.481, 0.018, 4.121, 0.054, 0.144)
      for (let j = -1; j <= 1; j++) {
        const board = box(
          side,
          dark,
          0,
          2.136 + j * 0.511,
          -0.166 - j * 0.061,
          4.311,
          0.168 + 0.047 * j,
          0.065,
        )
        board.rotation.z = 0.071 * j - 0.032
      }
      box(side, beam, 0, 1.167, 0.077, 4.392, 0.128, 0.359)
    }
    box(g, beam, d * (width - 0.114), 0.098, -3.351, 0.097, 0.193, 6.978)
    box(g, wall, d * (width + 1.026) * 0.5, 1.881, 0, width - 1.02, 3.851, 0.206)
  }
  for (let i = 1; i < 5; i++) box(g, beam, 0, 3.719, -1.43 * i, width * 2, 0.187, 0.177)
  if (passage) {
    // Follow the ribs of the Strange Passage through to the cold light
    // falling on the far steps. The same arch can be seen from the kitchen.
    const trim = tiling(mat(0x978c7a, 'worn_rock_natural_01'), 2.44, 2.361, 'erosion')
    const barrel = new T.CylinderGeometry(1.51, 1.51, 7.031, 26, 1, true, -pi / 2, pi)
    const vault = wall.clone()
    vault.side = T.BackSide
    mesh(g, barrel, vault, 0, 1.897, -3.363, 1, 1, 1).rotation.x = -pi / 2
    for (let i = 0; i < 4; i++) {
      const z = -2.127 * i - 0.113
      arch(k, g, trim, 0, 1.896, z, 1.113, 0.357, 0.33, 13)
      for (const d of [-1, 1]) {
        box(g, trim, d * 1.282, 0.969, z, 0.313, 1.931, 0.387)
        for (const y of [0.131, 1.87]) box(g, wall, d * 1.302, y, z, 0.454, 0.205, 0.438)
      }
      if (i === 0 || i === 2) continue
      const d = i === 1 ? 1 : -1
      const sconce = group(g, d * 1.044, 1.739, z)
      sconce.rotation.y = -d * pi * 0.5
      k.place(sconce, 'industrial_caged_sconce', 0, -0.214, 0, 0.427)
      mesh(sconce, orb, ember(0xffbd65, 5.283), 0, -0.012, 0.094, 0.065, 0.148, 0.07).castShadow = false
      localLight(sconce, 0, -0.014, 0.337, 0xffab4c, 4.934, 4.219)
    }
    box(g, wall, 0, 3.846, -6.628, 4.816, 1.652, 0.219)
    const rock = tiling(mat(0x827264, 'rock_face_03'), 2.895, 2.44, 'erosion')
    box(g, rock, 0, 2.337, -11.48, 10.471, 5.184, 0.887)
    box(g, rock, 0, 0.0, -9.052, 8.468, 0.303, 4.841)
    box(g, rock, 0, 4.627, -8.91, 8.46, 1.288, 5.27)
    for (const d of [-1, 1]) {
      box(g, wall, d * 2.752, 1.902, -6.984, 2.732, 4.11, 0.441)
      box(g, rock, d * 3.961, 2.12, -9.013, 0.534, 4.339, 4.843)
    }
    for (let i = 0; i < 19; i++) {
      const x = (k.random() - 0.5) * 6.71,
        y = 1.227 + 3.124 * k.random()
      const b = mesh(
        g,
        k.rock,
        rock,
        x,
        y,
        -10.913,
        0.922 + 1.293 * k.random(),
        1.623 + 2.19 * k.random(),
        0.926 + 1.344 * k.random(),
      )
      b.rotation.set(0.04, i, 0.472 * Math.sin(i))
    }
    for (let j = 0; j < 16; j++) {
      const x = (j - 7.5) * 0.353,
        h = 0.277 + j * 0.189
      box(g, trim, x, h * 0.5, -9.421, 0.352, h, 1.734)
      box(g, rock, x, h, -9.421, 0.355, 0.071, 1.859)
      if (j % 3 === 0) {
        box(g, beam, x, h + 0.429, -8.513, 0.079, 0.949, 0.088)
        mesh(g, orb, brass, x, h + 0.914, -8.513, 0.127, 0.135, 0.127)
      }
      if (j === 0) box(g, dark, 0, 2.579, -8.511, 6.437, 0.087, 0.111).rotation.z = 0.491
    }
    for (let j = 0; j < 86; j++) {
      const x = (j % 2 ? 1 : -1) * (0.68 + 0.527 * k.random()),
        z = -7.232 * k.random()
      const scale = 0.043 + k.random() ** 3 * 0.218
      mesh(g, k.rock, trim, x, 0.041, z, scale, 0.476 * scale, 1.067 * scale).rotation.y = k.random() * pi
    }
    localLight(g, -0.736, 2.719, -7.894, 0x86bdff, 15.031, 5.03)
    return
  }
  const iron = mat(0x393429)
  const hanging = group(g, kitchen ? -0.32 : -0.574, kitchen ? 2.697 : 3.136, -3.37)
  const cord = kitchen ? 1.113 : 0.697
  mesh(hanging, cyl, iron, 0, cord * 0.5, 0, 0.019, cord, 0.019)
  turn(hanging, brass, 0, 0, 0, [
    [0.42, 0.03],
    [0.43, 0.054],
    [0.411, 0.073],
    [0.16, 0.211],
    [0.051, 0.289],
    [0.044, 0.333],
    [0, 0.337],
  ])
  mesh(hanging, orb, ember(0xffd37e, 4.394), 0, -0.022, 0, 0.151, 0.216, 0.151)
  localLight(hanging, 0, -0.106, 0.163, 0xffc888, 9.7, 6.684)
  const base = kitchen ? wainscot(k) : tiling(mat(0x866451, 'wooden_floor_02'), 2.416)
  for (const d of [-1, 1]) {
    box(g, base, d * (width - 0.133), 0.488, -3.447, 0.107, 0.977, 6.742)
    box(g, beam, d * (width - 0.175), 0.928, -3.447, 0.13, 0.091, 6.744)
    for (let j = 0; j < 13; j++)
      box(g, beam, d * (width - 0.194), 0.537, -6.508 + j * 0.511, 0.052, 0.689, 0.037)
  }
  if (kitchen) {
    // The returns of the kitchen wing face the windows either side
    // of the connecting hall. Continue the west facade around them.
    const trim = enamel(mat(0xddd6be))
    const rock = tiling(mat(0x947d6b, 'castle_wall_slates'), 2.713)
    for (const d of [-1, 1]) {
      const wing = group(g, d * 2.269, -0.346, 0.095)
      wing.scale.y = 0.802
      siding(k, wing, 2.518, false, false)
      box(g, rock, d * 2.351, -0.198, 0.035, 2.397, 0.492, 0.287)
      box(g, trim, d * 3.477, 2.023, 0.14, 0.148, 4.113, 0.141)
      box(g, trim, d * 1.087, 2.019, 0.143, 0.126, 4.108, 0.113)
      box(g, trim, d * 2.263, 3.917, 0.213, 2.477, 0.24, 0.264)
      box(g, trim, d * 2.263, 0.084, 0.183, 2.511, 0.093, 0.097)
    }
    const rain = group(g, 0, -0.346, 0.106)
    rain.scale.set(0.785, 0.824, 0.834)
    rainwater(k, rain, mat(0x514f48, 'rust_coarse_01'))
    box(g, dark, 0, 4.111, -3.165, 7.23, 0.194, 7.456)
    const front = group(g, 0, 0, -6.832)
    for (const d of [-1, 1]) {
      box(front, wall, d * 2.308, 1.963, 0, 2.237, 4, 0.27)
      box(front, wall, 0, d === 1 ? 3.734 : 0.458, 0, 2.396, d === 1 ? 0.503 : 1.027, 0.271)
      box(front, base, d * 1.719, 0.488, 0.104, 3.479, 0.977, 0.151)
      box(front, beam, d * 1.719, 0.949, 0.178, 3.479, 0.068, 0.12)
    }
    sash(
      k,
      group(front, 0, 0, 5.662),
      0,
      2.39,
      0.98,
      2.51,
      'distant',
      s.houseView.window,
      false,
      s.windowAjar,
    )
    distantTable(k, group(g, 0, 0.008, -3.59), s)
    for (const [x, z, angle] of [
      [1.367, -2.218, -0.14],
      [0.369, -4.843, 3.07],
      [-2.08, -3.647, 1.343],
    ]) {
      k.place(g, 'painted_wooden_chair_02', x, 0.009, z, 1.116, angle)
    }
    const stove = group(g, 2.247, 0.009, -5.512)
    const tile = tiling(mat(0xecdac0, 'brick_wall_005'), 2.748)
    box(stove, tile, 0, 2, -0.924, 1.94, 4, 0.48)
    box(stove, tile, 0, 0.078, 0.079, 2.006, 0.16, 1.726)
    for (const d of [-1, 1]) {
      box(stove, iron, d * 0.617, 0.268, 0, 0.173, 0.474, 0.666)
      eased(stove, iron, d * 0.403, 0.742, 0.506, 0.731, 0.639, 0.068, 0.024)
      box(stove, brass, d * 0.406, 0.919, 0.553, 0.488, 0.04, 0.046)
    }
    box(stove, iron, 0, 0.748, 0, 1.743, 0.799, 0.977)
    box(stove, iron, 0, 1.148, 0, 1.861, 0.107, 1.151)
    box(stove, brass, 0, 1.077, 0.516, 1.771, 0.039, 0.084)
    mesh(stove, cyl, iron, 0.377, 2.442, -0.347, 0.318, 2.429, 0.318)
    for (const y of [1.248, 1.842, 2.388, 3.477])
      mesh(stove, cyl, iron, 0.377, y, -0.347, 0.383, 0.068, 0.383)
    k.place(stove, 'brass_pot_02', -0.426, 1.207, 0.129, 0.409, 0.45)
    localLight(front, 0.098, 2.116, 0.823, 0xcde5fa, 9.294, 5.61)
  } else {
    // The damaged doorway can be seen through two rooms. The concealed
    // passage stays in place behind it, including when the boards are intact.
    for (const d of [-1, 1]) {
      box(g, wall, d * (width + 1.03) * 0.5, 2, -6.83, width - 1.03, 4, 0.24)
      box(g, beam, d * 1.074, 1.496, -6.914, 0.109, 3.036, 0.863)
    }
    box(g, wall, 0, 3.464, -6.83, 2.073, 1.132, 0.24)
    box(g, dark, 0, 2.991, -6.913, 2.112, 0.142, 0.871)
    box(g, floor, 0, -0.112, -6.972, 2.471, 0.232, 0.876)
    if (s.breach) adjoining(k, g, 'passage', s)
    const back = group(g, 0, 0, -6.49)
    for (const d of [-1, 1]) {
      box(back, base, d * 2.252, 0.491, -0.119, 2.345, 0.981, 0.241)
      box(back, beam, d * 2.252, 0.936, 0.014, 2.345, 0.137, 0.182)
      box(back, dark, d * 1.098, 1.48, 0, 0.189, 3.038, 0.336)
      painting(k, back, d * 1.912, 2.067, -0.053, 0.778, 1.087, d > 0 ? 10784 : 10830)
    }
    box(back, beam, 0, 3.102, 0, 2.618, 0.18, 0.424)
    box(back, dark, 0, 3.223, 0.022, 2.799, 0.092, 0.464)
    lintel(k, back, 0, 3.106, 0.302, false)
    const changed = group(g)
    changed.userData.transient = true
    if (s.breach) {
      breachDoor(k, group(changed, 0, 0, -6.366), true)
    } else {
      box(changed, beam, 0, 1.482, -6.62, 2.166, 2.963, 0.092)
      nailed(k, group(changed, 0, 1.5, -6.452))
    }
    const rug = new T.MeshStandardMaterial({ map: tex('silk'), roughness: 1, color: 0xd0b295 })
    const { rugMoved, trapOpen } = s.houseView
    mesh(
      changed,
      new T.PlaneGeometry(),
      rug,
      0.114,
      0.034,
      rugMoved ? -5.207 : -3.372,
      4.37,
      rugMoved ? 2.427 : 3.511,
      1,
    ).rotation.x = -pi * 0.5
    if (rugMoved) {
      const cover = group(changed, 0, 0.0055, trapZ)
      cover.rotation.y = pi * 0.5
      hatch(k, cover, 'kitchen', trapOpen)
    }
    k.place(g, 'ArmChair_01', -2.618, 0.01, -4.528, 1.355, 0.812)
    const side = group(g, -1.834, 0.011, -4.862)
    turn(side, beam, 0, 0, 0, [
      [0, 0],
      [0.29, 0],
      [0.274, 0.074],
      [0.091, 0.186],
      [0.061, 0.528],
      [0.111, 0.61],
      [0.39, 0.716],
      [0.381, 0.756],
      [0, 0.756],
    ])
    tableware(k, side, 0.083, 0.759, 0.025, 1)
  }
}
