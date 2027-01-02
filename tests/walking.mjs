import assert from 'node:assert/strict'
import test from 'node:test'
import { crossing, crossingTime, passages, straightAhead, travelSpeed, walkingLabel } from '../src/walking.ts'
import { remappable, upgradeKeys } from '../src/controls.ts'

const east = { dir: 'east', x: 4, z: 0 }
const north = { dir: 'north', x: 0, z: -4 }
const open = () => true
const wall = () => false
const facingEast = -Math.PI / 2
const velocity = (yaw, speed = travelSpeed(false)) => ({
  x: -Math.sin(yaw) * speed,
  z: -Math.cos(yaw) * speed,
})
const approach = (routes, p, yaw, pitch, canStand) => {
  const hit = crossing().advance(routes, p, velocity(yaw), pitch, canStand, 0)
  return routes.find((r) => r.dir === hit?.dir)
}
const setup = (here, dir, to, extra = {}) => ({
  here,
  exits: [{ dir, to }],
  visible: [],
  inventory: [],
  ...extra,
})

test('only straight forward input can start a crossing', () => {
  for (const keys of [[], ['KeyD'], ['KeyA'], ['KeyS'], ['ArrowUp'], ['ShiftLeft']])
    assert.equal(straightAhead(new Set(keys)), false)
  for (const key of ['KeyA', 'KeyD', 'KeyS', 'ArrowLeft', 'ArrowRight'])
    assert.equal(straightAhead(new Set(['KeyW', key])), false)
  for (const keys of [['KeyW'], ['KeyW', 'ShiftLeft'], ['KeyW', 'ControlLeft']])
    assert.equal(straightAhead(new Set(keys)), true)
})

test('face the exit and approach a real boundary, including beyond an inset sign', () => {
  const room = (x, z) => x < 5.5 && z > -5.5
  const aim = (x, z, yaw, can = room) => approach([east, north], { x, z }, yaw, 0, can)
  assert.equal(aim(3, 0, facingEast), east)
  assert.equal(aim(0, -3, 0), north)
  assert.equal(aim(3, 0, 0), undefined)
  assert.equal(aim(3, 0, -facingEast), undefined)
  assert.equal(aim(4.15, 0, facingEast), east)
  assert.equal(aim(4.15, 0, -facingEast), undefined)
  assert.equal(aim(3, 0, facingEast, open), undefined)
  assert.equal(aim(3, 0.8, facingEast), undefined)
  assert.equal(aim(1.8, 0, facingEast), undefined)
  assert.equal(aim(1.8, 0, facingEast, wall), east)
  assert.equal(
    aim(1.8, 0, facingEast, (x) => x > 2.8),
    undefined,
  )
  assert.equal(aim(1, 0, facingEast, wall), undefined)
  assert.equal(approach([east], { x: 3, z: 0 }, facingEast, -1.3, room), undefined)
  assert.equal(approach([east], { x: 3, z: 0 }, facingEast, 1.3, room), undefined)
})

test('a continuous hold gives the full warning after a turn, release or long frame', () => {
  const clock = crossing()
  const hold = (route, ms) =>
    clock.advance([route], { ...route }, velocity(route === east ? facingEast : 0), 0, wall, ms).progress
  assert.equal(hold(east, 10000), 0)
  assert.equal(hold(east, 10000), 250 / crossingTime)
  assert.equal(hold(north, 20), 0)
  assert.equal(hold(north, 200), 200 / crossingTime)
  assert.ok(clock.cancel())
  assert.ok(!clock.cancel())
  assert.equal(hold(north, 200), 0)
  for (let t = 50; t < crossingTime; t += 50) assert.equal(hold(north, 50), t / crossingTime)
  assert.equal(hold(north, 50), 1)
  assert.equal(walkingLabel('east'), 'Going East')
  assert.equal(walkingLabel('nw'), 'Going NW')
  assert.equal(walkingLabel('in'), 'Climbing inside')
  assert.equal(walkingLabel('up'), 'Climbing up')
})

