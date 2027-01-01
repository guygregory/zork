// Keep the actual foreground pass in view while changing the camera lens.
// Include a branch where the player holds only the two burning altar candles.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { explore } from './atlas.mjs'

const { extra } = explore([13, 184, 194])
const tapers = explore([185], ['drop torch']).extra.get('step-185')
assert.deepEqual(
  tapers.inventory.filter((o) => o.lit).map((o) => o.id),
  [26],
)
const out = process.env.CAPTURE_DIR
if (out) fs.mkdirSync(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5199, strictPort: true, hmr: false },
  logLevel: 'error',
  plugins: [
    {
      name: 'torch-test',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/combustion.ts')) return code + '\nexport { T }'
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
  const width = +process.env.WIDTH || 587,
    height = Math.round(width / 1.6)
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /Could not load|Missing material|INVALID_|Feedback loop/.test(m.text())) {
      errors.push(m.text().slice(-832))
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  // Walk the eye around one isolated, fixed flame. A camera-facing
  // sprite would give the same image from both horizontal angles.
  const flame = await page.evaluate(async () => {
    const { T, flame } = await import('/src/combustion.ts')
    const renderer = new T.WebGLRenderer()
    renderer.setSize(240, 240, false)
    const gl = renderer.getContext()
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(52, 1, 0.01, 7)
    const fire = flame(scene, 0, 0, 0, 1, 1, 0, 'bowl')
    function get(angle, t, overhead = false) {
      scene.userData.waveTime = t
      camera.position.set(Math.sin(angle) * 1.45, 0.46, Math.cos(angle) * 1.45)
      if (overhead) camera.position.set(0.05, 2.29, 0.05)
      camera.lookAt(0, 0.46, 0)
      renderer.render(scene, camera)
      const data = new Uint8Array(4 * 240 * 240)
      gl.readPixels(0, 0, 240, 240, gl.RGBA, gl.UNSIGNED_BYTE, data)
      if (gl.getError()) throw Error('Could not draw fire')
      return data.filter((_, i) => i % 4 === 0)
    }
    const count = (p) => p.reduce((sum, c) => sum + (c > 142), 0)
    const change = (a, b) => a.reduce((sum, c, i) => sum + (Math.abs(c - b[i]) > 12), 0)
    const a = get(0, 0.1),
      b = get(1.271, 0.1),
      c = get(0, 0.168),
      over = get(0, 0.1, true)
    const again = get(0, 0.1)
    // Leave only the spark mesh visible to catch back-facing quads.
    fire.material.visible = false
    const sparks = count(get(0, 0.261)) + count(get(0.37, 0.743))
    const result = {
      front: count(a),
      top: count(over),
      around: change(a, b),
      flicker: change(a, c),
      drift: change(a, again),
      sparks,
    }
    renderer.dispose()
    return result
  })
  console.log('Torch pixels', flame)
  assert.ok(flame.front > 900 && flame.top > 128)
  assert.ok(flame.around > 420 && flame.flicker > 260)
  assert.ok(flame.sparks > 2)
  assert.equal(flame.drift, 0)
  assert.deepEqual(errors, [])
  await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    document.getElementById('title').hidden = true
    window.viewer = world(document.getElementById('world'), () => {})
    viewer.showMarkers(false)
    viewer.quality(0)
  })
  for (const [id, s] of [
    [146, extra.get('step-13')],
    [12, extra.get('step-194')],
    [26, tapers],
    [17, extra.get('step-184')],
  ]) {
    assert.ok(s.inventory.some((o) => o.id === id && o.lit))
    const trials = await page.evaluate(
      async ({ s, id, capture }) => {
        const scene = await viewer.build(s, undefined, true)
        const eye = scene.children.find((o) => o.isCamera)
        const gl = viewer.canvas.getContext('webgl2')
        const original = scene.onBeforeRender
        const views = []
        const player = eye.getObjectByName(id === 146 ? 'lamp-grip' : id === 17 ? 'match-grip' : 'torch-grip')
        if (!player) throw Error('Missing glove in ' + s.name)
        const flames = []
        eye.traverse((o) => {
          if (o.material?.uniforms?.noiseMap && o.material.uniforms.clock) flames.push(o)
        })
        scene.onBeforeRender = function (renderer, world, camera, ...args) {
          if (camera === eye && camera.layers.mask === 4) {
            const centre = player.getWorldPosition(camera.position.clone()).project(camera)
            views.push({ fov: camera.fov, x: centre.x, y: centre.y })
          }
          return original.call(this, renderer, world, camera, ...args)
        }
        const results = []
        for (const fov of [50, 90]) {
          viewer.fieldOfView(fov)
          const before = eye.projectionMatrix.clone()
          views.length = 0
          viewer.processing.configure(fov === 90, true)
          viewer.activate(true, true)
          const data = capture ? viewer.canvas.toDataURL('image/jpeg', 0.95).split(',')[1] : null
          const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
          gl.readPixels(
            0,
            0,
            gl.drawingBufferWidth,
            gl.drawingBufferHeight,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pixels,
          )
          let lit = 0
          for (let y = 0; y < gl.drawingBufferHeight * 0.44; y++)
            for (let x = Math.floor(gl.drawingBufferWidth * 0.719); x < gl.drawingBufferWidth * 0.929; x++) {
              const i = (y * gl.drawingBufferWidth + x) * 4
              if (pixels[i] > 193 && pixels[i] > pixels[i + 2] + 31) lit++
            }
          viewer.activate(false)
          results.push({
            data,
            lit,
            fov,
            passes: views.slice(),
            after: eye.fov,
            flames: flames.length,
            restored: eye.projectionMatrix.equals(before),
            error: gl.getError(),
          })
        }
        return results
      },
      { s, id, capture: !!out },
    )
    for (const result of trials) {
      const { data, fov, after, lit, passes, flames } = result
      if (out) fs.writeFileSync(path.join(out, id + '-' + fov + '.jpg'), Buffer.from(data, 'base64'))
      assert.equal(result.error, 0)
      assert.equal(flames, id === 146 ? 0 : id === 26 ? 2 : 1)
      assert.equal(passes.length, 1)
      assert.equal(passes[0].fov, 65)
      assert.ok(
        passes[0].x > 0.4 && passes[0].x < 0.94 && passes[0].y < -0.12 && passes[0].y > -0.97,
        JSON.stringify(passes),
      )
      assert.equal(after, fov)
      assert.ok(result.restored)
      assert.ok(lit > 6, s.name + ' ' + fov + ': missing light')
      console.log(id, s.name, fov, lit, 'warm foreground pixels')
    }
    assert.deepEqual(trials[0].passes, trials[1].passes)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
