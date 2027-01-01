import * as T from 'three'
import { type Kit, bend, eased, hoop, localLight, shaft, tiling } from './craft'
import { metals, pendant, pipe } from './foundry'
import { lettering } from './inscription'
import { spoil } from './haulage'
import { ascent, type Well } from './stonework'
import type { State } from './world'
const pi = Math.PI,
  tau = 2 * pi

// Both ends of a shaft use the same timber spacing, rubble-filled lining and
// brackets. The opening stays open, including when looking straight down.
function collar(k: Kit, p: T.Group, r: number, depth: number, metal = false) {
  const { group, box, mesh, mat, orb } = k
  const { steel, rust } = metals(k)
  const brick = tiling(mat(0x999587, 'castle_brick_01'), 2.855, 2.983, 'erosion')
  const oak = tiling(mat(0xcd956a, 'medieval_wood'), 2.042, 2.318)
  const n = metal ? 24 : 12
  const w = 2 * (r + 0.089) * Math.tan(pi / n)
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    const g = group(p, (r + 0.046) * Math.sin(a), 0, (r + 0.046) * Math.cos(a))
    g.rotation.y = a
    box(g, brick, 0, -depth * 0.5, 0, w, depth, 0.324)
    box(g, metal ? rust : oak, 0, -0.527, -0.106, w * 0.87, 1.13, 0.178)
    box(g, metal ? steel : oak, 0, 0.04, -0.049, w, 0.164, 0.421)
    for (const d of [-1, 1])
      mesh(g, orb, metal ? rust : steel, d * w * 0.32, 0.121, -0.039, 0.051, 0.035, 0.047)
  }
  for (let j = 0; j < depth; j++) {
    hoop(p, rust, 0, -j - 0.166, 0, r - 0.129, 0.053, 36).rotation.x = pi * 0.5
    if (j % 2 === 0) hoop(p, steel, 0, -j - 0.32, 0, r - 0.105, 0.027, 36).rotation.x = pi * 0.5
  }
}

