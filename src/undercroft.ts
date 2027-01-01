import * as T from 'three'
import { chipFloor } from './chips'
import { type Kit, arch, bend, eased, ember, hoop, localLight, rubble, shaft, tiling } from './craft'
import { filaments } from './household'
import { seeded } from './craft'
import { rocks } from './geology'

const pi = Math.PI

// A lining of masonry outside a vault. The negative space is a true arch.
// The normal on the wall faces the positive Z axis.
export function arcade(
  k: Kit,
  p: T.Object3D,
  base: T.Material,
  stone: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  height: number,
  depth: number,
  trim = 0.185,
) {
  const g = k.group(p, x, 0, z)
  const profile = new T.Shape()
  const w = r + trim
  profile.moveTo(-w, 0)
  profile.lineTo(-r, 0)
  profile.lineTo(-r, y)
  profile.absarc(0, y, r, pi, 0, true)
  profile.lineTo(r, 0)
  profile.lineTo(w, 0)
  profile.lineTo(w, height)
  profile.lineTo(-w, height)
  profile.closePath()
  const geom = new T.ExtrudeGeometry(profile, { depth, bevelEnabled: false, curveSegments: 18 })
  k.mesh(g, geom, base, 0, 0, -depth * 0.5, 1, 1, 1)
  if (trim > 0) {
    arch(k, g, stone, 0, y, 0, r - 0.025, trim, depth + 0.16, 15)
    for (const side of [-1, 1]) {
      const x = side * (r + trim * 0.5)
      const segments = Math.ceil(y / 0.335)
      for (let i = 0; i < segments; i++)
        k.box(
          g,
          stone,
          x,
          ((i + 0.5) * y) / segments,
          0,
          trim + 0.023,
          y / segments - 0.007,
          depth + 0.106 + k.random() * 0.046,
        )
      for (const h of [y - 0.045, 0.087]) k.box(g, stone, x, h, 0, trim + 0.121, 0.141, depth + 0.244)
    }
  }
  return g
}

// Slide between the mine and the cellar. Join the worn central trough
// with staggered rivets, box-section runners and two straps under each seam.
export function chute(k: Kit, x: number, y: number, z: number, yaw: number, pitch: number, length: number) {
  const { scene, mat, box, mesh, orb, group } = k
  const sheet = mat(0xb2aaa1, 'rusty_painted_metal', 1.3).clone()
  sheet.metalness = 0.64
  sheet.roughness = 0.325
  const frame = mat(0x817b69, 'rust_coarse_01')
  const rivets = mat(0x57534c)
  const g = group(scene, x, y, z, 231)
  g.rotation.set(pitch, yaw, 0, 'YXZ')
  const n = Math.ceil(length / 1.45),
    width = 1.28
  for (let j = 0; j < n; j++) {
    const a = (-length * (j + 0.5)) / n
    box(g, sheet, 0, -0.049, a, width, 0.102, length / n - 0.006)
    box(g, frame, 0, -0.105, a + 0.47, 1.45, 0.127, 0.109)
    for (const d of [-1, 1]) {
      box(g, frame, d * width * 0.514, 0.182, a, 0.06, 0.52, length / n - 0.007)
      box(g, frame, d * width * 0.514, 0.446, a, 0.086, 0.037, length / n - 0.008)
      box(g, frame, d * width * 0.429, -0.121, a, 0.071, 0.166, length / n)
      for (let i = -3; i <= 3; i++)
        mesh(g, orb, rivets, d * 0.571, 0.007, a + i * (length / n) * 0.139, 0.042, 0.019, 0.042)
    }
  }
  return g
}

