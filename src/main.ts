import { version } from '../package.json'
import { prompts } from './prompts'
import { joystick, pushingForward, touchButton, touchLayout, trackPointer } from './touch'
import { shortcutIcon } from './icons'
import { remappable, upgradeKeys } from './controls'
import { direction, straightAhead, walkingLabel } from './walking'
import { captions } from './captions'
import { travelIndicator } from './loading'
import { drawAtlas } from './atlas'
import { sketch, record, inMaze, type Route } from './map'
import * as fx from './sound'
import { cue } from './score'
import './style.css'
import './mobile.css'
import { get, set, getMany } from 'idb-keyval'
import type { State, Item, world } from './world'
import { actions, label, noun, pairing, type Action } from './actions'
const $ = (id: string) => document.getElementById(id)!
const panel = $('panel'),
  shade = $('shade'),
  menu = $('menu'),
  hud = $('hud'),
  title = $('title')
const touch = touchLayout(releaseInput)
if (touch) {
  $('top').hidden = true
  $('keys').remove()
  $('target').tabIndex = 0
}
const loading = travelIndicator($('world'))
const narration = captions($('story'), touch)
const base = new URL('./', location.href).href
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
$('version').textContent = '3D Edition v' + version
function preferences() {
  try {
    return JSON.parse(localStorage.getItem('options') || '{}') || {}
  } catch {
    return {}
  }
}
const config = {
  fov: 65,
  captions: 100,
  keys: {},
  walkThrough: true,
  volume: 45,
  effects: 70,
  ambience: 55,
  mute: false,
  bob: true,
  hdr: null,
  displayHDR: true,
  sensitivity: 52,
  resolution: 1.25,
  adaptive: true,
  metering: true,
  ...preferences(),
}
if (!config.keyLayout) {
  config.keys = upgradeKeys(config.keys || {})
  config.keyLayout = 2
}
let render: ReturnType<typeof world>,
  s: State,
  file: any,
  history: string[] = [],
  visited: Record<number, string> = {},
  edges: string[] = [],
  pending = '',
  busy = false,
  playing = false,
  current = 0,
  timer = 0,
  opening = false,
  defaultHdr = true,
  finished = false
let restored: any = null,
  routes: Route[] = []
const paused = () => !shade.hidden || !playing || !!render?.suspended
const configSave = () => {
  try {
    localStorage.setItem('options', JSON.stringify(config))
  } catch {
    toast('Settings can only be kept for this session.')
  }
}
function el(tag: string, parent: HTMLElement, value = '', cls = '') {
  const x = document.createElement(tag)
  parent.append(x)
  x.textContent = value
  x.className = cls
  return x
}
function button(parent: HTMLElement, value: string, cb: () => void, cls = '') {
  const b = el('button', parent, value, cls) as HTMLButtonElement
  b.setAttribute('aria-label', value)
  b.onclick = cb
  return b
}
function toast(msg: string) {
  $('toast').textContent = msg
  $('toast').hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => ($('toast').hidden = true), 3000)
}
let audio = new Audio(),
  track = 'empire',
  crossfade = 0
