import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, PointLight, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { postPose } from '../src/mail.ts'
import { hewnGeometry, knee } from '../src/hewn.ts'
import { catchments } from '../src/catchment.ts'
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, BoxGeometry } from 'three'
import { rimstone } from '../src/rimstone.ts'
import { catchmentOffset, wetBoot, wetFloor } from '../src/grain.ts'
import { blinkAt, eye, glance } from '../src/iris.ts'
import { carriedLight, inHand, firelight, updateFires, flame, releaseFlow } from '../src/combustion.ts'
import { plant, runPose, impact, duration, scale } from '../src/stride.ts'
import { fracture } from '../src/fracture.ts'
import { descent, sprayDuration } from '../src/drag.ts'

test('The lamp and torch can stay lit together while a struck match occupies the right hand', () => {
  const state = { inventory: [26, 12, 146].map((id) => ({ id, lit: true })) }
  for (const i of [146, 12, 26]) {
    assert.equal(carriedLight(state), i)
    assert.equal(carriedLight({ ...state, epilogue: true }), undefined)
    state.inventory.find((item) => item.id === i).lit = false
  }
  assert.equal(carriedLight(state), undefined)
  state.inventory.push({ id: 17, lit: true })
  assert.equal(carriedLight(state), 17)
  state.inventory[1].lit = true
  assert.equal(carriedLight(state), 12)
  assert.equal(inHand(state), 17)
  assert.equal(inHand({ ...state, epilogue: true }), undefined)
  state.inventory.at(-1).lit = false
  assert.equal(inHand(state), 12)
})

test('Firelight follows its flame even if shadows hide the light or a reflection draws it twice', () => {
  const s = new Scene(),
    g = new Group()
  s.add(g)
  const left = new PointLight(0xffffff, 11),
    right = new PointLight(0xffffff, 11)
  left.visible = right.visible = false
  firelight(s, left)
  firelight(s, right, 1, 1.317)
  const wicks = [0, 1.317].map((t) => flame(g, 0, 0, 0, 0.21, 0.47, t))
  assert.equal(wicks[0].material.uniforms.noiseMap.value, wicks[1].material.uniforms.noiseMap.value)
  assert.ok(wicks[0].material.uniforms.noiseMap.value.isData3DTexture)
  const samples = []
  for (const time of [0, 0.1, 0.4, 1.89, 6.9, 0]) {
    s.userData.time = 100 + time
    s.userData.waveTime = time
    updateFires(s)
    const powers = [left.intensity, right.intensity]
    samples.push(powers)
    for (const [i, wick] of wicks.entries()) {
      assert.ok(powers[i] > 9.8 && powers[i] < 12.2)
      for (let j = 0; j < 2; j++) {
        wick.onBeforeRender(null, s)
        assert.ok(Math.abs(powers[i] - 11 * wick.material.uniforms.fuel.value) < 1e-8)
      }
    }
  }
  assert.ok(samples.some(([a, b]) => Math.abs(a - b) > 0.2))
  assert.ok(samples.some(([a]) => Math.abs(a - 11) > 0.2))
  assert.deepEqual(samples[0], samples.at(-1))
  releaseFlow()
})

test('spray descends continuously and reaches the pool after the falling sheet', () => {
  const height = 450 * 0.3048
  const free = Math.sqrt((2 * height) / 9.81)
  let previous = 1e6
  for (let i = 0; i < 32; i++) {
    const terminal = 18 + i * 1.163
    const period = sprayDuration(height, terminal)
    assert.ok(period > free && period < previous)
    previous = period
    assert.ok(Math.abs(descent(period, terminal) - height) < 0.0002)
    let y = 0
    for (let j = 1; j <= 128; j++) {
      const t = (j * period) / 128,
        next = descent(t, terminal)
      assert.ok(next > y && next < 0.5 * 9.81 * t * t)
      assert.ok(((next - y) * 128) / period < terminal)
      y = next
    }
  }
})

