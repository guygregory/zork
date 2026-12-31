import type { State } from './world'
import { cue } from './score'
import manifest from './sfx.json'
const files: Record<string, string> = manifest
let ctx: AudioContext | undefined, ambience: GainNode, effects: GainNode
let room = '',
  loop: AudioBufferSourceNode | undefined,
  step = 0
const buffers = new Map<string, Promise<AudioBuffer>>()
let settings = { ambience: 55, effects: 70 }
export function enable(options: typeof settings) {
  settings = options
  if (!Object.keys(files).length) return
  if (!ctx) {
    ctx = new AudioContext()
    ambience = ctx.createGain()
    effects = ctx.createGain()
    ambience.connect(ctx.destination)
    effects.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  ambience.gain.value = options.ambience / 100
  effects.gain.value = options.effects / 100
}
async function play(name: string, repeat = false, angle = 0, distance = 1) {
  const audio = ctx
  if (!audio || !files[name]) return
  if (!buffers.has(name))
    buffers.set(
      name,
      fetch('./sfx/' + files[name])
        .then((r) => r.arrayBuffer())
        .then((b) => audio.decodeAudioData(b)),
    )
  try {
    const buffer = await buffers.get(name)!
    if (repeat && room !== name) return
    const source = audio.createBufferSource()
    source.buffer = buffer
    source.loop = repeat
    if (repeat) {
      loop = source
      source.connect(ambience)
    } else {
      const position = new PannerNode(audio, {
        panningModel: 'HRTF',
        distanceModel: 'inverse',
        positionX: Math.sin(angle) * distance,
        positionZ: -Math.cos(angle) * distance,
      })
      source.connect(position).connect(effects)
      if (name.startsWith('step')) source.playbackRate.value = 0.93 + Math.random() * 0.14
    }
    source.start()
  } catch (e) {
    console.warn('Unavailable audio clip', name, e)
  }
}
export function halt() {
  room = ''
  loop?.stop()
  loop = undefined
}
export function arrive(s: State, message: string, cmd: string) {
  if (!ctx) return
  const music = cue(s, message)
  const region =
    (
      {
        field: 'meadow',
        forest: 'woods',
        house: 'home',
        falls: 'falls',
        river: 'river',
        mine: 'mine',
        dam: 'machine',
      } as Record<string, string>
    )[music] || 'cave'
  if (region !== room) {
    halt()
    room = region
    play(region, true)
    if (s.dark) play('grue', false, Math.PI)
  }
  const events: [RegExp, string][] = [
    [/mailbox/, 'mailbox'],
    [/leaflet|book|map/, 'paper'],
    [/case/, 'case'],
    [/window/, 'window'],
    [/move rug/, 'rug'],
    [/trapdoor/, 'hatch'],
    [/turn .*lantern/, 'lantern'],
    [/door/, 'door'],
    [/attack/, 'sword'],
    [/ring bell/, 'bell'],
    [/launch/, 'water'],
    [/bolt/, 'valve'],
    [/rub mirror/, 'mirror'],
    [/wind canary/, 'bird'],
    [/^take /, 'take'],
  ]
  const fx = events.find(([re]) => re.test(cmd))
  if (fx && !/can't|cannot|don't have|already|not open/i.test(message)) play(fx[1])
  if (!fx && s.visible.some((o) => [150, 164, 199].includes(o.id)))
    play(s.here === 78 ? 'cyclops' : music === 'thief' ? 'thief' : 'troll', false, 0.28, 2.6)
}
export function footfall(distance: number) {
  if (!ctx) return
  step += distance
  if (step > 0.76) {
    step %= 0.76
    play('step-' + (room === 'meadow' || room === 'woods' ? 'grass' : room === 'home' ? 'wood' : 'rock'))
  }
}
export const available = Object.keys(files).length > 0
