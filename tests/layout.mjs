// Check every entry point and the solid footing around it. Replay the
// route within rooms too, so a newly opened staircase, moving boat or
// removed prop cannot leave the player trapped at the original spawn.
import { explore } from './atlas.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const count = fs
  .readFileSync('tests/solution.txt', 'utf8')
  .trim()
  .split(/[;\n]+/).length
const { frames, extra, missing, finale } = explore(Array.from({ length: count + 1 }, (_, i) => i))
assert.deepEqual(missing, [])
assert.ok(finale.epilogue && finale.here === 244 && finale.score === 350)
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5188, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const errors = []
const resources = new Set()
const page = await browser.newPage()
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
  resources.add(new URL(r.url()).pathname)
})
page.on('console', (m) => {
  if (m.type() === 'error' || /Could not load|Missing material|INVALID_/.test(m.text()))
    errors.push(m.text().slice(-520))
})
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async (production) => {
    const { world } = await import('/src/world.ts')
    window.viewer = world(document.getElementById('world'), () => {}, !production)
    if (production) viewer.quality(0)
    window.summary = (room) => {
      let faces = 0
      const summary = new Map()
      room.traverse((o) => {
        if (!o.isMesh) return
        const n = ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) * (o.count || 1)
        const key = o.material?.map?.name || o.geometry.attributes.position.count
        faces += n
        summary.set(key, (summary.get(key) || 0) + n)
      })
      return { faces, top: [...summary.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8) }
    }
  }, !!process.env.GRAPHICS)
  // Scan only on request. One run can include several hundred million
  // vertices. Use weak references so visiting the next room can evict
  // earlier meshes, and rescan shared buffers after an animation update.
  const inspect = process.env.FINITE === '1'
  if (inspect)
    await page.evaluate(() => {
      const checked = new WeakMap()
      window.inspected = { buffers: 0, locations: 0, objects: 0 }
      window.validateGeometry = (scene, name) => {
        const assert = (test, reason) => {
          if (!test) throw Error(name + ' – ' + reason)
        }
        function finite(array, label) {
          for (let i = 0; i < array.length; i++) {
            if (!Number.isFinite(array[i])) throw Error(name + ' – nonfinite ' + label + ' at ' + i)
          }
        }
        const buffer = (attribute, label) => {
          if (!attribute) return
          const source = attribute.isInterleavedBufferAttribute ? attribute.data : attribute
          if (checked.get(source) === source.version && checked.has(source)) return
          finite(source.array, label)
          window.inspected.buffers++
          checked.set(source, source.version)
        }
        scene.updateMatrixWorld(true)
        scene.traverse((node) => {
          finite(node.matrixWorld.elements, node.name || 'transform')
          if (!node.geometry) return
          window.inspected.objects++
          const { attributes, index, boundingSphere } = node.geometry
          const count = attributes.position?.count
          assert(Number.isInteger(count), 'Missing positions on ' + (node.name || node.type))
          if (index && checked.get(index) !== index.version) {
            for (let i = 0; i < index.count; i++) {
              if (index.array[i] >= count) throw Error(name + ' – vertex ' + index.array[i] + ' of ' + count)
            }
            checked.set(index, index.version)
          }
          for (const [key, attr] of Object.entries(attributes)) buffer(attr, key)
          if (node.isInstancedMesh) {
            assert(node.count <= node.instanceMatrix.count, 'Too many instances')
            buffer(node.instanceMatrix, 'instance transform')
            buffer(node.instanceColor, 'instance colour')
          }
          if (boundingSphere) finite([...boundingSphere.center, boundingSphere.radius], 'bounds')
        })
        window.inspected.locations++
      }
    })
  const subset = process.env.ROOM_IDS?.split(',').map(Number)
  // Restores made before the new geometry existed used a generic
  // starting point in most rooms. Exercise the real build and collision paths.
  const legacy = process.env.LEGACY === '1'
  const bad = []
  let moved = 0
  const visited = new Set()
  const route = legacy ? [...frames] : [...extra, ...frames]
  if (inspect) route.push([0, finale])
  for (const [step, s] of route) {
    if (subset && !subset.includes(s.epilogue ? 0 : s.here)) continue
    const reset = typeof step === 'number'
    if ((reset && visited.has(s.here) && !s.epilogue) || (process.env.GRAPHICS && !reset)) continue
    if (!s.dark && !s.epilogue) visited.add(s.here)
    const stats = await page.evaluate(
      async ({ s, reset, detail, picking, legacy }) => {
        const start = performance.now()
        const old = {
          64: [-3.78, 6.17],
          137: [-1.3, 5.4],
          209: [-1.3, 5.4],
          85: [-1.3, 5.4],
          21: [0, 2.22],
          22: [0, 2.22],
          52: [0, -3.72],
          110: [0, -3.72],
          247: [2.1, 2.8],
        }[s.here] || [0, 3.8]
        const graph = await viewer.build(s, legacy ? [...old, -0.123, 0.457] : undefined, reset)
        window.validateGeometry?.(graph, s.name)
        if (s.epilogue) return
        const [x, z, pitch, yaw] = viewer.pose()
        const moved = legacy && (x !== old[0] || z !== old[1])
        if (legacy) {
          if (pitch !== -0.123 || yaw !== 0.457) throw Error('Changed saved orientation')
          if (moved && viewer.canStand(...old)) throw Error('Changed a valid position in ' + s.name)
        }
        if (s.dark) return
        // The route visits the Timber Room twice. The lamp stays on the
        // floor while the player passes through the gap.
        const { beam, lamp, placedLamp } = graph.userData.field
        const hand = s.inventory.some((item) => [146, 12, 26, 17].includes(item.id) && item.lit)
        const loose = s.visible.some((item) => item.id === 146 && item.lit)
        if (
          lamp.visible !== hand ||
          beam.visible !== hand ||
          lamp.intensity > 0 !== hand ||
          beam.intensity > 0 !== hand
        )
          throw Error('Carried light disagrees with the inventory in ' + s.name)
        if (!!placedLamp !== loose) throw Error('Wrong number of lights from the brass lamp in ' + s.name)
        if (loose) {
          const fixture = placedLamp.parent?.parent
          if (fixture?.userData.id !== 146 || placedLamp.intensity <= 0 || !placedLamp.userData.portable)
            throw Error('Emitter detached from the placed lantern')
          const { placeLamp } = await import('/src/atmosphere.ts')
          const eye = beam.shadow.camera.clone()
          const start = placedLamp.getWorldPosition(eye.position.clone())
          const bulb = fixture.localToWorld(eye.position.clone().set(0, 0.042 + 2.12 * 0.082, 0))
          if (start.distanceTo(bulb) > 1e-6) throw Error('Light displaced from the bulb')
          eye.position.set(-1.2, 1.6, 1.12)
          eye.rotation.set(0.172, -2.38, 0)
          placeLamp(graph.userData.field, eye)
          if (start.distanceTo(placedLamp.getWorldPosition(eye.position.clone())) > 1e-6)
            throw Error('Placed lamp moved with camera')
        }
        if (s.rainbow && [47, 125].includes(s.here)) {
          const { start, end, drop, pathY, pathZ } = await import('/src/prism.ts')
          const west = s.here === 47
          const at = west ? end : start
          const x0 = west ? end + 1.814 : start - 3.384
          const z0 = west ? pathZ(end) - 1.817 : 20.864
          const y0 = west ? drop + 0.236 : 1.06
          let last
          for (let i = 0; i <= 32; i++) {
            const u = at + (west ? -1 : 1) * i * 0.112
            const x = u - x0,
              z = pathZ(u) - z0
            if (!viewer.canStand(x, z)) throw Error(s.here + ' blocked rainbow stair ' + i)
            const height = graph.userData.ground(x, z)
            if (i >= 2 && Math.abs(height + y0 - pathY(u)) > 1e-6) throw Error('Mismatch underfoot')
            if (i && Math.abs(height - last) > 0.146) throw Error('Abrupt landing in ' + s.here)
            if (i > 3 && viewer.canStand(x, z + 1.577)) throw Error('Can pass through the handrail')
            last = height
          }
        }
        if (s.here === 178 && !viewer.canStand(0, 8.32)) throw Error('Blocked dam save position')
        if (s.here === 123) {
          const angle = 0.738
          for (const side of [-1, 1]) {
            for (let i = -8; i <= 23; i++) {
              const u = side * (5.378 - i * 0.131 * Math.sin(angle)),
                v = 5.117 - i * 0.131 * Math.cos(angle)
              if (!viewer.canStand(u, v)) throw Error('Blocked diagonal gallery ' + [side, i, u, v])
            }
            for (const d of [-1, 1]) {
              const u = side * (5.378 - d * 1.871 * Math.cos(angle) + 0.291 * Math.sin(angle))
              const v = 5.117 + d * 1.871 * Math.sin(angle) + 0.291 * Math.cos(angle)
              if (viewer.canStand(u, v)) throw Error('Open pier ' + [u, v])
            }
          }
        }
        const ok = viewer.canStand(x, z)
        let around = 0
        for (let i = 0; i < 16; i++) {
          const a = (Math.PI * i) / 8
          if (viewer.canStand(x + 0.19 * Math.sin(a), z + 0.19 * Math.cos(a))) around++
        }
        const time = Math.round(performance.now() - start)
        const measure = {}
        if (picking) {
          const trials = []
          let seen = 0
          for (let i = 0; i < 65; i++) {
            // Fixed sequence to compare pointer latency across scene revisions.
            const x = ((i % 5) - 2) * 0.21,
              y = (((i * 7) % 13) - 6) * 0.107
            const t = performance.now()
            if (viewer.pick(x, y)) seen++
            trials.push(performance.now() - t)
          }
          trials.sort((a, b) => a - b)
          Object.assign(measure, { seen, ms50: trials[32], ms95: trials[61], max: trials[64] })
        }
        return {
          ok,
          around,
          x,
          z,
          time,
          moved,
          memory: viewer.stats().activeMiB,
          ...measure,
          ...(detail ? summary(graph) : {}),
        }
      },
      { s, reset, legacy, detail: !!process.env.STATS, picking: !!process.env.PICK },
    )
    assert.deepEqual(errors, [])
    if (!stats) continue
    if (stats.moved) moved++
    if (process.env.STATS) console.log(step, s.here, s.name, JSON.stringify(stats))
    if (!stats.ok || stats.around < 3) {
      console.log('Blocked', step, s.here, s.name, stats.x, stats.z, stats.around)
      bad.push(step)
    }
  }
  if (inspect) console.log('Inspected', await page.evaluate(() => window.inspected))
  if (process.env.ASSETS) fs.writeFileSync(process.env.ASSETS, [...resources].sort().join('\n') + '\n')
  assert.deepEqual(bad, [])
  if (!subset) assert.equal(visited.size, 110)
  if (legacy)
    console.log('Restored', visited.size, 'older entry points, correcting', moved, 'blocked positions')
  else
    console.log('Tested player movement at entry in', visited.size, 'locations and across the winning route')
} finally {
  await browser.close()
  await server.close()
}
