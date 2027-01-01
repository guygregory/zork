import { bindings, dies, shelving } from './bindings'
import { reuse } from './visit'
import { atticStair, kitchenStair } from './oakstairs'
import { backGarden } from './garden'
import { windowGarden } from './windowgarden'
import { garret, roofPitch } from './garret'
import { dresser } from './dresser'
import { drawingRoom, loftKeepsakes, opening as stairOpening } from './household'
import { adjoining, lintel } from './threshold'
import { sash } from './casement'
import { pantry, tableware, breakfast, wainscot, distantTable } from './scullery'
import { breachDoor } from './hideout'
import * as T from 'three'
import type { State } from './world'
import { type Kit, bend, eased, ember, hoop, localLight, painting, shaft, tiling, turn } from './craft'
import { tex } from './library'

const pi = Math.PI
function curtains(k: Kit, p: T.Object3D, x: number, w: number, base: number, h: number, col: number) {
  const { mesh, group, mat } = k
  const bar = mat(0xbf8739)
  const fabric = new T.MeshStandardMaterial({
    map: tex('decrepit_wallpaper', 1.1),
    roughness: 0.94,
    side: T.DoubleSide,
    color: col,
  })
  const g = group(p, x, base + h, -5.002)
  mesh(g, k.cyl, bar, 0, 0.25, 0, 0.048, w + 1.48, 0.048).rotation.z = pi * 0.5
  for (const sign of [-1, 1]) {
    mesh(g, k.orb, bar, sign * (w * 0.5 + 0.74), 0.25, 0, 0.131, 0.124, 0.131)
    const geo = new T.PlaneGeometry(1, 1, 52, 25)
    const pos = geo.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i),
        v = 0.5 - pos.getY(i)
      const gather = Math.exp(-((v - 0.654) ** 2) / 0.023)
      const fold = Math.sin(31.6 * u + 0.29 * Math.sin(v * 10.2))
      pos.setXYZ(
        i,
        sign * (w * 0.5 + 0.14 + 0.26 * gather + u * (0.687 + 0.29 * v - 0.55 * gather)),
        0.192 - v * (h + 0.963) + 0.033 * v * fold,
        fold * (0.083 - 0.038 * gather + 0.057 * v) + 0.054 * Math.sin(7.4 * v) + 0.081 * u,
      )
    }
    geo.computeVertexNormals()
    mesh(g, geo, fabric, 0, 0, 0, 1, 1, 1)
    for (let i = -3; i <= 3; i++)
      hoop(g, bar, sign * (w * 0.5 + 0.144) + i * 0.104, 0.203, 0, 0.06, 0.011, 12).rotation.y = pi * 0.5
    bend(
      g,
      bar,
      [
        [sign * (w * 0.5 + 0.76), -0.647 * h - 0.37, -0.28],
        [sign * (w * 0.5 + 0.45), -0.647 * h - 0.53, 0.129],
        [sign * (w * 0.5 + 0.14), -0.647 * h - 0.4, -0.17],
      ],
      0.023,
    )
  }
}
function envelope(k: Kit, s: State, below?: T.Group) {
  const { group, box, mat } = k
  const scene = below ?? k.scene
  const kitchen = s.here === 27 || !!below
  const plaster = tiling(
    mat(kitchen ? 0xfff6e7 : 0xe6ebe2, kitchen ? 'worn_plaster_wall' : 'decrepit_wallpaper'),
    5.78,
    3.61,
  )
  const trim = kitchen ? wainscot(k) : tiling(mat(0x866451, 'wooden_floor_02'), 3.14)
  const oak = mat(0xb28e6b, 'weathered_planks')
  const batten = mat(kitchen ? 0x3e5752 : 0x512f22)
  const floor = tiling(mat(kitchen ? 0xc6daf2 : 0xb2c8e0, 'wood_floor_worn'), 3.83, 3.9, 'polish')
  floor.roughness = 0.57
  floor.normalScale.setScalar(0.31)
  if (kitchen || !s.visible.some((o) => o.id === 240)) box(scene, floor, 0, -0.093, 0, 13, 0.186, 13)
  else
    for (const d of [-1, 1]) {
      box(scene, floor, d * 3.664, -0.093, 0, 5.674, 0.186, 13)
      box(scene, floor, 0, -0.093, d * 3.738, 1.655, 0.186, 5.525)
    }
  const ceiling = tiling(mat(0xeee9db, 'worn_cracked_plaster'), 4.83)
  if (kitchen) {
    if (!below) stairOpening(k, ceiling, false)
  } else box(scene, ceiling, 0, 4.16, 0, 12.5, 0.24, 12.5)
  for (let q = -2; q <= 2; q++) {
    const shorten = kitchen && q === -2
    box(scene, oak, q * 2.04, 3.932, shorten ? -1.974 : 0, 0.15, 0.22, shorten ? 7.762 : 11.71)
    const span = kitchen && q > 0
    box(scene, oak, span ? 1.392 : 0, 3.946, q * 2.104, span ? 8.919 : 11.71, 0.187, 0.115)
  }
  for (let n = 0; n < 4; n++) {
    const side = group(scene)
    side.rotation.y = -n * pi * 0.5
    const opening = kitchen ? !below && n === 2 : n === 1 || (n === 3 && s.breach)
    const pane = kitchen ? n === 3 : n === 1
    const east = kitchen && n === 0
    const windows = east
      ? [0]
      : kitchen && pane
        ? [-1.48, 1.05, 3.612]
        : pane
          ? [-3.798, 3.764]
          : !kitchen && n === 2
            ? [-2.19, 2.19]
            : []
    const cuts = windows.map((x) => ({ x, w: east ? 2.39 : 1.93, base: 0.98, h: 2.51, window: true }))
    if (opening) cuts.push({ x: 0, w: 2.02, base: 0, h: 2.91, window: false })
    cuts.sort((a, b) => a.x - b.x)
    const solid = (a: number, b: number, y: number, h: number) => {
      if (b - a < 0.015 || h < 0.015) return
      box(side, plaster, (b + a) * 0.5, y + h * 0.5, -5.87, b - a, h, 0.36)
    }
    let from = -5.695
    for (const cut of cuts) {
      const { x, w, h, base } = cut
      solid(from, x - w * 0.5, 0, 4.08)
      solid(x - w * 0.5, x + w * 0.5, 0, base)
      solid(x - w * 0.5, x + w * 0.5, base + h, 4.08 - base - h)
      from = x + w * 0.5
      if (cut.window) {
        const open = east && (below ? s.houseView.window : s.visible.some((i) => i.id === 243 && i.open))
        sash(k, side, x, w, base, h, east && below ? 'distant' : east, open, !east, s.windowAjar)
        if (east || !kitchen) curtains(k, side, x, w, base, h, east ? 0xcedecc : 0xbb4034)
      } else {
        for (const d of [-1, 1]) {
          box(side, oak, w * 0.5 * d, h * 0.5, -5.646, 0.172, h, 0.49)
          box(side, trim, (w * 0.5 + 0.116) * d, h * 0.5, -5.443, 0.096, h, 0.086)
          box(side, plaster, d * 1.14, 1.45, -6.537, 0.28, 3.16, 1.894)
          box(side, trim, d * 0.978, 0.486, -6.537, 0.074, 0.972, 1.894)
          for (const y of [0.091, 0.197, 0.869, 0.944])
            box(side, batten, d * 0.939, y, -6.537, 0.083, y < 0.1 ? 0.179 : 0.043, 1.894)
          for (let i = 0; i < 4; i++)
            box(side, batten, d * 0.932, 0.539, -5.855 - 0.447 * i, 0.081, 0.677, 0.048)
          box(side, oak, d * 0.99, h * 0.5, -7.227, 0.137, h, 0.187)
          box(side, oak, d * 0.967, h - 0.049, -6.537, 0.104, 0.143, 1.894)
        }
        if (!kitchen && n === 3 && s.breach) breachDoor(k, group(side, 0, 0, -5.426), true)
        box(side, oak, 0, h, -5.62, w + 0.36, 0.18, 0.53)
        box(side, trim, 0, h + 0.11, -5.48, w + 0.56, 0.065, 0.18)
        box(side, oak, 0, 3.039, -6.537, 2.31, 0.288, 1.894)
        box(side, oak, 0, 2.884, -7.229, 2.118, 0.184, 0.196)
        box(side, floor, 0, -0.096, -6.537, 2.3, 0.195, 1.894)
        adjoining(k, side, kitchen ? 'parlour' : n === 1 ? 'kitchen' : 'passage', s)
      }
    }
    solid(from, 5.695, 0, 4.08)
    for (const sign of [-1, 1]) {
      const start = opening ? 1.04 : 0,
        span = 5.74 - start
      const mid = sign * (start + span * 0.5)
      box(side, trim, mid, 0.49, -5.66, span, 0.98, 0.099)
      box(side, batten, mid, 0.085, -5.56, span, 0.17, 0.13)
      for (const y of [0.197, 0.869, 0.944]) box(side, batten, mid, y, -5.59, span, 0.043, 0.142)
      for (let i = 0; i < 9; i++)
        box(side, batten, sign * (start + (span * (i + 0.5)) / 9), 0.53, -5.574, 0.048, 0.662, 0.061)
      box(side, oak, sign * 5.55, 2.01, -5.55, 0.257, 4.02, 0.24)
    }
    for (let j = 0; j < 4; j++)
      box(side, j === 1 ? trim : oak, 0, 3.73 + j * 0.084, -5.614 + j * 0.051, 11.52, 0.09, 0.19)
  }
}
function kitchen(k: Kit) {
  const { scene, box, cyl, mesh, group, mat, block, place } = k
  kitchenStair(k)
  backGarden(k)
  const counter = group(scene, 5.103, 0, 0.24)
  counter.rotation.y = -pi * 0.5
  pantry(k, counter, 0, 0, 4.48)
  block(5.1, 0.24, 0.92, 4.63)
  place(counter, 'brass_pot_02', 1.068, 1.05, 0, 0.36)
  place(counter, 'wooden_bucket_01', -1.45, 1.05, 0.046, 0.53)
  for (let j = -1; j <= 1; j++) tableware(k, counter, j * 0.38, 1.048, -0.009, j + 1)
  place(scene, 'painted_wooden_cabinet_02', -3.986, 0, -4.945, 2.354, 0.24)
  block(-4.03, -4.91, 2.24, 1.13)
  place(scene, 'wooden_crate_02', -4.63, 0.004, -3.49, 0.87, 0.38, 'x')
  place(scene, 'wooden_broom', -4.84, 0, -2.89, 1.65, 0.21).rotation.z = 0.284
  place(scene, 'wooden_bucket_01', 4.68, 0, 2.95, 0.59, 1.28)
  painting(k, scene, -2.41, 2.27, -5.603, 0.72, 1.14, 10830)
  const iron = mat(0x63564a, 'rust_coarse_01')
  const brass = mat(0xbf8739)
  const stove = group(scene, 3.08, 0, -4.34, 43)
  const tile = tiling(mat(0xecddd0, 'brick_wall_005'), 3.44)
  box(stove, tile, 0, 2.04, -0.836, 2.38, 4.12, 0.63)
  box(stove, tile, 0, 0.069, 0.143, 2.61, 0.138, 1.83)
  for (const d of [-1, 1])
    for (const e of [-1, 1]) box(stove, iron, d * 0.784, 0.264, e * 0.349, 0.165, 0.373, 0.17)
  eased(stove, iron, 0, 0.749, 0, 1.91, 0.817, 0.998, 0.048)
  eased(stove, iron, 0, 1.141, 0.021, 2.011, 0.091, 1.196, 0.021)
  box(stove, iron, 0, 0.355, 0, 1.989, 0.074, 1.064)
  box(stove, brass, 0, 1.067, 0.547, 1.984, 0.036, 0.048)
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? -0.421 : 0.528
    const door = eased(stove, iron, x, 0.752, 0.529, i === 0 ? 0.91 : 0.69, 0.516, 0.085, 0.034)
    door.material = mat(0x423a36, 'rust_coarse_01')
    for (const y of [0.59, 0.894]) box(stove, brass, x - 0.33, y, 0.571, 0.101, 0.034, 0.029)
    shaft(k, stove, brass, [x - 0.24, 0.926, 0.632], [x + 0.245, 0.926, 0.632], 0.043)
    for (let j = -3; j <= 3; j++) box(stove, mat(0x171310), x + 0.073 * j, 0.691, 0.578, 0.023, 0.179, 0.022)
    for (const a of [-1, 1]) mesh(stove, cyl, iron, x, 1.193, a * 0.283, 0.448, 0.031, 0.448)
  }
  const flue = mesh(stove, cyl, iron, 0.395, 2.621, -0.309, 0.318, 2.93, 0.318)
  flue.castShadow = true
  for (const y of [1.259, 1.701, 2.495, 3.34, 3.869])
    mesh(stove, cyl, iron, 0.395, y, -0.309, 0.356, 0.05, 0.356)
  place(stove, 'brass_pot_02', -0.426, 1.21, 0.12, 0.412, 0.45)
  block(3.08, -4.39, 2.61, 1.66)
  for (let n = 0; n < 3; n++) {
    const x = 2.33 + n * 0.52
    const pan = group(scene, x, 2.38, -4.768)
    pan.rotation.z = (n - 1) * 0.123
    const metal = n === 0 ? iron : brass
    mesh(pan, cyl, metal, 0, 0, 0, 0.416, 0.094, 0.416).rotation.x = pi * 0.5
    hoop(pan, metal, 0, 0, 0.049, 0.202, 0.012)
    box(pan, metal, 0, 0.367, -0.021, 0.048, 0.387, 0.05)
    hoop(pan, metal, 0, 0.59, -0.022, 0.039, 0.012)
  }
  // Set the chairs at different angles, leaving the paper bag and bottle clear.
  for (const [x, z, a] of [
    [-2.03, -1.65, 1.446],
    [0.43, -3.019, 3.07],
    [1.45, -0.361, -0.194],
  ]) {
    place(scene, 'painted_wooden_chair_02', x, 0, z, 1.116, a)
    block(x, z, 0.633, 0.664)
  }
  breakfast(k)
  dresser(k)
  localLight(scene, -0.08, 2.648, -1.64, 0xffdeae, 9.46)
  place(scene, 'hanging_industrial_lamp', 0.01, 2.593, -1.8, 0.83)
  mesh(scene, cyl, iron, 0.01, 3.696, -1.8, 0.018, 0.685, 0.018)
  mesh(scene, k.orb, ember(0xffc36c, 2.74), 0.01, 2.694, -1.8, 0.135, 0.164, 0.135)
}

