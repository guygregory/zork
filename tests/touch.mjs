import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflection, pushingForward } from '../src/touch.ts'

const length = ({ x, z }) => Math.hypot(x, z)

test('resting a thumb gives no movement, then small pushes give fine control', () => {
  for (const [x, z] of [
    [0, 0],
    [0, -0.16],
    [0.11, 0.11],
    [-0.12, 0.1],
  ]) {
    assert.deepEqual(deflection(x, z), { x: 0, z: 0 })
  }
  const start = length(deflection(0.161, 0))
  assert.ok(start > 0 && start < 0.002)
  assert.ok(Math.abs(length(deflection(0, 0.58)) - 0.5) < 1e-6)
  assert.deepEqual(deflection(0.07, -1), { x: 0, z: -1 })
  assert.deepEqual(deflection(-1, 0.08), { x: -1, z: 0 })
})

test('stick movement stays bounded outside the pad, including diagonals', () => {
  for (let angle = 0; angle < 360; angle++) {
    const x = Math.sin((angle * Math.PI) / 180),
      z = Math.cos((angle * Math.PI) / 180)
    let previous = 0
    for (const radius of [0.05, 0.2, 0.4, 0.8, 1, 2, 30]) {
      const stick = deflection(x * radius, z * radius)
      const speed = length(stick)
      assert.ok(speed >= previous - 1e-6 && speed <= 1 + 1e-6)
      if (radius >= 1) assert.ok(Math.abs(1 - speed) < 1e-6)
      if (speed) assert.ok((stick.x * x + stick.z * z) / speed > 0.98)
      previous = speed
    }
  }
})

test('only a deliberate forward push can initiate a room crossing', () => {
  for (const [x, z] of [
    [0, 0],
    [0, -0.7],
    [0, 1],
    [-1, 0],
    [1, -0.1],
    [-1, -1],
    [0.3, -1],
  ]) {
    assert.equal(pushingForward(deflection(x, z)), false)
  }
  for (const [x, z] of [
    [0, -0.8],
    [0, -1],
    [0.23, -1],
    [-0.2, -1],
    [0, -10],
  ]) {
    assert.equal(pushingForward(deflection(x, z)), true)
  }
})
