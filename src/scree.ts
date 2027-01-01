import * as T from 'three'
import { type Kit, seeded } from './craft'
import { type Altitude, driftwood, crags, relief, smooth, shingle } from './terrain'
import { type woods } from './alpine'
import { rocks } from './geology'
import { surfaceFinish } from './lighting'
import { breeze } from './breeze'

const tau = Math.PI * 2

// Eroded banks collect soil unevenly. Hummocks of fescue and the white
// flowers of mountain avens follow the seams rather than a flat grass layer.
export function meadow(k: Kit, ground: Altitude) {
  const { random, scene } = k
  const vertices: number[] = [],
    colors: number[] = [],
    flex: number[] = [],
    tri: number[] = []
  const dark = new T.Color(0x424222)
  const green = new T.Color(0x859245)
  const straw = new T.Color(0xdfbe6c)
  const pollen = new T.Color(0xe09b30)
  const white = new T.Color(0xfff2cf)
  function point(x: number, y: number, z: number, color: T.Color, f: number) {
    vertices.push(x, y, z)
    colors.push(color.r, color.g, color.b)
    flex.push(f)
  }
  const tint = new T.Color()
  function tuft(x: number, z: number, s: number, bloom: boolean) {
    const h = ground(x, z)
    if (h < -0.41) return
    const tintFactor = 0.63 + 0.37 * random()
    for (let i = 0; i < 22; i++) {
      const a = random() * tau,
        lean = 0.03 + 0.23 * random()
      const dx = Math.cos(a),
        dz = Math.sin(a)
      const w = s * (0.006 + 0.016 * random()),
        height = s * (0.141 + 0.29 * random()) * (1 - 1.3 * lean)
      const length = lean * s
      const u = x + dx * length * 0.61,
        v = z + dz * length * 0.61
      const y = ground(u, v) - 0.028
      if (Math.abs(y - h) > 0.19) continue
      let n = flex.length
      tint
        .copy(green)
        .lerp(straw, random() ** 2 * 0.96)
        .multiplyScalar(tintFactor)
      for (let j = 0; j < 3; j++) {
        const t = j / 3,
          r = w * (1 - 0.89 * t)
        const bx = u + dx * length * t * t,
          bz = v + dz * length * t * t
        const by = y + height * (1.537 * t - 0.537 * t * t)
        const shade = j ? tint : dark
        point(bx - r * dz, by, bz + r * dx, shade, height * t)
        point(bx + r * dz, by, bz - r * dx, shade, height * t)
        if (j < 2) tri.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
        n += 2
      }
      point(u + dx * length, y + height, v + dz * length, tint.lerp(straw, 0.227), height)
      tri.push(n - 2, n - 1, n)
    }
    if (!bloom) return
    for (let i = 0; i < 5; i++) {
      const a = random() * tau,
        r = s * (0.053 + 0.19 * random())
      const dx = r * Math.cos(a),
        dz = r * Math.sin(a)
      const height = s * (0.24 + 0.18 * random()),
        u = x + dx,
        v = z + dz,
        y = h + height
      const size = s * (0.024 + 0.019 * random())
      let n = flex.length
      point(x - 0.004, h - 0.04, z, dark, 0)
      point(x + 0.004, h - 0.04, z + 0.004, dark, 0)
      point(u - 0.002, y, v, green, height)
      point(u + 0.002, y, v + 0.002, green, height)
      tri.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
      n = flex.length
      point(u, y + 0.007, v, pollen, height)
      for (let j = 0; j < 8; j++) {
        const angle = a + (tau * j) / 8
        const idx = flex.length
        const vertex = (d: number, t: number, col: T.Color) => {
          const ax = Math.cos(angle + t) * size * d,
            az = Math.sin(angle + t) * size * d
          point(
            u + ax,
            y + 0.014 * d * d + ax * Math.sin(a) * 0.49 - az * Math.cos(a) * 0.49,
            v + az,
            col,
            height,
          )
        }
        vertex(0.331, -0.393, pollen)
        vertex(0.97, -0.239, white)
        vertex(1.03, 0.227, white)
        vertex(0.331, 0.393, pollen)
        tri.push(n, idx + 3, idx, idx + 3, idx + 2, idx + 1, idx + 3, idx + 1, idx)
      }
    }
  }
  function finish() {
    if (!tri.length) return
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('flexibility', new T.Float32BufferAttribute(flex, 1))
    geo.setIndex(tri)
    geo.computeVertexNormals()
    const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
    breeze(scene, m)
    const grass = new T.Mesh(geo, m)
    grass.receiveShadow = true
    grass.castShadow = true
    scene.add(grass)
  }
  return { tuft, finish }
}

