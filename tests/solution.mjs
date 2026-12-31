import { game } from '../src/vm.js'
import { ZVM } from 'ifvms'
import { actions, combine } from '../src/actions.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { test } from 'node:test'

test('Release 119 · keyboard-free action catalogue supports a full-score ending', () => {
  const original = Math.random
  let seed = 123456
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  try {
    const g = game(ZVM, fs.readFileSync('public/zork.z3'))
    g.send()
    let ending = ''
    const missing = []
    for (const cmd of fs
      .readFileSync('tests/solution.txt', 'utf8')
      .trim()
      .split(/[;\n]+/)) {
      const s = g.snapshot(),
        items = s.visible.concat(s.inventory)
      const choices = new Set([
        'pray',
        'echo',
        'odysseus',
        'look',
        'wait',
        'disembark',
        'launch',
        ...s.exits.map((e) => e.dir),
      ])
      for (const o of items) {
        for (const [, line] of actions(o, s)) choices.add(line)
        if (cmd.includes(' with ') || cmd.includes(' in ') || cmd.includes(' to ')) {
          for (const t of items) for (const [, line] of combine(o, t)) choices.add(line)
        }
      }
      if (!choices.has(cmd)) missing.push([s.moves, cmd, s.name, s.dark])
      ending = g.send(cmd)
    }
    assert.equal(g.snapshot().score, 350)
    assert.match(ending, /Inside the Barrow/)
    assert.match(ending, /Master Adventurer/)
    assert.deepEqual(missing, [])
  } finally {
    Math.random = original
  }
})
