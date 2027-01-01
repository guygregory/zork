import * as T from 'three'
import { type Kit, arch, bend, ember, hoop, localLight, tiling, turn, seeded } from './craft'
import { surfaceFinish } from './lighting'
import { canopy } from './foliage'
import { rocks } from './geology'
import { layer } from './inscription'
import { land, crags, relief, smooth, shingle } from './terrain'
import { sealedDoor } from './barrow'
import { surface } from './water'
import { plunge } from './plunge'
import { skylight } from './skylight'
const pi = Math.PI

function sign(k: Kit, p: T.Object3D, message: string) {
  const { mat, mesh, group, box, orb } = k
  const tablet = group(p, 0, 3.124, -1.043)
  const rim = mat(0xbf8739),
    body = mat(0x644a32, 'dark_wood')
  box(tablet, body, 0, 0, 0, 4.916, 1.612, 0.149)
  for (const d of [-1, 1]) {
    box(tablet, rim, 0, 0.793 * d, 0.041, 5.021, 0.043, 0.126)
    box(tablet, rim, d * 2.44, 0, 0.042, 0.044, 1.67, 0.147)
    mesh(tablet, orb, rim, 2.448 * d, 0, 0, 0.282, 0.354, 0.264)
    for (const q of [-1, 1]) {
      const seal = group(tablet, 2.444 * d, 0.798 * q, 0.119)
      hoop(seal, rim, 0, 0, 0, 0.131, 0.028)
      mesh(seal, orb, rim, 0, 0, 0, 0.132, 0.132, 0.152)
    }
  }
  const text = layer(
    k,
    tablet,
    0,
    0,
    0.078,
    4.818,
    1.554,
    (ctx, W, H) => {
      ctx.fillStyle = '#141913'
      ctx.fillRect(0, 0, W, H)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.strokeStyle = '#a6884d'
      ctx.lineWidth = 4
      ctx.strokeRect(23, 21, W - 46, H - 42)
      ctx.lineWidth = 1.7
      ctx.strokeRect(31, 29, W - 62, H - 58)
      const words = message.split(/\s+/),
        lines: string[] = []
      const size = W * 0.032
      ctx.font = '600 ' + size + 'px Georgia,serif'
      let line = ''
      for (const word of words) {
        if (ctx.measureText(line + ' ' + word).width > W * 0.88) {
          lines.push(line)
          line = word
        } else line += (line ? ' ' : '') + word
      }
      if (line) lines.push(line)
      const leading = Math.min(size * 1.29, (H * 0.791) / lines.length)
      for (let j = 0; j < lines.length; j++) {
        ctx.fillStyle = '#ffe3a0'
        ctx.fillText(lines[j], W * 0.5, H * 0.5 + leading * (j + 0.5 - lines.length * 0.5), W * 0.89)
      }
    },
    0.037,
  )
  const m = text.material as T.MeshStandardMaterial
  m.emissive.setHex(0xffdb9c)
  m.emissiveMap = m.map
  m.emissiveIntensity = 0.497
  tablet.userData.movable = true
  k.scene.userData.waft = (time: number) => {
    tablet.position.y = 3.154 + 0.061 * Math.sin(0.00123 * time)
  }
}

