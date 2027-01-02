// Load real Release 119 saves at the approaches and drive the same keys
// and DOM as the player. No test hooks or simulated clock in the game.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { ZVM } from 'ifvms'
import { game } from '../src/vm.js'
import { crossingTime, travelSpeed } from '../src/walking.ts'
import { watchApproach, checkApproach } from './exit-walk.mjs'

const server = process.env.URL ? null : await preview({ preview: { port: 4192, strictPort: true } })
const url = process.env.URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 768, height: 480 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(120000)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-300))
})
await page.addInitScript(watchApproach)
await page.addInitScript(() => {
  if (!localStorage.options)
    localStorage.options = JSON.stringify({ mute: true, resolution: 0.5, hdr: false })
  window.labels = []
  new MutationObserver(() => {
    const label = document.querySelector('#loading span')
    if (label && window.labels.at(-1) !== label.textContent) window.labels.push(label.textContent)
  }).observe(document, { subtree: true, childList: true, characterData: true })
})
const hud = page.locator('#hud')
const target = page.locator('#target.walking')
const serial = () => page.locator('body').getAttribute('data-serial')
const press = (key) => page.keyboard.press(key)
const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
const changed = async (old) => {
  await page.waitForFunction((v) => document.body.dataset.serial !== v, old)
  assert.equal(+(await serial()), Number(old) + 1)
  assert.deepEqual(errors, [])
}
const snap = async (name) => {
  if (process.env.CAPTURE_DIR)
    await page.screenshot({ path: process.env.CAPTURE_DIR + '/' + name + '.jpg', quality: 94 })
}
const source = new Uint8Array(fs.readFileSync('public/zork.z3'))
async function load(input, pose, first = false) {
  const world = game(ZVM, source.slice())
  world.send()
  for (const cmd of input) world.send(cmd)
  const { name, score, moves, dark } = world.snapshot()
  assert.ok(!dark)
  const slot = first ? 'auto' : 'quick'
  const saved = {
    version: 1,
    save: world.save(),
    pose,
    name,
    score,
    moves,
    history: [],
    edges: [],
    routes: [],
    visited: { [world.snapshot().here]: name },
  }
  await page.evaluate(
    async ({ saved, slot }) => {
      const request = indexedDB.open('keyval-store')
      await new Promise((resolve, reject) => {
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('keyval', 'readwrite')
          tx.objectStore('keyval').put(saved, slot)
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)
        }
        request.onerror = () => reject(request.error)
      })
    },
    { saved, slot },
  )
  if (first) {
    await page.reload()
    await click('Continue')
    await hud.waitFor()
  } else {
    const before = await serial()
    await press('F9')
    await changed(before)
  }
  assert.equal(await page.locator('#region').textContent(), name)
}
async function startWalking(text, key = 'w') {
  await page.keyboard.down(key)
  await target.waitFor()
  const [verb, binding, hint] = await target.evaluate((node) =>
    ['b', 'kbd', 'small'].map((tag) => node.querySelector(tag)?.textContent),
  )
  assert.equal(verb, text)
  assert.equal(binding, key.toUpperCase())
  assert.match(hint, /release to stop/i)
}
async function walk(text, room, key = 'w', capture) {
  const before = await serial()
  const time = Date.now()
  await startWalking(text, key)
  // Capture a completed walk. Saving a screenshot during the release
  // test can hold W long enough to cross on a busy software renderer.
  if (capture) await snap(capture)
  await changed(before)
  assert.ok(Date.now() - time >= crossingTime - 40)
  assert.equal(await page.locator('#region').textContent(), room)
  // Repeated keydowns can arrive while the player is still holding W.
  await page.keyboard.down(key)
  assert.equal(await page.locator('#story.aside').count(), 0)
  assert.equal(await target.count(), 0)
  await page.keyboard.up(key)
  console.log(text, '→', room)
}

