import assert from 'node:assert/strict'
import test from 'node:test'
import { crossing, crossingTime, passages, straightAhead, approach, walkingLabel } from '../src/walking.ts'
import { remappable, upgradeKeys } from '../src/controls.ts'

const east = { dir: 'east', x: 4, z: 0 }
const north = { dir: 'north', x: 0, z: -4 }
const open = () => true
const wall = () => false
const facingEast = -Math.PI / 2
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

test('the marker has to be ahead, close and in the line of travel', () => {
  const aim = (x, z, yaw, can = open) => approach([east, north], { x, z }, yaw, 0, can)
  assert.equal(aim(3, 0, facingEast), east)
  assert.equal(aim(0, -3, 0), north)
  assert.equal(aim(3, 0, 0), undefined)
  assert.equal(aim(3, 0, -facingEast), undefined)
  assert.equal(aim(4.15, 0, facingEast), undefined)
  assert.equal(aim(3, 0.8, facingEast), undefined)
  assert.equal(aim(1.8, 0, facingEast), undefined)
  assert.equal(aim(1.8, 0, facingEast, wall), east)
  assert.equal(
    aim(1.8, 0, facingEast, (x) => x > 2.8),
    undefined,
  )
  assert.equal(aim(1, 0, facingEast, wall), undefined)
  assert.equal(approach([east], { x: 3, z: 0 }, facingEast, -1.3, open), undefined)
  assert.equal(approach([east], { x: 3, z: 0 }, facingEast, 1.3, open), undefined)
})

test('a continuous hold gives the full warning after a turn, release or long frame', () => {
  const clock = crossing()
  assert.equal(clock.step(east, 10000), 0)
  assert.equal(clock.step(east, 10000), 250 / crossingTime)
  assert.equal(clock.step(north, 20), 0)
  assert.equal(clock.step(north, 200), 200 / crossingTime)
  assert.ok(clock.cancel())
  assert.ok(!clock.cancel())
  assert.equal(clock.step(north, 200), 0)
  for (let t = 50; t < crossingTime; t += 50) assert.equal(clock.step(north, 50), t / crossingTime)
  assert.equal(clock.step(north, 50), 1)
  assert.equal(walkingLabel('east'), 'Going East')
  assert.equal(walkingLabel('nw'), 'Going NW')
  assert.equal(walkingLabel('in'), 'Climbing inside')
  assert.equal(walkingLabel('up'), 'Climbing up')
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
