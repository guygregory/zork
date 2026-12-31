// Listen to actual Web Audio nodes while playing through the production UI.
// Hooks live only in this Playwright browser and never enter the game bundle.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const clips = JSON.parse(readFileSync('src/sfx.json', 'utf8'))
const server = process.env.URL ? null : await preview({ preview: { port: 4191, strictPort: true } })
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 900, height: 630 } })
page.setDefaultTimeout(90000)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.url() + ' ' + r.status())
})
await page.addInitScript(() => {
  localStorage.setItem('options', JSON.stringify({ resolution: 0.5 }))
  window.started = []
  window.liveLoops = new Set()
  window.playingMedia = new Set()
  const raw = new WeakMap(),
    decoded = new WeakMap(),
    wires = new WeakMap()
  const get = Response.prototype.arrayBuffer
  Response.prototype.arrayBuffer = async function (...args) {
    const a = await get.apply(this, args)
    raw.set(a, this.url.split('/').at(-1).replace('.mp3', ''))
    return a
  }
  const decode = BaseAudioContext.prototype.decodeAudioData
  BaseAudioContext.prototype.decodeAudioData = async function (input, ...args) {
    const a = await decode.call(this, input, ...args)
    decoded.set(a, raw.get(input))
    return a
  }
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (node, ...args) {
    wires.set(this, node)
    return connect.call(this, node, ...args)
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    const name = decoded.get(this.buffer)
    const pan = wires.get(wires.get(this))
    const position =
      pan instanceof PannerNode ? [pan.positionX.value, pan.positionY.value, pan.positionZ.value] : null
    const r = start.apply(this, args)
    window.started.push({ name, loop: this.loop, position })
    if (this.loop) {
      const live = { source: this, name }
      window.liveLoops.add(live)
      this.addEventListener('ended', () => window.liveLoops.delete(live), { once: true })
    }
    return r
  }
  const media = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function (...args) {
    window.playingMedia.add(this)
    return media.apply(this, args)
  }
})
const choose = (name) => page.getByRole('button', { name, exact: true }).first().click()
const key = (k) => page.keyboard.press(k)
const turn = async (command) => {
  const before = await page.locator('body').getAttribute('data-serial')
  await page
    .locator('button[data-action="' + command + '"]')
    .first()
    .click()
  await page.waitForFunction((x) => document.body.dataset.serial !== x, before)
}
const action = async (name, cmd) => {
  await key('r')
  await choose(name)
  await turn(cmd)
}
const travel = async (dir) => {
  await key('m')
  await turn(dir)
}
const heard = (name) => page.waitForFunction((name) => window.started.some((s) => s.name === name), name)
const loop = (name) =>
  page.waitForFunction((name) => window.liveLoops.size === 1 && [...window.liveLoops][0].name === name, name)
const silent = () =>
  page.waitForFunction(() => window.liveLoops.size === 0 && [...window.playingMedia].every((a) => a.paused))
const walk = async (floor) => {
  const count = await page.evaluate(() => window.started.length)
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(
      ({ floor, count }) => window.started.slice(count).some((s) => s.name === floor),
      { floor, count },
    )
  } finally {
    await page.keyboard.up('w')
  }
}
try {
  await page.goto(process.env.URL || 'http://localhost:4191/')
  await choose('Settings')
  for (const [name, value] of [
    ['Music volume', 33],
    ['Sound effects', 59],
    ['Ambience', 46],
  ]) {
    await page.getByRole('slider', { name, exact: true }).fill(String(value))
  }
  await heard('mailbox')
  const config = await page.evaluate(() => JSON.parse(localStorage.options))
  assert.deepEqual([config.volume, config.effects, config.ambience], [33, 59, 46])
  await key('Escape')
  await page.reload()
  await choose('New Game')
  await page.waitForSelector('#hud:visible')
  await loop('meadow')
  await walk('step-grass')
  await action('Small mailbox', 'open mailbox')
  await heard('mailbox')
  assert.ok(
    await page.evaluate(() =>
      window.started.find((s) => s.name === 'mailbox').position?.every(Number.isFinite),
    ),
  )
  await action('Leaflet', 'take leaflet')
  await heard('paper')
  await travel('north')
  await travel('east')
  await action('Kitchen window', 'open window')
  await heard('window')
  await page.locator('#sound').click()
  await silent()
  const count = await page.evaluate(() => window.started.length)
  await travel('in')
  assert.equal(await page.evaluate(() => window.started.length), count)
  await page.locator('#sound').click()
  await loop('home')
  await walk('step-wood')
  await travel('west')
  await action('Carpet', 'move rug')
  await heard('rug')
  await action('Trap door', 'open trapdoor')
  await heard('hatch')
  await action('Brass lantern', 'take lantern')
  await heard('take')
  await key('f')
  await heard('lantern')
  await travel('down')
  await loop('cave')
  await walk('step-rock')
  await key('f')
  await heard('grue')
  const heardClips = await page.evaluate(() => window.started)
  assert.ok(heardClips.find((s) => s.name === 'grue').position[2] > 0)
  for (const record of heardClips) assert.equal(record.loop, clips[record.name].loop)
  console.log('Heard', [...new Set(heardClips.map((s) => s.name))].join(', '))
  await page.locator('#sound').click()
  await silent()
  const samples = await page.evaluate(
    async (files) => {
      const ctx = new AudioContext()
      try {
        const lengths = []
        for (const name of files) {
          const input = await fetch('./sfx/' + name)
          const data = await ctx.decodeAudioData(await input.arrayBuffer())
          if (!data.getChannelData(0).some((x) => Math.abs(x) > 0.00001)) throw Error('Empty clip ' + name)
          lengths.push(data.duration)
        }
        return lengths
      } finally {
        await ctx.close()
      }
    },
    Object.values(clips).map((c) => c.file),
  )
  assert.equal(samples.length, 30)
  assert.ok(samples.every((t) => t > 0.5 && t <= 18.1))
  assert.deepEqual(errors, [])
  console.log('Passed 30 audio decodes, settings, 3D positioning, footsteps, scene changes, mute and resume')
} catch (error) {
  console.error(
    errors.slice(-4),
    await page.evaluate(() => window.started.slice(-6)),
    (await page.locator('body').innerText()).slice(-340),
  )
  throw error
} finally {
  await browser.close()
  server?.httpServer.closeAllConnections()
  server?.httpServer.close()
}
