import type { State } from './world'

// The sound of a place is independent of the score. Combat and the thief can
// change the music without turning an outdoor scene into a cave.
export function soundscape(s: State) {
  // In these rooms the falling water is rendered and heard at individual
  // pools. Leave it out of the background recording.
  if (s.here === 156) return 'mine'
  if (dripping(s) || [2, 11, 18, 38, 13, 52, 110, 129, 155, 241].includes(s.here)) return 'hollow'
  if (s.here === 205) return s.quiet ? 'cave' : 'falls'
  if (s.here === 162)
    return s.lowTide && !s.gatesOpen ? 'cave' : s.gatesOpen && !s.lowTide ? 'falls' : 'river'
  if (s.here === 216 && s.roomLit) return 'woods'
  if ([27, 75, 187].includes(s.here)) return 'home'
  if (/Forest|Clearing|Tree/.test(s.name)) return 'woods'
  if (/House|Canyon View|Stone Barrow/.test(s.name)) return 'meadow'
  if (/Falls|Rainbow|Rocky Ledge|Canyon Bottom/.test(s.name)) return 'falls'
  if (/River|Shore|Beach|Stream|Dam Base/.test(s.name) || (/Reservoir/.test(s.name) && !s.lowTide))
    return 'river'
  if ([178, 120, 224].includes(s.here)) return 'machine'
  if (/Mine|Ladder|Bat Room|Gas Room|Shaft|Timber|Machine Room|Drafty|Smelly|Squeaky/.test(s.name))
    return 'mine'
  return 'cave'
}
export type Environment = ReturnType<typeof soundscape>
export function dripping(s: State) {
  return s.here === 25 || s.here === 139 || (s.here !== 156 && /Maze|Dead End/.test(s.name))
}

// Choose the ground independently of the air. A path can be gravel with
// the waterfall on one side and a cave on the other.
export function steps(s: State, wet = false) {
  const id = s.here
  if (wet || (id === 224 && s.flood > 0)) return 'step-puddle'
  if ([27, 75, 187, 5].includes(id)) return 'step-wood'
  if ([30, 155, 166, 184, 67, 86].includes(id)) return 'step-sand'
  if (/Forest|Clearing/.test(s.name)) return 'step-leaf'
  if (/House|Stone Barrow|Canyon View/.test(s.name)) return 'step-grass'
  if (
    [
      2, 4, 11, 15, 16, 18, 52, 72, 82, 89, 110, 117, 120, 122, 129, 175, 178, 202, 205, 220, 224, 228, 241,
      245, 249,
    ].includes(id)
  )
    return 'step-tile'
  if ([40, 46, 74, 93, 111, 123, 156, 188, 191, 8].includes(id) || s.name === 'Coal Mine') return 'step-grit'
  return 'step-rock'
}
// Draw uniformly from the remaining takes, including the main recording.
// An index of zero is always the primary take in the manifest.
export function takeIndex(last: number | undefined, alternates: number, random = Math.random) {
  if (!alternates || last === undefined) return 0
  const n = Math.floor(random() * alternates)
  return n >= last ? n + 1 : n
}
export type SoundPoint = [number, number, number]
// The treasure is first created by CANARY-OBJECT. The bird and its
// sounds share these coordinates, including the path below Up a Tree.
type Visit = { branch: SoundPoint; yaw: number; grass: SoundPoint }
const path: SoundPoint = [0.778, -0.017, -0.431]
export const perches: Partial<Record<number, Visit>> = {
  238: { branch: [0.464, 2.176, 1.411], yaw: 0, grass: path },
  5: { branch: [0.411, 1.816, -1.922], yaw: 0.27, grass: [path[0], path[1] - 4, path[2]] },
  87: { branch: [0.124, 2.198, 0.415], yaw: -1.393, grass: [1.617, -0.017, 0.919] },
  32: { branch: [-0.11, 2.143, 0.148], yaw: 0.53, grass: [-1.022, -0.017, -0.965] },
  221: { branch: [0.87, 2.262, -0.197], yaw: -2.401, grass: [1.046, -0.017, 1.317] },
}
export function deliversBauble(before: State, after: State) {
  return (
    before.here === after.here &&
    !!perches[after.here] &&
    before.baubleAt === 0 &&
    after.baubleAt === (after.here === 5 ? 238 : after.here)
  )
}
export const songTiming = { arrive: 758, perch: 1581, release: 2383, knock: 2764, depart: 3529, away: 4532 }
// Milliseconds from starting a swing. The drawn sword crosses the aim
// point earlier than a weapon which first needs to come into view.
export function strikeTime(cmd: string, glow: number) {
  if (!/^(?:attack|kill|hit|strike) /.test(cmd)) return 0
  if (cmd.endsWith('with axe')) return 375
  return glow && cmd.endsWith('with sword') ? 250 : 312
}