// A brass half barrel shields the sitter from the bulb and cuts off the
// beam just above the cornice. The tube is below the swinging knuckles.
function readingLight(k: Kit, frame: T.Group) {
  const { group, mesh, cyl, mat } = k
  const brass = mat(0xbf8739)
  const dark = mat(0x543526, 'rust_coarse_01')
  const socket = group(frame, 0, 2.95, 0.354)
  eased(socket, brass, 0, 0, 0, 0.596, 0.086, 0.04, 0.011)
  for (const d of [-1, 1]) {
    mesh(socket, cyl, brass, d * 0.249, 0, 0.028, 0.017, 0.018, 0.017).rotation.x = pi * 0.5
    bend(
      socket,
      brass,
      [
        [0.146 * d, 0, 0.019],
        [0.146 * d, 0.022, 0.193],
        [0.23 * d, 0.011, 0.365],
        [0.23 * d, -0.067, 0.463],
      ],
      0.014,
    )
    mesh(socket, cyl, brass, d * 0.23, -0.065, 0.466, 0.041, 0.06, 0.06).rotation.z = pi * 0.5
  }
  const reflector = group(socket, 0, -0.134, 0.464)
  reflector.rotation.x = 0.43
  const shell = brass.clone()
  shell.side = T.DoubleSide
  mesh(
    reflector,
    new T.CylinderGeometry(0.079, 0.079, 0.736, 20, 1, true, 0, pi),
    shell,
    0,
    0,
    0,
    1,
    1,
    1,
  ).rotation.z = pi * 0.5
  for (const d of [-1, 1]) {
    mesh(reflector, cyl, brass, d * 0.368, 0, 0, 0.159, 0.012, 0.159).rotation.z = pi * 0.5
    mesh(reflector, cyl, brass, d * 0.391, 0, 0, 0.042, 0.039, 0.042).rotation.z = pi * 0.5
    mesh(reflector, cyl, brass, d * 0.318, 0.004, 0, 0.067, 0.093, 0.067).rotation.z = pi * 0.5
    mesh(reflector, cyl, brass, 0, 0, d * 0.08, 0.009, 0.733, 0.009).rotation.z = pi * 0.5
    mesh(reflector, cyl, brass, d * 0.292, 0.004, 0, 0.054, 0.067, 0.054).rotation.z = pi * 0.5
    mesh(reflector, cyl, brass, d * 0.265, 0.004, 0, 0.055, 0.013, 0.055).rotation.z = pi * 0.5
    mesh(reflector, cyl, dark, d * 0.274, 0.004, 0, 0.058, 0.009, 0.058).rotation.z = pi * 0.5
  }
  mesh(reflector, cyl, ember(0xffda86, 3.8), 0, 0.004, 0, 0.041, 0.518, 0.041).rotation.z = pi * 0.5
  localLight(frame, 0, 2.765, 0.797, 0xffdb9d, 1.36, 3.673)
}

