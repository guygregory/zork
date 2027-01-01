// Inventory uses a separate WebGL context. Render every portable item
// encountered on the winning route, using the same object records as play.
import { game } from '../src/vm.js'
import { ZVM } from 'ifvms'
import { explore } from './atlas.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const sequence = fs
  .readFileSync('tests/solution.txt', 'utf8')
  .trim()
  .split(/[;\n]+/)
const { frames, extra } = explore(Array.from({ length: sequence.length + 1 }, (_, i) => i))
const items = new Map()
for (const s of extra.values()) {
  for (const item of [...s.inventory, ...s.visible]) {
    if (item.take && !items.has(item.id)) items.set(item.id, item)
  }
}
// Complete the coverage from the interpreter's original object table.
// This includes the variant props that only appear after an accident.
const adventure = game(ZVM, new Uint8Array(fs.readFileSync('public/zork.z3')))
const portable = adventure.objects().filter((item) => item.take)
assert.equal(portable.length, 60)
for (const item of portable) if (!items.has(item.id)) items.set(item.id, { ...item, parent: 44 })
const destination = process.env.CAPTURE_DIR
if (destination) fs.mkdirSync(destination, { recursive: true })
const filter = process.env.ITEM_IDS?.split(',').map(Number)
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5197, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 792, height: 530 } })
const errors = []
const fetched = new Set()
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
  fetched.add(new URL(r.url()).pathname)
})
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (message) => {
  if (
    message.type() === 'error' ||
    /Could not load (scenery|crystal)|INVALID_|Missing material/.test(message.text())
  )
    errors.push(message.text().slice(-2048))
})
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async (s) => {
    const { world } = await import('/src/world.ts')
    window.display = world(document.getElementById('world'), () => {})
    await display.build(s)
    window.frame = document.body.appendChild(document.createElement('div'))
  }, frames.get(64))
  const missing = []
  let passes = 0
  for (const [id, item] of items) {
    if (filter && !filter.includes(id)) continue
    const { error, data, lit } = await page.evaluate(
      async ({ item, capture }) => {
        frame.replaceChildren()
        await display.inspectItem(item, frame)
        const canvas = frame.querySelector('canvas')
        if (!canvas) return { error: 'no canvas' }
        const gl = canvas.getContext('webgl2')
        const pixels = new Uint8Array(4 * canvas.width * canvas.height)
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        let count = 0
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 128) count++
        return {
          error: gl.getError(),
          lit: count,
          data: capture ? canvas.toDataURL().split(',')[1] : undefined,
        }
      },
      { item, capture: !!destination },
    )
    if (error || !lit) missing.push([id, item.name, error || 'empty render'])
    else passes++
    if (process.env.STATS) console.log(id, item.name, error || lit)
    if (destination && data)
      fs.writeFileSync(path.join(destination, id + '.png'), Buffer.from(data, 'base64'))
    assert.deepEqual(errors, [], item.name + ' — ' + errors.join('; '))
  }
  if (process.env.ASSETS) fs.writeFileSync(process.env.ASSETS, [...fetched].sort().join('\n') + '\n')
  console.log(passes, 'inspectable objects rendered')
  if (!filter) assert.ok(passes >= portable.length)
  assert.deepEqual(missing, [])
} finally {
  await browser.close()
  await server.close()
}
