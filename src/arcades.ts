import * as T from 'three'
import { type Kit, arch, hoop, localLight, seeded, tiling } from './craft'
import { passageArch } from './crossroads'
import { column, plinth } from './stonework'
import { rocks } from './geology'
import type { State } from './world'

// Views from the long passage to the mosaic in the Round Room, and back.
// The centre is pinched between two ribs. Keep the return sightline open
// even when the player is facing directly away from the arrival bearing.
function link(k: Kit, p: T.Object3D, fromRound: boolean) {
  const { box, mesh, mat, random } = k
  const stone = tiling(mat(0xb39f83, 'castle_brick_07'), 2.81, 2.93, 'erosion')
  const rock = mat(0x908677, 'rock_face_03')
  const tile = tiling(mat(0xb4a58e, 'seaworn_stone_tiles'), 3.17)
  const edge = mat(0x978768, 'marble_01')
  const end = fromRound ? 17.4 : 10.88
  const length = end - 4.87
  const center = -4.87 - length * 0.5
  box(p, stone, 0, 3.862, center, 4.736, 1.254, length + 0.213)
  box(p, tile, 0, -0.134, center, 3.857, 0.272, length + 0.18)
  for (const d of [-1, 1]) {
    box(p, stone, 1.634 * d, 1.621, center, 0.689, 4.129, length + 0.414)
    for (let i = 0; i < length * 2; i++) {
      const z = -5.31 - i * 0.494
      const w = 0.157 + random() * 0.072
      const curb = box(p, edge, d * (0.937 + 0.076 * random()), 0.056, z, w, 0.142, 0.473)
      curb.rotation.y = 0.112 * random()
      for (let j = 0; j < 3; j++) {
        const depth = 0.643 + 0.516 * random()
        const chip = mesh(
          p,
          rocks[(i + j) % 5],
          rock,
          d * (1.532 + 0.129 * random()),
          0.41 + j * 1.352,
          z,
          depth,
          1.188 + 0.829 * random(),
          0.776,
        )
        chip.rotation.set(0.384 * random(), d * 0.112 * i, -d * 0.185)
      }
    }
  }
  for (let j = 0; j < 96; j++) {
    const x = (j % 2 ? 1 : -1) * (0.361 + 0.712 * random())
    const w = 0.029 + random() ** 3 * 0.203
    const pebb = mesh(
      p,
      rocks[j % 5],
      j % 3 ? stone : tile,
      x,
      0.146 * w,
      -5.13 - random() * (length - 0.311),
      w * 1.247,
      w * 0.764,
      w,
    )
    pebb.rotation.set(0.143, j, 0.121)
    pebb.castShadow = w > 0.119
  }
  if (fromRound) {
    for (const [z, r] of [
      [-8.014, 1.044],
      [-11.067, 0.878],
      [-13.291, 1.036],
      [-16.812, 1.239],
    ])
      passageArch(k, p, 0, z, r, 2.04, 0)
    localLight(p, 1.02, 2.184, -8.64, 0x82d4ff, 9.641, 5.47)
    localLight(p, -0.94, 1.976, -13.948, 0xeb894a, 11.6, 6.2)
  } else {
    passageArch(k, p, 0, -7.492, 1.073, 2.048, 0)
    localLight(p, -0.793, 1.983, -8.132, 0x759bb8, 3.591, 4.937)
  }
}
function mosaic(k: Kit, p: T.Group) {
  const { group, mesh, box, mat, cyl } = k
  const slate = tiling(mat(0x897764, 'slate_floor_03'), 3.142)
  const sandstone = tiling(mat(0xd1b992, 'large_sandstone_blocks_01'), 3.34, 3.43, 'erosion')
  const dark = mat(0x060c14)
  const granite = mat(0xb59869, 'granite_tile_03')
  box(p, slate, 0, -0.186, 0, 12.18, 0.366, 10.986)
  box(p, sandstone, 0, 6.418, 0, 12, 0.516, 11.441)
  mesh(p, cyl, mat(0xe1d5b2, 'marble_mosaic_tiles'), 0, -0.113, 0, 5.21, 0.266, 5.21)
  for (const r of [2.651, 2.836, 2.973])
    hoop(p, granite, 0, 0.001, 0, r, 0.042, 54).rotation.x = Math.PI * 0.5
  for (let n = 0; n < 8; n++) {
    const gate = group(p)
    gate.rotation.y = -n * Math.PI * 0.25
    for (const d of [-1, 1]) {
      box(gate, sandstone, 1.592 * d, 3.133, -5.08, 1.033, 6.247, 0.742)
      box(gate, granite, 1.372 * d, 1.037, -4.716, 0.478, 2.131, 0.514)
      for (const y of [0.369, 2.141]) box(gate, sandstone, 1.358 * d, y, -4.709, 0.576, 0.187, 0.689)
    }
    arch(k, gate, sandstone, 0, 2.193, -4.776, 1.098, 0.44, 0.681, 11)
    box(gate, sandstone, 0, 4.798, -5.07, 2.239, 3.136, 0.796)
    if (n !== 4) box(gate, dark, 0, 1.964, -5.623, 3.094, 4.198, 0.194)
  }
  localLight(p, -0.74, 3.791, -0.531, 0x99dbff, 34.81, 8.63)
  localLight(p, 2.893, 1.723, -2.924, 0xffb16c, 8.81, 5.97)
}

