import { lobby, maintenance as maintenanceHall } from './station'
import * as T from 'three'
import { chipFloor } from './chips'
import { draught, officeClock } from './draught'
import { throughDoor } from './galleryway'
import { type Kit, bend, eased, localLight, tiling } from './craft'
import { canopy } from './foliage'
import { gantry, metals, pendant, pipe, spillage } from './foundry'
import { lettering } from './inscription'
import { tex } from './library'
import { arcade } from './undercroft'
import type { State } from './world'

const pi = Math.PI,
  span = 11.8,
  depth = -5.972,
  bay = span / 4

// The long wall is built around four actual openings. Sun and indirect light
// enter between independently shadowed panes and the leaves beyond the glass.
function fanlights(k: Kit, side: T.Group, maintenance: boolean) {
  const { box, group, mat, mesh, random, place } = k
  const plaster = tiling(mat(0xd0c9b5, 'worn_plaster_wall'), 3.94, 3.96, 'erosion')
  const stone = tiling(mat(0xc2b9a7, 'concrete_wall_005'), 2.813, 1.73, 'erosion')
  const tile = tiling(mat(0x5eafa9, 'blue_floor_tiles_01'), 2.092, 1.371, 'erosion')
  const { steel, rust, verdigris, rubber } = metals(k)
  box(side, tile, 0, 0.661, depth, 11.97, 1.326, 0.579)
  box(side, verdigris, 0, 0.058, depth + 0.348, 11.83, 0.116, 0.133)
  const glass = new T.MeshStandardMaterial({
    color: 0xd5e4db,
    map: tex('worn_mossy_plasterwall'),
    transparent: true,
    depthWrite: false,
    opacity: 0.218,
    roughness: 0.265,
    side: T.DoubleSide,
  })
  const leaves = canopy(k, side)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * bay
    const r = 1.154,
      spring = 4.315
    const window = group(side, x, 0, depth)
    arcade(k, window, plaster, stone, 0, spring, 0, r, 6.481, 0.515, 0.153)
    for (const d of [-1, 1]) {
      box(window, plaster, d * (bay * 0.5 - 0.085), 3.34, 0, 0.176, 6.561, 0.534)
      box(window, rust, d * (r - 0.026), 2.836, 0.025, 0.081, 3, 0.152)
      box(window, verdigris, d * (r - 0.066), 2.839, 0.073, 0.029, 3.012, 0.063)
      for (const y of [1.451, 2.591, 3.792]) box(window, rust, d * 1.185, y, 0.13, 0.116, 0.118, 0.282)
    }
    box(window, stone, 0, 1.354, 0.131, 2.734, 0.147, 0.759)
    box(window, steel, 0, 1.423, 0.244, 2.57, 0.042, 0.566)
    const pane = group(window, 0, 1.423, 0.017)
    const inc = 2.238 / 4,
      h = (spring - 1.425) / 5
    for (let i = -1; i <= 1; i++) box(pane, steel, inc * i, 1.43, 0, i === 0 ? 0.054 : 0.033, 2.927, 0.092)
    for (let i = 0; i <= 5; i++) box(pane, rust, 0, i * h, 0, 2.276, i === 5 ? 0.097 : 0.041, 0.086)
    for (let i = 0; i < 4; i++)
      for (let b = 0; b < 5; b++) {
        const q = random()
        if (q > 0.953 || (Math.abs(i - 1.5) < 1 && b === 2 && j === 2)) continue
        const c = inc * (i - 1.5)
        const height = h * (b + 0.5)
        if (q > 0.817) {
          const shape = new T.Shape()
          shape.moveTo(-inc * 0.5, h * 0.5)
          shape.lineTo(inc * 0.5, h * 0.5)
          shape.lineTo(inc * 0.5, -h * 0.4)
          shape.lineTo(inc * 0.14, h * 0.097)
          shape.lineTo(-0.069, h * 0.356)
          shape.lineTo(-0.127, -0.106)
          shape.lineTo(-inc * 0.5, -h * 0.5)
          shape.closePath()
          mesh(pane, new T.ShapeGeometry(shape), glass, c, height, 0, 1, 1, 1).castShadow = false
        } else box(pane, glass, c, height, 0, inc, h, 0.005).castShadow = false
      }
    for (const radius of [r - 0.036, 0.517]) {
      const arc = new T.TorusGeometry(radius, 0.031, 7, 40, pi)
      mesh(window, arc, steel, 0, spring, 0.036, 1, 1, 1)
    }
    for (let i = 1; i < 8; i++) {
      const a = (pi * i) / 8
      const spoke = box(
        window,
        rust,
        0.567 * Math.cos(a),
        spring + 0.566 * Math.sin(a),
        0.026,
        1.123,
        0.049,
        0.062,
      )
      spoke.rotation.z = a
    }
    for (let n = 0; n < (maintenance ? 3 : 1); n++) {
      if (j === 2 && !n) continue
      const scrap = box(
        window,
        rubber,
        0,
        1.641 + random() * 2.612,
        -0.184 - n * 0.058,
        2.397,
        0.074 + random() * 0.151,
        0.082,
      )
      scrap.rotation.z = (random() - 0.5) * 0.313
    }
    if ((j === 1 || j === 3) && !maintenance)
      place(window, 'weed_plant_02', -0.733, 1.437, 0.352, 0.536, 0.12)
    // Cast verdure into the fanlight, avoiding flat scenery in the view.
    const n = 4 + Math.floor(random() * 4.621)
    for (let b = 0; b < n; b++) {
      const s = (b % 2 ? 1 : -1) * (1.279 - random() ** 2 * 0.71),
        length = 0.307 + 1.093 * random()
      bend(
        side,
        verdigris,
        [
          [x + s, 5.64, -6.147],
          [x + s * 0.861, 5.22, -5.94],
          [x + s * 0.91, 5.01 - length, -5.794],
        ],
        0.012,
      )
      for (let i = 0; i < 10; i++) {
        const u = i * 0.092
        const tx = x + s * (0.81 + 0.11 * Math.cos(u * 4.77))
        const y = 5.464 - u * (length + 0.455)
        leaves.spray(
          [tx, y, -5.763],
          [tx + (i % 2 ? -0.184 : 0.18), y - 0.39 + random() * 0.169, -5.63 + random() * 0.245],
          0.257,
          random() * pi,
          1.211,
        )
      }
    }
    leaves.crown(x, 1, -7.26, 1.64, 0.702, 44)
  }
  for (let i = -2; i <= 2; i++) {
    const pier = group(side, i * bay, 0, depth + 0.251)
    box(pier, plaster, 0, 3.23, 0, 0.337, 6.476, 0.337)
    box(pier, tile, 0, 0.752, 0.034, 0.432, 1.504, 0.541)
    for (let y of [0.142, 1.472, 1.617, 4.191, 5.578, 5.884])
      box(pier, y < 1.5 ? verdigris : stone, 0, y, 0.019, 0.527, 0.082, 0.619)
    box(pier, stone, 0, 5.676, 0.019, 0.479, 0.221, 0.496)
    box(pier, rust, -0.087, 3.61, 0.219, 0.031, 3.971, 0.069)
  }
  leaves.finish()
  draught(k, side, maintenance)
  const cloud = tex('sky')
  cloud.mapping = T.EquirectangularReflectionMapping
  k.scene.background = cloud
  k.scene.backgroundIntensity = 2.827
  k.scene.backgroundRotation.y = 1.432
  const trees = [0, 1, 2].map(
    (i) => new T.MeshBasicMaterial({ map: tex('tree' + i), side: T.DoubleSide, alphaTest: 0.44 }),
  )
  for (let j = 0; j < 14; j++) {
    const x = j * 2.492 - 16.429
    const card = mesh(
      side,
      new T.PlaneGeometry(),
      trees[j % 3],
      x,
      2.372 + random() * 2.847,
      -19.61 - random() * 12.916,
      10.2,
      12.331 + random() * 8.115,
      1,
    )
    card.rotation.y = (random() - 0.5) * 0.731
    card.castShadow = false
    card.userData.noBake = true
  }
  for (const d of [-1, 1]) {
    place(side, 'tree_small_02', d * 6.447, -2.167, -10.454, 10.193, d * 1.05)
    place(side, 'coastal_cliff_01', d * 21, -14, -32.07, 21.13, d * 0.487, 'max')
  }
  box(side, stone, 0, 0.19, -9.748, 22, 0.317, 7.591)
  box(side, stone, 0, 0.814, -11.992, 21.731, 1.063, 0.534)
}

