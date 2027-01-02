// Use independent touch IDs through the browser's input pipeline. A pair
// of clicks can't catch lost pointer capture, page zoom or ghost actions.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { ZVM } from 'ifvms'
import { game } from '../src/vm.js'
import { crossingTime, travelSpeed } from '../src/walking.ts'
import { deflection } from '../src/touch.ts'
import { watchApproach, checkApproach } from './exit-walk.mjs'

const server = process.env.URL ? null : await preview({ preview: { port: 4193, strictPort: true } })
const url = process.env.URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const portrait = { width: 390, height: 674 }
const page = await browser.newPage({
  viewport: portrait,
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
})
const cdp = await page.context().newCDPSession(page)
page.setDefaultTimeout(150000)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(-300))
})
await page.addInitScript(watchApproach)
await page.addInitScript(() => {
  // Read the actual direction sprite. The action prompt alone can't
  // distinguish a visible marker from one hidden by the crosshair.
  const scenes = []
  window.__THREE_DEVTOOLS__ ??= new EventTarget()
  window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
    if (detail.isScene) scenes.push(new WeakRef(detail))
  })
  window.signVisible = (dir) =>
    scenes.some((ref) =>
      ref
        .deref()
        ?.children.some(
          (group) =>
            group.userData.id === dir &&
            group.children.some((s) => s.isSprite && s.visible && s.material.opacity > 0.5),
        ),
    )

  if (!localStorage.options)
    localStorage.options = JSON.stringify({ mute: true, resolution: 0.5, hdr: false })
})

const button = (name) => page.getByRole('button', { name, exact: true }).first()
const tap = (name) => button(name).tap()
const heading = () => page.locator('#heading').textContent({ timeout: 12000 })
const serial = () => page.locator('body').getAttribute('data-serial')
async function changed(old) {
  await page.waitForFunction((x) => document.body.dataset.serial !== x, old)
  assert.equal(Number(await serial()), Number(old) + 1)
  assert.deepEqual(errors, [])
}

// Save files let us inspect the actual pose and stage real story states.
// The quick slots are instrumentation. We also check paired-keyboard shortcuts.
function slot(key, value) {
  return page.evaluate(
    async ({ key, value }) => {
      const request = indexedDB.open('keyval-store')
      return new Promise((resolve, reject) => {
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('keyval', value ? 'readwrite' : 'readonly')
          const store = tx.objectStore('keyval')
          const op = value ? store.put(value, key) : store.get(key)
          tx.oncomplete = () => {
            db.close()
            resolve(op.result)
          }
          tx.onerror = () => reject(tx.error)
        }
        request.onerror = () => reject(request.error)
      })
    },
    { key, value },
  )
}
const pose = async () => {
  await page.keyboard.press('F5')
  return (await slot('quick')).pose
}
const source = new Uint8Array(fs.readFileSync('public/zork.z3'))
async function load(commands, position) {
  const world = game(ZVM, source.slice())
  world.send()
  for (const cmd of commands) world.send(cmd)
  const { name, score, moves, here } = world.snapshot()
  await slot('quick', {
    version: 1,
    save: world.save(),
    pose: position,
    name,
    score,
    moves,
    history: [],
    edges: [],
    routes: [],
    visited: { [here]: name },
  })
  const before = await serial()
  await page.keyboard.press('F9')
  await changed(before)
  assert.equal(await page.locator('#region').textContent(), name)
}

const touch = (type, ...touchPoints) =>
  cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
const start = (...points) => touch('Start', ...points)
const move = (...points) => touch('Move', ...points)
// CDP expects the lifted contact here, or no points to lift all fingers.
const end = (...points) => touch('End', ...points)
const point = async (selector, id = 1) => {
  const box = await page.locator(selector).boundingBox()
  assert.ok(box, selector)
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2), id }
}
const frames = (count = 3) =>
  page.evaluate(async (n) => {
    for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r))
  }, count)
