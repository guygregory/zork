import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { targeting } from '../src/targeting.ts'

function setup() {
  const scene = new T.Scene()
  const eye = new T.PerspectiveCamera(65, 1, 0.035, 840)
  eye.layers.enable(1)
  const roots = []
  const add = (id, parent = scene) => {
    const root = new T.Group()
    root.userData.id = id
    roots.push(root)
    parent.add(root)
    return root
  }
  const targets = targeting()
  const ray = new T.Raycaster()
  ray.layers.enable(1)
  const pointer = new T.Vector2()
  function compare(x, y) {
    ray.setFromCamera(pointer.set(x, y), eye)
    const hit = ray.intersectObjects(roots, true).find((h) => !h.object.isSprite || h.object.visible)
    let answer = 0
    if (hit && hit.distance <= 14) {
      let object = hit.object
      while (object && !object.userData.id) object = object.parent
      answer = object?.userData.id || 0
    }
    assert.equal(targets.pick(eye, x, y), answer)
    return answer
  }
  function prepare(story) {
    scene.updateMatrixWorld(true)
    eye.updateMatrixWorld(true)
    targets.prepare(roots, story)
  }
  return { eye, scene, add, targets, prepare, compare }
}

test('picking matches the native raycaster for overlapping instance batches and a sliding target', () => {
  const { scene, add, prepare, compare } = setup()
  const shell = add(65)
  shell.position.z = -5
  shell.add(new T.Mesh(new T.BoxGeometry(5, 5, 1)))
  const geometry = new T.SphereGeometry(0.48, 36, 20)
  const indices = geometry.index.array.slice()
  const door = add(121, shell)
  const panel = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), 4)
  panel.rotation.x = 0.07
  panel.scale.set(0.85, 1, 1.09)
  for (let i = 0; i < 4; i++) panel.setMatrixAt(i, new T.Matrix4().makeTranslation(-1.6 + i, 0, 0.88))
  door.add(panel)
  const latch = add(243, door)
  latch.position.set(0, 0, 1.79)
  latch.add(new T.Mesh(geometry))
  prepare()
  assert.ok(geometry.boundsTree)
  assert.deepEqual(geometry.index.array, indices)
  assert.equal(compare(0, 0), 243)
  for (const z of [0, 0.47, 1.2]) {
    latch.position.y = z
    door.rotation.z = 0.47 * z
    scene.updateMatrixWorld()
    for (let i = -6; i <= 6; i++) for (let j = -5; j <= 5; j++) compare(i * 0.103, j * 0.086)
  }
  assert.equal(compare(0, 0), 121)
})

test('transparent targets, empty windows and hidden exit labels keep their distinct behavior', () => {
  const { scene, add, prepare, compare } = setup()
  const window = add(243)
  window.position.z = -6
  const aperture = new T.Mesh(new T.BoxGeometry(1, 2, 0.01))
  aperture.visible = false
  window.add(aperture)
  const glass = new T.Mesh(new T.SphereGeometry(0.27, 24, 16), new T.MeshBasicMaterial({ transparent: true }))
  glass.layers.set(1)
  const globe = add(138)
  globe.position.z = -4
  globe.add(glass)
  const label = new T.Sprite()
  const marker = add('east')
  marker.position.z = -3
  marker.add(label)
  prepare()
  assert.equal(compare(0, 0), 'east')
  label.visible = false
  assert.equal(compare(0, 0), 138)
  globe.position.z = -9
  scene.updateMatrixWorld()
  assert.equal(compare(0, 0), 243)
  globe.position.z = window.position.z = -16
  scene.updateMatrixWorld()
  assert.equal(compare(0, 0), 0)
})

test('a concealed reward becomes selectable on the frame it appears', () => {
  const { add, prepare, eye, targets } = setup()
  const bauble = add(133)
  bauble.add(new T.Mesh(new T.SphereGeometry(0.3)))
  bauble.position.z = -3
  bauble.visible = false
  prepare()
  assert.equal(targets.pick(eye, 0, 0), 0)
  bauble.visible = true
  assert.equal(targets.pick(eye, 0, 0), 133)
})