test('both knees clear the floor, and planted feet stay fixed during a full-speed stride', () => {
  const stride = 2.31,
    support = 0.367
  let raised = 0
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000
    const height = 0.665 + 0.045 * Math.sin(Math.PI * 4 * t - 0.741)
    const { hip, knee, ankle } = plant(t, height)
    // Reconstruct the position independently, walking both rigid segments.
    const y = height - 0.357 * Math.cos(hip) - 0.381 * Math.cos(hip + knee)
    const z = -0.357 * Math.sin(hip) - 0.381 * Math.sin(hip + knee)
    const roll = hip + knee + ankle
    const sole = y - 0.104 * Math.cos(roll)
    const toe = sole - 0.346 * Math.sin(roll)
    const heel = sole + 0.169 * Math.sin(roll)
    assert.ok(knee >= 0 && knee < Math.PI && Math.min(toe, heel) > -1e-6)
    if (t <= support) {
      assert.ok(Math.abs(toe) < 1e-6 && Math.abs(heel) < 1e-6)
      assert.ok(Math.abs(z + t * stride - stride * support * 0.5) < 1e-6)
    }
    raised = Math.max(raised, scale * Math.min(toe, heel))
  }
  assert.ok(raised > 0.21)
  const begin = runPose(0),
    contact = runPose(impact),
    end = runPose(duration)
  assert.equal(begin.distance, 0)
  assert.ok(Math.abs(contact.distance - 4.42) < 0.0001)
  assert.ok(end.distance > 22)
})

test('fitted fragments share an entire face without overlapping or leaving gaps', () => {
  const width = 4.544,
    height = 6.074
  let seed = 52110
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const sites = Array.from({ length: 590 }, () => [(random() * 2 - 1) * width, random() * height])
  const patches = fracture(sites, width, height)
  let area = 0
  for (const [i, shape] of patches.entries()) {
    const [x, y] = sites[i]
    assert.ok(shape.length >= 3)
    let previous = shape[shape.length - 1]
    for (const v of shape) {
      const [u, h] = v
      assert.ok(u >= -width && u <= width && h >= 0 && h <= height)
      const cross = (previous[0] - x) * (h - y) - (previous[1] - y) * (u - x)
      assert.ok(cross >= 0)
      area += cross * 0.5
      const distance = (u - x) ** 2 + (h - y) ** 2
      for (const [a, b] of sites)
        if (distance > (u - a) ** 2 + (h - b) ** 2 + 1e-9) assert.fail('overlapping cells')
      previous = v
    }
  }
  assert.ok(Math.abs(area - 2 * width * height) < 1e-9)
})

import { displacement, flotation } from '../src/swell.ts'

test('the raft and buoy follow the displaced surface under their actual footprints', () => {
  // Sample the wave equations handed to the vertex shader. Compare their
  // least-squares plane, in a rotated local frame, to the analytic estimate.
  const waves = Array.from(
    displacement.matchAll(/wave\(p,vec2\(([^,]+),([^)]+)\),([\d.]+)\*chop,([\d.]+)\)/g),
    (m) => m.slice(1).map(Number),
  )
  assert.equal(waves.length, 5)
  const flow = [0.388, 1.374],
    chop = 1.174
  for (const [x, z, yaw, beam, length] of [
    [0, 0, Math.PI + 0.43, 1.876, 3.429],
    [3.246, 2.146, 0, 0.419, 0.419],
    [0.43, -0.7, Math.PI * 0.5, 1.876, 3.429],
  ]) {
    const floating = flotation(flow, chop, x, z, yaw, beam, length)
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      grid = 80
    for (const t of [0, 0.483, 3.17, 27.84, 5272.443]) {
      const pose = floating(t)
      let volume = 0,
        xm = 0,
        zm = 0,
        xx = 0,
        zz = 0
      for (let j = 0; j < grid; j++)
        for (let i = 0; i < grid; i++) {
          const u = beam * ((i + 0.5) / grid - 0.5),
            v = length * ((j + 0.5) / grid - 0.5)
          const px = x + c * u + s * v - t * flow[0],
            pz = z - s * u + c * v - t * flow[1]
          let h = 0
          for (const [dx, dz, a, f] of waves) h += a * chop * Math.sin(px * dx + pz * dz - t * f)
          volume += h
          xm += h * u
          zm += h * v
          xx += u * u
          zz += v * v
        }
      assert.ok(Math.abs(volume / (grid * grid) - pose.height) < 0.00001)
      assert.ok(Math.abs(Math.atan(xm / xx) - pose.roll) < 0.00002)
      assert.ok(Math.abs(Math.atan(zm / zz) + pose.pitch) < 0.00002)
    }
  }
})

import { Impacts, footStrike } from '../src/capillary.ts'
import { Tracks } from '../src/tracks.ts'
import { Gait } from '../src/gait.ts'

