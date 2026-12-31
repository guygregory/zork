import { test } from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { game } from '../src/vm.js'
import { soundEvents, soundscape, steps } from '../src/effects.ts'
import { ZVM } from 'ifvms'
const manifest = JSON.parse(readFileSync('src/sfx.json', 'utf8'))

test('all 30 effects match the selected takes, levels and generation charges', () => {
  const ledger = readFileSync('audio.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const effects = ledger.filter((e) => e.model.startsWith('eleven_text_to_sound_'))
  const takes = effects.flatMap((e) => e.takes)
  assert.equal(effects.length, 30)
  assert.equal(new Set(takes.map((t) => t.id)).size, 120)
  assert.equal(
    effects.reduce((sum, x) => sum + x.credits, 0),
    996,
  )
  assert.equal(Object.values(manifest).filter((m) => m.loop).length, 8)
  assert.deepEqual(Object.keys(manifest).sort(), effects.map((e) => e.file).sort())
  assert.deepEqual(
    readdirSync('public/sfx').sort(),
    Object.values(manifest)
      .map((c) => c.file)
      .sort(),
  )
  assert.equal(new Set(effects.map((t) => t.sha256)).size, 30)
  for (const effect of effects) {
    const clip = manifest[effect.file]
    assert.equal(effect.model, 'eleven_text_to_sound_v2')
    assert.equal(clip.loop, effect.loop)
    assert.ok(effect.takes.some((t) => t.id === effect.id))
    assert.equal(
      effect.takes.reduce((sum, t) => sum + t.credits, 0),
      effect.credits,
    )
    assert.ok(clip.offset >= 0 && clip.offset < effect.duration)
    assert.ok(clip.gainDb + effect.peakDb <= -3.98)
    assert.equal(
      createHash('sha256')
        .update(readFileSync('public/sfx/' + clip.file))
        .digest('hex'),
      effect.sha256,
    )
  }
  const conservative = ledger.reduce(
    (sum, e) =>
      sum + (e.takes?.reduce((a, t) => a + Math.max(t.credits, Math.ceil(t.priceCredits)), 0) ?? e.credits),
    0,
  )
  assert.ok(conservative <= 80000)
})
test('all ambience, footstep and action cues have playable triggers', () => {
  const old = Math.random
  const used = new Set()
  function observe(s) {
    const zone = soundscape(s)
    assert.ok(manifest[zone].loop)
    used.add(zone)
    if (!s.boat) used.add(steps(zone))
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
    const solve = run()
    for (const cmd of readFileSync('tests/solution.txt', 'utf8')
      .trim()
      .split(/[;\n]+/))
      solve(cmd)
    assert.deepEqual([...used].sort(), Object.keys(manifest).sort())
  } finally {
    Math.random = old
  }
})
