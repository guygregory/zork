import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderBudget, scaledRatio, pacing } from '../src/pacing.ts'

test('quality ignores spikes, adapts in steps and needs sustained headroom to recover', () => {
  const b = renderBudget()
  const run = (count, ms, gpu = true) => {
    let level
    for (let i = 0; i < count; i++) level = b.observe(ms, gpu)
    return level
  }
  assert.equal(run(2, 479), 0)
  assert.equal(run(50, 17), 0)
  assert.equal(run(10, 27), 0)
  b.clear()
  assert.equal(run(1, 27), 0)
  assert.equal(run(10, 27), 1)
  assert.equal(run(11, 26), 2)
  assert.equal(run(49, 42), 3)
  assert.equal(run(60, 11), 3)
  assert.equal(run(15, 11), 2)
  assert.equal(run(75, 10), 1)
  assert.equal(run(75, 11), 1)
  assert.equal(run(75, 7), 0)
  assert.equal(run(300, 33.33, false), 0)
  assert.equal(run(15, 42, false), 1)
  b.reset()
  assert.equal(run(1, 42), 0)
  assert.equal(scaledRatio(1.25, 2073600, 1), 1.25)
  assert.equal(scaledRatio(0.5, 2073600, 3), 0.5)
  assert.ok(scaledRatio(1.25, 2073600, 2) < 1.25)
  assert.ok(scaledRatio(1.25, 2073600, 3) < scaledRatio(1.25, 2073600, 2))
})

test('a sustained stall reaches the lowest adaptive cost, including on masked software devices', () => {
  for (const measured of [false, true]) {
    const b = renderBudget()
    for (const time of [3400, 1900, 3100, 16, 500, 1200, 3200]) {
      assert.equal(b.observe(time, measured), 0)
    }
    b.clear()
    for (const time of [1600, 1570, 1560]) assert.equal(b.observe(time, measured), 0)
    assert.equal(b.observe(1540, measured), 3)
    assert.equal(b.onDemand, true)
    for (let i = 0; i < 74; i++) assert.equal(b.observe(9, measured), 3)
    assert.equal(b.observe(9, measured), 2)
    assert.equal(b.onDemand, false)
    b.reset()
    for (let i = 0; i < 3; i++) assert.equal(b.observe(240, measured), 0)
    assert.equal(b.observe(240, measured), 3)
    assert.equal(b.onDemand, false)
  }
})

test('fallback pacing ignores the first expensive draw and resets stall history across pauses', () => {
  const changes = []
  const meter = pacing({ getExtension: () => null }, (level) => changes.push(level))
  const frame = (t) => {
    meter.begin(t, 1024)
    meter.end()
  }
  for (const t of [0, 1024, 2048, 3072]) frame(t)
  meter.reset()
  for (const t of [8000, 9024, 10048, 11072]) frame(t)
  assert.deepEqual(changes, [])
  frame(12096)
  assert.deepEqual(changes, [3])
  assert.equal(meter.onDemand, true)
  meter.reset()
  assert.equal(meter.onDemand, true)
  // Avoid counting idle time as fast draws. Controls resume continuous
  // updates only after several real samples at a usable speed.
  for (let i = 0; i <= 5; i++) meter.begin(13000 + i * 125, 34)
  assert.equal(meter.onDemand, true)
  for (let i = 6; i <= 12; i++) meter.begin(13000 + i * 125, 34)
  assert.equal(meter.onDemand, false)
  for (let i = 0; i < 4; i++) frame(16000 + i * 1024)
  assert.equal(meter.onDemand, true)
  meter.reset(true)
  assert.equal(meter.onDemand, false)
})

test('GPU timers never block, overlap, leak or apply disjoint work across menus', () => {
  let disjoint = false,
    ready = false,
    count = 0,
    opened = null
  const issued = new Set()
  const driver = {
    QUERY_RESULT_AVAILABLE: 1,
    QUERY_RESULT: 2,
    getExtension: () => ({ GPU_DISJOINT_EXT: 3, TIME_ELAPSED_EXT: 4 }),
    createQuery() {
      const q = { serial: ++count }
      issued.add(q)
      return q
    },
    deleteQuery(q) {
      assert.ok(issued.delete(q))
    },
    beginQuery(mode, q) {
      assert.equal(opened, null)
      assert.equal(mode, 4)
      opened = q
    },
    endQuery(mode) {
      assert.ok(opened)
      assert.equal(mode, 4)
      opened = null
    },
    getParameter(p) {
      assert.equal(p, 3)
      return disjoint
    },
    getQueryParameter(q, p) {
      assert.ok(issued.has(q))
      if (p === 1) return ready
      assert.equal(p, 2)
      assert.equal(ready, true)
      return 31e6
    },
  }
  const levels = []
  const controller = pacing(driver, (n) => levels.push(n))
  let now = 0
  const frames = (n) => {
    for (let i = 0; i < n; i++) {
      controller.begin((now += 125), 125)
      controller.end()
      assert.ok(issued.size <= 1)
    }
  }
  frames(20)
  assert.equal(count, 1)
  ready = true
  frames(9)
  disjoint = true
  frames(2)
  assert.equal(issued.size, 0)
  disjoint = false
  frames(17)
  controller.reset()
  assert.equal(issued.size, 0)
  assert.deepEqual(levels, [])
  frames(29)
  controller.reset(true)
  assert.deepEqual(levels, [1])
  assert.equal(issued.size, 0)
})
