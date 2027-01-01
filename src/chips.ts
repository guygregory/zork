import * as T from 'three'
import type { Kit } from './craft'
import type { Well } from './stonework'

// Large rocks, bricks and broken plaster are part of the scene. Keep their
// footprints as seeds for the fans of much smaller pieces around them.
type Deposit = { x: number; z: number; w: number }
type Finish = 'slate' | 'coal' | 'plaster' | 'limestone' | 'brick'
type Field = { floor: number; finish: Finish; clear: (x: number, z: number) => boolean; anchors: Deposit[] }
const fields = new WeakMap<T.Scene, Field>()
const pigments = {
  slate: [0x68605b, 0x898478, 0x392e29, 0x977f64, 0x746358, 0x574e4a],
  coal: [0x352e29, 0x2b2b29, 0x4c4741, 0x3a312f, 0x867460, 0x1f1e22],
  plaster: [0xb6ac8d, 0x49312c, 0xc8c4b0, 0x8d6846, 0x7c9d8c, 0x393935],
  limestone: [0x736148, 0x544736, 0xbdb29d, 0x675249, 0x6a6454, 0xa58c6a],
  brick: [0x543b2e, 0x904531, 0xb0784d, 0x5a4742, 0x564840, 0x97886f],
}

export function chipFloor(
  k: Kit,
  finish: Finish,
  y: number,
  holes: Well[] = [],
  safe?: (x: number, z: number) => boolean,
) {
  if (!k.stock) return
  const clear = (x: number, z: number) => {
    if (safe && !safe(x, z)) return false
    for (const hole of holes) {
      const u = x - hole.x,
        v = z - hole.z
      if ('r' in hole) {
        if (u * u + v * v < (hole.r + 0.058) ** 2) return false
      } else {
        const c = Math.cos(hole.angle ?? 0),
          s = Math.sin(hole.angle ?? 0)
        if (
          Math.abs(c * u - s * v) < hole.width * 0.5 + 0.058 &&
          Math.abs(s * u + c * v) < hole.length * 0.5 + 0.058
        )
          return false
      }
    }
    return true
  }
  fields.set(k.scene, { floor: y, finish, clear, anchors: [] })
}

export function chipSeed(k: Kit, x: number, z: number, w: number) {
  if (w > 0.054) fields.get(k.scene)?.anchors.push({ x, z, w })
}

const span = 14,
  texels = 1024
type Tile = { box: T.Box3; start: number; end: number }
type Rubble = {
  tiles: Tile[]
  matrix: Float32Array
  tints: Float32Array
  width: Float32Array
  contact: Uint8Array
}
type Chip = [
  x: number,
  z: number,
  length: number,
  width: number,
  height: number,
  yaw: number,
  pigment: number,
]
const layout = new WeakMap<T.BufferGeometry, Rubble>()

// Smallest pieces keep their contribution to ground contact and dust even
// when they project to a fraction of a pixel. Coarse rubble leaves a ring
// of dirt that meets the sharper contact shadows in the depth pass.
function stamp(field: Uint8Array, x: number, z: number, r: number, power: number) {
  const scale = texels / span
  const u = scale * x + texels * 0.5 - 0.5,
    v = scale * z + texels * 0.5 - 0.5
  const radius = Math.max(1.11, r * scale),
    inverse = 1 / (radius * radius)
  for (let j = Math.max(0, Math.ceil(v - radius)); j <= Math.min(texels - 1, v + radius); j++) {
    const dy = (j - v) ** 2
    for (let i = Math.max(0, Math.ceil(u - radius)); i <= Math.min(texels - 1, u + radius); i++) {
      const falloff = 1 - ((i - u) ** 2 + dy) * inverse
      if (falloff <= 0) continue
      const p = j * texels + i
      field[p] += (255 - field[p]) * power * falloff * falloff
    }
  }
}

function breakage(source: Field, seed: number): Rubble {
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const colors = pigments[source.finish].map((c) => new T.Color(c))
  const contact = new Uint8Array(texels * texels)
  const bins = new Map<number, Chip[]>()
  let count = 0
  for (const { x, z, w } of source.anchors) {
    const roll = random() * Math.PI * 2
    const palette = Math.floor(random() * colors.length)
    stamp(contact, x, z, Math.min(0.319, 0.819 * w), 0.621)
    const n = 6 + Math.floor((0.61 + random()) * w * 182)
    for (let j = 0; j < n; j++) {
      const r = w * (0.338 + 1.654 * random() ** 2 + 0.57 * random())
      const f = random()
      const a = roll + (f < 0.63 ? random() * 6.283 : (random() - 0.5) * 0.47)
      const u = x + r * Math.cos(a),
        v = z + r * Math.sin(a)
      if (Math.abs(u) > 6.787 || Math.abs(v) > 6.787 || !source.clear(u, v)) continue
      const length = 0.0042 + (0.013 + 0.144 * w) * random() ** 3.114 * (1.18 - (0.269 * r) / w)
      const width = length * (0.26 + 0.76 * random()),
        height = width * (0.117 + 0.546 * random())
      const yaw = random() * 6.283
      const pigment = random() < 0.67 ? palette : Math.floor(random() * colors.length)
      const key = Math.floor(u * 1.41) + Math.floor(v * 1.41) * 32
      const pieces = bins.get(key) ?? []
      pieces.push([u, v, length, width, height, yaw, pigment])
      bins.set(key, pieces)
      count++
      stamp(contact, u, v, length * 0.879 + 0.005, 0.29 + 0.42 * Math.min(1, length * 32))
    }
  }
  const matrix = new Float32Array(count * 16),
    tints = new Float32Array(count * 3)
  const width = new Float32Array(count),
    tiles: Tile[] = []
  const color = new T.Color()
  const point = new T.Vector3()
  let cursor = 0
  for (const pieces of bins.values()) {
    pieces.sort((a, b) => b[2] - a[2])
    const box = new T.Box3(),
      start = cursor
    for (const [x, z, l, w, h, a, id] of pieces) {
      const c = Math.cos(a),
        s = Math.sin(a)
      const i = 16 * cursor
      matrix[i] = l * c
      matrix[i + 2] = -l * s
      matrix[i + 5] = h
      matrix[i + 8] = w * s
      matrix[i + 10] = w * c
      matrix[i + 12] = x
      matrix[i + 13] = source.floor
      matrix[i + 14] = z
      matrix[i + 15] = 1
      color
        .copy(colors[id])
        .multiplyScalar(0.46 + 0.841 * random())
        .toArray(tints, 3 * cursor)
      width[cursor++] = l
      box.expandByPoint(point.set(x, source.floor, z))
    }
    tiles.push({ box: box.expandByScalar(width[start] * 0.94), start, end: cursor })
  }
  return { tiles, matrix, tints, width, contact }
}

