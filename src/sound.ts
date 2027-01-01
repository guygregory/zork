import type { State } from './world'
import {
  soundEvents,
  soundSources,
  soundscape,
  steps,
  dripping,
  takeIndex,
  type Environment,
  type SoundPoint,
  type Anchor,
  type SoundField,
} from './effects'
import manifest from './sfx.json'
import { filterRumble, reflections } from './acoustics'
import { follow, type Locate } from './spatial'

type AudioSettings = { ambience: number; effects: number; mute: boolean }
type Position = SoundPoint
type Take = { file: string; gainDb: number; offset: number }
type Clip = Take & { loop: boolean; alternates?: Take[] }
const previousTake = new Map<string, number>()
let lastDrip = -1
const clips: Record<string, Clip> = manifest
const decoded = new Map<string, Promise<AudioBuffer>>()
let ctx: AudioContext | undefined
let master: GainNode, ambience: GainNode, effects: GainNode, dry: GainNode
let listen: ReturnType<typeof reflections> | undefined
let acousticRoom = -1
let settings: AudioSettings = { ambience: 55, effects: 70, mute: false }
let room: Environment | undefined,
  location = 0
let boating = false,
  sceneSerial = 0,
  loopSerial = 0
type Voice = { source: AudioBufferSourceNode; gain: GainNode }
let environment: Voice | undefined
type Effect = Voice & { move?: () => boolean }
const active = new Set<Effect>()
type Project = (id: number | SoundPoint) => Position | undefined
type Layer = { anchor: Anchor; voice?: Effect; filter?: BiquadFilterNode }
const layers = new Map<string, Layer>()
let field:
  | { anchors: Anchor[]; project: Project; ground: ReturnType<typeof steps>; drops: boolean; combat: boolean }
  | undefined
export function trackSounds() {
  for (const voice of active) if (voice.move && !voice.move()) voice.move = undefined
  for (const { voice } of layers.values()) voice?.move?.()
}
const gainFor = (name: string) => 10 ** (clips[name].gainDb / 20)
const target = (bus: GainNode, value: number) =>
  bus.gain.setTargetAtTime(value, bus.context.currentTime, 0.018)

export function enable(options: AudioSettings) {
  settings = options
  if (!ctx) {
    if (options.mute || !window.AudioContext) return
    try {
      ctx = new AudioContext()
      master = ctx.createGain()
      const limit = ctx.createDynamicsCompressor()
      limit.threshold.value = -5
      limit.knee.value = 3
      limit.ratio.value = 10
      limit.attack.value = 0.002
      limit.release.value = 0.18
      filterRumble(ctx, master, limit)
      limit.connect(ctx.destination)
      ambience = ctx.createGain()
      effects = ctx.createGain()
      ambience.connect(master)
      effects.connect(master)
      dry = ctx.createGain()
      dry.connect(effects)
      listen = reflections(ctx, dry, effects)
      master.gain.value = 0
    } catch {
      ctx = undefined
      return
    }
  }
  if (!options.mute && ctx.state === 'suspended') ctx.resume().catch(() => {})
  target(master, options.mute ? 0 : 1)
  target(ambience, options.ambience / 100)
  target(effects, options.effects / 100)
  listen?.(options.mute ? -1 : acousticRoom)
  if (options.mute) stopSources()
  else if (room && !environment) {
    void changeLoop(room)
    syncField()
  }
}
function warm(name: string) {
  const clip = clips[name]
  for (const take of [clip, ...(clip.alternates ?? [])]) void buffer(name, take).catch(() => {})
}
function buffer(name: string, take: Take = clips[name]) {
  const audio = ctx!
  const key = take.file
  if (!decoded.has(key)) {
    const request = fetch('./sfx/' + key)
      .then((r) => {
        if (!r.ok) throw Error('HTTP ' + r.status)
        return r.arrayBuffer()
      })
      .then((bytes) => audio.decodeAudioData(bytes))
      .catch((err) => {
        decoded.delete(key)
        throw err
      })
    decoded.set(key, request)
  }
  return decoded.get(key)!
}
function fade(voice: Voice, duration: number) {
  const time = voice.gain.context.currentTime
  voice.gain.gain.cancelScheduledValues(time)
  voice.gain.gain.setValueAtTime(voice.gain.gain.value, time)
  voice.gain.gain.linearRampToValueAtTime(0, time + duration)
  voice.source.stop(time + duration + 0.015)
}
// An earlier fetch may finish after several rapid travels. Only fade out
// the old environment when the right new loop is ready to replace it.
async function changeLoop(name: Environment) {
  const audio = ctx
  if (!audio || settings.mute) return
  const serial = ++loopSerial
  try {
    const clip = await buffer(name)
    if (serial !== loopSerial || name !== room || settings.mute) return
    const source = audio.createBufferSource()
    source.buffer = clip
    source.loop = true
    const gain = audio.createGain()
    gain.gain.value = 0
    const t = audio.currentTime
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(gainFor(name), t + 0.85)
    source.connect(gain).connect(ambience)
    source.start()
    if (environment) fade(environment, 0.85)
    environment = { source, gain }
  } catch {
    if (serial === loopSerial && environment) {
      fade(environment, 0.5)
      environment = undefined
    }
  }
}
// Each local ambience has its own playback position. Same-room changes
// (opening the window, taking an object) must not restart the recording.
function retune(layer: Layer) {
  const { anchor, voice, filter } = layer
  if (!voice || !filter) return
  const t = voice.gain.context.currentTime
  filter.frequency.setTargetAtTime(anchor.cutoff ?? 17000, t, 0.112)
  voice.gain.gain.setTargetAtTime(gainFor(anchor.clip) * anchor.volume, t, 0.132)
}

