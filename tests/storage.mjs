import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ZVM } from 'ifvms'
import { game } from '../src/vm.js'

// Use an actual save taken in the original story. A point near the
// southern end of the dam is walkable, but beyond the old import limit.
function damSave() {
  const random = Math.random
  let seed = 123456
  try {
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const world = game(ZVM, new Uint8Array(fs.readFileSync('public/zork.z3')))
    for (const command of [
      '',
      ...fs
        .readFileSync('tests/solution.txt', 'utf8')
        .trim()
        .split(/[;\n]+/),
    ]) {
      world.send(command)
      const state = world.snapshot()
      if (state.here === 178) {
        return {
          version: 1,
          save: world.save(),
          pose: [0, 8.32, 0, 0],
          name: state.name,
          score: state.score,
          moves: state.moves,
          history: [],
          edges: [],
          visited: { 178: state.name },
        }
      }
    }
    throw Error('The route did not reach the dam')
  } finally {
    Math.random = random
  }
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 820, height: 560 } })
page.setDefaultTimeout(180000)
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
  await press('Space')
  await turn('north')
  await press('Escape')
  await choose('Load game')
  await choose('Slot 1')
  await page.waitForFunction(() => document.querySelector('#region').textContent === 'West of House')
  await checkMailbox()
  console.log('Passed manual save and restore')
  if (process.env.SOURCE_URL) await page.goto(url)
  else await page.reload()
  await choose('Load Game')
  for (const [buffer, valid] of [
    [Buffer.from('{}'), false],
    [Buffer.from(JSON.stringify({ ...json, pose: [10.5, 0, 0, 0] })), false],
    [saved, true],
  ]) {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), choose('Import saved game')])
    await picker.setFiles({ name: 'saved.json', mimeType: 'application/json', buffer })
    if (!valid) {
      const warning = page.getByText('This file is not a compatible Zork save.')
      await warning.waitFor({ state: 'visible' })
      await warning.waitFor({ state: 'hidden' })
    }
  }
  await page.waitForSelector('#hud:visible')
  await checkMailbox()
  console.log('Passed malformed file rejection and reimport')
  const dam = damSave()
  await page.reload()
  await choose('Load Game')
  const [input] = await Promise.all([page.waitForEvent('filechooser'), choose('Import saved game')])
  await input.setFiles({
    name: 'dam.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(dam)),
  })
  await page.waitForSelector('#hud:visible')
  assert.equal(await page.locator('#region').textContent(), 'Dam')
  await press('Escape')
  await choose('Save game')
  const [again] = await Promise.all([page.waitForEvent('download'), choose('Export current game')])
  const restored = JSON.parse(fs.readFileSync(await again.path(), 'utf8'))
  assert.equal(restored.moves, dam.moves)
  assert.deepEqual(restored.pose, dam.pose)
  assert.deepEqual(errors, [])
  console.log(
    'Passed manual save and restore, malformed file rejection, portable export and reimport including the dam',
  )
} catch (error) {
  console.error(
    'Last status',
    await page
      .locator('body')
      .innerText({ timeout: 5000 })
      .catch(() => ''),
    errors,
  )
  throw error
} finally {
  await browser.close()
}
