import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5194, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(-1600))
      console.error(m.text().slice(0, 1724))
    }
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  const leaves = await page.evaluate(async () => (await import('/tests/foliage-charts.js')).foliageCharts())
  console.log('Subpixel coverage', leaves)
  assert.equal(leaves.error, 0)
  assert.equal(leaves.single, 0, 'A direct draw retains the original cutout')
  assert.ok(leaves.intermediate > 100)
  assert.ok(Math.abs(leaves.coverage) < 0.06)
  assert.ok(leaves.after < leaves.before * 0.9, 'Covered edges approach a supersampled reference')
  const curves = await page.evaluate(async () => (await import('/tests/lamp-charts.js')).closeLight())
  console.log('Close light', JSON.stringify(curves))
  for (const [i, curve] of curves.entries()) {
    if (i < 2) {
      const [[stock, near]] = curve
      assert.ok(stock === 255 && near > 120 && near < 190, 'near light should retain detail')
      assert.ok(
        curve.every(([, v], j) => !j || v <= curve[j - 1][1]),
        'falloff must be monotonic',
      )
      const [pin, arm] = curve[3]
      assert.ok(arm > 0.42 * pin && arm < 0.6 * pin, 'arm’s length falloff must preserve contrast at 79 cm')
      assert.ok(curve[4][1] < 0.82 * curve[4][0], 'no hot ring just outside one metre')
    }
    for (const [a, b] of curve.slice(i === 2 ? 0 : 5))
      assert.equal(a, b, 'distant and stationary lamps use the native curve')
  }
  const panes = await page.evaluate(async () => (await import('/tests/lamp-charts.js')).glazing())
  const target = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 1, 1],
    [1, 1, 1],
  ]
  for (const face of panes) {
    assert.deepEqual(
      face.map((pixel) => pixel.map((v) => +(v > 90))),
      target,
      'projected glazing colours',
    )
  }
  assert.deepEqual(panes[0], panes[1])
  console.log('Stained glass', JSON.stringify(panes[0]))
  const gloss = await page.evaluate(async () => (await import('/tests/lamp-charts.js')).glaze())
  console.log('Local reflections', JSON.stringify(gloss))
  assert.ok(gloss.left[0] > 150 && gloss.left[1] === 0 && gloss.left[2] === 0)
  assert.deepEqual(gloss.right, [0, 0, gloss.left[0]])
  assert.ok(Math.abs(2 * gloss.middle[0] - gloss.left[0]) <= 2 && gloss.middle[2] === gloss.middle[0])
  assert.deepEqual(gloss.partition, gloss.right)
  assert.ok(gloss.both[0] === 0 && Math.abs(gloss.both[1] - 64) <= 1 && gloss.both[2] === 0)
  assert.deepEqual(gloss.outside, gloss.both)
  assert.deepEqual(gloss.roughStone, gloss.both)
  const bounced = await page.evaluate(async () => (await import('/tests/lamp-charts.js')).reflection())
  console.log('Reflected light', JSON.stringify(bounced))
  assert.ok(bounced.red[0] > 0.075 && bounced.red[0] > 12 * bounced.red[2])
  assert.ok(bounced.blue[2] > 0.075 && bounced.blue[2] > 12 * bounced.blue[0])
  assert.deepEqual(bounced.red, bounced.reopened)
  assert.ok(bounced.dividerDown.every((value) => value < bounced.red[0] * 0.02))
  assert.ok(bounced.away.every((value) => value < 0.001))
  assert.equal(bounced.off, null)
  const fog = await page.evaluate(async () => (await import('/tests/lamp-charts.js')).illuminatedAir())
  console.log('Light in air', JSON.stringify(fog))
  assert.ok(fog.full[0] > 0.0008 && fog.full[0] < 0.015)
  assert.ok(fog.full[2] > 0 && fog.full[0] > fog.full[1] && fog.full[1] > fog.full[2])
  assert.deepEqual(fog.restored, fog.full)
  assert.notDeepEqual(fog.drift, fog.full)
  for (const value of [fog.near[0], fog.partial[0]]) assert.ok(value > 0 && value < fog.full[0])
  for (const sample of [fog.away, fog.off, fog.stopped]) assert.deepEqual(sample, [0, 0, 0])
  assert.ok(Math.abs(fog.full[0] - fog.thin[0] * 2) < 0.00002)
  const rows = await page.evaluate(async () => (await import('/tests/lamp-charts.js')).charts())
  assert.deepEqual(errors, [])
  assert.equal(rows.length, 16)
  let worst = 0
  for (const [slot, { native, white, dark, off }] of rows.entries()) {
    for (let c = 0; c < 3; c++) {
      const label = 'lamp ' + slot + ' channel ' + c
      assert.ok(native[c] > 36 && native[c] < 252, label + ' invalid reference')
      worst = Math.max(worst, Math.abs(native[c] - white[c]))
      assert.ok(Math.abs(native[c] - white[c]) <= 1, label + ' changed unobstructed light')
      assert.ok(dark[c] >= 8 && dark[c] < white[c] * 0.56, label + ' failed to apply shadow')
      assert.equal(off[c], 0, label + ' failed to refresh a fading light')
    }
  }
  console.log('Verified', rows.length, 'shadow channels. Largest open-light deviation:', worst, 'of 255.')
  const result = await page.evaluate(async () => (await import('/tests/lamp-charts.js')).adaptation())
  console.log('Grey card test', JSON.stringify(result))
  const { base, bright, frozen, dim, fixed, cut, off } = result
  for (const v of frozen)
    assert.ok(Math.abs(v - bright.at(-1)) <= 1, 'Exposure moved during a lighting comparison')
  assert.ok(bright.at(-1) < base - 8 && dim.at(-1) > base + 8)
  assert.ok(Math.abs(bright[0] - base) > Math.abs(dim[0] - bright.at(-1)))
  assert.ok(bright.every((v, i) => !i || v <= bright[i - 1] + 1))
  assert.ok(dim.every((v, i) => !i || v >= dim[i - 1] - 1))
  for (const v of [fixed, cut, ...off]) assert.ok(Math.abs(v - base) <= 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
