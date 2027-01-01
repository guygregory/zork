import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1050, height: 700 } })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(String(e)))
page.setDefaultTimeout(60000)
const snap = async (name) => {
  await page.waitForTimeout(900)
  await page.screenshot({ path: '/tmp/zork-' + name + '.jpg', quality: 91 })
}
const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
const press = (k) => page.keyboard.press(k)
const action = async (command) => {
  const last = await page.locator('body').getAttribute('data-serial')
  await page
    .locator('button[data-action="' + command + '"]')
    .first()
    .click()
  await page.waitForFunction((x) => document.body.dataset.serial !== x, last)
  if (await page.getByRole('button', { name: 'Continue', exact: true }).isVisible()) await click('Continue')
}
const item = async (name, cmd) => {
  await press('r')
  await click(name)
  await action(cmd)
}
const move = async (dir) => {
  await press('t')
  await action(dir)
}
try {
  await page.goto(process.env.URL || 'http://localhost:5173/')
  await page.evaluate(() => document.fonts.ready)
  await snap('title')
  await click('Settings')
  await click('Key bindings')
  await click('Forward')
  await press('k')
  await click('Reset defaults')
  await press('Escape')
  await click('New Game')
  await page.waitForSelector('#hud:visible')
  await snap('outside')
  await press('h')
  assert.equal(await page.locator('#top').isVisible(), false)
  assert.equal(await page.locator('#hud').isVisible(), false)
  await press('Escape')
  assert.equal(await page.locator('#hud').isVisible(), true)
  assert.equal(await page.locator('body').getAttribute('data-turn'), '0')
  await press('t')
  await click('Field map')
  assert.equal(await page.locator('.atlas-sheet button').count(), 1)
  assert.equal(await page.locator('.atlas-tabs button').count(), 1)
  await press('Escape')
  await page.mouse.move(786, 422)
  await page.waitForFunction(() => document.getElementById('hover').textContent.includes('mailbox'))
  await page.mouse.click(786, 422)
  await page.waitForFunction(() => document.getElementById('story').innerText.includes('leaflet'))
  await item('Leaflet', 'take leaflet')
  await press('Tab')
  await click('Leaflet')
  await snap('inspect')
  await press('Escape')
  await press('F5')
  await page.waitForSelector('#toast:visible')
  await move('north')
  await press('t')
  await click('Field map')
  assert.equal(await page.locator('.atlas-sheet button').count(), 2)
  await press('Escape')
  await move('east')
  await item('Kitchen window', 'open window')
  await move('in')
  await snap('kitchen')
  await move('west')
  await snap('living')
  await item('Carpet', 'move rug')
  await item('Trap door', 'open trapdoor')
  await item('Brass lantern', 'take lantern')
  await press('f')
  await page.waitForFunction(() => document.getElementById('story').innerText.includes('now on'))
  await move('down')
  await snap('cellar')
  await press('f')
  await page.waitForFunction(() => document.getElementById('region').innerText === 'Darkness')
  await press('F9')
  await page.waitForFunction(() => document.getElementById('region').innerText === 'West of House')
  await press('Tab')
  await click('Leaflet')
  await press('Escape')
  await page.reload()
  await click('Continue')
  await page.waitForSelector('#hud:visible')
  assert.match(await page.locator('#region').innerText(), /West of House/i)
  assert.deepEqual(errors, [])
  console.log(
    'Passed pointer selection, field map, controls, opening route, cellar darkness, quick save, restore and Continue',
  )
} catch (e) {
  console.error(
    errors.join('\n').slice(-1500),
    await page
      .locator('body')
      .innerText()
      .catch(() => ''),
  )
  throw e
} finally {
  await browser.close()
}