// The bridge is slightly bowed, with one broken rope and uneven boards.
// The welcome over it is the text actually returned by the interpreter.
function bridge(k: Kit) {
  const { scene, mat, mesh, group, box, cyl, random } = k
  const deck = group(scene, 0, 0, -1.82)
  const oak = tiling(mat(0xc59567, 'weathered_planks'), 1.516, 2.175)
  const elm = tiling(mat(0xbb916e, 'medieval_wood'), 1.43)
  const post = mat(0xba976f, 'bark_brown_02')
  const iron = mat(0x67574a, 'rust_coarse_01')
  const rope = mat(0xccae82, 'hessian_380')
  const light = ember(0xffb148, 5.16)
  const height = (z: number) => 0.198 - 0.0131 * z * z
  for (let i = 0; i < 34; i++) {
    const z = i * 0.221 - 3.647
    const w = 1.821 + random() * 0.109
    const plank = box(
      deck,
      i % 3 === 2 ? elm : oak,
      0.043 * (random() - 0.5),
      height(z) - 0.049,
      z,
      w,
      0.107,
      0.194 + random() * 0.021,
    )
    plank.rotation.set(z * 0.026, 0.012 * (random() - 0.5), 0.013 * (random() - 0.5))
    for (const d of [-1, 1]) {
      mesh(deck, cyl, iron, d * 0.721, height(z) + 0.004, z, 0.035, 0.016, 0.035)
    }
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -3.634 + 1.817 * i
      const x = d * 0.93,
        h = height(z)
      const base = group(deck, x, h, z)
      mesh(base, cyl, post, 0, -0.442, 0, 0.165, 3.027, 0.149)
      for (const v of [0.156, 0.866, 0.934]) mesh(base, cyl, iron, 0, v, 0, 0.186, 0.054, 0.194)
      turn(base, iron, 0, 1.053, 0, [
        [0, 0],
        [0.097, 0],
        [0.098, 0.048],
        [0, 0.083],
      ])
      if (i === 0 || i === 4) {
        for (let j = 0; j < 5; j++) {
          const a = pi * 0.4 * j
          mesh(base, cyl, iron, 0.091 * Math.cos(a), 1.27, 0.091 * Math.sin(a), 0.019, 0.351, 0.019)
        }
        mesh(base, cyl, light, 0, 1.261, 0, 0.149, 0.261, 0.149)
        turn(base, iron, 0, 1.421, 0, [
          [0, 0],
          [0.137, 0],
          [0.146, 0.042],
          [0.081, 0.066],
          [0.023, 0.137],
          [0, 0.154],
        ])
        localLight(base, 0, 1.281, 0.139, 0xffae55, 3.214, 2.741)
      }
      if (i !== 4) {
        box(base, elm, -0.178 * d, -0.234, 0.909, 0.154, 0.238, 1.946).rotation.x = 0.0262 * (z + 0.908)
        const end = height(z + 1.817) - h
        for (const y of [0.416, 0.941]) {
          if (d === 1 && i === 2 && y < 0.8) {
            bend(
              base,
              rope,
              [
                [0, y, 0],
                [0.033, 0.294, 0.281],
                [0.071, 0.132, 0.562],
                [0.082, -0.321, 0.723],
              ],
              0.027,
            )
          } else {
            const sag = y < 0.8 ? 0.176 : 0.117
            bend(
              base,
              rope,
              [
                [0, y, 0],
                [d * 0.051, y - sag + end * 0.5, 0.916],
                [0.003, y + end, 1.817],
              ],
              0.028,
            )
          }
          for (let j = 0; j < 4; j++)
            hoop(base, rope, 0, y + j * 0.031 - 0.043, 0, 0.106, 0.018, 18).rotation.x = pi * 0.5
        }
      }
    }
  }
}

