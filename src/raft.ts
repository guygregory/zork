import { wrapSurface } from './wrapped'
import * as T from 'three'
import { type Kit, bend, eased, hoop, turn } from './craft'
import { lettering } from './inscription'
import { cord } from './dome'
import type { State } from './world'

const pi = Math.PI,
  tau = 2 * pi
export type Berth = { x: number; y: number; z: number; yaw: number; afloat: boolean }
export const sailing = (id: number) => [37, 174, 45, 182, 53, 86, 95].includes(id)

function fabric(k: Kit) {
  const sheet = (c: number, r: number) => {
    const vinyl = k.mat(c, 'leather_white', 2).clone()
    // Compensate for the natural colour of the fine-grain scan.
    vinyl.color.multiply(new T.Color(3.44, 3.61, 4.58))
    vinyl.normalScale.setScalar(0.328)
    vinyl.roughness = r
    return vinyl
  }
  const amber = sheet(0xdd8e24, 0.348)
  const black = sheet(0x171b1a, 0.394),
    inside = sheet(0x26322f, 0.536)
  const orange = sheet(0xa74719, 0.346)
  const ecru = sheet(0xc5bc9f, 0.473)
  const nickel = k.mat(0xced2cd)
  nickel.roughness = 0.213
  nickel.metalness = 0.718
  const rope = k.mat(0xcdb680, 'hessian_380', 2.8)
  return { amber, black, orange, ecru, inside, nickel, rope }
}

function airValve(k: Kit, p: T.Group, x: number, y: number, z: number) {
  const { mesh, mat, cyl, group, orb } = k
  const base = group(p, x, y, z)
  const metal = mat(0xbf8739),
    black = mat(0x191c1c)
  turn(
    base,
    black,
    0,
    0,
    0,
    [
      [0, 0],
      [0.112, 0.003],
      [0.091, 0.013],
      [0.075, 0.014],
      [0.066, 0.039],
      [0.055, 0.04],
      [0.048, 0.073],
      [0, 0.073],
    ],
    26,
  )
  turn(base, metal, 0, 0.036, 0, [
    [0.051, 0],
    [0.053, 0.011],
    [0.038, 0.02],
    [0.038, 0.046],
    [0.026, 0.046],
    [0.026, 0.022],
    [0, 0.022],
  ])
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28
    mesh(base, cyl, metal, Math.sin(a) * 0.039, 0.068, Math.cos(a) * 0.039, 0.004, 0.026, 0.005)
  }
  mesh(base, cyl, black, 0, 0.069, 0, 0.052, 0.006, 0.052)
  mesh(base, orb, metal, 0, 0.071, 0, 0.021, 0.017, 0.021)
  bend(
    base,
    black,
    [
      [0.057, 0.018, 0],
      [0.097, 0.052, 0.021],
      [0.163, 0.027, 0.023],
      [0.168, 0.018, 0.012],
    ],
    0.007,
    17,
  )
  mesh(base, cyl, black, 0.176, 0.016, 0.011, 0.096, 0.028, 0.096)
  return base
}

