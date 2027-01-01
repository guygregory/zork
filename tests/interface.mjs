// Low internal resolution is where pale labels against a window are
// hardest to read, and transparent texture padding is easiest to see.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5277, hmr: false, strictPort: true },
  logLevel: 'error',
  plugins: [
    {
      name: 'sign-test',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/wayfinding.ts')) return code + '\nexport { T }'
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
  const page = await browser.newPage({ viewport: { width: 998, height: 622 } })
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(-1050))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  const result = await page.evaluate(async () => {
    const { T, wayfinding } = await import('/src/wayfinding.ts')
    await document.fonts.load('600 44px Cinzel')
    const renderer = new T.WebGLRenderer()
    const gl = renderer.getContext()
    const w = 246,
      h = 128
    renderer.setSize(w, h, false)
    const eye = new T.PerspectiveCamera(60, w / h, 0.1, 20)
    const signs = wayfinding(renderer)
    const scene = new T.Scene()
    const bg = new T.Mesh(new T.PlaneGeometry(18, 18), new T.MeshBasicMaterial())
    scene.add(bg)
    const read = () => {
      const pixels = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      if (gl.getError()) throw Error('Cannot read exit marker')
      return (x, y) => pixels[4 * (w * Math.floor(h / 2 + y) + Math.floor(w / 2 + x))]
    }
    const values = []
    for (const height of [38, 53, 83]) {
      const parent = new T.Group()
      parent.position.z = -2
      const sprite = signs.add(parent, 'north')
      const unit = (4 * Math.tan(Math.PI / 6)) / h
      sprite.scale.set((256 / 96) * height * unit, height * unit, 1)
      for (const dark of [true, false]) {
        bg.material.color.setHex(dark ? 0x0a0b0c : 0xf4f4f4)
        bg.position.z = -4
        renderer.render(scene, eye)
        signs.draw(eye, null)
        const pixel = read()
        let ink = 0
        // The letters occupy the bottom half of the image. The fully
        // transparent padding on either side must remain invisible.
        for (let y = -Math.floor(height / 2); y < -0.15 * height; y++) {
          for (let x = -height * 0.59; x < height * 0.59; x++)
            if (dark ? pixel(x, y) > 157 : pixel(x, y) < 128) ink++
        }
        const edge = Math.abs(pixel(height * 1.164, 0) - pixel(119, 0))
        bg.position.z = -1
        renderer.render(scene, eye)
        signs.draw(eye, null)
        const covered = read()
        let leak = 0
        for (let i = -Math.floor(height / 2); i < height / 2; i++) {
          leak = Math.max(leak, Math.abs(covered(0, i) - covered(119, i)))
        }
        values.push({ height, dark, ink, edge, leak })
      }
      signs.clear()
    }
    renderer.dispose()
    return values
  })
  for (const { height, dark, ink, edge, leak } of result) {
    assert.ok(ink > 0.039 * height * height, JSON.stringify({ height, dark, ink }))
    assert.ok(edge <= 2, 'Visible texture padding ' + edge)
    assert.equal(leak, 0)
  }
  console.log('Checked three label sizes against light and dark surfaces and an intervening wall')
  await page.clock.install()
  await page.evaluate(async () => {
    const { captions } = await import('/src/captions.ts')
    const text = document.getElementById('story')
    document.getElementById('hud').hidden = false
    document.getElementById('title').hidden = true
    window.reading = captions(text)
    reading.show('The wood leans over the path.\n'.repeat(30))
    const rect = text.getBoundingClientRect()
    const x = rect.left + rect.width / 2,
      y = rect.top + rect.height / 2
    if (document.elementFromPoint(x, y) === text) throw Error('Caption intercepts clicks')
    const event = new WheelEvent('wheel', { clientX: x, clientY: y, deltaY: 120, cancelable: true })
    reading.scroll(event)
    if (!event.defaultPrevented || text.scrollTop !== 120) throw Error('Caption cannot scroll')
    reading.pause('menu', true)
  })
  await page.clock.fastForward(30000)
  const alpha = () => page.locator('#story').evaluate((e) => e.style.opacity)
  assert.equal(await alpha(), '1')
  await page.evaluate(() => {
    reading.pause('menu', false)
    reading.look()
  })
  assert.equal(await page.locator('#story').evaluate((e) => e.classList.contains('aside')), true)
  await page.clock.fastForward(1300)
  assert.equal(await page.locator('#story').evaluate((e) => e.classList.contains('aside')), false)
  await page.clock.fastForward(4000)
  assert.equal(await alpha(), '1')
  await page.clock.fastForward(23000)
  assert.equal(await alpha(), '0')
  assert.deepEqual(errors, [])
  console.log('Verified caption scrolling, click-through, time under a menu, looking and fading')
  await page.evaluate(async () => {
    const { prompts } = await import('/src/prompts.ts')
    const get = (id) => document.getElementById(id)
    const cursor = get('hover'),
      centre = get('target'),
      story = get('story')
    reading.show('Room description. '.repeat(50))
    const hints = prompts(get('hud'), centre, cursor, story, (id) => ({
      key: 'E',
      verb: 'Read',
      name: ['', 'Table', 'Old book', 'A long list of fine goods and seals from the Empire'][id],
    }))
    hints.focus(1)
    hints.pointAt(2, innerWidth / 2 + 3, innerHeight / 2 - 8)
    hints.press()
    if (hints.release()?.id !== 2 || getComputedStyle(centre).visibility !== 'hidden')
      throw Error('Competing targets at centre')
    hints.clear()
    if (hints.current() !== 1 || getComputedStyle(centre).visibility !== 'visible')
      throw Error('Aim prompt missing')
    hints.press()
    hints.pointAt(2, 14, 23)
    if (hints.release()) throw Error('Changed target acted on release')
    for (const x of [1, innerWidth / 2, innerWidth - 1])
      for (const y of [1, innerHeight / 2, innerHeight - 1]) {
        hints.pointAt(3, x, y)
        const r = cursor.getBoundingClientRect()
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > story.getBoundingClientRect().top)
          throw Error('Prompt clipped or on caption ' + JSON.stringify(r))
      }
    hints.clear()
  })
  for (const [width, height] of [
    [1280, 800],
    [768, 480],
    [640, 360],
    [390, 700],
    [320, 260],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(async () => {
      const story = document.getElementById('story')
      const box = (id) => document.getElementById(id).getBoundingClientRect()
      const tools = box('tools')
      if (tools.left < 0 || tools.right > innerWidth || tools.bottom > innerHeight)
        throw Error('Toolbar clipped')
      await document.fonts.ready
      reading.show(Array(40).fill('An old key.').join('\n'))
      for (const size of [1, 1.5]) {
        story.style.fontSize = 'calc(clamp(18px, 1.55vw, 24px) * ' + size + ')'
        const lines = (40 * story.clientHeight) / story.scrollHeight
        if (lines < 1 || Math.abs(lines - Math.round(lines)) > 0.01)
          throw Error('Partial line at ' + [innerWidth, innerHeight, size, lines])
        const rect = box('story')
        if (rect.top < Math.max(box('target').bottom, box('reticle').bottom) || rect.bottom > tools.top)
          throw Error('Story overlaps controls at ' + [innerWidth, innerHeight, size])
      }
    })
  }
  console.log('Whole lines fit between the action and toolbar at 100% and 150% caption sizes')
  await page.close()

  const phone = await browser.newPage({
    viewport: { width: 390, height: 674 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.goto(server.resolvedUrls.local[0])
  await phone.clock.install()
  await phone.evaluate(async () => {
    const { captions } = await import('/src/captions.ts')
    const story = document.getElementById('story')
    document.getElementById('title').hidden = true
    document.getElementById('hud').hidden = false
    story.style.fontSize = '27px'
    await document.fonts.ready
    window.reading = captions(story, true)
    reading.show(Array.from({ length: 13 }, (_, i) => 'Line ' + i).join('\n'))
    reading.pause('moving', true)
  })
  const position = () =>
    phone.locator('#story').evaluate((node) => ({
      top: node.scrollTop,
      height: node.clientHeight,
      end: node.scrollHeight,
      more: node.classList.contains('continued'),
      visible: node.style.opacity === '1',
    }))
  await phone.clock.fastForward(30000)
  let current = await position()
  assert.ok(current.top === 0 && current.more && current.visible)
  await phone.evaluate(() => reading.pause('moving', false))
  for (let i = 0; i < 13 && current.more; i++) {
    await phone.clock.fastForward(30000)
    const next = await position()
    assert.ok(next.visible && next.top > current.top && next.top <= current.top + current.height + 1)
    current = next
  }
  assert.ok(!current.more && Math.abs(current.top + current.height - current.end) <= 1)
  await phone.clock.fastForward(30000)
  assert.equal((await position()).visible, false)
  await phone.evaluate(() => reading.show('A new turn.'))
  current = await position()
  assert.ok(current.visible && !current.more && current.top === 0)
  await phone.close()
  console.log('Phone captions pause while moving, show every line and start each turn at the top')

  const game = await browser.newPage({ viewport: { width: 1050, height: 700 } })
  game.setDefaultTimeout(180000)
  game.on('pageerror', (e) => errors.push(e.message))
  await game.goto(server.resolvedUrls.local[0])
  await game.getByRole('button', { name: 'New Game' }).click()
  await game.waitForSelector('#hud:visible')
  const serial = await game.locator('body').getAttribute('data-serial')
  await game.keyboard.down('g')
  await game.getByText('Bounced light off').waitFor({ state: 'visible' })
  await game.keyboard.up('g')
  await game.getByText('Bounced light off').waitFor({ state: 'hidden' })
  assert.equal(await game.locator('body').getAttribute('data-serial'), serial)
  await game.mouse.move(786, 422)
  await game.waitForSelector('#hover:visible')
  assert.match(await game.locator('#hover').textContent(), /Open.*mailbox/i)
  assert.equal(await game.locator('#target').isVisible(), false)
  const before = await game.locator('#hover').boundingBox()
  await game.keyboard.down('e')
  await game.waitForSelector('#hud.actions-ready')
  const after = await game.locator('#hover').boundingBox()
  assert.deepEqual(before, after)
  if (process.env.CAPTURE_DIR)
    await game.screenshot({ path: process.env.CAPTURE_DIR + '/actions.jpg', quality: 93 })
  await game.keyboard.up('e')
  await game.waitForSelector('#panel:visible')
  assert.match(await game.locator('#heading').textContent(), /small mailbox/i)
  await game.keyboard.press('Escape')
  await game.mouse.move(791, 421)
  await game.waitForSelector('#hover:visible')
  await game.keyboard.press('e')
  await game.waitForFunction(() => document.getElementById('story').textContent.includes('leaflet'))
  assert.equal(await game.locator('body').getAttribute('data-turn'), '1')
  assert.deepEqual(errors, [])
  console.log('Tap and hold both acted on the mailbox under the pointer. Corner and centre prompts fit.')
} finally {
  await browser.close()
  await server.close()
}