test('drops reach the floor at the start of a wave and have a quiet interval', () => {
  const drops = new Impacts([[-1.337, 4.905, 2.44]], () => 0)
  const wave = drops.waves.subarray(16)
  assert.equal(wave.length, 4)
  assert.ok(Math.abs(wave[0] + 1.337) < 0.001 && Math.abs(wave[1] - 2.44) < 0.001)
  const half = drops.rain(0, 0.5)
  assert.equal(half.y, 4.905 * 0.75)
  assert.equal(half.speed, 4.905)
  assert.equal(wave[2], -0.5)
  assert.equal(drops.rain(0, 1).y, 0)
  assert.equal(wave[2], 0)
  assert.equal(drops.rain(0, 1.5).y, 0)
  assert.equal(wave[2], 0.5)
  assert.equal(half.age, -0.5)
  assert.equal(half.growth, 0)
  assert.ok(drops.rain(0, 2.226).growth > 0.99)
  assert.ok(wave[2] > 1.22)
  assert.equal(drops.rain(0, 2.23).y, 4.905)
  assert.equal(wave[2], -1)
})

test('the feet, hands and head share actual progress even across a speed change', () => {
  const g = new Gait()
  assert.equal(g.step(0.54, false), 0)
  assert.ok(Math.abs(g.phase - Math.PI) < 1e-8)
  const phase = g.phase
  for (let i = 0; i < 20; i++) assert.equal(g.step(0, true), 0)
  assert.equal(g.phase, phase)
  assert.equal(g.step(0.726, true), -1)
  assert.ok(Math.abs(g.phase - 2 * Math.PI) < 0.01)
  assert.equal(g.step(1.081, false), 1)
  assert.ok(g.phase < 0.015)
  g.reset()
  assert.equal(g.phase, 0)
  assert.equal(g.lift(0.05, 0, false, false), 0)
})

test('a run settles into a slowing breath when a wall stops travel', () => {
  const g = new Gait()
  const dt = 1 / 90
  let contacts = 0
  const amplitude = []
  for (let i = 0; i < 450; i++) {
    if (g.step(5.3 * dt, true)) contacts++
    amplitude.push(Math.abs(g.lift(dt, 5.3 * dt, true, false)))
  }
  assert.equal(contacts, Math.floor((5.3 * 5) / 1.45))
  const peak = Math.max(...amplitude)
  assert.ok(peak > 0.6 && peak < 1.16)
  const stopped = g.phase
  const recovery = []
  for (let i = 0; i < 900; i++) {
    assert.equal(g.step(0, true), 0)
    recovery.push(Math.abs(g.lift(dt, 0, true, false)))
  }
  assert.equal(g.phase, stopped)
  assert.ok(Math.max(...recovery.slice(40, 210)) > 0.059)
  assert.ok(Math.max(...recovery.slice(692)) < 0.001)
  g.reset()
  assert.equal(g.lift(0.01, 0, false, false), 0)
})

test('a single footprint lies under the same foot as the water impulse at every heading', () => {
  const footprints = new Tracks(),
    wave = new Impacts()
  const { data, width } = footprints.texture.image
  const pixels = (x, z) => Array.from(data.subarray(4 * (x + width * z), 4 * (x + width * z + 1)))
  const centre = (high, low) => (16 * (256 * high + low)) / 65535 - 8
  for (let i = 1; i <= 32; i++) {
    const yaw = 2.712 * i,
      side = i % 2 ? 1 : -1
    const x = 7 * Math.sin(i * 5.3),
      z = 6.32 * Math.cos(i * 0.57)
    const { u, v } = footStrike(side, x, z, yaw)
    const impulse = wave.walk(0.016, side, x, z, yaw, false, false)
    assert.equal(u, impulse.u)
    assert.equal(v, impulse.v)
    footprints.press(u, v, yaw, side, false)
    const [uh, ul, vh, vl] = pixels(256 + i, 0)
    const [cx, sy, s] = pixels(256 + i, 1)
    assert.ok(Math.abs(centre(uh, ul) - u) < 0.000123 && Math.abs(centre(vh, vl) - v) < 0.000123)
    assert.equal(s, side > 0 ? 255 : 0)
    const delta = Math.atan2(sy - 127.5, cx - 127.5) - yaw
    assert.ok(Math.cos(delta) > 0.99 && Math.sin(delta) * side < 0)
    assert.equal(pixels(256 + Math.floor((8 + u) * 8), 8 + Math.floor((8 + v) * 8))[0], i)
  }
  footprints.texture.dispose()
})

