import { chromium } from 'playwright'
import { game } from '../src/vm.js'
import { ZVM } from 'ifvms'
import fs from 'node:fs'
import assert from 'node:assert/strict'
let seed = 123456
const random = Math.random
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const g = game(ZVM, fs.readFileSync('public/zork.z3'))
const frames = new Map()
for (const c of [
  '',
  ...fs
    .readFileSync('tests/solution.txt', 'utf8')
    .trim()
    .split(/[;\n]+/),
]) {
  g.send(c)
  let s = g.snapshot()
  if (!frames.has(s.name)) frames.set(s.name, s)
  if (s.name === 'Cellar' && !s.dark) frames.set('Cellar', s)
  if (s.name === 'Dam' && s.lowTide) frames.set('Dam Low', s)
}
Math.random = random
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text().slice(-850))
    errors.push(m.text())
  }
})
try {
  await page.goto('http://localhost:5173')
  await page.waitForTimeout(2500)
  await page.evaluate(async () => {
    document.getElementById('title').hidden = true
    const { world } = await import('/src/world.ts')
    window.viewer = world(document.getElementById('world'), () => {})
    viewer.quality(0.75)
  })
  for (const name of process.env.ROOMS?.split(',') || [
    'West of House',
    'Cellar',
    'Mirror Room',
    'Maze',
    'Kitchen',
    'Living Room',
    'The Troll Room',
    'Temple',
    'Dam',
    'Aragain Falls',
    'Shaft Room',
    'Treasure Room',
    'Entrance to Hades',
    'Stone Barrow',
  ]) {
    const s = frames.get(name)
    if (!s) continue
    await page.evaluate(async (s) => {
      viewer.activate(false)
      await viewer.build(s)
      viewer.activate(true)
    }, s)
    await page.waitForTimeout(950)
    await page.screenshot({ path: '/tmp/room' + s.here + '.jpg' })
    console.log(name, s.here)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
