import { ZVM } from 'ifvms'
import fs from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { game } from '../src/vm.js'
import { actions, combine } from '../src/actions.ts'
const init = () => game(ZVM, new Uint8Array(fs.readFileSync('public/zork.z3')))
test('White House discovery, persistent inventory and lantern', () => {
  const g = init()
  assert.equal(g.rooms.length, 110)
  assert.equal(g.snapshot().here, 64)
  for (let c of [
    'open mailbox',
    'take leaflet',
    'north',
    'east',
    'open window',
    'in',
    'west',
    'move rug',
    'open trap door',
    'take sword',
    'take lantern',
    'turn on lantern',
  ])
    g.send(c)
  const s = g.snapshot()
  assert.equal(s.score, 10)
  assert.equal(s.here, 75)
  assert.ok(s.visible.find((o) => o.id === 240).open)
  const file = JSON.parse(JSON.stringify(g.save()))
  const h = init()
  h.send()
  h.restore(file)
  assert.deepEqual(h.snapshot(), s)
  h.send('down')
  assert.equal(h.snapshot().here, 33)
  assert.equal(h.snapshot().dark, false)
  h.send('turn off lantern')
  assert.equal(h.snapshot().dark, true)
})

test('the kitchen window starts ajar and closes fully after being opened', () => {
  const g = init()
  g.send()
  g.send('north')
  g.send('east')
  function sash(from, ajar, open, primary) {
    const s = g.snapshot()
    assert.equal(s.here, from)
    assert.equal(s.windowAjar, ajar)
    const window = s.visible.find((o) => o.id === 243)
    assert.equal(window.open, open)
    assert.equal(actions(window, s)[0][1], primary)
  }
  sash(85, true, false, 'open window')
  g.send('open window')
  sash(85, false, true, 'in')
  g.send('in')
  sash(27, false, true, 'out')
  g.send('close window')
  sash(27, false, false, 'open window')
  g.send('open window')
  g.send('out')
  sash(85, false, true, 'in')
})

test('the grating, lock and both traversal prompts follow the story from either side', () => {
  const original = Math.random
  let seed = 123456
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  try {
    const g = init()
    g.send()
    for (const cmd of fs
      .readFileSync('tests/solution.txt', 'utf8')
      .trim()
      .split(/[;\n]+/)) {
      g.send(cmd)
      if (g.snapshot().here === 218) break
    }
    assert.equal(g.snapshot().here, 218)
    for (const cmd of ['take key', 'sw', 'up', 'south', 'west', 'ne']) g.send(cmd)
    function grate(at, unlocked, open, primary) {
      const s = g.snapshot()
      assert.equal(s.here, at)
      assert.equal(s.grateUnlocked, unlocked)
      const grate = s.visible.find((o) => o.id === 29)
      assert.equal(grate.open, open)
      assert.equal(actions(grate, s)[0][1], primary)
      return grate
    }
    const closed = grate(216, false, false, 'open grating')
    const key = g.snapshot().inventory.find((o) => o.id === 96)
    const cmd = combine(key, closed).find(([, line]) => line === 'unlock grating with key')
    assert.ok(cmd)
    g.send(cmd[1])
    grate(216, true, false, 'open grating')
    g.send('open grating')
    grate(216, true, true, 'up')
    g.send('up')
    grate(160, true, true, 'down')
    g.send('close grating')
    grate(160, true, false, 'open grating')
  } finally {
    Math.random = original
  }
})
