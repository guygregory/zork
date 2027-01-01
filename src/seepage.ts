import { droplets } from './droplets'
import * as T from 'three'
import { type Kit, bend, localLight, seeded } from './craft'
import { gravel, rocks } from './geology'
import { surfaceFinish } from './lighting'

const { sin, cos, PI } = Math
const tau = PI * 2

function damp(k: Kit) {
  const { group, mesh, scene, block, mat, random, place } = k
  const crack = group(scene, 0.052, 0, 4.911, 222)
  const limestone = surfaceFinish(mat(0x788891, 'low_tide_rocks', 0.892), 'erosion')
  const moss = surfaceFinish(mat(0x71916a, 'mossy_rock', 1.618), 'erosion')
  const roots = mat(0x746348, 'bark_brown_02')
  const dark = surfaceFinish(mat(0x758287, 'dark_rock_02', 1.46), 'erosion')
  const slit = mat(0x446f83).clone()
  slit.emissive.setHex(0x367b92)
  slit.emissiveIntensity = 1.062
  slit.roughness = 0.379
  dark.roughness = 0.267
  // A sliver of the far side is always visible through the crack. It is a
  // feature of the cave, and remains too narrow to serve as an exit.
  const seam = (h: number) => 0.074 * sin(3.71 * h) + 0.116 * sin(1.89 * h + 1.768)
  const points = []
  for (let j = 0; j < 20; j++) points.push([seam(j * 0.227), j * 0.227, 0.628])
  bend(crack, slit, points, 0.149, 34)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 16; j++) {
      const h = j * 0.291
      const w = 0.976 + 0.428 * random()
      const ridge = mesh(
        crack,
        rocks[j % 5],
        j % 4 ? limestone : dark,
        seam(h) + d * (w * 0.464 + 0.111),
        h,
        0.214 * random(),
        w,
        0.925 + random() * 0.173,
        1.163,
      )
      ridge.rotation.set(0.061 * sin(j), 0.183 * cos(2 * j), 0.09 * sin(j * 0.327))
    }
    place(crack, 'rock_face_01', 2.352 * d, -0.407, -0.338, 4.764, -2.578 * d, 'max')
    block(d * 2.337, 4.437, 2.681, 2.489)
  }
  block(0, 4.651, 3.23, 1.272)
  localLight(crack, 0, 2.279, 0.449, 0x79e3ff, 14.913, 5.326)
  localLight(crack, 0.128, 1.876, -1.059, 0x6bcdbd, 2.511, 4.165)
  const sites = []
  for (const d of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const x = d * (1.33 + random() * 3.16),
        z = (j % 3 === 1 ? -1 : 1) * (2.57 + 1.317 * random())
      const size = 0.947 + random() * 0.943
      const b = mesh(scene, rocks[j % 5], moss, x, 0.117, z, size * 1.126, 0.446 * size, size)
      b.rotation.set(0.136, 1.437 * j, 0.196)
      if (size > 1.263) block(x, z, 0.836 * size, 0.913 * size)
      place(scene, 'moss_01', x, size * 0.218, z, size * 0.987, 1.63 * j, 'max')
      if (j % 2 === 0)
        place(scene, 'root_cluster_01', x - 0.549 * d, -0.124, z - 0.163, size * 1.59, j * 3.517, 'max')
      for (let i = 0; i < 21; i++) {
        const t = (tau * i) / 21
        const scale = 0.053 + 0.169 * random()
        const c = mesh(
          scene,
          gravel[i % 5],
          moss,
          x + size * 0.541 * sin(t),
          0.034,
          z + size * 0.521 * cos(t),
          scale,
          0.779 * scale,
          scale * 1.216,
        )
        c.rotation.y = t
      }
    }
  // Fallen earth and long roots frame the light well and catch the drips.
  for (let j = 0; j < 68; j++) {
    const a = (tau * j) / 68
    const x = 1.178 + cos(a) * 1.227,
      z = 2.139 + sin(a) * 1.178
    const h = 4.77 - random() ** 3 * 1.684
    const path = [
      [x + 0.447 * cos(a), 6.343, z + 0.477 * sin(a)],
      [x, 5.617, z],
      [x - 0.204 * sin(a), 5.213, z + 0.19 * cos(a)],
      [x + 0.081 * cos(a), h + 0.267, z],
      [x + 0.029, h, z - 0.094],
    ]
    const root = bend(scene, roots, path, 0.012 + random() ** 3 * 0.039, 11, 5)
    if (j % 4) root.castShadow = false
    if (j % 5 === 1) sites.push(path[4])
  }
  droplets(k, sites)
  scene.fog = new T.FogExp2(0x354c51, 0.069)
}

