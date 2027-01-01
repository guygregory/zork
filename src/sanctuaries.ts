import { brokenWall, stairCrag } from './breach'
import { seepage } from './seepage'
import { skull } from './necropolis'
import { shaftRoom } from './grating'
import * as T from 'three'
import { type Kit, arch, bend, hoop, localLight, tiling, turn } from './craft'
import { inscription, splatter } from './inscription'
import { ascent, column, lower, plinth, type Well } from './stonework'
import { rocks } from './geology'
import { crags, land, smooth } from './terrain'
import { surfaceFinish } from './lighting'
import type { State } from './world'
import { bearings } from './compass'

const pi = Math.PI,
  tau = 2 * pi
export function shafts(k: Kit, s: State): Well[] {
  if (s.here === 130) {
    k.scene.userData.mouths = { north: { a: 0, r: 3.213, y: 0.236 } }
    return [lower(k, 0, -3.541, 1.598, 3.799)]
  }
  if (s.here === 62 || s.here === 176) {
    const abyss = s.here === 176
    const well = lower(k, 3.436, -0.339, 1.462, 3.556, -pi * 0.5, 177, abyss ? 'hades' : 'atlantis')
    if (abyss) {
      for (let i = 0; i < 8; i++) {
        const d = i % 2 === 0 ? 1 : -1
        const cranium = skull(k, k.scene, 1.849 + Math.floor(i / 2) * 0.521, 0.793, -0.339 + 0.878 * d, 0.937)
        cranium.rotation.set(0.077, -1.571 + 0.786 * Math.cos(i * 2), 0.286 * Math.sin(i))
      }
    }
    return [well]
  }
  if (s.here === 93) return [lower(k, 0.612, -3.091, 1.317, 3.017)]
  return []
}