// A few books lean into gaps. Allocate a whole shelf at a time rather than
// allowing independently sampled spines to intersect their neighbors.
function library(k: Kit, x: number, z: number, angle: number) {
  const { group, mat, box, scene } = k
  const wood = mat(0xd7ba91, 'weathered_planks')
  const frame = group(scene, x, 0, z)
  frame.rotation.y = angle
  const books = shelving(x)
  const stamp = mat(0xc49a60)
  const paper = mat(0xc3b596)
  const edge = mat(0x442f24)
  box(frame, wood, 0, 1.437, -0.243, 2.164, 2.871, 0.079)
  for (let d of [-1, 1]) {
    box(frame, wood, d * 1.061, 1.44, 0, 0.112, 2.88, 0.614)
    box(frame, edge, d * 1.07, 1.46, 0.311, 0.041, 2.784, 0.061)
    box(frame, stamp, d * 1.035, 1.46, 0.315, 0.008, 2.653, 0.049)
  }
  for (let j = 0; j < 7; j++) {
    const y = 0.158 + j * 0.445
    box(frame, wood, 0, y, 0, 2.11, 0.058, 0.578)
    box(frame, edge, 0, y - 0.016, 0.291, 2.104, 0.024, 0.039)
  }
  for (const b of books) {
    const book = group(frame, b.x, b.y, b.z)
    book.rotation.z = b.roll
    box(
      book,
      mat(b.tint, 'leather_white'),
      0,
      b.height * 0.5,
      (b.end - 0.144) * 0.5,
      b.width,
      b.height,
      b.end + 0.144,
    )
    box(book, paper, 0, b.height * 0.5, -0.009, b.width * 0.831, b.height + 0.001, 0.241)
  }
  const leather = mat(0xffffff, 'leather_white').clone()
  leather.vertexColors = true
  leather.roughness = 0.58
  if (k.stock) leather.userData.gilding = reuse(k, 'spine-dies', dies)
  const runs = reuse(k, 'bindings:' + x, () => bindings(books))
  k.mesh(frame, runs, leather, 0, 0, 0, 1, 1, 1)
  for (const j of [0, 1, 2])
    box(frame, wood, 0, 2.89 + j * 0.057, 0, 2.28 + 0.07 * j, 0.063, 0.685 + j * 0.036)
  readingLight(k, frame)
  k.block(x, z, angle === 0 ? 2.23 : 0.74, angle === 0 ? 0.68 : 2.23)
}
function parlour(k: Kit) {
  const { group, mat, box, scene, block, place, mesh, cyl } = k
  for (const d of [-1, 1]) {
    library(k, d * 3.458, -5.05, 0)
    place(scene, 'antique_ceramic_vase_01', d * 3.26, 3.04, -5.03, 0.45, d * 0.55)
  }
  const wood = mat(0x946a41, 'dark_wood'),
    brass = mat(0xbf8739)
  place(scene, 'vintage_grandfather_clock_01', -5.003, 0, -3.413, 2.963, pi * 0.55)
  block(-4.96, -3.41, 0.96, 1.26)
  place(scene, 'ArmChair_01', -3.977, 0, 2.694, 1.27, 2.39)
  block(-3.97, 2.68, 1.16, 1.22)
  place(scene, 'Rockingchair_01', 3.928, 0, -2.664, 1.397, -0.884)
  block(3.93, -2.66, 1.1, 1.17)
  place(scene, 'spinning_wheel_01', -2.75, 0, 4.67, 1.311, pi)
  block(-2.75, 4.67, 1.4, 0.7)
  const small = group(scene, -4.16, 0, 1.67)
  turn(small, wood, 0, 0, 0, [
    [0, 0],
    [0.27, 0],
    [0.3, 0.044],
    [0.264, 0.089],
    [0.149, 0.11],
    [0.069, 0.18],
    [0.051, 0.42],
    [0.109, 0.53],
    [0.063, 0.62],
    [0.3, 0.688],
    [0.433, 0.709],
    [0.418, 0.77],
    [0, 0.77],
  ])
  tableware(k, small, 0.11, 0.774, 0, 1)
  tableware(k, small, -0.107, 0.774, 0.022, 0)
  block(-4.16, 1.68, 0.746, 0.746)
  // A portrait pair flanks the locked door.
  const door = group(scene)
  door.rotation.y = pi * 0.5
  for (const d of [-1, 1]) {
    painting(k, door, d * 1.918, 2.067, -5.555, 0.778, 1.087, d === 1 ? 10784 : 10830)
    box(door, wood, d * 1.093, 1.54, -5.418, 0.196, 3.1, 0.343)
    for (const y of [0.148, 2.927]) box(door, wood, d * 1.092, y, -5.411, 0.279, 0.186, 0.387)
  }
  box(door, wood, 0, 3.102, -5.47, 2.618, 0.18, 0.424)
  box(door, wood, 0, 3.223, -5.44, 2.799, 0.092, 0.464)
  lintel(k, door, 0, 3.121, -5.112)
  const mantle = group(scene, 0, 0, 5.027)
  mantle.rotation.y = pi
  const brick = tiling(mat(0xa49c87, 'castle_brick_07'), 3.1)
  box(mantle, brick, 0, 2, 0, 2.77, 4, 0.964)
  box(mantle, mat(0x1a1614), 0, 0.66, 0.487, 1.984, 1.312, 0.084)
  for (const d of [-1, 1]) {
    box(mantle, wood, d * 1.132, 0.746, 0.572, 0.26, 1.491, 0.337)
    for (const y of [0.154, 1.378]) box(mantle, wood, d * 1.132, y, 0.579, 0.412, 0.223, 0.426)
  }
  box(mantle, wood, 0, 1.52, 0.623, 3.022, 0.151, 0.637)
  painting(k, mantle, 0, 2.538, 0.509, 1.923, 1.309, 10497)
  for (let i = -5; i <= 5; i++) box(mantle, mat(0x281f19), i * 0.161, 0.298, 0.768, 0.028, 0.536, 0.024)
  box(mantle, brass, 0, 0.543, 0.768, 1.89, 0.042, 0.055)
  for (let i = -2; i <= 2; i++)
    mesh(
      mantle,
      cyl,
      mat(0x634430, 'bark_brown_02'),
      i * 0.131,
      0.171 + Math.abs(i) * 0.061,
      0.61,
      0.14,
      0.897,
      0.144,
    ).rotation.z = pi * 0.5 + 0.191 * i
  block(0, 4.99, 2.825, 1.68)
  place(scene, 'Chandelier_02', -0.41, 2.734, -0.571, 1.083)
  mesh(scene, cyl, brass, -0.41, 3.924, -0.571, 0.037, 0.239, 0.037)
  localLight(scene, -0.412, 2.676, -0.57, 0xffc378, 4.43)
  localLight(scene, -0.83, 2.713, -3.012, 0xffcd8e, 5.36)
  drawingRoom(k)
}
function loft(k: Kit, s: State) {
  const { group, box, mat, place, mesh, block, random, scene } = k
  const oak = tiling(mat(0xd1b891, 'weathered_planks'), 2.31, 3.67)
  stairOpening(k, tiling(mat(0xe0c29e, 'wood_floor_worn'), 4.75), true)
  loftKeepsakes(k)
  garret(k)
  for (let d of [-1, 1]) {
    box(scene, oak, d * 5.736, 0.834, 0, 0.276, 1.77, 12)
    const end = group(scene)
    end.rotation.y = d === 1 ? 0 : pi
    for (let j of [-1, 1]) {
      box(end, oak, j * 3.244, 1.883, -5.79, 4.98, 3.84, 0.298)
      box(end, oak, j * 1.843, 4.122, -5.818, 2.184, 1.51, 0.314)
    }
    box(end, oak, 0, 0.847, -5.803, 1.51, 1.74, 0.32)
    box(end, oak, 0, 4.57, -5.803, 2.67, 2.25, 0.32)
    sash(k, end, 0, 1.538, 1.712, 1.746, false, false, true)
    roofPitch(k, scene, d)
  }
  const hatch = group(scene, -3.2, 0, 1.31, 177)
  const lower = atticStair(k, hatch)
  envelope(k, s, lower)
  place(lower, 'painted_wooden_cabinet_02', -3.986, 0, -4.945, 2.354, 0.24)
  place(lower, 'wooden_crate_02', -4.63, 0.004, -3.49, 0.87, 0.38, 'x')
  place(lower, 'wooden_broom', -4.84, 0, -2.89, 1.65, 0.21).rotation.z = 0.284
  place(lower, 'painted_wooden_chair_02', -2.03, 0, -1.65, 1.116, 1.446)
  distantTable(k, group(lower, 0, 0, -1.8), s)
  painting(k, lower, -2.41, 2.27, -5.603, 0.72, 1.14, 10830)
  localLight(lower, -0.08, 2.648, -1.64, 0xffdeae, 9.46)
  localLight(lower, -4.879, 2.367, -0.482, 0xffedc3, 7.725, 5.646)
  block(-3.2, 1.31, 1.887, 3.34)
  for (const d of [-1, 1]) block(4.768 * d, 0, 2, 11.28)
  for (const [x, z] of [
    [-2.667, -4.631],
    [3.359, -4.457],
    [4.3, 1.44],
    [3.92, 3.47],
    [1.5, 4.817],
  ]) {
    const stack = group(scene, x, 0, z)
    place(stack, 'wooden_crate_02', 0, 0, 0, 0.798, random() - 0.5)
    if (x < 0 || z > 2) place(stack, 'vintage_suitcase', 0.069, 0.798, 0, 0.644, pi + 0.4 - random(), 'max')
    else place(stack, 'wooden_crate_02', -0.061, 0.8, 0.012, 0.621, random() * 0.398, 'max')
    block(x, z, 1.19, 0.98)
  }
  place(scene, 'spinning_wheel_01', 2.567, 0, -3.29, 1.44, -0.63)
  place(scene, 'Rockingchair_01', 3.177, 0, 1.614, 1.37, -1.74)
  place(scene, 'wine_barrel_01', -2.98, 0, -2.18, 1.254, 1.334)
  place(scene, 'wooden_broom', 2.91, 0, 4.839, 1.587, -1.01).rotation.x = 0.231
  const dust = mat(0xba9d72, 'medieval_wood')
  for (let j = 0; j < 48; j++) {
    const x = (j % 2 === 0 ? 1 : -1) * (2.14 + random() * 2.66)
    const z = (random() - 0.5) * 10,
      length = 0.43 * random() + 0.1,
      dir = 3.14 * random()
    if (Math.abs(x + 3.2) < 1.16 && Math.abs(z - 1.31) < 2.046) continue
    const bit = mesh(scene, k.rock, dust, x, 0.005, z, 0.039, 0.018, length)
    bit.rotation.y = dir
  }
}
export function residence(k: Kit, s: State) {
  windowGarden(k, s.here)
  if (s.here === 187) return loft(k, s)
  envelope(k, s)
  if (s.here === 27) kitchen(k)
  else parlour(k)
}

