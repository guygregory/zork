import * as T from 'three'
import { type Kit, bend, hoop, tiling, turn } from './craft'
import { gauge, metals, pendant, pipe, valve } from './foundry'
import { lettering } from './inscription'
import { tex } from './library'

// The two sightlines meet at this plane. Positive Z faces the dam, with
// 2.8 metres left behind the glass for the alternators and their gallery.
export function turbineHall(k: Kit, wall: T.Group, far: boolean) {
  const { group, box, mat, mesh, orb, cyl } = k
  const { steel, copper, rust, verdigris, rubber } = metals(k)
  const stone = tiling(mat(0xd7ccc2, 'cracked_concrete_wall'), 3.16, 3.27, 'erosion')
  const render = tiling(mat(0x819e96, 'concrete_wall_005'), 2.83, 2.38, 'erosion')
  box(wall, render, 0, 2.176, -2.773, 6.494, 4.39, 0.171)
  box(wall, steel, 0, 4.368, -1.345, 6.47, 0.147, 2.759)
  box(wall, stone, 0, 0.024, -1.311, 6.45, 0.062, 2.813)
  box(wall, stone, 0, 0.578, -0.112, 6.45, 1.179, 0.271)
  box(wall, stone, 0, 4.167, -0.127, 6.45, 0.451, 0.293)
  box(wall, stone, 0, 2.531, -0.126, 0.397, 2.84, 0.293)
  for (const d of [-1, 1]) {
    box(wall, render, d * 3.061, 2.154, -1.437, 0.362, 4.423, 2.637)
    box(wall, stone, d * 2.59, 2.536, -0.132, 1.281, 2.877, 0.297)
    box(wall, steel, d * 2.233, 2.357, -1.49, 0.107, 4.73, 0.148)
    box(wall, steel, d * 1.122, 4.178, -1.492, 2.398, 0.166, 0.163)
    box(wall, steel, d * 1.813, 3.787, -1.512, 1.17, 0.104, 0.119).rotation.z = d * 0.742
    pipe(k, wall, copper, [d * 2.024, 0.064, -2.341], [d * 2.024, 4.26, -2.341], 0.144, far ? 1 : 3)
    const machine = group(wall, d * 0.973, 0, -1.867)
    box(machine, render, 0, 0.429, 0, 1.668, 0.81, 1.393)
    turn(
      machine,
      verdigris,
      0,
      0,
      0,
      [
        [0.718, 0.819],
        [0.745, 0.891],
        [0.744, 1.092],
        [0.625, 1.187],
        [0.565, 1.268],
        [0.59, 1.327],
        [0.59, 1.796],
        [0.673, 1.874],
        [0.673, 1.985],
        [0.522, 2.049],
        [0.479, 2.146],
        [0.369, 2.213],
        [0.296, 2.286],
        [0.178, 2.305],
        [0, 2.306],
      ],
      far ? 12 : 36,
    )
    for (const y of [1.316, 1.812, 1.907])
      mesh(machine, cyl, y === 1.812 ? copper : steel, 0, y, 0, 1.286, 0.042, 1.286)
    for (let n = -7; n <= 7; n++) {
      const a = (n * Math.PI) / 16
      box(machine, rust, 0.595 * Math.sin(a), 1.583, 0.595 * Math.cos(a), 0.051, 0.483, 0.06).rotation.y = a
    }
    mesh(machine, cyl, rust, 0, 3.071, 0, 0.272, 1.947, 0.272)
    pipe(k, machine, steel, [0, 2.823, 0], [1.07 * d, 2.823, -0.476], 0.122, 1)
    if (!far) {
      gauge(k, machine, 0, 1.562, 0.646, 0.209, 0.77 * d)
      for (let j = 0; j < 4; j++) {
        const data = 0.166 + j * 0.03
        bend(
          machine,
          j % 2 ? copper : rubber,
          [
            [0, 2.163, 0.295],
            [-d * data, 2.429, 0.418],
            [-d * (0.749 + j * 0.04), 2.53, 0.268],
            [-d * (0.782 + j * 0.04), 4.279, 0.191],
          ],
          0.017,
        )
      }
    }
    pendant(k, wall, d * 1.336, 4.315, -0.699, d < 0 ? 1.019 : 0.651, true)
  }
  for (let i = 0; i < 2; i++) {
    box(wall, rust, 0, 1.301 + i * 0.512, -0.708, 5.637, 0.048, 0.052)
    for (const d of [-1, 1]) box(wall, steel, d * (0.548 + i * 1.208), 1.117, -0.706, 0.052, 1.496, 0.052)
  }

  // A thin, stained film on the remaining glass leaves a clear view
  // through broken panes. A separate bright edge catches the light.
  const glass = new T.MeshStandardMaterial({
    color: 0xd4e5ed,
    map: tex('worn_mossy_plasterwall'),
    transparent: true,
    depthWrite: false,
    opacity: 0.261,
    roughness: 0.211,
    metalness: 0.33,
    side: T.DoubleSide,
  })
  const edge = mat(0x8eaaaa)
  const intact = new T.PlaneGeometry(0.573, 0.512)
  for (const d of [-1, 1]) {
    const bay = group(wall, d * 1.084, 0.812, 0.092)
    for (let j = 0; j <= 3; j++) {
      const x = (j - 1.5) * 0.587
      box(bay, rust, x, 1.838, -0.014, j === 0 || j === 3 ? 0.093 : 0.036, 2.807, 0.221)
      box(bay, steel, x, 1.838, 0.104, 0.022, 2.77, 0.032)
    }
    for (let i = 0; i < 6; i++) {
      box(bay, verdigris, 0, 0.513 + i * 0.533, 0.014, 1.799, 0.04, 0.138)
    }
    for (let j = -1; j <= 1; j++)
      for (let i = 0; i < 5; i++) {
        if ((i === 3 && j * d === 1) || (i === 0 && j === 0 && d === -1)) continue
        const x = j * 0.587,
          y = 0.7795 + i * 0.533
        const broken =
          (i === 2 && j * d === 1) || (d === -1 && i === 1 && j === 0) || (d === 1 && i === 4 && j === 0)
        let sheet: T.BufferGeometry = intact
        if (broken) {
          const lip = [
            [-0.288, -0.214],
            [-0.202, -0.066],
            [-0.148, -0.08],
            [-0.088, 0.136],
            [-0.033, 0.119],
            [0.004, 0.187],
            [0.237, -0.146],
            [0.288, -0.098],
          ]
          const shape = new T.Shape()
          shape.moveTo(-0.288, 0.257)
          for (const [a, b] of lip) shape.lineTo(a, b)
          shape.lineTo(0.288, 0.257)
          sheet = new T.ShapeGeometry(shape)
          const uv = sheet.getAttribute('uv')
          for (let n = 0; n < uv.count; n++) uv.setXY(n, uv.getX(n) + 0.5, uv.getY(n) + 0.5)
          if (!far)
            for (let n = 1; n < lip.length; n++) {
              const [a, b] = lip[n - 1],
                [u, v] = lip[n]
              const line = box(
                bay,
                edge,
                x + 0.5 * (a + u),
                y + 0.5 * (b + v),
                0.02,
                Math.hypot(a - u, b - v),
                0.005,
                0.007,
              )
              line.rotation.z = Math.atan2(v - b, u - a)
              line.castShadow = false
            }
        }
        const pane = mesh(bay, sheet, glass, x, y, 0.019, 1, 1, 1)
        pane.castShadow = false
        if (!broken) pane.rotation.x = 0.037 * Math.sin(i * 41 + j * 9)
      }
    for (const y of [0.462, 3.221]) box(bay, copper, 0, y, 0.074, 1.848, 0.066, 0.128)
    box(bay, steel, 0, 0.321, 0.119, 2.14, 0.159, 0.531)
    const x = d * 2.321
    pipe(k, wall, verdigris, [x, 0.083, 0.343], [x, 5.397, 0.343], 0.176, far ? 2 : 5)
    valve(k, wall, x, 1.843, 0.847, 0.398)
    for (const y of [0.146, 4.263]) {
      box(wall, steel, x, y, 0.198, 0.414, 0.213, 0.487)
      box(wall, rust, x, y, 0.581, 0.536, 0.137, 0.154)
    }
    if (!far) {
      const plaque = group(wall, x, 2.518, 0.543)
      box(plaque, steel, 0, 0, 0, 0.511, 0.316, 0.055)
      box(plaque, rubber, 0, 0, 0.032, 0.484, 0.282, 0.013)
      lettering(k, plaque, d < 0 ? '03 · A' : '03 · B', 0, 0, 0.043, 0.423, 0.148, 'paint')
      for (const h of [-1, 1])
        for (const a of [-1, 1]) mesh(plaque, orb, copper, a * 0.217, h * 0.114, 0.042, 0.024, 0.024, 0.022)
    }
  }
  box(wall, rust, 0, 0.434, 0.13, 4.671, 0.878, 0.343)
  for (let i = -9; i <= 9; i++) box(wall, steel, i * 0.213, 0.449, 0.313, 0.112, 0.742, 0.073)
  pipe(k, wall, rust, [-2.496, 4.664, 0.416], [2.524, 4.664, 0.416], 0.117, far ? 1 : 3)
  for (const y of [1.128, 3.914]) {
    mesh(wall, orb, copper, 0, y, 0.18, 0.093, 0.089, 0.053)
    box(wall, rust, 0, y, 0.09, 0.177, 0.18, 0.136)
  }
  // The concrete deck is at y = 0 from both directions. Embed the cast
  // frame so the slots lie just above it, with a bolted lip and lift ring.
  const grate = group(wall, 0.174, 0, 1.721)
  box(grate, rubber, 0, 0.002, 0, 2.267, 0.048, 1.472)
  for (const d of [-1, 1]) {
    box(grate, rust, d * 1.121, 0.013, 0, 0.092, 0.107, 1.543)
    box(grate, rust, 0, 0.012, d * 0.732, 2.23, 0.113, 0.084)
    if (!far)
      for (const x of [-1, 0, 1]) mesh(grate, cyl, steel, d * 1.121, 0.071, x * 0.674, 0.045, 0.018, 0.045)
  }
  for (let j = -5; j <= 5; j++) box(grate, steel, 0, 0.041, 0.124 * j, 2.211, 0.043, 0.078)
  for (let d = -1; d <= 1; d++) box(grate, rust, d * 0.709, 0.043, 0, 0.069, 0.052, 1.455)
  if (!far) hoop(grate, copper, 0.959, 0.069, 0.513, 0.076, 0.012).rotation.x = Math.PI / 2
}
