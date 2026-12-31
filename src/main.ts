import { version } from '../package.json'
import { drawAtlas } from './atlas'
import { sketch, record, type Route } from './map'
import * as fx from './sound'
import { cue } from './score'
import './style.css'
import { get, set, getMany } from 'idb-keyval'
import type { State, Item, world } from './world'
import { actions, label, noun, pairing, type Action } from './actions'
const $ = (id: string) => document.getElementById(id)!
const panel = $('panel'),
  shade = $('shade'),
  menu = $('menu'),
  hud = $('hud'),
  title = $('title')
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
  volume: 45,
  effects: 70,
  ambience: 55,
  mute: false,
  bob: false,
  hdr: null,
  sensitivity: 52,
  resolution: 1.25,
  ...preferences(),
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
  point: number | string = 0,
  fade = 0,
  timer = 0,
  opening = false,
  defaultHdr = true,
  finished = false
let restored: any = null,
  routes: Route[] = []
const paused = () => !shade.hidden || !playing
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
$('sound').onclick = () => {
  config.mute = !config.mute
  fx.enable(config)
  play()
  soundIcon()
  configSave()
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
function modal(name: string, back: () => void = close) {
  $('hover').hidden = true
  if (document.pointerLockElement) document.exitPointerLock()
  render?.activate(false)
  shade.hidden = false
  panel.replaceChildren()
  panel.classList.remove('atlas')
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
  panel.replaceChildren()
  if (playing && !busy) render?.activate(true)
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
const remappable: Record<string, string> = {
  KeyW: 'Forward',
  KeyS: 'Back',
  KeyA: 'Strafe left',
  KeyD: 'Strafe right',
  ShiftLeft: 'Run',
  ControlLeft: 'Crouch',
  KeyE: 'Interact',
  KeyR: 'Nearby',
  Tab: 'Inventory',
  KeyF: 'Lantern',
  KeyM: 'Travel',
  KeyJ: 'Journal',
  KeyV: 'Speech',
  KeyT: 'Wait',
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
function refreshKeys() {
  for (const key of ['KeyR', 'Tab', 'KeyM', 'KeyJ']) {
    const kbd = document.querySelector<HTMLElement>('#tools [data-key="' + key + '"]')
    if (kbd) kbd.textContent = keyName(config.keys[key] || key)
  }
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
  for (const [key, name, min, max, step] of [
    ['volume', 'Music volume', 0, 100, 1],
    ['effects', 'Sound effects', 0, 100, 1],
    ['ambience', 'Ambience', 0, 100, 1],
    ['sensitivity', 'Look speed', 10, 100, 1],
    ['fov', 'Field of view', 50, 90, 1],
    ['captions', 'Caption size', 80, 150, 5],
    ['resolution', 'Render scale', 0.5, 2, 0.25],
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
    input.oninput = () => {
      out.textContent = input.value
      config[key] = +input.value
      configSave()
      if (key === 'captions') captionSize()
      if (key === 'fov') render?.fieldOfView(config.fov)
      if (key === 'volume') play()
      if (['ambience', 'effects'].includes(key)) fx.enable(config)
      if (key === 'resolution') render?.quality(config.resolution)
    }
  }
  if (!render || render.processing.supported) {
    row(
      'HDR lighting',
      () => {
        config.hdr = config.hdr === null ? true : config.hdr === true ? false : null
        render?.processing.configure(config.hdr ?? defaultHdr)
        configSave()
        settings()
      },
      config.hdr === null ? 'Auto' : config.hdr ? 'On' : 'Off',
    )
  }
  row(
    'Camera sway',
    () => {
      config.bob = !config.bob
      configSave()
      render?.setBob(config.bob ? 0.035 : 0)
      settings()
    },
    config.bob ? 'On' : 'Off',
  )
  row('Controls', controls)
  row('Key bindings', remap)
}
function controls() {
  modal('Controls')
  const binding = (key: string) => keyName(config.keys[key] || key)
  const keysFor = (...keys: string[]) => keys.map(binding).join(' · ')
  for (const [name, keys] of [
    [
      'Move · Run · Crouch',
      ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(binding).join('') + ' · ' + keysFor('ShiftLeft', 'ControlLeft'),
    ],
    ['Look around', 'Drag mouse or arrows'],
    ['Capture / release mouse', 'Double click · Esc'],
    ['Primary action · Other actions', binding('KeyE') + ' · Hold ' + binding('KeyE')],
    ['Select · Other actions', 'Click · Right click'],
    ['Nearby objects', binding('KeyR')],
    ['Inventory · Lamp', keysFor('Tab', 'KeyF')],
    ['Travel', binding('KeyM') + ' · Space'],
    ['Speech and gestures · Wait', keysFor('KeyV', 'KeyT')],
    ['Journal · Pause', binding('KeyJ') + ' · Esc'],
    ['Quick save · Quick load', 'F5 · F9'],
  ]) {
    el('small', el('div', panel, name, 'row'), keys)
  }
  el(
    'p',
    panel,
    'Aim at an object and press ' +
      binding('KeyE') +
      ', or open Nearby to browse everything in reach. Select a compass marker to travel. The gold diamonds on the compass mark directions you can try. Walking inside a room costs no turns.',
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
    'Built with Three.js, ifvms.js and Poly Haven materials. Original score generated with ElevenLabs Music v2.5. Location ambience and sound effects generated with ElevenLabs Sound Effects v2. Title art generated with OpenAI.',
  )
  const release = el('a', panel, '3D Edition v' + version + ' · Release notes') as HTMLAnchorElement
  release.href = 'https://github.com/guygregory/zork/releases/tag/v' + version
  release.target = '_blank'
  release.rel = 'noopener'
  const r = section('Licence notices')
  for (const [title, path] of [
    ['Zork I · MIT', 'LICENSE.txt'],
    ['Interpreter', 'ifvms.txt'],
    ['Third parties', 'notices.txt'],
  ]) {
    const a = el('a', r, title) as HTMLAnchorElement
    a.href = './' + path
    a.target = '_blank'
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
        Math.abs(d.pose[0]) > 8 ||
        Math.abs(d.pose[1]) > 8 ||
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
  modal('Entering the Empire…')
  try {
    if (!render) {
      const { world } = await import('./world')
      render = world($('world'), target)
      defaultHdr = render.processing.active
      render.processing.configure(config.hdr ?? defaultHdr)
      render.quality(config.resolution)
      render.fieldOfView(config.fov)
      render.setBob(config.bob ? 0.035 : 0)
      bindMouse()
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
  pending = cmd
  busy = true
  render.activate(false)
  close()
  worker.postMessage({ cmd })
}
worker.onerror = (e) => fail(e.message)
worker.onmessage = ({ data }) => {
  if (data.error) {
    console.error(data.stack)
    fail(data.error)
    return
  }
  const prev = opening ? null : s
  s = data.state
  file = data.save
  busy = false
  const message =
    restored?.last ||
    (opening ? data.message.split('West of House\n').pop() : data.message.replace(s.name + '\n', '')) ||
    s.name
  if (!restored) history.push([s.moves + ' · ' + s.name, message].join('\n'))
  if (prev) record(routes, prev, s, pending)
  if (prev && prev.here !== s.here && !prev.dark && !s.dark && !/Maze|Dead End/.test(prev.name + s.name)) {
    const e = prev.name + ' → ' + s.name
    if (!edges.includes(e)) edges.push(e)
  }
  if (!s.dark) visited[s.here] = s.name
  try {
    render.build(s, restored?.pose, opening)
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
  $('hover').hidden = true
  $('region').textContent = s.dark ? 'Darkness' : s.name
  $('score').textContent = 'Score ' + s.score + ' / 350     ·     Moves ' + s.moves
  $('story').textContent = message
  $('story').style.opacity = '1'
  $('story').scrollTop = 0
  clearTimeout(fade)
  fade = window.setTimeout(
    () => ($('story').style.opacity = '0'),
    Math.min(22000, 4700 + message.length * 42),
  )
  play(cue(s, message))
  fx.arrive(prev, s, message, pending, render.soundPosition)
  document.body.dataset.turn = String(s.moves)
  document.body.dataset.serial = String(Number(document.body.dataset.serial || 0) + 1)
  if (/restart, restore|restart[\s\S]*quit/i.test(message) || s.quit) {
    finished = true
    modal(s.score === 350 ? 'Master Adventurer' : 'Journey’s end', home)
    el('p', panel, message)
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
  if (!s.dark && !/Maze|Dead End/.test(s.name))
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
function target(id: number | string) {
  point = id
  const o = s.visible.find((o) => o.id === id)
  $('target').textContent = o
    ? '[' + keyName(config.keys.KeyE || 'KeyE') + '] ' + actions(o, s)[0][0] + ' · ' + o.name
    : typeof id === 'string'
      ? '[' + keyName(config.keys.KeyE || 'KeyE') + '] Go ' + id
      : ''
}
function use(alt = false) {
  if (paused() || busy) return
  const o = s.visible.find((i) => i.id === point)
  if (o) alt ? inspect(o) : send(actions(o, s)[0][1])
  else if (typeof point === 'string') send(point)
  else nearby()
}
function bindMouse() {
  const c = render.canvas
  const hover = $('hover')
  let drag = false,
    movement = 0
  c.onpointerdown = (e) => {
    if (paused()) return
    hover.hidden = true
    drag = true
    movement = 0
    c.setPointerCapture(e.pointerId)
  }
  c.onpointerleave = () => {
    hover.hidden = true
  }
  c.onpointercancel = () => {
    drag = false
    hover.hidden = true
  }
  c.onpointermove = (e) => {
    if (paused() || busy) return
    if (drag || document.pointerLockElement) {
      hover.hidden = true
      movement += Math.abs(e.movementX) + Math.abs(e.movementY)
      const m = config.sensitivity * 0.000055
      render.turn(e.movementX * m, e.movementY * m)
    } else {
      const id = render.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
      const o = s.visible.find((o) => o.id === id)
      const text = o ? actions(o, s)[0][0] + ' · ' + o.name : typeof id === 'string' ? 'Go ' + id : ''
      hover.hidden = !text || Math.hypot(e.clientX - innerWidth * 0.5, e.clientY - innerHeight * 0.5) < 45
      c.style.cursor = text ? 'pointer' : 'grab'
      if (!hover.hidden) {
        hover.textContent = text
        hover.style.left = Math.max(6, Math.min(e.clientX + 14, innerWidth - hover.offsetWidth - 8)) + 'px'
        hover.style.top = Math.min(e.clientY + 18, innerHeight - hover.offsetHeight - 12) + 'px'
      }
    }
  }
  c.onpointerup = (e) => {
    drag = false
    if (movement >= 5 || paused()) return
    const aimed = point
    if (!document.pointerLockElement)
      point = render.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
    if (point) use(e.button === 2)
    point = aimed
  }
  c.oncontextmenu = (e) => e.preventDefault()
  c.ondblclick = () => {
    if (!paused() && !point) c.requestPointerLock()?.catch(() => toast('Drag to look around'))
  }
}
for (const [key, t, fn] of [
  ['R', 'Nearby', nearby],
  ['Tab', 'Inventory', inventory],
  ['M', 'Travel', travel],
  ['J', 'Journal', journal],
  ['Esc', 'Menu', pause],
] as const) {
  const b = button($('tools'), t, () => {
    if (!busy && !finished) fn()
  })
  const k = el('kbd', b, key)
  k.dataset.key = key.length === 1 ? 'Key' + key : key
  b.prepend(k)
}
function captionSize() {
  $('story').style.fontSize = 'calc(clamp(18px,1.55vw,24px) * ' + config.captions / 100 + ')'
}
captionSize()
refreshKeys()
let held = 0
window.onkeydown = (e) => {
  if (e.key === 'Escape') {
    if (opening || busy) return
    if (!shade.hidden) close()
    else if (playing) pause()
    return
  }
  if (!shade.hidden) {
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
  $('hover').hidden = true
  const code = originalKey(e.code)
  if (['F5', 'F9', 'Tab', 'Space', 'ControlLeft'].includes(code) || e.code === 'Tab') e.preventDefault()
  if (e.repeat) return
  render.keys.add(code)
  const bindings: Record<string, () => void> = {
    KeyE: () => (held = performance.now()),
    KeyR: nearby,
    KeyM: travel,
    Tab: inventory,
    KeyJ: journal,
    KeyV: speech,
    KeyT: () => send('wait'),
    KeyF: () => send(s.inventory.find((o) => o.id === 146)?.lit ? 'turn off lantern' : 'turn on lantern'),
    Space: travel,
    F5: () => save('quick'),
    F9: async () => {
      const f = await get('quick').catch(() => null)
      if (f) start(f)
      else toast('No quick save yet.')
    },
  }
  bindings[code]?.()
}
window.onkeyup = (e) => {
  const code = originalKey(e.code)
  render?.keys.delete(code)
  if (code === 'KeyE' && held) {
    use(performance.now() - held > 350)
    held = 0
  }
}
window.onblur = () => {
  render?.keys.clear()
  held = 0
}