export function persian(k: Kit, g: T.Object3D) {
  const { box, mat } = k
  const fringe = mat(0xb59b86)
  const textile = new T.MeshStandardMaterial({ color: 0xd0b295, map: tex('silk'), roughness: 1 })
  box(g, mat(0x3d2721), 0, 0, 0, 3.64, 0.019, 4.42).castShadow = false
  const cloth = new T.PlaneGeometry(3.65, 4.423, 70, 76)
  const pos = cloth.getAttribute('position'),
    uv = cloth.getAttribute('uv')
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j)
    const ripple = Math.sin(12 * x + 2 * y) * 0.003 + Math.sin(18 * y) * 0.002
    const roll = Math.max(0, (Math.abs(x) - 1.59) * 3.99) ** 5
    pos.setXYZ(j, x + 0.005 * Math.sin(13 * y), y, 0.017 + ripple + 0.017 * roll)
    uv.setXY(j, 0.029 + uv.getX(j) * 0.94, 0.021 + uv.getY(j) * 0.958)
  }
  cloth.computeVertexNormals()
  k.mesh(g, cloth, textile, 0, 0, 0, 1, 1, 1).rotation.x = -pi * 0.5
  for (let d of [-1, 1])
    for (let i = -77; i <= 77; i++) {
      const thread = box(
        g,
        fringe,
        i * 0.023,
        0.002,
        d * 2.231,
        0.013,
        0.008,
        0.09 + 0.025 * Math.sin(i * 1.14),
      )
      thread.rotation.y = Math.sin(i * 2.51) * 0.28
      thread.castShadow = false
    }
}
export function displayCase(k: Kit, g: T.Object3D, open: boolean) {
  const { mat, group, box, mesh } = k
  const wood = mat(0xd8ae81, 'dark_wood')
  const polish = tiling(wood, 2.61)
  polish.roughness = 0.34
  const brass = mat(0xbf8739),
    felt = mat(0x2c5047)
  box(g, felt, 0, 1.1, -0.45, 3, 1.91, 0.091)
  for (const x of [-1.5, 1.5]) {
    box(g, polish, x, 1.1, 0, 0.154, 2.011, 1)
    box(g, wood, x, 1.1, 0.492, 0.19, 2.013, 0.122)
    for (let i = -1; i <= 1; i++) box(g, brass, x + 0.053 * i, 1.091, 0.554, 0.011, 1.827, 0.012)
    for (const j of [-1, 1]) box(g, polish, x, 0.081, j * 0.389, 0.206, 0.172, 0.224)
  }
  for (let i = 0; i <= 4; i++) box(g, polish, 0, 0.163 + i * 0.479, 0, 3.173, 0.091, 1.023)
  for (let j = 0; j < 3; j++)
    box(g, j === 1 ? brass : polish, 0, 2.13 + j * 0.034, 0, 3.308 + 0.085 * j, 0.037, 1.141 + j * 0.054)
  const pane = new T.MeshStandardMaterial({
    color: 0x98a7a1,
    metalness: 0.3,
    roughness: 0.14,
    transparent: true,
    opacity: 0.106,
    depthWrite: false,
  })
  for (const x of [-1, 1]) {
    const door = group(g, x * 1.434, 1.119, 0.597)
    door.userData = { hinge: 'y', angle: x * 1.4 }
    door.rotation.y = open ? x * 1.4 : 0
    const glass = box(door, pane, -x * 0.713, 0, 0, 1.331, 1.79, 0.014)
    glass.castShadow = false
    for (const xx of [0, 1.378]) box(door, polish, -x * xx, 0, 0, 0.089, 1.938, 0.09)
    for (const y of [-1, 1]) {
      box(door, polish, -x * 0.691, y * 0.91, 0, 1.41, 0.127, 0.082)
      box(door, brass, -x * 0.691, y * 0.855, 0.044, 1.311, 0.011, 0.018)
      box(door, brass, 0, y * 0.687, 0.061, 0.139, 0.08, 0.033)
    }
    for (const a of [-1, 1]) {
      const band = box(door, brass, -x * 0.69, a * 0.705, 0.012, 1.36, 0.012, 0.016)
      band.rotation.z = a * x * 0.219
    }
    mesh(door, k.cyl, brass, -x * 1.362, 0, 0.077, 0.078, 0.089, 0.078).rotation.x = pi * 0.5
    mesh(door, k.orb, brass, -x * 1.362, 0, 0.131, 0.096, 0.096, 0.081)
  }
  localLight(g, 0, 1.817, -0.022, 0xffc780, 1.25, 2.5)
}
