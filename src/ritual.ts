import * as T from 'three'
import { type Kit, arch, bend, eased, hoop, localLight, turn, tiling } from './craft'
import { inscription } from './inscription'
import { masonry, hallFloor, skylight, fallout, frieze } from './vault'
import { ascent, lower, plinth, column, brazier } from './stonework'
import type { State } from './world'
import { lunette } from './votive'
import { lancets } from './rose'
import { tex } from './library'

const pi = Math.PI,
  tau = 2 * pi

// A continuous stone bench and a raised table, both cut away at the bottom.
// The book and the two lit candles remain separate, pickable story objects.
function table(k: Kit, marble: T.Material, basalt: T.Material, metal: T.Material) {
  const { scene, group, box, mat, block, place, mesh, orb } = k
  const altar = group(scene, 0, 0, 2.534, 35)
  altar.rotation.y = pi
  const velvet = mat(0x673131, 'quatrefoil_jacquard_fabric')
  box(altar, basalt, 0, 0.072, 0, 3.841, 0.144, 1.658)
  box(altar, marble, 0, 0.18, 0, 3.585, 0.118, 1.482)
  box(altar, metal, 0, 0.241, 0, 3.48, 0.052, 1.356)
  for (const d of [-1, 1]) {
    const post = group(altar, d * 1.313, 0.242, 0)
    post.scale.z = 1.412
    plinth(k, post, basalt, 0.399, 0.762, metal)
    for (const z of [-1, 1]) {
      const end = group(post, 0, 0.386, z * 0.364)
      if (z < 0) end.rotation.y = pi
      place(end, 'lion_head', 0, -0.212, 0.035, 0.457)
      hoop(end, metal, 0, -0.189, 0.123, 0.089, 0.014)
    }
  }
  eased(altar, marble, 0, 1.098, 0, 3.546, 0.215, 1.211, 0.037)
  for (const y of [1.033, 1.153]) box(altar, metal, 0, y, 0, 3.555, 0.021, 1.221)
  eased(altar, basalt, 0, 1.207, 0, 3.604, 0.048, 1.298, 0.013)
  box(altar, velvet, 0, 1.233, 0, 1.088, 0.007, 1.32)
  const rows = 19,
    cols = 44
  const cloth = new T.PlaneGeometry(1.09, 0.938, cols, rows)
  const v = cloth.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      t = 0.5 - v.getY(i) / 0.938
    v.setZ(i, t * (0.038 * Math.sin(28 * x + 1.39 * t) + 0.028 * Math.cos(41 * x - 1.19 * t) + 0.052))
    v.setY(i, v.getY(i) + t * t * (0.19 * Math.abs(x) + 0.018 * Math.sin(24 * x)))
  }
  cloth.computeVertexNormals()
  mesh(altar, cloth, velvet, 0, 0.767, 0.662, 1, 1, 1)
  inscription(k, altar, 0, 0.814, 0.756, 0.532, 0.435, 'seal')
  for (const d of [-1, 1]) {
    const x = d * 0.487
    bend(
      altar,
      metal,
      [
        [x, 1.231, -0.636],
        [x, 1.237, 0.532],
        [x, 1.159, 0.663],
        [x, 0.471, 0.699],
      ],
      0.0093,
      28,
    )
    for (let i = 0; i < 5; i++)
      mesh(altar, orb, metal, d * (0.344 + 0.033 * i), 0.382 + i * 0.009, 0.716, 0.024, 0.079, 0.028)
  }
  block(0, 2.534, 3.86, 1.672)
}

