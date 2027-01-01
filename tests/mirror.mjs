import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Quaternion } from 'three'
import { MirrorStep, dressScale } from '../src/mirrorStep.ts'

function verify(boot) {
  // Reconstruct the position from the same local rotations as the model.
  const calf = new Quaternion().multiplyQuaternions(boot.hip, boot.knee)
  const sole = calf.clone().multiply(boot.ankle)
  const position = new Vector3(0, -0.357, 0)
    .applyQuaternion(boot.hip)
    .add(new Vector3(0, -0.381, 0).applyQuaternion(calf))
  assert.ok(boot.target.distanceTo(position) < 1e-7)
  assert.ok(new Vector3(0, 1, 0).applyQuaternion(sole).y > 1 - 1e-7)
  for (const q of [boot.hip, boot.knee, boot.ankle]) assert.ok(Math.abs(1 - q.length()) < 1e-7)
}

test('the reflected boots stay planted during a crouch and carry alternating steps in every direction', () => {
  for (const [dx, dz] of [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
    [0.6, 0.8],
  ]) {
    for (const fps of [30, 60, 90]) {
      for (const v of [2.9, 5.3]) {
        const rig = new MirrorStep()
        const advance = (t, h = 1.6, move = true) =>
          rig.update((t * v * dx) / fps, h, (t * v * dz) / fps, 0, 1 / fps, move)
        const feet = () => rig.boots.map((boot) => [boot.x, boot.z])
        advance(0)
        const home = feet()
        advance(0, 1)
        assert.ok(rig.height < 0.352 && rig.lean > 0.48 && rig.setback < -0.3)
        assert.deepEqual(feet(), home)
        for (const boot of rig.boots) {
          verify(boot)
          assert.ok(new Vector3(0, -0.357, 0).applyQuaternion(boot.hip).z > 0.28)
        }
        const stride = [0, 0]
        for (let n = 1; n <= fps; n++) {
          const before = feet()
          advance(n)
          let stationary = 0
          for (const [i, boot] of rig.boots.entries()) {
            verify(boot)
            if (!boot.lift && boot.x === before[i][0] && boot.z === before[i][1]) stationary++
            if (boot.lift > 0.045) stride[i]++
            const sole = rig.height + (boot.target.y - 0.104) * dressScale
            assert.ok(Math.abs(sole - boot.lift) < 1e-7)
          }
          assert.ok(stationary >= 1, `sliding: ${fps} fps, ${v} m/s, ${n}`)
          assert.ok(rig.height > 0.642 && rig.height < 0.827, `pelvis ${rig.height}`)
        }
        assert.ok(stride.every((n) => n > 0.09 * fps))
        for (let n = 0; n < fps; n++) advance(fps)
        for (const boot of rig.boots) {
          verify(boot)
          assert.ok(!boot.lift && boot.error < 0.085)
        }
      }
    }
  }
})

test('abrupt turns, frame gaps, teleports and reduced motion replant the traveller', () => {
  const rig = new MirrorStep()
  let yaw = 0
  for (let n = 0; n < 240; n++) {
    yaw += 0.093
    rig.update(Math.sin(yaw) * 1.21, 1.244, Math.cos(yaw) * 1.21, yaw, 0.06, true)
    for (const boot of rig.boots) verify(boot)
  }
  for (const pose of [
    [0, 1.6, 0, 0, 0, true],
    [15, 1, -1, 1.64, 0.04, true],
    [15.1, 1, -0.9, 1.76, 0.046, false],
  ]) {
    rig.update(...pose)
    for (const boot of rig.boots) {
      verify(boot)
      assert.equal(boot.lift, 0)
      assert.equal(boot.error, 0)
    }
    assert.equal(rig.arm, 0)
  }
})