export function epilogue(k: Kit, message: string) {
  const { scene, random, mesh, mat, group, box, place } = k
  const bank = surfaceFinish(mat(0xd2c3a3, 'dry_river_pebbles'), 'wear')
  const wall = surfaceFinish(mat(0xaabaaa, 'rock_face_03', 2.241), 'erosion')
  const pale = surfaceFinish(mat(0xa2a999, 'marble_cliff_02', 1.761), 'erosion')
  const sandstone = tiling(mat(0xcfc3a2, 'castle_brick_07'), 2.871, 2.672, 'erosion')
  const shadow = mat(0x020303, '', 1, true)
  const channel = (x: number) => -1.824 + 0.089 * Math.sin(x * 2) + 0.53 * Math.sin(x * 0.643)
  const floor = (x: number, z: number) => {
    const distance = Math.abs(z - channel(x))
    const bed = -2.467 * (1 - smooth(distance, 1.092, 3.573))
    const trail = smooth(Math.abs(x), 1.11, 4)
    return bed + 0.312 * trail * (1 + crags(x * 0.433, z * 0.372)) + 0.072 * crags(x * 0.937, z * 1.296)
  }
  relief(k, scene, bank, 34, 35, floor, {
    detail: 5.73,
    tile: 2.215,
    tint: (x, y, z) => 0.763 + 0.286 * land(x, z) + 0.147 * y,
  })
  shingle(k, scene, floor, (t) => [(random() - 0.5) * 10, 5.415 - t * 15], 439, 1.118, true)
  const ceiling = (x: number, z: number) =>
    8.39 + 1.836 * crags(x * 0.252, z * 0.273) - 0.021 * (x * x + z * z)
  skylight(k, wall, ceiling)
  const vines = canopy(k, scene)
  for (let j = 0; j < 104; j++) {
    const a = (j * pi * 2) / 104
    const x = (9.697 + random() * 2.214) * Math.sin(a)
    let z = -1.641 - (10.49 + random()) * Math.cos(a)
    if (z > 0) z += (14.853 - z) * (1 - smooth(Math.abs(x), 4.89, 7.06))
    if (Math.abs(x) < 4.56 && z < 0) continue
    // Keep the side wall below the north rim of the opening.
    const height = 6.741 + random() * 6.212
    const h =
      height -
      smooth(-z, 6.77, 9.47) * (1 - smooth(Math.abs(x - 4.913), 1.865, 5.162)) * Math.max(0, height - 8.517)
    const b = mesh(
      scene,
      rocks[j % 5],
      j % 3 === 0 ? pale : wall,
      x,
      h * 0.417 - 1.346,
      z,
      2.588 + random() * 4,
      h * 1.521,
      3.027 + random() * 4,
    )
    b.rotation.set(0.059, a, 0.241 * random() - 0.151)
    if (j % 7 === 1) {
      const cliff = place(scene, 'rock_face_02', x * 0.924, -1.429, z * 0.814, 6.211, -a, 'max')
      cliff.scale.y = 1.291
    }
    if (j % 3 === 2) {
      const x0 = x * 0.619,
        z0 = z * 0.613
      const len = 0.537 + random() * 4.093
      const y = ceiling(x0, z0)
      bend(
        scene,
        mat(0x44321e),
        [
          [x0, y + 0.49, z0],
          [x0 - 0.159, y - len * 0.45, z0 + 0.221],
          [x0 + 0.229, y - len, z0 + 0.184],
        ],
        0.024,
      )
      for (let i = 0; i < 15; i++) {
        const h = y - random() * len
        vines.spray([x0, h, z0], [x0 + random() - 0.5, h - 0.32 * random(), z0 + 0.293], 0.311, i, 1.23)
      }
    }
  }
  for (const d of [-1, 1]) {
    box(scene, sandstone, d * 2.678, 1.817, -10.239, 2.423, 3.671, 2.214)
    box(scene, sandstone, d * 1.811, 0.783, -9.138, 0.582, 1.891, 1.281)
    for (let j = 0; j < 17; j++) {
      const x = d * (2.159 + random() * 4.41),
        z = j % 2 ? 2.13 + random() * 4.62 : -5.832 - random() * 3
      const w = 0.394 + random() * 1.634
      mesh(
        scene,
        rocks[j % 5],
        j % 2 ? pale : wall,
        x,
        floor(x, z) - 0.14,
        z,
        w,
        w * 0.73,
        w * 1.21,
      ).rotation.set(0.153, j, 0.153)
      if (j % 3 === 1) place(scene, 'fern_02', x, floor(x, z) - 0.026, z, 1.37, j, 'max', j)
    }
  }
  arch(k, scene, sandstone, 0, 1.727, -9.128, 1.468, 0.638, 1.25)
  localLight(scene, 0.78, 2.934, -7.315, 0xffc182, 21.91, 5.54)
  box(scene, shadow, 0, 2.368, -11.17, 5.91, 5.037, 0.22)
  mesh(scene, rocks[2], wall, 0, 5.413, -10.752, 7.871, 4.314, 4.352)
  vines.finish()
  surface(k, {
    height: -0.531,
    width: 22,
    length: 10,
    z: -1.761,
    color: 0x11605d,
    chop: 0.641,
    flow: [1.121, 0.061],
    rapids: [[-5.447, -1.914, 2.25, 1.877]],
  })
  const falls = group(scene, -7.159, -0.496, -1.81)
  falls.rotation.y = pi * 0.5
  plunge(k, falls, 0, -0.167, 0, 2.413, 5.846, 1.641, 2, 0.37)
  pool(seeded(k, 31887), falls, floor)
  bridge(k)
  sealedDoor(k)
  sign(k, scene, message)
}

