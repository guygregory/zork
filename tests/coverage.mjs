import { test } from 'node:test'
import { readFileSync as read, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { ZVM } from 'ifvms'
import { game } from '../src/vm.js'
import { explore } from './atlas.mjs'
import { cue } from '../src/score.ts'
import { soundscape } from '../src/effects.ts'

test('every room and original exit has a live Release 119 counterpart', () => {
  const g = game(ZVM, read('public/zork.z3'))
  const rooms = JSON.parse(read('rooms.json', 'utf8'))
  assert.deepEqual(
    rooms.map((r) => r.id).sort((a, b) => a - b),
    g.rooms,
  )
  const dirs = ['LAND', 'OUT', 'IN', 'DOWN', 'UP', 'SW', 'SE', 'NW', 'NE', 'SOUTH', 'WEST', 'EAST', 'NORTH']
  for (const r of rooms) {
    assert.equal(g.names[r.id], r.name)
    for (const e of r.exits) {
      const p = g.prop(r.id, 19 + dirs.indexOf(e.dir))
      assert.ok(p.length > 0)
      if (e.type === 'TO') assert.equal(p[0], rooms.find((t) => t.key === e.target)?.id)
    }
    const key = cue({ here: r.id, name: r.name, visible: [] }, '')
    assert.ok(existsSync('public/music/' + key + '.mp3'))
  }
})
test('the dam theme and turbines stay in the works, including when visiting Damp Cave', () => {
  const rooms = JSON.parse(read('rooms.json', 'utf8'))
  for (const { id, name } of rooms) {
    const s = { here: id, name, visible: [] }
    const works = ['Dam', 'Dam Lobby', 'Maintenance Room'].includes(name)
    assert.equal(cue(s, '') === 'dam', works || name === 'Dam Base', name)
    assert.equal(soundscape(s) === 'machine', works, name)
    if (name === 'Damp Cave') {
      assert.equal(cue(s, ''), 'depth')
      assert.equal(soundscape(s), 'hollow')
    }
    if (id === 156) {
      assert.equal(cue(s, ''), 'mine')
      assert.equal(soundscape(s), 'mine')
    }
    if (name === 'Dam Base') assert.equal(soundscape(s), 'river')
  }
})
test('all paid music is pinned, unique and accounted for', () => {
  const lines = read('audio.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l))
  const music = lines.filter((e) => e.model === 'eleven_music_v2_5')
  assert.equal(new Set(music.map((e) => e.file)).size, 16)
  for (const e of music) assert.ok(read('public/music/' + e.file + '.mp3').length > 1000)
  const complete = new Set(lines.filter((e) => e.status === 'complete').map((e) => e.id))
  const costs = lines.filter((e) => e.status !== 'reserved' || !complete.has(e.id))
  assert.ok(
    costs.every((e) =>
      ['eleven_music_v2_5', 'eleven_text_to_sound_v2', 'eleven_text_to_sound_v3'].includes(e.model),
    ),
  )
  assert.ok(costs.reduce((a, e) => a + e.credits, 0) <= 80000)
})

test('all 110 locations are reachable in illuminated game states through play', () => {
  const { frames, missing } = explore()
  assert.deepEqual(missing, [])
  assert.equal(frames.size, 110)
  for (const s of frames.values()) {
    assert.equal(s.dark, false)
    for (const exit of s.exits) if (exit.to) assert.ok(frames.has(exit.to), s.name + ' ' + exit.dir)
  }
  const chasm = frames.get(106)
  assert.equal(chasm.exits.find((e) => e.dir === 'up').to, 130)
  assert.equal(chasm.exits.find((e) => e.dir === 'sw').to, 130)
  assert.equal(chasm.exits.find((e) => e.dir === 'ne').to, 123)
  const stream = frames.get(86)
  assert.ok(stream.boat)
  assert.ok(stream.exits.some((e) => e.dir === 'land' && e.to === 67))
})