// Look through the arcade at the far end of the temple. Use the actual
// statue at the south end, and the profile of the broad stair to the north.
// No copies of movable story objects are embedded in this distant view.
function nave(
  k: Kit,
  side: T.Group,
  north: boolean,
  stone: T.Material,
  marble: T.MeshStandardMaterial,
  cap: T.Material,
  metal: T.Material,
) {
  const { box, mesh, mat, group } = k
  const g = group(side, 0, 0, -14.827)
  const blue = tiling(mat(0xb8ac91, 'marble_mosaic_tiles'), 3.89, 3.33, 'wear')
  box(g, blue, 0, -0.125, 0, 12.743, 0.252, 11.547)
  box(g, stone, 0, 6.287, 0, 12.761, 0.33, 13.267)
  box(g, stone, 0, 3.155, -5.871, 12.953, 6.817, 0.358)
  for (const d of [-1, 1]) {
    box(g, stone, d * 5.943, 3.066, 0, 0.504, 6.921, 12.147)
    box(g, stone, d * 3.482, 3.066, 5.934, 4.134, 6.978, 0.412)
    for (const z of [-3.737, 3.737]) {
      column(k, g, d * 2.729, z, 0.52, 6.267, marble, metal)
      box(g, cap, d * 2.729, 5.819, z, 1.949, 0.529, 1.947)
    }
  }
  arch(k, g, cap, 0, 2.337, 5.618, 1.261, 0.276, 0.478)
  box(g, cap, 0, 5.271, 5.911, 4.348, 2.886, 0.542)
  if (north) {
    const niche = group(g, 0, 0, -4.61)
    plinth(k, niche, stone, 1.072, 0.729, metal)
    k.place(niche, 'gothic_statue', 0, 0.747, 0, 3.371)
    const sun = group(niche, 0, 3.762, -0.611)
    const ray = new T.ConeGeometry(0.067, 1, 4)
    for (let i = 0; i < 54; i++) {
      const g = group(sun)
      g.rotation.z = (tau * i) / 54
      const length = i % 3 ? 1.321 : 1.52
      mesh(g, ray, i % 3 ? metal : cap, 0, 0.922 + length * 0.5, 0, 1, length, 1)
    }
    for (const r of [0.896, 1.043, 1.483]) hoop(sun, metal, 0, 0, 0.064, r, 0.043, 51)
    const altar = group(g, 0, 0, -2.534)
    const cloth = mat(0x673131, 'quatrefoil_jacquard_fabric')
    for (const d of [-1, 1]) box(altar, marble, d * 0.911, 0.473, 0, 0.228, 0.963, 0.818)
    box(altar, marble, 0, 0.941, 0, 2.722, 0.211, 1.071)
    box(altar, cloth, 0, 1.058, 0, 0.814, 0.027, 1.092)
    box(altar, cloth, 0, 0.806, 0.552, 0.814, 0.52, 0.026)
    localLight(g, -0.814, 3.824, -2.552, 0xffc87f, 27.936, 7.976)
  } else {
    for (let j = 0; j < 9; j++) {
      const y = (j + 1) * 0.143,
        z = -j * 0.337 - 2.782
      box(g, stone, 0, y * 0.5, z, 2.519, y, 0.337)
      box(g, cap, 0, y - 0.042, z + 0.036, 2.54, 0.083, 0.344)
    }
    arch(k, g, marble, 0, 3.228, -5.422, 1.473, 0.246, 0.568)
    for (const d of [-1, 1]) box(g, marble, d * 1.604, 2.209, -5.391, 0.239, 2.045, 0.528)
    localLight(g, 0.337, 3.687, -3.652, 0xffae6a, 20.161, 7.627)
  }
  localLight(g, 1.121, 3.117, 2.744, 0x93cbee, 13.672, 7.491)
}

