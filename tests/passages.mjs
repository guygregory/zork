// Aim at the actual passage from a reachable position. Do not let the
// floating compass labels stand in for the wall, walkway or stair itself.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { explore } from './atlas.mjs'
import { actions } from '../src/actions.ts'

const passages = [
  [27, 'up', 187, [-4.035, 0.714, 0.866], [-4.035, -1.125, 0, Math.PI], 177],
  [27, 'up', 187, [-3.252, 1.113, 2.462], [-1.563, 2.873, 0, 1.57], 177],
  [27, 'out', 85, [0, 1.512, -5.662], [0.116, -4.519, 0, 0], 243],
  [187, 'down', 27, [-3.2, -0.428, 2.474], [-3.067, 3.817, 0, 0], 177],
  [178, 'down', 111, [5.529, 0, 0.04]],
  [178, 'west', 123, [-6.512, 0, 0.25]],
  [178, 'south', 162, [3.716, 2.714, 9.008]],
  [178, 'north', 120, [-0.383, 1.692, -12.561], [-0.399, -5.381, 0.01, 0]],
  [111, 'up', 178, [-1.899, 0.725, -7.31]],
  [38, 'up', 176, [-2.481, 0.741, -2.834]],
  [3, 'down', 16, [2.967, 0.608, 0.25]],
  [106, 'up', 130, [-2.48, 1.286, 3.997], [0.33, 1.741, 0, 0], 177],
  [106, 'south', 175, [0, 1.36, 5.291], [0.238, 2.35, 0, 0], 222],
  [106, 'ne', 123, [4.935, 1.418, -4.396], [0.688, 1.784, 0, 0]],
  [247, 'east', 122, [5.311, 1.438, 0], [1.019, 0.448, 0, 0]],
  [247, 'north', 33, [0.614, 1.433, -6.818], [1.019, 0.448, 0, 0]],
  [162, 'east', 178, [6.041, 1.382, 0.59]],
  [162, 'sw', 175, [-4.513, 1.263, 4.391]],
  [162, 'nw', 123, [-5.537, 1.426, -5.195], [-1.764, 1.582, 0, 0]],
  [162, 'down', 205, [1.523, -0.413, 0.125], [1.4, 1.625, 0, 0], 177],
]
const { frames } = explore()
for (const [id, dir, room, , , item] of passages) {
  const exit = frames.get(id).exits.find((e) => e.dir === dir)
  assert.ok(exit)
  assert.equal(exit.to, room)
  if (item) {
    const s = frames.get(id)
    const prop = s.visible.find((o) => o.id === item)
    assert.equal(actions(prop, s)[0][1], dir)
  }
}
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5258, hmr: false, strictPort: true },
  logLevel: 'error',
  plugins: [
    {
      name: 'passage-inspection',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/world.ts')) return
        const hook = 'pose: () =>'
        assert.ok(code.includes(hook))
        return code.replace(hook, 'eye:camera, ' + hook)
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
  const errors = []
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    window.rig = world(document.getElementById('world'), () => {})
    rig.quality(0)
    rig.activate(false)
  })
  const misses = []
  for (const [id, dir, , aim, pose, item] of passages) {
    const matches = await page.evaluate(
      async ({ state, dir, aim, pose }) => {
        const graph = await rig.build(state, pose)
        graph.traverse((o) => {
          if (o.isSprite) o.visible = false
        })
        graph.updateMatrixWorld(true)
        const eye = rig.eye
        if (
          pose &&
          (!rig.canStand(pose[0], pose[1]) ||
            Math.hypot(pose[0] - eye.position.x, pose[1] - eye.position.z) > 0.01)
        )
          throw Error('Unreachable passage camera')
        eye.lookAt(...aim)
        eye.updateMatrixWorld(true)
        let count = 0
        for (let x = -2; x <= 2; x++)
          for (let y = -2; y <= 2; y++) if (rig.pick(x * 0.012, y * 0.012) === dir) count++
        return count
      },
      { state: frames.get(id), dir: item ?? dir, aim, pose },
    )
    const name = frames.get(id).name + ' ' + dir
    console.log(name, matches + '/25')
    if (matches < 7) misses.push(name)
  }
  assert.deepEqual(misses, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