test('boot relief has a depressed toe, deeper heel irons and a raised rim', () => {
  const footprints = new Tracks()
  const { data, width } = footprints.texture.image
  const depth = (x, z) => data[4 * (128 + x + (256 + z) * width) + 2]
  // Average across the raised and recessed parts of a whole tread.
  const mm = (z) => {
    let sum = 0
    for (let i = -12; i <= 12; i++) for (let j = -11; j <= 11; j++) sum += depth(i, z + j)
    return 50 * (sum / (25 * 23 * 255) - 0.5)
  }
  const toe = mm(104),
    heel = mm(-106),
    arch = mm(-18)
  assert.ok(heel > 12 && heel < 14 && toe > 10 && toe < 12 && arch > 3 && arch < 6)
  assert.ok(depth(-35, -15) < depth(28, -15))
  let deep = 0,
    rim = 0
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < 256; i++) {
      if (depth(i - 128, j - 256) >= 225) deep++
      if (depth(i - 128, j - 256) < 110) rim++
    }
  assert.ok(deep > 100 && rim > 4000)
  assert.equal(depth(0, 211), 128)
  footprints.texture.dispose()
})

test('digging clears the mound, overlapping strikes and recycled indices never leave old marks', () => {
  const stamps = new Tracks()
  const { data, width } = stamps.texture.image
  const ids = (x, z) => {
    const p = (256 + Math.floor((8 + x) * 8) + (8 + Math.floor((8 + z) * 8)) * width) * 4
    return Array.from(data.subarray(p, p + 4))
  }
  stamps.press(0, -0.68, 0, 1, false)
  stamps.press(0, 3.72, 0.04, -1, true)
  stamps.press(0, 3.72, 0.06, 1, false)
  stamps.press(0, 4.75, 0, 0, false)
  assert.deepEqual(ids(0, -0.68), [1, 0, 0, 0])
  assert.deepEqual(ids(0, 3.72), [3, 2, 0, 0])
  assert.deepEqual(ids(0, 4.75), [0, 0, 0, 0])
  stamps.dig()
  assert.deepEqual(ids(0, -0.68), [0, 0, 0, 0])
  assert.deepEqual(ids(0, 3.72), [3, 2, 0, 0])
  for (let i = 0; i < 255; i++) stamps.press(6.84, -7.2, 0.04, 1, true)
  assert.deepEqual(ids(0, 3.72), [0, 0, 0, 0])
  assert.deepEqual(ids(6.84, -7.2), [3, 2, 1, 255])
  assert.deepEqual(ids(-6.84, 7.2), [0, 0, 0, 0])
  stamps.texture.dispose()
})

test('alternating footprints are world-fixed, expire and respect reduced motion', () => {
  const impacts = new Impacts()
  const gait = new Gait()
  assert.equal(gait.step(1.06, false), 0)
  const left = gait.step(0.025, false)
  assert.equal(left, -1)
  impacts.walk(0.016, left, 0, 0, Math.PI / 2, false, false)
  const w = impacts.waves
  assert.ok(Math.abs(w[0] + 0.226) < 0.0001 && Math.abs(w[1] - 0.123) < 0.0001)
  assert.ok(w[3] < 0)
  const right = gait.step(1.45, true)
  assert.equal(right, 1)
  impacts.walk(0.36, right, 0, -1.448, 0, true, false)
  assert.ok(Math.abs(w[4] - 0.123) < 0.0001 && Math.abs(w[5] + 1.674) < 0.0001)
  assert.ok(Math.abs(w[2] - 0.36) < 0.0001 && w[7] < w[3])
  impacts.walk(0.94, 0, 0, 1, 0, false, false)
  assert.equal(w[3], 0)
  assert.notEqual(w[7], 0)
  impacts.walk(0.064, -1, 0, 1, 0, false, true)
  for (let i = 3; i < w.length; i += 4) assert.equal(w[i], 0)
})

import { retarget, gateTravel, barrelRadius, damLevel, damSeconds } from '../src/sluice.ts'