test('the first warning is one crossing time from the edge at keyboard, sprint and stick speeds', () => {
  const sign = { dir: 'east', x: 6.6, z: 0 }
  const floor = (x) => x < 7.5
  assert.equal(crossingTime, 1250)
  for (const [speed, distance] of [
    [travelSpeed(false), 3.625],
    [travelSpeed(true), 6.625],
    [travelSpeed(false) * 0.72, 2.61],
  ]) {
    for (const fps of [10, 30, 60, 90, 120]) {
      const clock = crossing()
      const v = velocity(facingEast, speed)
      const p = { x: 7.5 - distance - 0.01, z: 0 }
      const advance = (ms) => clock.advance([sign], p, v, 0, floor, ms)
      assert.equal(advance(0), undefined)
      p.x += 0.011
      assert.equal(advance(0).progress, 0)
      let elapsed = 0
      while (elapsed < crossingTime) {
        const delta = Math.min(1000 / fps, crossingTime - elapsed)
        const hit = advance(delta)
        elapsed += delta
        assert.equal(hit.dir, 'east')
        assert.ok(Math.abs(p.x - Math.min(7.5, 7.5 - distance + 0.001 + (speed * elapsed) / 1000)) < 0.002)
        assert.ok(p.x < 7.5)
        assert.ok(Math.abs(hit.progress - elapsed / crossingTime) < 0.001)
        if (elapsed === crossingTime) assert.equal(hit.progress, 1)
      }
    }
  }
})

test('a short approach stops at the edge and leaves the full time to cancel or restart', () => {
  const clock = crossing()
  const p = { x: 3.7, z: 0 }
  const advance = (ms) => clock.advance([east], p, velocity(facingEast), 0, (x) => x < 4.2, ms)
  assert.equal(advance(50).progress, 0)
  assert.ok(p.x > 3.7)
  assert.ok(advance(200).travel > 0)
  assert.ok(p.x > 4.198 && p.x < 4.2)
  assert.equal(advance(250).travel, 0)
  assert.ok(clock.cancel())
  assert.equal(advance(50).progress, 0)
  for (let i = 1; i <= 5; i++) assert.equal(advance(250).progress, i / 5)
})

test('easing the stick back cannot complete the crossing before reaching the edge', () => {
  const clock = crossing()
  const p = { x: 0.4, z: 0 }
  const push = (speed, ms) => clock.advance([east], p, velocity(facingEast, speed), 0, (x) => x < 4, ms)
  assert.equal(push(2.9, 0).progress, 0)
  for (let i = 0; i < 5; i++) assert.ok(push(2.1, 250).progress < 1)
  assert.ok(p.x < 3.1)
  push(2.1, 250)
  assert.equal(push(2.1, 250).progress, 1)
  assert.ok(p.x > 3.998 && p.x < 4)
})

test('an oblique walk continues past the marker and cancels on turning away', () => {
  const clock = crossing()
  const p = { x: 2.5, z: 1.5 }
  const v = velocity(-Math.PI / 4)
  const advance = (motion, ms) => clock.advance([east], p, motion, 0, (x) => x < 4.9, ms)
  assert.equal(advance(v, 0).dir, 'east')
  for (let i = 0; i < 4; i++) assert.equal(advance(v, 250).dir, 'east')
  assert.ok(p.x > east.x)
  assert.equal(advance(velocity(-facingEast), 50), undefined)
  assert.ok(clock.cancel())
  // A fresh push on the same diagonal should still cross the edge,
  // even if the player released forward after passing the sign.
  assert.equal(advance(v, 0)?.progress, 0)
  for (let i = 1; i <= 5; i++) assert.equal(advance(v, 250).progress, i / 5)
  assert.ok(p.x > 4.898 && p.x < 4.9)
})

test('measure to the first ledge and reject a piece of furniture before the sign', () => {
  const clock = crossing()
  const p = { x: 0, z: 0 }
  const walk = (floor, ms) => clock.advance([east], p, velocity(facingEast), 0, floor, ms)
  assert.equal(
    walk((x) => x < 1.6 || (x > 2.1 && x < 3.4), 0),
    undefined,
  )
  const ledge = (x) => x < 2.094 || (x > 2.166 && x < 2.3)
  assert.equal(walk((x) => x < 2.094 || x > 3.8, 0).dir, 'east')
  clock.cancel()
  assert.equal(walk((x) => x < 2.094, 0).dir, 'east')
  clock.cancel()
  // A narrow cleft just beyond a marker still stops the player.
  const sign = { ...east, x: 1.79 }
  const push = (ms) => clock.advance([sign], p, velocity(facingEast, 2.088), 0, ledge, ms)
  assert.equal(push(0).progress, 0)
  for (let i = 1; i <= 5; i++) assert.equal(push(250).progress, i / 5)
  assert.ok(p.x > 2.092 && p.x < 2.094)
})

test('the approach to an open hatch ends at its lip even when the floor continues', () => {
  const routes = passages(setup(75, 'down', 33, { visible: [{ id: 240, open: true }] }), [])
  const clock = crossing()
  const p = { x: 0, z: 4.5 }
  const climb = (ms) => clock.advance(routes, p, velocity(0), -0.56, open, ms)
  assert.equal(climb(0).progress, 0)
  for (let i = 1; i <= 5; i++) assert.equal(climb(250).progress, i / 5)
  assert.ok(Math.abs(p.z - 0.98) < 0.001)
})

