import * as T from 'three'
import type { State } from './world'
import { type Kit, tiling, localLight, seeded } from './craft'
import { crags, land, relief, shingle, smooth, driftwood } from './terrain'
import { rocks } from './geology'
import { surfaceFinish } from './lighting'
import { peaks, sky, woods } from './alpine'
import { bluff } from './bluff'
import { scree } from './scree'
import { surface } from './water'
import { mist } from './mist'
import { plunge } from './plunge'
import { torrent } from './torrent'
import { rainbow, pathY, pathZ, crest, drop, end, start } from './prism'
import { spindrift } from './spray'

// The five landings and the bridge on one survey. The ZIL description
// gives the height of Aragain Falls as about 450 feet.
const pi = Math.PI
const terrain: Record<number, [number, number, number]> = {
  22: [-61, 117.41, 141],
  21: [-48, 59.887, 133.18],
  74: [-18, 1.31, 118],
  125: [start - 3.384, 1.06, 20.864],
  202: [crest, pathY(crest), pathZ(crest)],
  47: [end + 1.814, drop + 0.236, pathZ(end) - 1.817],
}

export const elevated = (s: State) => !!terrain[s.here]

// The source of the river. A creased soffit continues to a black opening
// beyond the upper reach of the water. The underside shares a welded edge
// with the bedding running up the front, avoiding gaps against the sky.
function cavernMouth(k: Kit, backdrop: T.Group) {
  const n = 139,
    layers = 51
  const geo = new T.PlaneGeometry(1, 1, n, layers)
  const { position, uv } = geo.attributes
  const colors: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = pi * (1 - t)
    const cs = Math.cos(a)
    const sn = Math.sin(a)
    const fracture = crags(t * 11.431, 1.218)
    const pier = Math.abs(cs) ** 5
    for (let j = 0; j <= layers; j++) {
      const under = j < 18
      const f = under ? 0 : (j - 18) / (layers - 18)
      const approach = under ? j / 18 : 1
      const strata = crags(7.772 * t, j * 0.067)
      const grit = crags(t * 35.331, j * 0.336)
      const w = 2.394 * strata + 1.716 * fracture + 0.66 * grit
      const x = cs * (34.117 + 22.77 * f + w) + 3.194 * fracture
      const y = sn * (18.326 + 26.417 * f + w) + f * 3.259 - 5.28 + 2.561 * fracture
      const seam = Math.cos(y * 1.037 + 0.223 * x + 0.995 * strata)
      const z =
        4.447 -
        37.811 * (1 - approach) -
        27.22 * f ** 2.88 +
        2.947 * strata +
        2.817 * pier +
        0.633 * grit +
        0.829 * seam -
        0.422 * Math.floor(fracture * 3.1)
      const q = j * (n + 1) + i
      position.setXYZ(q, x, y, z)
      uv.setXY(q, t * 7.928, (y * 0.677 + j * 0.891 + z * 0.146) * 0.0637)
      const damp = (0.177 + 0.931 * smooth(j, 9, 23)) * (0.93 + 0.22 * grit + 0.094 * seam - 0.128 * strata)
      const moss = 0.327 * smooth(y, 11, 26) * smooth(grit + 0.33 * strata, -0.3, 0.41)
      colors[q * 3] = damp * (0.997 - 0.81 * moss)
      colors[q * 3 + 1] = damp * (0.993 - 0.32 * moss)
      colors[q * 3 + 2] = damp * (0.918 - 0.76 * moss)
    }
  }
  // PlaneGeometry's rows run down the screen. Here row 0 is the back of
  // the cavern and the final row is its ridge.
  const index = geo.index!
  for (let j = 0; j < index.count; j += 3) {
    const b = index.getX(j + 1)
    index.setX(j + 1, index.getX(j + 2))
    index.setX(j + 2, b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const granite = surfaceFinish(k.mat(0xaca296, 'marble_cliff_04'), 'erosion')
  granite.userData.outcrop = true
  granite.side = T.DoubleSide
  granite.vertexColors = true
  k.mesh(backdrop, geo, granite, 0, 0, 0, 1, 1, 1)
}

function range(k: Kit, valley: T.Group) {
  const { mesh, mat, random, place } = k
  const forest = woods(k, valley)
  const wall = surfaceFinish(mat(0xad9783, 'rock_boulder_cracked'), 'wear')
  const chalk = surfaceFinish(mat(0xf2f3e7, 'marble_cliff_02'), 'wear')
  wall.userData.outcrop = chalk.userData.outcrop = true
  peaks(k, valley, 449, -42.471, 311.76)
  for (const sign of [-1, 1]) {
    const east = sign === 1
    const edge = (z: number) =>
      sign *
      ((east ? 71 : 85) -
        24 * smooth(z, 45, 167) +
        (east ? 0 : 31 * smooth(z, 115, 141)) +
        11.13 * crags(z * 0.021, sign * 3.2) +
        7.43 * Math.cos(z * 0.06))
    const crown = (z: number) =>
      (east ? 170.13 : 131.801) +
      18.721 * crags(z * 0.022, 0) +
      8.67 * Math.sin(z * 0.129) +
      57.76 * (1 - smooth(z, -65, 29))
    bluff(k, valley, { side: sign, edge, crown, foot: -18.791, from: -148, to: 254, scale: 9.81, pale: east })
    for (let j = 0; j < 19; j++) {
      const z = j * 21.314 - 124
      const f = edge(z) + 8 * sign
      const y = crown(z)
      const dx = 20 + 14 * random()
      const b = mesh(
        valley,
        rocks[j % 5],
        east ? chalk : wall,
        f + dx * sign,
        0.373 * y,
        z,
        63.177,
        y * 1.218,
        62.671,
      )
      b.rotation.set(0.156 * Math.sin(j), j * 0.071, -0.024 * sign)
      b.castShadow = false
      b.userData.noBake = true
      const bluffX = f + 3.36 * sign
      if (east || z < 111 || z > 168) {
        const cliff = place(
          valley,
          j % 2 ? 'namaqualand_cliff_02' : 'coastal_cliff_02',
          bluffX,
          -7.11,
          z,
          52.181,
          -pi * 0.5 * sign + 0.412 * random(),
          'x',
        )
        cliff.scale.y = 1.31 + random() * 1.891
        if (east) cliff.scale.y *= 1.561
      }
      for (let q = 0; q < 26; q++) {
        const x = f + sign * (17.86 * random() + 6.53)
        const at = z + random() * 20
        const ht = (east ? 5.17 : 9.12) + random() * 13.431
        forest.silhouette(x, crown(at) - 9.46, at, ht)
      }
    }
  }
  // At the far bend the water disappears behind the west bank. Continue
  // the valley up into the foothills below the distant mountains. This
  // closes the skyline when looking downstream from high on the rainbow.
  const foothills = seeded(k, 6519)
  const taiga = woods(foothills, valley)
  const south = (x: number, z: number) => {
    const turn = -2.45 + (z - 207) * 0.714
    const fromShore = Math.abs(x - turn)
    const bench = 5.77 + 5.33 * crags(x * 0.089, z * 0.066)
    const crown = 69 + 22.62 * crags(x * 0.013, z * 0.038) + 8.413 * crags(x * 0.067, z * 0.076)
    return (
      -3.081 +
      bench * smooth(fromShore, 7.814, 14.637) +
      crown * smooth(z + 0.33 * fromShore, 219.471, 319.76)
    )
  }
  const southBank = relief(foothills, valley, wall, 351, 226, south, {
    center: [0, 304],
    detail: 0.418,
    tile: 18.568,
    tint: (x, _y, z) => 0.731 + 0.186 * crags(0.089 * x, 0.111 * z),
  })
  southBank.userData.noBake = true
  southBank.castShadow = false
  for (let i = 0; i < 2461; i++) {
    const x = foothills.random() * 213 - 113,
      z = 209 + 137 * foothills.random()
    const y = south(x, z)
    if (y < 0.143 || crags(x * 0.091, z * 0.073) < -0.48) continue
    taiga.silhouette(x, y - 1.621, z, 5.721 + 10.6 * foothills.random())
  }
  taiga.finish()
  const center = (z: number) => 8.781 * Math.sin(z * 0.039) + 0.033 * z
  const elevation = (x: number, z: number) => {
    const width = 49 - 32 * smooth(z, 46, 124)
    const fromChannel = Math.abs(x - center(z)) - width
    const y =
      -0.764 +
      2.857 * smooth(fromChannel, -1.164, 1.7) +
      (1 + 2.914 * crags(x * 0.057, z * 0.052)) * smooth(fromChannel, -3.714, 6.48) +
      19.34 * smooth(fromChannel, 7.84, 36.15) +
      0.466 * crags(x * 0.27, z * 0.22)
    // Leave space for both high-resolution playable beaches. The broad
    // valley bed must always pass below the camera on a local landing.
    const nearer = Math.min(
      Math.hypot(x - terrain[74][0], z - terrain[74][2]),
      Math.hypot(x - terrain[125][0], z - terrain[125][2]),
    )
    return T.MathUtils.lerp(Math.min(-0.772, y), y, smooth(nearer, 10.31, 23.6))
  }
  relief(k, valley, wall, 154, 262, elevation, {
    center: [0, 99],
    tile: 9.849,
    detail: 0.572,
    tint: (x, y, z) => 0.79 + 0.241 * crags(x * 0.051, z * 0.069) + 0.217 * smooth(y, 1, 7),
  })
  for (let j = 0; j < 231; j++) {
    const d = j % 2 ? 1 : -1,
      z = 72 + random() * 133
    const x = center(z) + d * (58 + random() * 26 - 31 * smooth(z, 48, 127))
    const h = elevation(x, z)
    const w = 3.345 + random() ** 2 * 24
    const b = mesh(valley, rocks[j % 5], wall, x, h + 0.13 * w - 2, z, w * 1.213, w, w)
    b.rotation.set(0.139, j, 0.362 * random())
    if (w > 12)
      for (let i = 0; i < 9; i++)
        forest.silhouette(x + random() * 6 - 3, h + 2.413, z + random() * 9 - 4, 7 + random() * 9)
  }
  // A high arch in the wall above the lip, where the river emerges.
  const backdrop = k.group(valley, 0, drop, -88.7)
  const black = mat(0x09131a, '', 1, true)
  // Cut the mouth through a broad, stratified headwall. A dark tunnel
  // continues past the arch, out of sight of the sky at the falls.
  const heightAt = (x: number) =>
    51.32 + 12.42 * crags(x * 0.037, 4.6) + 43.5 * smooth(Math.abs(x), 21.27, 104)
  const gate = (x: number) => 10.67 - 17.4 * (x / 39.7) ** 4 + 1.519 * crags(x * 0.114, 8.521)
  const wallAt = (x: number, y: number) => 7.4 * crags(x * 0.044, y * 0.039) - 11.57 - 0.041 * y
  const headwall = relief(k, backdrop, wall, 207, 164, (x, z) => wallAt(x, -z), {
    tile: 15.742,
    center: [0, -65],
    detail: 0.645,
    omit: (x, z) => Number(-z > heightAt(x) || -z < gate(x)),
    tint: (x, _y, z) =>
      (0.296 + 0.69 * smooth(-z - gate(x), -0.1, 15)) * (0.921 + 0.231 * crags(x * 0.153, -z * 0.07)),
  })
  headwall.rotation.x = pi * 0.5
  const dark = mesh(backdrop, rocks[4], black, 0, 0, -33, 128, 62, 15)
  dark.castShadow = false
  for (let i = 0; i < 114; i++) {
    const x = random() * 161 - 80.5
    const h = heightAt(x)
    forest.silhouette(x, drop + h - 4.38, wallAt(x, h) - 88.72, 9.244 + random() * 13.07)
  }
  for (const sign of [-1, 1]) {
    const edge = (z: number) => sign * (35.121 + 1.642 * Math.sin(z * 0.21) + 2.33 * crags(z * 0.066, sign))
    const crown = (z: number) => drop + 18.21 + 7.651 * crags(z * 0.039, sign * 2) + 17.8 * smooth(-z, 38, 97)
    bluff(k, valley, {
      side: sign,
      edge,
      crown,
      foot: drop - 31.04,
      from: -109,
      to: -27.6,
      scale: 3.813,
      pale: sign > 0,
    })
    for (let j = 0; j < 12; j++) {
      const z = -99.741 + j * 6.28
      const h = crown(z)
      const x = edge(z)
      const w = 23.819 + random() * 7.472
      const ledge = h - drop
      mesh(
        valley,
        rocks[j % 5],
        j % 2 ? wall : chalk,
        x + sign * 14.73,
        drop + ledge * 0.172 - 2.636,
        z,
        w * 0.832,
        ledge * 1.841,
        w,
      ).rotation.y = j
      for (let n = 0; n < 11; n++) {
        const z0 = z + random() * 9
        forest.silhouette(
          x + sign * (6.63 + random() * 6.941),
          Math.max(drop - 1, h - 9.4),
          z0,
          7.81 + random() * 11.371,
        )
      }
      if (j % 2 === 0)
        place(
          valley,
          'rock_face_02',
          x + sign * 2.674,
          drop - 5.917,
          z,
          12.731 + random() * 8.39,
          -sign * pi * 0.5 + 0.12,
          'max',
        )
    }
  }
  cavernMouth(k, backdrop)
  // Stagger the jambs under the arch and lead the eye into a narrowing
  // channel. The dark spring should disappear behind ribs of real stone.
  const inner = seeded(k, 301)
  const wet = surfaceFinish(inner.mat(0x756f69, 'dark_rock_02'), 'erosion')
  wet.roughness = 0.36
  const fringe = woods(inner, valley)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const z = 4.649 - i * 3.014
      const x = d * (29.916 - i * 1.061 + 1.47 * inner.random()) + i * 0.414
      const h = 5.7 + inner.random() * 17.317
      const b = mesh(
        backdrop,
        rocks[i % 5],
        wet,
        x,
        h * 0.409 - 2.581,
        z,
        11 + inner.random() * 11,
        h * 1.245,
        12.714,
      )
      b.rotation.set(0.17 * inner.random(), i * 0.371, 0.14 * d)
      const roof = mesh(
        backdrop,
        rocks[(i + 2) % 5],
        wet,
        x * 0.593,
        h * 0.162 + 11.781,
        z - 4.216,
        17.229,
        h * 0.488 + 10,
        16.44,
      )
      roof.rotation.set(0.171, i * 0.196, d * 0.366)
    }
    for (let i = 0; i < 53; i++) {
      const z = -77 + inner.random() * 47
      const x = d * (30.841 + inner.random() * 4.19 + 2.628 * land(z * 0.081, d))
      const w = (2.267 + inner.random() ** 2 * 8.73) * (1 - 0.64 * smooth(z, -42, -31))
      const foot = mesh(
        valley,
        rocks[i % 5],
        i % 3 ? wet : wall,
        x,
        drop + 0.019 * w - 0.374,
        z,
        w * 1.92,
        w,
        w * 1.413,
      )
      foot.rotation.set(0.26 * inner.random(), i, 0.24 * inner.random())
      foot.position.y -= 0.156 * w
    }
    // A few broken outcrops in front of the arch. Their smaller wakes
    // sit upstream of the foaming lip instead of in the falling sheet.
    for (let j = 0; j < 6; j++) {
      const baseZ = -71.383 + inner.random() * 21.49
      const baseX = d * (13.61 + inner.random() * 11.25)
      for (let i = 0; i < 6; i++) {
        const w = 0.913 + inner.random() ** 2 * 4.11
        mesh(
          valley,
          rocks[i % 5],
          wet,
          baseX + inner.random() * 3.47,
          drop - 0.18 * w,
          baseZ + inner.random() * 3.491,
          w,
          w * 0.931,
          w * 1.431,
        ).rotation.set(0.273, i, 0.27)
      }
    }
    for (let j = 0; j < 321; j++) {
      const z = -100.174 + 76.132 * inner.random()
      const u = inner.random()
      const x = d * (36.369 + u * 17.473)
      const h = drop + 18.21 + 7.651 * crags(z * 0.039, d * 2) + 17.8 * smooth(-z, 38, 97)
      const size =
        (0.78 + inner.random() ** 2 * 15.617) * (1 - 0.613 * Math.max(-0.21, crags(x * 0.131, z * 0.12)))
      fringe.silhouette(x, h - 3.798 - 3.119 * u, z, 2.116 + size)
    }
  }
  fringe.finish()
  for (let i = 0; i < 137; i++) {
    const x = random() * 109.37 - 54.684
    const silhouette = 34.33 * Math.sqrt(Math.max(0, 1 - (x / 51.477) ** 2)) - 5.018
    forest.silhouette(x, drop + silhouette - 5.92, -92.141 - random() * 5, 6.357 + random() * 7.374)
  }
  forest.finish()
}