export function ladders(k: Kit, s: State, wells: Well[]) {
  const { scene, group, mat, box, mesh, orb, place, block } = k
  const { rust, steel } = metals(k)
  const timber = tiling(mat(0xe1b384, 'medieval_wood'), 1.48, 2.978)
  const ash = mat(0xd7aa75, 'medieval_wood')
  const cord = mat(0xaa9274, 'hessian_380')
  const upper = s.here === 16,
    x = 2.08,
    z = -1.261,
    r = 1.013
  const base = upper ? 0 : 7.097
  const pit = group(scene, x, base, z)
  collar(k, pit, r, 2.067)
  const rails = group(pit, 0, -7.098, 0.381, 88)
  rails.rotation.x = -0.132
  const H = 8.208
  for (const d of [-1, 1]) {
    const w = d * 0.362
    box(rails, timber, w, H * 0.5, 0.014, 0.083, H, 0.102).rotation.z = 0.0021 * d
    for (let i = 0; i < 22; i++) {
      const h = 0.289 + i * 0.328
      mesh(rails, orb, steel, w, h, 0.071, 0.028, 0.029, 0.014)
      if (i % 6) continue
      box(rails, rust, w, h - 0.072, 0, 0.099, 0.091, 0.158)
      for (let j = 0; j < 7; j++)
        hoop(rails, cord, w, h + 0.051 + j * 0.018, 0, 0.073, 0.012, 10).rotation.x = pi * 0.5
    }
    for (let i = 0; i < 4; i++) {
      const h = 1.913 + i * 1.656
      box(rails, rust, w, h, -0.221, 0.069, 0.061, 0.429)
      box(rails, steel, w, h, -0.416, 0.161, 0.166, 0.067)
    }
  }
  for (let j = 0; j < 22; j++) {
    if (j === 15 || j === 19) {
      const x = j === 15 ? 0.219 : -0.208
      box(rails, ash, x, 0.289 + j * 0.328, 0.022, 0.303, 0.066, 0.072).rotation.z = 0.141
    } else {
      const rung = box(rails, timber, 0, 0.289 + j * 0.328, 0, 0.735, 0.066, 0.079)
      rung.rotation.set(0.118 * Math.sin(j), 0, 0.017 * Math.sin(j * 13.2))
    }
  }
  const boards = tiling(mat(0xb2845a, 'weathered_planks'), 1.416, 2.034, 'erosion')
  if (upper) {
    wells.push({ x, z, r })
    // A broken ladder above a real seven metre drop.
    const pitwall = mat(0x7e7b79, 'dark_rock_02')
    pitwall.side = T.DoubleSide
    mesh(pit, new T.CylinderGeometry(0.966, 2.94, 6.84, 23, 1, true), pitwall, 0, -4.921, 0, 1, 1, 1)
    mesh(pit, k.cyl, boards, 0, -7.16, 0, 5.905, 0.23, 5.905)
    for (let i = 0; i < 3; i++)
      box(pit, boards, -1.351 + i * 0.237, 0.034, 0, 0.22, 0.088, 2.812).rotation.y = -0.025 + i * 0.063
    ascent(k, -1.454, -0.39, 1.416, 0, 10, 0.234, 0.283)
    block(x, z, r * 1.7, r * 1.7)
    for (let i = 0; i < 6; i++) {
      const d = i % 2 ? 1 : -1
      const p = group(scene, 0, 0, (i - 2.5) * 1.282)
      box(p, timber, 0, 4.605, 0, 8.361, 0.291, 0.231)
      if (i % 3 === 0) continue
      box(p, timber, d * 3.524, 2.384, 0, 0.218, 4.799, 0.256).rotation.z = -d * 0.062
      box(p, timber, d * 3.037, 4.087, 0, 1.474, 0.189, 0.177).rotation.z = d * 0.794
    }
    pendant(k, scene, 2.696, 4.594, -3.205, 1.572, true)
    place(scene, 'wooden_bucket_01', 2.724, 0, 0.426, 0.392, 0.343)
    localLight(pit, 0.26, -2.92, 0.091, 0x88bfee, 4.327, 5.061)
  } else {
    block(x, z + 0.11, 1.041, 1.12)
    for (const d of [-1, 1]) {
      const stand = group(pit, d * 0.772, -base, -0.68)
      box(stand, timber, 0, 3.296, 0, 0.186, 6.935, 0.247)
      for (const y of [0.144, 2.334, 4.661, 5.812]) box(stand, rust, 0, y, 0, 0.244, 0.153, 0.301)
      box(stand, timber, 0, 5.387, 0, 0.194, 0.257, 2.964)
      box(stand, timber, 0, 4.896, 0.612, 0.145, 0.151, 1.611).rotation.x = -0.811
      block(x + d * 0.772, z - 0.68, 0.211, 0.226)
    }
    for (let i = 0; i < 7; i++) {
      const h = 0.642 + i * 0.79
      box(pit, boards, 0, h - base, -0.832, 1.613, 0.218, 0.124)
    }
    box(scene, timber, x, 5.543, z - 0.734, 5.016, 0.21, 0.262)
    for (const d of [-1, 1])
      pipe(
        k,
        scene,
        d === 1 ? rust : steel,
        [x + d * 0.732, 5.291, z + 0.367],
        [x + d * 0.732, 5.274, 4.782],
        0.063,
        3,
      )
    pendant(k, scene, 3.792, 5.539, z - 0.728, 2.476, true)
    place(scene, 'wooden_crate_02', 3.919, 0.016, -1.723, 1.002, 0.333)
    place(scene, 'wooden_crate_02', 4.219, 0.016, -0.377, 0.792, 0.127)
    place(scene, 'wooden_bucket_01', 3.912, 1.025, -1.826, 0.454, -0.33)
    block(4.031, -1.241, 1.278, 2.863)
    spoil(k, scene, 111, 0.852, 4.719, 0, 3.34, 2.162)
    localLight(pit, -0.233, -1.88, 0.249, 0xaacaff, 5.471, 6.549)
  }
  localLight(pit, 0.047, 0.616, -0.084, 0xffb473, 2.716, 3.72)
}

