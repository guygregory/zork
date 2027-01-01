import * as T from 'three'
import { chipFloor } from './chips'
import { type Kit, ember, hoop, localLight, rubble, tiling } from './craft'
import { arcade } from './undercroft'
import { bearings } from './compass'
import { pavement, type Well } from './stonework'
import type { State } from './world'

const pi = Math.PI,
  tau = pi * 2

// An enclosed arcade, with real depth behind each doorway. In the temple the
// east entrance is the stairway, with the prayer on the wall directly above.
export function masonry(k: Kit, s: State, height: number, lightMarble = false, egypt = false) {
  const { scene, group, box, mat } = k
  const mirror = s.name === 'Mirror Room'
  const panel = egypt
    ? 'large_sandstone_blocks_01'
    : mirror
      ? 'granite_tile_03'
      : lightMarble
        ? 'marble_01'
        : 'castle_brick_01'
  const walls = tiling(
    mat(egypt ? 0xe5c691 : lightMarble ? 0xcbbfae : mirror ? 0x7e9091 : 0xa89b86, panel),
    3.532,
    3.376,
    'erosion',
  )
  const base = tiling(
    mat(egypt ? 0xb38b59 : 0x7b8282, egypt ? 'large_sandstone_blocks_01' : 'seaworn_stone_tiles'),
    2.46,
    2.123,
    'erosion',
  )
  const granite = tiling(mat(0x605857, 'granite_tile_03'), 4.4)
  const cap = tiling(mat(egypt ? 0xc7a16e : 0xbbab93, 'worn_rock_natural_01'), 2.989)
  const metal = mat(0xbf8739)
  // Thick walls must occlude the sun before the top face of the
  // skirting. Otherwise a line of daylight grazes the far moulding.
  walls.shadowSide = T.FrontSide
  const dark = mat(0x030608, '', 1, true)
  const sides: T.Group[] = []
  for (let i = 0; i < 4; i++) {
    const side = group(scene)
    side.rotation.y = -i * pi * 0.5
    sides.push(side)
    const passage = s.exits.some((e) => e.dir === bearings[i * 2]) && !(s.here === 2 && i === 1)
    const w = passage ? 1.652 : 0
    const material = i === (s.here === 82 ? 1 : 3) && [82, 2].includes(s.here) ? granite : walls
    for (const d of [-1, 1]) {
      const x = (w + 6.623) * d * 0.5,
        width = 6.623 - w
      box(side, material, x, height * 0.5, -6.194, width, height + 0.163, 0.731)
      box(side, base, x, 0.579, -5.858, width, 1.178, 0.192)
      for (const [h, t, v] of [
        [0.093, 0.186, 0.41],
        [0.237, 0.133, 0.31],
        [1.098, 0.083, 0.281],
        [1.195, 0.131, 0.366],
        [1.297, 0.076, 0.282],
      ]) {
        box(side, h === 1.098 ? metal : cap, x, h, -5.854, width, t, v)
      }
      if (!mirror || i !== 2) {
        const corner = group(side, d * 5.382, 0, -5.474)
        box(corner, walls, 0, height * 0.5, 0, 0.744, height, 0.615)
        for (const y of [0.189, 1.267, height - 0.996, height - 0.49])
          box(corner, cap, 0, y, 0, 0.961, 0.253, 0.917)
      }
    }
    for (const [h, t, v] of [
      [height - 0.867, 0.159, 0.29],
      [height - 0.693, 0.115, 0.46],
      [height - 0.45, 0.38, 0.505],
      [height - 0.094, 0.211, 0.73],
    ])
      box(side, h === height - 0.693 ? metal : cap, 0, h, -5.827, 11.867, t, v)
    if (!passage) continue
    if (egypt && i === 3) {
      // This door is at the head of the stair, 2.57 m above the floor.
      // The stair supplies its own arch and passage through the opening.
      box(side, base, 0, 1.22, -6.194, 3.304, 2.44, 0.731)
      for (const d of [-1, 1]) {
        box(side, walls, d * 1.507, 3.808, -6.194, 0.291, 2.736, 0.731)
        box(side, metal, d * 1.49, 4.162, -5.801, 0.271, 0.083, 0.067)
      }
      box(side, walls, 0, (height + 5.176) * 0.5, -6.194, 3.304, height - 5.176, 0.731)
      continue
    }
    const high = s.here === 2 && i === 0
    const spring = high ? 3.16 : 2.172
    arcade(k, side, walls, cap, 0, spring, -6.155, 1.285, height, 0.731, 0.368)
    for (const d of [-1, 1]) box(side, base, d * 1.48, 1.842, -7.746, 0.456, 4.7, 2.814)
    box(side, base, 0, spring + 1.391, -7.703, 3.041, 0.673, 3.12)
    const openView = mirror || ((s.here === 18 || s.here === 2) && i === 2) || (s.here === 129 && i === 0)
    if (!openView) box(side, dark, 0, 1.987, -9.195, 3.131, 5.522, 0.11)
    if (!(s.here === 18 && i === 2)) box(side, base, 0, -0.181, -7.914, 3.532, 0.337, 3.14)
    if (i < 2 || mirror)
      localLight(
        side,
        0.216,
        1.83,
        -7.139,
        mirror && i < 2 ? 0x82cde3 : 0xe2b36e,
        mirror && i < 2 ? 5.94 : i === 3 ? 2.626 : 4.828,
        5.34,
      )
  }
  return { sides, walls, base, granite, cap, metal }
}