test('a strand being paid out does not catch the pointer beyond the last visible turn', () => {
  const { scene, add, compare, prepare } = setup()
  const rail = add(57)
  rail.position.z = -6
  rail.add(new T.Mesh(new T.BoxGeometry(12, 3, 0.5)))
  const cord = add(58, scene)
  cord.position.z = -3
  const g = new T.TubeGeometry(
    new T.LineCurve3(new T.Vector3(-2, 0, 0), new T.Vector3(2, 0, 0)),
    168,
    0.148,
    9,
  )
  cord.add(new T.Mesh(g, new T.MeshBasicMaterial()))
  prepare()
  assert.ok(g.boundsTree)
  assert.equal(compare(0.42, 0), 58)
  g.setDrawRange(0, g.index.count / 2)
  assert.equal(compare(-0.42, 0), 58)
  assert.equal(compare(0.42, 0), 57)
  g.setDrawRange(0, 0)
  assert.equal(compare(-0.42, 0), 57)
  g.setDrawRange(0, Infinity)
  assert.equal(compare(0.42, 0), 58)
})

test('the same facade can have different clickable details on different sides of the house', () => {
  const { scene, add, prepare, targets, eye } = setup()
  const house = add(65)
  house.position.z = -4
  const pane = add(213, house)
  pane.add(new T.Mesh(new T.BoxGeometry(1, 1, 0.2)))
  const dam = add(223, scene)
  dam.position.z = -2
  dam.add(new T.Mesh(new T.BoxGeometry(2, 2, 0.1)))
  prepare({ visible: [{ id: 65 }, { id: 213 }], exits: [] })
  assert.equal(targets.pick(eye, 0, 0), 213)
  prepare({ visible: [{ id: 65 }], exits: [] })
  assert.equal(targets.pick(eye, 0, 0), 65)
  prepare({ visible: [], exits: [] })
  assert.equal(targets.pick(eye, 0, 0), 0)
})

test('stairs can take a single vertical exit without a story object', () => {
  const { add, prepare, targets, eye } = setup()
  const steps = add(177)
  steps.position.z = -4
  steps.add(new T.Mesh(new T.BoxGeometry(1, 1, 1)))
  for (const dir of ['down', 'up']) {
    prepare({ visible: [], exits: [{ dir }, { dir: 'west' }] })
    assert.equal(targets.pick(eye, 0, 0), dir)
  }
  const exits = [{ dir: 'up' }, { dir: 'down' }]
  prepare({ visible: [], exits })
  assert.equal(targets.pick(eye, 0, 0), 0)
  prepare({ visible: [{ id: 177 }], exits })
  assert.equal(targets.pick(eye, 0, 0), 177)
})

// A whole group of railing sections can move under a hinge, and one
// batch can be reused by the next scene. Keep the exact per-mesh test
// for the few copies that survive the first pass.
test('large fixed batches follow a moving parent and only test nearby copies', () => {
  const { scene, add, prepare, compare, targets, eye } = setup()
  const mount = add(7)
  mount.position.z = -5
  const g = new T.BoxGeometry(0.235, 0.364, 0.135)
  const bars = new T.InstancedMesh(g, new T.MeshBasicMaterial(), 417)
  bars.userData.fixedInstances = true
  mount.add(bars)
  for (let i = 0; i < bars.count; i++) {
    const q = new T.Matrix4().makeRotationY(i * 0.317)
    q.setPosition(((i % 37) - 18) * 0.367, (Math.floor(i / 37) - 5) * 0.39, (i % 3) * 0.117)
    bars.setMatrixAt(i, q)
  }
  prepare()
  const native = bars.getMatrixAt.bind(bars)
  let tested = 0
  bars.getMatrixAt = (i, m) => {
    tested++
    return native(i, m)
  }
  assert.equal(targets.pick(eye, 0, 0), 7)
  assert.ok(tested < 8, 'Retested ' + tested + ' copies')
  for (const [z, a, u, v] of [
    [-5, 0.371, 0.94, 1.14],
    [-13.98, 0.04, 1.55, 0.39],
    [-8, 1.441, 1.67, 1],
    [0.02, 0.716, 0.7, 1.2],
  ]) {
    mount.scale.set(u, v, 0.86)
    mount.position.z = z
    mount.rotation.y = a
    scene.updateMatrixWorld()
    for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) compare(i * 0.151, j * 0.123)
  }
  // Excavation drops the fixed flag before moving individual instances.
  mount.rotation.y = 0
  mount.position.z = -3
  bars.userData.fixedInstances = false
  for (let i = 0; i < bars.count; i++) bars.setMatrixAt(i, new T.Matrix4().makeTranslation(20, 10, 0))
  bars.setMatrixAt(0, new T.Matrix4().identity())
  bars.computeBoundingSphere()
  scene.updateMatrixWorld()
  assert.equal(compare(0, 0), 7)
})