function atlantis(k: Kit) {
  const { scene, group, mat, random, box, mesh, cyl, block, place } = k
  const verde = mat(0x6caaa6, 'marble_01', 1.35)
  const stone = tiling(mat(0xa89981, 'seaworn_stone_tiles'), 2.8, 2.7, 'erosion')
  const metal = mat(0xbf8739)
  const algae = mat(0x779a6a, 'mossy_rock')
  // Matched rows with one collapsed bay, and a break in the western row.
  for (const d of [-1, 1]) {
    const line = group(scene, 3.107 * d, 0, 0)
    for (let i = 0; i < 4; i++) {
      const z = i * 2.693 - 4.173
      const damaged = (i === 2 && d === 1) || (i === 1 && d === -1)
      const h = damaged ? 1.496 + random() * 0.82 : 5.744
      const pillar = column(k, line, 0, z, 0.401, h, verde, metal, damaged)
      if (damaged) pillar.rotation.z = -d * 0.099
      block(line.position.x, z, 0.968, 1.11)
      const position = new T.Vector3(d * 3.107, 0, z)
      if (i !== 3 && !(d === 1 && i === 2)) {
        const bay = group(scene, position.x, 0, z + 1.346)
        bay.rotation.y = d * pi * 0.5
        if (!damaged) {
          arch(k, bay, stone, 0, 4.262, 0, 1.048, 0.387, 0.741)
          box(bay, stone, 0, 5.73, 0, 2.879, 0.52, 0.886)
          box(bay, metal, 0, 5.59, 0.43, 2.863, 0.051, 0.068)
        }
      }
      if (!damaged) {
        const fish = group(line, -d * 0.505, 3.121, z)
        fish.rotation.y = -d * pi * 0.5
        box(fish, stone, 0, -0.469, -0.061, 0.682, 0.097, 0.616)
        box(fish, metal, 0, -0.533, -0.076, 0.601, 0.031, 0.526)
        box(fish, verde, 0, -0.631, -0.14, 0.317, 0.226, 0.357).rotation.x = -0.498
        place(fish, 'bronze_ray_statue', 0, -0.431, 0.027, 0.849, 0.019, 'max')
      }
      for (let j = 0; j < 9; j++) {
        const x = position.x + (random() - 0.5) * 1.714
        const b = mesh(
          scene,
          rocks[j % 5],
          algae,
          x,
          0.056,
          z + (random() - 0.5) * 1.36,
          0.59 + random() * 0.47,
          0.286,
          0.668,
        )
        b.rotation.y = random() * tau
      }
    }
    const entablature = group(scene, 0, 0, d * 4.148)
    for (const dx of [-1, 1]) {
      column(k, entablature, dx * 1.774, 0, 0.301, 4.652, verde, metal)
      block(dx * 1.774, d * 4.148, 0.733, 0.733)
    }
    arch(k, entablature, stone, 0, 3.837, 0, 1.423, 0.356, 0.685, 19)
  }
  const tumble = column(k, scene, 3.336, 0.972, 0.41, 2.718, verde, metal, true)
  tumble.rotation.z = 1.389
  tumble.rotation.y = -0.199
  tumble.position.y = 0.552
  block(2, 0.741, 2.389, 0.918)
  ascent(k, 0, -2.404, 2.43, 0, 12)
  const dais = group(scene, -1.82, 0, -2.05)
  turn(
    dais,
    verde,
    0,
    0,
    0,
    [
      [0, 0],
      [0.811, 0],
      [0.831, 0.082],
      [0.717, 0.173],
      [0.496, 0.185],
      [0.491, 0.337],
      [0.556, 0.354],
      [0.561, 0.391],
      [0, 0.391],
    ],
    36,
  )
  for (const [h, r] of [
    [0.086, 0.804],
    [0.331, 0.487],
  ])
    hoop(dais, metal, 0, h, 0, r, 0.023).rotation.x = pi * 0.5
  for (let i = 0; i < 22; i++) {
    const a = (i * tau) / 22
    mesh(dais, cyl, metal, 0.489 * Math.sin(a), 0.259, 0.489 * Math.cos(a), 0.038, 0.102, 0.038)
  }
  block(-1.82, -2.05, 1.3, 1.3)
  localLight(scene, -1.815, 1.469, -1.484, 0x94eeee, 4.229, 3.642)
  localLight(scene, 1.472, 3.537, -2.172, 0x5dc4c4, 36.711, 10.834)
  // The remaining friezes form a shell pattern above the tidemark.
  for (const d of [-1, 1]) {
    for (const z of [-4.173, 1.214, 3.906]) {
      if (d === 1 && z === 1.214) continue
      const crest = group(scene, d * 2.716, 1.892, z)
      crest.rotation.y = -d * pi * 0.5
      hoop(crest, metal, 0, 0, 0.014, 0.195, 0.016)
      for (let j = -4; j <= 4; j++) {
        const theta = j * 0.246
        const rib = mesh(
          crest,
          cyl,
          metal,
          0.069 * Math.sin(theta),
          0.093 * Math.cos(theta) - 0.058,
          0.013,
          0.019,
          0.206,
          0.022,
        )
        rib.rotation.z = -theta
      }
    }
    for (let j = 0; j < 8; j++) {
      const x = d * (2.65 + random() * 0.77),
        z = -4.359 + random() * 7.863
      for (let i = 0; i < 16; i++) {
        const a = random() * tau,
          r = 0.194 * random()
        const shell = mesh(
          scene,
          rocks[i % 5],
          stone,
          x + r * Math.sin(a),
          0.043,
          z + r * Math.cos(a),
          0.057,
          0.029 + random() * 0.157,
          0.063,
        )
        shell.rotation.z = 0.413 * Math.sin(a)
      }
    }
  }
  // Old tide lines and trailing seaweed on fractured stone.
  for (let j = 0; j < 94; j++) {
    const a = (j * tau) / 94
    const r = 5.211 + random() * 0.357
    const h = 1.87 + random() * 1.752
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    if (Math.abs(x) < 1.071) continue
    bend(
      scene,
      algae,
      [
        [x, h, z],
        [x * 0.956, h - 0.37, z * 0.96],
        [x * 0.948, h - 0.467 - random(), z * 0.939],
        [x * 0.925, h - 1.96 * random(), z * 0.915],
      ],
      0.016 + random() * 0.021,
      8,
      5,
    )
  }
}