// Beyond the cellar door, the brick lining fails a little at a time.
// Keep the terminal turn in silhouette, behind the last surviving arch.
function drain(
  kit: Kit,
  p: T.Group,
  r: number,
  h: number,
  south: boolean,
  floor: T.Material,
  brick: T.Material,
  trim: T.Material,
) {
  const k = seeded(kit, south ? 327 : 123)
  const { box, mat, mesh, cyl, orb, random, place } = k
  const iron = mat(0x6f6456, 'rust_coarse_01')
  const shale = mat(0xa79981, 'wet_mossy_concrete_wall', 1.35)
  const cold = south ? 0x96bfff : 0x8bc2dd
  box(p, floor, 0, -0.167, -11.61, 3.911, 0.326, 3.941)
  box(p, brick, 0, h + r + 0.167, -11.061, 3.521, 0.421, 5.581)
  for (const d of [-1, 1]) {
    box(p, brick, d * (r + 0.161), 1.353, -10.757, 0.31, 3.454, 3.412)
    box(p, trim, d * (r - 0.052), 0.122, -8.769, 0.179, 0.231, 5.916)
    mesh(p, cyl, iron, d * (r - 0.11), h * 0.76, -8.815, 0.061, 5.064, 0.062).rotation.x = pi * 0.5
    for (let j = 0; j < 4; j++)
      mesh(p, cyl, iron, d * (r - 0.11), h * 0.76, -6.536 - j * 1.418, 0.084, 0.059, 0.087).rotation.x =
        pi * 0.5
  }
  for (let i = 0; i < 3; i++) {
    const z = -6.842 - 1.989 * i
    arch(k, p, trim, 0, h, z, r - 0.117, 0.161, 0.221, 13)
    for (const d of [-1, 1]) box(p, trim, d * (r - 0.038), h * 0.5, z, 0.157, h, 0.227)
  }
  box(p, mat(0x100e12, '', 1, true), 0, 1.84, -13.37, 4.117, 4.5, 0.328)
  for (let j = 0; j < 37; j++) {
    const d = j % 3 === 1 ? -1 : 1
    const w = 0.45 + random() * 1.396
    const x = d === -1 ? -1.43 + random() * 0.51 : 0.91 + random() * 0.428
    const drop = mesh(
      p,
      rocks[j % 5],
      shale,
      x,
      random() * 2.27,
      -10.878 - random() * 1.779,
      w,
      w * 1.266,
      w * 1.48,
    )
    drop.rotation.set(0.26, random() * pi, 0.494 * random())
  }
  for (let j = 0; j < 61; j++) {
    const w = 0.062 + 0.361 * random() ** 2
    const chip = mesh(
      p,
      rocks[j % 4],
      j % 2 === 0 ? trim : shale,
      (random() - 0.5) * 1.673,
      w * 0.137,
      -7.386 - 4.878 * random(),
      w,
      w * 0.71,
      w,
    )
    chip.rotation.y = j
  }
  if (!south) {
    place(p, 'caged_hanging_light', 0.186, 1.801, -9.442, 0.468, pi)
    mesh(p, cyl, iron, 0.186, 2.314, -9.442, 0.031, 0.358, 0.031)
    mesh(p, orb, ember(0xffb268, 4.73), 0.186, 1.983, -9.442, 0.122, 0.159, 0.122).castShadow = false
    localLight(p, 0.166, 1.766, -9.472, 0xffaa6b, 4.86, 3.65)
  }
  localLight(p, -0.31, 0.863, -11.413, cold, 5.283, 4.231)
  localLight(p, 0.413, 0.908, -7.327, cold, south ? 2.34 : 5.36, 5.124)
}