// Both halves of the temple have the same pillars and cornice. North and
// south use opposite approaches so the altar faces the player on arrival.
export function temple(k: Kit, s: State) {
  const { scene, box, group, mat, mesh, block, place, random } = k
  const north = s.here === 2
  const height = 8.541
  const { sides, walls, base, cap, metal, granite } = masonry(k, s, height, true)
  const marble = mat(0xf4eadc, 'marble_01')
  const basalt = tiling(mat(0x60584c, 'granite_tile_03'), 1.992)
  nave(k, sides[north ? 2 : 0], north, walls, marble, cap, metal)
  const pit = { x: -4.136, z: 4.092, r: 0.828 }
  hallFloor(
    k,
    'marble_mosaic_tiles',
    0xbaa991,
    3.74,
    north ? [lower(k, 3.848, -0.047, 2.075, 3.583, -pi * 0.5)] : [pit],
    0.397,
  )
  skylight(k, height, -2.226, north ? -3.32 : 4.01, north ? 2.371 : 1.64, north)
  if (!north) lancets(k, -2.226, height - 0.042, 4.01, 1.66)
  for (let i = 0; i < 4; i++) {
    const side = sides[i]
    const brick = i === 3 ? granite : cap
    frieze(k, side, 5.959, -5.386, 5.386, -5.743, north ? 0x184047 : 0x592724)
    for (const d of [-1, 1]) {
      box(side, brick, 3.736 * d, 6.862, -5.484, 2.771, 0.142, 0.674)
      box(side, cap, d * 3.635, 6.447, -5.658, 0.444, 0.82, 0.352)
      const head = group(side, 3.649 * d, 6.499, -5.34)
      place(head, 'lion_head', 0, -0.347, 0, 0.72)
    }
    for (let j = -5; j <= 5; j++) box(side, brick, j * 0.937, 7.386, -5.579, 0.381, 0.531, 0.387)
  }
  for (const d of [-1, 1]) {
    for (const z of [-3.741, 3.741]) {
      if (!north && z > 0 && d < 0) continue
      const x = d * (north ? 2.569 : 3.382)
      const r = north && z < 0 ? 0.653 : 0.442
      column(k, scene, x, z, r, height - 0.396, marble, metal)
      block(x, z, 2.756 * r, 2.756 * r)
      box(scene, walls, x, height - 0.292, z, 3.031 * r, 0.617, 3.072 * r)
    }
  }
  if (north) {
    // Broad steps rising between the north pillars. The upper passage
    // continues through the taller opening in the wall.
    const way = group(scene, 0, 0, -3.492, 177)
    for (let j = 0; j < 12; j++) {
      const y = (j + 1) * 0.129,
        z = -j * 0.351
      box(way, marble, 0, y * 0.5, z, 2.506, y, 0.367)
      box(way, cap, 0, y - 0.043, z + 0.041, 2.529, 0.073, 0.339)
    }
    block(0, -4.898, 2.496, 3.157)
    localLight(way, 0.231, 2.362, -3.142, 0xe38638, 9.327, 4.7)
    const writing = group(sides[1], 0, 3.118, -5.607, 71)
    box(writing, basalt, 0, 0, 0, 3.763, 3.389, 0.239)
    for (const d of [-1, 1]) {
      box(writing, metal, d * 1.725, 0, 0.132, 0.046, 3.193, 0.068)
      box(writing, metal, 0, d * 1.509, 0.132, 3.51, 0.046, 0.069)
    }
    box(writing, cap, 0, 0, 0.124, 3.36, 2.873, 0.047)
    inscription(k, writing, 0, 0, 0.154, 3.267, 2.814)
    for (const d of [-1, 1]) {
      plinth(k, group(scene, 4.639, 0, 2.267 * d), basalt, 0.416, 0.985, cap)
      brazier(k, scene, 4.639, 2.267 * d, 1.316, 0.871)
      block(4.639, 2.267 * d, 0.968, 0.96)
      place(sides[3], 'marble_bust_01', d * 2.075, 1.668, -5.05, 1.43, 0.684)
      plinth(k, group(sides[3], d * 2.075, 0, -5.05), basalt, 0.679, 1.663, metal)
      block(-5.05, d * 2.075, 1.317, 1.317)
    }
    localLight(sides[1], -0.174, 4.117, -4.418, 0xedc180, 5.384, 5.648)
    plinth(k, group(scene, -1.812, 0, -1.283), marble, 0.384, 0.856, metal)
    block(-1.812, -1.283, 0.746, 0.746)
    localLight(scene, -1.911, 1.964, -0.773, 0xffd393, 1.736, 2.713)
  } else {
    table(k, marble, basalt, metal)
    const central = group(sides[2], 0, 0, -4.62)
    plinth(k, central, granite, 1.072, 0.729, metal)
    // Gold sunburst and broken triumphal arch behind the altar.
    const disk = group(central, 0, 3.762, -0.612)
    for (let i = 0; i < 54; i++) {
      const a = (i * tau) / 54
      const ray = group(disk)
      ray.rotation.z = a
      const len = i % 3 === 0 ? 1.52 : 1.321
      mesh(ray, new T.ConeGeometry(0.067, len, 4), i % 3 ? metal : cap, 0, 0.922 + len / 2, 0, 1, 1, 1)
    }
    for (const r of [0.896, 1.043, 1.483]) hoop(disk, metal, 0, 0, 0.064, r, 0.043, 64)
    place(central, 'gothic_statue', 0, 0.747, 0, 3.371)
    block(0, 4.62, 2.152, 2.152)
    localLight(central, -0.131, 4.685, 0.763, 0xffc169, 17.671, 6.693)
    for (const d of [-1, 1]) {
      lunette(k, sides[d === 1 ? 1 : 3], d === 1)
      arch(k, sides[d === 1 ? 1 : 3], marble, 0, 2.514, -5.427, 2.273, 0.335, 0.336, 23)
      const x = d * 4.172
      plinth(k, group(scene, x, 0, 0.462), basalt, 0.476, 1.251, cap)
      brazier(k, scene, x, 0.462, 1.579, 0.913)
      block(x, 0.462, 0.963, 0.968)
    }
    const well = group(scene, pit.x, 0, pit.z, 'down')
    block(pit.x, pit.z, pit.r * 1.78, pit.r * 1.78)
    for (let i = 0; i < 29; i++) {
      const a = (tau * i) / 29
      const stone = group(well, 0.927 * Math.sin(a), 0, 0.927 * Math.cos(a))
      stone.rotation.y = a
      box(stone, cap, 0, 0.013, 0, 0.209, 0.121 + random() * 0.109, 0.32)
      box(stone, base, 0, -1.761, 0, 0.213, 3.53, 0.231)
    }
    box(well, mat(0x020408, '', 1, true), 0, -3.15, 0, 2.132, 0.35, 2.12)
    localLight(well, 0, -1.213, 0, 0x72a5bb, 0.529, 2)
  }
  fallout(k)
}

