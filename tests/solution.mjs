import { game } from '../src/vm.js'
import { ZVM } from 'ifvms'
import { actions, combine, pairing } from '../src/actions.ts'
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
    let sand = 0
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
      if (cmd === 'echo') assert.equal(s.quiet, false)
      ending = g.send(cmd)
      if (cmd === 'echo') assert.equal(g.snapshot().quiet, true)
      if (/knocks out the troll/.test(ending)) {
        const troll = s.visible.find((o) => o.id === 150)
        assert.equal(troll.fighting, true)
        assert.equal(troll.fallen, false)
        const result = g.snapshot()
        assert.equal(result.visible.find((o) => o.id === 150).fallen, true)
        assert.equal(result.visible.find((o) => o.id === 36).parent, result.here)
      }
      if (cmd === 'dig sand with shovel') {
        const after = g.snapshot()
        assert.equal(after.dug, ++sand)
        assert.equal(
          after.visible.some((o) => o.id === 126),
          sand === 4,
        )
      }
    }
    assert.equal(sand, 4)
    assert.equal(g.snapshot().score, 350)
    assert.equal(g.snapshot().won, true)
    assert.match(g.snapshot().epilogue, /^All ye who stand before this bridge/)
    assert.ok(ending.includes(g.snapshot().epilogue))
    assert.match(ending, /Inside the Barrow/)
    assert.match(ending, /Master Adventurer/)
    assert.deepEqual(missing, [])
  } finally {
    Math.random = original
  }
})

test('The Cyclops can be fed and put to sleep using the contextual Give choices', () => {
  const original = Math.random
  let seed = 123456
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  try {
    const g = game(ZVM, new Uint8Array(fs.readFileSync('public/zork.z3')))
    g.send()
    const path =
      'north;east;open window;in;take bottle;open sack;take lunch;west;take sword;take lantern;move rug;open trapdoor;turn on lantern;down;north;attack troll with sword;attack troll with sword;drop sword;west;south;east;up;sw;east;south;se'
    for (const action of path.split(';')) g.send(action)
    assert.equal(g.snapshot().here, 78)
    for (const [id, cmd] of [
      [14, 'give lunch to cyclops'],
      [138, 'give bottle to cyclops'],
    ]) {
      const s = g.snapshot()
      assert.equal(s.sleeping, false)
      const cyclops = s.visible.find((o) => o.id === 199)
      const offering = s.inventory.find((o) => o.id === id)
      const give = pairing(offering, cyclops).primary.find((a) => a[1] === cmd)
      assert.ok(give, cmd)
      g.send(give[1])
    }
    assert.equal(g.snapshot().sleeping, true)
    assert.equal(g.snapshot().breach, false)
    assert.ok(g.snapshot().visible.some((o) => o.id === 199))
    g.send('up')
    assert.equal(g.snapshot().here, 82)
  } finally {
    Math.random = original
  }
})

test('Switching the maintenance lamps changes the view from the lobby via either passage', () => {
  const original = Math.random
  let seed = 123456
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  try {
    const g = game(ZVM, new Uint8Array(fs.readFileSync('public/zork.z3')))
    g.send()
    for (const cmd of fs
      .readFileSync('tests/solution.txt', 'utf8')
      .trim()
      .split(/[;\n]+/)) {
      g.send(cmd)
      if (g.snapshot().here === 224) break
    }
    assert.equal(g.snapshot().here, 224)
    for (const [exit, on] of [
      ['south', true],
      ['west', false],
    ]) {
      const s = g.snapshot()
      const red = s.visible.find((o) => o.id === 212)
      const press = actions(red, s).find(([, cmd]) => cmd === 'push red button')
      assert.ok(press, 'Push red button should be on the visible control')
      g.send(press[1])
      assert.equal(g.snapshot().roomLit, on)
      g.send(exit)
      const view = g.snapshot()
      assert.equal(view.here, 120)
      assert.equal(view.roomLit, true)
      assert.equal(view.maintenanceLit, on)
      g.send('east')
      assert.equal(g.snapshot().roomLit, on)
    }
  } finally {
    Math.random = original
  }
})

test('Through the window and doorway the house shows only the objects left there', () => {
  const g = game(ZVM, fs.readFileSync('public/zork.z3'))
  g.send()
  function visit(id, ...commands) {
    for (const cmd of commands) g.send(cmd)
    const state = g.snapshot()
    assert.equal(state.here, id)
    const props = state.visible.map((o) => o.id)
    if (id !== 27) for (const item of [99, 138]) assert.ok(!props.includes(item))
    if (id !== 75) for (const item of [55, 240]) assert.ok(!props.includes(item))
    return state.houseView
  }
  const initial = visit(85, 'north', 'east')
  assert.deepEqual(initial, {
    window: false,
    sack: true,
    unfolded: false,
    bottle: true,
    uncorked: false,
    water: true,
    rugMoved: false,
    trapOpen: false,
  })
  const open = visit(75, 'open window', 'in', 'open sack', 'open bottle', 'west')
  assert.deepEqual(open, { ...initial, window: true, uncorked: true, unfolded: true })
  const shifted = visit(27, 'move rug', 'open trap door', 'east')
  assert.deepEqual(shifted, { ...open, rugMoved: true, trapOpen: true })
  const cleared = visit(75, 'take sack', 'close window', 'take bottle', 'west')
  assert.deepEqual(cleared, { ...shifted, sack: false, bottle: false, window: false })
  assert.deepEqual(visit(85, 'east', 'open window', 'out'), { ...cleared, window: true })
})

test('Hades ceremony follows the original bell and candle timers, including interrupted attempts', () => {
  const original = Math.random
  let seed = 123456
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  try {
    const source = new Uint8Array(fs.readFileSync('public/zork.z3'))
    const g = game(ZVM, source.slice())
    g.send()
    for (const cmd of fs
      .readFileSync('tests/solution.txt', 'utf8')
      .trim()
      .split(/[;\n]+/)) {
      g.send(cmd)
      if (g.snapshot().here === 38) break
    }
    const phase = (story, n, present = true) => {
      const s = story.snapshot()
      assert.equal(s.here, 38)
      assert.equal(s.ritual, n)
      assert.equal(
        s.visible.some((o) => o.id === 211),
        present,
      )
    }
    function letTimePass(n) {
      const copy = game(ZVM, source.slice())
      copy.send()
      copy.restore(structuredClone(g.save()))
      phase(copy, n)
      const output = copy.send('wait') + copy.send('wait')
      assert.match(output, /resume their hideous jeering/i)
      phase(copy, 0)
      assert.ok(
        copy.snapshot().visible.some((o) => o.id === 168),
        'bell should still be hot',
      )
    }
    phase(g, 0)
    assert.match(g.send('ring bell'), /turn to face/)
    phase(g, 1)
    letTimePass(1)
    g.send('take candles')
    g.send('light match')
    assert.match(g.send('light candles with match'), /spirits cower/)
    phase(g, 2)
    letTimePass(2)
    assert.match(g.send('read book'), /flee through the walls/)
    phase(g, 0, false)
    assert.ok(g.snapshot().skullInCrypt)
    assert.ok(!g.snapshot().visible.some((o) => o.id === 140), 'the gateway offers only a view of the skull')
    g.send('south')
    assert.ok(g.snapshot().visible.some((o) => o.id === 140))
    g.send('take skull')
    assert.equal(g.snapshot().skullInCrypt, false)
    g.send('north')
    phase(g, 0, false)
    assert.equal(g.snapshot().skullInCrypt, false)
  } finally {
    Math.random = original
  }
})
