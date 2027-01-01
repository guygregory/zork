import * as T from 'three'
import { type Kit, bend, localLight, seeded } from './craft'
import { surfaceFinish } from './lighting'
import { rocks, gravel } from './geology'
import type { State } from './world'

const smooth = T.MathUtils.smoothstep
const pi = Math.PI,
  tau = 2 * pi
// Spend most of the vertices near the changing pit. The frame of the
// tunnel is several metres further out and nearly flat.
function focus(t: number) {
  const outer = Math.max(0, Math.abs(t) - 0.56)
  return t * 4.17 + Math.sign(t) * outer * outer * 23.657
}
const mound = (x: number, z: number, amount: number) => {
  const u = x + 0.136,
    v = z + 0.68
  const r = Math.hypot(u, v)
  const a = Math.atan2(u, v)
  const outer = 1 - smooth(r, 1.741, 2.477)
  const d =
    r +
    0.067 * Math.sin(6 * a) * smooth(r, 0.289, 0.981) +
    0.025 * Math.cos(12.1 * u + 7.57 * v) * smooth(r, 0.279, 0.634)
  const drift = 0.34 + 0.123 * Math.sin(a * 3 + 0.73) + 0.084 * Math.sin(a * 8)
  const ridge = drift * (1 - smooth(d, 1.18, 2.62)) * smooth(d, 0.69, 1.26)
  const base = 0.228 + 0.21 * Math.exp(-1.39 * (u * u + v * v)) + 0.575 * ridge
  const crater = 1 - smooth(d, 0.312 + 0.119 * amount, 0.641 + 0.384 * amount)
  const rim = smooth(d, 0.413, 0.979) * (1 - smooth(d, 1, 1.672))
  // A stroke cuts through the crust on alternating sides and leaves an
  // avalanche of loose sand down the opposite shoulder. The small scallops
  // disappear before the angular singularity at the bottom of the pit.
  const scallop = Math.sin(19 * a + 4 * d) + 0.463 * Math.sin(29 * a - 9 * d)
  const heaped = 0.392 + 0.091 * Math.sin(6 * a) + 0.084 * Math.cos(a * 3) + 0.022 * scallop
  const pile = amount * heaped * rim * (1 - 0.967 * smooth(v, 0.183, 0.93))
  const bank = amount * amount * (1 - smooth(d, 0.257, 2.009)) * smooth(v, 0.231, 1.271)
  const wave =
    0.025 * Math.cos(7.1 * v + 2.73 * Math.sin(2.13 * u)) + 0.026 * Math.cos(6 * u + 2.2 * Math.sin(3.11 * v))
  const blade =
    amount *
    (scallop * 0.024 + 0.013 * Math.sin(46 * d + 2.6 * Math.sin(4 * a))) *
    smooth(d, 0.321, 0.61) *
    (1 - smooth(d, 0.889, 1.143))
  const slope = smooth(v, 0.09, 0.629) * (1 - smooth(v, 1.12, 2.17)) * (1 - smooth(Math.abs(u), 0.413, 1.099))
  const dune = base + wave + pile + blade - 0.761 * amount * crater - 0.348 * bank - 0.341 * amount * slope
  return { height: outer * dune, crater }
}