function flake() {
  // Asymmetric cleaved stone. Upper chip faces catch raking light, the
  // fractured edge darkens towards the contact point at floor height.
  const rim = [
    [-0.5, 0.19, -0.084],
    [-0.294, 0.452, 0.391],
    [0.316, 0.385, 0.438],
    [0.487, 0.12, -0.173],
    [-0.046, 0.256, -0.473],
  ]
  const tip = [0.193, 0.974, 0.164],
    foot = [-0.12, -0.511, 0]
  const pos: number[] = [],
    tint: number[] = []
  for (let j = 0; j < rim.length; j++) {
    const a = rim[j],
      b = rim[(j + 1) % rim.length]
    for (const p of [a, b, tip, a, foot, b]) {
      pos.push(...p)
      const v = T.MathUtils.clamp(0.37 + p[1] * 0.926, 0.101, 1.06)
      tint.push(v, v, v)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geometry.computeVertexNormals()
  return geometry
}

// Choose the longest visible prefix of each tile. This is a level-of-detail
// decision for the main camera. These tiny flakes do not get extra depth,
// shadow or reflection draws for every nearby light or pool of water.
export function debris(k: Kit) {
  const source = fields.get(k.scene)
  if (!source || !source.anchors.length || !k.stock) return
  fields.delete(k.scene)
  const geometry = k.stock.keep('stone-chip', () => {
    const g = flake()
    layout.set(g, breakage(source, k.lightField.room * 1103 + 8741))
    return g
  })
  const { width, tiles, matrix, tints, contact } = layout.get(geometry)!
  if (!width.length) return
  const stain = k.stock.keep('stone-chip-contact', () => {
    const t = new T.DataTexture(contact, texels, texels, T.RedFormat)
    t.minFilter = T.LinearMipmapLinearFilter
    t.magFilter = T.LinearFilter
    t.generateMipmaps = t.needsUpdate = true
    return t
  })
  k.scene.userData.contact = stain
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: source.finish === 'coal' ? 0.464 : 0.741,
  })
  const mesh = new T.InstancedMesh(geometry, paint, width.length)
  mesh.name = 'Stone chips'
  mesh.userData.noBake = mesh.userData.skipMirror = true
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(width.length * 3), 3)
  const transform = mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const tint = mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.raycast = () => {}
  k.scene.add(mesh)
  const view = new T.Frustum()
  const projection = new T.Matrix4()
  const last = new Int32Array(tiles.length).fill(-1)
  const point = new T.Vector3()
  k.scene.userData.flakes = width.length
  return (camera: T.PerspectiveCamera, height: number) => {
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const e = camera.matrixWorldInverse.elements
    const pixel = 2.15 / Math.max(1, height * camera.projectionMatrix.elements[5])
    let changed = false
    for (let j = 0; j < tiles.length; j++) {
      const { box, start, end } = tiles[j]
      let stop = start
      if (view.intersectsBox(box)) {
        // Nearest possible axial depth. Using the centre distance would
        // drop large fragments along the edges of wide-angle lenses.
        point.set(
          e[2] > 0 ? box.max.x : box.min.x,
          e[6] > 0 ? box.max.y : box.min.y,
          e[10] > 0 ? box.max.z : box.min.z,
        )
        const mind = -point.applyMatrix4(camera.matrixWorldInverse).z * pixel
        while (stop < end && width[stop] >= mind) stop++
      }
      if (last[j] !== stop) {
        last[j] = stop
        changed = true
      }
    }
    if (!changed) return
    let n = 0
    for (let j = 0; j < tiles.length; j++) {
      const { start } = tiles[j]
      const stop = last[j]
      if (start === stop) continue
      transform.array.set(matrix.subarray(start * 16, stop * 16), n * 16)
      tint.array.set(tints.subarray(start * 3, stop * 3), n * 3)
      n += stop - start
    }
    mesh.count = n
    for (const attr of [transform, tint]) {
      attr.clearUpdateRanges()
      if (n > 0) {
        attr.addUpdateRange(0, n * attr.itemSize)
        attr.needsUpdate = true
      }
    }
  }
}