const levels: Record<string, number> = {
  barrow: -17.4,
  dam: -21.9,
  danger: -22.5,
  depth: -22.5,
  empire: -23.4,
  end: -16,
  falls: -21.7,
  field: -15,
  forest: -19.6,
  hades: -27.9,
  house: -20.1,
  maze: -25.7,
  mine: -19.3,
  river: -16.4,
  thief: -23.8,
  water: -15.3,
}
const level = () => (config.mute ? 0 : config.volume * 0.01 * Math.min(1, 10 ** ((-24 - levels[track]) / 20)))
const fading = new Set<HTMLAudioElement>()
function play(t = track) {
  if (t !== track || !audio.src) {
    const old = audio
    track = t
    audio = new Audio('./music/' + t + '.mp3')
    audio.loop = true
    const from = old.volume
    audio.volume = 0
    fading.add(old)
    const start = performance.now(),
      active = audio
    const f = setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / 1400)
      old.volume = config.mute ? 0 : from * (1 - k)
      if (active === audio) audio.volume = level() * k
      if (k === 1) {
        old.pause()
        old.removeAttribute('src')
        fading.delete(old)
        clearInterval(f)
      }
    }, 50)
    crossfade = start + 1400
  } else if (performance.now() >= crossfade) audio.volume = level()
  if (config.mute) {
    audio.pause()
    fading.forEach((el) => el.pause())
  } else if (audio.paused) audio.play().catch(() => {})
}
function soundIcon() {
  $('sound').setAttribute('aria-pressed', String(config.mute))
  $('sound').title = config.mute ? 'Unmute all audio' : 'Mute all audio'
  $('sound').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="' +
    (config.mute ? 'M16 10l5 5m-5 0l5-5' : 'M16 8q4 4 0 8M19 5q7 7 0 14') +
    '"/></svg>'
}
soundIcon()
function toggleSound() {
  config.mute = !config.mute
  fx.enable(config)
  play()
  soundIcon()
  configSave()
}
$('sound').onclick = toggleSound
function soundSetting() {
  const toggle = row('Sound', () => {
    toggleSound()
    update()
  })
  toggle.setAttribute('role', 'switch')
  function update() {
    toggle.setAttribute('aria-checked', String(!config.mute))
    toggle.querySelector('small')!.textContent = config.mute ? 'Off' : 'On'
  }
  update()
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('Use your browser’s full screen control.')
  }
}
document.addEventListener(
  'pointerdown',
  () => {
    play()
    fx.enable(config)
  },
  { once: true },
)
for (let i = 0; i < 53; i++) {
  const x = el('i', $('embers')),
    r = Math.random() * 2.5 + 0.8
  x.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    (32 + Math.random() * 76) +
    '%;width:' +
    r +
    'px;height:' +
    r +
    'px;animation-delay:-' +
    Math.random() * 19 +
    's;animation-duration:' +
    (8 + Math.random() * 11) +
    's'
}
// For an unobstructed first-person view, hide both overlays: browser
// controls and in-scene wayfinding. The next action restores them first.
let scenic = false
let comparing = false
const comparison = 'Bounced light off'
function compareLight(hold: boolean) {
  if (comparing === hold) return
  comparing = hold
  render.showBounce(!hold)
  if (hold && !scenic) toast(comparison)
  else if ($('toast').textContent === comparison) $('toast').hidden = true
}
function sceneryOnly(hide: boolean) {
  if (scenic === hide) return
  scenic = hide
  if (hide) releaseInput()
  narration.pause('scenery', hide)
  document.body.classList.toggle('scenic', hide)
  render?.showMarkers(!hide)
  hints.cancel()
  hints.clear()
}
// The last view is still a scene. Hold on to the result dialog and camera
// placement while the player looks around, without resuming the interpreter.
let returnToEnding: (() => void) | undefined
function lookAround() {
  const [, , pitch, yaw] = render.pose()
  const back = button(document.body, 'Return to ending', () => returnToEnding?.())
  back.id = 'backToEnding'
  if (!touch) el('kbd', back, 'Esc')
  returnToEnding = () => {
    returnToEnding = undefined
    back.remove()
    const [, , p, y] = render.pose()
    render.turn(y - yaw, p - pitch)
    sceneryOnly(false)
    shade.classList.add('seen')
    shade.hidden = false
    panel.querySelector<HTMLElement>('#lookAround')?.focus({ preventScroll: true })
    render.activate(true, true)
  }
  shade.hidden = true
  sceneryOnly(true)
  render.activate(true, true)
}
function modal(name: string, back: () => void = close) {
  releaseInput()
  if (touch) hud.inert = true
  narration.pause('menu', true)
  sceneryOnly(false)
  if (document.pointerLockElement) document.exitPointerLock()
  render?.activate(false)
  shade.hidden = false
  panel.replaceChildren()
  panel.classList.remove('atlas')
  shade.classList.remove('finale', 'seen')
  const x = button(panel, '×', back)
  x.id = 'close'
  x.setAttribute('aria-label', 'Close')
  el('h2', panel, name).id = 'heading'
  panel.scrollTop = 0
  x.hidden = opening
  panel.focus({ preventScroll: true })
}
function close() {
  if (finished && playing) {
    home()
    return
  }
  if (panel.querySelector('#heading')?.textContent === 'Credits') play(playing ? cue(s, '') : 'empire')
  shade.hidden = true
  if (touch) hud.inert = false
  panel.replaceChildren()
  if (playing && !busy) {
    render?.activate(true)
    narration.pause('menu', false)
  }
}
const section = (t: string) => {
  el('h3', panel, t)
  return el('div', panel, '', 'choices')
}
function row(t: string, f: () => void, desc = '›') {
  const b = button(panel, t, f, 'row')
  el('small', b, desc)
  return b
}
function keyName(key: string) {
  return key
    .replace(/^Key/, '')
    .replace(/^Digit/, '')
    .replace('Left', '')
}
function originalKey(code: string) {
  return Object.keys(remappable).find((k) => (config.keys[k] || k) === code) || (remappable[code] ? '' : code)
}
function binding(key: string) {
  return keyName(config.keys[key] || key)
}
function refreshKeys() {
  document.querySelectorAll<HTMLElement>('#tools kbd[data-key]').forEach((kbd) => {
    const name = binding(kbd.dataset.key!)
    kbd.textContent = name
    kbd.parentElement!.setAttribute('aria-keyshortcuts', name === 'Esc' ? 'Escape' : name)
  })
}
function remap() {
  modal('Key bindings', settings)
  el(
    'small',
    panel,
    'Choose an action, then press a letter, a digit, Tab, left Shift or left Ctrl. Existing assignments swap.',
  )
  for (const [code, name] of Object.entries(remappable)) {
    const b = row(
      name,
      () => {
        b.querySelector('small')!.textContent = 'Press a key…'
        window.addEventListener(
          'keydown',
          (e) => {
            if (!panel.contains(b)) return
            e.preventDefault()
            e.stopImmediatePropagation()
            if (/^(Key[A-Z]|Digit[0-9]|Tab|ShiftLeft|ControlLeft)$/.test(e.code)) {
              const prev = originalKey(e.code)
              if (remappable[prev]) config.keys[prev] = config.keys[code] || code
              config.keys[code] = e.code
              configSave()
              refreshKeys()
            }
            remap()
          },
          { once: true, capture: true },
        )
      },
      keyName(config.keys[code] || code),
    )
  }
  row('Reset defaults', () => {
    config.keys = {}
    configSave()
    refreshKeys()
    remap()
  })
}
function settings() {
  modal('Settings')
  if (touch) soundSetting()
  let syncAdaptive = () => {}
  let syncScale = () => {}
  for (const [key, name, min, max, step] of [
    ['volume', 'Music volume', 0, 100, 1],
    ['effects', 'Sound effects', 0, 100, 1],
    ['ambience', 'Ambience', 0, 100, 1],
    ['sensitivity', 'Look speed', 10, 100, 1],
    ['fov', 'Field of view', 50, 90, 1],
    ['captions', 'Caption size', 80, 150, 5],
    ['resolution', 'Render scale', 0, 2, 0.25],
  ] as const) {
    if (!fx.available && ['effects', 'ambience'].includes(key)) continue
    const r = el('label', panel, name, 'row'),
      input = document.createElement('input')
    input.type = 'range'
    input.setAttribute('aria-label', name)
    if (key === 'effects') input.onchange = fx.preview
    input.min = '' + min
    input.max = '' + max
    input.step = '' + step
    input.value = config[key]
    r.append(input)
    const out = el('small', r, input.value)
    const value = () => {
      if (key !== 'resolution') return input.value
      const pixels = render?.canvas
      return (
        (+input.value === 0 ? 'Native' : input.value + '×') +
        (pixels ? ' · ' + pixels.width + ' × ' + pixels.height : '')
      )
    }
    out.textContent = value()
    if (key === 'resolution')
      syncScale = () => {
        out.textContent = value()
      }
    input.oninput = () => {
      if (key === 'resolution' && +input.value === 0.25) input.value = config.resolution === 0 ? '.5' : '0'
      config[key] = +input.value
      configSave()
      if (key === 'captions') captionSize()
      if (key === 'fov') render?.fieldOfView(config.fov)
      if (key === 'volume') play()
      if (['ambience', 'effects'].includes(key)) fx.enable(config)
      if (key === 'resolution') {
        render?.quality(config.resolution, config.adaptive)
        syncAdaptive()
      }
      out.textContent = value()
    }
  }
  if (!render || render.processing.supported) {
    row(
      'HDR lighting',
      () => {
        config.hdr = config.hdr === null ? true : config.hdr === true ? false : null
        render?.processing.configure(config.hdr ?? defaultHdr)
        render?.display.configure(config.displayHDR && render.processing.active && render.canAdapt)
        render?.invalidate()
        configSave()
        settings()
      },
      config.hdr === null ? 'Auto' : config.hdr ? 'On' : 'Off',
    )
  }
  if (render?.display.supported && render.processing.active && render.canAdapt) {
    row(
      'HDR display',
      () => {
        config.displayHDR = !config.displayHDR
        render.display.configure(config.displayHDR)
        configSave()
        settings()
      },
      !config.displayHDR ? 'Off' : render.display.failed ? 'Standard (fallback)' : 'Auto',
    )
  }
  if (!render || render.canAdapt) {
    if (
      (!render || render.processing.supported) &&
      config.hdr !== false &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      row(
        'Eye adaptation',
        () => {
          config.metering = !config.metering
          render?.processing.metering(config.metering)
          render?.invalidate()
          configSave()
          settings()
        },
        config.metering ? 'On' : 'Off',
      )
    }
    const adaptive = row('Adaptive quality', () => {
      config.adaptive = !config.adaptive
      render?.quality(config.resolution, config.adaptive)
      syncAdaptive()
      syncScale()
      configSave()
    })
    syncAdaptive = () => {
      adaptive.disabled = config.resolution === 0
      adaptive.querySelector('small')!.textContent = adaptive.disabled
        ? 'Fixed at native'
        : config.adaptive
          ? 'On'
          : 'Off'
    }
    syncAdaptive()
  }
  if ((!render || render.canAdapt) && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    row(
      'Camera sway',
      () => {
        config.bob = !config.bob
        configSave()
        render?.setBob(config.bob ? 0.029 : 0)
        settings()
      },
      config.bob ? 'On' : 'Off',
    )
  row(
    'Walk through exits',
    () => {
      config.walkThrough = !config.walkThrough
      configSave()
      settings()
    },
    config.walkThrough ? 'On' : 'Off',
  )
  row('Controls', controls)
  if (!touch) row('Key bindings', remap)
}
function controls() {
  modal('Controls')
  if (touch) {
    for (const [name, tip] of [
      ['Move', 'Drag the joystick to walk forward, back or sideways. Push farther to walk faster.'],
      ['Look around', 'Swipe the scene with your other thumb. You can turn while walking.'],
      [
        'Action',
        'Aim the centre dot to see an object’s name. Tap the button at the bottom right, or hold it until it says Release and lift your thumb for more choices. You can also tap an object directly.',
      ],
      [
        'Travel',
        config.walkThrough
          ? 'Push forward toward an exit until the bar fills. Let go or turn away to stop. Lift your thumb before walking again. Tap a direction to go immediately or hold it to see routes.'
          : 'Tap a direction to go immediately or hold it to see routes. You can enable walking through exits in Settings.',
      ],
      [
        'Nearby and inventory',
        'Nearby lists objects you can reach. Open Inventory to inspect, combine or use what you carry.',
      ],
      [
        'Menu',
        'Show or hide the shortcuts. They stay as you leave them between rooms. Open Journal to read earlier descriptions.',
      ],
      ['Options', 'Pause the game, change the sound, save or load a game, or adjust settings.'],
    ]) {
      el('h3', panel, name)
      el('p', panel, tip)
    }
    return
  }
  el(
    'p',
    panel,
    config.walkThrough
      ? 'Walk straight toward an exit and hold ' +
          binding('KeyW') +
          ' until the bar fills. Release it or turn away to stop. You can also walk through the open kitchen window or take the stairs.'
      : 'Walking through exits is off. You can turn it on in Settings.',
  )
  const keysFor = (...keys: string[]) => keys.map(binding).join(' · ')
  for (const [name, keys] of [
    [
      'Move · Run · Crouch',
      ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(binding).join('') + ' · ' + keysFor('ShiftLeft', 'ControlLeft'),
    ],
    ['Look around', 'Drag mouse or arrows'],
    ['Capture / release mouse', 'Double click · Esc'],
    ['Action · Other actions', binding('KeyE') + ' · Hold ' + binding('KeyE')],
    ['Select · Other actions', 'Click · Right click'],
    ['Nearby objects', binding('KeyR')],
    ['Inventory · Lamp', keysFor('Tab', 'KeyF')],
    ['Travel', binding('KeyT') + ' · Space'],
    ['Controls', binding('KeyC')],
    ['Speech and gestures · Wait', keysFor('KeyV', 'KeyM')],
    ['Hide or show interface', binding('KeyH')],
    ['Preview without bounced light', 'Hold ' + binding('KeyG')],
    ['Journal · Pause', binding('KeyJ') + ' · Esc'],
    ['Quick save · Quick load', 'F5 · F9'],
  ]) {
    el('small', el('div', panel, name, 'row'), keys)
  }
  el(
    'p',
    panel,
    'Aim at an object or move the pointer over it and press ' +
      binding('KeyE') +
      ', or open Nearby to browse everything in reach. Select an exit marker to travel immediately. Gold diamonds on the compass mark directions you can try. Walking inside a room costs no turns.',
  )
}
function credits() {
  modal('Credits')
  el(
    'p',
    panel,
    'Zork I: The Great Underground Empire\nMarc Blank, Dave Lebling, Bruce Daniels and Tim Anderson. Published by Infocom.\n\nAn independent 3D adaptation of the original ZIL adventure. Release 119 · Serial 880429.',
  )
  el(
    'p',
    panel,
    'Built with Three.js and ifvms.js. Models and textures from Poly Haven. Collection images from The Metropolitan Museum of Art. Original score generated with ElevenLabs Music v2.5. Location ambience and sound effects generated with ElevenLabs Sound Effects v2. Title art generated with OpenAI.',
  )
  const release = el('a', panel, '3D Edition v' + version + ' · Release notes') as HTMLAnchorElement
  release.href = 'https://github.com/guygregory/zork/releases/tag/v' + version
  release.target = '_blank'
  release.rel = 'noopener'
  const r = section('Licence notices')
  for (const [title, path] of [
    ['Zork I · MIT', 'LICENSE.txt'],
    ['Interpreter', 'ifvms.txt'],
    ['Art and photography', 'art.txt'],
    ['Third parties', 'notices.txt'],
    ['Blackletter type', 'unifrakturmaguntia.txt'],
  ]) {
    const a = el('a', r, title) as HTMLAnchorElement
    a.href = './' + path
    a.target = '_blank'
    a.rel = 'noopener'
  }
  const r2 = section('Original score · Music v2.5')
  for (const t of Object.keys(levels))
    button(r2, label(t), () => {
      play(t)
      toast('Playing · ' + label(t))
    })
}
function highlight(i: number) {
  const all = Array.from(menu.querySelectorAll('button'))
  current = (i + all.length) % all.length
  all.forEach((b, j) => b.classList.toggle('active', current === j))
}
async function home() {
  playing = false
  finished = false
  fx.halt()
  close()
  render?.activate(false)
  hud.hidden = true
  title.hidden = false
  menu.replaceChildren()
  const entries: [string, () => void][] = [
    ['New Game', () => start()],
    ['Load Game', () => slots(false)],
    ['Settings', settings],
    ['Credits', credits],
  ]
  const latest = await get('auto').catch(() => null)
  if (latest) entries.unshift(['Continue', () => start(latest)])
  entries.forEach(([t, f], i) => {
    const b = button(menu, t, f)
    b.onmouseenter = () => highlight(i)
    b.onfocus = () => highlight(i)
  })
  highlight(0)
  if (track !== 'empire') play('empire')
}
home()
function snap() {
  return {
    version: 1,
    routes,
    save: file,
    pose: render.pose(),
    name: s.name,
    score: s.score,
    moves: s.moves,
    time: Date.now(),
    history,
    visited,
    edges,
    last: $('story').textContent,
  }
}
async function save(slot: string, loud = true) {
  if (!file || busy) return
  try {
    await set(slot, snap())
    if (loud) toast('Game saved')
  } catch {
    toast('Could not save. Check browser storage.')
  }
}
async function slots(write: boolean) {
  modal(write ? 'Save game' : 'Load game')
  const keys = ['auto', 'quick', ...Array.from({ length: 10 }, (_, i) => 'Slot ' + (i + 1))]
  const anchor = panel.firstChild
  const files = await getMany(keys).catch(() => [])
  if (panel.firstChild !== anchor) return
  for (const [i, key] of keys.entries()) {
    if (write && i < 2) continue
    const f = files[i]
    const b = row(
      label(key),
      () => {
        if (!write) {
          start(f)
          return
        }
        if (!f || confirm('Replace this saved game?')) {
          save(key)
          close()
        }
      },
      f ? f.name + ' · ' + f.score + ' pts · ' + new Date(f.time).toLocaleDateString() : 'Empty',
    )
    b.disabled = !write && !f
  }
  if (write) row('Export current game', exportGame)
  else row('Import saved game', importGame)
}
function exportGame() {
  if (!file || busy) return
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(snap())], { type: 'application/json' }))
  a.download = 'zork-119-' + s.moves + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function importGame() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = async () => {
    try {
      const f = input.files?.[0]
      if (!f || f.size > 5e6) throw Error()
      const d = JSON.parse(await f.text())
      if (
        d.version !== 1 ||
        !Array.isArray(d.save.ram) ||
        d.save.ram.length > 100000 ||
        !Array.isArray(d.save.input.buffer) ||
        !Array.isArray(d.pose) ||
        d.pose.length !== 4 ||
        !d.pose.every(Number.isFinite) ||
        // The dam walkway extends to 8.479 metres. Keep this coarse
        // import limit outside all playable floors. The room's collision
        // check validates the exact position once the story is restored.
        Math.abs(d.pose[0]) > 10 ||
        Math.abs(d.pose[1]) > 10 ||
        !Array.isArray(d.history) ||
        !d.history.every((v: unknown) => typeof v === 'string') ||
        !Array.isArray(d.edges) ||
        !d.edges.every((v: unknown) => typeof v === 'string') ||
        !d.visited ||
        typeof d.visited !== 'object' ||
        (d.routes !== undefined &&
          (!Array.isArray(d.routes) ||
            !d.routes.every(
              (r: Route) =>
                r && Number.isInteger(r.from) && Number.isInteger(r.to) && typeof r.dir === 'string',
            ))) ||
        !d.save.ram.every((v: number) => Number.isInteger(v) && v >= 0 && v <= 255)
      )
        throw Error()
      await start(d)
    } catch {
      toast('This file is not a compatible Zork save.')
    }
  }
  input.click()
}
function pause() {
  modal('Adventure paused')
  row('Resume', close)
  if (touch) {
    soundSetting()
    row('Journal', journal)
  }
  row('Save game', () => slots(true))
  row('Load game', () => slots(false))
  row('Settings', settings)
  row('Controls', controls)
  row('Return to title', () => {
    save('auto', false)
    home()
  })
}
function fail(e: string) {
  loading.end()
  finished = true
  busy = false
  opening = false
  console.error(e)
  modal('The adventure stopped', home)
  el('p', panel, e)
  row('Load a save', () => slots(false))
  row('Title screen', home)
}
async function start(f?: any) {
  if (opening || busy) return
  opening = true
  play()
  fx.enable(config)
  modal('Entering the Empire')
  loading.begin(panel)
  try {
    if (!render) {
      const engine = import('./world')
      worker.postMessage({ base, prepare: true })
      if (!f) loading.openingScenery()
      const { world } = await engine
      render = world($('world'), hints.focus, false, {
        enabled: () => config.walkThrough && !busy && !finished && !paused(),
        enter: send,
        stick: pad?.axes,
      })
      defaultHdr = render.processing.active
      render.processing.metering(config.metering)
      render.processing.configure(config.hdr ?? defaultHdr)
      render.display.configure(config.displayHDR && render.processing.active && render.canAdapt)
      render.quality(config.resolution, config.adaptive)
      render.fieldOfView(config.fov)
      render.setBob(config.bob ? 0.029 : 0)
      bindView()
    }
    restored = f
    routes = f?.routes || []
    file = null
    history = f?.history || []
    visited = f?.visited || {}
    edges = f?.edges || []
    pending = ''
    busy = true
    worker.postMessage({ base, start: true, saved: f?.save })
  } catch (e) {
    fail(String(e))
  }
}
function send(cmd: string) {
  if (busy || finished || !cmd) return
  compareLight(false)
  pending = cmd
  busy = true
  releaseInput()
  render.activate(false)
  close()
  loading.begin()
  worker.postMessage({ cmd })
}
worker.onerror = (e) => fail(e.message)
worker.onmessage = async ({ data }) => {
  if (data.error) {
    console.error(data.stack)
    fail(data.error)
    return
  }
  const prev = opening ? null : s
  s = data.state
  file = data.save
  const message =
    restored?.last ||
    (opening ? data.message.split('West of House\n').pop() : data.message.replace(s.name + '\n', '')) ||
    s.name
  if (!restored) history.push([s.moves + ' · ' + s.name, message].join('\n'))
  if (prev) record(routes, prev, s, pending)
  if (prev && prev.here !== s.here && !prev.dark && !s.dark && !inMaze(prev) && !inMaze(s)) {
    const e = prev.name + ' → ' + s.name
    if (!edges.includes(e)) edges.push(e)
  }
  if (!s.dark) visited[s.here] = s.name
  try {
    await render.build(s, restored?.pose, opening, loading.progress, restored ? '' : data.message)
    loading.end()
    if (!restored) render.encounter(prev, pending, data.message)
    if (!restored && s.here === 89 && data.message.includes('dazzling display')) render.cycle()
    busy = false
  } catch (e) {
    fail(String(e))
    return
  }
  restored = null
  opening = false
  finished = false
  playing = true
  title.hidden = true
  hud.hidden = false
  close()
  hints.cancel()
  hints.clear()
  $('region').textContent = s.dark ? 'Darkness' : s.name
  $('score').textContent = 'Score ' + s.score + ' / 350     ·     Moves ' + s.moves
  narration.show(message)
  play(cue(s, message))
  fx.arrive(prev, s, message, pending, render.soundPosition, render.scheduleSound, render.soundField())
  document.body.dataset.turn = String(s.moves)
  document.body.dataset.serial = String(Number(document.body.dataset.serial || 0) + 1)
  if (/restart, restore|restart[\s\S]*quit/i.test(message) || s.quit) {
    finished = true
    modal(s.score === 350 ? 'Master Adventurer' : 'Journey’s end', home)
    if (s.epilogue) {
      shade.classList.add('finale')
      hud.hidden = true
      render.activate(true)
    }
    el('p', panel, s.epilogue ? message.split('Would you like to restart')[0].trim() : message)
    if (s.epilogue)
      row('Look around', lookAround, touch ? 'Swipe to turn' : 'Drag or use arrows').id = 'lookAround'
    row('Load game', () => slots(false))
    row('New game', () => start())
    row('Return to title', home)
  } else {
    save('auto', false)
    if (message.length > 540 || /\?\s*$/.test(message)) {
      modal(s.dark ? 'Darkness' : s.name)
      el('p', panel, message)
      if (message.trim().endsWith('?')) {
        if (/(which|what|whom|who) [^?]*\?\s*$/i.test(message)) {
          const choices = [...s.inventory, ...s.visible]
          const seen = new Set<string>()
          const available = choices.filter((o) => {
            const key = noun(o)
            if (seen.has(key)) return false
            seen.add(key)
            return true
          })
          if (available.length)
            commands(
              section('Choose an object'),
              available.map((o) => [label(o.name), noun(o)]),
            )
        } else
          commands(section('Respond'), [
            ['Yes', 'yes'],
            ['No', 'no'],
          ])
      }
      row('Continue', close)
    }
  }
}
function commands(parent: HTMLElement, a: Action[]) {
  for (const [name, cmd] of a) button(parent, name, () => send(cmd)).dataset.action = cmd
}
function items(parent: HTMLElement, list: Item[], fn: (o: Item) => void = inspect) {
  for (const o of list) button(parent, label(o.name), () => fn(o)).dataset.object = String(o.id)
  if (!list.length) el('small', parent, 'Nothing here.')
}
function inspect(o: Item) {
  modal(label(o.name))
  if (o.take) render.inspectItem(o, panel)
  commands(section('Actions'), actions(o, s))
  const children = [...s.visible, ...s.inventory].filter((i) => i.parent === o.id)
  if (children.length) items(section('Contents'), children)
  const choices = [...s.inventory, ...s.visible].filter((i) => i.id !== o.id)
  if (choices.length)
    items(section('Use with'), choices, (t) => {
      modal(label(o.name) + ' + ' + t.name, () => inspect(o))
      const [a, b] = s.inventory.includes(o) ? [o, t] : [t, o]
      const options = pairing(a, b)
      commands(section('Actions'), options.primary)
      if (options.other.length) {
        const details = el('details', panel)
        el('summary', details, 'Other actions')
        commands(el('div', details, '', 'choices'), options.other)
      }
    })
  const verbs =
    'move search shake push pull turn touch rub climb cross enter wave ring wind throw untie light extinguish burn break kick smell listen-to eat drink squeeze wear lower raise board inflate deflate unlock lock look-under look-behind'.split(
      ' ',
    )
  const r = section('Other actions')
  button(r, 'More…', () => {
    r.replaceChildren()
    commands(
      r,
      verbs.map((x) => [
        label(x.replace('-', ' ')),
        x.replace('-', ' ') +
          ' ' +
          actions(o, s)
            .find((v) => v[1].startsWith('examine '))![1]
            .slice(8),
      ]),
    )
  })
}
function nearby() {
  modal(s.dark ? 'Darkness' : s.name)
  items(section('Nearby'), s.visible)
  commands(section('Observe'), [
    ['Look around', 'look'],
    ['Listen', 'listen'],
    ['Search', 'search'],
    ['Take all', 'take all'],
  ])
  row('Travel', travel)
  row('Inventory', inventory)
  row('Speech & gestures', speech)
}
function inventory() {
  modal('Inventory')
  items(section('Carried items'), s.inventory)
  commands(section('Manage'), [
    ['Check inventory', 'inventory'],
    ['Drop all', 'drop all'],
    ['Health', 'diagnose'],
  ])
}
function speech() {
  modal('Speech & gestures')
  commands(
    section('Speak'),
    [
      'hello',
      'hello sailor',
      'echo',
      'Odysseus',
      'Ulysses',
      'Zork',
      'plugh',
      'xyzzy',
      'yell',
      'pray',
      'curse',
      'repent',
      'exorcise',
      'yes',
      'no',
    ].map((v) => [label(v), v.toLowerCase()]),
  )
  commands(
    section('Actions'),
    [
      'wait',
      'jump',
      'swim',
      'launch',
      'disembark',
      'climb up',
      'climb down',
      'dig',
      'look',
      'listen',
      'smell',
      'diagnose',
      'score',
    ].map((v) => [label(v), v]),
  )
}
function travel() {
  modal('Travel')
  const choice = section(s.dark ? 'Feel your way' : 'Exits · ' + s.name)
  commands(
    choice,
    s.exits.map((e) => [label(e.dir), e.dir]),
  )
  if (s.boat)
    commands(choice, [
      ['Launch', 'launch'],
      ['Leave boat', 'disembark'],
    ])
  if (s.boat && !s.exits.some((e) => e.dir === 'land')) commands(choice, [['Land', 'land']])
  if (!s.dark && !inMaze(s))
    row(
      'Field map',
      () => {
        modal('Field map', travel)
        drawAtlas(panel, s, visited, routes, send)
      },
      Object.keys(visited).length + ' locations',
    )
  sketch(panel, s, visited, routes, send)
  const details = el('details', panel)
  el('summary', details, 'All directions')
  commands(
    el('div', details, '', 'choices'),
    ['north', 'ne', 'east', 'se', 'south', 'sw', 'west', 'nw', 'up', 'down', 'in', 'out'].map((d) => [
      label(d),
      d,
    ]),
  )
  el('h3', panel, 'Explored routes · ' + Object.keys(visited).length + ' locations')
  el('p', panel, edges.length ? [...edges].reverse().join('\n') : 'Your journey begins here.')
}
function journal() {
  modal('Journal')
  commands(section('Status'), [
    ['Score', 'score'],
    ['Health', 'diagnose'],
  ])
  for (const entry of [...history].reverse()) {
    const [name, ...msg] = entry.split('\n')
    el('h3', panel, name)
    el('p', panel, msg.join('\n'))
  }
}
const hints = prompts(
  hud,
  $('target'),
  $('hover'),
  $('story'),
  (id, walking) => {
    if (walking && typeof id === 'string')
      return { key: binding('KeyW'), verb: walkingLabel(id), name: 'Release to stop' }
    const o = s.visible.find((o) => o.id === id)
    const key = binding('KeyE')
    if (o) return { key, verb: actions(o, s)[0][0], name: o.name }
    if (typeof id === 'string') return { key, verb: 'Go ' + direction(id) }
  },
  touch ? $('objectName') : undefined,
)
function use(point: string | number, alt = false) {
  if (paused() || busy) return
  if (scenic) {
    sceneryOnly(false)
    return
  }
  const o = s.visible.find((i) => i.id === point)
  if (o) alt ? inspect(o) : send(actions(o, s)[0][1])
  else if (typeof point === 'string') touch && alt ? travel() : send(point)
  else nearby()
}
const playable = () => playing && !busy && !finished && !paused() && !scenic
const pad = touch
  ? joystick($('joystick'), playable, (axes) => {
      const moving = !!(axes.x || axes.z)
      hud.classList.toggle('moving', moving)
      narration.pause('moving', moving)
      if (!pushingForward(axes)) render?.stopWalking()
      render?.invalidate()
    })
  : undefined