function strip(k: Kit, p: T.Group, x: number, w: number, short: boolean) {
  const { box, mat } = k
  const height = 6.417
  const plaster = tiling(mat(0xdfd7c4, 'damaged_plaster'), 3.439, 3.371, 'erosion')
  const lower = tiling(mat(0x91b8a9, 'blue_plaster_weathered'), 2.531, 2.761, 'erosion')
  const trim = tiling(mat(0x505851, 'green_metal_rust'), 2.01)
  box(p, plaster, x, (height + 1.614) * 0.5, depth, w, height - 1.614, 0.499)
  box(p, lower, x, 0.81, depth, w, 1.623, 0.506)
  // Butt east and west trim against the inner edge of the long strips.
  // Let the plaster project a little farther than the painted moulding at a door.
  function course(m: T.Material, y: number, offset: number, h: number, thick: number, reveal = 0) {
    const end = short ? -depth - offset - thick * 0.5 : -depth
    const start = x ? Math.abs(x) - w * 0.5 + reveal : -end
    box(p, m, Math.sign(x) * (start + end) * 0.5, y, depth + offset, end - start, h, thick)
  }
  course(trim, 1.631, 0.274, 0.077, 0.087)
  course(trim, 0.101, 0.281, 0.212, 0.136)
  course(plaster, 5.628, 0.266, 0.273, 0.119, -0.029)
  for (const y of [5.412, 5.508, 5.772]) course(lower, y, 0.301, 0.046, 0.167, 0.012)
}

