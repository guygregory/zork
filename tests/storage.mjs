import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 820, height: 560 } })
page.setDefaultTimeout(90000)
await page.addInitScript(() =>
  localStorage.setItem('options', JSON.stringify({ mute: true, resolution: 0.5 })),
)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
const button = (name) => page.getByRole('button', { name, exact: true })
const choose = async (name) => button(name).first().click()
const press = async (key) => page.keyboard.press(key)
const turn = async (command) => {
  const before = await page.locator('body').getAttribute('data-serial')
  await page
    .locator('button[data-action="' + command + '"]')
    .first()
    .click()
  await page.waitForFunction((x) => document.body.dataset.serial !== x, before)
}
const checkMailbox = async () => {
  await press('r')
  assert.ok(await button('Leaflet').isVisible())
  await press('Escape')
}
try {
  const url = process.env.URL || 'http://localhost:5173/'
  await page.goto(process.env.SOURCE_URL || url)
  await choose('New Game')
  await page.waitForSelector('#hud:visible')
  await press('r')
  await choose('Small mailbox')
  await turn('open mailbox')
  await press('Escape')
  await choose('Save game')
  await choose('Slot 1')
  await page.waitForSelector('#toast:visible')
  await press('Escape')
  await choose('Save game')
  const [download] = await Promise.all([page.waitForEvent('download'), choose('Export current game')])
  const saved = fs.readFileSync(await download.path())
  const json = JSON.parse(saved.toString('utf8'))
  assert.equal(json.moves, 1)
  assert.equal(json.name, 'West of House')
  assert.equal(json.version, 1)
  await press('Escape')
  await press('m')
  await turn('north')
  await press('Escape')
  await choose('Load game')
  await choose('Slot 1')
  await page.waitForFunction(() => document.querySelector('#region').textContent === 'West of House')
  await checkMailbox()
  if (process.env.SOURCE_URL) await page.goto(url)
  else await page.reload()
  await choose('Load Game')
  for (const [buffer, valid] of [
    [Buffer.from('{}'), false],
    [saved, true],
  ]) {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), choose('Import saved game')])
    await picker.setFiles({ name: 'saved.json', mimeType: 'application/json', buffer })
    if (!valid) await page.getByText('This file is not a compatible Zork save.').waitFor({ state: 'visible' })
  }
  await page.waitForSelector('#hud:visible')
  await checkMailbox()
  assert.deepEqual(errors, [])
  console.log('Passed manual save and restore, portable export, malformed file rejection and reimport')
} finally {
  await browser.close()
}
