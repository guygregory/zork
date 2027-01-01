// Run the actual display transfer and WebGPU shader on an SDR builder.
// Chromium's software compositor has no FP16 surface. Substitute a GPU
// attachment of the same size and format for the last presentation step
// and measure the highlights, midtones and fallback image on the GPU.
import { explore } from './atlas.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const { frames } = explore()
const server = await createServer({
  plugins: [
    {
      name: 'test-software-output',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/display.ts')) return
        const guard = 'adapter.info?.isFallbackAdapter'
        assert.ok(code.includes(guard))
        return code.replace(guard, 'false')
      },
    },
  ],
  server: { host: '127.0.0.1', port: +process.env.PORT || 5192, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--disable-gpu-watchdog',
    '--use-angle=swiftshader',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 384, height: 216 } })
  const errors = []
  page.on('console', (m) => {
    if (process.env.STATS) console.log(m.text().slice(0, 300))
    if (m.type() === 'error' || /INVALID_|Feedback loop/.test(m.text())) errors.push(m.text().slice(-2024))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async (s) => {
    const { world } = await import('/src/world.ts')
    const configure = GPUCanvasContext.prototype.configure
    GPUCanvasContext.prototype.configure = function (config) {
      configure.call(this, config)
      window.device = config.device
      device.addEventListener('uncapturederror', (e) => console.error(e.error.message))
      device.lost.then((state) => console.log('Device', state.reason, state.message))
    }
    GPUCanvasContext.prototype.getCurrentTexture = function () {
      const { width, height } = this.canvas
      return (window.frameTexture = device.createTexture({
        format: this.getConfiguration().format,
        size: [width, height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      }))
    }
    const query = window.matchMedia
    const range = new EventTarget()
    range.matches = false
    window.matchMedia = (q) => (q === '(dynamic-range: high)' ? range : query.call(window, q))
    const viewer = (window.viewer = world(document.getElementById('world'), () => {}))
    viewer.quality(0)
    viewer.showMarkers(true)
    viewer.processing.configure(true, false)
    viewer.display.configure(true)
    if (viewer.display.supported || window.device) throw Error('WebGPU requested for standard output')
    range.matches = true
    range.dispatchEvent(new Event('change'))
    viewer.activate(false)
    await viewer.build(s)
  }, frames.get(129))
  await page.waitForFunction(() => viewer.display.active || viewer.display.failed, null, { timeout: 90000 })
  const stats = await page.evaluate(async () => {
    if (!viewer.display.active) throw Error('No extended display')
    viewer.activate(true, true)
    viewer.activate(false)
    const canvas = document.querySelector('#world .display')
    if (!canvas || canvas.width !== viewer.canvas.width || canvas.height !== viewer.canvas.height)
      throw Error('Misaligned display surface')
    const config = canvas.getContext('webgpu').getConfiguration()
    const width = canvas.width,
      height = canvas.height
    const pitch = Math.ceil((width * 8) / 256) * 256
    const read = device.createBuffer({
      size: pitch * height,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    const commands = device.createCommandEncoder()
    commands.copyTextureToBuffer({ texture: frameTexture }, { buffer: read, bytesPerRow: pitch }, [
      width,
      height,
    ])
    device.queue.submit([commands.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const data = new Float16Array(read.getMappedRange())
    let peak = 0,
      highlights = 0,
      midtones = 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * pitch) / 2 + x * 4
        if (data[i + 3] !== 1) throw Error('Invalid display alpha')
        const level = Math.max(data[i], data[i + 1], data[i + 2])
        if (!Number.isFinite(level) || level < 0 || level > 4.03)
          throw Error('Invalid display value ' + level)
        if (level > 1.05) highlights++
        if (level > 0.05 && level < 0.95) midtones++
        peak = Math.max(peak, level)
      }
    }
    read.unmap()
    read.destroy()
    return { mode: config.toneMapping.mode, format: config.format, peak, highlights, midtones }
  })
  console.log(stats)
  assert.equal(stats.mode, 'extended')
  assert.equal(stats.format, 'rgba16float')
  assert.ok(stats.highlights > 20 && stats.midtones > 500 && stats.peak > 1.25)
  // Lose the real WebGPU device while the world is paused. This is
  // independent of losing WebGL. Retry on a fresh device in this page.
  await page.evaluate(async () => {
    const first = device
    first.destroy()
    await first.lost
    if (!viewer.display.failed || viewer.display.active || document.querySelector('#world .display'))
      throw Error('Lost device left a blank layer over the world')
    window.oldDevice = first
    viewer.display.configure(true)
  })
  await page.waitForFunction(() => viewer.display.active || viewer.display.failed, null, { timeout: 90000 })
  await page.evaluate(() => {
    if (!viewer.display.active || device === oldDevice) throw Error('Could not reacquire HDR output')
    viewer.activate(true, true)
    viewer.activate(false)
    if (!document.querySelector('#world .display')) throw Error('New device did not present')
  })
  await page.evaluate(() => {
    const gl = viewer.canvas.getContext('webgl2')
    const draw = () => {
      viewer.invalidate()
      viewer.activate(true, true)
      viewer.activate(false)
      const rgba = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
      if (gl.getError() !== 0 || !rgba.some((v, i) => i % 4 !== 3 && v > 100))
        throw Error('Invalid standard output')
      return rgba
    }
    // A browser can support the destination and reject the source image.
    GPUQueue.prototype.copyExternalImageToTexture = () => {
      throw Error('Unsupported external image')
    }
    const fallback = draw()
    if (!viewer.display.failed || document.querySelector('#world .display'))
      throw Error('Failed display remained active')
    viewer.display.configure(false)
    const regular = draw()
    for (let i = 0; i < fallback.length; i++) {
      if (Math.abs(fallback[i] - regular[i]) > 1) throw Error('Fallback changed the standard grade')
    }
  })
  assert.deepEqual(errors, [])
  console.log('Extended output, device recovery and same-frame fallback verified')
} finally {
  await browser.close()
  await server.close()
}
