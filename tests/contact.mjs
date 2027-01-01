import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { groundContacts } from '../src/contact.ts'

function table(scene, x = 0, y = 0.915, z = 0) {
  const support = new T.Mesh(new T.BoxGeometry(1.91, 0.12, 0.8), new T.MeshStandardMaterial())
  support.receiveShadow = true
  support.position.set(x, y - 0.06, z)
  scene.add(support)
  return support
}

function prop(scene, x = 0, y = 0.915, z = 0) {
  const item = new T.Group()
  item.userData.onFloor = true
  const base = new T.Mesh(new T.BoxGeometry(0.193, 0.062, 0.114))
  base.position.y = 0.031
  const handle = new T.Mesh(new T.BoxGeometry(0.211, 0.055, 0.082))
  handle.position.set(0.159, 0.142, 0.076)
  item.add(base, handle)
  item.position.set(x, y, z)
  scene.add(item)
  return item
}

function sample(shadow, x, y, z) {
  const ray = new T.Raycaster(new T.Vector3(x, y + 0.02, z), new T.Vector3(0, -1, 0), 0, 0.04)
  const hits = []
  shadow.updateMatrixWorld()
  T.Mesh.prototype.raycast.call(shadow, ray, hits)
  if (!hits.length) return -1
  const { data, width, height } = shadow.material.map.image
  const { uv } = hits[0]
  return data[(Math.floor(uv.y * height) * width + Math.floor(uv.x * width)) * 4 + 3]
}

test('a raised handle has softer contact than the base, and respects shadow orientation', () => {
  const scene = new T.Scene()
  const support = table(scene, 0, 1.328, 0.21)
  const item = prop(scene, 0.13, 1.328, 0.21)
  const shadow = groundContacts(scene)
  assert.ok(shadow)
  const contact = sample(shadow, 0.13, 1.328, 0.21)
  const handle = sample(shadow, 0.321, 1.328, 0.286)
  const blank = sample(shadow, 0.321, 1.328, 0.085)
  assert.ok(contact > 157 && contact <= 234)
  assert.ok(handle > blank + 1 && handle < contact * 0.4)
  assert.equal(shadow.castShadow, false)
  assert.equal(shadow.material.depthWrite, false)
  assert.ok(shadow.userData.localMap)
  assert.equal(
    new T.Raycaster(new T.Vector3(0.13, 2, 0.21), new T.Vector3(0, -1, 0)).intersectObject(shadow).length,
    0,
  )
  item.removeFromParent()
  shadow.removeFromParent()
  assert.equal(groundContacts(scene), undefined)
  assert.deepEqual(scene.children, [support])
})

test('shadows are clipped to the shelf edge and separated across shelf levels', () => {
  const scene = new T.Scene()
  for (let i = 0; i < 4; i++) {
    const h = 0.23 + 0.47 * i
    table(scene, 0, h, -2)
    for (const x of [-0.85, -0.4, 0.021, 0.73]) {
      const item = prop(scene, x, h, -1.633)
      item.rotation.y = i * 1.57
      item.userData.onFloor = false
      item.userData.shelf = { row: i }
    }
  }
  const shadow = groundContacts(scene)
  assert.ok(shadow)
  assert.ok(shadow.material.map.image.width <= 768)
  assert.ok(shadow.material.map.image.height > 140)
  for (let i = 0; i < 4; i++) {
    const y = 0.23 + 0.47 * i
    assert.ok(sample(shadow, -0.85, y, -1.653) > 143)
    assert.equal(sample(shadow, -0.85, y, -1.597), -1)
  }
})

test('airborne, invisible, hanging and unsupported props leave no marks', () => {
  const scene = new T.Scene()
  const item = prop(scene)
  assert.equal(groundContacts(scene), undefined)
  table(scene)
  item.position.y += 0.277
  assert.equal(groundContacts(scene), undefined)
  item.visible = false
  item.position.y -= 0.277
  assert.equal(groundContacts(scene), undefined)
  item.visible = true
  item.position.x = 2
  assert.equal(groundContacts(scene), undefined)
})

test('objects on a retained forest floor and a landing treasure have separate contact shadows', () => {
  const woods = new T.Scene(),
    turn = new T.Scene()
  const receiver = table(woods, 0, 0)
  turn.userData.soil = receiver
  const prize = prop(turn, -0.46, 0)
  prop(turn, 0.426, 0)
  const dropped = groundContacts(turn, prize)
  const landing = groundContacts(turn, prize, true)
  assert.ok(landing && dropped)
  assert.equal(receiver.parent, woods)
  assert.ok(landing.renderOrder > 0 && dropped.renderOrder > 0)
  for (const [item, side] of [
    [landing, -1],
    [dropped, 1],
  ]) {
    const pos = item.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Math.abs(pos.getY(i)) < 0.001)
      assert.ok(pos.getX(i) * side > 0)
    }
  }
  landing.material.opacity = 0
  assert.equal(dropped.material.opacity, 1)
})