// The troll's landing recording has a heavy impact followed by a smaller
// clatter 166 ms later at 0.857×. Let the axe arrive on that second beat.
export function fallTiming(id: number, strike: number) {
  const land = id === 199 ? 1088 : strike ? strike + 542 : 621
  const release = strike ? strike + 83 : id === 199 ? 96 : 55
  const clatter = land + 166
  return { strike, release, land, clatter, settle: id === 199 ? 1498 : clatter + 125 }
}
export type EventSound = {
  clip: string
  object?: number
  behind?: boolean
  origin?: SoundPoint
  atMs?: number
  rate?: number
  motionOnly?: boolean
}
const object = (s: State, id: number) =>
  s.visible.find((o) => o.id === id) ?? s.inventory.find((o) => o.id === id)
// A room can have a background and a few separate sources, such as the
// sound of the meadow through the sash. Filter the same source as the
// window moves. A carried torch stays on the right as the player turns.
export type Anchor = {
  key: string
  clip: Environment | 'flame'
  origin?: number | SoundPoint
  volume: number
  cutoff?: number
  distance?: number
  offset?: number
}
export type SoundField = { fires?: SoundPoint[]; landmark?: SoundPoint }
export function soundSources(s: State, { fires = [], landmark }: SoundField = {}) {
  const list: Anchor[] = []
  if (s.dark || s.epilogue || s.quit) return list
  if (s.here === 27 || s.here === 85) {
    const window = object(s, 243)
    if (window) {
      const open = window.open
      list.push({
        key: 'sash',
        clip: s.here === 27 ? 'meadow' : 'home',
        origin: 243,
        volume: open ? 0.93 : s.windowAjar ? 0.44 : 0.184,
        cutoff: open ? 13000 : s.windowAjar ? 1700 : 653,
        distance: 1.86,
      })
    }
  }
  if (s.here === 75 && object(s, 240)?.open) {
    list.push({ key: 'cellar', clip: 'hollow', origin: 240, volume: 0.857, distance: 1.621, cutoff: 2653 })
  }
  if (s.here === 224 && s.flood > 0)
    list.push({ key: 'leak', clip: 'river', origin: 49, volume: 0.93, distance: 2.551 })
  if (s.here === 22 && landmark)
    list.push({ key: 'spray', clip: 'falls', origin: landmark, volume: 0.82, distance: 76, cutoff: 4507 })
  if (s.here === 111 && landmark)
    list.push({ key: 'pumps', clip: 'machine', origin: landmark, volume: 0.816, distance: 14, cutoff: 1428 })
  const carried = s.inventory.some((o) => o.id === 12 && o.lit)
  if (carried || s.visible.some((o) => o.id === 12 && o.lit)) {
    list.push({
      key: carried ? 'hand' : 'torch',
      clip: 'flame',
      origin: carried ? undefined : 12,
      volume: carried ? 0.86 : 1.18,
      distance: 1.753,
    })
  }
  fires.forEach((origin, i) =>
    list.push({
      key: 'brazier' + i,
      clip: 'flame',
      origin,
      volume: 1.247,
      distance: 1.89,
      offset: 1.831 + i * 2.76,
    }),
  )
  return list
}
const creatures = [
  [150, 'troll'],
  [164, 'thief'],
  [199, 'cyclops'],
] as const
// Sound cues follow the result of the original turn. Examining a door,
// for example, never makes it creak. Restoring a save doesn't replay its move.
export function soundEvents(prev: State | null, s: State, cmd: string, output: string): EventSound[] {
  const sounds: EventSound[] = []
  if (!prev || s.quit) return sounds
  const add = (clip: string, object?: number) => sounds.push({ clip, object })
  if (s.dark && !prev.dark) sounds.push({ clip: 'grue', behind: true })
  for (const [id, clip] of creatures)
    if (object(s, id) && (!object(prev, id) || prev.here !== s.here)) add(clip, id)
  if (!cmd) return sounds
  const strike = strikeTime(cmd, s.swordGlow)
  if (strike && !/don't have|don't see|can't see|not holding/i.test(output))
    sounds.push({ clip: 'sword', atMs: strike })
  if (/^(open|close) /.test(cmd)) {
    for (const [id, name] of [
      [230, 'mailbox'],
      [243, 'window'],
      [240, 'hatch'],
      [197, 'door'],
      [29, 'door'],
      [99, 'sack'],
      [121, 'door'],
      [190, 'door'],
    ] as const) {
      const a = object(prev, id),
        b = object(s, id)
      if (a && b && a.open !== b.open) add(name, id)
    }
  }
  if (prev.here === s.here && !prev.dark && !s.dark) {
    // Movement cues are tied to the animation clock, so a menu also
    // pauses the approach to the wall and its eventual impact.
    if (s.here === 78 && s.breach && !prev.breach) {
      if (!prev.sleeping) {
        const steps: [number, number, number, number][] = [
          [451, 0.32, -1.54, 0.908],
          [711, 1.93, -1.183, 1.018],
          [953, 3.838, -0.424, 0.94],
          [1195, 5.766, 0, 1.073],
          [1437, 7.693, 0, 0.966],
          [1679, 9.62, 0, 1.026],
        ]
        for (const [atMs, x, z, rate] of steps)
          sounds.push({
            clip: 'stride',
            atMs,
            origin: [x, 0.15, z],
            motionOnly: true,
            rate,
          })
      }
      sounds.push({ clip: 'collapse', origin: [5.739, 1.874, 0], atMs: prev.sleeping ? 0 : 1026 })
    }
    for (const id of [150, 164, 199]) {
      const a = object(prev, id),
        b = object(s, id)
      if (a && b && ((b.fallen && !a.fallen) || (id === 199 && s.sleeping && !prev.sleeping)))
        sounds.push({
          clip: 'fall',
          object: id,
          atMs: fallTiming(id, strike).land,
          rate: id === 199 ? 0.691 : id === 150 ? 0.857 : 1,
        })
    }
    if (s.here === 89 && /dazzling display/i.test(output)) add('press', 207)
    if (s.basketRaised !== prev.basketRaised) add('windlass', object(s, 108) ? 108 : 203)
    if (s.here === 155 && s.dug > prev.dug)
      sounds.push({
        clip: 'shovel',
        origin: [0, 0.14, 0],
        rate: [0.93, 1.072, 0.991, 0.902][(s.dug - 1) % 4],
      })
    if ((s.here === 123 || s.here === 191) && s.lowTide !== prev.lowTide)
      sounds.push({
        clip: 'water',
        origin: [0, -0.22, s.here === 191 ? 2.66 : -2.66],
        rate: s.lowTide ? 0.795 : 0.941,
        atMs: 123,
      })
    if (s.rainbow !== prev.rainbow) add('prism')
    if (s.ropeTied !== prev.ropeTied) add('rope', 57)
    if (
      s.here === 224 &&
      /^(?:push|press) /.test(cmd) &&
      (s.gateReady !== prev.gateReady || s.maintenanceLit !== prev.maintenanceLit || (!prev.flood && s.flood))
    ) {
      add('relay', cmd.includes('blue') ? 225 : cmd.includes('red') ? 212 : cmd.includes('brown') ? 151 : 63)
      if (!prev.flood && s.flood > 0) sounds.push({ clip: 'water', object: 49, atMs: 478 })
    }
    if (!object(prev, 17)?.lit && object(s, 17)?.lit) add('match')
    if (s.here === 160 && object(s, 29) && !object(prev, 29)) add('leaves', 157)
    if (prev.grateUnlocked !== s.grateUnlocked) add('key', 29)
    if (!prev.mirrorBroken && s.mirrorBroken) add('glass', object(s, 183) ? 183 : 234)
  }
  if (cmd === 'move rug' && !object(prev, 240) && object(s, 240)) add('rug', 55)
  if (/^turn (on|off) lantern$/.test(cmd) && object(prev, 146)?.lit !== object(s, 146)?.lit) add('lantern')
  if (
    cmd.startsWith('put ') &&
    cmd.endsWith(' in case') &&
    s.visible.some((item) => item.parent === 197 && object(prev, item.id)?.parent !== 197)
  )
    add('case', 197)
  if (cmd.startsWith('take ') && s.inventory.some((item) => !prev.inventory.some((o) => o.id === item.id))) {
    add(/leaflet|book|map|guide|manual/.test(cmd) ? 'paper' : 'take')
  }
  if (/^read /.test(cmd) && !/cannot|can't|don't|nothing|too dark/i.test(output)) add('paper')
  if (
    cmd === 'ring bell' &&
    /ring|red hot|sound|dull clang/i.test(output) &&
    !/cannot|can't|don't/i.test(output)
  )
    add('bell')
  if ((cmd === 'launch' || cmd === 'land') && s.here !== prev.here) add('water')
  if (cmd.includes('bolt') && s.gatesOpen !== prev.gatesOpen) add('valve', 210)
  if (cmd === 'rub mirror' && s.here !== prev.here) add('mirror')
  if (cmd === 'wind canary' && /chirp|sing|song|aria/i.test(output)) {
    add('spring')
    sounds.push({ clip: 'bird', atMs: 589, rate: 1.071 })
    if (deliversBauble(prev, s)) {
      const { branch, grass } = perches[s.here]!
      const { arrive, knock, depart } = songTiming
      sounds.push(
        { clip: 'wings', atMs: arrive, origin: branch, motionOnly: true, rate: 0.563 },
        { clip: 'bauble', atMs: knock, origin: grass, rate: s.here === 5 ? 0.46 : 0.67 },
        { clip: 'wings', atMs: depart, origin: branch, motionOnly: true, rate: 0.486 },
      )
    }
  }
  return sounds
}
