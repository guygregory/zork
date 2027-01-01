import { test } from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { game } from '../src/vm.js'
import {
  fallTiming,
  soundEvents,
  soundscape,
  soundSources,
  dripping,
  steps,
  takeIndex,
} from '../src/effects.ts'
import { follow } from '../src/spatial.ts'
import { ZVM } from 'ifvms'
const manifest = JSON.parse(readFileSync('src/sfx.json', 'utf8'))

test('a knockout is heard in order, with the axe clattering on the second landing transient', () => {
  const troll = { id: 150, fighting: true, fallen: false }
  const before = { here: 127, visible: [troll], inventory: [], swordGlow: 2 }
  const after = { ...before, visible: [{ ...troll, fighting: false, fallen: true }] }
  const attack = 'attack troll with sword'
  assert.deepEqual(soundEvents(before, after, attack, 'The haft of your sword knocks out the troll.'), [
    { clip: 'sword', atMs: 250 },
    { clip: 'fall', object: 150, atMs: 792, rate: 0.857 },
  ])
  for (const [cmd, hit] of [
    [attack, 250],
    ['attack troll with axe', 375],
    ['attack troll with knife', 312],
  ]) {
    const [swing, thud] = soundEvents(before, after, cmd, '')
    const beats = fallTiming(150, swing.atMs)
    assert.equal(swing.atMs, hit)
    assert.ok(hit < beats.release && beats.release < thud.atMs)
    assert.equal(thud.atMs, beats.land)
    assert.ok(Math.abs((beats.clatter - beats.land) * thud.rate - 142) < 1)
    assert.ok(beats.clatter < beats.settle)
  }
  assert.deepEqual(soundEvents(before, before, attack, "You don't have that."), [])
  assert.deepEqual(soundEvents(before, before, attack, 'You miss.'), [{ clip: 'sword', atMs: 250 }])
  assert.deepEqual(soundEvents(null, after, '', ''), [])
})

