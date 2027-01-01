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
// Use the same test-only stream as the 350-point route so that the
// troll is knocked out, even on a slow or reduced-motion renderer.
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
  localStorage.setItem('options', JSON.stringify({ resolution: 0.5 }))
  window.started = []
  window.responses = []
  window.liveRooms = new Set()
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
    if (node instanceof ConvolverNode) {
      if (node.normalize || node.buffer?.numberOfChannels !== 2) throw Error('Invalid reflection path')
      window.responses.push(node.buffer.duration)
      window.liveRooms.add(node)
    }
    wires.set(this, node)
    return connect.call(this, node, ...args)
  }
  const disconnect = AudioNode.prototype.disconnect
  AudioNode.prototype.disconnect = function (node, ...args) {
    if (node instanceof ConvolverNode) window.liveRooms.delete(node)
    return disconnect.apply(this, arguments)
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    const name = decoded.get(this.buffer)?.replace(/-alt\d+$/, '')
    let pan = wires.get(this)
    while (pan && !(pan instanceof PannerNode)) pan = wires.get(pan)
    const position =
      pan instanceof PannerNode ? [pan.positionX.value, pan.positionY.value, pan.positionZ.value] : null
    const r = start.apply(this, args)
    window.started.push({ name, loop: this.loop, position, at: args[0] || 0, rate: this.playbackRate.value })
    if (this.loop) {
      const live = { source: this, name, pan }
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
const waitForTurn = async (send) => {
  const before = await page.locator('body').getAttribute('data-serial')
  await send()
  await page.waitForFunction((x) => document.body.dataset.serial !== x, before)
}
const turn = (command) =>
  waitForTurn(() =>
    page
      .locator('button[data-action="' + command + '"]')
      .first()
      .click(),
  )
const toggleLamp = () => waitForTurn(() => key('f'))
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
const loop = (...names) =>
  page.waitForFunction(
    (names) =>
      [...window.liveLoops]
        .map((l) => l.name)
        .sort()
        .join(',') === names,
    names.sort().join(','),
  )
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
  const spaces = () => page.evaluate(() => [window.responses.length, window.liveRooms.size])
  assert.deepEqual(await spaces(), [1, 1])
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
  await loop('meadow', 'home')
  const sash = () => page.evaluate(() => window.started.filter((s) => s.name === 'home' && s.position))
  const windowVoices = await sash()
  assert.equal(windowVoices.length, 1)
  await action('Kitchen window', 'open window')
  await heard('window')
  assert.deepEqual(await sash(), windowVoices)
  assert.deepEqual(await spaces(), [3, 1])
  await page.locator('#sound').click()
  await silent()
  const count = await page.evaluate(() => window.started.length)
  await travel('in')
  assert.equal(await page.evaluate(() => window.started.length), count)
  assert.deepEqual(await spaces(), [3, 0])
  await page.locator('#sound').click()
  await loop('home', 'meadow')
  assert.ok(
    await page.evaluate(() =>
      [...window.liveLoops].some((l) => l.name === 'meadow' && l.pan instanceof PannerNode),
    ),
  )
  await walk('step-wood')
  assert.deepEqual(await spaces(), [4, 1])
  await travel('west')
  await action('Sword', 'take sword')
  await action('Carpet', 'move rug')
  await heard('rug')
  await action('Trap door', 'open trapdoor')
  await heard('hatch')
  await loop('home', 'hollow')
  await action('Brass lantern', 'take lantern')
  await heard('take')
  await toggleLamp()
  await heard('lantern')
  await travel('down')
  await loop('cave')
  await walk('step-rock')
  assert.deepEqual(await spaces(), [6, 1])
  await toggleLamp()
  await heard('grue')
  await toggleLamp()
  await travel('north')
  await heard('troll')
  await action('Troll', 'attack troll with sword')
  await heard('fall')
  const heardClips = await page.evaluate(() => window.started)
  assert.ok(heardClips.find((s) => s.name === 'grue').position[2] > 0)
  const fight = heardClips.filter((s) => ['sword', 'fall'].includes(s.name))
  assert.deepEqual(
    fight.map((s) => s.name),
    ['sword', 'fall'],
  )
  const [blade, landing] = fight
  assert.ok(landing.at - blade.at >= 0.541, 'Landing preceded the contact sound')
  assert.ok(Math.abs(landing.rate - 0.857) < 0.001 && landing.position.every(Number.isFinite))
  console.log('Landing after sword (ms)', Math.round(1000 * (landing.at - blade.at)))
  for (const record of heardClips) assert.equal(record.loop, clips[record.name].loop)
  console.log('Heard', [...new Set(heardClips.map((s) => s.name))].join(', '))
  await page.locator('#sound').click()
  await silent()
  assert.deepEqual(await spaces(), [7, 0])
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
    Object.values(clips).flatMap((c) => [c.file, ...(c.alternates || []).map((t) => t.file)]),
  )
  assert.equal(samples.length, 71)
  assert.ok(samples.every((t) => t > 0.5 && t <= 18.1))
  assert.deepEqual(errors, [])
  console.log(
    'Passed 71 audio decodes for 55 cues, positional ambience, settings, 3D positioning, seven room responses, footsteps, combat, scene changes, mute and resume',
  )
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