function door(k: Kit, p: T.Group, s: State, n: number) {
  const marked = s.here === 120 && n !== 2,
    toDay = s.here === 120 && n === 2
  const { box, group, mat, mesh, orb, cyl } = k
  const { rust, copper, steel, verdigris } = metals(k)
  const plaster = tiling(mat(0xe0d3be, 'damaged_plaster'), 3.976, 4.768, 'erosion')
  const brick = tiling(mat(0xa3ada5, 'brick_wall_005'), 3.867, 2.871, 'erosion')
  const bay = group(p, 0, 0, depth)
  const r = 1.134
  for (const d of [-1, 1]) {
    const w = 6.338 - r
    strip(k, p, d * (r + w * 0.5), w, n % 2 === 1)
    box(bay, brick, d * (r + 0.217), 1.512, -2.38, 0.454, 3.246, 4.712)
    box(bay, verdigris, d * r, 1.631, 0.154, 0.168, 3.347, 0.497)
    box(bay, rust, d * r, 1.578, 0.427, 0.101, 3.125, 0.103)
    for (const y of [0.317, 1.494, 2.914])
      mesh(bay, cyl, copper, d * (r - 0.114), y, 0.318, 0.058, 0.286, 0.056)
  }
  box(bay, plaster, 0, 4.753, 0, 2 * r, 3.476, 0.499)
  box(bay, steel, 0, 3.111, 0.133, 2.467, 0.199, 0.649)
  box(bay, brick, 0, 3.347, -2.481, r * 2.152, 0.437, 4.543)
  box(bay, brick, 0, -0.119, -2.578, 2.418, 0.222, 5.194)
  throughDoor(k, bay, s, n)
  const gate = group(bay, r - 0.064, 0.07, 0.067)
  gate.rotation.y = -1.382
  box(gate, verdigris, -1.059, 1.521, 0, 2.136, 3.011, 0.093)
  for (let i = 0; i < 4; i++) box(gate, steel, -1.051, 0.395 + i * 0.697, 0.067, 1.863, 0.57, 0.032)
  mesh(gate, orb, copper, -1.921, 1.14, 0.129, 0.13, 0.13, 0.129)
  if (marked) {
    eased(bay, steel, 0, 3.605, 0.348, 2.185, 0.581, 0.11, 0.031)
    lettering(k, bay, 'PRIVATE', 0, 3.614, 0.414, 2.066, 0.515)
    for (const d of [-1, 1]) mesh(bay, orb, copper, d * 1.036, 3.608, 0.416, 0.053, 0.052, 0.031)
  }
  localLight(bay, -0.42, 2.246, -2.561, toDay ? 0xa1ceff : 0xfca85e, toDay ? 22.174 : 5.817, 6.971)
}