test('pressure precedes lift and drawdown, and the cable travel matches the gates', () => {
  const closed = { gatesOpen: false, lowTide: false }
  const open = { ...closed, gatesOpen: true }
  const drive = retarget(345, closed, open)
  const initial = drive.sample(345)
  const early = drive.sample(600)
  assert.ok(early.angle < initial.angle && early.pressure > 0)
  assert.equal(early.gate, 0)
  assert.equal(early.level, initial.level)
  let last = initial,
    overshoot = 0,
    wound = 0
  for (let ms = 0; ms <= damSeconds * 1000; ms++) {
    const motion = drive.sample(345 + ms)
    assert.ok(motion.gate >= last.gate && motion.gate <= 1)
    assert.ok(motion.level <= last.level)
    overshoot = Math.max(overshoot, motion.pressure)
    wound += ((motion.gate - last.gate) * gateTravel) / barrelRadius
    last = motion
  }
  assert.ok(overshoot > 1 && overshoot < 1.2)
  assert.ok(Math.abs(wound * barrelRadius - 4.328) < 1e-5)
  assert.equal(last.pressure, 1)
  assert.equal(last.gate, 1)
  assert.ok(Math.abs(last.level - damLevel(open)) < 1e-5)
  assert.equal(drive.run(345 + damSeconds * 1000), false)
})

test('a second action rebinds moving parts and a reversal starts at the current height', () => {
  const closed = { gatesOpen: false, lowTide: false }
  const open = { ...closed, gatesOpen: true }
  const drive = retarget(0, closed, open)
  drive.drive.push(() => assert.fail('stale callback'))
  const same = retarget(930, open, open, drive)
  assert.equal(same, drive)
  let current
  same.drive.push((m) => (current = m))
  assert.equal(same.run(1457), true)
  assert.ok(current.gate > 0 && current.gate < 1)
  const back = retarget(1457, open, closed, same)
  assert.deepEqual(current, back.sample(1457))
  assert.equal(back.sample(4200).gate, 0)
  assert.ok(Math.abs(back.sample(4200).level - damLevel(closed)) < 1e-5)
  assert.equal(retarget(5102, closed, closed, back), undefined)
})

test('a drop has one audible impact per crossing, without playing old hits after a pause or rebuild', () => {
  const drops = new Impacts(
    [
      [0, 4.905, 1],
      [0.6, 4.905, -1],
    ],
    () => 0,
  )
  assert.equal(drops.rain(0, 0.989).hit, false)
  assert.equal(drops.rain(0, 1).hit, true)
  assert.equal(drops.rain(1, 1).hit, false)
  assert.equal(drops.rain(0, 1).hit, false)
  assert.equal(drops.rain(0, 1.016).hit, false)
  assert.equal(drops.rain(0, 3.234).hit, false)
  assert.equal(drops.rain(0, 0).hit, false)
  assert.equal(drops.rain(0, 0.993).hit, false)
  assert.equal(drops.rain(0, 1.005).hit, true)
})

test('the same planted sole touches wet stone during a normal or reduced-motion walk', () => {
  const floor = new Impacts()
  for (const still of [false, true]) {
    const shoe = floor.walk(0.02, -1, 0.123, 0.226, 0, false, still)
    assert.equal(wetBoot(25, 0.747, shoe), true)
    assert.equal(wetBoot(25, 0.21, shoe), false)
    assert.equal(wetBoot(33, 0.63, shoe), false)
    assert.equal(wetBoot(33, 0.63, { ...shoe, v: 1 }), true)
    const dip = new Impacts([[0, 3.462, 0]], () => 0)
    const strike = dip.walk(0.02, 1, -0.123, 0.226, 0, true, still)
    assert.equal(strike.nearest, 0)
    assert.equal(wetBoot(33, 0.63, strike), true)
    assert.equal(dip.waves[3] !== 0, !still)
  }
})

test('looking around the player returns smoothly to rest across the rear seam', () => {
  for (const n of [-3, -1, 0, 1, 3]) {
    let before = glance(n * Math.PI - 3.2)
    for (let i = -3199; i <= 3200; i++) {
      const next = glance(n * Math.PI + 0.001 * i)
      assert.ok(Math.abs(next) <= 1.52)
      assert.ok(Math.abs(next - before) < 0.0025)
      before = next
    }
    assert.ok(Math.abs(glance(n * Math.PI)) < 1e-9)
  }
  for (const angle of [-1.34, -0.87, -0.2, 0, 0.54, 0.855, 1.38])
    assert.ok(Math.abs(glance(angle) - angle) < 1e-8)
})

