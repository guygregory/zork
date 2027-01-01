import * as T from 'three'
import { chipSeed } from './chips'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Kit } from './craft'
import { localLight, seeded } from './craft'
import { droplets } from './droplets'
import { catchmentOffset, wetFloor } from './grain'
import { rimstone } from './rimstone'
import { catchments } from './catchment'
import type { State } from './world'
import { surfaceFinish } from './lighting'

const tau = 2 * Math.PI
// A small library of fractured rock forms. Cut fracture planes into a
// subdivided solid, with a common field on both sides of each triangle seam.
function weatherStone(seed: number, detail = 3) {
  const g = new T.IcosahedronGeometry(0.5, detail)
  const p = g.getAttribute('position')
  const q = new T.Vector3()
  const planes = Array.from({ length: 11 }, (_, j) => {
    const a = j * 2.39996 + seed
    return new T.Vector3(Math.sin(a), Math.cos(1.378 * j + seed), Math.cos(a)).normalize()
  })
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i)
    const { x, y, z } = q
    q.multiplyScalar(
      1 +
        0.125 * Math.sin(x * 8 + seed) * Math.cos(y * 9.1 + z * 6.22) +
        0.052 * Math.sin(z * 16.82 + x * 23 + seed),
    )
    for (let n = 0; n < planes.length; n++) {
      const distance = q.dot(planes[n]) - (0.327 + 0.142 * Math.sin(seed + n) ** 2)
      if (distance > 0) q.addScaledVector(planes[n], -distance * 0.972)
    }
    const seam = Math.sin(32.3 * q.y + 2.41 * q.z + 3.9 * q.x)
    const width = 0.944 + 0.082 * seam
    p.setXYZ(i, q.x * width, q.y + 0.012 * Math.sin(22 * x + 10 * z), q.z * width)
  }
  // Smooth the rounded faces across UV seams, keeping deep fractures sharp.
  const stone = toCreasedNormals(g, 1.064)
  stone.userData.library = true
  stone.userData.ledge = true
  return stone
}
export const rocks = Array.from({ length: 5 }, (_, j) => weatherStone(j + 0.41))

export const gravel = Array.from({ length: 5 }, (_, j) => weatherStone(j + 0.13, 1))

function tooth(seed: number) {
  const geometry = new T.CylinderGeometry(0.024, 0.5, 1, 12, 12, false)
  const pos = geometry.getAttribute('position')
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      z = pos.getZ(j),
      y = pos.getY(j)
    const a = Math.atan2(x, z)
    const h = 0.5 + y
    const w =
      (1 - 0.45 * Math.sin(Math.PI * h)) *
      (1 + 0.134 * Math.cos(5 * a + seed) + 0.104 * Math.cos(y * 44 + seed))
    pos.setXYZ(j, w * x + 0.062 * Math.sin(3 * h + seed), y, z * w + 0.092 * h * h * Math.sin(seed))
  }
  geometry.computeVertexNormals()
  const tip = new T.Vector3()
  // First twelve vertices form the terminal ring, before the seam copy.
  for (let i = 0; i < 12; i++) tip.add(new T.Vector3().fromBufferAttribute(pos, i))
  geometry.userData.tip = tip.multiplyScalar(1 / 12)
  geometry.userData.library = true
  geometry.userData.ledge = true
  return geometry
}
const spires = [tooth(0.47), tooth(2.1), tooth(4)]
export function releaseGeology() {
  for (const geometry of [...rocks, ...gravel, ...spires]) geometry.dispose()
}

