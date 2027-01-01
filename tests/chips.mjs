import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { chipFloor, chipSeed, debris } from '../src/chips.ts'
import { stockroom } from '../src/visit.ts'

const holes = [
  { x: 0.46, z: -2, r: 0.491 },
  { x: -0.371, z: 0.51, width: 0.658, length: 1.462, angle: Math.PI / 4 },
]
function make(stock = stockroom()) {
  const scene = new T.Scene()
  const k = { scene, stock, lightField: { room: 93 } }
  chipFloor(k, 'coal', -0.021, holes)
  for (let j = 0; j < 51; j++) {
    const a = Math.sin(j * 1.123) * 0.37
    for (let i = 0; i < 7; i++) chipSeed(k, i - 3 + a, j * 0.243 - 6, 0.273)
  }
  const draw = debris(k)
  const chips = scene.getObjectByName('Stone chips')
  return { scene, stock, chips, draw }
}
function view(fov = 65) {
  const cam = new T.PerspectiveCamera(fov, 1.66, 0.035, 180)
  cam.position.set(0.1, 1.57, 2)
  cam.rotation.x = -0.562
  return cam
}
function record(chips) {
  return [
    chips.count,
    chips.instanceMatrix.array.slice(0, chips.count * 16),
    chips.instanceColor.array.slice(0, chips.count * 3),
  ]
}
test('chip visibility follows projected size, preserves colour and survives restoration', () => {
  const { scene, stock, chips, draw } = make()
  const camera = view()
  draw(camera, 900)
  const normal = record(chips)
  assert.ok(normal[0] > 0 && normal[0] < scene.userData.flakes)
  const version = chips.instanceMatrix.version
  draw(camera, 900)
  assert.equal(chips.instanceMatrix.version, version)
  assert.equal(chips.instanceColor.version, version)
  draw(camera, 150)
  assert.ok(chips.count > 0 && chips.count < normal[0])
  camera.rotation.y = Math.PI
  draw(camera, 900)
  assert.notEqual(chips.count, normal[0])
  camera.rotation.y = 0
  draw(camera, 900)
  assert.deepEqual(record(chips), normal)
  stock.release()
  const revisit = make(stock)
  revisit.draw(camera, 900)
  assert.equal(revisit.chips.geometry, chips.geometry)
  assert.equal(revisit.scene.userData.contact, scene.userData.contact)
  assert.deepEqual(record(revisit.chips), normal)
  const fresh = make()
  fresh.draw(camera, 900)
  assert.deepEqual(record(fresh.chips), normal)
  assert.equal(chips.castShadow, false)
  assert.equal(chips.receiveShadow, true)
  assert.ok(chips.userData.skipMirror && chips.userData.noBake)
})
test('chips stay grounded around a circular shaft and a rotated stair opening', () => {
  const { scene, chips, draw } = make()
  const camera = view(72)
  camera.position.set(0, 14, 0)
  camera.rotation.x = -Math.PI * 0.5
  draw(camera, 40000)
  assert.ok(chips.count > 12000)
  assert.equal(chips.count, scene.userData.flakes)
  assert.ok(scene.userData.contact.image.data.some((v) => v > 43))
  const m = new T.Matrix4()
  for (let i = 0; i < chips.count; i++) {
    chips.getMatrixAt(i, m)
    const [x, y, z] = m.elements.slice(12, 15)
    assert.ok(Math.abs(y + 0.021) < 1e-7)
    assert.ok(Math.hypot(x - 0.46, z + 2) > 0.491)
    const u = x + 0.371,
      v = z - 0.51
    assert.ok(Math.abs(u - v) * Math.SQRT1_2 > 0.329 || Math.abs(u + v) * Math.SQRT1_2 > 0.731)
    assert.ok(m.determinant() > 0)
  }
  camera.rotation.x = Math.PI * 0.5
  draw(camera, 900)
  assert.equal(chips.count, 0)
})