// A swept horseshoe with a raised bow. Each seam constricts the flexible
// tube and the rub rail follows the same curve as its circumference.
function gunwale(k: Kit, p: T.Group, m: ReturnType<typeof fabric>) {
  const curve = new T.CatmullRomCurve3(
    [
      [0, 0.522, -1.901],
      [0.648, 0.483, -1.652],
      [0.928, 0.366, -1.131],
      [0.996, 0.318, -0.221],
      [0.977, 0.327, 1.076],
      [0.809, 0.365, 1.614],
      [0.454, 0.381, 1.736],
      [0, 0.366, 1.761],
      [-0.454, 0.381, 1.736],
      [-0.809, 0.365, 1.614],
      [-0.977, 0.327, 1.076],
      [-0.996, 0.318, -0.221],
      [-0.928, 0.366, -1.131],
      [-0.648, 0.483, -1.652],
    ].map((x) => new T.Vector3(...x)),
    true,
  )
  const point = new T.Vector3(),
    across = new T.Vector3(),
    axis = new T.Vector3(),
    up = new T.Vector3()
  function sample(t: number) {
    curve.getPointAt(t, point)
    curve.getTangentAt(t, axis)
    across.set(axis.z, 0, -axis.x).normalize()
    up.crossVectors(across, axis).normalize().negate()
    return 0.296 - 0.019 * Math.cos(t * tau * 10) ** 36 + 0.012 * Math.cos(3 * t * tau)
  }
  const skin = (start: number, end: number, segments: number, thick: number, mat: T.Material) => {
    const n = 320
    const geo = new T.PlaneGeometry(1, 1, n, segments),
      ps = geo.attributes.position,
      uv = geo.attributes.uv
    const q = new T.Vector3()
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        r = sample(t)
      for (let j = 0; j <= segments; j++) {
        const a = T.MathUtils.lerp(start, end, j / segments)
        const size = r + thick + 0.0014 * Math.cos(38 * a + 35 * tau * t)
        q.copy(point)
          .addScaledVector(across, size * Math.cos(a))
          .addScaledVector(up, size * Math.sin(a))
        const ix = i + j * (n + 1)
        ps.setXYZ(ix, q.x, q.y, q.z)
        uv.setXY(ix, t * 6, a / tau)
      }
    }
    wrapSurface(geo, start === 0 && end === tau)
    k.mesh(p, geo, mat, 0, 0, 0, 1, 1, 1)
  }
  const main = m.amber.clone()
  main.userData.vinyl = true
  skin(0, tau, 56, 0, main)
  skin(-0.194, 0.173, 5, 0.006, m.black)
  skin(-0.062, 0.012, 2, 0.008, m.ecru)
  skin(-1.65, -0.713, 14, 0.004, m.orange)
  // Continue the coated floor fabric under the tube. Its bow rises
  // clear of the slats, so a flat sheet would leave daylight above them.
  const liner = new T.PlaneGeometry(1, 1, 160, 6)
  const { position, uv } = liner.attributes
  for (let i = 0; i <= 160; i++) {
    const t = i / 160
    sample(t)
    for (let j = 0; j <= 6; j++) {
      const f = j / 6,
        h = 1 - f
      const x = (point.x - 0.139 * across.x) * h + 0.651 * point.x * f
      const z = (point.z - 0.139 * across.z) * h + 0.652 * point.z * f
      const y =
        (point.y - 0.149) * h + 0.186 * f - 0.119 * h * f + 0.008 * h * Math.cos(37 * t * tau + 1.36 * f)
      const at = i + 161 * j
      position.setXYZ(at, x, y, z)
      uv.setXY(at, t * 6, f * 0.271)
    }
  }
  wrapSurface(liner)
  k.mesh(p, liner, m.inside, 0, 0, 0, 1, 1, 1)
  const line: number[][] = []
  const radial = new T.Vector3(),
    basis = new T.Matrix4(),
    span = new T.Vector3()
  for (let j = 0; j < 16; j++) {
    const t = j / 16
    const r = sample(t)
    // Weld each eyelet to the local skin tangent. Both the seat of the
    // fitting and the working line use that frame, including on the bow.
    radial.copy(across).multiplyScalar(0.565).addScaledVector(up, 0.8251).normalize()
    const base = k.group(p)
    base.position.copy(point).addScaledVector(radial, r - 0.002)
    basis.makeBasis(axis, radial, span.crossVectors(axis, radial))
    base.quaternion.setFromRotationMatrix(basis)
    k.mesh(base, k.orb, m.orange, 0, -0.002, 0, 0.302, 0.057, 0.201)
    k.mesh(base, k.orb, m.black, 0, 0.018, 0, 0.172, 0.048, 0.144)
    hoop(base, m.nickel, 0, 0.068, 0, 0.046, 0.008, 24).rotation.y = 0.5 * pi
    for (const d of [-1, 1]) {
      k.mesh(base, k.cyl, m.nickel, d * 0.064, 0.035, 0, 0.023, 0.008, 0.023)
      k.mesh(base, k.cyl, m.inside, d * 0.064, 0.038, 0, 0.012, 0.003, 0.012)
    }
    line.push(base.position.clone().addScaledVector(radial, 0.068).toArray())
    // The lifeline hangs over the rub rail, clearing the inflated tube.
    for (let i = 1; i < 6; i++) {
      const v = i / 6,
        span = Math.sin(v * pi),
        a = 0.593 + span * (0.672 + 0.11 * Math.sin(j * 3.44))
      const reach = sample((j + v) / 16) + 0.033 + 0.031 * (1 - span)
      line.push(
        point
          .clone()
          .addScaledVector(across, reach * Math.sin(a))
          .addScaledVector(up, reach * Math.cos(a))
          .toArray(),
      )
    }
  }
  line.push(line[0])
  cord(p, m.rope, line, 0.015, 141)

  airValve(k, p, 0.966, 0.627, 0.226)
  for (const d of [-1, 1]) {
    const side = k.group(p, 1.29 * d, 0.447, -0.205)
    side.rotation.set(-0.363, d * pi * 0.5, 0, 'YXZ')
    lettering(k, side, 'FROBOZZ', 0, 0, 0.008, 0.61, 0.138, 'cut')
    const plate = k.group(p, d * 0.953, 0.592, 0.799)
    eased(plate, m.black, 0, 0.004, 0, 0.201, 0.039, 0.439, 0.024)
    bend(
      plate,
      m.inside,
      [
        [0, 0.019, -0.156],
        [0, 0.076, -0.114],
        [0, 0.083, 0],
        [0, 0.076, 0.114],
        [0, 0.019, 0.156],
      ],
      0.026,
      21,
    )
  }
  // Follow the inflated surface all the way over the nose. The tangent
  // of the free length changes with the radius of each welded seam.
  const run: number[][] = []
  for (let i = 0; i <= 22; i++) {
    const u = i / 22
    const t = 0.95 + 0.05 * u
    const a = T.MathUtils.lerp(3.368, 0.978, 1 - (1 - u) ** 1.33)
    const r = sample(t) + 0.019 + 0.068 * (1 - u) ** 7 + 0.071 * u ** 6
    run.push(
      point
        .clone()
        .addScaledVector(across, r * Math.cos(a))
        .addScaledVector(up, r * Math.sin(a))
        .toArray(),
    )
  }
  return run
}

