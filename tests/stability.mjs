// A 10 micrometre step at a wet threshold should not switch a whole
// highlight on or off. Walk through it in both directions at a fixed
// simulation time, using the full colour, reflection and shadow passes.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { explore } from './atlas.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ids = (process.env.ROOM_IDS || '27,75,120,224,89,123,110,52,11,175,139,238').split(',').map(Number)
const { frames } = explore()
const width = +process.env.WIDTH || 476,
  height = Math.round((width * 9) / 16)
const output = process.env.CAPTURE_DIR
if (output) fs.mkdirSync(output, { recursive: true })
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: +process.env.PORT || 5197, strictPort: true, hmr: false },
  plugins: [
    {
      name: 'inspect-motion',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/world.ts')) return
        const hook = 'pose: () =>'
        assert.ok(code.includes(hook))
        return code
          .replace(hook, 'inspection:()=>{stance.stand();return camera},' + hook)
          .replace('frame(performance.now())', 'frame(0)')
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
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /INVALID_|Feedback loop|Could not load|Missing material/.test(m.text()))
      errors.push(m.text().slice(-1400))
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async (msaa) => {
    const { world } = await import('/src/world.ts')
    document.getElementById('title').hidden = true
    window.rig = world(document.getElementById('world'), () => {})
    rig.quality(0)
    rig.processing.configure(true, msaa)
    rig.processing.metering(false)
    rig.showMarkers(false)
    rig.setBob(0)
    if (!rig.processing.active) throw Error('HDR required')
  }, !!process.env.MSAA)
  const defects = []
  for (const id of ids) {
    const state = frames.get(id)
    assert.ok(state && !state.dark)
    const views = await page.evaluate(
      async ({ s, save }) => {
        await rig.build(s, undefined, true)
        const [x, z, pitch, yaw] = rig.pose()
        const gl = rig.canvas.getContext('webgl2')
        const w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight
        const views = []
        // Look across the brightest floor, then turn around in place.
        for (const direction of [yaw, yaw + Math.PI]) {
          function capture(delta) {
            const camera = rig.inspection()
            camera.position.x = x + Math.cos(yaw) * delta
            camera.position.z = z - Math.sin(yaw) * delta
            camera.rotation.set(Math.min(-0.163, pitch), direction, 0, 'YXZ')
            rig.activate(true, true)
            const data = new Uint8Array(4 * w * h)
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
            if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('Failed to render ' + s.name)
            if (!data.some((v, i) => i % 4 !== 3 && v > 32)) throw Error('Empty view in ' + s.name)
            const image = save ? rig.canvas.toDataURL('image/png') : null
            rig.activate(false)
            return { data, image, pose: rig.pose(), eye: camera.position.toArray() }
          }
          const a = capture(-0.000005),
            b = capture(0.000005)
          const step = Math.hypot(a.pose[0] - b.pose[0], a.pose[1] - b.pose[1])
          if (Math.abs(step - 0.00001) > 1e-9) throw Error('Camera did not move as expected in ' + s.name)
          const eyeMove = Math.hypot(...a.eye.map((v, i) => v - b.eye[i]))
          if (Math.abs(eyeMove - 0.00001) > 0.000001)
            throw Error('Unexpected eye movement in ' + s.name + ' ' + eyeMove)
          let delta = 0,
            large = 0,
            changed = 0,
            worst = 0,
            tileX = 0,
            tileY = 0,
            peak = 0
          const tilesAcross = Math.ceil(w / 8)
          const tiles = new Uint8Array(tilesAcross * Math.ceil(h / 8))
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const offset = 4 * (x + (h - y - 1) * w)
              let error = 0
              for (let c = 0; c < 3; c++)
                error = Math.max(error, Math.abs(a.data[offset + c] - b.data[offset + c]))
              delta += error
              peak = Math.max(peak, error)
              if (error > 8) changed++
              if (error > 32) {
                large++
                const tx = x >> 3,
                  ty = y >> 3
                const v = ++tiles[ty * tilesAcross + tx]
                if (v > worst) {
                  worst = v
                  tileX = tx * 8
                  tileY = ty * 8
                }
              }
            }
          views.push({
            mean: delta / (w * h),
            changed,
            large,
            worst,
            tileX,
            tileY,
            peak,
            pixels: w * h,
            images: [a.image, b.image],
          })
        }
        return views
      },
      { s: state, save: !!output },
    )
    for (const [i, { images, ...view }] of views.entries()) {
      const label = id + (i ? '_back' : '_front')
      if (output)
        for (const [n, png] of images.entries()) {
          fs.writeFileSync(
            path.join(output, label + '_' + n + '.png'),
            Buffer.from(png.split(',')[1], 'base64'),
          )
        }
      console.log(label, JSON.stringify(view))
      if (
        view.mean > 0.21 ||
        view.changed > view.pixels * 0.005 ||
        view.large > view.pixels * 0.00091 ||
        view.worst > 12
      )
        defects.push(label)
    }
    assert.deepEqual(errors, [])
  }
  assert.deepEqual(defects, [], 'Inspect sudden changes in ' + defects.join(', '))
  console.log(ids.length * 2, 'pairs of views stable over a 10 micrometre step.')
} finally {
  await browser.close()
  await server.close()
}
