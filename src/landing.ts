import * as T from 'three'
import { type Kit, bend, hoop, tiling, turn } from './craft'
import { metals, pipe, pendant } from './foundry'
import { guardrail, crestHeight } from './headworks'
import { lettering } from './inscription'

// Both elevations look down the same stringers. The final flight climbs
// past the dam's projecting concrete shoulder and meets the lip of the deck.
function serviceStair(k: Kit, core: T.Group, base: number) {
  const { mesh, mat, box, group, cyl, orb } = k
  const pi = Math.PI
  const { steel, verdigris, rust, copper } = metals(k)
  const cement = tiling(mat(0xbab6a6, 'wet_mossy_concrete_wall'), 2.9, 2.78, 'erosion')
  const iron = tiling(mat(0x8e8b70, 'metal_plate_02'), 1.334)
  const flight = (crestHeight - base) / 6
  const h = base + 5 * flight
  for (const d of [-1, 1]) {
    for (const q of [-1, 1]) {
      const pier = group(core, d * 2.041, 0, q * 3.324)
      box(pier, cement, 0, 0.911, 0, 0.693, 3.487, 0.726)
      box(pier, steel, 0, h * 0.5, 0, 0.294, h + 0.127, 0.347)
      for (const s of [-1, 1]) box(pier, rust, 0.149 * s, h * 0.5, 0, 0.038, h + 0.203, 0.382)
      for (let i = 0; i < 6; i++) box(pier, verdigris, 0, base + i * flight, 0, 0.479, 0.291, 0.527)
    }
  }
  box(core, cement, 0, 0.143, 1.722, 4.249, 0.864, 6.561)
  // Five alternating runs and one straight apron stair.
  for (let n = 0; n <= 5; n++) {
    const y = base + n * flight,
      sign = n % 2 ? -1 : 1
    const landing = group(core, 0, y, 2.761 * sign)
    box(landing, iron, 0, -0.067, 0, 4.16, 0.126, 1.481)
    for (const z of [-0.6, 0.6]) box(landing, rust, 0, -0.196, z, 4.343, 0.209, 0.139)
    for (const d of [-1, 1]) guardrail(k, landing, 1.977 * d, 0, 0, 1.339, pi * 0.5)
    if (n < 5) {
      if (n) guardrail(k, landing, 0, 0, 0.69 * sign, 4.02)
      for (const side of [-2.041, 2.041]) {
        const brace = box(core, rust, side, y + flight * 0.5, 0, 0.094, 0.131, Math.hypot(6.648, flight))
        brace.rotation.x = sign * Math.atan2(flight, 6.648)
      }
      if (!n) guardrail(k, landing, 0.959, 0, -0.647, 1.947)
      // Each flight turns on the landing, leaving the central stringer clear.
      const x = -sign * 0.986
      const r = group(core, x, y, 2.04 * sign)
      r.rotation.y = sign === 1 ? 0 : pi
      for (let j = 0; j < 14; j++) {
        const q = (j + 0.5) / 14
        const step = group(r, 0, (flight * (j + 1)) / 14, -q * 4.136)
        box(step, iron, 0, -0.041, 0, 1.83, 0.082, 0.329)
        box(step, rust, 0, -0.102, 0.139, 1.821, 0.201, 0.043)
        box(step, verdigris, 0, -0.013, 0.158, 1.833, 0.036, 0.043)
        if (!n) for (const d of [-1, 1]) mesh(step, orb, copper, 0.86 * d, 0.004, 0.086, 0.033, 0.014, 0.033)
      }
      for (const d of [-1, 1]) {
        box(
          r,
          rust,
          d * 0.89,
          flight * 0.5 - 0.218,
          -2.068,
          0.096,
          0.281,
          Math.hypot(4.136, flight),
        ).rotation.x = Math.atan2(flight, 4.136)
        for (let j = 0; j <= 4; j++) {
          const t = j / 4
          mesh(r, cyl, rust, d * 0.881, t * flight + 0.535, -4.136 * t, 0.051, 1.16, 0.051)
        }
        for (const y0 of [0.541, 1.079])
          pipe(k, r, verdigris, [d * 0.881, y0, 0], [d * 0.881, y0 + flight, -4.136], 0.032, 0)
      }
    }
  }
  guardrail(k, core, 0.962, h, -2.078, 1.935)
  for (const d of [-1, 1]) {
    guardrail(k, core, d * 1.563, h, -3.421, 0.871)
    guardrail(k, core, d * 1.99, base, 4.043, 2.207, pi * 0.5)
  }

  const span = 3.481,
    stop = 3.471 + span,
    reach = 8.144 - stop
  const platform = group(core, 0, crestHeight, -stop - reach * 0.5)
  box(platform, iron, 0, -0.068, 0, 2.456, 0.137, reach + 0.028)
  for (const d of [-1, 1]) {
    box(platform, rust, d * 1.072, -0.219, 0, 0.142, 0.319, reach + 0.144)
    guardrail(k, platform, d * 1.083, 0, 0, reach, pi * 0.5)
    const hand = group(core, d * 1.083, h, -3.471)
    for (const y0 of [0.488, 1.041]) pipe(k, hand, rust, [0, y0, 0], [0, y0 + flight, -span], 0.036, 0)
    for (let j = 1; j < 5; j++) {
      const t = j / 5
      mesh(hand, cyl, rust, 0, flight * t + 0.441, -span * t, 0.079, 1.241, 0.079)
      for (const v of [0.488, 1.041])
        mesh(hand, cyl, verdigris, 0, flight * t + v, -span * t, 0.114, 0.123, 0.114)
    }
    box(
      hand,
      rust,
      0,
      0.5 * flight - 0.136,
      -span * 0.5,
      0.117,
      0.247,
      Math.hypot(span, flight) + 0.18,
    ).rotation.x = Math.atan2(flight, span)
  }
  const tread = 0.068,
    rise = flight / 14
  for (let j = 0; j < 14; j++) {
    const step = group(core, 0, h + (flight * (j + 1)) / 14, -3.471 - (span * (j + 0.5)) / 14)
    box(step, iron, 0, -tread / 2, 0, 2.219, tread, span / 14 + 0.003)
    // The front plate fits between two treads, below the walking surface.
    box(step, rust, 0, -(rise + tread) / 2, 0.101, 2.211, rise - tread, 0.044)
    box(step, verdigris, 0, -0.011, 0.129, 2.224, 0.038, 0.038)
    for (const d of [-1, 1]) mesh(step, cyl, copper, 1.013 * d, 0.006, 0.073, 0.039, 0.014, 0.039)
  }
}

