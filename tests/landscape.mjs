// Replay actual turns with and without retaining stationary outdoor meshes.
// Check GPU results, object picking and the collision grid, including the two
// events that change the ground beneath the player's feet.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { explore } from './atlas.mjs'
import { openingAssets } from '../src/loading.ts'

const { frames, extra, variations } = explore([0, 2, 3, 35, 36, 379, 380, 392], [], {
  64: ['open mailbox'],
  160: ['move leaves'],
})
const at = (n) => extra.get('step-' + n)
const box = variations.get(64),
  exposed = variations.get(160)
assert.ok(box.visible.some((o) => o.id === 230 && o.open))
assert.ok(exposed.visible.some((o) => o.id === 29))
assert.ok(!frames.get(160).visible.some((o) => o.id === 29))
const cases = [
  [at(0), box, true],
  [at(2), at(3), true],
  [at(35), at(36), true],
  [at(379), at(380), true],
  [at(0), at(392), false],
  [frames.get(160), exposed, false],
]
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5219, strictPort: true, hmr: false },
  logLevel: 'error',
  plugins: [
    {
      name: 'still-landscapes',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/world.ts')) return
        return code.replace('frame(performance.now())', 'frame(0)')
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const width = +process.env.WIDTH || 398
  const page = await browser.newPage({
    viewport: { width, height: Math.round(width * 0.617) },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /Could not load|INVALID_|Feedback loop|Missing material/.test(m.text()))
      errors.push(m.text().slice(-1432))
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async (hdr) => {
    const { world } = await import('/src/world.ts')
    window.viewer = world(document.getElementById('world'), () => {})
    viewer.quality(0)
    viewer.processing.configure(hdr, false)
    viewer.processing.metering(false)
    viewer.showMarkers(false)
  }, process.env.HDR !== '0')
  let westAssets = []
  const record = (response) => {
    const path = new URL(response.url()).pathname.slice(1)
    if (/^(materials|models|lighting|skylight|gloss|shadows)\//.test(path)) westAssets.push(path)
  }
  page.on('response', record)
  await page.exposeFunction('verifyOpening', () => {
    page.off('response', record)
    assert.deepEqual(westAssets.sort(), openingAssets().sort(), 'Update the west door preloads')
  })
  for (const [a, b, expected] of cases) {
    if (process.env.ROOM_IDS && !process.env.ROOM_IDS.split(',').includes(String(a.here))) continue
    const result = await page.evaluate(
      async ({ a, b }) => {
        const gl = viewer.canvas.getContext('webgl2')
        const initial = await viewer.build(a, undefined, true)
        if (a.here === 64 && a.moves === 0) await window.verifyOpening()
        const layer = initial.getObjectByName('Landscape')
        if (!layer) throw Error('Missing exterior')
        viewer.activate(true, true)
        viewer.activate(false)
        async function take(reset) {
          const t = performance.now()
          const frame = await viewer.build(b, undefined, reset)
          const ms = Math.round(performance.now() - t)
          const same = frame.getObjectByName('Landscape') === layer
          viewer.activate(true, true)
          const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
          gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, data)
          viewer.activate(false)
          if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure')
          if (!data.some((v, i) => i % 4 !== 3 && v > 32)) throw Error('Empty scene')
          const ground = [],
            targets = []
          for (let i = -20; i <= 20; i++)
            for (let j = -20; j <= 20; j++) {
              ground.push(viewer.canStand(0.36 * i, 0.36 * j))
              if (!(i % 2 || j % 2)) targets.push(viewer.pick(i * 0.048, j * 0.048))
            }
          return { data, ground, targets, same, ms, memory: viewer.stats().activeMiB }
        }
        const warm = await take(false)
        const full = await take(true)
        const sameGround = warm.ground.every((v, i) => v === full.ground[i])
        const sameTargets = warm.targets.every((v, i) => v === full.targets[i])
        let worst = 0,
          changed = 0,
          mean = 0
        for (let i = 0; i < full.data.length; i++) {
          const delta = Math.abs(warm.data[i] - full.data[i])
          mean += delta
          worst = Math.max(worst, delta)
          if (delta > 2) changed++
        }
        return {
          kept: warm.same,
          reset: !full.same,
          sameGround,
          sameTargets,
          sameBudget: warm.memory === full.memory,
          worst,
          changed,
          mean: mean / full.data.length,
          warm: warm.ms,
          full: full.ms,
        }
      },
      { a, b },
    )
    console.log(a.name, b.moves, result)
    assert.deepEqual(errors, [])
    assert.equal(result.kept, expected)
    assert.ok(result.reset && result.sameGround && result.sameTargets && result.sameBudget)
    assert.equal(result.changed, 0)
  }
  if (!process.env.ROOM_IDS || process.env.ROOM_IDS.split(',').includes('64')) {
    const geometry = await page.evaluate(async (s) => {
      if (viewer.canAdapt) return null
      async function measure(scale) {
        viewer.quality(scale)
        const graph = await viewer.build(s)
        const layer = graph.getObjectByName('Landscape')
        let triangles = 0
        layer.traverse((node) => {
          const g = node.geometry
          if (!g) return
          triangles +=
            ((g.index ?? g.attributes.position).count * (node.isInstancedMesh ? node.count : 1)) / 3
        })
        const ground = []
        for (let i = -16; i <= 16; i++)
          for (let j = -16; j <= 16; j++) {
            ground.push(viewer.canStand(0.43 * i, 0.43 * j))
          }
        const before = layer.uuid
        const repeated = await viewer.build(s)
        if (repeated.getObjectByName('Landscape').uuid !== before)
          throw Error('Repeated visit lost its vegetation')
        return { triangles, ground, before }
      }
      return [await measure(0), await measure(1.25), await measure(0)]
    }, at(0))
    if (geometry) {
      const [high, low, restored] = geometry
      console.log('West door vegetation and terrain, native / software', high.triangles, low.triangles)
      assert.ok(low.triangles < high.triangles * 0.88 && low.triangles > 0)
      assert.notEqual(high.before, low.before)
      assert.equal(restored.triangles, high.triangles)
      assert.deepEqual(low.ground, high.ground)
      assert.deepEqual(restored.ground, high.ground)
      assert.deepEqual(errors, [])
    }
  }
} finally {
  await browser.close()
  await server.close()
}