// Throw grains in an arc, in metres and seconds. Solve for the vertical
// velocity that lands each grain on the new bank, then let it settle in.
function scoop(kit: Kit, from: number, to: number, surface: (x: number, z: number, d: number) => number) {
  const { scene, random } = seeded(kit, 174 + to * 412)
  const amount = 589
  const grains = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.5),
    new T.MeshStandardMaterial({ roughness: 0.893 }),
    amount,
  )
  grains.instanceMatrix.setUsage(T.DynamicDrawUsage)
  grains.frustumCulled = false
  grains.receiveShadow = true
  const shade = new T.Color()
  const direction = to === 0.5 || to === 1 ? 1 : -1
  const paths = Array.from({ length: amount }, () => {
    const t = random()
    const x = (random() - 0.5) * 0.739 - 0.147,
      z = (random() - 0.5) * 0.529 - 0.716
    const a = direction * pi * (0.259 + random() * 0.651)
    const r = 0.812 + random() * 0.628
    const u = -0.136 + Math.sin(a) * r,
      v = -0.68 + Math.cos(a) * r
    const y = surface(x, z, from),
      high = surface(u, v, to)
    const flight = 0.248 + 0.411 * random()
    const diameter = 0.008 + 0.036 * random() ** 4
    const speed = (high - y) / flight + 4.905 * flight
    const brightness = 0.641 + 0.891 * random()
    return { brightness, x, y, z, u, v, speed, flight, delay: 0.041 + 0.276 * t, diameter }
  })
  scene.add(grains)
  const transform = new T.Matrix4(),
    scale = new T.Vector3()
  return (elapsed: number) => {
    let count = 0
    grains.visible = elapsed < 1
    if (!grains.visible) return
    for (const [i, arc] of paths.entries()) {
      const t = elapsed - arc.delay
      const f = t / arc.flight
      if (f <= 0 || f >= 1) continue
      const radius = arc.diameter * smooth(f, 0, 0.096) * (1 - smooth(f, 0.832, 1))
      const y = arc.y + t * (arc.speed - 4.905 * t)
      transform.makeRotationZ(i + 9.31 * t)
      transform.scale(scale.set(radius, radius * 0.68, radius * 1.127))
      transform.setPosition(T.MathUtils.lerp(arc.x, arc.u, f), y, T.MathUtils.lerp(arc.z, arc.v, f))
      grains.setMatrixAt(count, transform)
      grains.setColorAt(count, shade.setHex(i % 7 === 0 ? 0x594434 : 0xd8ae7f).multiplyScalar(arc.brightness))
      count++
    }
    grains.count = count
    grains.instanceMatrix.needsUpdate = true
    if (grains.instanceColor) grains.instanceColor.needsUpdate = true
  }
}

// Slabs, pebbles and threads of exposed root follow the actual perimeter
// of the cleft. Their shadows travel down both faces of the sand banks.
export function rim(k: Kit, x: number, y: number, z: number, radiusAt: (a: number) => number) {
  const { scene, mesh, mat, random, group, place } = seeded(k, 1687)
  const rock = surfaceFinish(mat(0xc4ab89, 'rock_face_03', 0.67), 'erosion')
  const root = mat(0x937257, 'medieval_wood')
  const edge = group(scene, x, y, z)
  for (let i = 0; i < 58; i++) {
    const a = (i * tau) / 58,
      dx = Math.sin(a),
      dz = -Math.cos(a)
    const w = i % 7 ? random() * 0.297 + 0.193 : random() * 0.41 + 0.479
    const radius = radiusAt(a) + 0.026
    const u = radius * dx,
      v = radius * dz
    const shelf = mesh(
      edge,
      rocks[i % 5],
      rock,
      u,
      -0.028 + random() * 0.089,
      v,
      w * (1.1 + random()),
      w * 0.893,
      w,
    )
    shelf.rotation.set(random() * 0.344, -a, 0.416 * random(), 'YXZ')
    if (i % 4) continue
    const n = 1 + Math.floor(random() * 5)
    const length = 0.211 + random() ** 1.5 * 1.537
    for (let j = 0; j < n; j++) {
      const l = length * (0.213 + 0.847 * random())
      const fall = l * 0.389 * (random() - 0.5)
      const px = u + random() * 0.207 - 0.106,
        pz = v + random() * 0.207 - 0.106
      const end = [px + fall, -l, pz + random() * 0.286 - 0.143]
      bend(
        edge,
        root,
        [
          [px, 0.021, pz],
          [px - 0.112 * dx, -l * 0.2, pz - 0.132 * dz],
          [px + fall * 0.57, -l * 0.394, pz + 0.108 * dz],
          [end[0] - 0.054 * dz, -l * 0.794, end[2] - 0.091 * dx],
          end,
        ],
        0.0037 + 0.014 * random(),
        11,
        5,
      )
    }
  }
  for (const a of [0.27, 2.751, 5.294]) {
    const r0 = radiusAt(a)
    const mass = place(edge, 'root_cluster_01', Math.sin(a) * r0, 0.096, -Math.cos(a) * r0, 1.86, a, 'max')
    mass.rotation.set(pi + 0.182, -a + 0.713, 0.041, 'YXZ')
  }
}

