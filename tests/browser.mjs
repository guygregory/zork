import { preview } from 'vite'
const touch = process.env.TOUCH === '1'
const server = await preview({ preview: { port: touch ? 4174 : 4173, strictPort: true } })
// Use a local production build. Inject the same test-only random stream as
// solution.mjs into the dedicated worker. Drive only the visible action menus.
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { game } from '../src/vm.js'
import { ZVM } from 'ifvms'
import { actions, combine } from '../src/actions.ts'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage(
  touch
    ? { viewport: { width: 390, height: 674 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 810, height: 540 } },
)
const press = (button) => (touch ? button.tap() : button.click())
const newGame = () => press(page.getByRole('button', { name: 'New Game' }))

// Exercise the entire route without a keyboard or hidden DOM clicks.
// Some combinations live under Other actions and must be expanded first.
async function touchTurn(key, ids, cmd) {
  if (await page.locator('#shade').isVisible()) await page.locator('#close').tap()
  const tool = { KeyT: 'Travel', Tab: 'Inventory', KeyR: 'Nearby', KeyV: 'Nearby' }[key]
  await page.locator('#tools [aria-label="' + tool + '"]').tap()
  const panel = page.locator('#panel')
  if (key === 'KeyV') await panel.getByRole('button', { name: 'Speech & gestures' }).tap()
  for (const id of ids)
    await panel
      .locator('[data-object="' + id + '"]')
      .first()
      .tap()
  const action = panel.locator('[data-action="' + cmd + '"]').first()
  if (!(await action.isVisible()))
    await panel
      .locator('details')
      .filter({ has: page.locator('[data-action="' + cmd + '"]') })
      .locator('summary')
      .tap()
  await action.tap()
}
// Software WebGL can spend the first visit linking dozens of programs.
page.setDefaultTimeout(150000)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.error(m.text().slice(0, 290))
  }
})
await page.route('**/worker-*.js', async (route) => {
  const response = await route.fetch()
  await route.fulfill({
    response,
    body:
      'let randomSeed=123456;Math.random=()=>((randomSeed=Math.imul(randomSeed,1664525)+1013904223>>>0)/4294967296);\n' +
      (await response.text()),
  })
})
await page.addInitScript(() => {
  localStorage.setItem('options', JSON.stringify({ mute: true, resolution: 0.5 }))
  // Observe the bundled game. Inlining can change the closures retained
  // by a model cache, so testing individual scene builders isn't enough.
  const scenes = []
  window.__THREE_DEVTOOLS__ = new EventTarget()
  window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
    if (detail.isScene) scenes.push(new WeakRef(detail))
  })
  window.liveRooms = () =>
    scenes.filter((ref) => {
      const scene = ref.deref()
      return scene && Object.hasOwn(scene.userData, 'economy')
    }).length
})
async function checkRooms(serial) {
  // Render the new scene before checking for references to its predecessor.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  await page.requestGC()
  const rooms = await page.evaluate(() => window.liveRooms())
  console.log('Room scenes still in memory after', serial - 1, 'commands', rooms)
  assert.ok(rooms > 0 && rooms <= 2, 'Expected the current room and at most one transition')
}
const cmds = fs
  .readFileSync('tests/solution.txt', 'utf8')
  .trim()
  .split(/[;\n]+/)
