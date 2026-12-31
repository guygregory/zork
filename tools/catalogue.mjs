// Reconcile ZIL identifiers with the non-sequential IDs assigned by ZILCH.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { ZVM } from 'ifvms'
import { game } from '../src/vm.js'
import assert from 'node:assert/strict'
function source(name) {
  return execFileSync('unzip', ['-p', 'zork1-master.zip', 'zork1-master/' + name])
}
const story = source('COMPILED/zork1.z3')
assert.deepEqual(story, fs.readFileSync('public/zork.z3'))
assert.equal(
  story.subarray(64, story.readUInt16BE(26) * 2).reduce((x, y) => (x + y) & 65535, 0),
  story.readUInt16BE(28),
)
const g = game(ZVM, story)
const directions = [
  'LAND',
  'OUT',
  'IN',
  'DOWN',
  'UP',
  'SW',
  'SE',
  'NW',
  'NE',
  'SOUTH',
  'WEST',
  'EAST',
  'NORTH',
]
const entries = source('1dungeon.zil')
  .toString('latin1')
  .split(/^<ROOM\s+/m)
  .slice(1)
  .map((r) => {
    const key = r.split(/\s/)[0]
    const name = r.match(/\(DESC "([^"]*)"/)[1]
    const description =
      r
        .match(/\(LDESC\s+"((?:\\.|[^"\\])*)"/)?.[1]
        .replace(/\\"/g, '"')
        .replace(/\s+/g, ' ') || null
    const exits = Array.from(r.matchAll(/^\s*\(([A-Z]+) (TO|PER) ([A-Z0-9-]+)/gm))
      .filter((a) => directions.includes(a[1]))
      .map(([, dir, type, target]) => ({ dir, type, target }))
    const candidates = g.rooms.filter(
      (id) =>
        g.names[id] === name && exits.every((e) => g.prop(id, 19 + directions.indexOf(e.dir)).length > 0),
    )
    return { key, name, description, exits, candidates }
  })
assert.equal(entries.length, 110)
const byKey = new Map(entries.map((e) => [e.key, e]))
for (let step = 0; step < 110; step++) {
  const known = new Set(entries.filter((e) => e.candidates.length === 1).map((e) => e.candidates[0]))
  for (const e of entries) {
    const others = e.candidates.filter((id) => !known.has(id))
    if (e.candidates.length > 1) e.candidates = others
    for (const exit of e.exits.filter((v) => v.type === 'TO')) {
      const next = byKey.get(exit.target)
      if (!next) continue
      const dest = (id) => g.prop(id, 19 + directions.indexOf(exit.dir))[0]
      e.candidates = e.candidates.filter((id) => next.candidates.includes(dest(id)))
      if (e.candidates.length === 1)
        next.candidates = next.candidates.filter((id) => dest(e.candidates[0]) === id)
    }
  }
}
const missing = entries.filter((e) => e.candidates.length !== 1)
assert.deepEqual(
  missing.map((e) => [e.key, e.candidates]),
  [],
)
const output = entries.map(({ candidates, ...e }) => ({ id: candidates[0], ...e }))
assert.equal(new Set(output.map((e) => e.id)).size, 110)
fs.writeFileSync('rooms.json', JSON.stringify(output, null, 2) + '\n')
console.log(output.length, 'rooms,', output.flatMap((e) => e.exits).length, 'directions and action exits')
