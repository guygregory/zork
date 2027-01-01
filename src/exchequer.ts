import * as T from 'three'
import { type Kit, bend, eased, ember, hoop, localLight, tiling, turn } from './craft'
import { lettering } from './inscription'

const pi = Math.PI,
  tau = pi * 2

// The old treasury has been emptied. The imperial rosette is still on
// the stand, the lids of the coffers and the crumbling canvas wrappers.
function mounts(k: Kit) {
  const gilt = k.mat(0xe9b055, 'rust_coarse_01', 0.47).clone()
  gilt.normalScale.setScalar(0.039)
  gilt.metalness = 0.741
  gilt.roughness = 0.342
  const copper = k.mat(0xab6943, 'rust_coarse_01', 0.97).clone()
  copper.normalScale.setScalar(0.144)
  copper.metalness = 0.534
  copper.roughness = 0.483
  const enamel = k.mat(0x1d5f57, 'marble_01').clone()
  enamel.roughness = 0.197
  enamel.normalScale.setScalar(0.089)
  const ebony = tiling(k.mat(0x56332b, 'dark_wood'), 0.647, 1.364)
  return { gilt, copper, enamel, ebony }
}

export function treasuryDetails(k: Kit) {
  const { box, group, mesh, cyl, orb } = k
  const { gilt, copper, enamel, ebony } = mounts(k)
  const pin = new T.SphereGeometry(0.5, 7, 5)
  const cover = new T.CylinderGeometry(0.185, 0.185, 0.696, 18, 1, false, -pi * 0.5, pi)
  const liner = new T.CylinderGeometry(0.192, 0.192, 0.043, 18, 1, false, -pi * 0.5, pi)
  const shell = tiling(k.mat(0xb68760, 'medieval_wood'), 0.831, 0.714)
  const inlay = tiling(k.mat(0xcdafa0, 'marble_01'), 0.672)
  const seam = k.mat(0x392619, 'brown_leather', 0.71)
  const cap = k.mat(0xa08053, 'hessian_380', 0.21)
  const iron = k.mat(0x554d3e, 'rust_coarse_01', 0.42)
  const lanternGlass = ember(0xffb357, 3.44)

  function coffer(p: T.Group, decorated: boolean) {
    const side = decorated ? ebony : shell
    const band = decorated ? copper : iron
    // A semicylindrical lid sits along the long side with two bands of
    // hammered metal. The lock fits on an escutcheon over the parting line.
    box(p, side, 0, 0.111, 0, 0.686, 0.214, 0.352)
    for (const y of [0.022, 0.209]) box(p, seam, 0, y, 0, 0.714, 0.041, 0.382)
    for (const d of [-1, 1]) {
      const x = d * 0.262
      box(p, band, x, 0.122, 0, 0.046, 0.239, 0.389)
      const strap = mesh(p, liner, band, x, 0.22, 0, 1, 1, 1)
      strap.rotation.set(-pi * 0.5, 0, -pi * 0.5)
      for (const y of [0.036, 0.121, 0.204]) mesh(p, pin, gilt, x, y, 0.195, 0.017, 0.017, 0.014)
      // Forged handle and its two mounting staples.
      const handle = group(p, d * 0.354, 0.147, 0)
      handle.rotation.y = d * pi * 0.5
      box(handle, band, 0, 0, 0, 0.186, 0.06, 0.028)
      for (const side of [-1, 1]) box(handle, copper, side * 0.062, -0.016, 0.021, 0.021, 0.041, 0.027)
      const pull = mesh(handle, cyl, band, 0, -0.041, 0.026, 0.022, 0.15, 0.022)
      pull.rotation.z = pi * 0.5
    }
    const lid = mesh(p, cover, side, 0, 0.22, 0, 1, 1, 1)
    lid.rotation.set(-pi * 0.5, 0, -pi * 0.5)
    box(p, copper, 0, 0.211, 0.194, 0.099, 0.127, 0.023)
    box(p, gilt, 0, 0.195, 0.207, 0.077, 0.077, 0.017).rotation.z = pi * 0.25
    mesh(p, pin, seam, 0, 0.204, 0.217, 0.022, 0.028, 0.007)
    box(p, seam, 0, 0.187, 0.217, 0.011, 0.028, 0.005)
  }

  function cabinet(p: T.Group) {
    for (const d of [-1, 1]) {
      const x = d * 1.224
      box(p, copper, x, 1.396, 0.609, 0.082, 2.798, 0.038)
      box(p, gilt, x, 1.396, 0.632, 0.019, 2.781, 0.013)
      for (let j = 0; j < 4; j++) {
        box(p, ebony, x, 0.046 + j * 0.899, 0.623, 0.219, 0.138, 0.096)
        box(p, copper, x, 0.046 + j * 0.899, 0.679, 0.077, 0.077, 0.025).rotation.z = pi * 0.25
      }
    }
    for (let j = 0; j < 4; j++) {
      const y = 0.041 + j * 0.899
      box(p, ebony, 0, y, 0.614, 2.293, 0.085, 0.049)
      for (const d of [-1, 1]) box(p, copper, 0, y + 0.032 * d, 0.639, 2.249, 0.012, 0.013)
    }
    box(p, ebony, 0, 2.819, 0.205, 2.718, 0.091, 0.954)
    box(p, gilt, 0, 2.775, 0.677, 2.731, 0.02, 0.036)
  }

  function sconce(p: T.Group, x: number) {
    const g = group(p, x, 2.471, -5.184)
    eased(g, ebony, 0, 0, -0.053, 0.191, 0.476, 0.107, 0.031)
    for (const y of [-0.147, 0.147]) mesh(g, pin, copper, 0, y, 0.003, 0.067, 0.067, 0.041)
    bend(
      g,
      copper,
      [
        [0, -0.192, 0],
        [0, -0.157, 0.081],
        [0, -0.099, 0.283],
        [0, -0.027, 0.358],
      ],
      0.022,
      12,
    )
    turn(
      g,
      iron,
      0,
      -0.031,
      0.354,
      [
        [0, 0],
        [0.072, 0.033],
        [0.142, 0.082],
        [0.144, 0.109],
        [0.111, 0.142],
        [0, 0.15],
      ],
      24,
    )
    turn(
      g,
      lanternGlass,
      0,
      0.117,
      0.354,
      [
        [0.071, 0],
        [0.119, 0.241],
        [0.089, 0.4],
        [0.072, 0.437],
      ],
      24,
    )
    for (const [y, r] of [
      [0.088, 0.13],
      [0.34, 0.126],
      [0.523, 0.111],
    ])
      hoop(g, gilt, 0, y, 0.354, r, 0.01, 22).rotation.x = pi * 0.5
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6
      mesh(g, cyl, iron, 0.124 * Math.cos(a), 0.32, 0.354 + 0.124 * Math.sin(a), 0.013, 0.465, 0.013)
    }
    turn(
      g,
      copper,
      0,
      0.537,
      0.354,
      [
        [0, 0],
        [0.151, 0],
        [0.155, 0.032],
        [0.081, 0.083],
        [0.041, 0.08],
        [0.017, 0.171],
        [0, 0.198],
      ],
      24,
    )
    localLight(g, 0, 0.327, 0.57, 0xffb457, 8.2, 4.818)
  }

  function dais(g: T.Group, stone: T.MeshStandardMaterial, velvet: T.MeshStandardMaterial) {
    // Bookmatched green marble and pale veins flank the four corner posts.
    // Thin mouldings leave most of the front dark behind the bright cup.
    for (const [y, w, h, material] of [
      [0.047, 1.108, 0.094, stone],
      [0.106, 1.068, 0.033, copper],
      [0.162, 1.017, 0.089, inlay],
      [0.215, 0.916, 0.029, gilt],
      [0.536, 0.828, 0.631, stone],
      [0.846, 0.951, 0.056, copper],
      [0.886, 1.046, 0.066, inlay],
      [0.929, 1.07, 0.019, gilt],
      [0.967, 1.096, 0.071, stone],
    ] as const)
      eased(g, material, 0, y, 0, w, h, w, Math.min(0.017, h * 0.269))
    for (let i = 0; i < 4; i++) {
      const side = group(g)
      side.rotation.y = i * pi * 0.5
      const x = 0.389
      turn(
        side,
        copper,
        x,
        0.18,
        x,
        [
          [0.072, 0],
          [0.091, 0.059],
          [0.087, 0.086],
          [0.059, 0.108],
          [0.051, 0.556],
          [0.074, 0.611],
          [0.098, 0.631],
          [0.09, 0.667],
        ],
        16,
      )
      for (const y of [0.276, 0.337, 0.763, 0.805])
        hoop(side, gilt, x, y, x, y < 0.304 || y > 0.78 ? 0.074 : 0.056, 0.007, 16).rotation.x = pi * 0.5
      eased(side, ebony, 0, 0.533, 0.415, 0.611, 0.528, 0.043, 0.021)
      eased(side, enamel, 0, 0.533, 0.439, 0.536, 0.464, 0.016, 0.008)
      const seal = group(side, 0, 0.533, 0.448)
      for (const r of [0.074, 0.159, 0.197]) hoop(seal, r < 0.16 ? gilt : copper, 0, 0, 0, r, 0.009, 36)
      for (let j = 0; j < 16; j++) {
        const a = (tau * j) / 16
        const ray = group(seal)
        ray.rotation.z = a
        mesh(ray, pin, gilt, 0, 0.119, 0.006, j % 2 ? 0.016 : 0.032, 0.085, 0.019)
        mesh(ray, pin, copper, 0, 0.178, 0.003, 0.022, 0.022, 0.021)
      }
      mesh(seal, orb, copper, 0, 0, 0, 0.14, 0.14, 0.048)
      mesh(seal, orb, gilt, 0, 0, 0.014, 0.084, 0.084, 0.035)
      for (const d of [-1, 1])
        for (const s of [-1, 1]) {
          const gem = group(seal, d * 0.218, s * 0.18)
          box(gem, gilt, 0, 0, 0, 0.056, 0.056, 0.01).rotation.z = pi * 0.25
          mesh(gem, pin, seam, 0, 0, 0.006, 0.046, 0.046, 0.02)
        }
      const border = group(side, 0, 1.028, 0.337)
      bend(
        border,
        gilt,
        [
          [-0.324, -0.007, -0.018],
          [-0.285, 0, 0],
          [0.285, 0, 0],
          [0.324, -0.007, -0.018],
        ],
        0.0047,
        19,
      )
    }
    // The velvet is also the receiver for the cup's contact shadow.
    eased(g, velvet, 0, 1.027, 0, 0.685, 0.058, 0.685, 0.026)
    const plate = group(g, 0, 0.967, 0.548)
    box(plate, copper, 0, 0, 0, 0.407, 0.074, 0.009)
    lettering(k, plate, 'G  ·  U  ·  E', 0, 0, 0.006, 0.321, 0.063, 'gold')
  }

  // Empty sacks collapse along their length. The seam runs around the
  // elliptical mouth and continues down each side. Its open edge casts
  // shadows into the double-sided weave even under the moving lamp.
  function discarded(p: T.Group, material: T.MeshStandardMaterial, phase: number) {
    const width = 0.259 + 0.018 * Math.cos(phase)
    const curl = 0.107 * Math.sin(phase * 2.14)
    const point = (a: number, t: number) => {
      const u = Math.sin(a),
        v = Math.cos(a)
      const shrink = 1 - 0.127 * t + 0.043 * Math.sin(9 * t + phase)
      const lip = T.MathUtils.smoothstep(t, 0.78, 1)
      const widthAt = width * shrink - 0.047 * lip
      const crease = 0.58 + 0.42 * Math.cos(phase + 5 * t + 2 * u)
      const fold =
        Math.sin(13 * t + 3.1 * u + phase) +
        0.68 * Math.sin(25 * t + u + 3 * phase) +
        0.41 * Math.cos(11 * u - 9 * t)
      const q = (1 + v) * 0.5
      const thickness =
        (0.028 + 0.084 * crease + 0.032 * fold) * (1 - 0.59 * lip) +
        lip * (0.089 + 0.023 * Math.sin(13 * u + phase))
      const x = u * widthAt + curl * (t * t - 0.44) + lip * 0.018 * fold + 0.011 * Math.sin(7 * t + phase)
      const z =
        (t - 0.5) * 0.838 + 0.021 * fold + 0.018 * v * Math.cos(phase + 6 * t) + lip * 0.017 * Math.sin(9 * a)
      const y =
        0.002 +
        q * Math.max(0.014, thickness) * T.MathUtils.smoothstep(t, -0.029, 0.172) +
        (0.01 + 0.009 * Math.sin(18 * t + 4 * u + phase)) * (1 - v * v) +
        0.017 * lip * (1 + Math.cos(6 * u + phase))
      return [x, y, z]
    }
    const around = 56,
      rows = 31
    const position: number[] = [],
      colors: number[] = [],
      uv: number[] = [],
      index: number[] = []
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      for (let i = 0; i <= around; i++) {
        const a = tau * (i / around - 0.5)
        const [x, y, z] = point(a, t)
        position.push(x, y, z)
        uv.push((i / around) * 2.8, t * 1.37)
        // Worn double selvage and mottled iron-oxide staining in the folds.
        const u = Math.sin(a),
          stripe = Math.abs(Math.abs(u) - 0.732)
        const stamp = Math.hypot(u, (t - 0.517) * 3.16)
        const dry = 0.73 + 0.13 * Math.cos(9 * t + u * 3 + phase) + 0.09 * Math.cos(25 * t - 4 * u)
        const ink = (stripe < 0.042 || Math.abs(stamp - 0.412) < 0.051 || stamp < 0.187) && Math.cos(a) > 0.05
        const l = Math.min(1, 0.26 + 9 * y) * dry
        colors.push(l * (ink ? 0.493 : 0.92), l * (ink ? 0.138 : 0.87), l * (ink ? 0.091 : 0.77))
        if (i && j) {
          const d = j * (around + 1) + i,
            h = d - around - 1
          index.push(h - 1, d - 1, h, h, d - 1, d)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    mesh(p, geo, material, 0, 0, 0, 1, 1, 1)
    bend(
      p,
      seam,
      Array.from({ length: 33 }, (_, i) => point((tau * i) / 32, 1)),
      0.0046,
      56,
      4,
    )
    for (const d of [-1, 1]) {
      bend(
        p,
        seam,
        Array.from({ length: 17 }, (_, i) => point(pi * 0.5 * d, i / 16)),
        0.0034,
        26,
        4,
      )
    }
    for (let j = 0; j < 10; j++) {
      const a = 2.4 * j + phase,
        [x, y, z] = point(a, 1)
      const w = k.random() * 0.042,
        l = k.random() * 0.068
      bend(
        p,
        cap,
        [
          [x, y, z],
          [x + 0.014, y + 0.013, z + 0.016],
          [x + w, y + 0.005, z + l],
        ],
        0.0019,
        5,
        3,
      )
    }
  }

  return { coffer, cabinet, sconce, dais, discarded }
}