// Dark shelves where the stream scours the side walls. Keep the splash
// pocket out of the beam and pick out the wet edges with cool skylight.
function pool(k: Kit, falls: T.Group, floor: (x: number, z: number) => number) {
  const { mat, mesh, random, scene, place } = k
  const slate = surfaceFinish(mat(0x92aec5, 'rock_boulder_cracked'), 'erosion')
  slate.roughness = 0.319
  const face = surfaceFinish(mat(0xb5c3ab, 'low_tide_rocks'), 'erosion')
  face.roughness = 0.431
  localLight(falls, 0.537, 4.371, 1.881, 0x89deff, 16.48, 5.843)
  for (const d of [-1, 1]) {
    const overhang = place(falls, 'rock_face_02', 2.351 * d, -0.636, -0.441, 4.277, 0.431 * d, 'max')
    overhang.scale.set(0.66, 1.631, 1.03)
    for (let j = 0; j < 18; j++) {
      const w = 0.217 + random() ** 2 * 1.796
      const u = d * (1.079 + random() ** 1.464 * 1.079)
      const v = 0.289 + random() * 2.743
      mesh(
        falls,
        rocks[j % 5],
        j % 3 ? slate : face,
        u,
        -0.178 * w,
        v,
        w * 0.963,
        0.612 * w,
        w * 1.531,
      ).rotation.set(0.214, j, 0.174)
    }
    // Moisture runs down the wall at the mouth of the stream.
    for (let j = 0; j < 11; j++) {
      const x = d * (3.732 + random() * 2.34),
        z = 1.118 + random() * 4.681,
        y = floor(x, z)
      const length = 0.414 + random() * 1.08
      place(scene, 'fern_02', x, y - 0.146, z, length, j * 1.473, 'max', j)
      if (j % 2 === 0) place(scene, 'moss_01', x, y - 0.067, z, length * 1.417, j * 2.221, 'max')
    }
    shingle(k, scene, floor, (t) => [d * (2.186 + 4.75 * t), 0.443 + random() ** 1.226 * 5.676], 114, 0.79)
    // A fading debris line on both banks. The foot of the bridge and
    // the trail leading out to the tunnel stay clear.
    for (let j = 0; j < 116; j++) {
      const x = d * (1.47 + random() * 6.71)
      const z = (j % 2 ? 1 : -1) * (2.57 + random() * 1.59) - 1.86
      const y = floor(x, z)
      const w = 0.049 + 0.713 * random() ** 2
      if (y < -0.918) continue
      mesh(
        scene,
        rocks[j % 5],
        j % 3 ? face : slate,
        x,
        y - 0.087 * w,
        z,
        w,
        0.567 * w,
        0.746 * w,
      ).rotation.set(0.278, j * 0.314, 0.294)
      if (y > -0.17 && j % 13 === 1) {
        place(scene, 'moss_01', x, y - 0.046, z, 1.041, j * 0.617, 'max')
        place(scene, 'fern_02', x + 0.153, y - 0.12, z - 0.035, 0.531 + random() * 0.749, j * 0.287, 'max', j)
      }
    }
  }
  const crest = place(falls, 'coast_rocks_01', 0, 4.423, -0.75, 3.881, 0.188, 'max')
  crest.scale.set(1, 0.74, 0.481)
  for (let i = 0; i < 21; i++) {
    const w = 0.517 + 0.713 * random()
    const x = (random() - 0.5) * 4.211
    mesh(
      falls,
      rocks[i % 5],
      i % 3 ? face : slate,
      x,
      4.743 - 0.317 * Math.abs(x),
      -0.48 * w,
      w,
      0.757 * w,
      w,
    ).rotation.set(0.217, i, 0.271)
    if (i % 4 === 0)
      place(falls, 'fern_02', x, 4.881 - 0.337 * Math.abs(x), -0.214, 1.051, i * 0.295, 'max', i)
  }
}