let cancelLook: () => void
const cancelButtons: (() => void)[] = []
function bindView() {
  const c = render.canvas
  c.addEventListener('webglcontextlost', () => {
    releaseInput()
    if (document.pointerLockElement === c) document.exitPointerLock()
    toast('Graphics paused. Waiting for the browser to reconnect.')
    clearTimeout(timer)
  })
  c.addEventListener('webglcontextrestored', () => toast('Graphics restored.'))
  c.addEventListener('wheel', narration.scroll, { passive: false })
  const pick = (e: PointerEvent) =>
    render.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
  let x = 0,
    y = 0,
    moved = false,
    distance = 0,
    started = 0,
    canTap = false
  const drag = trackPointer(c, {
    start(e) {
      if (paused() || busy) return false
      hints.cancel()
      hints.clear()
      moved = false
      canTap = e.isPrimary
      distance = 0
      x = e.clientX
      y = e.clientY
      started = performance.now()
      return true
    },
    move(e) {
      hints.clear()
      // Touch movementX/Y can be zero or expressed in device pixels.
      // Use CSS pixels and ignore small finger tremors until a drag begins.
      const finger = e.pointerType !== 'mouse'
      const dx = finger ? e.clientX - x : e.movementX
      const dy = finger ? e.clientY - y : e.movementY
      if (finger && !moved && Math.hypot(dx, dy) < 7) return
      x = e.clientX
      y = e.clientY
      distance += Math.abs(dx) + Math.abs(dy)
      moved ||= distance >= 5
      if (moved) narration.look()
      const scale = config.sensitivity * (finger ? 0.00012 : 0.000055)
      render.turn(dx * scale, dy * scale)
    },
    end(e) {
      if (!e || !canTap || moved || paused() || busy) return
      if (e.pointerType !== 'mouse' && Math.hypot(e.clientX - x, e.clientY - y) >= 7) return
      if (returnToEnding) {
        returnToEnding()
        return
      }
      if (scenic) {
        sceneryOnly(false)
        return
      }
      const id = document.pointerLockElement ? hints.current() : pick(e)
      if (id) use(id, e.button === 2 || (e.pointerType === 'touch' && performance.now() - started >= 450))
    },
  })
  // A resting thumb must not turn into an object tap when the stick
  // finger lifts first. Both fingers may still steer independently.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary && drag.active()) canTap = false
    },
    true,
  )
  cancelLook = drag.cancel
  c.onpointerleave = () => hints.clear()
  c.onpointermove = (e) => {
    if (paused() || busy || drag.active() || e.pointerType !== 'mouse') return
    if (document.pointerLockElement) {
      hints.clear()
      narration.look()
      const scale = config.sensitivity * 0.000055
      render.turn(e.movementX * scale, e.movementY * scale)
    } else if (!touch && !scenic && !render.keys.size) {
      const active = hints.pointAt(pick(e), e.clientX, e.clientY)
      c.style.cursor = active ? 'pointer' : 'grab'
    }
  }
  c.oncontextmenu = (e) => e.preventDefault()
  c.ondblclick = () => {
    if (!touch && !paused() && !busy && !finished && !hints.current())
      c.requestPointerLock()?.catch(() => toast('Drag to look around'))
  }
}
function releaseAction() {
  const hit = hints.release()
  if (hit) use(hit.id, hit.more)
}
const tools = $('tools')
$('target').onclick = () => use(hints.current())
if (touch) {
  cancelButtons.push(touchButton($('target'), releaseAction, hints))
  const drawerButtons: (() => void)[] = []
  function shortcut(parent: HTMLElement, name: Parameters<typeof shortcutIcon>[0], action: () => void) {
    const run = () => {
      if (playable()) action()
    }
    const b = button(parent, name, run)
    b.prepend(shortcutIcon(name))
    const cancel = name === 'Action' ? touchButton(b, releaseAction, hints) : touchButton(b, run)
    cancelButtons.push(cancel)
    if (parent !== tools) drawerButtons.push(cancel)
    return b
  }
  shortcut(tools, 'Options', pause)
  // This nav survives room changes. Toggling it never pauses a walk or
  // submits a turn to the story.
  const toggle = shortcut(tools, 'Menu', () => {
    // A second thumb can close the drawer during a press on Action.
    if (!drawer.inert) for (const cancel of drawerButtons) cancel()
    drawer.inert = !drawer.inert
    toggle.setAttribute('aria-expanded', String(!drawer.inert))
  })
  const drawer = el('div', tools)
  drawer.id = 'shortcuts'
  drawer.inert = true
  toggle.setAttribute('aria-controls', drawer.id)
  toggle.setAttribute('aria-expanded', 'false')
  const list = el('div', drawer)
  shortcut(list, 'Travel', travel)
  shortcut(list, 'Inventory', inventory)
  shortcut(list, 'Nearby', nearby)
  shortcut(list, 'Action', () => use(hints.current()))
  shortcut(list, 'Journal', journal)
} else {
  const shortcuts = [
    ['E', 'Action', () => use(hints.current())],
    ['R', 'Nearby', nearby],
    ['Tab', 'Inventory', inventory],
    ['T', 'Travel', travel],
    ['C', 'Controls', controls],
    ['Esc', 'Menu', pause],
  ] as const
  for (const [key, t, fn] of shortcuts) {
    const b = button(tools, t, () => {
      if (playable()) fn()
    })
    const k = el('kbd', b, key)
    k.dataset.key = key.length === 1 ? 'Key' + key : key
    b.prepend(k)
  }
}
function captionSize() {
  $('story').style.fontSize = 'calc(clamp(18px,1.55vw,24px) * ' + config.captions / 100 + ')'
}
captionSize()
refreshKeys()
window.onkeydown = (e) => {
  if (returnToEnding) {
    const code = originalKey(e.code)
    if (['Escape', 'Enter', 'Space'].includes(e.code) || code === 'KeyH') {
      e.preventDefault()
      if (!e.repeat) returnToEnding()
    } else if (code.startsWith('Arrow')) {
      e.preventDefault()
      if (!paused()) render.keys.add(code)
    }
    return
  }
  if (e.key === 'Escape') {
    if (opening || busy) return
    if (scenic) {
      sceneryOnly(false)
      return
    }
    if (!shade.hidden) close()
    else if (playing) pause()
    return
  }
  if (!shade.hidden) {
    if (originalKey(e.code) === 'KeyC' && $('heading')?.textContent === 'Controls') {
      e.preventDefault()
      if (!e.repeat) close()
      return
    }
    if (e.code === 'Tab') {
      const choices = Array.from(
        panel.querySelectorAll<HTMLElement>('button:not(:disabled),a,input,summary'),
      ).filter((e) => e.getClientRects().length)
      const i = choices.indexOf(document.activeElement as HTMLElement)
      if (i === -1 || (e.shiftKey ? i === 0 : i === choices.length - 1)) {
        e.preventDefault()
        choices[e.shiftKey ? choices.length - 1 : 0]?.focus()
      }
    }
    return
  }
  if (!playing) {
    if (e.key === 'Enter' && (e.target as Element)?.closest?.('#top')) return
    if (['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) {
      e.preventDefault()
      play()
      if (e.key === 'Enter') (menu.children[current] as HTMLButtonElement)?.click()
      else highlight(current + (e.key === 'ArrowUp' ? -1 : 1))
    }
    return
  }
  if (busy || finished) return
  const code = originalKey(e.code)
  if (code === 'KeyG') {
    if (!e.repeat && !s.dark) {
      e.preventDefault()
      compareLight(true)
    }
    return
  }
  if (['F5', 'F9', 'Tab', 'Space', 'ControlLeft'].includes(code) || e.code === 'Tab') e.preventDefault()
  // A held movement key must be pressed again after changing rooms,
  // dismissing a menu or returning to the tab.
  if (e.repeat) return
  if (code !== 'KeyE') hints.clear()
  if (
    [
      'ArrowLeft',
      'ArrowRight',
      'ArrowDown',
      'ArrowUp',
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'ControlLeft',
      'ShiftLeft',
    ].includes(code)
  ) {
    if (code !== 'ShiftLeft') narration.look()
    render.keys.add(code)
    if (!straightAhead(render.keys)) render.stopWalking()
  }
  const bindings: Record<string, () => void> = {
    KeyH: () => sceneryOnly(!scenic),
    KeyE: hints.press,
    KeyR: nearby,
    KeyT: travel,
    KeyC: controls,
    Tab: inventory,
    KeyJ: journal,
    KeyO: pause,
    KeyV: speech,
    KeyM: () => send('wait'),
    KeyF: () => send(s.inventory.find((o) => o.id === 146)?.lit ? 'turn off lantern' : 'turn on lantern'),
    Space: travel,
    F5: () => save('quick'),
    F9: async () => {
      const f = await get('quick').catch(() => null)
      if (f) start(f)
      else toast('No quick save yet.')
    },
  }
  if (scenic && code !== 'KeyH' && bindings[code]) {
    sceneryOnly(false)
    return
  }
  bindings[code]?.()
}
window.onkeyup = (e) => {
  const code = originalKey(e.code)
  render?.keys.delete(code)
  if (code === 'KeyW') render?.stopWalking()
  if (code === 'KeyG') compareLight(false)
  if (code === 'ControlLeft') render?.invalidate()
  if (code === 'KeyE') releaseAction()
}
function releaseInput() {
  cancelLook?.()
  pad?.cancel()
  for (const cancel of cancelButtons) cancel()
  render?.stopWalking()
  compareLight(false)
  if (render?.keys.has('ControlLeft')) render.invalidate()
  render?.keys.clear()
  hints.cancel()
  hints.clear()
}
window.onblur = releaseInput
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseInput()
})