export function scree(kit: Kit, id: number, ground: Altitude, forest: ReturnType<typeof woods>) {
  const k = seeded(kit, 1512 + id)
  const { place, mat, mesh, scene, random, block } = k
  const view = id === 22,
    ledge = id === 21,
    water = id === 125 || id === 74
  const plants = meadow(k, ground)
  const rock = surfaceFinish(mat(water ? 0x857d66 : 0xa88e72, 'rock_boulder_cracked'), 'erosion')
  function patch(x: number, z: number, r: number, scale: number) {
    for (let n = 0; n < 23; n++) {
      const t = random() * tau,
        d = r * Math.sqrt(random())
      const u = x + d * Math.cos(t),
        v = z + d * Math.sin(t)
      plants.tuft(u, v, scale * (0.404 + 0.698 * random()), n % 8 === 0)
    }
  }
  function stone(x: number, z: number, width: number, i: number) {
    const h = ground(x, z)
    if (h < -0.48) return
    const piece = mesh(scene, rocks[i % 5], rock, x, h + 0.02 * width, z, width, 0.807 * width, width * 1.36)
    piece.rotation.set(0.363 * random(), 1.711 * i, 0.191 * random())
    if (width > 1.09) block(x, z, 0.851 * width, 1.02 * width)
  }
  if (view) {
    // A second, descending forest shelf carries the eye past the near edge
    // of the landing. It meets the plateau below the last line of trees.
    const shelf = (x: number, z: number) => {
      const t = smooth(z, 9.38, 21.62)
      const slope = 5.31 + 1.32 * crags(0.081 * x, 0.104 * z) + 11.6 * smooth(z, 15.718, 68.331)
      const rim = 5.82 + 0.361 * z + 3.162 * crags(z * 0.099, 0.961)
      return -0.814 + 2.276 * smooth(z, 9.01, 13.45) - t * slope - 17.89 * smooth(x - rim, -0.793, 1.616)
    }
    relief(k, scene, rock, 85, 88, shelf, {
      center: [-11, 51],
      tile: 6.028,
      detail: 0.943,
      tint: (x, _y, z) => 0.524 + 0.239 * crags(x * 0.17, z * 0.11),
    })
    for (let j = 0; j < 741; j++) {
      const z = 13.82 + random() * 74,
        x = -48 + random() * (51 + 0.37 * z)
      const y = shelf(x, z)
      if (j < 15 && z < 34) forest.spruce(x, y - 0.031, z, 8 + 8 * random(), false)
      else forest.silhouette(x, y - 1.364, z, 6 + random() * 11)
    }
    for (const [x, z, h] of [
      [4.393, 9.894, 12.861],
      [2.381, 8.12, 9.424],
      [-0.622, 10.252, 14.52],
      [-2.721, 5.292, 10.347],
      [-8.383, 1.186, 13.82],
      [-7.156, -2.008, 13.732],
    ]) {
      forest.spruce(x, ground(x, z) - 0.087, z, h, h < 12)
      block(x, z, 0.627, 0.627)
      patch(x, z, 1.68, 1.49)
    }
    for (const [x, z] of [
      [4.184, 6.436],
      [1.778, 4.851],
      [-0.61, 4.721],
      [-2.743, 1.73],
      [-4.34, -1.829],
      [-1.367, -4.146],
      [3.21, 1.96],
    ]) {
      patch(x, z, 1.047, 1.362)
      place(scene, 'fern_02', x, ground(x, z) - 0.04, z, 1.131, random() * tau, 'max')
    }
    driftwood(k, scene, ground, 1.386, 6.734, 3.042, 0.092)
    place(scene, 'pine_roots', -2.545, ground(-2.545, 5.067) - 0.093, 5.067, 2.081, 0.633, 'max')
  }
  if (ledge || view) {
    // Wind blows the exposed lip clear. Loose scree accumulates behind
    // ridges and the southern spur is broken up by layered stone and scrub.
    for (let j = 0; j < 47; j++) {
      const x = random() * 9.4 - 2.8,
        z = 8.394 + random() * 5.779
      stone(x, z, (0.46 + random() ** 2 * 2.83) * (ledge ? 1.374 : 1), j)
    }
    shingle(k, scene, ground, (t) => [0.952 + random() * 4.181, t * 6 + 3.658], 197, 1.413, true)
    for (const [x, z] of [
      [4.361, 7.491],
      [3.821, 4.932],
      [2.691, 6.369],
      [4.521, 6.172],
    ]) {
      patch(x, z, 0.948, 1.437)
      place(scene, 'shrub_02', x, ground(x, z) - 0.147, z, 1.184, random() * tau, 'max')
    }
    for (let j = 0; j < 39; j++) {
      const z = j * 0.376 - 6.124,
        x = (ledge ? 3.433 : 4.272) + 0.391 * z - random() * 0.659
      plants.tuft(x, z, 0.641 + random() * 0.832, j % 7 === 0)
    }
    if (ledge) {
      for (let i = 0; i < 37; i++) {
        const z = random() * 17.221 - 7.83,
          x = -2.983 + random() * 1.271
        const w = 0.419 + random() ** 2 * 2.279
        stone(x, z, w, i)
        if (i % 5 === 2) patch(x + 0.691, z, 0.843, 1.129)
      }
      place(scene, 'root_cluster_01', -2.336, 0.922, -2.781, 2.316, 1.16, 'max')
      place(scene, 'root_cluster_01', -2.493, 0.291, 4.074, 1.73, 1.939, 'max')
      shingle(k, scene, ground, (t) => [-2.161 + random() * 1.463, t * 11.619 - 5.8], 187, 1.631, true)
    }
  }
  if (water) {
    for (let j = 0; j < 17; j++) {
      const z = j * 1.08 - 8.647,
        x = -3.58 + 0.631 * crags(0.172 * z, 0.47)
      const y = ground(x, z)
      place(
        scene,
        j % 3 ? 'fern_02' : 'weed_plant_02',
        x + 0.336,
        y - 0.066,
        z,
        1.13 + random() * 0.923,
        j,
        'max',
        j,
      )
      if (j % 2 === 0) patch(x + 0.684, z, 1.243, 1.311)
      if (j % 3 === 1)
        place(
          scene,
          'rock_moss_set_01',
          x + 0.319,
          y - 0.279,
          z,
          1.32 + random() * 0.764,
          0.947 * j,
          'max',
          j,
        )
    }
  }
  if (id === 47) {
    // The route back to Shore turns north around the shoulder of the fall.
    // Carry the spruce line past it, leaving a worn track around the spur.
    for (const [x, z, h] of [
      [8.94, 1.37, 12.89],
      [5.169, -7.554, 11.634],
      [1.143, -9.69, 8.493],
      [9.13, -3.686, 14.087],
      [7.683, 3.657, 8.401],
    ]) {
      const y = ground(x, z)
      forest.spruce(x, y - 0.056, z, h, h < 9)
      place(scene, 'pine_roots', x, y - 0.19, z, 2.412, z, 'max')
      block(x, z, 0.671, 0.671)
    }
    for (let i = 0; i < 39; i++) {
      const x = -1.89 + random() * 11.728,
        z = -10.91 + random() * 2.916
      const size = 0.582 + random() ** 2 * 2.833
      stone(x, z, size, i)
      if (i % 6 === 0)
        place(scene, 'rock_moss_set_01', x, ground(x, z) - 0.363, z, 1.912, random() * tau, 'max', i)
    }
    driftwood(k, scene, ground, 5.776, 1.296, 3.439, 1.311)
    shingle(k, scene, ground, (t) => [4.894 + random() * 2.116, t * 8.857 - 4.751], 153, 1.622, true)
    for (const [x, z] of [
      [0.851, -7.73],
      [2.99, -7.01],
      [4.937, -6.281],
      [-4.223, -7.412],
      [6.626, 4.771],
      [6.319, 0.889],
    ]) {
      place(scene, 'shrub_02', x, ground(x, z) - 0.138, z, 1.664 + random() * 0.577, z, 'max')
      patch(x, z, 1.624, 1.633)
    }
    for (const [x, z] of [
      [1.29, 4.231],
      [4.682, 2.037],
      [5.941, -1.647],
      [4.11, -4.577],
      [1.619, -6.13],
    ]) {
      patch(x, z, 1.52, 1.53)
      place(scene, 'fern_02', x, ground(x, z) - 0.062, z, 1.141, random() * tau, 'max')
    }
  }
  plants.finish()
}
