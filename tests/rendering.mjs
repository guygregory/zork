// Compare *rendered pixels* for two builds of the same state. The baseline
// uses every instance even when a whole row is behind the camera. Include a
// cold draw, turns and a second warm draw with the original camera pose.
import { explore } from './atlas.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const { frames } = explore()
const rooms = (process.env.ROOM_IDS || '64,25,52,139,47,40').split(',').map(Number)
const server = await createServer({
  plugins: [
    {
      name: 'compare-full-reflection',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/reflections.ts')) return
        const match = /buffer\.scissorTest\s*=\s*rows\s*<\s*h/
        assert.match(code, match)
        return code.replace(match, 'buffer.scissorTest=window.crop&&rows<h')
      },
    },
  ],
  server: { host: '127.0.0.1', port: +process.env.PORT || 5190, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const width = Number(process.env.WIDTH) || 412
const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (
    m.type() === 'error' ||
    /Could not load scenery|INVALID_|Feedback loop|Missing material/.test(m.text())
  ) {
    errors.push(m.text().slice(-1000))
  }
})
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.url())
})
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(
    async ({ hdr, msaa }) => {
      document.getElementById('title').hidden = true
      const { world } = await import('/src/world.ts')
      window.viewer = world(document.getElementById('world'), () => {})
      viewer.quality(0)
      viewer.showMarkers(false)
      viewer.processing.configure(hdr, msaa)
    },
    { hdr: process.env.HDR !== '0', msaa: process.env.MSAA === '1' },
  )
  let before = 0,
    after = 0
  for (const id of rooms) {
    const state = frames.get(id)
    assert(state && !state.dark)
    const rows = await page.evaluate(async (s) => {
      const gl = viewer.canvas.getContext('webgl2')
      async function images(filter) {
        window.crop = filter
        const scene = await viewer.build(s, undefined, true)
        if (!filter) {
          scene.onBeforeRender = () => {}
          scene.onAfterRender = () => {}
        }
        const pictures = []
        for (const turn of [0, Math.PI * 0.72, -Math.PI * 0.72, 0]) {
          if (turn) viewer.turn(turn, 0)
          viewer.activate(true, true)
          const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
          gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, data)
          if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure')
          if (!data.some((v, i) => i % 4 !== 3 && v > 26)) throw Error('Empty frame')
          pictures.push({ data, triangles: viewer.stats().triangles, pose: viewer.pose() })
          viewer.activate(false)
        }
        return pictures
      }
      const full = await images(false),
        visible = await images(true)
      return full.map(({ data, triangles, pose }, j) => {
        const other = visible[j]
        if (JSON.stringify(other.pose) !== JSON.stringify(pose))
          throw Error('Camera moved between comparisons')
        let peak = 0,
          changed = 0,
          total = 0
        for (let i = 0; i < data.length; i += 4) {
          const error = Math.max(...[0, 1, 2].map((k) => Math.abs(data[i + k] - other.data[i + k])))
          peak = Math.max(peak, error)
          changed += Number(error > 2)
          total += error
        }
        return { before: triangles, after: other.triangles, peak, changed, mean: (total * 4) / data.length }
      })
    }, state)
    console.log(state.name, JSON.stringify(rows))
    for (const row of rows) {
      // Allow a subpixel edge to round differently on other drivers.
      assert.ok(row.changed <= 2 && row.mean < 0.01, 'Culling changed the image in ' + state.name)
      assert.ok(row.after <= row.before)
      before += row.before
      after += row.after
    }
    assert.deepEqual(errors, [])
  }
  console.log(rooms.length * 4, 'views,', before, 'to', after, 'submitted triangles.')
} finally {
  await browser.close()
  await server.close()
}
