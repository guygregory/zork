import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { regions } from '../src/regions.ts'
import { inMaze, record } from '../src/map.ts'
const rooms = JSON.parse(readFileSync('rooms.json', 'utf8'))
const mapped = new Set(regions.flatMap((r) => Object.keys(r.layout).map(Number)))
for (const r of rooms) {
  const secret = r.name === 'Maze' || /^DEAD-END-[1-4]$/.test(r.key)
  const step = { here: r.id, name: r.name }
  assert.equal(inMaze(step), secret, r.key)
  assert.equal(mapped.has(r.id), !secret, r.key)
  const doors = []
  record(doors, { here: 72, name: 'Ladder Bottom', exits: [] }, step, 'south')
  assert.equal(doors.length, Number(!secret && r.id !== 72), r.key)
}
const server = await createServer({
  server: { host: '127.0.0.1', port: 5182, strictPort: true, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
async function charts(touch) {
  const page = await browser.newPage({ hasTouch: touch, isMobile: touch })
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async (rooms) => {
    const { drawAtlas } = await import('/src/atlas.ts')
    const byName = new Map(rooms.map((r) => [r.key, r.id]))
    const routes = rooms.flatMap((r) =>
      r.exits
        .filter((e) => byName.has(e.target))
        .map((e) => ({ dir: e.dir.toLowerCase(), from: r.id, to: byName.get(e.target) })),
    )
    const panel = document.getElementById('panel')
    document.getElementById('shade').hidden = false
    document.getElementById('title').hidden = true
    const header = document.createElement('h2')
    header.innerText = 'Field map'
    panel.appendChild(header)
    drawAtlas(
      panel,
      { here: 64, exits: [{ dir: 'north' }] },
      Object.fromEntries(rooms.map((r) => [r.id, r.name])),
      routes,
      (d) => (window.destination = d),
    )
    await document.fonts.ready
  }, rooms)
  await page.locator('[data-room="137"]').click()
  assert.equal(await page.locator('[data-room="137"]').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('[data-room="64"]').getAttribute('aria-current'), 'location')
  assert.equal(await page.locator('.atlas-sheet [aria-pressed="true"]').count(), 1)
  await page.getByRole('button', { name: 'Go north' }).click()
  assert.equal(await page.evaluate(() => window.destination), 'north')
  const sizes = touch
    ? [
        [390, 674],
        [320, 568],
        [844, 390],
      ]
    : [
        [1280, 800],
        [900, 800],
      ]
  for (const [w, height] of sizes) {
    await page.setViewportSize({ width: w, height })
    const tabs = page.locator('.atlas-tabs button')
    assert.equal(await tabs.count(), regions.length)
    for (let i = 0; i < regions.length; i++) {
      if (touch) await tabs.nth(i).tap()
      else await tabs.nth(i).click()
      assert.equal(
        await page.locator('.atlas-sheet button[data-room]').count(),
        Object.keys(regions[i].layout).length,
      )
      const clashes = await page.locator('.atlas-sheet button').evaluateAll((nodes) => {
        const collisions = []
        nodes.forEach((a, i) => {
          const rect = a.getBoundingClientRect()
          if (a.closest('.atlas-viewport') && (rect.width < 44 || rect.height < 44))
            collisions.push([a.innerText, 'too small'])
          for (let k = 0; k < i; k++) {
            const other = nodes[k].getBoundingClientRect()
            if (
              rect.left < other.right &&
              rect.right > other.left &&
              rect.top < other.bottom &&
              rect.bottom > other.top
            )
              collisions.push([a.innerText, nodes[k].innerText])
          }
        })
        return collisions
      })
      if (clashes.length) errors.push([w, i, clashes])
      if (w === 1280) await page.screenshot({ path: '/tmp/atlas-screen-' + i + '.jpg' })
    }
  }
  assert.deepEqual(errors, [])
  await page.close()
}
try {
  await charts(false)
  await charts(true)
  console.log('Passed all six field maps at desktop and phone sizes, including contextual travel')
} finally {
  await browser.close()
  await server.close()
}
