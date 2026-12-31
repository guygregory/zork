import { waterfall, spectrum } from './cascade'
import * as T from 'three'
import type { State } from './world'

// Layer individual landmarks over the room shells without changing VM state.
export function landmarks(k: any, s: State) {
  const { scene, group, mat, mesh, box, cyl, orb, rock, random, block } = k
  const timber = mat(0x664126, 'worn_planks'),
    iron = mat(0x404849, 'rust_coarse_01'),
    brass = mat(0xbf8739),
    stone = mat(0xa39e88, 'stone_wall_02'),
    soot = mat(0x171719)
  const flame = mat(0xffbc61, '', 1, true)
  const light = (x: number, y: number, z: number, c: number, n: number, r = 8) => {
    const l = new T.PointLight(c, n, r)
    l.position.set(x, y, z)
    scene.add(l)
  }
  const post = (g: T.Group, m: T.Material, x: number, y: number, z: number, w: number, h: number) =>
    mesh(g, cyl, m, x, y, z, w, h, w)
  const arch = (g: T.Group, m: T.Material, w: number, h: number) => {
    for (let side of [-1, 1]) {
      box(g, m, side * w, 1, 0, 0.45, 2, 0.75)
      for (let i = 0; i < 7; i++) {
        const a = ((i + 0.5) * Math.PI) / 14
        box(g, m, side * w * Math.cos(a), 2 + h * Math.sin(a), 0, 0.48, 0.31, 0.72).rotation.z = a * side
      }
    }
  }
  const railing = (x: number, z: number, w: number) => {
    for (const y of [0.54, 1.04]) box(scene, timber, x, y, z, w, 0.11, 0.11)
    for (let i = 0; i <= 6; i++) box(scene, timber, x - w / 2 + (w * i) / 6, 0.54, z, 0.13, 1.12, 0.13)
    block(x, z, w, 0.12)
  }
  if ([27, 75, 187].includes(s.here)) {
    const clock = group(scene, 4, 0, -5.32)
    box(clock, timber, 0, 1.35, 0, 1.14, 2.7, 0.66)
    box(clock, soot, 0, 1.1, 0.35, 0.8, 1.82, 0.07)
    for (const x of [-0.32, 0.32]) post(clock, brass, x, 1.09, 0.41, 0.05, 1.85)
    post(clock, brass, 0, 1.26, 0.41, 0.033, 1.37)
    mesh(clock, orb, brass, 0, 0.62, 0.41, 0.38, 0.38, 0.1)
    post(clock, mat(0xecd9ae), 0, 2.25, 0.35, 0.79, 0.09).rotation.x = Math.PI / 2
    box(clock, iron, 0, 2.39, 0.408, 0.022, 0.27, 0.02)
    box(clock, iron, 0.09, 2.19, 0.408, 0.026, 0.24, 0.02).rotation.z = 1
    for (let i = 0; i < 12; i++)
      box(
        clock,
        iron,
        0.31 * Math.cos(i * 0.524),
        2.25 + 0.31 * Math.sin(i * 0.524),
        0.412,
        0.035,
        0.035,
        0.022,
      )
    for (let y of [0.13, 2.76]) box(clock, timber, 0, y, 0, 1.36, 0.16, 0.8)
    if (s.here === 27) {
      const stove = group(scene, 2.53, 0, -4.91)
      box(stove, iron, 0, 0.6, 0, 1.5, 1.2, 1.12)
      box(stove, soot, 0, 0.62, 0.58, 0.89, 0.62, 0.05)
      post(stove, iron, 0.37, 2.8, -0.15, 0.35, 3.2)
      for (let i = 0; i < 6; i++) box(stove, brass, -0.4 + i * 0.16, 0.6, 0.625, 0.027, 0.56, 0.035)
      post(stove, iron, -0.3, 1.34, 0, 0.65, 0.3)
      post(stove, brass, -0.3, 1.55, 0, 0.12, 0.1)
      for (const x of [-1.44, 1.44])
        for (let i = 0; i < 6; i++)
          box(scene, mat(0x60302a), x + 0.05 * i, 1.92, -5.29 + 0.06 * (i % 2), 0.09, 2.56, 0.15)
      for (const z of [-0.45, -3.3]) {
        const chair = group(scene, 0.44, 0, z)
        chair.rotation.y = z < -1 ? Math.PI : 0.25
        for (const x of [-0.31, 0.31])
          for (const j of [-0.28, 0.28])
            box(chair, timber, x, j > 0 ? 0.63 : 0.24, j, 0.08, j > 0 ? 1.26 : 0.48, 0.08)
        box(chair, timber, 0, 0.49, 0, 0.76, 0.1, 0.71)
        for (let i = 0; i < 3; i++) box(chair, timber, 0, 0.8 + i * 0.19, 0.28, 0.68, 0.13, 0.08)
      }
      light(0, 2, -4.6, 0xffce81, 18)
    } else if (s.here === 75) {
      for (let i = 0; i < 2; i++) {
        const bookcase = group(scene, -3.8, 0, -5.1 + i * 0)
        if (i) {
          bookcase.position.set(5.06, 0, -3.7)
          bookcase.rotation.y = -Math.PI / 2
        }
        for (const x of [-1, 1]) box(bookcase, timber, x, 1.4, 0, 0.14, 2.8, 0.6)
        for (let j = 0; j < 6; j++) {
          box(bookcase, timber, 0, 0.14 + j * 0.52, 0, 2, 0.09, 0.64)
          if (j === 5) continue
          for (let n = 0; n < 13; n++) {
            const h = 0.23 + random() * 0.2
            box(
              bookcase,
              mat([0x5a301d, 0x372c23, 0x734128, 0x334139, 0x65201b][Math.floor(random() * 5)]),
              -0.86 + n * 0.14,
              0.19 + j * 0.52 + h / 2,
              0,
              0.125,
              h,
              0.41,
            )
          }
        }
      }
      light(0, 2.7, -3.5, 0xffc774, 13)
      if (s.breach) arch(group(scene, -4.9, 0, 0), timber, 1.1, 1.4)
    } else {
      for (let i = 0; i < 12; i++)
        box(
          scene,
          timber,
          random() * 6 - 3,
          0.25 + Math.floor(i / 5) * 0.28,
          -4 + random(),
          0.81,
          0.51,
          0.75,
        ).rotation.y = random()
    }
  }
  if ([178, 224, 89].includes(s.here)) {
    for (let side of [-1, 1]) {
      const g = group(scene, side * 3.7, 0, -4)
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.53
        post(g, iron, x, 2.2, 0, 0.37, 4.4)
        for (let h of [0.3, 2.62, 3.9]) post(g, brass, x, h, 0, 0.432, 0.071)
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        box(
          g,
          mat(0x892b1c),
          Math.cos(a) * 0.52,
          1.5 + Math.sin(a) * 0.52,
          0.48,
          0.1,
          0.471,
          0.12,
        ).rotation.z = a
        box(g, iron, 0, 1.5, 0.42, 1, 0.05, 0.06).rotation.z = a
      }
      post(g, iron, 0, 1.5, 0.32, 0.21, 0.45).rotation.x = Math.PI / 2
      light(side * 3.7, 2.7, -2.95, 0xff9a41, 10)
    }
  }
  if (/Temple|Altar|Hades|Land of the Dead|Egyptian|Treasure Room|Torch Room|Dome Room/.test(s.name)) {
    arch(group(scene, 0, 0, -4.77), stone, 1.37, 1.5)
    for (let sign of [-1, 1]) {
      post(scene, stone, sign * 3.18, 0.72, -3.46, 0.64, 1.44)
      post(scene, iron, sign * 3.18, 1.46, -3.46, 0.84, 0.23)
      for (let i = 0; i < 8; i++)
        mesh(
          scene,
          orb,
          flame,
          sign * 3.18 + random() * 0.35 - 0.175,
          1.7,
          -3.47 + random() * 0.29 - 0.145,
          0.116,
          0.28 + random() * 0.64,
          0.12,
        )
      light(sign * 3.18, 2, -3.4, 0xff6d23, 12)
    }

    if (s.here === 38 || s.here === 13) {
      for (let i = 0; i < 60; i++)
        mesh(scene, rock, stone, random() * 8 - 4, random() * 0.6, -3.5 - random() * 1.5, 0.25, 0.29, 0.3)
      scene.fog = new T.FogExp2(0x53170a, 0.102)
    }
  }
  if (/Mine|Shaft|Timber|Ladder|Slide Room|Gas Room|Squeaky|Smelly/.test(s.name)) {
    for (let z of [-4, -1, 2, 5]) {
      for (let x of [-2.5, 2.5]) box(scene, timber, x, 2, z, 0.23, 4.16, 0.26).rotation.z = 0.035 * x
      box(scene, timber, 0, 4, z, 5.76, 0.28, 0.36)
    }
    for (let x of [-0.74, 0.74]) box(scene, iron, x, 0.095, 0, 0.073, 0.11, 11.6)
    for (let i = 0; i < 15; i++) box(scene, timber, 0, 0.036, i * 0.79 - 5.5, 1.94, 0.086, 0.19)
    if (s.name.includes('Ladder')) {
      const ladder = group(scene, 0, 0, 0, 88)
      for (let x of [-0.42, 0.42]) box(ladder, timber, x, 2, -4.7, 0.11, 4.2, 0.12)
      for (let i = 0; i < 12; i++) box(ladder, timber, 0, 0.3 + i * 0.34, -4.7, 0.9, 0.075, 0.09)
    }
  }
  if (/Reservoir|Stream|Dam|Shore|River|Beach|Falls|Rainbow|Canyon/.test(s.name)) {
    if (!s.boat && s.name.includes('Reservoir')) railing(0.1, -1.8, 6)
    if (s.boat) {
      for (let x of [-1.1, 1.1]) mesh(scene, orb, mat(0x9c5924), x, 0.42, 3.7, 0.48, 0.47, 4.8)
      mesh(scene, orb, mat(0x9c5924), 0, 0.4, 1.6, 2.52, 0.42, 0.62)
      box(scene, timber, 0, 0.21, 3.74, 2.18, 0.13, 4.1)
    }
    if (![21, 22, 74, 202].includes(s.here) && /Falls|Rainbow|Canyon|River|White Cliffs/.test(s.name)) {
      for (let j = 0; j < 56; j++) {
        const x = (j % 2 ? 1 : -1) * (6 + random() * 5)
        if (/White Cliffs/.test(s.name) && x > 0) continue
        mesh(
          scene,
          rock,
          mat(
            /White Cliffs/.test(s.name) || (/River/.test(s.name) && x > 0) ? 0xe6dcc8 : 0x92775d,
            'rock_face_03',
          ),
          x,
          random() * 5,
          -12 + random() * 24,
          5,
          5 + random() * 8,
          5,
        ).rotation.y = random()
      }
      if (/Falls|Rainbow/.test(s.name)) {
        const wall = mat(0x746956, 'rock_face_03', 2)
        for (let j = -6; j <= 6; j++) {
          const h = 10.1 + Math.sin(j * 2) * 0.46 + random() * 0.63
          mesh(scene, rock, wall, j * 1.6, 1.3, -12.4, 3.9, h, 4.3).rotation.y = random() * 1.7
        }
        for (let sign of [-1, 1]) {
          for (let i = 0; i < 15; i++) {
            const b = mesh(
              scene,
              rock,
              mat(0x8b795d, 'rock_face_03'),
              sign * (3.6 + random() * 1.8),
              0.05,
              -9.8 + random() * 9,
              0.7 + random(),
              0.8 + random(),
              1.65,
            )
            b.rotation.z = random() * 1.5
          }
        }
        scene.add(waterfall(0, -0.16, -10.87, 7.8, 7.23))
        scene.add(spectrum(s.rainbow, s.here === 202))
      }
    }
  }
}