test('all 55 effects match the selected takes, levels and generation charges', () => {
  const ledger = readFileSync('audio.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const effects = ledger.filter((e) => e.model.startsWith('eleven_text_to_sound_'))
  const takes = effects.flatMap((e) => e.takes)
  assert.equal(effects.length, 55)
  assert.equal(new Set(takes.map((t) => t.id)).size, 220)
  assert.equal(
    effects.reduce((sum, x) => sum + x.credits, 0),
    1704,
  )
  assert.equal(Object.values(manifest).filter((m) => m.loop).length, 10)
  assert.deepEqual(Object.keys(manifest).sort(), effects.map((e) => e.file).sort())
  assert.deepEqual(
    readdirSync('public/sfx').sort(),
    Object.values(manifest)
      .flatMap((c) => [c.file, ...(c.alternates || []).map((t) => t.file)])
      .sort(),
  )
  assert.equal(new Set(effects.map((t) => t.sha256)).size, 55)
  const shipped = new Set()
  for (const effect of effects) {
    const clip = manifest[effect.file]
    assert.equal(effect.model, 'eleven_text_to_sound_v2')
    assert.equal(clip.loop, effect.loop)
    assert.ok(effect.takes.some((t) => t.id === effect.id))
    assert.equal(
      effect.takes.reduce((sum, t) => sum + t.credits, 0),
      effect.credits,
    )
    const all = [clip, ...(clip.alternates ?? [])]
    const records = [effect, ...(effect.alternates ?? [])]
    assert.equal(all.length, records.length)
    if (all.length > 1) assert.equal(clip.loop, false)
    for (const [i, take] of all.entries()) {
      const entry = records[i]
      assert.ok(effect.takes.some((t) => t.id === entry.id))
      assert.ok(take.offset >= 0 && take.offset < effect.duration)
      assert.ok(take.gainDb + entry.peakDb <= -3.98)
      assert.equal(
        createHash('sha256')
          .update(readFileSync('public/sfx/' + take.file))
          .digest('hex'),
        entry.sha256,
      )
      shipped.add(entry.sha256)
    }
  }
  assert.equal(shipped.size, 71)
  const conservative = ledger.reduce(
    (sum, e) =>
      sum + (e.takes?.reduce((a, t) => a + Math.max(t.credits, Math.ceil(t.priceCredits)), 0) ?? e.credits),
    0,
  )
  assert.ok(conservative <= 80000)
})
test('consecutive steps and drips never repeat a take, and each alternate remains reachable', () => {
  for (const { alternates = [] } of Object.values(manifest)) {
    const count = alternates.length
    assert.equal(takeIndex(undefined, count), 0)
    if (!count) continue
    for (let last = 0; last <= count; last++) {
      const next = Array.from({ length: count }, (_, i) => takeIndex(last, count, () => (i + 0.5) / count))
      assert.ok(!next.includes(last))
      assert.deepEqual(
        [...next, last].sort(),
        Array.from({ length: count + 1 }, (_, i) => i),
      )
    }
  }
})
test('all ambience, footstep and action cues have playable triggers', () => {
  const old = Math.random
  const used = new Set()
  function observe(s) {
    const zone = soundscape(s)
    assert.ok(manifest[zone].loop)
    used.add(zone)
    if (!s.boat) {
      used.add(steps(s))
      if (dripping(s)) used.add(steps(s, true))
    }
    if (dripping(s)) used.add('drip')
    for (const layer of soundSources(s)) {
      assert.ok(manifest[layer.clip].loop)
      used.add(layer.clip)
    }
  }
  function run() {
    let seed = 123456
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const g = game(ZVM, readFileSync('public/zork.z3'))
    g.send()
    const opened = g.snapshot()
    observe(opened)
    assert.deepEqual(soundEvents(null, opened, 'open mailbox', 'Opened.'), [])
    return (cmd) => {
      const prev = g.snapshot()
      const text = g.send(cmd)
      const state = g.snapshot()
      observe(state)
      const clips = soundEvents(prev, state, cmd, text).map((t) => t.clip)
      for (const name of clips) {
        assert.equal(manifest[name].loop, false)
        used.add(name)
      }
      return clips
    }
  }
  try {
    const act = run()
    assert.deepEqual(act('examine mailbox'), [])
    assert.deepEqual(act('open mailbox'), ['mailbox'])
    assert.deepEqual(act('open mailbox'), [])
    assert.deepEqual(act('take leaflet'), ['paper'])
    for (const cmd of [
      'north',
      'east',
      'open window',
      'in',
      'west',
      'move rug',
      'open trapdoor',
      'take lantern',
      'turn on lantern',
      'down',
    ])
      act(cmd)
    assert.deepEqual(act('turn off lantern').sort(), ['grue', 'lantern'])
    const path = readFileSync('tests/solution.txt', 'utf8')
      .trim()
      .split(/[;\n]+/)
    const solve = run()
    for (const cmd of path) solve(cmd)
    // Optional branches, including a failed attempt and a redundant
    // command. Only actual changes in story state deserve an effect.
    const up = run()
    for (const cmd of path.slice(0, 378)) up(cmd)
    up('up')
    assert.deepEqual(up('wind canary'), ['spring', 'bird', 'wings', 'bauble', 'wings'])
    assert.deepEqual(up('wind canary'), ['spring', 'bird'])
    up('down')
    assert.deepEqual(up('take bauble'), ['take'])
    const shore = run()
    for (const cmd of path.slice(0, 168)) shore(cmd)
    assert.deepEqual(shore('wait'), [])
    assert.deepEqual(shore('wait'), ['water'])
    assert.deepEqual(shore('wait'), [])
    const clearing = run()
    for (let i = 0; i < 3; i++) clearing('north')
    assert.deepEqual(clearing('move leaves'), ['leaves'])
    assert.deepEqual(clearing('move leaves'), [])
    const lock = run()
    for (const cmd of [...path.slice(0, 19), 'take key', 'sw', 'up', 'south', 'west', 'ne']) lock(cmd)
    assert.deepEqual(lock('unlock grating with key'), ['key'])
    assert.deepEqual(lock('unlock grating with key'), [])
    const damage = run()
    for (const cmd of path.slice(0, 194)) damage(cmd)
    assert.deepEqual(damage('break mirror with hands'), [])
    assert.deepEqual(damage('throw screwdriver at mirror'), ['glass'])
    assert.deepEqual(damage('throw torch at mirror'), [])
    assert.deepEqual([...used].sort(), Object.keys(manifest).sort())
  } finally {
    Math.random = old
  }
})

test('the Loud Room changes ambience once the echo subsides', () => {
  const room = { name: 'Loud Room', here: 205 }
  assert.equal(soundscape({ ...room, quiet: false }), 'falls')
  assert.equal(soundscape({ ...room, quiet: true }), 'cave')
})

test('moving sources follow the camera smoothly, then detach as soon as an object leaves the scene', () => {
  const updates = []
  const axis = (name) => ({ setTargetAtTime: (...args) => updates.push([name, ...args]) })
  const pan = {
    context: { currentTime: 3.4 },
    positionX: axis('x'),
    positionY: axis('y'),
    positionZ: axis('z'),
  }
  let pos = [0.7, 0, -2]
  const update = follow(pan, () => pos, pos)
  assert.equal(update(), true)
  pos = [0.698, 0.001, -2]
  assert.equal(update(), true)
  assert.deepEqual(updates, [])
  pos = [2, 0.75, 0.7]
  assert.ok(update())
  assert.deepEqual(updates, [
    ['x', 2, 3.4, 0.013],
    ['y', 0.75, 3.4, 0.013],
    ['z', 0.7, 3.4, 0.013],
  ])
  pan.context.currentTime = 3.53
  assert.ok(update())
  pos = undefined
  assert.equal(update(), false)
  assert.equal(updates.length, 3)
})

test('the flood cues follow the blue control and the broken pipe once', () => {
  const dry = { here: 224, name: 'Maintenance Room', visible: [], inventory: [], flood: 0 }
  const rising = { ...dry, flood: 2 }
  assert.deepEqual(soundEvents(dry, rising, 'push blue button', ''), [
    { clip: 'relay', object: 225 },
    { clip: 'water', object: 49, atMs: 478 },
  ])
  assert.deepEqual(soundEvents(rising, { ...rising, flood: 3 }, 'wait', ''), [])
})

test('the room sound, footstep material and anchored sources change independently', () => {
  const kitchen = { here: 27, visible: [{ id: 243, open: false }], inventory: [], name: 'Kitchen' }
  const [shut] = soundSources(kitchen)
  const [ajar] = soundSources({ ...kitchen, windowAjar: true })
  const [open] = soundSources({ ...kitchen, visible: [{ id: 243, open: true }] })
  assert.equal(shut.origin, 243)
  assert.equal(shut.clip, 'meadow')
  assert.equal(shut.key, open.key)
  assert.ok(shut.cutoff < ajar.cutoff && ajar.cutoff < open.cutoff)
  assert.ok(shut.volume < ajar.volume && ajar.volume < open.volume)
  const room = { here: 25, name: 'Damp Cave', inventory: [{ id: 12, lit: true }], visible: [] }
  const fires = [
    [1, 1, 4],
    [-1, 1, 4],
  ]
  const layers = soundSources(room, { fires })
  assert.equal(layers[0].key, 'hand')
  assert.equal(layers[0].origin, undefined)
  assert.equal(layers[1].origin, fires[0])
  assert.notEqual(layers[1].offset, layers[2].offset)
  assert.equal(soundSources({ ...room, inventory: [], visible: room.inventory })[0].origin, 12)
  assert.deepEqual(soundSources({ ...room, dark: true }, { fires }), [])
  assert.equal(steps(room), 'step-rock')
  assert.equal(steps(room, true), 'step-puddle')
  assert.equal(steps({ ...room, here: 224, flood: 3 }), 'step-puddle')
  assert.equal(steps({ ...room, here: 120 }), 'step-tile')
  assert.equal(steps({ ...room, here: 123 }), 'step-grit')
  assert.equal(steps({ ...room, here: 30 }), 'step-sand')
  assert.equal(steps({ ...room, here: 238, name: 'Forest Path' }), 'step-leaf')
  assert.equal(steps(kitchen), 'step-wood')
})
