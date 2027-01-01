import { shelves, shelving, bindings } from '../src/bindings.ts'
import { wrapSurface } from '../src/wrapped.ts'
import { voussoir } from '../src/voussoir.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { batch } from '../src/batch.ts'
import { stockroom, reuse } from '../src/visit.ts'

// Compare the one-pass writer with a slow but simple copy/transform/merge.
// Use different meshes, including non-uniform scales, extra vertex channels
// and a rotated parent, to exercise offsets and the normal transformation.
function assembly(scene, material, parts) {
  const owner = new T.Group()
  owner.position.set(4, -2, 7)
  owner.rotation.set(0.099, 2.03, -0.039)
  owner.scale.set(1.1, 1.2, 0.72)
  owner.userData.id = 109
  scene.add(owner)
  const arms = parts.map((geo, i) => {
    const parent = new T.Group()
    parent.rotation.set(0.21 * i, 0.27 * (3 - i), 0.1)
    parent.position.set(0.3, i * 0.391, 0.41)
    owner.add(parent)
    const m = new T.Mesh(geo, material)
    m.position.set(i * 0.333, -0.48, 0.62)
    m.scale.set(0.41 + i * 0.38, 1.3, 0.52)
    m.rotation.z = 0.53
    m.castShadow = true
    m.userData.noBake = true
    parent.add(m)
    return m
  })
  return { owner, arms }
}
const primitives = () => [
  new T.BoxGeometry(),
  new T.CylinderGeometry(0.1, 0.14, 0.7, 13),
  new T.RingGeometry(0.5, 1, 11),
]
for (const indexed of [true, false]) {
  test('Joined trim matches transformed vertices and indices, indexed = ' + indexed, () => {
    const scene = new T.Scene()
    scene.position.set(8, 8, -1)
    const parts = primitives().map((g, i) => {
      if (!indexed) g = g.toNonIndexed()
      const data = new Float32Array(g.attributes.position.count * 3)
      for (let n = 0; n < data.length; n++) data[n] = ((n + i) % 19) / 19
      g.setAttribute('color', new T.BufferAttribute(data, 3))
      return g
    })
    const { owner, arms } = assembly(scene, new T.MeshStandardMaterial(), parts)
    scene.updateMatrixWorld()
    const local = owner.matrixWorld.clone().invert()
    const transformed = arms.map((m) =>
      m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(local, m.matrixWorld)),
    )
    const reference = mergeGeometries(transformed)
    batch(scene, [])
    const result = owner.children.find((m) => m.isMesh)
    assert.ok(result?.castShadow && result.userData.noBake)
    assert.ok(arms.every((m) => !m.parent))
    const g = result.geometry
    assert.deepEqual(g.index?.array, reference.index?.array)
    assert.deepEqual(Object.keys(g.attributes), Object.keys(reference.attributes))
    for (const [key, a] of Object.entries(reference.attributes))
      assert.deepEqual(g.attributes[key].array, a.array)
  })
}
test('Joints do not share instances or lose their local transforms', () => {
  const scene = new T.Scene(),
    material = new T.MeshBasicMaterial()
  const g = new T.SphereGeometry()
  const joints = [0, 1].map((i) => {
    const a = assembly(scene, material, Array(4).fill(g))
    a.owner.position.x += 3 * i
    return a
  })
  scene.updateMatrixWorld()
  batch(scene, [])
  for (const { owner, arms } of joints) {
    const instances = owner.children.filter((m) => m.isInstancedMesh)
    assert.equal(instances.length, 1)
    const [mesh] = instances
    assert.equal(mesh.count, 4)
    assert.ok(mesh.userData.fixedInstances)
    const matrix = new T.Matrix4()
    arms.forEach((arm, i) => {
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(owner.matrixWorld)
      assert.ok(matrix.elements.every((v, j) => Math.abs(arm.matrixWorld.elements[j] - v) < 1e-6))
    })
  }
})
test('Packed, interleaved and morph targets remain in their original format', () => {
  for (const setup of [
    (g) =>
      g.setAttribute(
        'color',
        new T.BufferAttribute(new Uint8Array(g.attributes.position.count * 3), 3, true),
      ),
    (g) =>
      g.setAttribute(
        'color',
        new T.InterleavedBufferAttribute(
          new T.InterleavedBuffer(new Float32Array(g.attributes.position.count * 5), 5),
          3,
          2,
        ),
      ),
    (g) => {
      g.morphAttributes.position = [g.attributes.position.clone()]
    },
  ]) {
    const scene = new T.Scene()
    const parts = primitives()
    parts.forEach(setup)
    const { arms } = assembly(scene, new T.MeshStandardMaterial(), parts)
    batch(scene, [])
    assert.ok(arms.every((m, i) => m.parent && m.geometry === parts[i]))
  }
})
test('Large numbers of independent stones retain indices above 65535', () => {
  const scene = new T.Scene()
  const parts = Array.from({ length: 30 }, () => new T.PlaneGeometry(1, 1, 50, 50))
  const { owner } = assembly(scene, new T.MeshStandardMaterial(), parts)
  batch(scene, [])
  const mesh = owner.children.find((m) => m.isMesh)
  assert.ok(mesh.geometry.index.array instanceof Uint32Array)
  const last = parts.at(-1).index.array.at(-1) + (parts.length - 1) * 51 * 51
  assert.equal(mesh.geometry.index.array.at(-1), last)
})

