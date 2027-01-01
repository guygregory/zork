// Drive the same animation loop used by a hardware renderer with explicit
// timestamps. The Vite plugin exists only in this test. There is no in-game
// command to jump to a room or to control time.
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { explore } from './atlas.mjs'
import { monitorSamplers } from './samplers.mjs'
import { deliveryTime } from '../src/mail.ts'

const clips = new Map([
  ['mail', ['mail', deliveryTime, [0.348, 1.769, -0.247, -0.414]]],
  ['stow', ['stow', deliveryTime, [-0.336, 1.258, -0.215, -0.938]]],
  [3, ['sash', 794]],
  [8, ['carpet', 720, [-1.14, 2.966, -0.332, -0.293]]],
  [9, ['hatch', 520, [-0.798, 2.308, -0.512, -0.33]]],
  ['shut', ['shut', 520, [-0.798, 2.308, -0.512, -0.33]]],
  [13, ['fall', 1083, [0.094, 1.503, -0.107, 0.063]]],
  [14, ['fog', 1814, [0.094, 1.503, -0.213, 0.063]]],
  [25, ['breach', 3460, [-0.57, 3.09, 0.048, -0.688]]],
  [71, ['rope', 2457]],
  [118, ['rainbow', 1460]],
  [120, ['falls', 1150]],
  [125, ['tracks', 1900, [-0.916, 0.241, -0.936, 0.129]]],
  [129, ['excavate', 1000]],
  [161, ['flood', 1201]],
  [163, ['relay', 314]],
  [166, ['bolt', 2720]],
  [170, ['drips', 1000]],
  ['drawdown', ['drawdown', 2068]],
  [182, ['turn', 1320]],
  [185, ['cower', 972]],
  [186, ['depart', 2190]],
  [194, ['glass', 2000, [0, -1.839, 0.133, Math.PI]]],
  [238, ['packet', 618, [-0.386, -0.81, -0.607, 0.197]]],
  [252, ['traveller', 924, [0.1, 3.518, -0.176, Math.PI]]],
  [286, ['cage', 1540]],
  [307, ['press', 2190]],
  [379, ['songbird', 4532]],
  ['tree', ['canopy', 4532]],
  [349, ['duel', 859, [-0.38, 0.214, -0.164, 0.082]]],
])
const subset = process.env.STEPS?.split(',').map((v) => (clips.has(v) ? v : Number(v))) ?? [...clips.keys()]
const { extra, replies, variations } = explore(
  subset.flatMap((i) => (typeof i === 'string' ? [] : [i - 1, i])),
  [],
  { 52: ['throw screwdriver at mirror'], 224: ['push blue button'] },
)
if (subset.includes('mail') || subset.includes('stow')) {
  const { frames: initial, alternates } = explore([0], ['open mailbox', 'close mailbox'])
  let prior = initial.get(64)
  for (const [i, key] of ['mail', 'stow'].entries()) {
    const beat = alternates.get('step-0')[i]
    assert.equal(
      beat.state.visible.some((o) => o.id === 76 && o.parent === 230),
      i === 0,
    )
    extra.set('step-before-' + key, prior)
    extra.set('step-' + key, beat.state)
    replies.set('step-' + key, { cmd: beat.cmd, reply: beat.reply })
    prior = beat.state
  }
}
if (subset.includes('shut')) {
  const [up, down] = explore([8], ['open trapdoor', 'close trapdoor']).alternates.get('step-8')
  assert.ok(up.state.houseView.trapOpen && !down.state.houseView.trapOpen)
  extra.set('step-before-shut', up.state)
  extra.set('step-shut', down.state)
  replies.set('step-shut', { cmd: down.cmd, reply: down.reply })
}
if (subset.includes('drawdown')) {
  const beats = explore([168], ['wait', 'wait']).alternates.get('step-168')
  const [b, a] = beats
  assert.equal(a.state.here, 123)
  assert.ok(!b.state.lowTide && a.state.lowTide && a.state.gatesOpen)
  extra.set('step-before-drawdown', b.state)
  extra.set('step-drawdown', a.state)
  replies.set('step-drawdown', { cmd: a.cmd, reply: a.reply })
}
if (subset.includes('tree')) {
  const beats = explore([378], ['up', 'wind canary']).alternates.get('step-378')
  const [b, a] = beats
  assert.equal(a.state.here, 5)
  assert.equal(b.state.baubleAt, 0)
  assert.equal(a.state.baubleAt, 238)
  extra.set('step-before-tree', b.state)
  extra.set('step-tree', a.state)
  replies.set('step-tree', { cmd: a.cmd, reply: a.reply })
}
if (subset.includes(161)) {
  assert.equal(extra.get('step-160').flood, 0)
  const burst = variations.get(224)
  assert.ok(burst.flood > 0)
  extra.set('step-161', burst)
  replies.set('step-161', { cmd: 'push blue button', reply: '' })
}
if (subset.includes(194)) {
  const start = extra.get('step-194'),
    end = variations.get(52)
  assert.equal(start.here, 52)
  assert.ok(!start.mirrorBroken && end.mirrorBroken)
  extra.set('step-193', start)
  extra.set('step-194', end)
  replies.set('step-194', { cmd: 'throw screwdriver at mirror', reply: '' })
}
const out = process.env.CAPTURE_DIR
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, port: +process.env.PORT || 5186, strictPort: true },
  plugins: [
    {
      name: 'explicit-animation-time',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/world.ts')) return
        for (const needle of [
          'const software = info',
          'renderer.setAnimationLoop(frame)',
          'frame(performance.now())',
        ])
          assert.ok(code.includes(needle), needle)
        return code
          .replace(/const software = info[^;\n]*/, 'const software = false')
          .replace('renderer.setAnimationLoop(frame)', 'window.advance = frame')
          .replace('frame(performance.now())', 'frame(window.testTime)')
      },
    },
  ],
})
if (out) fs.mkdirSync(out, { recursive: true })
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const errors = []
const w = +process.env.WIDTH || 612
const page = await browser.newPage({ viewport: { width: w, height: Math.round(w * 0.637) } })
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
})
page.on('console', (m) => {
  if (m.type() === 'error' || /Could not load|Missing material|INVALID_|Feedback loop/.test(m.text())) {
    errors.push(m.text().slice(-832))
    console.error(m.text().slice(-832))
  }
})
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(monitorSamplers)
  await page.evaluate(async (msaa) => {
    document.getElementById('title').hidden = true
    const { world } = await import('/src/world.ts')
    window.viewer = world(document.getElementById('world'), () => {})
    viewer.quality(0)
    viewer.processing.configure(true, msaa)
    viewer.showMarkers(false)
    window.testTime = 1000
    window.read = () => {
      const gl = viewer.canvas.getContext('webgl2')
      const sample = new Uint8Array(4 * viewer.canvas.width)
      gl.readPixels(0, viewer.canvas.height >> 1, viewer.canvas.width, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
      if (gl.getError() !== 0 || gl.isContextLost() || !sample.some((v, i) => i % 4 !== 3 && v > 8))
        throw Error('Bad framebuffer')
      return viewer.canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
    }
  }, process.env.MSAA === '1')
  for (const step of subset) {
    const [label, duration, pose] = clips.get(step)
    const start = Date.now()
    const result = await page.evaluate(
      async ({ before, s, pose, cmd, reply, duration, label, capture }) => {
        viewer.activate(false)
        const previous = before.here === s.here && (await viewer.build(before, pose, true))
        const stance = (scene, axe) => {
          const rig = scene.children.find((o) => o.userData.id === 150).userData.fallJoints()
          scene.updateMatrixWorld(true)
          return [axe, ...rig].flatMap((joint) => joint.matrixWorld.toArray())
        }
        let armed
        if (label === 'fall') {
          viewer.activate(true, true)
          // A fresh animation clock starts at zero stretch. Advance the
          // breathing cycle to exercise the grip even in an isolated run.
          window.testTime += 119
          advance(window.testTime)
          armed = stance(previous, previous.getObjectByName('Axe grip'))
          viewer.activate(false)
        }
        const inReach = (id) => {
          for (let y = -0.916; y < -0.366; y += 0.077)
            for (let x = -0.799; x < 0.47; x += 0.05) if (viewer.pick(x, y) === id) return true
          return false
        }
        if (label === 'rope') {
          viewer.activate(true, true)
          if (!inReach(57)) throw Error('Cannot select the railing from the edge')
          viewer.activate(false)
        }
        const post = label === 'mail' || label === 'stow'
        const graph = await viewer.build(s, post ? undefined : pose, false, undefined, reply)
        viewer.encounter(before, cmd, reply)
        if (label === 'press') viewer.cycle()
        let root
        const find = (filter) => {
          let o
          graph.traverse((node) => {
            if (!o && filter(node)) o = node
          })
          return o
        }
        const dropped = armed && find((o) => o.userData.id === 36)
        let heard = 0
        const checkCombat = (ms) => {
          if (label === 'fog') {
            const figure = graph.getObjectByName('Figure in the fog')
            const mist = find((o) => o.material?.uniforms?.wisps)
            if (
              !figure ||
              figure.userData.id ||
              (ms <= 312 && (!figure.visible || mist.visible || get() !== 0))
            )
              throw Error('Opponent vanished before the finishing blow at ' + ms)
            if (ms > duration && figure.visible) throw Error('Opponent visible after the fog lifted')
          }
          if (!armed) return
          const next = stance(graph, dropped)
          const contact = heard === 0 && beats.length === 1
          const landing = heard === 1 && beats.length === 2
          if (ms <= 333 && next.slice(0, 16).some((v, i) => Math.abs(v - armed[i]) > 0.0001))
            throw Error('The axe was released early at ' + ms)
          if (ms <= 250 || contact) {
            if (next.some((v, i) => Math.abs(v - armed[i]) > 0.0001))
              throw Error('The troll or axe jumped before impact at ' + ms)
          }
          if (contact) {
            const sword = graph.getObjectByName('Drawn sword')
            const point = (y) => sword.localToWorld(sword.position.clone().set(0, y, 0)).project(sword.parent)
            const tip = point(0.81),
              edge = point(0.31)
            if (!(beats[0] === 'sword' && ms >= 250 && tip.x > 0 && edge.x < 0 && tip.y > 0 && edge.y < 0))
              throw Error('No blade across the aim point when the sword rang at ' + ms)
          }
          if (landing) {
            const troll = graph.children.find((o) => o.userData.id === 150)
            if (!(
              beats[1] === 'fall' &&
              Math.round(ms) >= 792 &&
              troll.quaternion.w < 0.6 &&
              dropped.position.y > 0.3
            ))
              throw Error('Expected the troll down and axe still in flight at ' + ms)
          }
          if (ms > duration && !(dropped.parent === graph && dropped.position.y < 0.18 && heard === 2))
            throw Error('The axe did not settle after both cues')
          heard = beats.length
        }
        const get = () => {
          const data = graph.userData
          switch (label) {
            case 'mail':
            case 'stow':
              return graph.getObjectByName('Mailbox door').rotation.x
            case 'sash':
              return find((o) => o.userData.travel)?.position.y
            case 'carpet':
              return find((o) => o.userData.id === 55)?.position.x
            case 'shut':
            case 'hatch':
              return find((o) => o.userData.hinge === 'x' && o.parent?.userData.id === 240)?.rotation.x
            case 'fall':
              return find((o) => o.userData.id === 150)?.quaternion.w
            case 'fog':
              return find((o) => o.material?.uniforms?.wisps)?.material.uniforms.t.value
            case 'cage':
              return data.basket.position.y
            case 'rope': {
              const end = data.tassel.position.y
              if (data.tassel.children.some((o) => o.geometry.drawRange.count > 0 !== end < -0.039))
                throw Error('Loose fibres separated from the falling rope')
              return end
            }
            case 'press':
              return find((o) => o.userData.movable && o.type === 'Group')?.rotation.z
            case 'relay':
              return find((o) => o.userData.id === 63).userData.button.position.z
            case 'flood':
              return data.floodPlane.position.y
            case 'drawdown': {
              if (data.tide.x !== data.reservoirPlane.position.y)
                throw Error('Wet line separated from the water')
              // The oblique near plane is 12 mm below the surface. Read
              // z + w = 0 back from the actual reflection projection.
              const { wetMatrix, hasView } = data.reservoirPlane.material.uniforms
              const m = wetMatrix.value.elements
              const height = -(m[14] + m[15]) / (m[6] + m[7]) + 0.012
              if (!hasView.value || !(Math.abs(height - data.tide.x) < 1e-5))
                throw Error('Reflected horizon failed to follow the water ' + [height, data.tide.x])
              return data.tide.x
            }
            case 'bolt': {
              const height = find((o) => o.userData.waterPlane && !o.userData.secondary).position.y
              const model = data.sluice.sample(data.time * 1000)
              if (
                Math.abs(height - model.level) > 0.00001 ||
                Math.abs(model.angle - data.bolt.rotation.z) > 0.00001
              )
                throw Error('Winches, pilot bolt and water out of step')
              if (data.sluice.drive.length < 16) throw Error('Incomplete set of actuators')
              const images = new Set()
              for (const downstream of [false, true]) {
                const surface = find((o) => o.userData.waterPlane && !!o.userData.secondary === downstream)
                const { wetMatrix, hasView, wetView } = surface.material.uniforms
                const m = wetMatrix.value.elements
                const level = -(m[14] + m[15]) / (m[6] + m[7]) + 0.012
                if (!hasView.value || !wetView.value || !(Math.abs(level - surface.position.y) < 0.00001))
                  throw Error('Incorrect reflected water height ' + [level, surface.position.y])
                images.add(wetView.value)
              }
              if (images.size !== 2) throw Error('The two sides of the dam are sharing a reflection')
              return height
            }
            case 'duel':
              return find((o) => o.userData.id === 164)?.userData.recoil
            case 'falls': {
              // From the rainbow the downstream pool can be outside the
              // frustum. Check the upstream river and the falling sheets.
              const crest = find((o) => o.userData.waterPlane && !o.userData.secondary).material
              let curtain = 0
              graph.traverse((o) => {
                const u = o.material?.uniforms
                if (u?.channel && u.rise) curtain = Math.max(curtain, u.time.value)
              })
              const river = crest.uniforms.time.value
              const plume = find((o) => o.geometry?.attributes.plume)
              if (
                !plume ||
                plume.geometry.attributes.plume.count !== plume.geometry.attributes.position.count
              )
                throw Error('Missing mist from crest')
              if (Math.abs(plume.material.uniforms.clock.value - river) > 0.0001)
                throw Error('Airborne spray separated from river')
              if (Math.abs(curtain - river) > 0.0001)
                throw Error('Different waterfall and river clocks ' + curtain + ' / ' + river)
              return curtain
            }
            case 'packet':
              return find((o) => o.morphTargetInfluences?.length && o.parent?.userData.id === 99)
                ?.morphTargetInfluences[0]
            case 'turn':
            case 'cower':
            case 'depart':
              return data.ceremony?.value
            case 'glass':
              return data.shatter?.value
            case 'traveller': {
              const body = graph.getObjectByName('Traveller')
              const head = body?.getObjectByName('Traveller gaze')
              if (!head || body.visible || Math.abs(body.position.z - viewer.pose()[1]) > 1e-4)
                throw Error('Incorrect mirror position or visible in main pass')
              const location = head.matrixWorld.elements
              return location[13]
            }
            case 'songbird':
            case 'canopy':
              return data.song
            case 'breach':
              return data.flight
            case 'rainbow':
              return data.spectrum?.value
            case 'tracks':
              return data.tracks.version
            case 'excavate':
              return data.digMotion
            case 'drips': {
              // Measure the fronts in the actual material uniform. The first
              // four entries belong to footsteps, all others to falling water.
              const waves = data.impacts.waves
              if (waves.length <= 16) throw Error('Missing drop sites')
              let amount = 0
              for (let i = 16; i < waves.length; i += 4) {
                const age = waves[i + 2]
                if (age > 0 && age < 1.23) amount += i * (0.023 + 0.331 * Math.sqrt(age))
              }
              return amount
            }
          }
        }
        const shots = [],
          values = [],
          potHeights = [],
          beats = []
        if (armed) {
          const { soundEvents } = await import('/src/effects.ts')
          for (const { atMs, clip } of soundEvents(before, s, cmd, reply))
            viewer.scheduleSound(atMs, () => beats.push(clip), false)
        }
        const song = label === 'songbird' || label === 'canopy'
        const bird = graph.getObjectByName('Songbird')
        const orb =
          label === 'canopy'
            ? graph.getObjectByName('Bauble below the nest')
            : find((o) => o.userData.id === 133)
        if (song) {
          if (!bird || !orb || bird.visible || orb.visible)
            throw Error('Songbird or bauble present too early')
          if (label === 'canopy' && find((o) => o.userData.id === 133))
            throw Error('Bauble selectable from the tree')
          for (const ms of [758, 2764, 3529]) viewer.scheduleSound(ms, () => beats.push(ms), true)
        }
        if (label === 'breach') {
          viewer.scheduleSound(451, () => beats.push('foot'), true)
          viewer.scheduleSound(1026, () => beats.push('crash'), false)
          viewer.scheduleSound(1679, () => beats.push('echo'), true)
        }
        const hatch = ['carpet', 'hatch', 'shut'].includes(label) ? await import('/tests/hatch.mjs') : null
        function record() {
          if (hatch) {
            const phases = {
              carpet: [true, true, true],
              hatch: [true, null, false],
              shut: [false, null, true],
            }
            hatch.checkHatch(
              find((o) => o.userData.id === 240),
              find((o) => o.userData.id === 55),
              phases[label][values.length],
            )
          }
          const picture = read()
          if (capture) shots.push(picture)
          values.push(get())
          if (label === 'rainbow') potHeights.push(find((o) => o.userData.id === 154)?.position.y)
        }
        viewer.activate(true, true)
        const base = graph.userData.time
        checkCombat(0)
        record()
        const half = duration * 0.434
        // All intermediate frames are genuine render passes with their
        // respective depth, reflection, hand and shadow camera updates.
        const run = (amount) => {
          const n = Math.ceil(amount / 128)
          for (let i = 0; i < n; i++) {
            window.testTime += amount / n
            advance(testTime)
            checkCombat(1000 * (graph.userData.time - base))
          }
        }
        if (label === 'traveller') {
          viewer.keys.add('ControlLeft')
          viewer.keys.add('KeyW')
        }
        if (label === 'tracks') viewer.keys.add('KeyS')
        run(half)
        if (
          song &&
          (!bird.visible ||
            !orb.visible ||
            orb.position.distanceTo(bird.position) > 0.477 ||
            beats.join('/') !== '758')
        )
          throw Error('Missing perched songbird, held bauble or wingbeats')
        if (label === 'breach' && beats.join('/') !== 'foot/crash') throw Error('Missed the impact ' + beats)
        record()
        viewer.activate(false)
        const paused = graph.userData.time
        window.testTime += 64000
        advance(testTime)
        if (paused !== graph.userData.time) throw Error('Advanced under menu')
        if (armed && beats.join('/') !== 'sword') throw Error('The troll landed during pause')
        if (song && beats.length !== 1) throw Error('Time advanced during birdsong')
        if (label === 'breach' && beats.length !== 2) throw Error('Sound ran during pause')
        viewer.activate(true)
        if (paused !== graph.userData.time || values[1] !== get()) throw Error('Jump on resume')
        if (label === 'tracks') viewer.keys.add('KeyS')
        if (armed) {
          // The 19th frame at 24 fps is 791.667 ms. Both the first thud
          // and the contact pose must arrive on this frame, not the next.
          const floor = (19 * 1000) / 24
          run(floor - half)
          if (beats.join('/') !== 'sword/fall') throw Error('Late body impact on the 24 fps timeline')
          run(duration - floor + 1)
        } else run(duration - half + 1)
        record()
        if (post) {
          const open = label === 'mail'
          const tray = graph.getObjectByName('Letter tray')
          const flag = graph.getObjectByName('Mailbox flag')
          if (
            Math.abs(tray.position.z - (open ? 0.54 : 0.171)) > 0.0001 ||
            Math.abs(flag.rotation.x + (open ? Math.PI / 2 : 0.14)) > 0.0001
          )
            throw Error('Tray or flag did not settle')
          const leaf = find((o) => o.userData.id === 76)
          if (open ? leaf?.parent !== tray : !!leaf) throw Error('Wrong leaflet target after ' + label)
          let paper = 0,
            door = 0
          for (let x = -0.372; x < 0.372; x += 0.023)
            for (let y = -0.642; y < 0.341; y += 0.013) {
              const hit = viewer.pick(x, y)
              if (hit === 76) paper++
              if (hit === 230) door++
            }
          if (!door || (open ? paper < 3 : paper !== 0))
            throw Error('Mailbox and leaflet picks ' + door + '/' + paper)
        }
        if (song) {
          if (
            bird.visible ||
            !orb.visible ||
            Math.abs(orb.position.y - (label === 'canopy' ? -4.017 : -0.017)) > 1e-5 ||
            orb.scale.x !== 1 ||
            orb.rotation.z !== 0 ||
            beats.join('/') !== '758/2764/3529'
          )
            throw Error('Incomplete delivery or missing cue ' + beats)
          const still = await viewer.build(s, pose, true)
          if (still.getObjectByName('Songbird') || still.userData.song)
            throw Error('Visit replayed on restore')
        }
        if (label === 'breach' && beats.join('/') !== 'foot/crash/echo') throw Error('Missing final step')
        if (label === 'rope') {
          const [a, b, c] = values
          const { tassel } = graph.userData
          if (!(a === 0 && a > b && b > c && Math.abs(c + 3.925) < 1e-6))
            throw Error('Rope paid out incorrectly ' + values)
          if (
            Math.abs(tassel.parent.rotation.x) > 1e-6 ||
            Math.abs(tassel.parent.rotation.z) > 1e-6 ||
            find((o) => o.geometry?.type === 'TubeGeometry' && o.geometry.drawRange.count !== Infinity)
          )
            throw Error('Rope failed to settle')
          if (!inReach(58)) throw Error('Rope is out of reach')
        }
        if (label === 'drawdown') {
          const [a, b, c] = values
          if (!(Math.abs(a + 0.689) < 1e-6 && a > b && b > c && Math.abs(c + 2.349) < 1e-6))
            throw Error('Incomplete drawdown ' + values)
        }
        if (label === 'traveller') {
          const [a, b, c] = values
          if (!(a > 1.52 && b < 1.116 && c > 1.464 && viewer.pose()[1] > 3.912))
            throw Error('Traveller failed to walk, crouch and stand up again ' + values)
        }
        if (label === 'tracks') {
          const [a, b, c] = values
          if (b !== a + 1 || c !== b + 1 || viewer.pose()[1] < 2.82)
            throw Error('The sand should record two distinct steps ' + values + ' at ' + viewer.pose())
        }
        if (label === 'depart') {
          if (values[0] !== 2 || values[2] !== 3 || find((o) => o.userData.id === 211))
            throw Error('Departed wraiths should not be selectable')
        }
        if (label === 'rainbow') {
          const [a, b, c] = potHeights
          if (!(a < b && b < c && c - a > 0.6 && Math.abs(c - graph.userData.gold[1]) < 0.00001))
            throw Error('Incomplete gold reveal ' + potHeights)
        }
        viewer.activate(false)
        return {
          shots,
          values,
          samplers: window.peakSamplers,
          elapsed: (graph.userData.time - base) * 1000,
          samples: viewer.processing.samples,
        }
      },
      {
        before: extra.get('step-' + (typeof step === 'string' ? 'before-' + step : step - 1)),
        s: extra.get('step-' + step),
        pose,
        ...replies.get('step-' + step),
        duration,
        label,
        capture: !!out,
      },
    )
    console.log(
      step,
      label,
      result.values,
      'samples',
      result.samples,
      'peak samplers',
      result.samplers,
      'in',
      Date.now() - start,
      'ms',
    )
    if (out)
      for (const [i, value] of result.shots.entries()) {
        fs.writeFileSync(path.join(out, label + '-' + i + '.jpg'), Buffer.from(value, 'base64'))
      }
    assert.deepEqual(errors, [])
    assert.ok(Math.abs(result.elapsed - duration - 1) < 0.01, label + ' duration')
    assert.ok(result.values.every(Number.isFinite), label + ' values')
    assert.ok(Math.abs(result.values[1] - result.values[0]) > 0.00001, label + ' did not start')
    assert.ok(Math.abs(result.values[2] - result.values[1]) > 0.00001, label + ' did not finish')
  }
  console.log('Checked', subset.length, 'motion sequences, including pause and resume')
} finally {
  await browser.close()
  await server.close()
}