export function cellar(k: Kit) {
  const { scene, group, random, box, mat, block, place, mesh, cyl, orb } = k
  const flagstone = tiling(mat(0xb3aea4, 'stone_floor'), 3.6, 3.6, 'polish')
  flagstone.roughness = 0.551
  flagstone.normalScale.setScalar(0.573)
  const stone = tiling(mat(0xb8b3aa, 'castle_brick_01'), 3.81, 3.48, 'erosion')
  const brick = tiling(mat(0xafa595, 'brick_moss_001'), 3.7, 3.14, 'erosion')
  // The near side of the masonry must cover its whole width in the
  // shadow map, including the seam immediately under the barred vents.
  brick.shadowSide = stone.shadowSide = T.FrontSide
  const trim = tiling(mat(0xbdb39c, 'wet_mossy_concrete_wall'), 1.8, 2.1, 'erosion')
  const beams = tiling(mat(0x946c50, 'medieval_wood'), 2.81, 1.53)
  const wood = mat(0x805e47, 'worn_planks', 0.87)
  const iron = mat(0x928476, 'rust_coarse_01')
  const soot = mat(0x070809, '', 1, true)
  const laundry = mat(0xb8976c, 'brown_leather')
  box(scene, flagstone, 0, -0.148, 0, 14, 0.298, 19.5)
  for (const d of [-1, 1]) {
    const side = group(scene)
    if (d === 1) side.rotation.y = pi
    const r = d === 1 ? 0.883 : 0.755,
      y = d === 1 ? 0.648 : 1.644
    const gap = r + 0.207
    arcade(k, side, stone, trim, 0, y, -5.886, r, 4.55, 0.584, 0.207)
    for (const sign of [-1, 1]) {
      box(side, stone, sign * (gap + 6.316) * 0.5, 2.187, -5.886, 6.316 - gap, 4.64, 0.584)
      box(side, brick, sign * (r + 0.161), 1.45, -7.644, 0.381, 3.562, 3.481)
    }
    drain(k, side, r, y, d === 1, flagstone, brick, trim)
    box(side, brick, 0, y + r + 0.111, -7.579, 2.28, 0.42, 3.61)
  }
  // Daylight through the high ventilation openings on the west side.
  box(scene, stone, 5.91, 1.999, 0, 0.55, 4.61, 11.67)
  box(scene, brick, -5.91, 1.125, 0, 0.55, 2.41, 11.84)
  box(scene, brick, -5.91, 3.962, 0, 0.55, 1.028, 11.84)
  for (const z of [-5, -2.31, 1.031, 4.79]) {
    const width = z === -5 ? 2.37 : z === 4.79 ? 2.59 : 0.583
    box(scene, brick, -5.91, 2.88, z, 0.55, 1.161, width)
  }
  const sky = ember(0xb6dfff, 3.442)
  const holes = group(scene, -6, 2.87, 0.137)
  // The oblique reflection camera can see past the foot of the wall.
  // Only the high vents have sky behind them.
  const outside = box(holes, sky, -1.636, 0.992, 0, 0.068, 3.996, 17)
  outside.castShadow = false
  outside.userData.noBake = true
  for (const h of [2.316, 3.46]) box(scene, trim, -5.756, h, 0, 0.735, 0.124, 11.72)
  for (let i = 0; i < 33; i++) {
    const z = i * 0.229 - 3.77
    box(scene, iron, -5.871, 2.882, z, 0.052, 1.134, 0.049).rotation.x = i === 13 ? 0.218 : 0
    if (!(i % 4)) {
      box(
        scene,
        wood,
        -5.686,
        2.331 + random() * 0.561,
        z,
        0.077,
        0.142 + random() * 0.091,
        1.745,
      ).rotation.x = random() * 0.931 - 0.477
    }
  }
  // The floor above is continuous except for the trap door.
  const boards = tiling(mat(0x90684d, 'weathered_planks'), 3.41)
  const ax = 2.201,
    az = -2.74
  for (const d of [-1, 1]) {
    const cx = (d * 6.26 + ax + d * 0.83) * 0.5,
      cz = (d * 6.19 + az + d * 0.983) * 0.5
    box(scene, boards, cx, 4.136, 0, Math.abs(d * 6.26 - ax) - 0.825, 0.319, 12.57)
    box(scene, boards, ax, 4.136, cz, 1.671, 0.319, Math.abs(d * 6.19 - az) - 0.982)
    box(scene, beams, ax + 0.914 * d, 3.83, az, 0.19, 0.386, 2.37)
    box(scene, beams, ax, 3.83, az + 1.083 * d, 1.86, 0.386, 0.212)
  }
  const wrapped = box(scene, soot, ax, 5.33, az, 4.21, 0.1, 4.33)
  wrapped.castShadow = false
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.79
    if (x > 1.31 && x < 3.21) {
      box(scene, beams, x, 3.86, 1.997, 0.123, 0.257, 7.27)
      box(scene, beams, x, 3.86, -4.868, 0.123, 0.257, 1.968)
    } else box(scene, beams, x, 3.86, 0, 0.121, 0.241, 11.43)
  }
  for (const z of [-4.36, -0.84, 2.662, 5.078]) {
    box(scene, beams, 0, 3.616, z, 11.42, 0.296, 0.295)
    for (const d of [-1, 1]) {
      const x = d * (z === 2.662 ? 3.237 : 3.667)
      box(scene, trim, x, 0.288, z, 0.597, 0.611, 0.623)
      box(scene, beams, x, 2.013, z, 0.301, 3.079, 0.313)
      for (const r of [-1, 1]) {
        box(scene, beams, x + 0.54 * r, 2.979, z, 0.174, 1.484, 0.229).rotation.z = -r * 0.862
        for (const y of [0.84, 2.161, 3.344])
          mesh(scene, orb, iron, x + 0.063 * r, y, z + 0.164, 0.073, 0.072, 0.043)
      }
      for (const y of [0.671, 2.694, 3.377]) box(scene, iron, x, y, z, 0.353, 0.084, 0.374)
      block(x, z, 0.531, 0.56)
    }
  }

  const stair = group(scene, ax, 0, 1.112, 177)
  for (let i = 0; i < 16; i++) {
    const h = 0.174 + i * 0.227,
      z = -i * 0.272
    eased(stair, wood, 0, h, z, 1.399, 0.088, 0.318, 0.012)
    for (const d of [-1, 1]) {
      mesh(stair, cyl, iron, 0.546 * d, h + 0.044, z, 0.031, 0.006, 0.031)
      if (i % 3 === 0 && i < 12) box(stair, wood, d * 0.668, h + 0.474, z, 0.074, 1.073, 0.074)
    }
  }
  for (const d of [-1, 1]) {
    box(stair, beams, d * 0.527, 1.704, -2.018, 0.153, 0.342, 5.44).rotation.x = 0.695
    box(stair, beams, d * 0.67, 2.21, -1.26, 0.111, 0.104, 3.637).rotation.x = 0.695
  }
  block(ax, -0.959, 1.41, 4.523)
  chute(k, -2.681, 0.18, -2.374, pi * 0.5, 0.714, 5.89)
  block(-4.317, -2.384, 3.05, 1.396)
  for (let i = 0; i < 42; i++) {
    const w = 0.07 + random() ** 2 * 0.312
    const a = random() * 6.28
    const item = mesh(
      scene,
      rocks[i % 5],
      i % 3 ? stone : iron,
      -2.577 + random() * 0.831,
      w * 0.159,
      -2.379 + Math.sin(a) * random(),
      w,
      w * 0.742,
      w * 0.893,
    )
    item.rotation.y = a
  }
  for (const [x, z, h] of [
    [-4.927, 0.322, 1.185],
    [-4.971, 1.373, 1.164],
    [-4.107, 0.592, 1.057],
    [4.666, -3.22, 1.049],
    [4.562, -2.22, 1.282],
    [3.924, -2.778, 0.953],
    [4.69, 3.78, 1.082],
  ]) {
    place(scene, 'wine_barrel_01', x, -0.008, z, h, random() * 6.28)
    block(x, z, h * 0.633, h * 0.68)
  }
  place(scene, 'wine_bottles_01', -4.107, 1.049, 0.592, 0.35, 0.18)
  place(scene, 'wooden_bucket_01', -3.336, 0, 0.511, 0.46, 0.224)
  place(scene, 'wooden_broom', -4.141, 0, 1.184, 1.532, 0.371).rotation.z = 0.27
  for (const [x, z, w] of [
    [3.714, -5.107, 0.91],
    [4.483, -4.741, 0.835],
    [4.371, 2.26, 1.133],
    [-4.422, 3.813, 1.051],
    [4.924, 0.727, 0.965],
  ]) {
    place(scene, 'wooden_crate_02', x, 0, z, w, random() * 0.719, 'max')
    block(x, z, w * 0.89, w * 0.79)
  }
  place(scene, 'vintage_suitcase', -4.154, 0, 2.924, 0.72, 0.29, 'max')
  place(scene, 'spinning_wheel_01', -2.277, 0, -4.828, 1.492, 0.702)
  block(-2.277, -4.828, 1.37, 1.011)
  place(scene, 'dry_branches_medium_01', 1.67, 0, 2.884, 1.081, -0.756, 'max')
  for (let i = 0; i < 12; i++) {
    const z = 3.511 + (random() - 0.5) * 1.996
    box(scene, beams, 4.48 + random() * 0.7, 0.85, z, 0.16, 2.143, 0.084).rotation.z = -(
      0.28 +
      random() * 0.523
    )
  }
  for (const x of [-1.695, 4.862]) {
    bend(
      scene,
      iron,
      [
        [x, 2.72, -5.71],
        [x, 3.023, -5.331],
        [x, 3.039, -1],
        [x, 3.018, 4.962],
        [x, 2.767, 5.671],
      ],
      0.045,
      37,
    )
    for (const z of [-4.36, -0.84, 2.662, 5.078]) {
      hoop(scene, iron, x, 3.024, z, 0.059, 0.012, 12)
      shaft(k, scene, iron, [x, 3.06, z], [x, 3.582, z], 0.032)
    }
  }
  place(scene, 'industrial_caged_sconce', 4.673, 1.842, -5.419, 0.431, 0.054)
  mesh(scene, orb, ember(0xff9427, 5), 4.673, 2.056, -5.131, 0.094, 0.17, 0.094).castShadow = false
  localLight(scene, 4.615, 2.109, -4.913, 0xff9648, 10.367, 6.54)
  localLight(scene, -5.137, 2.795, 0.238, 0xaed3ff, 8.309, 5.81)
  // Fallen chips collect around posts, the slide and the edges of the room.
  chipFloor(k, 'brick', 0.001)
  rubble(k, 170, 5.36, [trim, brick, laundry, wood, iron], 0.421)
  rubble(k, 47, 1.696, [trim, brick, iron], 0.978, -2.612, -2.118)
  filaments(
    k,
    [
      [
        [-5.437, 3.472, -1.889],
        [-4.412, 3.46, -1.985],
        [-5.412, 2.241, -1.731],
      ],
      [
        [-3.421, 3.442, -1.071],
        [-2.677, 3.439, -1.084],
        [-3.51, 2.612, -1.096],
      ],
      [
        [3.432, 3.446, -1.214],
        [2.716, 3.484, -1.195],
        [3.477, 2.731, -1.137],
      ],
      [
        [-5.47, 3.426, 1.936],
        [-4.098, 3.476, 1.889],
        [-5.436, 2.614, 2.016],
      ],
    ],
    0.114,
  )
  scene.fog = new T.FogExp2(0x53616d, 0.041)
}