export function dinghy(k: Kit, g: T.Group) {
  const m = fabric(k)
  const run = gunwale(k, g, m)
  const { mesh, orb, group } = k
  eased(g, m.inside, 0, 0.141, -0.022, 1.823, 0.168, 3.414, 0.077)
  for (let j = -7; j <= 7; j++) {
    const w = 1.752 - 0.557 * (Math.abs(j) / 7) ** 4
    eased(g, m.black, 0, 0.199, j * 0.205, w, 0.101, 0.213, 0.046)
  }
  for (const d of [-1, 1]) {
    const seat = group(g, 0, 0.352, d * 0.793)
    eased(seat, m.inside, 0, 0, 0, 1.649, 0.187, 0.371, 0.084)
    for (const q of [-1, 1]) {
      eased(seat, m.orange, q * 0.629, 0.017, 0, 0.147, 0.196, 0.393, 0.057)
      for (const sign of [-1, 1])
        mesh(seat, orb, m.nickel, q * 0.621, 0.116, sign * 0.115, 0.027, 0.009, 0.027)
    }
  }
  // A single length flaked down on the slats, with a whipped free end.
  const path = [
    [0.428, 0.267, -1.195],
    [0.312, 0.266, -1.309],
    [0.207, 0.27, -1.364],
    [0.137, 0.266, -1.363],
  ]
  for (let i = 0; i <= 86; i++) {
    const u = i / 19
    const a = u * tau - 0.374
    const wobble = 1 + 0.08 * Math.cos(a * 1.36) + 0.043 * Math.sin(3.51 * a)
    path.push([
      -0.098 + 0.247 * wobble * Math.cos(a),
      0.266 + 0.033 * u + 0.0031 * Math.sin(1.33 * a),
      -1.289 + 0.133 * wobble * Math.sin(a),
    ])
  }
  path.push([-0.352, 0.434, -1.344], ...run)
  const [x, y, z] = run.at(-1)!
  path.push(
    [x + 0.048, y - 0.012, z - 0.016],
    [x + 0.046, y - 0.038, z + 0.016],
    [x - 0.032, y - 0.023, z + 0.022],
  )
  cord(g, m.rope, path, 0.016, 57, true)
  const whip = group(g, 0.398, 0.267, -1.225)
  whip.rotation.y = -0.778
  for (let i = 0; i < 9; i++)
    hoop(whip, m.black, (i - 4) * 0.004, 0, 0, 0.016, 0.0027, 13).rotation.y = pi * 0.5
  mesh(whip, orb, m.ecru, 0.042, 0, 0, 0.012, 0.031, 0.029)
}