// Behind the water there is actual carved rock. The horizontal reach of
// each stream is varied to produce intermittent views of it through spray.
function falls(k: Kit, valley: T.Group, s: State) {
  const { mat, mesh, random, place } = k
  const rock = tiling(mat(0xa4a69f, 'low_tide_rocks'), 9.72, 10.684, 'erosion')
  const face = surfaceFinish(mat(0xb5b2a3, 'rock_face_03', 4.67), 'erosion')
  k.box(valley, rock, 0, drop * 0.5 - 8, -56, 136, drop + 14.782, 53)
  const cascade = k.group(valley)
  cascade.rotation.y = pi * 0.5
  const exposure = (x: number) => smooth(Math.abs(x), 27.51, 43.341)
  bluff(k, cascade, {
    side: 1,
    foot: -27.53,
    from: -109,
    to: 109,
    scale: 4.415,
    edge: (x) => 33.411 - exposure(x) * ((x > 0 ? 8.576 : 14.497) + 2.414 * crags(x * 0.052, 0.711)),
    crown: (x) => drop - 5.99 + exposure(x) * (17.51 + 9.847 * crags(x * 0.075, 2)),
  })
  for (let i = -5; i <= 5; i++) {
    const x = i * 13.763
    const ext = Math.abs(i) > 2.76
    const z = ext ? -38.621 + 5.18 * random() : -42.21
    for (let j = 0; j < 5; j++) {
      const w = 16.135 + 13.54 * random()
      const h = ext ? 30.94 : 25.71
      const b = mesh(
        valley,
        rocks[(i + j + 5) % 5],
        face,
        x,
        h * j + 3.11,
        z - random() * 4,
        w,
        w * 1.659,
        w * (ext ? 0.921 : 0.781),
      )
      b.rotation.set(0.162 * i, 0.251 * j, 0.28 * random())
    }
    if (ext && Math.abs(i) < 5) {
      const r = place(valley, 'namaqualand_cliff_02', x, -5.361, z + 6.276, 45.174, 0.11 * i, 'x')
      r.scale.y = 4.571
    }
  }
  const core = [
    [-26.51, 13.51, 13.377],
    [-17.338, 18.86, 15.92],
    [-5.613, 16.768, 17.416],
    [6.467, 14.611, 15.86],
    [16.586, 13.936, 15.467],
    [26.134, 10.976, 11.061],
  ]
  // Uneven bedrock emerges in small bands and breaks up the broad sheet.
  const ledges = seeded(k, 481)
  for (let j = 0; j < 17; j++) {
    const center = ledges.random() * 60.11 - 30.03
    const z = -31.1 - ledges.random() ** 2 * 10.418
    for (let n = 0; n < 4; n++) {
      const w = 1.07 + ledges.random() ** 2 * 3.28
      const outcrop = mesh(
        valley,
        rocks[(n + j) % 5],
        face,
        center + ledges.random() * 3.46,
        drop - 0.23 * w - 0.143,
        z + ledges.random() * 2.16,
        w * 1.46,
        w * 0.832,
        w * 0.974,
      )
      outcrop.rotation.set(0.31 * ledges.random(), j * 0.53, 0.12)
    }
  }
  for (const [x, width, reach] of core) {
    plunge(k, valley, x, -0.484, -27.91, width, drop + 0.536, reach, 2)
    for (let n = 0; n < 4; n++) {
      const b = mesh(
        valley,
        rocks[n % 5],
        face,
        x + random() * 9 - 4,
        drop - 0.721 - random() * 2,
        -30.37 - random() * 5,
        3.771,
        3.18,
        3.68,
      )
      b.rotation.set(0.456, n, 0.24)
    }
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = d * (31.33 + random() * 12.51),
        y = random() * 72.21
      if (i < 2)
        plunge(
          k,
          valley,
          x,
          -0.318,
          -21.9,
          2.37 + random() * 4.661,
          99.163 + y * 0.39,
          4.61 + random() * 3.918,
          1,
        )
      if (i < 2)
        place(valley, 'rock_face_02', x + d * 7.46, -5.361 + 5.118 * i, -25.389, 23.651, 0.29 * d, 'max')
    }
  }
  // Wet outcrops at the margins separate thin side falls from the
  // torrent. Narrow curtains behind them remain visible through the spray.
  const shelves = seeded(k, 11731)
  const mineral = surfaceFinish(mat(0x647175, 'dark_rock_02'), 'erosion')
  mineral.roughness = 0.374
  for (const d of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const x = d * (27.013 + 1.78 * Math.sin(j + 0.531) + shelves.random() * 4.73)
      const y = 12.29 + j * 11.041 + Math.sin(j * 4.917 + d * 8) * 5.347
      const w = 7 + shelves.random() * 6.388
      const z = -26.138 + 7 * (1 - y / drop)
      const spur = mesh(valley, rocks[j % 5], mineral, x, y, z - 5.098, w * 1.124, 19 + w * 0.618, w * 1.278)
      spur.rotation.set(0.169, j * 0.187, 0.161 * d)
      if (j % 3 === 1) {
        plunge(shelves, valley, x, -0.211, z + 1.317, w * 0.617, y + 5.873, 3.313, 1)
        spindrift(shelves, valley, x, y + 4.812, z + 2.236, w * 0.831, 1.842, 89)
        if ((j === 4 && d === 1) || (j === 7 && d === -1))
          spindrift(shelves, valley, x, y + 4.732, z + 1.114, 3.614, 4.331, 12, true)
      }
    }
    for (let j = 0; j < 19; j++) {
      const z = -7.4 + j * 1.312
      // The west talus curves upstream of the rainbow. Its old straight
      // reach carried a 20 m outcrop across the walkable beach below.
      const setback = d < 0 ? 15.16 * smooth(z, -6.147, 13.217) : 0
      const x = d * (44.31 + shelves.random() * 10.38 + setback)
      const w = (7.641 + shelves.random() * 15.22) * (1 - 0.029 * setback)
      const crag = mesh(
        valley,
        rocks[j % 5],
        j % 3 ? face : mineral,
        x,
        w * 0.307 - 1.68,
        z,
        w * 1.107,
        w * 1.39,
        w * 0.926,
      )
      crag.rotation.set(0.129, j * 0.372, 0.419 * d)
    }
  }
  torrent(k, valley, drop, core)
  spindrift(k, valley, 0, 0, -8, 74, 12.2, 118, true)
  spindrift(k, valley, 1, 0.12, -5.1, 56, 18.69, 98, true)
  spindrift(k, valley, 0, drop, -27.581, 58, 3.253, 104, true)
  const top = s.here === 47 || s.here === 202
  const base = surface(k, {
    height: valley.position.y,
    x: valley.position.x,
    z: valley.position.z + 108,
    width: 144,
    length: 288,
    flow: [0.14, 1.396],
    chop: 1.36,
    color: 0x166867,
    rapids: [
      [valley.position.x, valley.position.z - 11.941, 42, 28],
      [valley.position.x - 8, valley.position.z + 120, 7, 9],
    ],
    secondary: top,
  })
  base.material.side = T.FrontSide
  const rim = surface(k, {
    height: valley.position.y + drop,
    x: valley.position.x,
    z: valley.position.z - 80.32,
    width: 84,
    length: 106.54,
    spill: [valley.position.x, valley.position.z - 27.05],
    flow: [-0.116, 2.774],
    chop: 1.387,
    color: 0x32696b,
    secondary: !top,
    rapids: [
      [valley.position.x, valley.position.z - 28.636, 38, 6.123],
      [valley.position.x - 24, valley.position.z - 57, 8, 17],
      [valley.position.x + 19, valley.position.z - 55, 12, 16],
      [valley.position.x + 6, valley.position.z - 72, 21, 7],
    ],
  })
  rim.material.side = T.FrontSide
  mist(k, valley, base.material)
}

