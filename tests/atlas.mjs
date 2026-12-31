import { ZVM } from 'ifvms'
import fs from 'node:fs'
import { game } from '../src/vm.js'

// Start with snapshots actually reached in play, then explore the side routes
// by restoring those saves and following exits through the interpreter.
export function explore() {
  const source = fs.readFileSync('public/zork.z3')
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
    for (const cmd of ['', ...solution]) {
      adventure.send(cmd)
      capture(adventure)
    }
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
    return { frames, primary, missing: adventure.rooms.filter((id) => !frames.has(id)) }
  } finally {
    Math.random = random
  }
}