// A U-shaped, flanged chute following a spiral down the mine wall. Offsetting
// the section across the horizontal tangent keeps the trough upright.
function flume(k: Kit, p: T.Group) {
  const { rust, steel } = metals(k)
  const metal = k.mat(0xb9b4af, 'rusty_painted_metal', 0.962).clone()
  metal.metalness = 0.732
  metal.roughness = 0.286
  metal.side = T.DoubleSide
  const path = new T.CatmullRomCurve3(
    [
      [0, 0.24, -1.882],
      [0, 0.202, -1.563],
      [0, 0.004, -1.179],
      [-0.135, -0.513, -0.42],
      [-0.521, -1.192, 0.103],
      [-0.581, -1.826, 0.508],
      [-0.147, -2.373, 0.774],
      [0.447, -2.918, 0.555],
      [0.761, -3.578, 0.011],
      [0.505, -4.233, -0.587],
      [-0.047, -4.861, -0.727],
      [-0.621, -5.524, -0.416],
      [-0.732, -6.183, 0.317],
      [-0.331, -7.013, 0.85],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  )
  const section = [
    [-0.713, 0.413],
    [-0.624, 0.413],
    [-0.623, 0.366],
    [-0.641, 0.041],
    [-0.588, 0],
    [0.588, 0],
    [0.641, 0.041],
    [0.623, 0.366],
    [0.624, 0.413],
    [0.713, 0.413],
  ]
  const pos = [],
    uv = [],
    indices = [],
    edges = [[] as number[][], [] as number[][]]
  const n = 168
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const c = path.getPointAt(t)
    const dir = path.getTangentAt(t)
    const e = new T.Vector3(dir.z, 0, -dir.x).normalize()
    const up = new T.Vector3().crossVectors(dir, e)
    const w = 1 - 0.228 * T.MathUtils.smoothstep(t, 0.128, 0.311)
    const width = section.length
    for (let j = 0; j < width; j++) {
      const [u, v] = section[j]
      const pt = c
        .clone()
        .addScaledVector(e, u * w)
        .addScaledVector(up, v)
      const index = pos.length / 3
      pos.push(...pt.toArray())
      uv.push(u * 0.61 + 0.45, t * 5.156)
      if (j === 1 || j === 8) edges[j === 1 ? 0 : 1].push(pt.toArray())
      if (i && j) indices.push(index - width - 1, index - 1, index, index - width - 1, index, index - width)
    }
    if (i % 5 === 0)
      for (const d of [-1, 1]) {
        const pt = c.clone().addScaledVector(e, 0.529 * d * w)
        k.mesh(p, k.orb, steel, pt.x, pt.y, pt.z, 0.042, 0.043, 0.042)
        if (i % 15 === 0) {
          const top = pt.clone().addScaledVector(up, 0.386)
          shaft(k, p, rust, pt.toArray(), top.toArray(), 0.066)
        }
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  k.mesh(p, g, metal, 0, 0, 0, 1, 1, 1)
  for (const edge of edges) bend(p, rust, edge, 0.034, 151)
  k.box(p, rust, 0, 0.097, -1.742, 1.247, 0.194, 0.228)
}

export function mineChute(k: Kit): Well {
  const { group, scene, box, mat, block, mesh, cyl, place } = k
  const { rust, steel, verdigris } = metals(k)
  const stone = tiling(mat(0xd0c5b7, 'rock_face_03'), 2.233, 2.268, 'erosion')
  const h = group(scene, 0, 0, 5.257)
  h.rotation.y = pi
  // The name is etched directly into the unbroken face of the rock.
  eased(h, stone, 0, 2.305, 0, 5.279, 4.71, 1.068, 0.189)
  lettering(k, h, 'Granite Wall', -0.29, 2.104, 0.54, 3.807, 0.73, 'cut')
  for (const d of [-1, 1]) {
    const strut = group(h, d * 2.622, 0, 0.657)
    strut.rotation.z = d * 0.037
    box(strut, verdigris, 0, 2.431, 0, 0.163, 4.937, 0.21)
    box(strut, steel, 0, 0.186, 0, 0.286, 0.37, 0.347)
    for (const y of [0.796, 2.875, 4.081]) box(strut, rust, 0, y, 0, 0.231, 0.211, 0.284)
    box(strut, rust, -d * 0.462, 4.276, 0.018, 1.336, 0.159, 0.166).rotation.z = d * 0.783
  }
  block(0, 5.028, 5.631, 1.213)
  const x = -1.53,
    z = 0.714,
    r = 1.569
  const pit = group(scene, x, 0, z)
  collar(k, pit, r, 7.639, true)
  flume(k, group(pit, 0, 0, 0, 231))
  mesh(pit, cyl, mat(0x020304, '', 1, true), 0, -7.471, 0, r * 2, 0.166, r * 2)
  localLight(pit, -0.17, 0.761, -0.553, 0x9acbff, 2.748, 3.624)
  localLight(pit, 0.8, -1.136, -0.481, 0x91cffe, 4.39, 4.181)
  localLight(pit, -0.238, -4.199, 0.89, 0xf6873e, 1.962, 3.239)
  const posts = []
  for (let j = 0; j <= 7; j++) {
    const a = -1.931 + j * 0.611
    const xx = Math.sin(a) * r,
      zz = Math.cos(a) * r
    const p = group(pit, xx, 0, zz)
    mesh(p, cyl, steel, 0, 0.439, 0, 0.053, 0.944, 0.054)
    mesh(p, cyl, rust, 0, 0.131, 0, 0.17, 0.121, 0.169)
    mesh(p, cyl, rust, 0, 0.921, 0, 0.088, 0.081, 0.088)
    posts.push([xx, 0.912, zz])
    if (j < 7) posts.push([r * Math.sin(a + 0.305), 0.658, r * Math.cos(a + 0.305)])
  }
  bend(pit, rust, posts, 0.019, 65)
  place(scene, 'wooden_crate_02', 2.331, 0, 3.684, 1.176, 0.232)
  place(scene, 'oil_tin', 2.384, 1.189, 3.718, 0.576, -0.432)
  block(2.331, 3.684, 1.361, 1.301)
  for (let i = 0; i < 3; i++) spoil(k, scene, 66, 0.698, -3.916 + i * 0.941, 0, 3.82, 1.843)
  pendant(k, scene, 0.216, 5.096, 3.337, 1.829, true)
  localLight(h, -0.359, 2.883, 1.368, 0xffcc93, 6.154, 4.381)
  return { x, z, r }
}