async function startLayer(key: string, layer: Layer) {
  const audio = ctx!
  try {
    const clip = await buffer(layer.anchor.clip)
    // Muting or walking away may have retired this slot during decode.
    if (layers.get(key) !== layer) return
    const { origin, clip: name, distance, cutoff, offset } = layer.anchor
    const locate: Locate = () => (origin === undefined ? [0.33, -0.218, -0.68] : field?.project(origin))
    const p = locate()
    if (!p) {
      layers.delete(key)
      return
    }
    const source = audio.createBufferSource()
    source.buffer = clip
    source.loop = true
    const gain = audio.createGain()
    gain.gain.value = 0
    const pan = new PannerNode(audio, {
      panningModel: 'HRTF',
      distanceModel: 'inverse',
      refDistance: distance ?? 1.82,
      rolloffFactor: 0.65,
      positionX: p[0],
      positionY: p[1],
      positionZ: p[2],
    })
    const filter = audio.createBiquadFilter()
    filter.frequency.value = cutoff ?? 17000
    filter.Q.value = -4
    const high = name === 'flame' ? audio.createBiquadFilter() : null
    if (high) {
      high.type = 'highpass'
      high.frequency.value = 185
      source.connect(high).connect(filter)
    } else source.connect(filter)
    filter.connect(pan).connect(gain).connect(ambience)
    layer.voice = { source, gain, move: origin === undefined ? undefined : follow(pan, locate, p) }
    layer.filter = filter
    source.onended = () => {
      source.disconnect()
      high?.disconnect()
      filter.disconnect()
      pan.disconnect()
      gain.disconnect()
    }
    retune(layer)
    source.start(audio.currentTime, (offset ?? 0) % clip.duration)
  } catch {
    if (layers.get(key) === layer) layers.delete(key)
  }
}

