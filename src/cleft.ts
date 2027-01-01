import * as T from 'three'
import { type Kit, bend, localLight, seeded } from './craft'
import { rocks } from './geology'
import { surfaceFinish } from './lighting'
import { shingle } from './terrain'

// The two ways into the gorge are visible from the cave and from the
// landing. Salt-stained roots hang in the dry fault. The western one is
// narrower and wet, with a blue glint around its sharp right-hand bend.
function tendrils(k: Kit, parent: T.Group, x: number, y: number, z: number, dry: boolean) {
  const wood = k.mat(dry ? 0x9b7843 : 0x463622, 'jolcham_oak_bark_01')
  const { random } = k
  for (let j = 0; j < 10; j++) {
    const u = x + 0.612 * (random() - 0.5)
    const v = z + 0.549 * (random() - 0.5)
    const h = 0.247 + random() ** 2 * 0.943
    const d = j % 2 ? 1 : -1
    const twig = bend(
      parent,
      wood,
      [
        [u + d * 0.341, y + 0.61, v],
        [u, y, v],
        [u - 0.061 * d, y - 0.516 * h, v - 0.062],
        [u - 0.074 * d, y - 0.723 * h, v - 0.035],
        [u - 0.113 * d, y - h, v - 0.073],
      ],
      0.006 + 0.012 * random(),
      11,
      5,
    )
    twig.castShadow = j % 3 === 1
    if (j % 3 === 2)
      bend(
        parent,
        wood,
        [
          [u - 0.073 * d, y - 0.72 * h, v - 0.036],
          [u - 0.052 * d, y - 0.965 * h, v - 0.012],
          [u + 0.047 * d, y - 1.068 * h, v + 0.027],
        ],
        0.006,
        6,
        5,
      )
  }
}

export function inland(kit: Kit, gate: T.Group, west: boolean) {
  const k = seeded(kit, west ? 1840 : 3021)
  const { mesh, mat, random, place } = k
  const stone = surfaceFinish(mat(west ? 0x87979b : 0xc5ac89, 'rock_face_03', 0.979), 'erosion')
  const wet = surfaceFinish(
    mat(west ? 0x868e8c : 0xe2b87e, west ? 'dark_rock_02' : 'marble_cliff_02', 1.316),
    'erosion',
  )
  wet.roughness = west ? 0.283 : 0.634
  const toward = west ? 1 : -1
  const curve = (s: number) => toward * 2.131 * T.MathUtils.smoothstep(s, 1.647, 6.68)
  const floor = (s: number) => (west ? 0.059 + s * 0.043 : 0.044 + s * 0.197)
  const top = west ? 2.746 : 3.242
  for (let i = 0; i < 10; i++) {
    const s = 0.519 + 0.647 * i
    const x = curve(s)
    for (const d of [-1, 1]) {
      const r = (west ? 1.167 : 1.316) + 0.163 * Math.cos(i * 1.24)
      const stoneFace = mesh(
        gate,
        rocks[i % 5],
        i % 3 ? stone : wet,
        x + d * (r + 0.41),
        floor(s) + 1.091,
        -s,
        1.523 + 0.362 * random(),
        4.19,
        2.092,
      )
      stoneFace.rotation.set(-0.113 * d, random() * 0.243, toward * 0.227)
    }
    const crown = mesh(
      gate,
      rocks[(i + 2) % 5],
      wet,
      x - 0.275,
      floor(s) + top + 0.319,
      -s,
      4.891,
      1.964,
      2.451,
    )
    crown.rotation.set(0.134, 0.271 * i, -0.173)
    mesh(gate, rocks[i % 5], stone, x, floor(s) - 0.511, -s, 3.48, 1.241, 1.754).rotation.set(
      0.12,
      i * 0.102,
      0.106,
    )
  }
  mesh(gate, rocks[4], wet, curve(6.87), floor(6.87) + 0.978, -6.873, 5.523, 4.786, 2.433)
  for (const d of [-1, 1]) {
    tendrils(k, gate, d * 0.696, top + 0.061, -0.21, !west)
    place(gate, 'moss_01', d * 1.113, 0.167, 0.451, 1.119, d * 0.473, 'max')
    for (let i = 0; i < 5; i++) {
      const s = random() * 2.317
      const x = curve(s) + d * (0.621 + 0.291 * random())
      const fern = place(
        gate,
        'fern_02',
        x,
        floor(s) - 0.042,
        -s,
        0.293 + random() * 0.418,
        i * 0.19,
        'max',
        i,
      )
      fern.rotation.z = d * 0.24
    }
  }
  shingle(
    k,
    gate,
    (_, z) => floor(-z) + 0.019,
    (t) => [(random() - 0.5) * 1.7, -t * 2.626],
    68,
    0.61,
    !west,
  )
  localLight(
    gate,
    curve(2.64) - 0.347 * toward,
    floor(2.64) + 1.459,
    -2.796,
    west ? 0x5cc2d3 : 0xf5a353,
    west ? 12.34 : 7.414,
    5.891,
  )
}

export function daylightCleft(kit: Kit, gate: T.Group, dry: boolean, side: number) {
  const k = seeded(kit, dry ? 1155 : 125)
  const { mat, mesh, place, random } = k
  const pale = surfaceFinish(mat(dry ? 0xdec399 : 0xacc8c5, 'marble_cliff_02'), 'erosion')
  tendrils(k, gate, 0.614 * side, 2.788, -7.237, dry)
  for (let i = 0; i < 9; i++) {
    const d = i % 2 ? 1 : -1
    const r = 0.274 + random() * 0.511
    const z = -6.241 - random() * 2.37
    const x = d * (0.582 + 0.136 * random()) + 0.262 * side
    if (i % 3) place(gate, 'fern_02', x, -0.096, z, r, i * 1.14, 'max', i)
    mesh(gate, rocks[i % 5], pale, x, 0.138 * r, z, r * 1.161, r * 0.799, r * 1.848).rotation.y = i
  }
  const color = dry ? 0xffc486 : 0xa8e3ff
  localLight(gate, side * 0.546, 1.744, -7.926, color, dry ? 21.514 : 18.744, 6.314)
}
