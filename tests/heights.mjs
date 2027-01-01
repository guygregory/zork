import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { highRange } from '../src/heightfield.ts'
import { wrapSurface } from '../src/wrapped.ts'

const mountain = (sun, lightweight) => highRange(92, -16, 112.42, 1.846, sun.clone().normalize(), lightweight)
test('the high ridge is continuous in position, slope, snow and shadow in both detail modes', () => {
  for (const light of [true, false]) {
    const mesh = mountain(new T.Vector3(3.4, 7.92, 5.67), light)
    wrapSurface(mesh)
    const { widthSegments: n, heightSegments: h } = mesh.parameters
    const { position, shape, normal } = mesh.attributes
    assert.ok(position.count < 65536)
    let shadow = 0,
      lightCount = 0,
      soft = 0
    const a = new T.Vector3(),
      b = new T.Vector3()
    for (let j = 0; j <= h; j++) {
      const start = j * (n + 1)
      for (const source of [position, shape, normal]) {
        a.fromBufferAttribute(source, start)
        b.fromBufferAttribute(source, start + n)
        assert.deepEqual(a.toArray(), b.toArray())
      }
      for (let i = 0; i < n; i++) {
        const k = start + i
        a.fromBufferAttribute(normal, k)
        assert.ok(Math.abs(a.lengthSq() - 1) < 0.00001)
        assert.ok(shape.getX(k) >= 0 && shape.getX(k) <= 1)
        assert.ok(shape.getY(k) > 0 && shape.getY(k) < 1.6)
        const v = shape.getZ(k)
        assert.ok(v >= 0 && v <= 1)
        if (v === 0) shadow++
        else if (v === 1) lightCount++
        else soft++
      }
    }
    assert.ok(Math.min(shadow, lightCount, soft) > position.count * 0.01)
  }
})

test('moving the sun exchanges the lee and sunlit faces without changing the rock or snow', () => {
  const sky = mountain(new T.Vector3(0, 1, 0), true)
  const east = mountain(new T.Vector3(1, 0.4, 0.2), true)
  const west = mountain(new T.Vector3(-1, 0.4, -0.2), true)
  assert.deepEqual(east.attributes.position.array, west.attributes.position.array)
  const a = east.attributes.shape,
    b = west.attributes.shape
  let changed = 0
  for (let i = 0; i < a.count; i++) {
    assert.equal(sky.attributes.shape.getZ(i), 1)
    assert.equal(a.getX(i), b.getX(i))
    assert.equal(a.getY(i), b.getY(i))
    if (Math.abs(a.getZ(i) - b.getZ(i)) > 0.9) changed++
  }
  assert.ok(changed > a.count * 0.23)
})