function round(k: Kit, s: State) {
  const { scene, mat, mesh, box, group, block, random } = k
  const slate = mat(0x927868, 'slate_floor_03')
  const slab = mat(0xc0ac89, 'large_sandstone_blocks_01')
  const border = mat(0xd1af72, 'granite_tile_03')
  const iron = mat(0x835846, 'rust_coarse_01')
  const dark = mat(0x54312c, 'volcanic_rock_tiles')
  const radial = mat(0xdeceab, 'marble_mosaic_tiles')
  mesh(scene, k.cyl, radial, 0, -0.092, 0, 5.21, 0.204, 5.21)
  for (const [radius, width, count] of [
    [2.637, 0.117, 126],
    [2.801, 0.274, 84],
    [2.982, 0.086, 132],
    [4.356, 0.216, 131],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        r = radius + (random() - 0.5) * 0.022
      const m = radius === 2.801 ? (i % 2 ? dark : border) : slate
      if (i % 17 === 16 && radius > 2.796) continue
      const piece = box(
        scene,
        m,
        r * Math.sin(a),
        -0.039 + 0.012 * random(),
        r * Math.cos(a),
        ((tau * r) / count) * 0.967,
        0.103,
        width,
      )
      piece.rotation.y = a
      piece.castShadow = false
    }
  }
  const inlay = new T.RingGeometry(0.661, 0.842, 64)
  const disk = mesh(scene, inlay, border, 0, 0.016, 0, 1, 1, 1)
  disk.rotation.x = -pi * 0.5
  for (let i = 0; i < 8; i++) {
    const a = i * pi * 0.25
    const door = s.exits.some((e) => e.dir === bearings[i])
    const bay = group(scene)
    bay.rotation.y = -a
    for (const d of [-1, 1]) {
      const r = 1.339 * d,
        z = -4.785
      const pilaster = group(bay, r, 0, z)
      plinth(k, pilaster, slab, 0.321, 0.471, iron)
      box(pilaster, slab, 0, 1.344, 0, 0.44, 1.764, 0.543)
      box(pilaster, border, 0, 2.119, 0, 0.561, 0.183, 0.607)
      for (const h of [0.623, 1.918]) box(pilaster, iron, 0, h, 0, 0.47, 0.065, 0.576)
      block(r * Math.cos(a) - z * Math.sin(a), z * Math.cos(a) + r * Math.sin(a), 0.642, 0.683)
    }
    arch(k, bay, slab, 0, 2.193, -4.775, 1.097, 0.439, 0.684, 11)
    const key = box(bay, border, 0, 3.593, -4.372, 0.318, 0.471, 0.123)
    key.rotation.z = 0.785
    if (!door) {
      for (let j = 0; j < 51; j++) {
        const x = (random() - 0.5) * 2.673
        const size = 0.421 + random() * 0.917
        const rock = mesh(
          bay,
          rocks[j % 5],
          j % 3 ? slate : slab,
          x,
          (1 - Math.abs(x) * 0.383) * random() * 2.857,
          -4.991 + random() * 0.887,
          size,
          size * 0.981,
          size * 1.481,
        )
        rock.rotation.set(0.423 * random(), random() * pi, random() * pi)
      }
    }
  }
  localLight(scene, 2.89, 1.703, -2.902, 0xffb470, 6.282, 7.61)
}

function defaced(k: Kit) {
  const { group, scene, mesh, box, mat, place, block } = k
  const rock = mat(0x988875, 'rock_face_03')
  const tablet = group(scene, 0.361, 0.03, -3.673, 84)
  tablet.rotation.y = -0.095
  const wall = tiling(mat(0xb9a68d, 'wet_mossy_concrete_wall'), 3.42, 3.02, 'erosion')
  box(tablet, wall, 0, 1.894, -0.073, 3.687, 4.08, 0.624)
  inscription(k, tablet, 0, 1.756, 0.242, 3.438, 2.169, 'damaged')
  for (const d of [-1, 1]) {
    mesh(tablet, rocks[d === 1 ? 4 : 2], rock, d * 2.138, 1.547, -0.09, 1.512, 5.465, 2.114)
    place(tablet, 'lion_head', d * 1.108, 2.833, 0.374, 0.722, -d * 0.149, 'max')
    box(tablet, wall, 0, d * 1.158 + 1.775, 0.23, 3.525, 0.103, 0.19)
  }
  for (let i = 0; i < 8; i++) {
    mesh(tablet, rocks[i % 5], rock, (i - 3.5) * 0.551, 0.037, 0.258, 1.053, 0.314 + k.random() * 0.481, 0.96)
  }
  localLight(tablet, -1.05, 0.936, 1.141, 0xffbf77, 6.104, 4.967)
  block(0.37, -3.63, 4.834, 1.625)
}

