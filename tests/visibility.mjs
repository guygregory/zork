import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { instanceVisibility, windPatches } from '../src/visibility.ts'

function set() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(58, 1.6, 0.1, 13)
  const points = [
    [0, 0, -8],
    [-19, 1, 0],
    [0, 0, 6],
    [0, 0, -17],
    [7, 1, 0.03],
    [-3, 0, -6],
    [1, 8, -9],
    [3, 0, -14],
  ]
  const group = new T.Group()
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(0.387, 29, 18),
    new T.MeshBasicMaterial(),
    points.length,
  )
  mesh.castShadow = true
  mesh.userData.fixedInstances = true
  points.forEach(([x, y, z], i) => mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, z)))
  mesh.computeBoundingSphere()
  const full = mesh.instanceMatrix.array
  const original = full.slice()
  group.add(mesh)
  scene.add(group)
  const render = (cameraDraw = false) => {
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    scene.onBeforeRender({ shadowMap: { enabled: true, autoUpdate: true } }, scene, camera)
    if (cameraDraw) mesh.onBeforeRender()
    const ids = []
    for (let i = 0; i < mesh.count; i++) {
      const m = new T.Matrix4()
      mesh.getMatrixAt(i, m)
      const n = points.findIndex(
        ([x, y, z]) =>
          Math.abs(m.elements[12] - x) < 0.001 &&
          Math.abs(m.elements[13] - y) < 0.001 &&
          Math.abs(m.elements[14] - z) < 0.001,
      )
      assert.notEqual(n, -1)
      if (mesh.instanceColor) assert.equal(mesh.instanceColor.getX(i), n + 0.5)
      ids.push(n)
    }
    scene.onAfterRender()
    assert.equal(mesh.count, points.length)
    assert.equal(mesh.instanceMatrix.array, full)
    assert.deepEqual(full, original)
    return ids
  }
  return { scene, camera, group, mesh, render }
}
test('individual instances follow the current lens, including a rotated parent and a second camera pass', () => {
  const { scene, camera, group, mesh, render } = set()
  instanceVisibility(scene)
  assert.deepEqual(render(), [0, 5])
  const version = mesh.instanceMatrix.version
  assert.deepEqual(render(), [0, 5])
  assert.equal(version, mesh.instanceMatrix.version)
  camera.rotation.y = Math.PI
  assert.deepEqual(render(), [2])
  group.rotation.y = Math.PI
  assert.deepEqual(render(), [0, 5])
  group.position.y = 40
  assert.deepEqual(render(), [])
  group.position.y = 0
  assert.deepEqual(render(), [0, 5])
})
test('off-camera casters remain available while a shadow is being redrawn', () => {
  const { scene, mesh, render } = set()
  for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, new T.Color(i + 0.5, i + 0.25, i + 0.125))
  const original = mesh.instanceColor.array
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  sun.position.set(0, 10, 6)
  sun.target.position.set(0, 0, 6)
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target)
  instanceVisibility(scene)
  assert.deepEqual(render(), [0, 5, 2])
  assert.deepEqual(render(true), [0, 5])
  assert.equal(mesh.instanceColor.array, original)
  assert.equal(mesh.instanceMatrix.version, mesh.instanceColor.version)
  sun.shadow.needsUpdate = false
  assert.deepEqual(render(), [0, 5])
})
test('nested standing mirror draws never reuse a partially filtered list', () => {
  const { scene, render } = set()
  scene.add(Object.assign(new T.Object3D(), { isReflector: true }))
  instanceVisibility(scene)
  assert.deepEqual(render(), [0, 1, 2, 3, 4, 5, 6, 7])
})

function planted(leaf = false) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 14)
  const parent = new T.Group()
  const geometry = new T.BufferGeometry()
  const vertices = []
  const indices = []
  const ends = []
  // Mixed length tufts, including one just beyond the right edge that can
  // bend into view. The first and third tuft deliberately share a cell.
  for (const [x, z, length] of [
    [0.1, -5, 2],
    [0, 6, 3],
    [0.1, -5, 1],
    [3.266, -5, 1],
    [-18, -6, 2],
  ]) {
    for (let i = 0; i < length; i++) {
      const start = vertices.length / 3
      const u = x + 0.03 * i
      vertices.push(u, 0, z, u + 0.025, 0, z, u, 1, z)
      indices.push(start, start + 1, start + 2)
    }
    ends.push(indices.length)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  if (leaf)
    geometry.setAttribute(
      'flexibility',
      new T.Float32BufferAttribute(
        vertices.map(() => 1),
        1,
      ),
    )
  geometry.setIndex(leaf ? new T.Uint32BufferAttribute(indices, 1) : indices)
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial())
  mesh.castShadow = leaf
  const original = geometry.index.array
  windPatches(mesh, leaf ? 3 : ends)
  parent.add(mesh)
  scene.add(parent)
  function render(cameraDraw = false) {
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    scene.onBeforeRender({ shadowMap: { enabled: true, autoUpdate: true } }, scene, camera)
    if (cameraDraw) mesh.onBeforeRender()
    const count = geometry.drawRange.count
    const live = Array.from(geometry.index.array.slice(0, count))
    scene.onAfterRender()
    assert.equal(geometry.index.array, original)
    assert.deepEqual(Array.from(original), indices)
    assert.deepEqual(geometry.drawRange, { start: 0, count: Infinity })
    return live
  }
  return { scene, camera, parent, geometry, render }
}