export function excavation(k: Kit, s: State, previous?: number) {
  const { scene, group, mat, mesh, random, place } = k
  const amount = T.MathUtils.clamp(s.dug * 0.25, 0, 1)
  const sand = surfaceFinish(mat(0xfff3dc, 'sand_02', 7.09), 'wear')
  sand.roughness = 0.75
  sand.vertexColors = true
  sand.normalScale.setScalar(0.562)
  const floor = group(scene, 0, 0, 0, 131)
  const initial = previous === undefined ? amount : T.MathUtils.clamp(previous * 0.25, 0, 1)
  const cut = (sand.userData.sandCut = { value: initial })
  const elevation = (x: number, z: number, progress = amount) => {
    const r = Math.hypot(x, z)
    const sides = smooth(r, 2.21, 5.89)
    // Leave the southwest footpath clear down to the daylight cleft.
    const exit = smooth(x - z, -6.457, -3.442)
    const a = Math.sin(x * 2.271 + z * 1.248) + 0.698 * Math.cos(z * 3.683 + 0.91 * x)
    const edge = 0.141 + 0.316 * Math.sin(1.45 * x) ** 2 + 0.41 * Math.cos(z * 0.645) ** 2 + 0.212 * a
    const h = mound(x, z, progress)
    return h.height + 0.003 + 0.014 * (a + 0.581) + sides * exit * edge
  }
  scene.userData.ground = elevation
  const plane = new T.PlaneGeometry(2, 2, 206, 206)
  plane.rotateX(-pi * 0.5)
  const v = plane.attributes.position,
    c = []
  for (let i = 0; i < v.count; i++) {
    const x = focus(v.getX(i)),
      z = focus(v.getZ(i))
    v.setX(i, x)
    v.setZ(i, z)
    plane.attributes.uv.setXY(i, 0.5 + x / 17.5, 0.5 - z / 17.5)
    const { crater } = mound(x, z, amount)
    const y = elevation(x, z)
    v.setY(i, y)
    const dark = amount * crater
    const sandbank = 0.089 * Math.sin(2.48 * x + 3.64 * z + 0.739 * Math.sin(x * 4 + z))
    const w = 0.987 + sandbank + 0.116 * random()
    c.push(w * (1 - 0.269 * dark), w * (1 - 0.304 * dark), w * (1 - 0.34 * dark))
  }
  plane.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  plane.computeVertexNormals()
  if (initial < amount) {
    const prior = plane.clone()
    const p = prior.attributes.position
    for (let j = 0; j < p.count; j++) p.setY(j, elevation(p.getX(j), p.getZ(j), initial))
    prior.computeVertexNormals()
    plane.morphAttributes.position = [p]
    plane.morphAttributes.normal = [prior.attributes.normal]
  }
  const drift = mesh(floor, plane, sand, 0, 0, 0, 1, 1, 1)
  if (initial < amount) {
    const spray = scoop(k, initial, amount, elevation)
    drift.morphTargetInfluences![0] = 1
    // The instanced pebbles sit on the same changing surface. Their
    // positions are relative to the sand's origin after batching.
    scene.userData.excavate = () => {
      const offsets: { node: T.InstancedMesh; dy: Float32Array; rest: Float32Array }[] = []
      floor.traverse((o) => {
        if (!(o instanceof T.InstancedMesh)) return
        const dy = new Float32Array(o.count),
          rest = new Float32Array(o.count)
        const matrices = o.instanceMatrix
        for (let i = 0; i < o.count; i++) {
          const x = matrices.array[16 * i + 12],
            z = matrices.array[16 * i + 14]
          rest[i] = matrices.array[16 * i + 13]
          dy[i] = elevation(x, z, initial) - elevation(x, z)
        }
        o.userData.fixedInstances = false
        matrices.setUsage(T.DynamicDrawUsage)
        if (o.boundingSphere) o.boundingSphere.radius += 1
        offsets.push({ node: o, dy, rest })
      })
      return (sec: number) => {
        const t = 1 - smooth(sec, 0.063, 0.834)
        drift.morphTargetInfluences![0] = t
        scene.userData.digMotion = t
        cut.value = T.MathUtils.lerp(amount, initial, t)
        for (const { node, dy, rest } of offsets) {
          for (let i = 0; i < rest.length; i++) node.instanceMatrix.array[16 * i + 13] = rest[i] + dy[i] * t
          node.instanceMatrix.needsUpdate = true
        }
        spray(sec)
        return sec < 1
      }
    }
    scene.userData.ground = (x: number, z: number) =>
      T.MathUtils.lerp(elevation(x, z), elevation(x, z, initial), drift.morphTargetInfluences![0])
  }
  const pebble = mat(0x77685c, 'dark_rock_02')
  const limestone = mat(0xd8c49e, 'dry_riverbed_rock')
  const weathered = mat(0xb69274, 'worn_rock_natural_01')
  const iron = mat(0xa17a61, 'rock_face_03')
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    const r = 3.49 + random() * 1.251
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    const y = elevation(x, z)
    const w = 0.693 + random() ** 2 * 1.138
    if (x - z < -3.1 && Math.abs(x + z) < 1.779) continue
    if (i % 2 === 0) place(scene, 'sand_rocks_small_01', x, y - 0.061 * w, z, w * 1.341, a, 'max', i)
    else
      place(
        scene,
        'namaqualand_stones_01',
        x,
        y - 0.134 * w,
        z,
        w,
        a,
        'max',
        i,
        i % 3 === 0 ? iron : weathered,
      )
  }
  for (let i = 0; i < 411; i++) {
    const a = random() * tau
    const r = 1.076 + random() ** 2 * 4.15
    const x = -0.136 + r * Math.sin(a),
      z = -0.68 + r * Math.cos(a)
    const y = elevation(x, z)
    const w = 0.021 + random() ** 3 * (r > 2.51 ? 0.294 : 0.123)
    const peb = mesh(
      floor,
      rocks[i % 5],
      i % 4 === 0 ? pebble : limestone,
      x,
      y - 0.007,
      z,
      w,
      w * 0.723,
      w * 0.748,
    )
    peb.rotation.set(a * 0.192, a * 3, -0.2 + random() * 0.47)
    peb.castShadow = w > 0.12
  }
  // Winnowed gravel collects along the edges of the low slip faces. Scatter
  // it in little fans rather than an even layer of large exposed rocks.
  const fans = seeded(k, 5187).random
  const tints = [weathered, limestone, pebble, iron]
  for (let i = 0; i < 73; i++) {
    const a = tau * fans(),
      r = 1.021 + fans() * 3.682
    const x = r * Math.sin(a) - 0.136,
      z = r * Math.cos(a) - 0.68
    const spread = 0.118 + fans() * 0.378
    const n = 9 + Math.floor(29 * fans())
    for (let j = 0; j < n; j++) {
      const offset = spread * fans() ** 1.6
      const u = x + offset * Math.sin(j * 2.4),
        v = z + offset * Math.cos(j * 2.4)
      const w = 0.012 + 0.063 * fans() ** 2 * (1 - offset / spread)
      const y = elevation(u, v)
      const flake = mesh(
        floor,
        gravel[j % 3],
        tints[Math.floor(4 * fans())],
        u,
        y + 0.001,
        v,
        w,
        w * (0.307 + 0.32 * fans()),
        w * (0.531 + 0.36 * fans()),
      )
      flake.rotation.set(0.54 * (fans() - 0.5), a + j * 0.792, 0.481 * (fans() - 0.5))
      flake.castShadow = false
    }
  }
  for (const [x, z, a, w] of [
    [-2.179, -3.156, 0.723, 1.81],
    [-1.784, -3.293, -0.341, 0.893],
    [2.519, 0.331, 0.532, 0.894],
    [1.792, -2.753, 1.972, 1.934],
  ]) {
    const y = elevation(x, z) - 0.057
    place(scene, 'dry_branches_medium_01', x, y, z, w, a, 'max').rotation.z = 0.083
  }
  for (const d of [-1, 1]) localLight(scene, d * 2.413, 2.867, -2.631, 0xffddaa, 6.702, 7.892)
  localLight(scene, 0.602, 1.621, 0.015, 0xffebcb, 1.319, 3.111)
  if (s.dug >= 4) localLight(scene, -0.271, 0.09, -0.862, 0xf9ce89, 1.517, 1.82)
  scene.userData.scarab = [-0.132, elevation(-0.132, -1.128) + 0.041, -1.128]
}