function silverHall(k: Kit, p: T.Group, broken: boolean) {
  const { box, mat, group, place, mesh } = k
  const brass = mat(0xbf8739)
  const wall = tiling(mat(0xa7adba, 'castle_brick_01'), 3.489, 3.387, 'erosion')
  const granite = tiling(mat(0x777d89, 'granite_tile_03'), 3.798)
  box(p, granite, 0, -0.145, 0, 12.396, 0.286, 11.987)
  box(p, wall, 0, 6.724, 0, 12.532, 0.212, 12.443)
  box(p, wall, 0, 6.761, -5.977, 12.731, 0.716, 0.632)
  box(p, wall, 0, 0.0, -5.977, 12.731, 0.507, 0.632)
  arch(k, p, granite, 0, 2.154, 5.24, 1.236, 0.458, 0.43)
  box(p, wall, 0, 5.382, 5.508, 3.53, 3.791, 0.376)
  for (const d of [-1, 1]) {
    box(p, wall, d * 5.513, 3.235, -5.977, 1.901, 6.789, 0.632)
    box(p, wall, d * 5.842, 3.61, 0, 0.467, 7.284, 12.472)
    box(p, wall, d * 3.597, 3.48, 5.502, 4.916, 7.288, 0.36)
    for (const s of [-1, 1]) {
      column(k, p, d * (s < 0 ? 5.092 : 2.079), 5.02 * s, 0.313, 6.531, granite, brass)
      const pedestal = group(p, d * (s < 0 ? 4.319 : 3.752), 0, s * (s < 0 ? 3.82 : 4.71))
      pedestal.rotation.y = d * (s < 0 ? -0.923 : Math.PI + 0.321)
      plinth(k, pedestal, granite, 0.83, 0.827, brass)
      place(pedestal, 'gothic_statue', 0, 0.866, 0, 2.56)
    }
    box(p, brass, 0, 3.324 + d * 3.123, -5.421, 9.398, 0.089, 0.193)
    box(p, brass, 4.632 * d, 3.324, -5.421, 0.11, 6.127, 0.143)
  }
  // From the corridor the only visible part of the reflection is the far
  // colonnade. Reverse those few bays across the plane of the glass, so
  // their parallax is correct even at the edge of the passage. The complete
  // mirror inside the hall is rendered using a second camera.
  if (broken) {
    box(p, granite, 0, 3.323, -5.524, 9.16, 6.12, 0.141)
  } else {
    const opposite = group(p, 0, 0, -10.862)
    box(opposite, granite, 0, -0.126, -0.25, 11.88, 0.236, 11.362)
    box(opposite, wall, 0, 6.734, -0.25, 12, 0.231, 11.362)
    box(opposite, wall, 0, 5.216, -5.461, 11.89, 3.77, 0.416)
    box(opposite, mat(0x111524), 0, 1.691, -6.113, 3.37, 3.82, 0.269)
    for (const d of [-1, 1]) {
      box(opposite, wall, d * 3.543, 2.61, -5.402, 4.865, 5.412, 0.392)
      box(opposite, wall, d * 5.848, 3.21, 0, 0.478, 6.611, 12.44)
      column(k, opposite, d * 2.079, -5.02, 0.313, 6.53, granite, brass)
      const altar = group(opposite, d * 3.752, 0, -4.71)
      altar.rotation.y = -d * 0.321
      plinth(k, altar, granite, 0.83, 0.827, brass)
      place(altar, 'gothic_statue', 0, 0.866, 0, 2.56)
      for (const z of [-5.21, -5.153]) {
        box(opposite, brass, 1.204 * d, 1.063, z, 0.062, 2.126, 0.066)
        box(opposite, granite, 1.31 * d, 1.034, z + 0.047, 0.183, 2.068, 0.228)
      }
    }
    for (let i = -19; i <= 19; i++)
      box(p, brass, 0.226 * i, 0.209, -5.293, 0.092, 0.092, 0.066).rotation.z = Math.PI * 0.25
    arch(k, opposite, granite, 0, 2.154, -5.24, 1.236, 0.458, 0.424)
    arch(k, opposite, brass, 0, 2.154, -5.021, 1.187, 0.04, 0.042)
    const pane = mat(0xaccadb, 'marble_01').clone()
    pane.transparent = true
    pane.opacity = 0.133
    pane.depthWrite = false
    pane.roughness = 0.233
    pane.metalness = 0.782
    const face = mesh(p, new T.PlaneGeometry(9.088, 6.07), pane, 0, 3.325, -5.431, 1, 1, 1)
    face.castShadow = false
    face.userData.noBake = true
    localLight(opposite, 0.591, 3.217, -3.113, 0x80c6ff, 37.24, 7.753)
    localLight(opposite, -1.673, 1.394, -4.156, 0xffb867, 8.46, 4.52)
  }
  localLight(p, -1.16, 4.817, -4.644, 0x83dedb, 28.747, 8.764)
  localLight(p, 1.731, 3.271, 3.516, 0x87cefb, 9.286, 6.846)
}
export function arcades(kit: Kit, s: State) {
  const k = seeded(kit, 22815)
  const { scene, group } = k
  if (s.here === 15) {
    const south = group(scene)
    south.rotation.y = Math.PI
    link(k, south, true)
    silverHall(k, group(south, 0, 0, -22.876), s.mirrorBroken)
  } else if (s.here === 228) {
    for (const d of [-1, 1]) {
      const bay = group(scene)
      bay.rotation.y = d < 0 ? 0 : Math.PI
      link(k, bay, false)
      const room = group(bay, 0, 0, -15.883)
      if (d < 0) mosaic(k, room)
      else silverHall(k, room, s.mirrorBroken)
    }
  }
}
