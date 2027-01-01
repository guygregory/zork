// Link materials before frustum culling or occlusion can hide them.
// A rare branch of a material may be on the far side of a closed door.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { explore } from './atlas.mjs'
import { monitorSamplers } from './samplers.mjs'

const { frames, finale } = explore()
frames.set(0, finale)
const ids = process.env.ROOM_IDS?.split(',').map(Number) ?? [...frames.keys()]
const tiers = (process.env.TIERS || 'native,economy').split(',')
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5275, strictPort: true, hmr: false },
  logLevel: 'error',
  plugins: [
    {
      name: 'program-audit',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/world.ts')) return
        const loop = 'renderer.setAnimationLoop(frame)'
        assert.ok(code.includes(loop))
        // Link against the same output space that the player will use.
        // Ordinarily the first draw frees the previous room's programs.
        return code.replace(
          loop,
          `
      const scratch=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
      window.checkMaterials=(scene)=>{
        renderer.setRenderTarget(processing.active?scratch:null)
        try{return window.compileScene(renderer,scene,camera)}
        finally{
          renderer.setRenderTarget(null)
          for(const material of releaseLater)material.dispose()
          releaseLater.clear()
        }
      }`,
        )
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'],
})
try {
  const errors = []
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /INVALID_|Could not load|Missing material/.test(m.text()))
      errors.push(m.text().slice(-1240))
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url() + ' ' + r.status())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(monitorSamplers)
  await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    const verified = new WeakSet()
    window.compileScene = (renderer, scene, camera) => {
      const gl = renderer.getContext()
      const materials = renderer.compile(scene, camera)
      let linked = 0
      for (const item of renderer.info.programs) {
        const p = item.program
        if (verified.has(p)) continue
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
          const logs = gl
            .getAttachedShaders(p)
            ?.map((shader) => gl.getShaderInfoLog(shader))
            .join('\n')
          throw Error([item.name, item.cacheKey.slice(-136), gl.getProgramInfoLog(p), logs].join('\n'))
        }
        window.recordSamplers(gl, p)
        linked++
        verified.add(p)
      }
      return { linked, materials: materials.size, samplers: window.peakSamplers, error: gl.getError() }
    }
    window.viewer = world(document.getElementById('world'), () => {})
  })
  for (const tier of tiers) {
    assert.ok(['native', 'economy'].includes(tier))
    await page.evaluate((tier) => {
      const hd = tier === 'native'
      viewer.quality(hd ? 0 : 1.25)
      viewer.processing.configure(hd, hd)
      window.peakSamplers = 0
    }, tier)
    let linked = 0,
      materials = 0,
      peak = 0
    for (const id of ids) {
      const s = frames.get(id)
      assert.ok(s, 'No room ' + id)
      const label = [tier, id, s.name].join(' ')
      let report
      try {
        report = await page.evaluate(async (s) => window.checkMaterials(await viewer.build(s)), s)
      } catch (error) {
        throw Error(label + ' ' + error.message, { cause: error })
      }
      if (process.env.STATS) console.log(label, report)
      assert.deepEqual(errors, [], label + ' ' + errors.join(' '))
      assert.equal(report.error, 0, label)
      assert.ok(report.materials > 0, label)
      linked += report.linked
      materials += report.materials
      peak = Math.max(peak, report.samplers)
    }
    assert.ok(peak > 0 && peak <= 16 && linked > 0)
    console.log(
      tier,
      ids.length,
      'locations,',
      materials,
      'materials,',
      linked,
      'new links,',
      peak,
      'peak samplers',
    )
  }
} finally {
  await browser.close()
  await server.close()
}