// Roof aperture with a shaft and a ring of carved or corroded stone. Keep
// the bright upper opening out of shadow-map generation and the diffuse bake.
export function skylight(k: Kit, top: number, x: number, z: number, r: number, slats = false, slate = false) {
  const { scene, mat, mesh, group, box, cyl } = k
  const material = tiling(
    mat(slate ? 0x837872 : 0xb2a18a, slate ? 'castle_wall_slates' : 'worn_rock_natural_01'),
    3.72,
    3.568,
    'erosion',
  )
  const roof = pavement(k, material, [{ x, z, r }], 6.42)
  roof.position.y = top
  const steel = mat(0x775d4b, 'rust_coarse_01')
  const opening = group(scene, x, top, z)
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36
    const key = box(
      opening,
      material,
      (r + 0.213) * Math.sin(a),
      0.236,
      (r + 0.213) * Math.cos(a),
      r * 0.192,
      0.941,
      0.456,
    )
    key.rotation.y = a
  }
  hoop(opening, steel, 0, -0.26, 0, r + 0.231, 0.059, 54).rotation.x = pi * 0.5
  if (slats) {
    for (let j = -5; j <= 5; j++) {
      const x = j * r * 0.168,
        len = 2 * Math.sqrt(r * r - x * x)
      box(opening, steel, x, 0.037, 0, 0.074, 0.098, len)
    }
    for (const z of [-r * 0.46, r * 0.46]) box(opening, steel, 0, 0.048, z, 1.86 * r, 0.148, 0.122)
  }
  const light = mesh(
    opening,
    cyl,
    ember(k.lightField.sun.color.getHex(), 3.169),
    0,
    1.77,
    0,
    r * 4.94,
    0.074,
    r * 4.94,
  )
  light.castShadow = false
  light.userData.noBake = true
}

export function hallFloor(
  k: Kit,
  type: string,
  tint: number,
  size: number,
  wells: Well[] = [],
  rough = 0.485,
) {
  chipFloor(k, 'limestone', 0, wells)
  const m = tiling(k.mat(tint, type), size, size, 'polish')
  m.normalScale.setScalar(0.456)
  m.roughness = rough
  if (wells.length) return pavement(k, m, wells)
  return k.box(k.scene, m, 0, -0.129, 0, 13.34, 0.258, 13.34)
}

export function frieze(k: Kit, p: T.Object3D, y: number, a: number, b: number, z: number, c: number) {
  const { box, mat } = k
  const ornate = mat(0xbf8739)
  const color = mat(c, 'leather_white')
  const n = Math.ceil((b - a) / 0.318)
  const step = (b - a) / n
  const rail = 0.059
  const offset = 0.207
  box(p, color, (a + b) * 0.5, y, z, b - a, 2 * offset - rail, 0.079)
  for (const d of [-1, 1]) box(p, ornate, (a + b) * 0.5, y + offset * d, z, b - a, rail, 0.176)
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * step
    box(p, ornate, x, y, z + 0.052, 0.192, 0.192, 0.049).rotation.z = 0.785
    box(p, color, x, y, z + 0.082, 0.116, 0.116, 0.049).rotation.z = 0.785
  }
}

export function fallout(k: Kit) {
  const { scene, box, random, mat } = k
  const stone = mat(0xbfb6a3, 'wet_mossy_concrete_wall'),
    brick = mat(0x90887e, 'castle_brick_07')
  rubble(k, 431, 5.73, [stone, brick, mat(0x716350, 'dry_riverbed_rock')], 0.388)
  for (let j = 0; j < 51; j++) {
    const x = (j % 2 ? 1 : -1) * (3.757 + random() * 1.58)
    const z = (j % 4 > 1 ? 1 : -1) * (2.588 + random() * 2.797)
    const r = 0.148 + random() * 0.417
    const b = box(scene, j % 2 ? stone : brick, x, r * 0.088, z, r, r * 0.416, r * 0.771)
    b.rotation.set(random() * 0.51, random() * tau, random() * 0.283)
  }
}