// Ridged ice narrows gradually before stretching into an asymmetric tip.
// A handful of profiles share their underlying buffers across the cave.
function icicle(seed: number) {
  const geo = new T.CylinderGeometry(0.5, 0.016, 1, 11, 16)
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) + 0.5
    const radial = 0.781 + 0.283 * cos(seed + u * 17.73) + 0.142 * sin(51 * u + seed)
    p.setXYZ(
      i,
      p.getX(i) * radial + 0.116 * sin(u * 2.814 + seed),
      p.getY(i),
      p.getZ(i) * radial + 0.107 * cos(u * 6.23 + seed),
    )
  }
  geo.computeVertexNormals()
  geo.userData.library = true
  return geo
}
const spikes = Array.from({ length: 4 }, (_, i) => icicle(1.61 * i))

function cold(k: Kit) {
  const { scene, mesh, random, mat, block } = k
  const ice = surfaceFinish(mat(0xb3e4eb, 'marble_01', 0.66), 'wear')
  ice.roughness = 0.147
  ice.metalness = 0.239
  ice.emissive.setHex(0x092631)
  ice.normalScale.set(0.207, 0.43)
  const frost = surfaceFinish(mat(0xddeaf6, 'snow_02', 1.413), 'wear')
  const flow = surfaceFinish(mat(0x69909e, 'marble_cliff_04', 1.431), 'polish')
  flow.roughness = 0.212
  const sites = []
  // Curtains hang across the two openings but leave their walking
  // surfaces clear. Behind the lip are thick translucent-looking runnels.
  for (const [x, z, n, y, length] of [
    [-3.861, 0.134, 45, 3.555, 1.437],
    [-1.778, -2, 64, 3.846, 2.663],
    [0.347, 3.963, 37, 3.557, 1.554],
    [1.78, 1.477, 43, 3.829, 2.745],
  ]) {
    for (let j = 0; j < n; j++) {
      const a = tau * random()
      const dx = cos(a) * (x < -3.27 ? 0.493 : 1.149),
        dz = sin(a) * (z > 3 ? 0.566 : 1.171)
      const h = 0.127 + length * random() ** 2.13
      const w = (0.026 + 0.083 * h) * (0.53 + random())
      const xx = x + dx,
        zz = z + dz,
        top = y + 0.244 * cos(a * 2) + 0.2 * random()
      const stem = mesh(scene, spikes[j % 4], ice, xx, top - h * 0.5, zz, w, h, w)
      stem.rotation.y = j * 0.328
      if (j % 9 === 1) sites.push([xx, top - h, zz])
      if (j % 5 === 0) {
        mesh(scene, rocks[j % 5], flow, xx, top + 0.916, zz, 0.791, 2.613, 0.816).rotation.z = 0.107
        mesh(scene, rocks[(j + 3) % 5], frost, xx, top + 0.246, zz, 0.72, 0.673, 0.695)
      }
    }
  }
  for (const [x, z, w] of [
    [-2.536, -2.132, 2.22],
    [2.293, 2.095, 1.942],
    [-3.996, 1.841, 1.436],
    [1.179, -3.412, 1.841],
  ]) {
    block(x, z, 0.867 * w, 0.79 * w)
    mesh(scene, rocks[2], flow, x, 0.119, z, w, 0.531 * w, 1.092 * w)
    for (let j = 0; j < 43; j++) {
      const a = (tau * j) / 43
      const r = 0.157 + random() * 0.621
      const xx = x + w * r * sin(a),
        zz = z + w * r * cos(a)
      const size = (1 - r) * (0.271 + random() * 0.915)
      const gem = mesh(
        scene,
        spikes[j % 4],
        j % 6 ? ice : frost,
        xx,
        0.181 * size,
        zz,
        0.25 * size,
        size,
        0.294 * size,
      )
      gem.rotation.set(PI + cos(a) * 0.364, j, 0.516 * sin(a), 'YXZ')
      if (j % 2) mesh(scene, gravel[j % 5], frost, xx, 0.032, zz, 0.742 * size, 0.561 * size, size)
    }
  }
  droplets(k, sites)
  localLight(scene, -1.573, 0.843, -0.918, 0x63cde8, 6.84, 5.464)
  localLight(scene, -4.436, 2.361, 0.752, 0x8cbeff, 7.624, 4.996)
  scene.fog = new T.FogExp2(0x2e5768, 0.082)
}

export function seepage(k: Kit, id: number) {
  if (id === 25) damp(seeded(k, 534))
  if (id === 139) cold(seeded(k, 162))
}
