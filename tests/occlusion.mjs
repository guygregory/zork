// Isolate the reconstructed ambient visibility, with and without an
// obstruction. Exact halves and odd pixel dimensions round differently
// when a half-resolution shader samples a full-resolution depth texture.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5223, hmr: false, strictPort: true },
  logLevel: 'error',
  plugins: [
    {
      name: 'sample-occlusion',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/hdr.ts')) return
        assert.ok(code.includes('fog/=total;'))
        return code.replace('fog/=total;', 'fog/=total;gl_FragColor=vec4(fog.aaa,1.);return;')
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
  const page = await browser.newPage()
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(-520))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  const result = await page.evaluate(async () => {
    const { film } = await import('/src/hdr.ts')
    const T = await import('/node_modules/three/build/three.module.js')
    const renderer = new T.WebGLRenderer()
    const gl = renderer.getContext()
    const f = film(renderer, false)
    f.metering(false)
    const scene = new T.Scene()
    const material = new T.MeshBasicMaterial()
    const plane = new T.Mesh(new T.PlaneGeometry(400, 400), material)
    plane.rotation.x = -Math.PI / 2
    scene.add(plane)
    const sun = new T.DirectionalLight()
    scene.userData.field = { room: 218, sun, haze: new T.Color('white'), outdoors: false, scatter: 0 }
    const eye = new T.PerspectiveCamera(65, 1, 0.035, 180)
    eye.position.y = 1.581
    if (!f.supported) throw Error('This check requires a floating point framebuffer')
    const results = []
    for (const [width, height, msaa, tilt] of [
      [1030, 652, true, -0.44],
      [768, 512, true, -0.6],
      [851, 411, true, -0.91],
      [700, 420, false, -0.72],
      [1000, 633, false, -0.27],
      [540, 320, true, -1.08],
      [540, 320, true, -1.08],
    ]) {
      if (results.length === 6) {
        const post = new T.Mesh(new T.BoxGeometry(0.207, 0.415, 0.17), material)
        post.position.set(0.11, 0.2075, -0.68)
        scene.add(post)
      }
      renderer.setSize(width, height)
      eye.aspect = width / height
      eye.rotation.x = tilt
      eye.updateProjectionMatrix()
      f.configure(true, msaa)
      f.render(scene, eye, true)
      const px = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px)
      const from = Math.floor(0.1 * width),
        to = Math.floor(0.9 * width)
      let min = 255,
        max = 0,
        affected = 0,
        total = 0
      const rows = []
      for (let y = 14; y < height * 0.53; y++) {
        let sum = 0
        for (let x = from; x < to; x++) {
          const v = px[4 * (x + y * width)]
          min = Math.min(min, v)
          max = Math.max(max, v)
          if (v < 246) affected++
          total++
          sum += v
        }
        rows.push(+(sum / (to - from)).toFixed(3))
      }
      results.push({
        width,
        height,
        msaa,
        tilt,
        err: gl.getError(),
        min,
        max,
        affected,
        total,
        mean: rows.reduce((s, r) => s + r, 0) / rows.length,
        low: Math.min(...rows),
        high: Math.max(...rows),
      })
    }
    return results
  })
  assert.deepEqual(errors, [])
  const withObject = result.pop()
  for (const r of result) {
    if (process.env.STATS) console.log(r)
    assert.equal(r.err, 0)
    assert.equal(r.affected, 0, 'False contact on a flat floor at ' + r.width + 'x' + r.height)
    assert.ok(r.low > 254.8, 'Dark bands on the floor')
  }
  assert.equal(withObject.err, 0)
  assert.ok(withObject.affected > 70 && withObject.min < 224, 'Contact missing beside the post')
  console.log(
    result.length,
    'unobstructed floors with no dark bands and a grounded object with',
    withObject.affected,
    'shaded pixels',
  )
} finally {
  await browser.close()
  await server.close()
}