export function bundle(k: Kit, g: T.Group, damaged = false) {
  const { amber, orange, black, rope } = fabric(k)
  const { mesh, group, orb } = k
  // Folded PVC retains broad pinches from the storage straps.
  for (let i = 0; i < 6; i++) {
    const ply = group(g, 0.009 * Math.cos(i * 3.12), 0.038 + 0.042 * i, 0.036 * Math.sin(i))
    ply.rotation.y = 0.07 * Math.sin(i * 1.481)
    const w = 0.818 + 0.036 * Math.cos(i)
    const depth = 0.483 + 0.031 * Math.sin(i * 1.526)
    const geo = new T.BoxGeometry(w, 0.06, depth, 61, 3, 23)
    const ps = geo.attributes.position
    for (let j = 0; j < ps.count; j++) {
      const x = ps.getX(j),
        z = ps.getZ(j),
        y = ps.getY(j)
      const pinch = Math.exp(-(((Math.abs(x) - 0.256) * 29) ** 2))
      const wrinkle =
        0.012 * Math.sin(x * 28 + z * 4 + i * 0.28) +
        0.008 * Math.sin(x * 16 - z * 23) +
        0.004 * Math.cos(x * 58 + z * 41)
      const edge = 0.017 * Math.sin(6 * x + 9 * z + i) + 0.009 * Math.sin(z * 23)
      ps.setXYZ(j, x + edge * 0.326, y + wrinkle - 0.013 * i * pinch + 0.044 * x * x, z + edge)
    }
    geo.computeVertexNormals()
    mesh(ply, geo, i % 3 === 2 ? amber : i % 3 ? orange : amber, 0, 0, 0, 1, 1, 1)
    mesh(ply, orb, i % 3 === 1 ? black : amber, (i % 2 ? 1 : -1) * 0.408, 0.006, 0, 0.114, 0.059, 0.501)
  }
  airValve(k, g, -0.076, 0.272, 0.024)
  for (const d of [-1, 1]) {
    const band = group(g, 0.263 * d, 0.123, 0)
    eased(band, black, 0, 0, 0, 0.063, 0.278, 0.611, 0.021)
    eased(band, orange, 0, 0.139, 0.051, 0.072, 0.021, 0.134, 0.008)
    for (const i of [-1, 1])
      bend(
        band,
        rope,
        [
          [i * 0.022, 0.156, 0.019],
          [i * 0.023, 0.146, 0.11],
          [i * 0.024, 0.143, 0.23],
          [i * 0.024, 0.113, 0.299],
          [i * 0.024, -0.044, 0.301],
        ],
        0.004,
        19,
      )
  }
  if (damaged) {
    const tear = group(g, 0.125, 0.287, 0.103)
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6
      const tongue = mesh(
        tear,
        k.rock,
        i % 2 ? amber : orange,
        0.073 * Math.sin(a),
        0.019,
        0.081 * Math.cos(a),
        0.058,
        0.031,
        0.108,
      )
      tongue.rotation.set(-0.56, a, 0.223, 'YXZ')
    }
    mesh(tear, orb, black, 0, 0.018, 0, 0.113, 0.021, 0.113)
    bend(
      tear,
      black,
      [
        [0, 0.023, 0.015],
        [0.03, 0.016, 0.047],
        [0.052, 0.02, 0.092],
        [0.076, 0.022, 0.127],
      ],
      0.006,
    )
  }
}