test('A visit retains constructed resources across actions and releases them on departure', () => {
  const stock = stockroom(),
    kit = { stock }
  let prepared = 0,
    freed = 0
  const factory = () => {
    prepared++
    const surface = new T.Texture()
    surface.addEventListener('dispose', () => freed++)
    return surface
  }
  const first = reuse(kit, 'blue', factory)
  assert.equal(reuse(kit, 'blue', factory), first)
  assert.equal(prepared, 1)
  assert.equal(stock.has(first), true)
  const second = reuse(kit, 'red', factory)
  assert.notEqual(second, first)
  // GPU loss drops device handles but preserves the original CPU data.
  stock.release()
  assert.equal(freed, 2)
  assert.equal(reuse(kit, 'red', factory), second)
  assert.equal(prepared, 2)
  stock.clear()
  assert.equal(freed, 4)
  assert.equal(stock.has(first), false)
  assert.notEqual(reuse(kit, 'blue', factory), first)
  assert.equal(prepared, 3)
  assert.notEqual(reuse({}, 'blue', factory), reuse({}, 'blue', factory))
  assert.equal(prepared, 5)
})

test('Unselectable contents remain separate from permanent scenery during a lighting export', () => {
  const scene = new T.Scene()
  const table = new T.Group(),
    food = new T.Group(),
    hidden = new T.Group()
  scene.add(table)
  table.add(food, hidden)
  table.userData.id = 169
  food.userData.transient = true
  hidden.visible = false
  const geo = new T.BoxGeometry(),
    m = new T.MeshStandardMaterial()
  for (const root of [food, hidden, table]) for (let i = 0; i < 4; i++) root.add(new T.Mesh(geo, m))
  batch(scene, [])
  for (const root of [food, hidden, table]) {
    const item = root.children.find((o) => o.isInstancedMesh)
    assert.equal(item?.count, 4)
  }
  const baked = []
  function visit(node) {
    if (!node.visible || node.userData.transient) return
    if (node.isMesh) baked.push(node.count)
    for (const child of node.children) visit(child)
  }
  visit(scene)
  assert.deepEqual(baked, [4])
})

test('wrapped tube and cliff rims share normals without dragging the UVs across the seam', () => {
  const nx = 37,
    ny = 15,
    step = nx + 1
  for (const tube of [true, false]) {
    const geo = new T.PlaneGeometry(1, 1, nx, ny)
    const { uv, position } = geo.attributes
    const indices = geo.index,
      original = indices.array.slice(),
      tex = uv.array.slice()
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const a = (i / nx) * Math.PI * 2,
          t = (j / ny) * Math.PI * 2
        const r = tube ? 3 + 0.741 * Math.cos(t) : 2.6 + 0.419 * Math.sin(3 * a + 0.2 * t)
        position.setXYZ(
          j * step + i,
          r * Math.cos(a) + (i === nx ? 0.001 : 0),
          tube ? 0.741 * Math.sin(t) : t,
          r * Math.sin(a),
        )
      }
    wrapSurface(geo, tube)
    assert.equal(geo.index, indices)
    assert.deepEqual(geo.index.array, original)
    assert.deepEqual(uv.array, tex)
    const at = (attr, i) => new T.Vector3().fromBufferAttribute(attr, i)
    for (const attr of [position, geo.attributes.normal]) {
      for (let j = 0; j <= ny; j++) assert.deepEqual(at(attr, j * step), at(attr, j * step + nx))
      for (let i = 0; i <= nx; i++) {
        const distance = at(attr, i).distanceTo(at(attr, i + ny * step))
        if (tube) assert.equal(distance, 0)
        else if (attr === position) assert.ok(distance > 6)
      }
    }
    for (let i = 0; i < position.count; i++)
      assert.ok(Math.abs(at(geo.attributes.normal, i).length() - 1) < 1e-6)
  }
})

