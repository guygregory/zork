import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPrograms } from '../src/preflight.ts'

function graphics() {
  const checks = []
  const logs = []
  const gl = {
    lost: false,
    isContextLost: () => gl.lost,
    LINK_STATUS: 0x8b82,
    getProgramParameter(program, parameter) {
      assert.equal(parameter, gl.LINK_STATUS)
      checks.push(program)
      return program.ok
    },
    getProgramInfoLog(program) {
      logs.push(program)
      return 'Link report'
    },
  }
  const renderer = { debug: { checkShaderErrors: true }, getContext: () => gl, info: { programs: [] } }
  return { renderer, gl, checks, logs }
}

test('production checks each link once, and requests a log only for a failed link', (t) => {
  const { renderer, checks, logs } = graphics()
  const report = t.mock.method(console, 'error', () => {})
  const check = checkPrograms(renderer)
  assert.equal(renderer.debug.checkShaderErrors, false)
  const valid = { ok: true }
  const invalid = { ok: false }
  renderer.info.programs.push({ name: 'floor', program: valid })
  check()
  renderer.info.programs.push({ name: 'lamp', program: invalid })
  check()
  check()
  assert.deepEqual(checks, [valid, invalid])
  assert.deepEqual(logs, [invalid])
  assert.equal(report.mock.callCount(), 1)
  assert.deepEqual(report.mock.calls[0].arguments, ['Shader failed to link', 'lamp', 'Link report'])
})

test('restored contexts check replacement programs even if the material name and count match', () => {
  const { renderer, gl, checks, logs } = graphics()
  const check = checkPrograms(renderer)
  const original = { ok: true }
  renderer.info.programs = [{ name: 'glass', program: original }]
  check()
  gl.lost = true
  renderer.info.programs = null
  check()
  const next = { ok: true }
  renderer.info = { programs: [{ name: 'glass', program: next }] }
  check()
  assert.equal(checks.length, 1)
  gl.lost = false
  check()
  check()
  assert.equal(checks.length, 2)
  assert.equal(checks[0], original)
  assert.equal(checks[1], next)
  assert.deepEqual(logs, [])
})
