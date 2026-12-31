import { ZVM } from 'ifvms'
import fs from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { game } from '../src/vm.js'
const init = () => game(ZVM, fs.readFileSync('public/zork.z3'))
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