test('both bookcases keep every volume on its shelf, with room for leaning spines', () => {
  const titles = shelves.flat()
  assert.equal(new Set(titles).size, titles.length)
  assert.ok(titles.every((s) => s.split('|').length <= 3))
  const covered = new Set()
  for (const side of [-1, 1]) {
    const books = shelving(side)
    for (let tier = 0; tier < 6; tier++) {
      const run = books.filter((b) => b.tier === tier)
      assert.deepEqual(
        run.map((b) => titles[b.label]),
        shelves[(side < 0 ? 0 : 6) + tier],
      )
      for (const b of run) covered.add(b.label)
    }
    assert.deepEqual(books, shelving(side))
    assert.ok(books.length >= 100)
    let limit = -1.005,
      tier = -1
    for (const b of books) {
      if (tier !== b.tier) {
        limit = -1.005
        tier = b.tier
      }
      const half = b.width * 0.5 * Math.cos(b.roll)
      const rise = b.width * 0.5 * Math.abs(Math.sin(b.roll))
      const deck = 0.187 + tier * 0.445
      assert.ok(Math.abs(b.y - rise - deck) < 1e-7)
      assert.ok(b.y + rise + b.height * Math.cos(b.roll) < deck + 0.387)
      assert.ok(b.x - half > limit)
      limit = b.x + half - b.height * Math.sin(b.roll)
      assert.ok(limit < 1.005)
    }
    assert.equal(tier, 5)
    const g = bindings(books)
    const { position, tooling, normal } = g.attributes
    const triangle = new T.Triangle()
    const face = new T.Vector3(),
      n = new T.Vector3()
    for (let i = 0; i < g.index.count; i += 3) {
      const a = g.index.getX(i),
        b = g.index.getX(i + 1),
        c = g.index.getX(i + 2)
      triangle.setFromAttributeAndIndices(position, a, b, c)
      triangle.getNormal(face)
      assert.ok(triangle.getArea() > 1e-9)
      const u = Math.floor(tooling.getX(a) * 12),
        v = Math.floor(tooling.getY(a) * 4)
      const id = Math.floor(tooling.getZ(a) * 16),
        row = tooling.getW(a)
      assert.ok(u >= 0 && u < 12 && v === 3 && id < 16 && id >= 0 && row < 0.78 && row > 0)
      let orientation = 0
      for (const index of [a, b, c]) {
        assert.equal(Math.floor(tooling.getX(index) * 12), u)
        assert.equal(Math.floor(tooling.getZ(index) * 16), id)
        assert.equal(tooling.getW(index), row)
        assert.equal(Math.floor(tooling.getY(index) * 4), v)
        orientation += face.dot(n.fromBufferAttribute(normal, index))
      }
      assert.ok(orientation > 0)
    }
  }
  assert.equal(covered.size, titles.length)
})

test('dome stones meet on radial planes with perpendicular normals', () => {
  const radius = 5.809 * Math.sin(0.327) + 0.106
  const block = voussoir(radius, 32)
  const { position, normal } = block.attributes
  let inner = 0,
    outer = 0
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    const angle = Math.atan2(x, radius + z)
    assert.ok(Math.abs(angle) <= Math.PI / 32 + 1e-6)
    n.fromBufferAttribute(normal, i)
    assert.ok(Math.abs(n.length() - 1) < 1e-5)
    if (Math.abs(Math.abs(angle) - Math.PI / 32) < 1e-6) {
      if (z < 0) inner++
      if (z > 0) outer++
      assert.ok(Math.abs(n.x * Math.sin(angle) + n.z * Math.cos(angle)) < 1e-5)
    }
  }
  assert.ok(inner && outer)
  block.dispose()
})
