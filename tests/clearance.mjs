import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { headroom } from '../src/clearance.ts'

function ledge(parent, geo, x, y, z, w, h, d) {
  const m = new T.Mesh(geo)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  geo.userData.ledge = true
  parent.add(m)
  return m
}

test('hip and eye clearances follow the actual rotated ledge, not its rectangular bounds', () => {
  const scene = new T.Scene()
  const geometry = new T.BoxGeometry(1, 1, 1)
  const group = new T.Group()
  scene.add(group)
  group.position.set(1, 0, 2)
  group.rotation.y = Math.PI * 0.25
  const shelf = ledge(group, geometry, 0, 1.562, 0, 3, 0.091, 0.081)
  const initial = geometry.index.array.slice()
  const clear = headroom(scene)
  assert.ok(clear)
  assert.equal(clear(1, 2), false)
  assert.equal(clear(2, 1), false)
  assert.equal(clear(2, 3), true)
  assert.equal(clear(1.171, 2.171), false)
  assert.equal(clear(1.206, 2.206), true)
  shelf.removeFromParent()
  assert.equal(clear(2, 1), false)
  assert.deepEqual(geometry.index.array, initial)
})

test('the sweep follows the local ground, including a negative height', () => {
  const scene = new T.Scene()
  scene.userData.ground = (x) => x * 0.5
  const geo = new T.BoxGeometry()
  ledge(scene, geo, -4, -0.94, 0.82, 0.34, 0.07, 2.81)
  ledge(scene, geo, -4, -1.812, 4, 0.22, 0.14, 1.732)
  ledge(scene, geo, 4, 1.68, 0.73, 1.63, 0.432, 1.92)
  ledge(scene, geo, 4, 3.575, 2.53, 0.196, 0.26, 1.271)
  const clear = headroom(scene)
  assert.equal(clear(-4, 0.82), false)
  assert.equal(clear(-4, 4), true)
  assert.equal(clear(4, 0), true)
  assert.equal(clear(4, 2.53), false)
  assert.equal(clear(0, 0), true)
})

test('only static stone and specified scanned faces contribute', () => {
  const scene = new T.Scene()
  const piece = new T.Mesh(new T.BoxGeometry(0.147, 0.214, 1.786))
  piece.position.set(0, 1.327, 0)
  piece.userData.asset = 'fern_02'
  scene.add(piece)
  assert.equal(headroom(scene), null)
  piece.userData.asset = 'namaqualand_cliff_01'
  assert.equal(headroom(scene)(0, 0), false)
})

test('a rotated masonry pier is solid even at its centre, independently of shared trim', () => {
  const scene = new T.Scene()
  const geometry = new T.BoxGeometry()
  const parent = new T.Group()
  parent.rotation.y = 0.738
  parent.position.set(1, 0, 3)
  scene.add(parent)
  const stone = new T.Mesh(geometry)
  stone.userData.solidBox = true
  stone.scale.set(1.119, 4.916, 1.816)
  stone.position.y = 2.171
  const echo = stone.clone()
  echo.userData = {}
  echo.position.x = 3
  parent.add(stone, echo)
  const walk = headroom(scene)
  const clear = (x, z) => {
    const p = parent.localToWorld(new T.Vector3(x, 1, z))
    return walk(p.x, p.z)
  }
  assert.equal(clear(0, 0), false)
  assert.equal(clear(0.762, 0), false)
  assert.equal(clear(0.781, 0), true)
  assert.equal(clear(0.73, 1.079), true)
  assert.equal(clear(3, 0), true)
  assert.equal(clear(3.59, 0), true)
})

import { balconyView } from '../src/lean.ts'

test('looking over the gallery changes the sightline while saves and collision retain the same feet', () => {
  const eye = new T.PerspectiveCamera(65, 1.6, 0.035, 180)
  const stance = balconyView(eye)
  eye.position.set(-0.203, 1.606, 3.666)
  eye.rotation.set(-0.782, -0.12, 0, 'YXZ')
  const saved = stance.pose()
  stance.look()
  const first = eye.position.clone()
  assert.ok(first.z < 3.291 && first.z > 3.18)
  for (let i = 0; i < 400; i++) stance.look()
  assert.deepEqual(eye.position, first)
  assert.deepEqual(stance.pose(), saved)
  stance.stand()
  assert.equal(eye.position.x, saved[0])
  assert.equal(eye.position.z, saved[1])
  eye.position.y = 1
  stance.look()
  assert.equal(eye.position.z, saved[1])
  eye.position.y = 1.6
  eye.rotation.y = Math.PI
  stance.look()
  assert.equal(eye.position.z, saved[1])
  eye.rotation.y = 0
  eye.position.z = 4.71
  stance.look()
  assert.equal(eye.position.z, 4.71)
})