test('lids cross a solid globe and stay closed when a character falls', () => {
  for (const human of [true, false])
    for (const asleep of [true, false]) {
      const head = new Group()
      const kit = {
        group(p) {
          const g = new Group()
          p.add(g)
          return g
        },
        mat: () => new MeshStandardMaterial(),
        mesh(p, g, m) {
          const mesh = new Mesh(g, m)
          p.add(mesh)
          return mesh
        },
      }
      eye(kit, head, 0.033, 0.0106, 0.0796, human ? 0.01325 : 0.027, 0x63776a, asleep, human)
      const socket = head.children[0]
      const [globe, top, bottom] = socket.children
      const lid = head.userData.eyes[0]
      const edge = (part) =>
        new Vector3().fromBufferAttribute(part.geometry.attributes.position, 14).applyEuler(part.rotation)
      let last = 1,
        closed = 0
      for (let i = 0; i <= 879; i++) {
        const opening = blinkAt(i / 100, !human)
        if (opening === 0 && last > 0) closed++
        assert.ok(Math.abs(last - opening) < 0.19)
        lid(opening, Math.sin(i) * 0.15, 0.072)
        assert.deepEqual(globe.scale.toArray(), [1, 1, 1])
        assert.ok(Math.abs(globe.rotation.y - Math.sin(i) * 0.15) < 1e-9)
        if (opening === 0 || asleep) assert.ok(edge(top).y < edge(bottom).y)
        if (opening === 1 && !asleep) assert.ok(edge(top).y - edge(bottom).y > 0.64)
        last = opening
      }
      assert.equal(closed, 3)
      socket.children.forEach((child) => {
        child.geometry.dispose()
        child.material.dispose()
      })
    }
})

test('limestone shelves border the same wet patches as the ripples and boots', () => {
  for (const coarse of [true, false]) {
    const zone = 134
    const shift = catchmentOffset(zone)
    const edge = (x, z) => wetFloor(shift, x, z).edge
    const drops = [new Vector3(1.61, 3.1, 2), new Vector3(-0.115, 2.71, -2.57)]
    const mesh = rimstone(drops, edge, () => true, coarse)
    const { position, normal, color } = mesh.attributes
    assert.ok(mesh.index.count > 2600)
    const ids = new Set(mesh.index.array)
    let wet = 0,
      dry = 0,
      high = 0
    const a = new Vector3(),
      b = new Vector3(),
      c = new Vector3()
    for (const id of ids) {
      const { x: u, y, z: v } = a.fromBufferAttribute(position, id)
      const distance = Math.min(...drops.map((p) => Math.hypot(p.x - u, p.z - v)))
      assert.ok(y < 0.061 && y >= -0.016)
      assert.ok(Math.abs(distance - 0.328) < 0.19)
      assert.ok(b.fromBufferAttribute(normal, id).length() > 0.9999)
      if (y > 0.017) high++
      if (color.getX(id) < 0.04) continue
      if (wetBoot(zone, 0, { u, v, nearest: distance })) wet++
      else dry++
    }
    assert.ok(wet > 100 && dry > 100 && high > 16)
    for (let i = 0; i < mesh.index.count; i += 3) {
      a.fromBufferAttribute(position, mesh.index.getX(i))
      b.fromBufferAttribute(position, mesh.index.getX(i + 1))
      c.fromBufferAttribute(position, mesh.index.getX(i + 2))
      assert.ok(b.sub(a).cross(c.sub(a)).y > 0)
    }
    assert.equal(
      rimstone(drops, edge, () => false, coarse),
      undefined,
    )
    mesh.dispose()
  }
})