// Each impact cuts a tapered groove. The fresh chips on its two
// shoulders catch opposite sides of a moving lamp. The dried stains
// share this surface so they follow it all the way into the cuts.
function axeMarks(k: Kit, parent: T.Group, rock: T.MeshStandardMaterial) {
  const { mesh, box, random } = k
  const w = 2.331,
    h = 2.47
  const stain = splatter(k, parent, 0, 1.226, 0.588, w, h, '#4c1a10', true)
  const blows = Array.from({ length: 8 }, (_, i) => {
    const x = (random() - 0.5) * 1.445,
      y = 0.653 - random() * 0.887
    const angle = 0.313 + random() * 0.511 + (i === 0 ? 1.64 : 0)
    return { x, y, c: Math.cos(angle), s: Math.sin(angle), half: 0.332 + 0.298 * random() }
  })
  const scarred = surfaceFinish(k.mat(0xab9c88, 'rock_face_03'), 'erosion')
  scarred.vertexColors = true
  scarred.userData.outcrop = true
  const face = new T.PlaneGeometry(w, h, 168, 177)
  const { position: p } = face.attributes
  const tint = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const edge = smooth(Math.min(w * 0.5 - Math.abs(x), h * 0.5 - Math.abs(y)), 0, 0.163)
    const nick = land(x * 35.133, y * 36.71)
    const grain = crags(2.318 * x, 1.471 * y) + 0.432 * land(12.61 * x, y * 14.512)
    let depth = 0,
      fresh = 0
    for (const a of blows) {
      const u = ((x - a.x) * a.c + (y - a.y) * a.s) / a.half
      if (Math.abs(u) >= 1) continue
      const v = (x - a.x) * a.s - (y - a.y) * a.c + 0.023 * u * u + 0.007 * nick
      const span = Math.sqrt(1 - u * u) * (0.054 + 0.013 * grain)
      depth = Math.max(depth, (0.081 * (span - Math.abs(v))) / 0.054)
      fresh = Math.max(fresh, ((1 - smooth(Math.abs(Math.abs(v) - span), 0.002, 0.021)) * span) / 0.054)
    }
    const z = 0.057 * grain + 0.012 * nick - depth + 0.008 * fresh
    p.setZ(i, -0.225 + edge * (0.225 + z))
    const f = (0.961 + 0.209 * grain + 0.432 * fresh) * (1 - 0.669 * smooth(depth, 0.007, 0.073))
    tint.push(f, f * (0.945 + 0.1 * fresh), f * (0.923 + 0.18 * fresh))
  }
  face.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  face.computeVertexNormals()
  box(parent, rock, 0, 1.226, -0.078, w, h, 0.927)
  mesh(parent, face, scarred, 0, 1.226, 0.588, 1, 1, 1)
  stain.geometry.dispose()
  stain.scale.setScalar(1)
  stain.geometry = face
}

function scars(k: Kit, s: State) {
  const { scene, mat, mesh, random, block, group } = k
  const giant = s.here === 78
  const cliff = tiling(mat(0xb6a59a, 'rock_face_03'), 3.82, 4.559, 'erosion')
  const d = giant ? 1 : -1
  const m = group(scene, d * 2.96, 0, -3.937)
  m.rotation.y = -d * 0.581
  axeMarks(k, m, cliff)
  for (let i = 0; i < 28; i++) {
    const x = (i % 2 ? -0.994 : 0.994) + random() * 0.281
    const r = 0.363 + random() * 0.647
    const a = mesh(m, rocks[i % 5], cliff, x, random() * 2.535, 0.427, r, r * 1.41, r)
    a.rotation.y = random() * pi
  }
  for (let j = 0; j < 9; j++) {
    const a = mesh(m, rocks[j % 5], cliff, (j - 4) * 0.325, 2.477, 0.186, 0.883, 0.743, 1.342)
    a.rotation.z = random()
  }
  block(2.96 * d, -3.87, 2.731, 2.441)
  for (const [x, z, w] of [
    [1.37, -0.56, 1.21],
    [-0.62, -1.036, 0.94],
    [0.99, -2.71, 0.527],
  ]) {
    const decal = splatter(k, scene, x, 0.001, z, w, w * 1.37, '#45100a')
    decal.rotation.x = -pi * 0.5
  }
  if (giant) {
    const stair = ascent(k, -0.1, -2.022, 2.13, 0.115, 14, 0.226, 0.266)
    stairCrag(k, stair)
    brokenWall(k, s)
    localLight(scene, 1.374, 2.131, -3.281, 0xe99349, 5.171, 5.84)
  } else {
    mesh(scene, rocks[1], cliff, 2.67, 0.326, -3.849, 1.866, 1.039, 1.479).rotation.y = 1.113
    k.place(scene, 'wooden_crate_02', 3.213, 0, -2.458, 0.936, 0.128, 'max')
    k.place(scene, 'dry_branches_medium_01', 2.384, 0, -2.26, 1.357, -0.637, 'max')
    block(3.092, -2.997, 1.14, 2.147)
  }
}