function footing(k: Kit, s: State) {
  const { scene, mat, group, random, mesh, place, block } = k
  const ledge = s.here === 21,
    view = s.here === 22
  const summit = s.here === 47,
    bottom = s.here === 74
  const high = ledge || view || summit
  const forest = woods(k, scene)
  const close = group(scene, 0, 0, 0, 98)
  const grit = surfaceFinish(
    mat(
      view ? 0xb6af94 : 0xb7ae94,
      view ? 'rocky_terrain_03' : high ? 'rock_boulder_cracked' : 'dry_river_pebbles',
    ),
    'wear',
  )
  grit.normalScale.setScalar(0.684)
  const stone = surfaceFinish(mat(summit ? 0xcdd4ce : 0xad9276, 'rock_face_03'), 'wear')
  const edge = (x: number, z: number) => {
    if (summit) return x + 4.514 - 0.61 * z + 0.53 * land(x * 0.33, z * 0.529)
    if (bottom) return 2.713 - x + 0.514 * crags(z * 0.379, x * 0.317)
    if (!high) return 4.819 - x + 0.571 * crags(z * 0.342, x * 0.243)
    return (ledge ? 3.716 : 4.741) - x + 0.391 * z + 0.527 * land(z * 0.94, x * 0.361)
  }
  const ground = (x: number, z: number) => {
    const dist = edge(x, z)
    const cut = high ? 19.516 : 2.746
    const noise = 0.102 * crags(x * 0.459, z * 0.551) + 0.026 * land(x * 4.22, z * 4.72)
    const shelf = noise + 0.849 * smooth(dist, 8.714, 13.294)
    return (
      shelf -
      4.476 * smooth(Math.abs(z), 11.381, 21.215) * (high ? 0 : 1) -
      cut * (1 - smooth(dist, high ? -1.57 : -2.971, high ? 0 : 1.747))
    )
  }
  const radius = high ? 31 : 37
  relief(k, close, grit, radius, radius, ground, {
    detail: 4.783,
    tile: 4.239,
    tint: (x, _y, z) => 0.863 + 0.244 * land(x * 0.839, z * 0.732),
  })
  if (high) {
    const d = summit ? -1 : 1
    // Scatter a broken sill along the drop. Sink the rocks into the
    // plateau so that the near silhouette stays continuous when looking down.
    for (let j = 0; j < 65; j++) {
      const z = j * 0.318 - 10.421
      const x = d > 0 ? (ledge ? 3.72 : 4.72) + 0.391 * z : -4.514 + 0.61 * z
      const h = (0.183 + random() ** 2 * 0.661) * (ledge && z > -4.9 && z < 1.12 ? 0.47 : 1)
      const span = h * (1.19 + random())
      if (ground(x - d * 0.794, z) < -1.137) continue
      const c = mesh(
        close,
        rocks[j % 5],
        stone,
        x - d * 0.21,
        -h * 0.34 - 0.024,
        z,
        1.919 * span,
        h * 1.21,
        span * 1.27,
      )
      c.rotation.set(0.394 * random(), random() * 2, 0.244 * random())
      if (j % 6 === 0)
        place(
          close,
          'grass_medium_02',
          x - d * 0.586,
          -0.041,
          z,
          0.482 + random() * 0.371,
          j * 0.428,
          'max',
          j,
        )
      if (j % 7 === 2) place(close, 'boulder_01', x, -0.741, z, 1.73 + random() * 0.442, j * 0.147, 'max', j)
    }
    for (let j = 0; j < 9; j++) {
      const z = j * 5.734 - 24.432
      const x = d > 0 ? 2.41 + 0.391 * z : -3.911 + 0.611 * z
      const wall = place(close, 'namaqualand_cliff_01', x - 3 * d, -23.771, z, 14.14, -pi * 0.5 * d, 'max')
      wall.scale.set(0.985, 1.971, 0.683)
    }
  }
  if (ledge) {
    bluff(k, close, {
      side: -1,
      edge: (z) => -3.616 + 0.467 * crags(0.32 * z, 0.75),
      crown: (z) => 62.718 + 3.654 * crags(z * 0.09, 3.31),
      foot: -6.157,
      from: -18.322,
      to: 23.284,
      scale: 1.427,
      bank: true,
    })
    // Split one colossal outcrop into smaller independent scales. Keep
    // details in the rock at eye level, where the player can walk right up.
    for (let j = 0; j < 8; j++) {
      const z = -10.73 + j * 3.629
      const fall = place(
        close,
        j % 2 ? 'rock_face_02' : 'rock_face_01',
        -4.163,
        -0.772,
        z,
        5.432 + 1.923 * Math.cos(j),
        pi * 0.475 + 0.242 * Math.sin(j),
        'max',
      )
      fall.scale.set(1.07, 1.523, 0.571)
    }
    block(-4.83, 0.726, 4.847, 17.3)
  }
  if (!high) {
    // The lower beaches sit under a split face. Project fine-grained
    // strata onto the near wall instead of stretching a single scan over it.
    const bank = (z: number) =>
      -5.321 + 1.072 * crags(z * 0.079, 1.717) - 2.918 * smooth(Math.abs(z), 5.36, 17)
    bluff(k, close, {
      side: -1,
      edge: bank,
      crown: (z) => 23.4 + 4.213 * crags(z * 0.037, 3.74),
      foot: -3.47,
      from: -24.514,
      to: 27.836,
      scale: 1.419,
      bank: true,
    })
    for (let j = 0; j < 12; j++) {
      const z = -11.778 + j * 2.251
      const x = bank(z) + 0.021
      if (j % 3 === 0) {
        place(close, 'rock_face_01', x, -0.936, z, 5.743, 1.517 + 0.183 * Math.cos(j), 'max')
      } else {
        place(
          close,
          j % 2 ? 'rock_moss_set_01' : 'namaqualand_boulder_03',
          x + 0.143,
          -0.388,
          z,
          2.913,
          2.543 * j,
          'max',
          j,
        )
      }
      if (j % 2 === 1) {
        place(close, 'fern_02', x + 1.156, 0.072, z, 1.437, j, 'max', j)
        place(close, 'grass_medium_02', x + 1.639, 0.087, z + 0.44, 0.682, j, 'max', j)
      }
      block(x - 1.456, z, 5.047, 2.683)
    }
  }
  for (let i = 0; i < 52; i++) {
    const a = random() * pi * 2,
      r = 2.591 + random() ** 2 * 7.581
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    if (Math.abs(x) < 1.332 && Math.abs(z) > 1.47) continue
    if ((view || ledge) && x > -0.017 && z < 1.247) continue
    if (summit && x < 1.863 && z < 3.834) continue
    if (!bottom && !high && z > -0.821 && z < 2.791 && x > 0) continue
    const h = ground(x, z)
    if (h < -1.114) continue
    const w = 0.267 + random() ** 3 * (r < 4.3 ? 1.236 : 3.275)
    if (!high && !bottom && Math.hypot(x + 1.84, z - 2.69) < 0.93 + w) continue
    if (i % 4 === 0) place(close, 'boulder_01', x, h - 0.237 * w, z, w, random() * pi, 'max')
    else
      mesh(close, rocks[i % 5], stone, x, h - 0.017, z, w * 1.318, w * 0.78, w * 1.027).rotation.set(
        0.12,
        random() * pi,
        0.259,
      )
    if (w > 1.07) block(x, z, w * 0.866, w * 0.791)
    if (i % 5 === 1)
      place(scene, 'grass_medium_02', x, h - 0.063, z, 0.43 + random() * 0.65, random() * pi, 'max', i)
  }
  shingle(k, scene, ground, (t) => [(random() - 0.5) * 11, (t - 0.5) * 14], 431, high ? 0.72 : 1.127, true)
  if (!high) {
    shingle(k, scene, ground, (t) => [random() * 3 + (bottom ? 0.489 : 2.464), t * 18 - 9], 287, 2.329, true)
    driftwood(k, scene, ground, bottom ? -2.39 : 1.389, bottom ? -2.839 : 3.913, 3.17, 0.771)
    if (!bottom) {
      scene.userData.gold = [2.088, ground(2.088, 0.149), 0.149]
      if (s.visible.some((o) => o.id === 154)) {
        const glow = localLight(scene, 1.488, 0.827, 0.76, 0xffc664, 3.281, 2.845)
        glow.userData.portable = true
        scene.userData.goldLight = glow
      }
      const reef = place(close, 'namaqualand_cliff_02', -1.705, -3.164, -12.218, 13.619, 1.142, 'max')
      reef.scale.set(1.195, 1.012, 0.781)
      place(close, 'boulder_01', 1.523, -0.561, -6.738, 2.76, -1.087, 'max')
    }
  } else {
    for (let i = 0; i < 17; i++) {
      const x = summit ? 4.471 + random() * 7.76 : ledge ? -2.565 : -3.472 - random() * 9
      const z = i % 2 ? 6.126 + random() * 6.821 : -5.432 - random() * 8.257
      if ((ledge && i > 1) || ground(x, z) < -1) continue
      forest.spruce(x, ground(x, z), z, 6.732 + random() * 11.54, i < 6)
      block(x, z, 0.592, 0.592)
      place(scene, 'fern_02', x + 0.418, ground(x, z), z + 0.318, 0.984, i, 'max', i)
    }
    for (let j = 0; j < 27; j++) {
      const x = 0.093 + random() * 9.31 - 6.283,
        z = (j % 2 ? 1 : -1) * (3.19 + random() * 5.5)
      const h = ground(x, z)
      if (h > -0.436 && (!summit || x > 1 || z < -4.73))
        place(
          scene,
          j % 3 === 1 ? 'shrub_02' : 'grass_medium_02',
          x,
          h - 0.087,
          z,
          0.69 + random() * 0.61,
          random() * pi,
          'max',
          j,
        )
    }
    if (view) {
      forest.spruce(-0.529, 0.011, -5.784, 13.076, true)
      place(scene, 'fern_02', 0.12, -0.014, -5.014, 1.677, 2.2, 'max')
      block(-0.53, -5.78, 0.622, 0.626)
      place(scene, 'tree_stump_01', -2.916, 0.043, -1.464, 1.441, 0.45)
      block(-2.916, -1.464, 0.916, 0.916)
      place(scene, 'pine_roots', -2.795, -0.08, -1.725, 2.06, 0.682, 'max')
    }
  }
  scree(k, s.here, ground, forest)
  forest.finish()
  k.scene.userData.ground = ground
  return (x: number, z: number) =>
    Math.abs(x) < 7.344 && Math.abs(z) < 7.427 && edge(x, z) > (high ? 0.411 : 0.691)
}