test('A falling drop and its splash clear crystal facets, overhangs and instanced needles', () => {
  const scene = new Scene()
  const material = new MeshStandardMaterial()
  const needles = new InstancedMesh(new BoxGeometry(0.047, 0.268, 0.057), material, 2)
  const fan = new Group()
  fan.position.x = 2
  needles.setMatrixAt(0, new Matrix4().makeTranslation(0.159, 0.099, 0.066))
  needles.setMatrixAt(1, new Matrix4().makeTranslation(-2, 1.21, 0))
  fan.add(needles)
  scene.add(fan)
  const floor = new Mesh(new BoxGeometry(22, 0.11, 3), material)
  floor.position.y = -0.055
  scene.add(floor)
  const face = new BufferGeometry()
  face.setAttribute(
    'position',
    new Float32BufferAttribute([3, 0.839, -1, 3, 0.872, 0.415, 4.3, 0.907, -1], 3),
  )
  scene.add(new Mesh(face, material))
  // A crystal to one side of a pool. Its bounding box includes x=4
  // but the sloping edge of the actual facet misses the droplet.
  const tip = (x) => new Vector3(x, 2.15, 0)
  const low = tip(5.886)
  low.y = 0.731
  const sites = [0, 2, 3.18, 4, 6.13, 7.7].map(tip)
  assert.deepEqual(catchments(scene, [...sites, low]), [low, sites[3], sites[5]])
  assert.deepEqual(catchments(scene, []), [])
})

test('each timber brace reaches the post below and the head beam above on both walls', () => {
  for (const d of [1, -1]) {
    for (const [post, heel, end, top] of [
      [1.544, 2.11, 0.53, 2.98],
      [-0.052, 1.837, -0.288, 2.125],
    ]) {
      const brace = knee(post * d, heel, end * d, top)
      for (const t of [0, 0.674, 1]) {
        const y = (t - 0.5) * brace.length
        const v = new Vector3(0, y, 0).applyAxisAngle(new Vector3(0, 0, 1), brace.angle)
        const expected = t === 0.674 ? [brace.pinX, brace.pinY] : t ? [end * d, top] : [post * d, heel]
        assert.ok(Math.hypot(brace.x + v.x - expected[0], brace.y + v.y - expected[1]) < 1e-10)
      }
    }
  }
})

test('splinters, splits and sawn ends form one closed outward facing beam', () => {
  const p = new Vector3(),
    q = new Vector3(),
    r = new Vector3(),
    cross = new Vector3()
  // Include the narrow broken offcuts and a joist spanning the whole mine.
  for (const sizes of [
    [0.124, 0.559, 0.148],
    [0.167, 1.357, 0.186],
    [0.261, 12.707, 0.333],
  ]) {
    for (const seed of [0, -420, 17, 61, 77, 109]) {
      const g = hewnGeometry(...sizes, seed, seed % 2 === 0)
      const { position, normal, uv } = g.attributes
      const ids = g.index.array
      const keys = []
      for (let i = 0; i < position.count; i++) {
        keys.push(p.fromBufferAttribute(position, i).toArray().join('/'))
        assert.ok(Math.abs(p.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
      }
      // Weld the UV and normal seams before checking manifoldness.
      const edges = new Map()
      for (let i = 0; i < ids.length; i += 3) {
        const a = ids[i],
          b = ids[i + 1],
          c = ids[i + 2]
        const end = uv.getX(a) < 0
        assert.equal(end, uv.getX(b) < 0)
        assert.equal(end, uv.getX(c) < 0)
        p.fromBufferAttribute(position, a)
        q.fromBufferAttribute(position, b).sub(p)
        r.fromBufferAttribute(position, c).sub(p)
        cross.crossVectors(q, r)
        assert.ok(cross.lengthSq() > 1e-16)
        if (end) assert.ok(cross.y * p.y > 0, 'inverted end grain')
        else assert.ok(cross.x * p.x + cross.z * p.z > 0, 'folded side')
        for (let j = 0; j < 3; j++) {
          const u = keys[ids[i + j]],
            v = keys[ids[i + ((j + 1) % 3)]]
          const key = u + '|' + v
          assert.ok(!edges.has(key))
          edges.set(key, v + '|' + u)
        }
      }
      for (const reverse of edges.values()) assert.ok(edges.has(reverse), 'open cut edge')
      g.dispose()
    }
  }
})

test('The tray and leaflet stay behind the lid until the door clears the runners', () => {
  let last = -1
  for (let i = 0; i <= 1000; i++) {
    const { door, flag, tray } = postPose(i / 1000)
    assert.ok(door >= 0 && door < 1.69 && flag >= -1.61 && flag <= -0.14)
    assert.ok(tray >= last)
    last = tray
    // Separation of the underside of the runner at the leading edge
    // from the inner plate. Once horizontal, the hinge is the high end.
    const margin =
      door >= Math.PI / 2 ? 0.024 : (0.395 - tray - 0.194) * Math.cos(door) + 0.024 * Math.sin(door)
    assert.ok(margin - 0.003 > 0.02)
  }
})