function echo(k: Kit, s: State) {
  const { scene, mat, mesh, random, block } = k
  // Basalt columns turn the overhead light into a series of narrow bands.
  const m = surfaceFinish(mat(0x728890, 'dark_rock_02', 2.383), 'erosion')
  const basalt = new T.CylinderGeometry(0.531, 0.551, 1, 6)
  for (let i = 0; i < 61; i++) {
    const a = ((i + 0.38) * tau) / 61
    const x = Math.sin(a),
      z = Math.cos(a)
    if (Math.abs(z) < 0.251 || (z < 0 && Math.abs(x) < 0.254)) continue
    for (let j = 0; j < 2; j++) {
      const r = 5.736 - j * 0.739
      const h = (j === 0 ? 6.625 : 2.155) + random() * (j === 0 ? 8.176 : 4.948)
      const pillar = mesh(scene, basalt, m, x * r, h * 0.5 - 0.138, z * r, 0.753, h, 0.786)
      pillar.rotation.y = a
    }
    block(x * 4.921, z * 4.921, 0.82, 0.814)
  }
  ascent(k, 0, -2.076, 2.2, 0, 14, 0.24, 0.263)
  localLight(scene, -2.77, 2.912, -0.414, 0x59bbd2, 14.106, 7.764)
  localLight(scene, 3.61, 4.612, 3.185, 0x72a8e9, 10.268, 9.083)
  scene.userData.resonance = !s.quiet
  // One bright pool catches the eye at the base of the black columns.
  // Coloured rock facets keep the scale of the organ pipes readable.
  for (let d of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const f = (j + 1) * 0.247
      const x = d * (1.61 + 1.41 * Math.sin(f)),
        z = -3.824 + 0.799 * Math.cos(f)
      const h = 1.076 + random() ** 2 * 3.747
      const pillar = mesh(scene, basalt, m, x, h * 0.413, z, 0.613, h, 0.629)
      pillar.rotation.y = f
      if (j === 4) block(x, z, 1.292, 1.569)
    }
    localLight(scene, d * 2.362, 0.936, -2.817, d === 1 ? 0xffaa58 : 0xffd595, 5.596, 5.45)
  }
  scene.fog = new T.FogExp2(0x194254, 0.073)
}

export function sanctuary(k: Kit, s: State) {
  const id = s.here
  if (id === 4) atlantis(k)
  if (id === 15) round(k, s)
  if (id === 69) defaced(k)
  if (id === 205) echo(k, s)
  if (id === 127 || id === 78) scars(k, s)
  if (id === 216) shaftRoom(k, s)
  if (id === 130) {
    const { scene, box, group, mat, mesh } = k
    const stone = tiling(mat(0xc9aa80, 'castle_brick_07'), 2.341, 2.72, 'erosion')
    const cap = tiling(mat(0xcdbcaa, 'wet_mossy_concrete_wall'), 2.146, 2.715)
    // A heavy buttressed retaining wall around the north stairhead.
    const wall = group(scene, 0, 0, -5.272)
    for (const d of [-1, 1]) {
      box(wall, stone, d * 2.046, 2.47, -0.16, 1.728, 5.141, 1.632)
      for (let j = 0; j < 10; j++) {
        const b = box(wall, cap, d * 1.413, 0.242 + 0.522 * j, 0.619, 0.506, 0.516, 0.472)
        b.rotation.y = 0.038 * Math.cos(j * 3.4)
      }
      for (let j = 0; j < 6; j++) {
        const b = mesh(
          wall,
          rocks[j % 5],
          cap,
          d * (1.709 + 0.346 * k.random()),
          0.138 + j * 0.717,
          0.67,
          0.959,
          1.628,
          1.938,
        )
        b.rotation.y = j * 1.72
      }
    }
    box(wall, stone, 0, 3.887, -0.271, 3.16, 2.83, 1.56)
    box(wall, cap, 0, 2.971, 0.507, 3.257, 0.177, 0.611)
    box(wall, stone, 0, 1.961, -0.711, 2.936, 2.621, 1.134)
    localLight(wall, -0.873, 3.011, 1.213, 0xffaf76, 4.362, 4.57)
  }
  if (id === 38) ascent(k, -2.26, -1.729, 1.587, 0.399, 12)
  seepage(k, id)
}