export function highlands(k: Kit, s: State) {
  const { scene, group } = k
  const [x, y, z] = terrain[s.here]
  sky(k)
  scene.userData.surveyOrigin = new T.Vector3(x, y, z)
  const valley = group(scene, -x, -y, -z)
  if (s.here === 22) scene.userData.landmark = [-x, drop * 0.45 - y, -z]
  // These six maps are viewpoints on one physical valley. Keep the valley
  // seed independent of the room-specific litter and paths at each landing.
  const shared = seeded(k, 22)
  range(shared, valley)
  falls(shared, valley, s)
  rainbow(k, valley, s.rainbow)
  if (s.rainbow && (s.here === 47 || s.here === 125)) {
    // Mark the path itself. Its bearings at the foot of the rainbow differ
    // from the compass bearing because of the bend through the valley.
    const west = s.here === 47
    const at = west ? end - 3.256 : start + 3.256
    const dx = at - x,
      dz = pathZ(at) - z
    scene.userData.mouths = {
      [west ? 'west' : 'east']: { a: Math.atan2(dx, -dz), r: Math.hypot(dx, dz), y: pathY(at) - y + 0.913 },
    }
  }
  if (s.here === 202) {
    scene.userData.ground = (u: number) => pathY(x + u) - y
    scene.userData.crossing = (u: number) => pathZ(x + u) - z
    return (u: number, v: number) => Math.abs(u) < 7.51 && Math.abs(v - scene.userData.crossing(u)) < 1.531
  }
  const shore = footing(k, s)
  if (!s.rainbow || !(s.here === 47 || s.here === 125)) return shore
  // Stand on the first flight. At both landings the original Cross
  // action still leads to the same crest, with no extra game turns.
  const base = scene.userData.ground
  const along = (u: number) => (s.here === 47 ? end - x - u : x + u - start)
  const across = (u: number, v: number) => Math.abs(v + z - pathZ(x + u))
  scene.userData.ground = (u: number, v: number) => {
    const t = along(u)
    if (t < 0 || t > 3.68 || across(u, v) > 1.461) return base(u, v)
    return T.MathUtils.lerp(base(u, v), pathY(x + u) - y, smooth(t, 0, 0.19))
  }
  return (u: number, v: number) => {
    const t = along(u)
    if (t >= 0 && t < 4.073 && across(u, v) < 1.93) return t < 3.68 && across(u, v) < 1.39
    return shore(u, v)
  }
}