try {
  await page.goto(url)
  await page.getByRole('button', { name: 'New Game' }).waitFor()
  const north = ['north']
  const back = [...north, 'east']
  const open = [...back, 'open window']
  const kitchen = [...open, 'in']
  const living = [...kitchen, 'west']
  const lamp = [...living, 'take lantern', 'turn on lantern']
  await load(north, [-4.91, 0, 0, Math.PI / 2], true)
  assert.deepEqual(await page.evaluate(() => window.labels), ['Loading'])
  assert.deepEqual(await page.locator('#tools button').allTextContents(), [
    'EAction',
    'RNearby',
    'TabInventory',
    'TTravel',
    'CControls',
    'EscMenu',
  ])
  await snap('bar')
  await click('Controls')
  await snap('controls')
  assert.equal(await page.locator('#heading').textContent(), 'Controls')
  await press('c')
  await press('c')
  assert.equal(await page.locator('#heading').textContent(), 'Controls')
  await press('Escape')
  for (const [key, panel] of [
    ['t', 'Travel'],
    ['Space', 'Travel'],
    ['j', 'Journal'],
    ['o', 'Adventure paused'],
  ]) {
    await press(key)
    assert.equal(await page.locator('#heading').textContent(), panel)
    await press('Escape')
  }
  const initial = await serial()
  await startWalking('Going East')
  await page.keyboard.up('w')
  await target.waitFor({ state: 'hidden' })
  assert.equal(await serial(), initial)
  await startWalking('Going East')
  await page.keyboard.down('a')
  await target.waitFor({ state: 'hidden' })
  await page.keyboard.up('w')
  await page.keyboard.up('a')
  await startWalking('Going East')
  await press('c')
  await page.keyboard.up('w')
  await press('c')
  await startWalking('Going East')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.keyboard.up('w')
  await page.waitForTimeout(crossingTime + 100)
  assert.equal(await serial(), initial)
  assert.equal(await target.count(), 0)
  console.log('Passed loading, controls and cancellation by release, strafe, menu and focus loss')
  await walk('Going East', 'Behind House', 'w', 'going')
  for (const running of [false, true]) {
    await load(north, [0, 0, 0, Math.PI / 2])
    await page.evaluate(() => window.startWalkTrace())
    if (running) await page.keyboard.down('Shift')
    await walk('Going East', 'Behind House')
    if (running) await page.keyboard.up('Shift')
    await checkApproach(page, travelSpeed(running))
  }
  await load(back, [3.228, -4.8, 0, 0])
  const closed = await serial()
  await page.keyboard.down('w')
  await page.waitForTimeout(crossingTime + 850)
  await page.keyboard.up('w')
  assert.equal(await serial(), closed)
  assert.equal(await target.count(), 0)
  assert.match(await page.locator('#target').textContent(), /open.*window/i)
  await click('Action')
  await changed(closed)
  await walk('Climbing inside', 'Kitchen')
  await load(kitchen, [0, -4.03, 0, 0])
  await walk('Climbing outside', 'Behind House')
  await load(kitchen, [-4.035, -1.48, 0.48, Math.PI])
  await snap('stair')
  await walk('Climbing up', 'Darkness')
  await load([...lamp, 'east', 'up'], [-3.2, 4.13, -0.57, 0])
  await walk('Climbing down', 'Kitchen')
  await load(kitchen, [0, 3.61, 0, Math.PI])
  await walk('Going West', 'Living Room')
  await load([...lamp, 'move rug', 'open trapdoor'], [0, 2.58, -0.72, 0])
  await walk('Climbing down', 'Cellar')
  const old = await serial()
  await press('m')
  await changed(old)
  assert.deepEqual(errors, [])
  console.log('Passed closed-window safety, Action, walk-through travel and Wait')

  await load([], [-5, 0, 0, Math.PI / 2])
  await walk('Going North', 'North of House')
  // Resume just beyond the North sign on the diagonal from the
  // opening view. The edge is still over a metre ahead.
  const heading = Math.atan2(2.82, 6.17)
  await load([], [-6.6 - Math.sin(heading) * 0.4, -Math.cos(heading) * 0.4, 0, heading])
  await walk('Going North', 'North of House')
  await load([], [5, 0, 0, -Math.PI / 2])
  await walk('Going South', 'South of House')
  await load(['south', 'south'], [-3.4, -3.4, 0, Math.PI / 4])
  await walk('Going NW', 'South of House')

  const east = [-4.91, 0, 0, Math.PI / 2]
  await load(north, east)
  const before = await serial()
  await startWalking('Going East')
  await page.mouse.move(98, 220)
  await page.mouse.down()
  await page.mouse.move(626, 220)
  await page.mouse.up()
  await target.waitFor({ state: 'hidden' })
  await page.keyboard.up('w')
  assert.equal(await serial(), before)
  const toggle = async () => {
    await press('Escape')
    await click('Settings')
    await click('Walk through exits')
    await press('Escape')
  }
  await toggle()
  await load(north, east)
  const off = await serial()
  await page.keyboard.down('w')
  await page.waitForTimeout(crossingTime + 800)
  await page.keyboard.up('w')
  assert.equal(await serial(), off)
  assert.equal(await target.count(), 0)
  await toggle()
  console.log('Passed turning away and turning off Walk through exits')

  // Simulate a returning player with custom assignments from v0.5.
  await page.evaluate(() => {
    localStorage.options = JSON.stringify({
      mute: true,
      resolution: 0.5,
      hdr: false,
      keys: { KeyW: 'KeyZ', KeyM: 'KeyP', KeyT: 'KeyL', KeyE: 'KeyC', KeyJ: 'KeyO' },
    })
  })
  await load(north, east, true)
  const shortcut = (action) =>
    page.getByRole('button', { name: action, exact: true }).getAttribute('aria-keyshortcuts')
  assert.equal(await shortcut('Action'), 'C')
  assert.equal(await shortcut('Travel'), 'P')
  const controls = (await shortcut('Controls')).toLowerCase()
  assert.notEqual(controls, 'c')
  await press(controls)
  assert.equal(await page.locator('#heading').textContent(), 'Controls')
  await press(controls)
  // A custom assignment takes priority over the default Options alias.
  await press('o')
  assert.equal(await page.locator('#heading').textContent(), 'Journal')
  await press('Escape')
  await press('p')
  assert.equal(await page.locator('#heading').textContent(), 'Travel')
  await press('Escape')
  await walk('Going East', 'Behind House', 'z')
  console.log('Passed custom Forward, Action, Travel and Controls keys after upgrading')
} catch (e) {
  console.error(
    errors,
    await page
      .locator('body')
      .innerText()
      .catch(() => ''),
  )
  await snap('failed')
  throw e
} finally {
  await browser.close()
  await server?.close()
}