export function works(k: Kit, s: State) {
  const { scene, box, group, mat, random, place } = k
  const { steel, rust, verdigris, rubber } = metals(k)
  const maintenance = s.here === 224
  chipFloor(k, 'plaster', 0)
  const ground = tiling(
    mat(maintenance ? 0xe6dec6 : 0xd2cec2, maintenance ? 'worn_tile_floor' : 'marble_tiles'),
    maintenance ? 2.57 : 4.39,
    maintenance ? 2.57 : 4.39,
    'polish',
  )
  // Same workshop floorwear under both rooms, reflected so the wet side
  // always faces the fanlights. The first channel supplies a relief map.
  scene.userData.treads = tex('station.mask')
  ground.userData.windowSide = maintenance ? -1 : 1
  ground.roughness = maintenance ? 0.48 : 0.569
  ground.normalScale.setScalar(maintenance ? 0.467 : 0.369)
  box(scene, ground, 0, -0.139, 0, 13.871, 0.278, 13.867)
  const roof = tiling(mat(0xb0a895, 'damaged_plaster'), 4.33, 3.9, 'erosion')
  for (let n = 0; n < 4; n++) {
    const side = group(scene)
    side.rotation.y = -n * pi * 0.5
    if (n === (maintenance ? 1 : 3)) fanlights(k, side, maintenance)
    else if (s.exits.some((e) => e.dir === ['north', 'east', 'south', 'west'][n])) door(k, side, s, n)
    else strip(k, side, 0, 12.517, n % 2 === 1)
    for (const d of [-1, 1]) {
      box(side, roof, d * 4.868, 3.191, -5.647, 0.429, 6.37, 0.512)
      box(side, verdigris, d * 4.87, 0.913, -5.607, 0.454, 1.824, 0.549)
      for (const y of [0.142, 1.797, 5.436]) box(side, steel, d * 4.866, y, -5.601, 0.556, 0.138, 0.693)
    }
  }
  for (const d of [-1, 1]) {
    box(scene, roof, d * 3.1, 6.621, 0, 6.724, 0.297, 13.211).rotation.z = -d * 0.203
    box(scene, roof, 0, 6.749, d * 5.941, 12.476, 1.871, 0.488)
  }
  for (let i = -2; i <= 2; i++) {
    const z = i * 2.743
    gantry(k, scene, z, 5.815, 11.843, 1.149)
    if (i % 2) pendant(k, scene, -0.374, 5.842, z, 1.321, maintenance ? s.roomLit : i === -1)
  }
  for (let j = -4; j <= 4; j++) {
    const h = 7.069 - Math.abs(j) * 0.272
    box(scene, steel, 1.287 * j, h, 0, 0.104, 0.207, 11.284)
  }
  const d = maintenance ? -1 : 1
  for (let i = 0; i < 3; i++) {
    const x = d * (5.348 - i * 0.337)
    pipe(
      k,
      scene,
      i === 1 ? rust : verdigris,
      [x, 4.641, -5.712],
      [x, 4.641, 5.738],
      i === 0 ? 0.147 : 0.105,
      4,
    )
  }
  for (let j = 0; j < 7; j++) {
    const x = d * (3.261 + random() * 1.179)
    const h = 2.941 + random() * 1.697
    const z = (random() - 0.5) * 5.63
    bend(
      scene,
      rubber,
      [
        [d * 5.61, 5.279, -4.518],
        [x, h + 0.316, -2.741],
        [x * 0.773, 5.691, 0],
        [x * 0.91, h, 2.11],
        [d * 5.1, 4.947, 5.614],
      ],
      0.008 + 0.009 * random(),
      38,
    )
    if (j < 3)
      bend(
        scene,
        rubber,
        [
          [d * 4.743, 4.608, z],
          [d * 4.226, h, z + 0.038],
          [d * 3.97, h - 0.243, z - 0.412],
          [d * 4.941, 0.421 + h, z - 0.811],
        ],
        0.013,
        17,
      )
  }
  for (let i = 0; i < 13; i++) {
    const x = (i % 2 ? -1 : 1) * (3.11 + random() * 2.327)
    const z = random() * 10.927 - 5.41
    spillage(k, scene, x, z, 0.723 + random() * 1.326, 53, random() * pi)
    if (i % 3 === 1 && Math.abs(x) > 4.118) place(scene, 'weed_plant_02', x, -0.033, z, 0.248, 0.311)
  }
  spillage(k, scene, -0.16, 0.7, 3.491, 146, 0.664)
  if (maintenance) maintenanceHall(k, s)
  else {
    lobby(k)
    officeClock(k)
  }
  scene.fog = new T.FogExp2(maintenance ? 0x484e54 : 0x68717b, maintenance ? 0.048 : 0.043)
}
