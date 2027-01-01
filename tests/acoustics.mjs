// Compare the same transient under different roofs using the browser's
// actual audio graph. An OfflineAudioContext makes readback deterministic
// without changing the settings or playing anything on the user's device.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { impulse, endTime } from '../src/impulse.ts'
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const bank = read('src/responses.json')
const rooms = read('rooms.json')
const expected = [0, ...rooms.map((room) => room.id)].sort((a, b) => a - b)
assert.deepEqual(Object.keys(bank).map(Number), expected)
assert.equal(impulse(Uint8Array.of(0, 0, 0, 0), 48000, 11), undefined)
assert.equal(impulse(Uint8Array.of(17), 48000, 11), undefined)
const numbers = []
for (const key of expected) {
  const bytes = Buffer.from(bank[key], 'base64')
  assert.ok(bytes.length > 4 && bytes.length <= 256 && bytes.length % 2 === 0, 'Missing echoes in ' + key)
  for (let i = 0; i < bytes.length; i += 2) assert.ok(bytes[i] >= bytes[i + 1])
  const [l, r] = impulse(bytes, 48000, key + 1349)
  assert.equal(l.length, Math.round(48000 * endTime(bytes.length / 2 - 1)))
  let tail = 0,
    energy = 0,
    side = 0
  for (let i = 0; i < l.length; i++) {
    if (i < 192) assert.equal(Math.abs(l[i]) + Math.abs(r[i]), 0)
    const s = l[i] * l[i] + r[i] * r[i]
    if (i > 4800) tail += s
    energy += s
    side += (l[i] - r[i]) ** 2
  }
  assert.ok(energy > 0 && energy < 0.26 && side > energy * 0.44, 'Energy or stereo error in ' + key)
  numbers.push({ key, tail, energy })
}
const get = (id) => numbers.find((r) => r.key === id)
assert.ok(get(129).tail > get(64).tail * 4)
assert.ok(get(110).tail > get(75).tail)
console.log(
  'Checked',
  expected.length,
  'two-band responses. L/R tail energy beyond 100 ms',
  [64, 75, 110, 129].map(get),
)

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: +process.env.PORT || 5198, strictPort: true, hmr: false },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const errors = []
const page = await browser.newPage()
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.url())
})
const out = process.env.CAPTURE_DIR
if (out) fs.mkdirSync(out, { recursive: true })
try {
  await page.goto(server.resolvedUrls.local[0])
  const mix = read('src/sfx.json')
  for (const rate of [44100, 48000, 96000]) {
    const readings = await page.evaluate(
      async ({ rate, bank, save, mix }) => {
        const { reflections, filterRumble } = await import('/src/acoustics.ts')
        const { impulse } = await import('/src/impulse.ts')
        const readings = []
        const graph = new OfflineAudioContext(2, 128, rate)
        const filters = filterRumble(graph, graph.createGain(), graph.destination)
        const hz = Float32Array.of(10, 19, 38, 80, 120, 1000, 7000)
        const response = new Float32Array(hz.length)
        const phase = new Float32Array(hz.length)
        const gain = new Float32Array(hz.length)
        for (const section of filters) {
          section.getFrequencyResponse(hz, response, phase)
          for (let i = 0; i < hz.length; i++) gain[i] += 20 * Math.log10(response[i])
        }
        if (!(
          gain[0] < -45 &&
          gain[1] < -23 &&
          Math.abs(gain[2] + 3.01) < 0.05 &&
          gain.slice(3).every((x) => Math.abs(x) < 0.02)
        ))
          throw Error('Unexpected rumble response ' + gain)
        for (const id of [64, 75, 110, 129]) {
          const audio = new OfflineAudioContext(2, rate * 2, rate)
          const send = audio.createGain()
          const output = audio.createGain()
          output.connect(audio.destination)
          const room = reflections(audio, send, output)
          room(id)
          room(id)
          const dry = audio.createBufferSource()
          const buffer = (dry.buffer = audio.createBuffer(1, 32, rate))
          buffer.getChannelData(0)[0] = 1
          dry.connect(send)
          dry.start(0.25)
          const wet = await audio.startRendering()
          const ir = impulse(
            Uint8Array.from(atob(bank[id]), (v) => v.charCodeAt(0)),
            rate,
            id + 1349,
          )
          let err = 0,
            peak = 0
          for (const channel of [0, 1]) {
            const samples = wet.getChannelData(channel)
            const impulse = ir[channel]
            for (let i = 0; i < samples.length; i++) {
              const x = samples[i]
              err = Math.max(err, Math.abs(x - (impulse[i - rate / 4] || 0)))
              peak = Math.max(peak, Math.abs(x))
            }
          }
          const row = { id, peak, err }
          if (save) {
            const clip = mix['step-rock']
            const context = new OfflineAudioContext(2, rate * 3, rate)
            const direct = context.createGain()
            const volume = context.createGain()
            direct.connect(volume)
            volume.gain.value = 0.7 * 10 ** (clip.gainDb / 20)
            filterRumble(context, volume, context.destination)
            reflections(context, direct, volume)(id)
            const step = await context.decodeAudioData(
              await (await fetch('./sfx/' + clip.file)).arrayBuffer(),
            )
            for (let i = 0; i < 3; i++) {
              const src = context.createBufferSource()
              src.buffer = step
              src.connect(direct)
              src.playbackRate.value = [1, 0.976, 1.034][i]
              src.start(0.2 + 0.429 * i, clip.offset)
            }
            const result = await context.startRendering()
            const pcm = new Float32Array(2 * result.length)
            for (let c = 0; c < 2; c++) {
              const values = result.getChannelData(c)
              for (let i = 0; i < result.length; i++) pcm[2 * i + c] = values[i]
            }
            const bytes = new Uint8Array(pcm.buffer)
            let chunks = []
            for (let i = 0; i < bytes.length; i += 8192)
              chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)))
            row.pcm = btoa(chunks.join(''))
          }
          readings.push(row)
        }
        return readings
      },
      { rate, bank, save: !!out && rate === 48000, mix },
    )
    for (const { id, peak, err, pcm } of readings) {
      if (pcm && out) fs.writeFileSync(path.join(out, id + '.f32'), Buffer.from(pcm, 'base64'))
      assert.ok(peak > 0 && err < peak * 0.002, JSON.stringify({ rate, id, peak, err }))
    }
    console.log('Convolution matches stereo response at', rate, 'Hz')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