export function buoy(k: Kit, p: T.Group, open: boolean) {
  const { group, mesh, cyl, orb, mat } = k
  const scarlet = mat(0xc7140e).clone()
  scarlet.normalMap = mat(0xffffff, 'leather_white').normalMap
  scarlet.normalScale.setScalar(0.109)
  scarlet.roughness = 0.232
  const { black, nickel, ecru, rope } = fabric(k)
  turn(
    p,
    scarlet,
    0,
    0,
    0,
    [
      [0, 0.009],
      [0.079, 0.017],
      [0.132, 0.071],
      [0.213, 0.26],
      [0.223, 0.317],
      [0.221, 0.366],
      [0.204, 0.415],
      [0.169, 0.464],
      [0.162, 0.484],
      [0.112, 0.484],
      [0.111, 0.394],
      [0, 0.362],
    ],
    47,
  )
  turn(
    p,
    ecru,
    0,
    0,
    0,
    [
      [0.173, 0.16],
      [0.203, 0.219],
      [0.215, 0.263],
    ],
    48,
  )
  for (const h of [0.311, 0.344, 0.473])
    hoop(p, h > 0.4 ? nickel : scarlet, 0, h, 0, h > 0.4 ? 0.165 : 0.222, 0.009, 42).rotation.x = pi * 0.5
  const top = group(p, 0, 0.486, -0.163)
  top.userData = { hinge: 'x', angle: -1.847 }
  top.rotation.x = open ? -1.847 : 0
  turn(
    top,
    scarlet,
    0,
    0,
    0.163,
    [
      [0, 0],
      [0.169, 0],
      [0.16, 0.026],
      [0.073, 0.148],
      [0.042, 0.152],
      [0.039, 0.198],
      [0, 0.198],
    ],
    39,
  )
  hoop(top, nickel, 0, 0.232, 0.163, 0.044, 0.011)
  for (let j = 0; j < 14; j++) {
    const a = (tau * j) / 14
    mesh(top, orb, nickel, 0.148 * Math.sin(a), 0.034, 0.163 + 0.148 * Math.cos(a), 0.015, 0.014, 0.015)
  }
  mesh(p, cyl, black, 0, 0.435, 0, 0.225, 0.029, 0.231)
  hoop(p, nickel, 0, 0.013, 0, 0.044, 0.012)
  if (k.scene.userData.river)
    cord(
      p,
      rope,
      [
        [0, 0.009, 0],
        [0.022, -0.109, -0.031],
        [-0.034, -0.31, 0.046],
        [0.016, -0.708, 0.161],
      ],
      0.014,
      14,
    )
  else
    cord(
      p,
      rope,
      [
        [0, 0.009, 0],
        [0.091, 0.019, -0.096],
        [0.016, 0.015, -0.218],
        [-0.135, 0.02, -0.203],
        [-0.241, 0.012, -0.054],
      ],
      0.014,
      14,
    )
}

export function mooring(k: Kit, s: State) {
  if (!s.visible.some((o) => o.id === 208)) return
  const afloat = sailing(s.here) && (s.here !== 95 || !s.lowTide)
  const berth = (k.scene.userData.berth ??= {
    x: 0,
    z: afloat ? 0 : -0.611,
    y: afloat ? -0.021 : 0,
    yaw: afloat ? 0 : 0.216,
    afloat,
  } as Berth)
  const g = k.group(k.scene, berth.x, berth.y, berth.z, 208)
  k.scene.userData.raft = g
  g.rotation.y = berth.yaw
  dinghy(k, g)
  if (berth.afloat && k.scene.userData.flotation) {
    const support = k.scene.userData.flotation(berth.x, berth.z, berth.yaw, 1.876, 3.429)
    k.scene.userData.rocking = (t: number) => {
      const water = support(t)
      g.position.y = berth.y + water.height
      g.rotation.set(water.pitch, berth.yaw, water.roll, 'YXZ')
    }
  }
}
