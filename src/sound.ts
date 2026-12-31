import type { State } from './world'
import { soundEvents, soundscape, steps, type Environment } from './effects'
import manifest from './sfx.json'

type AudioSettings = { ambience: number; effects: number; mute: boolean }
type Position = [number, number, number]
type Clip = { file: string; gainDb: number; offset: number; loop: boolean }
const clips: Record<string, Clip> = manifest
const decoded = new Map<string, Promise<AudioBuffer>>()
let ctx: AudioContext | undefined
let master: GainNode, ambience: GainNode, effects: GainNode
let settings: AudioSettings = { ambience: 55, effects: 70, mute: false }
let room: Environment | undefined,
  location = 0
let stepsTaken = 0,
  left = false,
  boating = false,
  sceneSerial = 0,
  loopSerial = 0
type Voice = { source: AudioBufferSourceNode; gain: GainNode }
let environment: Voice | undefined
const active = new Set<Voice>()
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
      master.connect(limit).connect(ctx.destination)
      ambience = ctx.createGain()
      effects = ctx.createGain()
      ambience.connect(master)
      effects.connect(master)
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
  if (options.mute) stopSources()
  else if (room && !environment) void changeLoop(room)
}
function buffer(name: string) {
  const audio = ctx!
  if (!decoded.has(name)) {
    const request = fetch('./sfx/' + clips[name].file)
      .then((r) => {
        if (!r.ok) throw Error('HTTP ' + r.status)
        return r.arrayBuffer()
      })
      .then((bytes) => audio.decodeAudioData(bytes))
      .catch((err) => {
        decoded.delete(name)
        throw err
      })
    decoded.set(name, request)
  }
  return decoded.get(name)!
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
async function play(name: string, position?: Position, rate = 1) {
  const audio = ctx
  const serial = sceneSerial
  if (!audio || !clips[name] || settings.mute || !settings.effects) return
  try {
    const clip = await buffer(name)
    if (serial !== sceneSerial || settings.mute || !settings.effects) return
    const source = audio.createBufferSource()
    source.buffer = clip
    source.playbackRate.value = rate
    const gain = audio.createGain()
    const t = audio.currentTime
    const length = (clip.duration - clips[name].offset) / rate
    const level = gainFor(name)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + 0.003)
    gain.gain.setValueAtTime(level, t + Math.max(0.004, length - 0.035))
    gain.gain.linearRampToValueAtTime(0, t + length)
    source.connect(gain)
    if (position) {
      const [x, y, z] = position
      const pan = new PannerNode(audio, {
        panningModel: 'HRTF',
        distanceModel: 'inverse',
        refDistance: 3.5,
        rolloffFactor: 0.26,
        positionX: x,
        positionY: y,
        positionZ: z,
      })
      gain.connect(pan).connect(effects)
    } else gain.connect(effects)
    const voice = { source, gain }
    source.onended = () => {
      active.delete(voice)
      source.disconnect()
      gain.disconnect()
    }
    source.start(0, clips[name].offset)
    active.add(voice)
  } catch {
    /* A missing clip must never interrupt a story turn. */
  }
}
function stopSources() {
  ++loopSerial
  ++sceneSerial
  if (environment) fade(environment, 0.32)
  environment = undefined
  for (const voice of active) fade(voice, 0.08)
  active.clear()
}
export function halt() {
  room = undefined
  location = 0
  stepsTaken = 0
  stopSources()
}
export function arrive(
  prev: State | null,
  s: State,
  message: string,
  cmd: string,
  locate: (id: number) => Position | undefined,
) {
  if (!prev || s.quit) halt()
  if (s.quit) return
  if (location !== s.here) {
    sceneSerial++
    stepsTaken = 0
    location = s.here
  }
  boating = s.boat
  const name = soundscape(s)
  if (name !== room) {
    room = name
    void changeLoop(name)
  }
  if (!ctx || settings.mute) return
  // Warm the ground material before the first step. All clips are local,
  // and later turns share the same decoded buffers.
  if (prev?.here !== s.here && !boating) {
    void buffer(steps(name)).catch(() => {})
    if (s.here === 64) void buffer('mailbox').catch(() => {})
  }
  for (const event of soundEvents(prev, s, cmd, message)) {
    const p: Position | undefined = event.behind
      ? [0.14, 0, 0.75]
      : event.object
        ? locate(event.object)
        : undefined
    void play(event.clip, p)
  }
}
export function footfall(distance: number, running = false) {
  if (!ctx || !room || boating || settings.mute || !distance) return
  stepsTaken += distance
  const stride = running ? 1.45 : 1.08
  if (stepsTaken >= stride) {
    stepsTaken %= stride
    left = !left
    void play(steps(room), [left ? -0.18 : 0.18, -1.34, -0.24], 0.95 + Math.random() * 0.1)
  }
}
export function preview() {
  void play('mailbox')
}
export const available = Object.keys(clips).length > 0