function syncField() {
  if (!ctx || settings.mute || !field) return
  const keep = new Set<string>()
  for (const anchor of field.anchors) {
    const key = location + '-' + anchor.key
    keep.add(key)
    const layer = layers.get(key)
    if (layer) {
      layer.anchor = anchor
      retune(layer)
    } else {
      const pending = { anchor }
      layers.set(key, pending)
      void startLayer(key, pending)
    }
  }
  for (const [key, layer] of layers) {
    if (keep.has(key)) continue
    if (layer.voice) fade(layer.voice, 0.45)
    layers.delete(key)
  }
  // Decode once before the first contact, including after a muted visit.
  if (!boating) {
    warm(field.ground)
    if (field.ground === 'step-rock' || field.ground === 'step-tile') warm('step-puddle')
  }
  if (field.drops) warm('drip')
  if (field.combat) {
    warm('sword')
    warm('fall')
  }
}
type PrecedingHit = { started: Promise<number | undefined>; gap: number }
async function play(
  name: string,
  origin?: Position | Locate,
  rate = 1,
  hit?: PrecedingHit,
): Promise<number | undefined> {
  const audio = ctx
  const serial = sceneSerial
  if (!audio || !clips[name] || settings.mute || !settings.effects) return
  try {
    const main = clips[name]
    const index = takeIndex(previousTake.get(name), main.alternates?.length ?? 0)
    if (main.alternates) previousTake.set(name, index)
    const take = index ? main.alternates![index - 1] : main
    const [clip, strike] = await Promise.all([buffer(name, take), hit?.started])
    if (serial !== sceneSerial || settings.mute || !settings.effects) return
    const source = audio.createBufferSource()
    source.buffer = clip
    source.playbackRate.value = rate
    const gain = audio.createGain()
    const t = audio.currentTime
    const length = (clip.duration - take.offset) / rate
    const level = 10 ** (take.gainDb / 20)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + 0.003)
    gain.gain.setValueAtTime(level, t + Math.max(0.004, length - 0.035))
    gain.gain.linearRampToValueAtTime(0, t + length)
    source.connect(gain)
    const locate = typeof origin === 'function' ? origin : undefined
    const position = typeof origin === 'function' ? origin() : origin
    const voice: Effect = { source, gain }
    let pan: PannerNode | undefined
    if (position) {
      const [x, y, z] = position
      pan = new PannerNode(audio, {
        panningModel: 'HRTF',
        distanceModel: 'inverse',
        refDistance: name === 'drip' ? 1.25 : 3.5,
        rolloffFactor: name === 'drip' ? 0.75 : 0.26,
        positionX: x,
        positionY: y,
        positionZ: z,
      })
      if (locate) voice.move = follow(pan, locate, position)
      gain.connect(pan).connect(dry)
    } else gain.connect(dry)
    source.onended = () => {
      active.delete(voice)
      source.disconnect()
      gain.disconnect()
      pan?.disconnect()
    }
    // If the view is static or a cold fetch completes out of order, a
    // landing must still follow the actual weapon sound. A paused scene
    // dispatches the landing later, so it never needs an extra delay.
    const when =
      hit && strike !== undefined ? Math.max(audio.currentTime, strike + hit.gap) : audio.currentTime
    source.start(when, take.offset)
    active.add(voice)
    return when
  } catch {
    /* A missing clip must never interrupt a story turn. */
  }
}
function stopSources() {
  ++loopSerial
  ++sceneSerial
  if (environment) fade(environment, 0.32)
  environment = undefined
  for (const { voice } of layers.values()) if (voice) fade(voice, 0.32)
  layers.clear()
  for (const voice of active) fade(voice, 0.08)
  active.clear()
}
export function halt() {
  room = undefined
  field = undefined
  location = 0
  acousticRoom = -1
  listen?.(-1)
  stopSources()
}
export function arrive(
  prev: State | null,
  s: State,
  message: string,
  cmd: string,
  locate: Project,
  schedule?: (delay: number, emit: () => void, motionOnly: boolean) => void,
  points?: SoundField,
) {
  if (!prev || s.quit) halt()
  if (s.quit) return
  if (location !== s.here) {
    sceneSerial++
    // Let tails decay in their last direction. Never reattach a voice to
    // an object that happens to have the same number in the next room.
    for (const voice of active) voice.move = undefined
    lastDrip = -1
    location = s.here
  }
  boating = s.boat
  acousticRoom = s.epilogue ? 0 : s.here
  if (!settings.mute) listen?.(acousticRoom)
  const name = soundscape(s)
  if (name !== room) {
    room = name
    void changeLoop(name)
  }
  field = {
    anchors: soundSources(s, points),
    project: locate,
    ground: steps(s),
    drops: dripping(s),
    combat: s.visible.some((o) => o.id === 150 || o.id === 164 || o.id === 199),
  }
  if (!ctx || settings.mute) return
  syncField()
  if (prev?.here !== 64 && s.here === 64) void buffer('mailbox').catch(() => {})
  if (!s.breach && s.here === 78 && prev?.here !== 78) {
    void buffer('collapse').catch(() => {})
    void buffer('stride').catch(() => {})
  }
  let hit: { at: number; started: Promise<number | undefined> } | undefined
  for (const event of soundEvents(prev, s, cmd, message)) {
    const emit = () => {
      const source = event.object ?? event.origin
      const p: Position | Locate | undefined = event.behind
        ? [0.14, 0, 0.75]
        : source
          ? () => locate(source)
          : undefined
      if (event.clip === 'sword') {
        hit = { at: event.atMs ?? 0, started: play(event.clip, p, event.rate) }
      } else if (event.clip === 'fall' && hit) {
        void play(event.clip, p, event.rate, {
          started: hit.started,
          gap: ((event.atMs ?? 0) - hit.at) * 0.001,
        })
      } else void play(event.clip, p, event.rate)
    }
    if (schedule && event.atMs) {
      void buffer(event.clip).catch(() => {})
      schedule(event.atMs, emit, !!event.motionOnly)
    } else if (!event.motionOnly) emit()
  }
}
export function footfall(side: number, wet = false) {
  if (!ctx || !field || boating || settings.mute || !side) return
  const ground = field.ground
  const splash = wet && (ground === 'step-rock' || ground === 'step-tile')
  void play(splash ? 'step-puddle' : ground, [side * 0.18, -1.34, -0.24], 0.95 + Math.random() * 0.1)
}
export function drip(point: SoundPoint, rate: number) {
  if (!ctx || settings.mute || !field?.drops || !settings.effects) return
  const p = field.project(point)
  if (!p || Math.hypot(...p) > 4.75 || ctx.currentTime - lastDrip < 0.179) return
  lastDrip = ctx.currentTime
  void play('drip', () => field?.project(point), rate)
}
export function preview() {
  void play('mailbox')
}
export const available = Object.keys(clips).length > 0