test('walk-through commands are restricted to reachable story exits', () => {
  const route = setup(137, 'east', 85)
  for (const flag of ['dark', 'boat', 'quit', 'epilogue'])
    assert.deepEqual(passages({ ...route, [flag]: true }, [east]), [])
  assert.deepEqual(passages(route, [north]), [])
  assert.deepEqual(passages(route, [east]), [east])
  for (const state of [
    setup(125, 'east', 202),
    setup(123, 'north', 95),
    setup(95, 'west', 86),
    setup(127, 'east', 130, { visible: [{ id: 150 }] }),
    setup(38, 'south', 13, { visible: [{ id: 211 }] }),
    setup(8, 'west', 249, { inventory: [{ id: 146 }] }),
    setup(81, 'down', 0),
  ])
    assert.deepEqual(passages(state, [{ ...east, dir: state.exits[0].dir }]), [])
  assert.deepEqual(passages(setup(125, 'east', 202, { rainbow: true }), [east]), [east])
  assert.deepEqual(passages(setup(123, 'north', 95, { lowTide: true }), [north]), [north])
  assert.deepEqual(passages(setup(127, 'east', 130), [east]), [east])
  // Maze loops are real directions. A new key press is required after a loop.
  assert.deepEqual(passages(setup(173, 'east', 173), [east]), [east])
})

test('an open window is climbable only from the front and only when in scope', () => {
  const outside = setup(85, 'in', 27)
  for (const visible of [
    [],
    [{ id: 243, open: false }],
    [{ id: 230, open: true }],
    [{ id: 240, open: true }],
  ])
    assert.deepEqual(passages({ ...outside, visible }, []), [])
  const visible = [{ id: 243, open: true }]
  const window = passages({ ...outside, visible }, [])
  assert.equal(approach(window, { x: 3.2, z: -5.25 }, 0, 0, open)?.dir, 'in')
  assert.equal(approach(window, { x: 3.2, z: -5.25 }, Math.PI, 0, open), undefined)
  assert.equal(approach(window, { x: 2.34, z: -5.83 }, facingEast, 0, open), undefined)
  assert.deepEqual(passages({ ...outside, visible, exits: [] }, []), [])
  assert.equal(passages(setup(27, 'out', 85, { visible }), [])[0].dir, 'out')
})

test('the stairs have separate landings and a deliberate downward approach to the hatch', () => {
  const kitchen = passages(setup(27, 'up', 187), [])
  assert.equal(approach(kitchen, { x: -4, z: -1 }, Math.PI, 0.55, wall)?.dir, 'up')
  assert.equal(approach(kitchen, { x: -3, z: 0.2 }, Math.PI / 2, 0, wall), undefined)
  const attic = passages(setup(187, 'down', 27), [])
  assert.equal(approach(attic, { x: -3.2, z: 4.2 }, 0, -0.47, open)?.dir, 'down')
  const room = setup(75, 'down', 33)
  assert.deepEqual(passages(room, []), [])
  const hatch = passages({ ...room, visible: [{ id: 240, open: true }] }, [])
  assert.equal(approach(hatch, { x: 0, z: 2 }, 0, 0, open), undefined)
  assert.equal(approach(hatch, { x: 0, z: 2 }, 0, -0.56, open)?.dir, 'down')
})

test('custom bindings from previous releases keep their meanings without collisions', () => {
  assert.deepEqual(upgradeKeys({}), {})
  assert.equal(remappable.KeyC, 'Controls')
  assert.equal(remappable.KeyM, 'Wait')
  assert.equal(remappable.KeyT, 'Travel')
  assert.equal(remappable.KeyJ, 'Journal')
  for (const saved of [
    { KeyM: 'KeyP', KeyE: 'KeyC' },
    { KeyM: 'KeyE', KeyE: 'KeyM' },
    { KeyT: 'KeyW', KeyW: 'KeyT' },
    { KeyM: 'KeyT', KeyT: 'KeyM' },
    { KeyM: 'KeyC', KeyT: 'KeyY', KeyR: 'KeyM' },
    { KeyE: 'KeyC', KeyW: 'KeyE', KeyM: 'KeyW', Tab: 'KeyM' },
  ]) {
    const updated = upgradeKeys(saved)
    const actual = (key) => updated[key] || key
    for (const [old, code] of Object.entries(saved))
      assert.equal(actual(old === 'KeyM' ? 'KeyT' : old === 'KeyT' ? 'KeyM' : old), code)
    assert.equal(new Set(Object.keys(remappable).map(actual)).size, Object.keys(remappable).length)
  }
})
