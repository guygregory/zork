import * as T from 'three'
import { windPatches } from './visibility'
import { type Kit, seeded } from './craft'
import { breeze } from './breeze'
import { gravel } from './geology'

const tau = 2 * Math.PI
// Old hydrangeas have a collar of broad, pointed leaves beneath a dome
// of fading four-petal flowers. Model a spray as a single flexible mesh.
export function flowerbed(kit: Kit, id: number, border?: { row: T.Group; plants: number[] }) {
  const { scene, random } = seeded(kit, 714 + id)
  const pos: number[] = [],
    rgb: number[] = [],
    index: number[] = [],
    flex: number[] = [],
    ends: number[] = []
  const v = new T.Vector3(),
    base = new T.Vector3(),
    h = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const side = new T.Vector3(),
    axis = new T.Vector3(),
    center = new T.Vector3()
  const shade = new T.Color()
  const petal = [0xfffedc, 0xe6ebc2, 0xe5dcbd, 0xe7daab, 0xffefcb, 0xb7ca9c, 0xd5bcc9, 0xe1d5cf]
  function append(p: T.Vector3, f: number) {
    pos.push(p.x, p.y, p.z)
    rgb.push(shade.r * f, shade.g * f, shade.b * f)
    flex.push(p.y * 0.263)
  }
  function head(x: number, y: number, z: number, w: number) {
    center.set(x, y, z)
    shade.setHex(petal[Math.floor(random() * petal.length)])
    const phase = random() * tau
    const count = 27
    for (let n = 0; n < count; n++) {
      const t = n * 2.39996 + phase
      const u = ((n + 0.5) / count) * 1.38 - 0.377
      const r = Math.sqrt(1 - u * u)
      h.set(Math.cos(t) * r, u, Math.sin(t) * r)
      const radius = w * (0.976 + random() * 0.152)
      const scale = w * (0.293 + 0.131 * random())
      const light = (0.53 + u * 0.364) * (0.69 + 0.42 * random())
      base.copy(center).addScaledVector(h, radius)
      side
        .crossVectors(h, up)
        .normalize()
        .applyAxisAngle(h, 3.451 * n)
      axis.crossVectors(h, side)
      const slot = pos.length / 3
      append(base, light * 0.368)
      for (let j = 0; j < 4; j++) {
        const tip = 0.68 + random() * 0.364
        const a = pos.length / 3
        for (const [along, across, height] of [
          [0.574, -0.47, 0.26],
          [0.67, 0.44, 0.294],
          [1, 0.057, 0.405],
        ]) {
          v.copy(base)
            .addScaledVector(side, along * scale * tip)
            .addScaledVector(axis, across * scale)
            .addScaledVector(h, height * scale)
          append(v, light * (0.573 + along * 0.634))
        }
        index.push(slot, a, a + 1, a, a + 2, a + 1)
        side.copy(axis)
        axis.crossVectors(h, side)
      }
    }
  }
  function leaf(x: number, y: number, z: number, a: number, length: number) {
    const start = pos.length / 3
    const { sin, cos } = Math
    const tip = (random() - 0.526) * length * 0.898
    shade.setHSL(0.193 + random() * 0.091, 0.39 + random() * 0.252, 0.161 + 0.214 * random())
    for (let i = 0; i <= 6; i++) {
      const t = i / 6,
        w = length * 0.31 * sin(t * Math.PI) ** 0.72 * (i % 2 ? 0.787 : 1)
      for (const s of [-1, 0, 1]) {
        v.set(
          x + length * t * sin(a) - w * s * cos(a),
          y + tip * t + 0.144 * length * sin(t * 3.87) + w * (s === 0 ? 0.162 : 0.046),
          z + length * t * cos(a) + w * s * sin(a),
        )
        append(v, (s === 0 ? 1.11 : 0.767) * (0.43 + t * 0.822))
      }
      const p = start + 3 * i
      if (i > 0) for (let j = p; j < p + 2; j++) index.push(j - 3, j, j + 1, j - 3, j + 1, j - 2)
    }
  }
  function cluster(x: number, z: number, H: number) {
    const n = 7 + Math.floor(random() * 5)
    for (let j = 0; j < n; j++) {
      const offset = j * 2.4002
      const t = H * 0.67 * Math.sqrt(j / n)
      const y = H * (0.729 + 0.272 * random()) - 0.566 * t
      const dx = x + Math.cos(offset) * t,
        dz = z + Math.sin(offset) * t
      const size = 0.093 + 0.065 * random()
      if (j % 3 !== 1) head(dx, y + 0.046, dz, size)
      for (let i = 0; i < 7; i++) {
        const u = i / 7
        leaf(
          dx,
          y - size * 0.51 - u * y * 0.39,
          dz,
          i * 2.39996 + offset,
          (0.189 + random() * 0.146) * (0.744 + 0.583 * u),
        )
      }
      ends.push(index.length)
    }
  }
  if (border) {
    for (const [i, x] of border.plants.entries())
      cluster(x, -7.216 + 0.128 * Math.sin(i * 4), i % 2 ? 0.915 : 1.184)
  } else
    for (const d of [-1, 1]) {
      if (id !== 85 || d < 0) {
        cluster(d * 2.614, -4.827, 1.192)
        cluster(d * 3.478, -4.391, 0.738)
        if (id === 64) cluster(d * 1.948, -4.271, 0.68)
      }
      cluster(d * 5.119, -4.331, 0.883)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('flexibility', new T.Float32BufferAttribute(flex, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  breeze(scene, m)
  const hydrangeas = new T.Mesh(g, m)
  windPatches(hydrangeas, ends, 0.648)
  hydrangeas.castShadow = hydrangeas.receiveShadow = true
  const bed = border?.row ?? scene
  bed.add(hydrangeas)
}

export function flints(kit: Kit, id: number, track: (z: number, room: number) => number) {
  const { random, mat, mesh, scene } = seeded(kit, 9191 + id)
  const clay = mat(0x917e65, 'forest_ground_04')
  const flint = mat(0xad9e87, 'forest_ground_04')
  // A few ridges of scree, pressed flat in the worn centre of the path.
  for (let i = 0; i < 29; i++) {
    const cross = i % 3 === 1 || [137, 209, 244].includes(id)
    const d = i % 2 === 0 ? -1 : 1
    const a = random() * 16 - 8
    const edge = random() ** 0.55
    const s = d * (0.16 + 0.977 * edge)
    const width = (0.44 + 0.69 * random()) * (0.38 + 0.715 * edge)
    for (let j = 0; j < 13; j++) {
      const u = a + 1.777 * (random() - 0.5)
      const v = s + 0.41 * (random() - 0.5)
      const x = cross ? u : track(u, id) + v
      const z = cross ? 0.27 * Math.sin(u * 0.617) + v : u
      if (id === 160 && Math.abs(x) < 1.11 && Math.abs(z + 1) < 1.11) continue
      const w = width * (0.033 + 0.199 * random() ** 3)
      const model = mesh(
        scene,
        gravel[i % 3],
        i % 4 ? clay : flint,
        x,
        0.012,
        z,
        w,
        0.433 * w,
        w * (0.618 + random()),
      )
      model.rotation.set(0.2 * random(), tau * random(), random() * 0.134)
      model.castShadow = w > 0.091
      model.userData.noBake = true
    }
  }
}