export function mineral(
  k: Kit,
  s: State,
  height: number,
  radii: number[],
  exits: Set<number>,
  safe: (x: number, z: number) => boolean,
) {
  const { scene, mat, mesh, random, block, place, rock } = k
  const wet = /Damp|Cold|Reservoir|Stream|Chasm|Loud Room|Atlantis|Canyon/.test(s.name)
  const maze = /Maze|Dead End/.test(s.name)
  const burned = s.here === 38 || s.here === 13
  const arid = s.here === 155
  const quarry = s.here % 3
  const color = wet ? 0xc4ced2 : maze ? 0xbdae97 : burned ? 0xbf8576 : 0xddc4a3
  const calcite = surfaceFinish(mat(color, 'marble_cliff_02', 0.82), 'erosion')
  calcite.roughness = wet ? 0.44 : maze ? 0.337 : 0.59
  const stone = surfaceFinish(
    mat(color, quarry === 0 ? 'rock_face_03' : 'dry_riverbed_rock', 0.79),
    'erosion',
  )
  const slate = surfaceFinish(mat(0xb5b4b2, wet ? 'dark_rock_02' : 'rock_face_03', 0.78), 'erosion')
  const sand = mat(0xc0a381, 'coast_sand_rocks_02', 0.57)
  const picks = arid ? [sand, stone] : [stone, slate, calcite]
  const span = radii.length
  const ring = (a: number) => radii[Math.round((a * span) / tau) % span]
  const narrow = /Passage/.test(s.name)
  const width = maze ? 0.786 : narrow ? 0.67 : 1
  const exclusion = (a: number) => {
    if (s.here === 78 && (Math.cos(a + 0.115) > 0.926 || Math.sin(a) > 0.906)) return true
    if ((s.here === 38 && -Math.cos(a) > 0.77) || (s.here === 13 && Math.cos(a) > 0.77)) return true
    const e = Math.round((a * 8) / tau)
    return exits.has(e % 8) && Math.abs(a - (e * tau) / 8) < 0.251
  }
  // Strata peel away from the shell. Columns share a tilt, like successive
  // layers of the same rock bed. Keep the original approach to each mouth.
  for (let j = 0; j < 54; j++) {
    const a = ((j + 0.47 * random()) * tau) / 54
    if (exclusion(a) || ([4, 205].includes(s.here) && Math.cos(a) > 0.945)) continue
    const sn = Math.sin(a),
      cs = -Math.cos(a),
      radius = ring(a)
    const h = (0.343 + random() * 0.741) * height
    const bands = 2 + Math.floor(random() * 4)
    const footing = (0.61 + random() * 0.847) * width
    const thick = 0.75 + random() * 0.81
    const tilt = Math.cos(a * 2.63 + s.here) * 0.247
    for (let t = 0; t < bands; t++) {
      const y = ((t + 0.434) * h) / bands
      const r = radius - 0.332 + Math.sin(y * 3 + 1.6 * a) * 0.196
      const b = mesh(
        scene,
        rocks[(j + t) % rocks.length],
        picks[j % picks.length],
        sn * r,
        y,
        cs * r,
        thick * (1 + 0.41 * random()),
        (h / bands) * (1.48 + random() * 0.654),
        footing * (0.931 + 0.434 * random()),
      )
      b.rotation.set(0.151 * Math.cos(a * 4), -a + random() * 0.437, tilt, 'YXZ')
    }
    if (safe(sn * radius, cs * radius) && radius > 3.15)
      block(sn * radius, cs * radius, footing * 1.57 + 0.337, footing * 1.57 + 0.337)
  }
  const tips: T.Vector3[] = []
  // Eroded limestone, curtains of flowstone and groups of smaller stalagmites.
  for (let j = 0; j < (maze ? 18 : 26); j++) {
    const a = tau * random()
    const r = ring(a) * (0.63 + random() * 0.345)
    if (exclusion(a) || ([4, 205].includes(s.here) && Math.cos(a) > 0.945)) continue
    const x = Math.sin(a) * r,
      z = -Math.cos(a) * r
    const scale = 0.23 + random() * 0.473
    const columns = j % 4 === 0
    const heightScale = columns ? 0.72 : 0.45
    const fall = height * heightScale * (0.331 + random() * 0.792)
    const count = 4 + Math.floor(7 * random())
    for (let i = 0; i < count; i++) {
      const sub = tau * random()
      const xx = x + Math.sin(sub) * scale * 0.91,
        zz = z + Math.cos(sub) * scale * 0.91
      const h = fall * (0.22 + random() * 0.937)
      const w = scale * (0.413 + random() * 0.666)
      const formation = mesh(
        scene,
        spires[i % 3],
        calcite,
        xx,
        height + 0.731 - h * 0.455,
        zz,
        w,
        h + 0.697,
        w * (0.46 + 0.61 * random()),
      )
      formation.rotation.z = Math.PI + 0.076 * (random() - 0.5)
      if (maze && k.stock) {
        formation.updateMatrix()
        const tip: T.Vector3 = formation.geometry.userData.tip.clone().applyMatrix4(formation.matrix)
        if (tip.y > 0.25 && tip.y < height && Math.hypot(tip.x, tip.z) < 3.92 && safe(tip.x, tip.z))
          tips.push(tip)
      }
      if (!arid && safe(xx, zz) && r > 4.361 && i % 2 === 0) {
        const rise = h * 0.342
        const stub = mesh(scene, spires[i % 3], stone, xx, rise * 0.49 - 0.066, zz, w, rise + 0.104, w)
        stub.rotation.x = random() * 0.067
      }
    }
  }
  const sources = catchments(scene, tips)
  if (sources.length) {
    droplets(
      seeded(k, 17829 + s.here),
      sources.map((v) => v.toArray()),
    )
    const shift = catchmentOffset(s.here)
    const lip = rimstone(sources, (x, z) => wetFloor(shift, x, z).edge, safe, !!scene.userData.economy)
    if (lip) {
      const crust = mat(0xdad6b7, 'marble_cliff_02').clone()
      crust.roughness = 0.261
      crust.vertexColors = true
      crust.normalScale.setScalar(0.172)
      const rim = mesh(scene, lip, crust, 0, 0, 0, 1, 1, 1)
      rim.name = 'Rimstone'
      rim.userData.noBake = true
    }
  }
  if (!maze && !burned) {
    for (let i = 0; i < 3; i++) {
      const a = (s.here * 0.37 + i * 2.31) % tau
      if (exclusion(a) || ([4, 205].includes(s.here) && Math.cos(a) > 0.945)) continue
      const r = ring(a) - 0.632
      const x = Math.sin(a) * r,
        z = -Math.cos(a) * r
      if (!safe(x, z)) continue
      place(
        scene,
        i === 0 ? 'rock_face_01' : 'namaqualand_boulder_03',
        x,
        -0.34,
        z,
        2.061 + random() * 0.793,
        -a,
        'max',
      )
    }
  }
  const rubble = [
    mat(0xb7b5aa, 'rock_face_03', 0.4),
    mat(0xae926d, 'dry_riverbed_rock', 0.53),
    mat(0x807978, 'dark_rock_02', 0.44),
  ]
  const batches = rubble.map((m) => {
    const instance = new T.InstancedMesh(rock, m, 500)
    instance.userData.fixedInstances = true
    instance.receiveShadow = true
    instance.count = 0
    instance.userData.noBake = true
    scene.add(instance)
    return instance
  })
  const temp = new T.Object3D()
  const tint = new T.Color()
  for (let j = 0; j < 1500; j++) {
    const a = random() * tau
    const r = ring(a) * (0.97 - 0.861 * Math.pow(random(), 2.117))
    const x = Math.sin(a) * r,
      z = -Math.cos(a) * r
    if (!safe(x, z)) continue
    const w = (0.014 + random() ** 4 * 0.414) * (r > 3.56 ? 1 : 0.387)
    const dry = sources.every((p) => Math.abs(x - p.x) > 0.28 + w || Math.abs(z - p.z) > 0.28 + w)
    if (dry) chipSeed(k, x, z, w)
    const h = w * (0.287 + 0.492 * random())
    temp.scale.set(w, h, w * (0.56 + 0.947 * random()))
    temp.position.set(x, h * 0.162 - 0.002, z)
    temp.rotation.set(random() * 0.42, random() * tau, random() * 0.39)
    temp.updateMatrix()
    const batch = batches[j % 3]
    const strength = 0.321 + random() * 0.819
    // Keep the random sequence independent of which drops can fall.
    if (!dry) continue
    tint.setRGB(strength, strength, strength * 0.932)
    batch.setColorAt(batch.count, tint)
    batch.setMatrixAt(batch.count++, temp.matrix)
  }
  // Cool light beyond a bend gives a passage depth. It carries no puzzle
  // information. Maze rooms all share the same color and source strength.
  const accent = maze ? 0x91b7c8 : burned ? 0xee6633 : wet ? 0x9cdce9 : 0x9fc3e5
  const passage = Array.from(exits)
  const limit = Math.min(maze ? 3 : 2, passage.length)
  for (let j = 0; j < limit; j++) {
    const a = (passage[j] * tau) / 8
    localLight(scene, Math.sin(a) * 7.358, 1.372, -Math.cos(a) * 7.358, accent, maze ? 8.63 : 10.586, 6.54)
  }
  if (maze) {
    if (s.here === 218) localLight(scene, -0.836, 1.487, -0.927, 0x9bd2fb, 3.911, 4.281)
    const a = (s.here * 2.39) % tau
    localLight(scene, Math.sin(a) * 3.759, 2.879, -Math.cos(a) * 3.759, 0x8fa6c6, 4.33, 7.8)
  }
}