function fresco(k: Kit, p: T.Group, n: number, x: number, y: number, z: number, w: number, h: number) {
  const matter = new T.MeshStandardMaterial({
    map: tex('art-' + n),
    roughness: 0.843,
    color: 0xf3d59f,
    normalMap: tex('worn_plaster_wall.nr'),
    normalScale: new T.Vector2(0.32, 0.32),
  })
  matter.userData.wear = true
  const mural = k.mesh(p, new T.PlaneGeometry(), matter, x, y, z, w, h, 1)
  mural.castShadow = false
  return mural
}

// Lotus capitals, banded shafts and an inlaid architrave. The wall paintings
// use the Met's Open Access facsimiles as plaster textures.
export function egypt(k: Kit, s: State) {
  const { scene, box, group, mat, mesh, orb, block, place } = k
  const height = 6.61
  const { sides, walls, metal, base, granite, cap } = masonry(k, s, height, false, true)
  const blue = mat(0x214265, 'worn_plaster_wall'),
    jade = mat(0x176c70, 'worn_plaster_wall')
  const red = mat(0xa33a1e, 'worn_plaster_wall')
  const sand = mat(0xffdfaf, 'worn_rock_natural_01')
  const colors = [red, blue, metal, jade]
  hallFloor(k, 'stone_tiles_03', 0xf6d59e, 2.967, [], 0.573)
  skylight(k, height, -0.186, -3.624, 1.277, false)

  // Lay the painted coffers out in the ceiling plane. The middle bay over the dais
  // is open to the light, and each end of the outer bays rests on a lotus capital.
  for (const x of [-3.62, 0, 3.62]) {
    for (const z of x === 0 ? [1.32, 3.96] : [-1.32, 1.32]) {
      const coffer = group(scene, x, 6.529, z)
      if (x < 0) coffer.rotation.y = pi
      box(coffer, blue, 0, 0.048, 0, 2.526, 0.08, 2.526)
      fresco(k, coffer, 544502, 0, 0, 0, 2.209, 2.189).rotation.x = pi * 0.5
      for (let j = 0; j < 4; j++) {
        const rim = group(coffer, 0, 0, 0)
        rim.rotation.y = j * pi * 0.5
        box(rim, metal, 0, 0, 1.131, 2.212, 0.051, 0.042)
        box(rim, jade, 0, 0.008, 1.205, 2.243, 0.095, 0.058)
        box(rim, red, 1.19, -0.019, 1.19, 0.141, 0.084, 0.141)
        mesh(rim, orb, metal, 1.19, -0.056, 1.19, 0.057, 0.039, 0.057)
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    const side = sides[i]
    for (let j = 0; j < 3; j++) box(side, colors[j], 0, 5.229 + 0.138 * j, -5.78, 11.228, 0.109, 0.21)
    for (let j = -18; j <= 18; j++)
      box(side, colors[(j + 19) % 4], 0.279 * j, 5.289, -5.62, 0.119, 0.262, 0.114)
    for (const d of [-1, 1]) {
      const panel = group(side, d * 3.872, 0, -5.701)
      box(panel, walls, 0, 2.678, 0, 1.832, 4.867, 0.201)
      fresco(k, panel, 544598, 0, 3.147, 0.111, 1.469, 3.654)
      inscription(k, side, d * 2.519, 3.152, -5.777, 0.576, 3.431, 'tomb')
      place(
        side,
        i % 2 ? 'antique_ceramic_vase_01' : 'brass_vase_02',
        d * 4.117,
        0,
        -4.857,
        i % 2 ? 1.122 : 0.918,
        0.61 * d,
      )
    }
    if (i !== 3) {
      const plaque = group(side, 0, 3.172, -5.701)
      box(plaque, walls, 0, 0, 0, 4.373, 3.122, 0.209)
      fresco(k, plaque, [544601, 544602, 544596][i], 0, 0, 0.116, 4.217, 2.682)
      for (const d of [-1, 1]) box(plaque, blue, 0, d * 1.424, 0.143, 4.427, 0.084, 0.064)
    }
  }

  for (const d of [-1, 1]) {
    for (const z of [-3.673, 3.783]) {
      const x = d * 2.831
      const post = group(scene, x, 0, z)
      block(x, z, 1.497, 1.517)
      box(post, base, 0, 0.092, 0, 1.481, 0.19, 1.49)
      turn(
        post,
        sand,
        0,
        0,
        0,
        [
          [0.728, 0.148],
          [0.682, 0.299],
          [0.622, 0.334],
          [0.577, 0.511],
          [0.546, 1.198],
          [0.501, 4.732],
          [0.471, 5.119],
          [0.593, 5.25],
          [0.612, 5.514],
          [0.82, 5.923],
          [0.866, 6.101],
          [0.817, 6.261],
          [0, 6.281],
        ],
        48,
      )
      for (let j = 0; j < 6; j++) {
        for (const h of [1.244, 4.233, 5.221]) {
          const r = h < 2 ? 0.553 : h < 5 ? 0.514 : 0.597 + j * 0.037
          hoop(post, colors[(j + 1) % 4], 0, h + 0.114 * j, 0, r, 0.061, 44).rotation.x = pi * 0.5
        }
      }
      for (let j = 0; j < 18; j++) {
        const a = (tau * j) / 18
        const flap = group(post, 0, 0, 0)
        flap.rotation.y = a
        mesh(flap, orb, colors[j % 4], 0, 0.887, 0.543, 0.12, 0.781, 0.127)
        mesh(flap, orb, colors[j % 4], 0, 5.839, 0.758, 0.228, 0.664, 0.119).rotation.x = 0.377
      }
      box(post, base, 0, 6.399, 0, 1.792, 0.401, 1.797)
    }
    const pedestal = group(scene, d * 1.61, 0, -4.551)
    plinth(k, pedestal, base, 0.529, 0.937, metal)
    place(pedestal, 'concrete_cat_statue', 0, 0.953, 0, 1.073, -0.393 * d)
    block(d * 1.61, -4.551, 1.12, 1.122)
    brazier(k, scene, d * 1.991, -2.136, 1.082, 0.836)
    plinth(k, group(scene, d * 1.991, 0, -2.136), granite, 0.423, 0.779, metal)
    block(d * 1.991, -2.136, 0.86, 0.86)
  }
  const dais = group(scene, 0, 0, -1.043)
  for (const [h, w, t] of [
    [0.065, 3.623, 0.143],
    [0.167, 3.422, 0.089],
    [0.256, 3.179, 0.122],
    [0.488, 2.748, 0.385],
    [0.621, 2.83, 0.142],
    [0.734, 2.978, 0.127],
  ]) {
    box(dais, h === 0.488 ? granite : h === 0.621 ? blue : cap, 0, h, 0, w, t, w * 0.529)
  }
  for (const d of [-1, 1]) {
    const face = group(dais, 0, 0.46, d * 0.742)
    face.rotation.y = d === 1 ? 0 : pi
    inscription(k, face, 0, 0, 0, 2.638, 0.264, 'tomb')
  }
  block(0, -1.043, 3.661, 1.923)
  // The west door is the return stair to the prayer.
  ascent(k, -2.155, 0, 2.159, pi * 0.5, 12, 0.214, 0.286, 177, true)
  localLight(scene, 0.439, 2.927, -3.241, 0xffc574, 14.89, 6.719)
  fallout(k)
}