const g = game(ZVM, fs.readFileSync('public/zork.z3'))
let seed = 123456
const original = Math.random
const advance = (cmd) => {
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  try {
    return g.send(cmd)
  } finally {
    Math.random = original
  }
}
advance()
try {
  await page.goto(server.resolvedUrls.local[0])
  await newGame()
  if (touch) {
    // Open the shortcuts once. They should stay open for the whole route.
    await page.locator('#tools [aria-label="Menu"]').tap()
  }
  let serial = 1
  for (const cmd of cmds) {
    await page.waitForFunction((i) => Number(document.body.dataset.serial) === i, serial)
    if (serial === 12 || serial % 100 === 0) await checkRooms(serial)
    const state = g.snapshot(),
      items = state.visible.concat(state.inventory)
    let key = 'KeyV',
      ids = []
    if (state.exits.some((x) => x.dir === cmd)) key = 'KeyT'
    else if (cmd === 'look') key = 'KeyR'
    else {
      const direct = items.find((x) => actions(x, state).some(([, c]) => c === cmd))
      if (direct) ids = [direct.id]
      else if (cmd.includes(' ')) {
        outer: for (const a of items)
          for (const b of items) {
            if (combine(a, b).some(([, c]) => c === cmd)) {
              ids = [a.id, b.id]
              break outer
            }
          }
      }
      if (ids.length) key = state.inventory.some((o) => o.id === ids[0]) ? 'Tab' : 'KeyR'
    }
    if (serial % 20 === 1) console.log(serial, state.name, cmd, state.score)
    if (touch) await touchTurn(key, ids, cmd)
    else
      await page.evaluate(
        ({ ids, key, cmd, moves }) => {
          const choose = (sel) => {
            const x = document.querySelector('#panel ' + sel)
            if (!x)
              throw Error(moves + ' ' + cmd + ' missing ' + sel + ' ' + document.body.innerText.slice(-400))
            x.click()
          }
          if (!document.querySelector('#shade').hidden) choose('#close')
          window.dispatchEvent(new KeyboardEvent('keydown', { code: key }))
          window.dispatchEvent(new KeyboardEvent('keyup', { code: key }))
          for (const id of ids) choose('[data-object="' + id + '"]')
          choose('[data-action="' + cmd + '"]')
        },
        { ids, key, cmd, moves: state.moves },
      )
    advance(cmd)
    serial++
  }
  await page.waitForFunction((i) => Number(document.body.dataset.serial) === i, serial)
  assert.match(await page.locator('#panel').innerText(), /Master Adventurer/i)
  assert.match(await page.locator('#score').innerText(), /350 \/ 350/)
  await page.waitForSelector('#shade.finale:visible')
  assert.ok(await page.locator('#hud').isHidden())
  if (touch) {
    const gap = await page
      .locator('#heading')
      .evaluate((h) => h.nextElementSibling.getBoundingClientRect().top - h.getBoundingClientRect().bottom)
    assert.ok(gap >= 6, 'The ending title covers the first line')
  }
  if (process.env.CAPTURE_DIR) {
    fs.mkdirSync(process.env.CAPTURE_DIR, { recursive: true })
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.animationName === 'ending')
          .map((a) => a.finished),
      ),
    )
    await page.screenshot({ path: process.env.CAPTURE_DIR + '/ending.jpg', quality: 95 })
  }
  const finaleTurn = await page.locator('body').getAttribute('data-serial')
  const look = page.getByRole('button', { name: 'Look around' })
  await press(look)
  await page.waitForSelector('#backToEnding:visible')
  assert.ok(await page.locator('#shade').isHidden())
  if (touch) await page.touchscreen.tap(184, 276)
  else {
    await page.mouse.move(183, 231)
    await page.mouse.down()
    await page.mouse.move(396, 197)
    await page.mouse.up()
    await page.keyboard.press('KeyW')
    await page.keyboard.press('KeyR')
    assert.ok(await page.locator('#shade').isHidden())
    await page.keyboard.press('Escape')
  }
  await page.waitForSelector('#shade.finale:visible')
  assert.ok(await look.evaluate((el) => document.activeElement === el))
  await press(look)
  await press(page.getByRole('button', { name: 'Return to ending' }))
  await page.waitForSelector('#shade.finale:visible')
  assert.equal(await page.locator('body').getAttribute('data-serial'), finaleTurn)
  if (touch) await page.locator('#close').tap()
  else await page.keyboard.press('Escape')
  await page.waitForSelector('#title:visible')
  await newGame()
  await page.waitForSelector('#hud:visible')
  assert.match(await page.locator('#region').innerText(), /West of House/i)
  assert.match(await page.locator('#score').innerText(), /Score 0/i)
  assert.deepEqual(errors, [])
  console.log(
    'Completed through browser action menus',
    touch ? 'using touch only' : 'using desktop shortcuts',
  )
} finally {
  await browser.close()
  server.httpServer.closeAllConnections()
  server.httpServer.close()
}
