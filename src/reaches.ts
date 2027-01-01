import * as T from 'three'
import type { State } from './world'
import { type Kit, bend, ember, localLight, seeded, tiling, turn } from './craft'
import { passageArch } from './crossroads'
import { rocks } from './geology'

// Only the view *past* the matching doors changes on the far side of the glass.
// The northern passages approach from different directions. The two caves to
// the east both have stairs dropping away from the viewer.
export function reaches(kit: Kit, s: State, sides: T.Group[]) {
  const cold = s.here === 110
  for (const i of [0, 1, 3]) {
    const k = seeded(kit, 118 + i)
    const { group, box, mesh, random, mat } = k
    const bay = group(sides[i], 0, -0.015, -9.075)
    const straight = i === 0 && !cold
    const descending = i === 1
    const blue = i !== 3
    const side = i === 3 ? 1 : -1
    const tint = blue ? 0xa6c9cd : 0xb38667
    const slate = tiling(mat(tint, 'seaworn_stone_tiles'), 2.448, 2.99, 'polish')
    const ridge = tiling(mat(tint, 'dark_rock_02'), 2.144, 2.83, 'erosion')
    const trim = tiling(mat(0x7b7667, 'worn_rock_natural_01'), 1.975, 2.695, 'erosion')
    const metal = mat(0x846444, 'rust_coarse_01')
    const black = mat(0x050a0c, '', 1, true)
    const depth = straight ? 11 : descending ? 7.42 : 5.39
    const color = i === 3 ? (cold ? 0xff9b4a : 0xd87947) : i === 1 ? (cold ? 0x71e9d2 : 0xffb467) : 0x8ad9f6
    box(bay, slate, 0, -0.243, -0.173, 3.14, 0.479, 0.63)
    if (!descending) box(bay, slate, 0, -0.192, -depth * 0.5 - 0.16, 3.84, 0.384, depth - 0.492)
    box(bay, ridge, 0, 3.638, -depth * 0.51, 4.242, 0.773, depth + 0.601)
    for (const d of [-1, 1]) {
      const run = straight || descending || d !== side ? depth + 0.22 : 2.46
      box(bay, ridge, d * 1.674, 1.446, -run * 0.5, 0.539, 5.62, run + 0.073)
      for (let n = 0; n < Math.ceil(run * 2.316); n++) {
        const b = mesh(
          bay,
          rocks[n % 5],
          n % 4 === 1 ? trim : ridge,
          d * (1.64 + random() * 0.346),
          random() * 3.516,
          -0.17 - 0.401 * n,
          0.841 + random() * 0.721,
          1.235 + random() * 2.642,
          1.312 + random() * 0.994,
        )
        b.rotation.set(0.21 * random(), 0.76 * random(), 0.076 * d)
      }
      // Big edging stones continue back from the reveals to the intrados.
      for (let n = 0; n < 13; n++) {
        const t = 0.436 + random() * 0.153
        const w = n % 5 === 0 ? 0.341 : 0.274
        box(
          bay,
          trim,
          d * (1.244 - 0.052 * random()),
          0.056,
          2.31 - 0.392 * n,
          w,
          0.161,
          t * 0.743,
        ).rotation.y = (random() - 0.5) * 0.136
      }
    }
    if (straight) {
      for (const z of [-0.554, -3.693, -7.41])
        passageArch(k, bay, 0, z, z === -3.693 ? 0.696 : 0.993, 1.987, 0)
      box(bay, black, 0, 1.538, -depth, 4.542, 3.93, 0.28)
    } else if (descending) {
      for (let n = 0; n < 15; n++) {
        const z = -0.547 - n * 0.399
        box(bay, slate, 0, -0.169 - n * 0.179, z, 3.324, 0.338, 0.428)
        if (n % 3 === 0)
          for (const d of [-1, 1]) {
            const x = d * 1.038
            turn(
              bay,
              metal,
              x,
              -n * 0.179,
              z,
              [
                [0.082, 0],
                [0.081, 0.073],
                [0.042, 0.113],
                [0.035, 0.877],
                [0.072, 0.941],
                [0.038, 0.993],
              ],
              8,
            )
          }
      }
      for (const d of [-1, 1])
        bend(
          bay,
          metal,
          [
            [d * 1.04, 0.933, -0.354],
            [d * 1.04, -0.194, -3.017],
            [d * 1.04, -1.37, -5.587],
          ],
          0.048,
          8,
          6,
        )
      box(bay, ridge, 0, 1.573, -depth, 3.81, 9.741, 0.519)
      localLight(bay, 0.18, -0.419, -3.583, color, 9.821, 6.312)
    } else {
      const elbow = group(bay, 0, 0, -3.896)
      elbow.rotation.y = -side * Math.PI * 0.5
      box(elbow, slate, 0, -0.198, -3.854, 3.127, 0.372, 4.716)
      box(elbow, ridge, 0, 3.67, -3.002, 3.46, 0.793, 6.731)
      box(elbow, ridge, -side * 1.623, 1.597, -2.458, 0.381, 3.816, 8.43)
      box(elbow, ridge, side * 1.61, 1.597, -4.283, 0.524, 3.816, 5.841)
      box(elbow, black, 0, 1.696, -5.26, 3.61, 3.778, 0.201)
      for (let j = 0; j < 17; j++) {
        const b = mesh(
          bay,
          rocks[j % 5],
          j % 3 ? ridge : trim,
          -1.992 + j * 0.28,
          random() * 3.12,
          -5.472 - random() * 0.372,
          1.432,
          2.143 + random() * 2.23,
          1.237 + random(),
        )
        b.rotation.y = random() * 0.91
        b.rotation.z = random() * 0.416
      }
      localLight(elbow, 0.236, 1.53, -1.332, color, 8.74, 5.33)
    }
    for (let j = 0; j < 136; j++) {
      const r = 0.01 + random() ** 4 * 0.168
      const u = (j % 2 ? 1 : -1) * (0.118 + 1.075 * Math.sqrt(random()))
      const pebble = mesh(
        bay,
        rocks[j % 5],
        j % 2 ? ridge : trim,
        u,
        0.021 - r * 0.086,
        2.601 - random() * (descending ? 2.979 : 5.791),
        r * 1.4,
        r * 0.762,
        r,
      )
      pebble.rotation.set(0.064, j, 0.351)
      pebble.userData.noBake = true
    }
    // Recessed lamp with a hanging cage, leaving the tunnel silhouette readable.
    const light = group(bay, side * 0.634, 2.088, straight ? -1.438 : -0.821)
    turn(
      light,
      metal,
      0,
      0,
      0,
      [
        [0, -0.281],
        [0.071, -0.186],
        [0.121, -0.171],
        [0.128, -0.132],
        [0, -0.124],
      ],
      10,
    )
    turn(
      light,
      metal,
      0,
      0,
      0,
      [
        [0, 0.124],
        [0.163, 0.136],
        [0.113, 0.208],
        [0.037, 0.248],
        [0.019, 0.279],
        [0.018, 1.44],
      ],
      12,
    )
    mesh(light, k.cyl, ember(color, 4.912), 0, 0, 0, 0.166, 0.281, 0.166)
    for (let d = 0; d < 5; d++)
      mesh(
        light,
        k.cyl,
        metal,
        0.103 * Math.sin(1.257 * d),
        0,
        0.103 * Math.cos(1.257 * d),
        0.017,
        0.315,
        0.017,
      )
    localLight(light, -side * 0.315, -0.292, 0.113, color, 6.83, 6.714)
  }
}
