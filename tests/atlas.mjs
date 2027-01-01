import { ZVM } from 'ifvms'
import fs from 'node:fs'
import { game } from '../src/vm.js'

// Start with snapshots actually reached in play, then explore the side routes
// by restoring those saves and following exits through the interpreter.
export function explore(steps = [], actions = [], turns = {}) {
  const extra = new Map()
  const replies = new Map()
  const branches = new Map()
  const alternates = new Map()
  // Buffer.slice() is a writable alias. Each VM must own its dynamic memory.
  const source = new Uint8Array(fs.readFileSync('public/zork.z3'))
  const openHouse = new Map()
  const frames = new Map(),
    queue = []
  const init = () => game(ZVM, source.slice())
  const adventure = init()
  const random = Math.random
  let seed = 123456
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function capture(world) {
    const s = world.snapshot()
    if (s.quit || s.dark) return
    if (s.breach && [27, 75, 78].includes(s.here) && !openHouse.has(s.here)) openHouse.set(s.here, s)
    if (!frames.has(s.here)) {
      frames.set(s.here, s)
      queue.push({ s, save: structuredClone(world.save()) })
    }
  }
  try {
    const solution = fs
      .readFileSync('tests/solution.txt', 'utf8')
      .trim()
      .split(/[;\n]+/)
    for (const [i, cmd] of ['', ...solution].entries()) {
      const reply = adventure.send(cmd)
      capture(adventure)
      if (steps.includes(i)) {
        extra.set('step-' + i, adventure.snapshot())
        replies.set('step-' + i, { cmd, reply })
        if (actions.length) branches.set('step-' + i, structuredClone(adventure.save()))
      }
    }
    const finale = adventure.snapshot()
    const primary = frames.size
    // Take the deflated boat inland for the optional stream instead of
    // launching it on the river as on the main route.
    const side = init()
    side.send()
    side.restore(queue.find(({ s }) => s.here === 111).save)
    for (const cmd of [
      'take boat',
      'north',
      'west',
      'west',
      'drop boat',
      'inflate boat with pump',
      'board boat',
      'launch',
    ]) {
      side.send(cmd)
      capture(side)
    }
    for (const { s, save } of queue) {
      const options = s.exits.filter((e) => !frames.has(e.to)).map((e) => e.dir)
      if (s.boat) options.push('wait', 'land')
      if (s.here === 160) options.push('move leaves')
      for (const direction of options) {
        const branch = init()
        branch.send()
        branch.restore(save)
        branch.send(direction)
        capture(branch)
      }
    }
    for (const [key, save] of branches) {
      const branch = init()
      branch.send()
      branch.restore(save)
      const beats = []
      for (const cmd of actions) {
        const reply = branch.send(cmd)
        beats.push({ cmd, reply, state: branch.snapshot() })
      }
      alternates.set(key, beats)
      extra.set(key, branch.snapshot())
    }
    const variations = new Map()
    for (const [id, commands] of Object.entries(turns)) {
      const branch = init()
      branch.send()
      branch.restore(queue.find(({ s }) => s.here === +id).save)
      for (const cmd of commands) branch.send(cmd)
      variations.set(+id, branch.snapshot())
    }
    return {
      frames,
      openHouse,
      extra,
      replies,
      finale,
      primary,
      variations,
      alternates,
      missing: adventure.rooms.filter((id) => !frames.has(id)),
    }
  } finally {
    Math.random = random
  }
}
