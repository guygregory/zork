// Render snapshots reached by the interpreter, without changing the game
// worker or adding any selectable test route to the production build.
import { explore } from './atlas.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const { frames, missing } = explore()
assert.deepEqual(missing, [])
const destination = process.env.CAPTURE_DIR
if (destination) fs.mkdirSync(destination, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: process.env.HDR ? 5181 : 5179, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 872, height: 552 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
})
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async (hdr) => {
    document.getElementById('title').hidden = true
    const { world } = await import('/src/world.ts')
    window.viewer = world(document.getElementById('world'), (id) => {
      window.point = id
    })
    viewer.quality(0.5)
    if (hdr) {
      if (!viewer.processing.supported) throw Error('The test device has no float framebuffer extension')
      viewer.processing.configure(true)
    }
  }, process.env.HDR === '1')
  let i = 0
  const subset = process.env.ROOM_IDS?.split(',').map(Number)
  for (const [id, s] of frames) {
    if (subset && !subset.includes(id)) continue
    await page.evaluate((s) => {
      viewer.activate(false)
      viewer.build(s)
    }, s)
    await page.waitForTimeout(100)
    const result = await page.evaluate((capture) => {
      viewer.activate(true)
      const gl = viewer.canvas.getContext('webgl2')
      const target = viewer.pick(0, 0)
      const data = capture ? viewer.canvas.toDataURL('image/jpeg', 0.85).split(',')[1] : null
      const pixels = new Uint8Array(4 * viewer.canvas.width)
      gl.readPixels(
        0,
        Math.floor(viewer.canvas.height / 2),
        viewer.canvas.width,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels,
      )
      viewer.activate(false)
      return {
        data,
        error: gl.getError(),
        disconnected: gl.isContextLost(),
        target,
        pose: viewer.pose(),
        lit: pixels.some((c, i) => i % 4 !== 3 && c > 8),
      }
    }, !!destination)
    assert.equal(result.error, 0, s.name + ' WebGL error')
    assert.equal(result.disconnected, false)
    assert.equal(result.lit, true, s.name + ' empty render')
    assert.ok(result.pose.every(Number.isFinite))
    if (destination) fs.writeFileSync(path.join(destination, id + '.jpg'), Buffer.from(result.data, 'base64'))
    if (++i % 10 === 0) console.log(i, s.name)
    assert.deepEqual(errors, [])
  }
  console.log('Rendered', i, 'locations with no browser or WebGL errors')
} finally {
  await browser.close()
  await server.close()
}
