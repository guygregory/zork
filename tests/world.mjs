// Render snapshots reached by the interpreter, without changing the game
// worker or adding any selectable test route to the production build.
import { explore } from './atlas.mjs'
import { radiance } from './radiance.mjs'
import { monitorSamplers } from './samplers.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const steps = process.env.STEPS?.split(',').map(Number)
const { frames, extra, missing, finale } = explore(steps, process.env.ACTIONS?.split(';'))
if (process.env.FINALE === '1') frames.set(0, finale)
const visits = steps ? extra : frames
const poses = process.env.POSES ? JSON.parse(process.env.POSES) : {}
if (steps) assert.equal(steps.length, visits.size)
assert.deepEqual(missing, [])
const destination = process.env.CAPTURE_DIR
if (destination) fs.mkdirSync(destination, { recursive: true })
const finite = process.env.RADIANCE === '1'
if (finite) assert.equal(process.env.HDR, '1', 'RADIANCE requires HDR=1')
const server = await createServer({
  plugins: finite ? [radiance] : [],
  server: {
    host: '127.0.0.1',
    port: +process.env.PORT || (process.env.HDR ? 5181 : 5179),
    strictPort: true,
    hmr: false,
  },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const width = Number(process.env.WIDTH) || 872
const height = Number(process.env.HEIGHT) || Math.round((width * 552) / 872)
const page = await browser.newPage({ viewport: { width, height } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (
    m.type() === 'error' ||
    /Could not load scenery|INVALID_|Feedback loop|Missing material/.test(m.text())
  ) {
    console.error(m.text().slice(-1250))
    errors.push(m.text())
  }
})
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
})
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(monitorSamplers)
  await page.evaluate(
    async ({ hdr, native, msaa, clear }) => {
      document.getElementById('title').hidden = true
      const { world } = await import('/src/world.ts')
      window.viewer = world(document.getElementById('world'), (id) => {
        window.point = id
      })
      viewer.quality(native ? 0 : 0.5)
      viewer.showMarkers(!clear)
      if (hdr) {
        if (!viewer.processing.supported) throw Error('The test device has no float framebuffer extension')
        viewer.processing.configure(true, msaa)
      }
    },
    {
      hdr: process.env.HDR === '1',
      native: !!process.env.WIDTH,
      msaa: process.env.MSAA === '1',
      clear: process.env.CLEAR === '1',
    },
  )
  let i = 0
  const subset = process.env.ROOM_IDS ? process.env.ROOM_IDS.split(',').map(Number) : null
  for (const [id, s] of visits) {
    if (!steps && subset && !subset.includes(id)) continue
    const start = Date.now()
    await page.evaluate(
      async ({ s, pose }) => {
        viewer.activate(false)
        window.peakSamplers = 0
        window.room = await viewer.build(s, pose)
      },
      { s, pose: poses[id] ?? (process.env.POSE ? JSON.parse(process.env.POSE) : undefined) },
    )
    const views = process.env.PAN === '1' ? ['', '-right', '-back', '-left'] : ['']
    for (const suffix of views) {
      const result = await page.evaluate(
        ({ capture, turn, finite, compare }) => {
          if (turn) viewer.turn(Math.PI / 2, viewer.pose()[2] + 0.099)
          viewer.activate(true, true)
          const gl = viewer.canvas.getContext('webgl2')
          const target = viewer.pick(0, 0)
          const data = capture ? viewer.canvas.toDataURL('image/jpeg', 0.95).split(',')[1] : null
          const height = finite || compare ? viewer.canvas.height : 1
          const pixels = new Uint8Array(4 * viewer.canvas.width * height)
          gl.readPixels(
            0,
            finite || compare ? 0 : Math.floor(viewer.canvas.height / 2),
            viewer.canvas.width,
            height,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pixels,
          )
          viewer.activate(false)
          let without, comparison
          if (compare) {
            // Deactivate between draws to keep time still. Use the same scene
            // and held camera as during play, including cached reflections.
            const state = viewer.pose()
            const photo = (enabled) => {
              viewer.showBounce(enabled)
              viewer.activate(true, true)
              const copy = new Uint8Array(pixels.length)
              gl.readPixels(0, 0, viewer.canvas.width, height, gl.RGBA, gl.UNSIGNED_BYTE, copy)
              if (!enabled && capture) without = viewer.canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
              viewer.activate(false)
              if (viewer.pose().some((n, i) => n !== state[i])) throw Error('Comparison moved camera')
              return copy
            }
            const off = photo(false),
              restored = photo(true)
            let change = 0,
              residual = 0,
              brighter = 0
            for (let j = 0; j < off.length; j += 4) {
              let sum = 0
              for (let c = j; c < j + 3; c++) {
                sum += pixels[c] - off[c]
                residual += Math.abs(restored[c] - pixels[c])
              }
              if (sum > 9) brighter++
              change += sum
            }
            const size = off.length / 4
            comparison = {
              brighter: brighter / size,
              gain: change / (size * 3),
              residual: residual / (size * 3),
            }
          }
          const invalid = []
          if (finite) {
            for (let i = 0; i < pixels.length; i += 4)
              if (pixels[i] === 255 && pixels[i + 1] === 0 && pixels[i + 2] === 244)
                invalid.push([
                  (i / 4) % viewer.canvas.width,
                  height - 1 - Math.floor(i / 4 / viewer.canvas.width),
                ])
          }
          return {
            invalid,
            comparison,
            without,
            data,
            error: gl.getError(),
            disconnected: gl.isContextLost(),
            target,
            stats: { samples: viewer.processing.samples, samplers: window.peakSamplers, ...viewer.stats() },
            pose: viewer.pose(),
            lit: pixels.some((c, i) => i % 4 !== 3 && c > 8),
          }
        },
        { capture: !!destination, turn: !!suffix, finite, compare: process.env.BOUNCE === '1' },
      )
      if (process.env.STATS)
        console.log(id + suffix, s.name, Date.now() - start, JSON.stringify(result.stats), result.target)
      assert.ok(result.stats.samplers > 0, s.name + ' sampler count missing')
      if (result.comparison) {
        console.log('Light comparison', id + suffix, s.name, result.comparison)
        assert.ok(
          result.comparison.brighter > 0.01 && result.comparison.gain > 0.1,
          'No visible bounced light',
        )
        assert.ok(result.comparison.residual < 0.1, 'Bounced light did not return')
        if (destination)
          fs.writeFileSync(
            path.join(destination, id + suffix + '-without.jpg'),
            Buffer.from(result.without, 'base64'),
          )
      }
      assert.equal(result.error, 0, s.name + ' WebGL error')
      assert.equal(result.disconnected, false)
      assert.equal(result.lit, true, s.name + ' empty render')
      assert.ok(result.pose.every(Number.isFinite))
      if (destination)
        fs.writeFileSync(path.join(destination, id + suffix + '.jpg'), Buffer.from(result.data, 'base64'))
      assert.equal(
        result.invalid.length,
        0,
        s.name +
          ' nonfinite pixels ' +
          result.invalid.length +
          ' at ' +
          JSON.stringify(result.invalid.slice(0, 8)),
      )
    }
    if (process.env.RESTORE === '1') {
      // Exercise the browser's real reset path while a movement key is held.
      const status = await page.evaluate(async () => {
        const gl = viewer.canvas.getContext('webgl2')
        const control = gl.getExtension('WEBGL_lose_context')
        if (!control) throw Error('Context reset extension unavailable')
        viewer.activate(true)
        const pose = viewer.pose()
        const now = room.userData.time
        const event = (name) =>
          new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(Error(name + ' timeout')), 30000)
            viewer.canvas.addEventListener(
              name,
              () => {
                clearTimeout(timer)
                resolve()
              },
              { once: true },
            )
          })
        const lost = event('webglcontextlost')
        viewer.keys.add('KeyW')
        control.loseContext()
        await lost
        if (!viewer.suspended || viewer.keys.size) throw Error('Input or rendering remained active')
        const restored = event('webglcontextrestored')
        setTimeout(() => control.restoreContext(), 124)
        await restored
        const stopped = viewer.suspended
        // Force a synchronous render before reading the restored buffer.
        viewer.activate(true, true)
        const same = JSON.stringify(pose) === JSON.stringify(viewer.pose()) && room.userData.time === now
        const pixels = new Uint8Array(viewer.canvas.width * 4)
        gl.readPixels(
          0,
          Math.floor(viewer.canvas.height / 2),
          viewer.canvas.width,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        )
        const lit = pixels.some((c, i) => i % 4 !== 3 && c > 8)
        viewer.activate(false)
        return { stopped, same, lit, error: gl.getError() }
      })
      assert.deepEqual(
        status,
        { stopped: false, same: true, lit: true, error: 0 },
        'Failed to recover in ' + s.name,
      )
      console.log('Recovered the same view in', s.name)
    }
    if (++i % 10 === 0) console.log(i, s.name)
    assert.deepEqual(errors, [])
  }
  assert.ok(i > 0, 'No matching rooms')
  console.log('Rendered', i, 'locations with no browser or WebGL errors')
} finally {
  await browser.close()
  await server.close()
}