const still = async () => {
  assert.equal(await page.locator('#joystick.engaged, #hud.moving, .touch-down, #target.walking').count(), 0)
}
async function layout() {
  const issues = await page.evaluate(async () => {
    await document.fonts.ready
    const get = (s) => document.querySelector(s)
    const box = (s) => get(s).getBoundingClientRect()
    const issues = []
    const regions = ['#region', '#score', '#tools', '#target', '#reticle', '#joystick', '#story']
    if (get('#objectName').textContent) regions.push('#objectName')
    if (!get('#shortcuts').inert)
      document
        .querySelectorAll('#shortcuts button')
        .forEach((_, i) => regions.push('#shortcuts button:nth-child(' + (i + 1) + ')'))
    for (const [i, id] of regions.entries()) {
      const a = box(id)
      if (!a.width || a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight)
        issues.push(id + ' clipped')
      for (const other of regions.slice(i + 1)) {
        const b = box(other)
        if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
          issues.push(id + ' overlaps ' + other)
      }
    }
    const name = get('#target small')
    if (name && name.scrollHeight > name.clientHeight && getComputedStyle(name).overflowY === 'hidden')
      issues.push('action clips descenders')
    const action = box('#target')
    if (action.right < innerWidth - 32 || action.bottom < innerHeight - 32 || action.top < innerHeight / 2)
      issues.push('action out of thumb reach')
    if (action.left < box('#joystick').right + 8) issues.push('insufficient space between thumbs')
    if (box('#tools').right < innerWidth - 30 || box('#tools').top > 30) issues.push('shortcuts moved')
    const stick = box('#joystick')
    const centre = (stick.top + stick.bottom) / 2
    if (stick.left > 40 || centre < 0.55 * innerHeight || centre > 0.83 * innerHeight)
      issues.push('stick moved')
    for (const b of document.querySelectorAll('#tools button,#target')) {
      if (b.offsetWidth < 44 || b.offsetHeight < 44 || b.scrollWidth > b.clientWidth + 1)
        issues.push('bad tap target ' + b.innerText)
    }
    if (document.querySelector('kbd,[aria-keyshortcuts]') || box('#full').width || box('#sound').width)
      issues.push('desktop controls')
    return issues
  })
  assert.deepEqual(issues, [])
}
async function spread() {
  const a = { x: 155, y: 391, id: 1 },
    b = { x: 235, y: 391, id: 2 }
  await start(a, b)
  for (let i = 1; i <= 6; i++) await move({ ...a, x: a.x - i * 19 }, { ...b, x: b.x + i * 19 })
  await end()
  await frames()
  assert.equal(await page.evaluate(() => visualViewport.scale), 1)
}
try {
  await page.goto(url)
  await button('New Game').waitFor()
  assert.equal(await page.locator('html.touch').count(), 1)
  const viewport = await page.locator('meta[name="viewport"]').getAttribute('content')
  assert.match(viewport, /maximum-scale=1/)
  assert.match(viewport, /user-scalable=no/)
  // Test the fallback for engines that ignore the viewport limits. A
  // single finger still needs to scroll the longer menus and the map.
  assert.deepEqual(
    await page.evaluate(() => {
      const target = document.querySelector('#title')
      const touches = [0, 1].map((identifier) => new Touch({ identifier, target }))
      return [1, 2].map((n) => {
        const event = new TouchEvent('touchmove', {
          bubbles: true,
          cancelable: true,
          touches: touches.slice(0, n),
        })
        return target.dispatchEvent(event)
      })
    }),
    [true, false],
  )
  assert.ok(
    await page.evaluate(() =>
      ['gesturestart', 'gesturechange'].every(
        (type) => !document.dispatchEvent(new Event(type, { cancelable: true })),
      ),
    ),
  )
  await spread()
  // A mobile WebKit rotation can leave the layout at portrait width and
  // omit resize. Only the stale layout should trigger a viewport refresh.
  const refresh = (stale) =>
    page.evaluate(async (stale) => {
      const root = document.documentElement
      const meta = document.querySelector('meta[name=viewport]')
      let count = 0
      const observer = new MutationObserver(() => count++)
      observer.observe(meta, { attributes: true, attributeFilter: ['content'] })
      if (stale) Object.defineProperty(root, 'clientWidth', { value: innerHeight, configurable: true })
      try {
        screen.orientation.dispatchEvent(new Event('change'))
        await new Promise((resolve) => setTimeout(resolve, 550))
        return count
      } finally {
        observer.disconnect()
        if (stale) delete root.clientWidth
      }
    }, stale)
  assert.equal(await refresh(false), 0)
  assert.equal(await refresh(true), 1)
  await tap('Settings')
  assert.equal(await button('Key bindings').count(), 0)
  await spread()
  await tap('Close')
  await tap('New Game')
  await page.locator('#hud').waitFor()
  const initial = await serial()
  const menu = page.locator('#tools [aria-label="Menu"]')
  const drawer = page.locator('#shortcuts')
  const tools = async (open) => {
    assert.equal(await menu.getAttribute('aria-controls'), 'shortcuts')
    assert.equal(await menu.getAttribute('aria-expanded'), String(open))
    assert.equal(await drawer.evaluate((d) => d.inert), !open)
    const more = ['Travel', 'Inventory', 'Nearby', 'Action', 'Journal']
    assert.deepEqual(await page.locator('#tools button:visible').allTextContents(), [
      'Options',
      'Menu',
      ...(open ? more : []),
    ])
    assert.equal(await page.getByRole('button', { name: 'Journal', exact: true }).count(), open ? 1 : 0)
  }
  const position = await menu.boundingBox()
  await tools(false)
  await layout()
  await tap('Options')
  assert.equal(await heading(), 'Adventure paused')
  await tap('Resume')
  await tools(false)
  await tap('Menu')
  await tools(true)
  assert.deepEqual(await menu.boundingBox(), position)
  assert.equal(await page.locator('#shade').isVisible(), false)
  assert.equal(await serial(), initial)
  await tap('Journal')
  assert.equal(await heading(), 'Journal')
  assert.match(await page.locator('#panel').innerText(), /mailbox/i)
  await tap('Close')
  // A captured finger on a disappearing shortcut must never trigger it.
  const onAction = await point('#shortcuts [aria-label="Action"]')
  const collapse = await point('#tools [aria-label="Menu"]', 2)
  await start(onAction)
  await start(onAction, collapse)
  await end(collapse)
  await tools(false)
  await still()
  await end()
  assert.equal(await serial(), initial)
  for (const [key, title] of [
    ['j', 'Journal'],
    ['o', 'Adventure paused'],
  ]) {
    await page.keyboard.press(key)
    assert.equal(await heading(), title)
    await tap('Close')
    await tools(false)
  }
  await tap('Menu')
  for (const [width, height] of [
    [320, 568],
    [375, 460],
    [417, 320],
    [568, 320],
    [844, 390],
    [768, 1024],
    [390, 674],
  ]) {
    await page.setViewportSize({ width, height })
    await tools(true)
    await layout()
  }
  console.log('Passed pinch suppression and portrait, landscape and tablet layout')

  for (const [name, title] of [
    ['Nearby', 'West of House'],
    ['Travel', 'Travel'],
    ['Inventory', 'Inventory'],
    ['Controls', 'Controls'],
  ]) {
    if (name === 'Controls') await tap('Options')
    await tap(name)
    assert.equal(await heading(), title)
    const gap = await page
      .locator('#heading')
      .evaluate((h) => h.nextElementSibling.getBoundingClientRect().top - h.getBoundingClientRect().bottom)
    assert.ok(gap >= 6, title + ' obscures the first item')
    if (name === 'Travel') {
      assert.ok((await page.locator('#panel summary').boundingBox()).height >= 44)
      await tap('Field map')
      const map = page.locator('.atlas-viewport')
      assert.ok(await map.locator('[aria-current]').isVisible())
      const p = await point('.atlas-viewport')
      await start(p)
      for (let i = 1; i <= 7; i++) await move({ ...p, x: p.x - 16 * i })
      await end()
      await page.waitForFunction(() => document.querySelector('.atlas-viewport').scrollLeft > 30, null, {
        timeout: 10000,
      })
      await tap('Close')
      assert.equal(await heading(), 'Travel')
    }
    if (name === 'Controls') {
      assert.match(await page.locator('#panel').innerText(), /joystick/i)
      assert.match(await page.locator('#panel').innerText(), /bottom right/i)
      const finger = { x: 200, y: 544, id: 1 }
      await start(finger)
      for (let i = 1; i <= 8; i++) await move({ ...finger, y: finger.y - 45 * i })
      await end()
      await page.waitForFunction(() => document.querySelector('#panel').scrollTop > 10, null, {
        timeout: 10000,
      })
    }
    await tap('Close')
  }
  await tap('Options')
  const sound = page.getByRole('switch', { name: 'Sound' })
  assert.equal(await sound.getAttribute('aria-checked'), 'false')
  await sound.tap()
  assert.equal(await sound.getAttribute('aria-checked'), 'true')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.options).mute), false)
  await sound.tap()
  await page.locator('#panel').getByRole('button', { name: 'Journal', exact: true }).tap()
  assert.match(await page.locator('#panel').innerText(), /mailbox/i)
  await tap('Close')
  assert.equal(await serial(), initial)
  await tap('Action')
  await changed(initial)
  console.log('Passed touch shortcuts, scrolling, journal and sound preference')

  const target = page.locator('#target')
  const hint = target.locator('em')
  const hold = async (releaseText) => {
    const bounds = await target.boundingBox()
    await start(await point('#target'))
    await page.locator('#hud.actions-ready').waitFor({ timeout: 10000 })
    assert.equal(await hint.textContent(), releaseText)
    assert.deepEqual(await target.boundingBox(), bounds, 'The button shifted under the thumb')
    await end()
  }
  const label = page.locator('#objectName')
  await load(['north', 'east', 'open window', 'in'], [1.867, 3.27, -0.129, 0.487])
  await tools(true)
  await layout()
  assert.equal(await label.textContent(), 'brown sack')
  assert.equal(await target.locator('small').textContent(), 'brown sack')
  const name = await point('#objectName')
  assert.ok(name.y > portrait.height / 2 && name.x === portrait.width / 2)
  assert.ok(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).matches('#world canvas'), name))
  const kitchen = await serial()
  await start(name)
  await move({ ...name, x: name.x + 110 })
  await end()
  await frames()
  assert.ok((await pose())[3] < 0.087)
  assert.equal(await serial(), kitchen)
  assert.notEqual(await label.textContent(), 'brown sack')
  for (const [path, yaw, dir, action] of [
    [['north', 'north', 'north'], -Math.PI / 2, 'east', 'Go East'],
    [['west', 'south'], Math.PI / 4, 'nw', 'Go NW'],
  ]) {
    await load(path, [0, 0, -0.025, yaw])
    await frames()
    assert.equal(await target.locator('b').textContent(), action)
    assert.equal(await label.textContent(), '')
    assert.ok(await page.evaluate((d) => window.signVisible(d), dir), dir + ' hidden at the crosshair')
  }
  console.log('Passed object names, swipe through the label and visible East and NW under the dot')

  await load([], [6.25, 0, -0.045, -1.3])
  const west = await serial()
  assert.equal(await target.locator('b').textContent(), 'Go South')
  assert.equal(await hint.textContent(), 'Tap · Hold for routes')
  await hold('Release for routes')
  assert.equal(await heading(), 'Travel')
  await tap('Close')
  assert.equal(await serial(), west)
  await target.tap()
  await changed(west)
  assert.equal(await page.locator('#region').textContent(), 'South of House')
  await tools(true)
  await tap('Menu')
  await tools(false)
  console.log('Passed holding a direction to see routes and tapping once to travel')

  const back = ['north', 'east']
  await load(back, [3.228, -3.169, 0.003, 0])
  const closed = await serial()
  await tools(false)
  assert.equal(await hint.textContent(), 'Tap · Hold for more')
  assert.match(await target.textContent(), /open.*window/i)
  const resting = await point('#reticle', 2)
  const idle = await point('#joystick')
  for (const thumb of [idle, resting]) {
    await start(thumb)
    await start(idle, resting)
    await end(idle)
    await end(resting)
  }
  assert.equal(await serial(), closed)
  const action = await point('#target')
  await start(action)
  await move({ ...action, y: action.y - 105 })
  await end()
  await still()
  await hold('Release for options')
  assert.match(await heading(), /kitchen window/i)
  await tap('Close')
  assert.equal(await serial(), closed)
  await target.tap()
  await changed(closed)
  assert.match(await target.textContent(), /^climb inside.*window/i)
  console.log('Passed sliding off, holding for choices and one-tap window action')

  await load(['north'], [0, 0, 0, 0])
  const moving = await serial()
  const stick = await point('#joystick')
  const push = (x, z) => ({ ...stick, x: stick.x + x, y: stick.y + z })
  const forward = push(0, -68)
  const look = { x: 236, y: 490, id: 2 }
  const opacity = () => page.locator('#joystick').evaluate((el) => Number(getComputedStyle(el).opacity))
  const restingOpacity = await opacity()
  assert.ok(restingOpacity >= 0.25 && restingOpacity <= 0.7)
  let p = await pose()
  await start(stick)
  assert.equal(await opacity(), 1)
  await move(push(2, 2))
  await frames()
  assert.deepEqual(await pose(), p)
  for (const [dx, dz] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    await move(push(60 * dx, 60 * dz))
    await frames()
    // Centre the stick before saving so asynchronous storage cannot
    // add frames in the previous direction to the next measurement.
    await move(stick)
    const n = await pose()
    const x = n[0] - p[0],
      z = n[1] - p[1]
    assert.ok(dx * x + dz * z > 0.02 && Math.abs(dz * x - dx * z) < 0.001, JSON.stringify({ p, n, dx, dz }))
    p = n
  }
  await end()
  await still()
  assert.equal(await opacity(), restingOpacity)
  await frames()
  assert.deepEqual(await pose(), p)
  console.log('Passed neutral zone, forward, back, both strafes and return to rest')

  const right = { ...look, x: 338, y: 451 }
  await start(stick)
  await start(stick, look)
  await move(forward, right)
  await frames()
  const both = await pose()
  assert.ok(both[1] < p[1] && both[2] > p[2] + 0.1 && both[3] < p[3] - 0.4)
  await end(right)
  await frames()
  const walking = await pose()
  assert.ok(walking[1] < both[1])
  assert.deepEqual(walking.slice(2), both.slice(2))
  await end()
  await still()
  await start(look)
  await start(look, stick)
  await move(right, forward)
  await frames()
  await end(forward)
  await still()
  const stopped = await pose()
  await move(look)
  await frames()
  const turning = await pose()
  assert.deepEqual(stopped.slice(0, 2), turning.slice(0, 2))
  assert.ok(turning[3] > stopped[3] + 0.4)
  await end()
  await spread()
  assert.equal(await serial(), moving)
  console.log('Passed walking while looking, either release order, no page zoom or unintended taps')

  await start(stick)
  await move(forward)
  await touch('Cancel')
  await still()
  await start(stick)
  await move(forward)
  await start(forward, collapse)
  await end(collapse)
  await tools(true)
  assert.equal(await page.locator('#joystick.engaged').count(), 1)
  const options = await point('#tools [aria-label="Options"]', 2)
  await start(forward, options)
  await end(options)
  await still()
  await end()
  assert.equal(await heading(), 'Adventure paused')
  await tap('Resume')
  await tools(true)
  await tap('Menu')
  await start(stick)
  await move(forward)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await still()
  await end()
  await start(stick)
  await start(stick, look)
  await move(forward, right)
  await page.setViewportSize({ width: 844, height: 390 })
  await frames()
  await still()
  await end()
  await page.setViewportSize(portrait)
  await frames()
  assert.equal(await serial(), moving)
  console.log('Passed touch cancellation, menu with second thumb, focus loss and rotation')

  await load(['north'], [-4.91, 0, 0, Math.PI / 2])
  const ready = await serial()
  const crossing = page.locator('#target.walking')
  await start(stick)
  await move(forward)
  await crossing.waitFor()
  assert.equal(await crossing.locator('b').textContent(), 'Going East')
  assert.equal(await hint.count(), 0)
  assert.equal(await crossing.locator('small').textContent(), 'Release to stop')
  assert.equal(await crossing.locator('kbd').count(), 0)
  assert.equal(await label.textContent(), '')
  await end()
  await still()
  await page.waitForTimeout(crossingTime + 100)
  assert.equal(await serial(), ready)

  const { centre, radius } = await page.locator('#joystick').evaluate((pad) => {
    const box = pad.getBoundingClientRect()
    return {
      centre: box.top + box.height / 2,
      radius: (box.width - pad.querySelector('.knob').offsetWidth) / 2,
    }
  })
  const lighter = { ...stick, y: Math.round(centre - radius * 0.8) }
  for (const input of [forward, lighter]) {
    await load(['north'], [0, 0, 0, Math.PI / 2])
    const beforeWalk = await serial()
    await page.evaluate(() => window.startWalkTrace())
    const then = Date.now()
    await start(stick)
    await move(input)
    await changed(beforeWalk)
    const speed = -deflection(0, (input.y - centre) / radius).z * travelSpeed(false)
    await checkApproach(page, speed)
    assert.ok(Date.now() - then >= crossingTime - 40)
    assert.equal(await page.locator('#region').textContent(), 'Behind House')
    await tools(false)
    await still()
    await end()
  }
  assert.deepEqual(errors, [])
  console.log('Passed stopping at a doorway and holding forward to travel exactly once')
} finally {
  await browser.close()
  await server?.close()
}