test('planted patches retain every wind-swept edge, source order, transforms and dormant triangles', () => {
  const { scene, camera, parent, geometry, render } = planted()
  instanceVisibility(scene)
  const front = [0, 1, 2, 3, 4, 5, 15, 16, 17, 18, 19, 20]
  const behind = [6, 7, 8, 9, 10, 11, 12, 13, 14]
  assert.deepEqual(render(), front)
  const version = geometry.index.version
  assert.deepEqual(render(), front)
  assert.equal(geometry.index.version, version)
  camera.rotation.y = Math.PI
  assert.deepEqual(render(), behind)
  assert.deepEqual(geometry.index.updateRanges, [{ start: 0, count: 9 }])
  parent.position.x = 40
  assert.deepEqual(render(), [])
  parent.position.x = 0
  assert.deepEqual(render(), behind)
  parent.rotation.y = Math.PI
  assert.deepEqual(render(), front)
  // Build another scene's visibility list for a retained garden.
  instanceVisibility(scene)
  assert.deepEqual(render(), front)
})
test('cutout crowns outside the lens remain in a refreshed sun shadow', () => {
  const { scene, geometry, render } = planted(true)
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  sun.position.set(0, 12, 6)
  sun.target.position.set(0, 0, 6)
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target)
  instanceVisibility(scene)
  assert.deepEqual(render(), [0, 1, 2, 3, 4, 5, 15, 16, 17, 6, 7, 8, 9, 10, 11, 12, 13, 14])
  assert.deepEqual(render(true), [0, 1, 2, 3, 4, 5, 15, 16, 17])
  sun.shadow.needsUpdate = false
  assert.deepEqual(render(), [0, 1, 2, 3, 4, 5, 15, 16, 17])
  assert.ok(geometry.index.array instanceof Uint32Array)
})

test('cliff tiles preserve real winding, missing cells and the warped rim of a waterfall', () => {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-0.45, 0.45, 0.65, -0.65, 0.1, 100)
  const geo = new T.PlaneGeometry(84, 80, 192, 192)
  geo.rotateX(-Math.PI / 2)
  const orig = geo.index.array
  const cells = []
  for (let j = 0; j < orig.length; j += 3) {
    if (j % 151 === 0) continue
    cells.push(orig[j], orig[j + 2], orig[j + 1])
  }
  geo.setIndex(cells)
  const initial = geo.index.array
  const shader = new T.ShaderMaterial({ uniforms: { spill: { value: new T.Vector3(12, -6, 1) } } })
  const river = new T.Mesh(geo, shader)
  river.userData.waterPlane = true
  river.position.set(12, 3, -46)
  scene.add(river)
  instanceVisibility(scene)
  scene.updateMatrixWorld(true)
  const p = geo.attributes.position
  const point = new T.Vector3()
  for (const x of [-41.9, -39, -2, 0, 18, 41]) {
    const bow =
      1.233 * Math.sin(0.329 * x) +
      0.519 * Math.sin(0.826 * x + 1.89) +
      0.231 * Math.sin(1.844 * x) -
      0.00519 * x * x
    const z = -6 + bow
    camera.position.set(12 + x, 22, z)
    camera.rotation.x = -Math.PI / 2
    camera.updateMatrixWorld(true)
    scene.onBeforeRender({ shadowMap: { enabled: false } }, scene, camera)
    river.onBeforeRender()
    const active = geo.index.array.subarray(0, geo.drawRange.count)
    assert.ok(active.length < initial.length * 0.08 && active.length > 0)
    const ids = new Set(active)
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i)
      const v = point.x
      if (Math.abs(v - x) > 0.45 || point.z < 31.7) continue
      const lift = T.MathUtils.smoothstep(point.z - 40, -8.3, 0)
      const actual =
        point.z -
        46 +
        lift *
          (1.233 * Math.sin(0.329 * v) +
            0.519 * Math.sin(0.826 * v + 1.89) +
            0.231 * Math.sin(1.844 * v) -
            0.00519 * v * v)
      if (Math.abs(z - actual) < 0.65) assert.ok(ids.has(i), 'lost rim vertex ' + i)
    }
    let j = 0
    for (let i = 0; i < active.length; i += 3) {
      while (j < cells.length && (cells[j] !== active[i] || cells[j + 1] !== active[i + 1])) j += 3
      assert.ok(j < cells.length && cells[j + 2] === active[i + 2])
      j += 3
    }
    scene.onAfterRender()
    assert.equal(geo.index.array, initial)
    assert.equal(geo.drawRange.count, Infinity)
  }
})

test('shared terrain and deformable grids are excluded from index filtering', () => {
  const camera = new T.PerspectiveCamera()
  const scene = new T.Scene()
  const shared = new T.PlaneGeometry(40, 40, 56, 56)
  const flex = shared.clone()
  flex.morphAttributes.position = [flex.attributes.position.clone()]
  const material = new T.MeshStandardMaterial()
  for (const g of [shared, flex, shared]) {
    const m = new T.Mesh(g, material)
    m.position.z = -2
    scene.add(m)
  }
  instanceVisibility(scene)
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  scene.onBeforeRender({ shadowMap: { enabled: false } }, scene, camera)
  for (const mesh of scene.children) {
    mesh.onBeforeRender()
    assert.equal(mesh.geometry.drawRange.count, Infinity)
    assert.equal(mesh.geometry.index.version, 0)
  }
})