export function dock(k: Kit, p: T.Group, base: number, route: 'up' | 'down' | false) {
  const { mesh, mat, box, group, cyl, place } = k
  const pi = Math.PI
  const { steel, verdigris, rust } = metals(k)
  const timber = tiling(mat(0xb88e60, 'weathered_planks'), 2.2, 2.141)
  const worn = tiling(mat(0xdcc0a4, 'distressed_painted_planks'), 1.711)
  const near = route === 'up'
  // Story exits have no object number. Keep the steelwork in the bake
  // and attach the directional interaction when building a live scene.
  const core = group(p, -0.924, -base, -8.336, (k.stock && route) || 0)
  serviceStair(k, core, base)
  if (near) {
    const notice = group(core, 0.962, base + 1.547, 3.719)
    for (const u of [-0.704, 0.704]) {
      box(notice, rust, u, -0.517, 0, 0.116, 2.136, 0.119)
      box(notice, verdigris, u, -1.502, 0, 0.245, 0.112, 0.257)
    }
    box(notice, steel, 0, 0, 0.091, 1.897, 0.796, 0.134)
    lettering(k, notice, 'F. C. D.   3\nSERVICE STAIR', 0, 0, 0.161, 1.837, 0.734)
    box(notice, rust, 0.714, 0.829, 0, 0.099, 1.791, 0.104)
    box(notice, rust, 0.287, 1.58, 0.081, 1.146, 0.091, 0.092)
    pendant(k, notice, 0, 1.541, 0.151, 0.496, true)
  }

  // An old half-submerged mooring, offset so the inflatable boat can be
  // launched from the gravel alongside. Cross-braces continue underwater.
  const pontoon = group(p, 3.013, -base, -3.442)
  const deck = 0.644
  for (const d of [-1, 1]) {
    box(pontoon, timber, 2.361, deck - 0.168, d * 0.766, 6.683, 0.188, 0.139)
    for (let j = 0; j < 4; j++) {
      const x = j * 2.143 - 0.869
      const z = d * 0.884
      const cap = j % 2 ? 0.443 : 0.618
      const base = group(pontoon, x, deck, z)
      mesh(base, cyl, timber, 0, cap - 1.991, 0, 0.218, 3.979, 0.226)
      for (const y of [cap - 0.056, 0.083, -0.416, -0.743])
        mesh(base, cyl, rust, 0, y, 0, 0.238, 0.088, 0.243)
      if (j === 1 || j === 3) {
        turn(base, steel, 0, cap, 0, [
          [0.126, 0],
          [0.116, 0.046],
          [0.071, 0.063],
          [0.072, 0.187],
          [0.129, 0.208],
          [0.123, 0.241],
          [0, 0.25],
        ])
        if (near)
          for (let i = 0; i < 5; i++)
            hoop(base, mat(0xad8e58), 0, cap + 0.066 + i * 0.025, 0, 0.093, 0.014, 24).rotation.x = pi * 0.5
      }
      if (j > 0) box(base, timber, -1.07, -0.687, 0, 2.47, 0.126, 0.123).rotation.z = d * 0.485
    }
    bend(
      pontoon,
      mat(0x8c7347),
      [
        [1.27, deck + 0.557, d * 0.883],
        [2.13, deck + 0.368, d * 0.934],
        [3.428, deck + 0.52, d * 0.889],
      ],
      0.029,
    )
  }
  for (let i = 0; i < 28; i++) {
    if (i === 22) continue
    const plank = box(
      pontoon,
      i % 7 === 1 ? worn : timber,
      -0.921 + 0.246 * i,
      deck - 0.048 + 0.014 * Math.sin(i),
      0,
      0.234,
      0.091,
      1.761 + 0.054 * Math.sin(i),
    )
    plank.rotation.y = 0.017 * Math.cos(i * 4.122)
    if (near)
      for (const d of [-1, 1])
        mesh(pontoon, cyl, steel, plank.position.x, deck + 0.014 * Math.sin(i), 0.733 * d, 0.03, 0.013, 0.03)
  }
  if (near) {
    const rope = mat(0xc1ad87, 'hessian_380')
    const windings = Array.from({ length: 164 }, (_, j) => {
      const a = j * 0.39,
        r = 0.291 - 0.00142 * j
      return [
        2.236 + Math.sin(a) * r,
        0.678 + 0.031 * (j / 164) + 0.021 * Math.cos(a * 4),
        0.39 + Math.cos(a) * r,
      ]
    })
    bend(
      pontoon,
      rope,
      [[1.28, 1.151, 0.866], [1.533, 0.691, 0.852], [1.934, 0.681, 0.38], ...windings],
      0.019,
      181,
    )
    place(pontoon, 'wooden_crate_02', 4.843, 0.651, -0.215, 0.649, 0.438, 'max')
    place(pontoon, 'oil_tin', 4.39, 0.649, 0.391, 0.364, -0.193)
    k.block(-0.916, -7.414, 4.188, 7.944)
    k.block(5.387, -3.44, 6.741, 1.784)
  }
}
