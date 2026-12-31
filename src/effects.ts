import type { State } from './world'

// The sound of a place is independent of the score. Combat and the thief can
// change the music without turning an outdoor scene into a cave.
export function soundscape(s: State) {
  if ([27, 75, 187].includes(s.here)) return 'home'
  if (/Forest|Clearing|Tree/.test(s.name)) return 'woods'
  if (/House|Canyon View|Stone Barrow/.test(s.name)) return 'meadow'
  if (/Falls|Rainbow|Rocky Ledge|Canyon Bottom/.test(s.name)) return 'falls'
  if (/River|Shore|Beach|Stream|Dam Base|Loud Room/.test(s.name) || (/Reservoir/.test(s.name) && !s.lowTide))
    return 'river'
  if (/Dam|Maintenance/.test(s.name)) return 'machine'
  if (/Mine|Ladder|Bat Room|Gas Room|Shaft|Timber|Machine Room|Drafty|Smelly|Squeaky/.test(s.name))
    return 'mine'
  return 'cave'
}
export type Environment = ReturnType<typeof soundscape>
export function steps(zone: Environment) {
  return zone === 'home' ? 'step-wood' : zone === 'meadow' || zone === 'woods' ? 'step-grass' : 'step-rock'
}
export type EventSound = { clip: string; object?: number; behind?: boolean }
const object = (s: State, id: number) =>
  s.visible.find((o) => o.id === id) ?? s.inventory.find((o) => o.id === id)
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
  if (/^(open|close) /.test(cmd)) {
    for (const [id, name] of [
      [230, 'mailbox'],
      [243, 'window'],
      [240, 'hatch'],
      [197, 'door'],
      [29, 'door'],
      [121, 'door'],
      [190, 'door'],
    ] as const) {
      const a = object(prev, id),
        b = object(s, id)
      if (a && b && a.open !== b.open) add(name, id)
    }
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
  if (/^attack /.test(cmd) && !/don't have|don't see|can't see|not holding/i.test(output)) add('sword')
  if (
    cmd === 'ring bell' &&
    /ring|red hot|sound|dull clang/i.test(output) &&
    !/cannot|can't|don't/i.test(output)
  )
    add('bell')
  if ((cmd === 'launch' || cmd === 'land') && s.here !== prev.here) add('water')
  if (cmd.includes('bolt') && s.gatesOpen !== prev.gatesOpen) add('valve', 210)
  if (cmd === 'rub mirror' && s.here !== prev.here) add('mirror')
  if (cmd === 'wind canary' && /chirp|sing|song|aria/i.test(output)) add('bird')
  return sounds
}
