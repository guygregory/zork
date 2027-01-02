import type { State, Item } from './world'
export type Action = [string, string]
const nouns: Record<number, string> = {
  6: 'water',
  10: 'figurine',
  14: 'lunch',
  17: 'match',
  23: 'trident',
  24: 'map',
  26: 'candles',
  29: 'grating',
  36: 'axe',
  41: 'manual',
  49: 'leak',
  55: 'rug',
  57: 'railing',
  60: 'coal',
  63: 'yellow button',
  65: 'house',
  68: 'boat',
  71: 'prayer',
  80: 'canary',
  83: 'bell',
  84: 'engravings',
  91: 'lantern',
  94: 'large bag',
  96: 'key',
  97: 'coins',
  99: 'sack',
  100: 'wooden door',
  105: 'egg',
  109: 'pump',
  113: 'barrow',
  115: 'egg',
  119: 'emerald',
  126: 'scarab',
  133: 'bauble',
  135: 'nest',
  136: 'material',
  138: 'bottle',
  140: 'skull',
  141: 'end',
  142: 'slag',
  146: 'lantern',
  149: 'canary',
  151: 'brown button',
  154: 'pot',
  157: 'leaves',
  165: 'nasty knife',
  168: 'bell',
  179: 'coffin',
  180: 'label',
  181: 'timber',
  185: 'buoy',
  186: 'water',
  190: 'stone door',
  192: 'diamond',
  196: 'book',
  197: 'case',
  200: 'bubble',
  201: 'platinum',
  208: 'boat',
  211: 'ghosts',
  212: 'red button',
  213: 'window',
  214: 'bracelet',
  215: 'guide',
  217: 'garlic',
  219: 'boat',
  225: 'blue button',
  229: 'trunk',
  230: 'mailbox',
  232: 'rusty knife',
  237: 'chests',
  240: 'trapdoor',
  243: 'window',
}
export const noun = (o: Item) => nouns[o.id] || o.name.toLowerCase()
export const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const special: Record<number, string[]> = {
  12: ['extinguish'],
  17: ['light'],
  26: ['light', 'extinguish'],
  29: ['open', 'close'],
  55: ['move', 'look under'],
  58: ['untie'],
  59: ['cross'],
  65: ['enter'],
  68: ['inflate'],
  70: ['attack'],
  71: ['read'],
  76: ['read'],
  83: ['ring'],
  84: ['read'],
  94: ['open'],
  99: ['open'],
  100: ['examine', 'read', 'open'],
  101: ['turn'],
  108: ['raise', 'lower'],
  113: ['enter'],
  121: ['open', 'knock on'],
  131: ['dig'],
  135: ['look in'],
  136: ['squeeze'],
  138: ['drink water', 'pour water'],
  146: ['turn on', 'turn off'],
  150: ['attack'],
  157: ['move', 'look under'],
  164: ['attack'],
  183: ['rub', 'break'],
  185: ['open'],
  186: ['drink'],
  190: ['open'],
  195: ['squeeze'],
  199: ['attack'],
  203: ['lower', 'raise'],
  204: ['wave'],
  208: ['board', 'deflate'],
  210: ['turn'],
  219: ['inflate'],
  234: ['rub', 'break'],
  240: ['open', 'close'],
  243: ['open', 'close'],
}
export function actions(o: Item, s: State): Action[] {
  const held = s.inventory.some((i) => i.id === o.id),
    n = noun(o),
    id = o.id
  const verbs = new Set<string>()
  if (id === 65 && s.here !== 85) verbs.add('examine')
  if (id === 98) for (const e of s.exits) if (e.dir === 'up' || e.dir === 'down') verbs.add(e.dir)
  if (id === 107 && [5, 238].includes(s.here)) verbs.add(s.here === 5 ? 'down' : 'up')
  if (id === 177 || id === 88)
    for (const e of s.exits) if (e.dir === 'up' || e.dir === 'down') verbs.add(e.dir)
  if (id === 29 && o.open) verbs.add(s.here === 216 ? 'up' : 'down')
  if (id === 222 && s.here === 106) verbs.add('south')
  if (id === 190 && s.here === 244) verbs.add('enter barrow')
  if (id === 231 && s.here === 31) verbs.add('down')
  if (id === 58 && s.ropeTied && s.here === 11) verbs.add('down')
  if (id === 208 && s.boat) verbs.add('disembark')
  if (id === 243 && o.open) verbs.add(s.here === 27 ? 'out' : 'in')
  if (id === 240 && o.open) verbs.add(s.here === 33 ? 'up' : 'down')
  if (o.take && o.parent !== 44) verbs.add('take')
  // The thief (164) carries his belongings as an open container. Trying
  // to close him wastes a turn and can let him recover or attack.
  if ((o.container && ![164, 169, 250, 35, 79].includes(id)) || [29, 240, 243, 190].includes(id))
    verbs.add(o.open ? 'close' : 'open')
  if (id === 146) verbs.add(o.lit ? 'turn off' : 'turn on')
  if (o.read) verbs.add('read')
  if (o.name.includes('button')) verbs.add('push')
  if ([14, 217].includes(id)) verbs.add('eat')
  if (id === 80) verbs.add('wind')
  for (const verb of special[id] || []) verbs.add(verb)
  if (held) verbs.add('drop')
  verbs.add('examine')
  if (o.container) verbs.add('look in')
  return Array.from(verbs, (v) => {
    const direct = [
      'in',
      'out',
      'up',
      'down',
      'disembark',
      'south',
      'enter barrow',
      'drink water',
      'pour water',
    ].includes(v)
    const command =
      v === 'attack' && s.inventory.some((i) => i.id === 227)
        ? 'attack ' + n + ' with sword'
        : direct
          ? v
          : v + ' ' + n
    return [
      (
        {
          in: 'Climb inside',
          out: 'Climb outside',
          up: 'Climb up',
          down: 'Descend',
          south: 'Enter crack',
          'enter barrow': 'Enter',
        } as Record<string, string>
      )[v] || label(v),
      command,
    ]
  })
}
export function combine(o: Item, other: Item): Action[] {
  const a = noun(o),
    b = noun(other)
  const choices: Action[] = [
    ['Put in', 'put ' + a + ' in ' + b],
    ['Give', 'give ' + a + ' to ' + b],
    ['Throw at', 'throw ' + a + ' at ' + b],
    ['Tie to', 'tie ' + a + ' to ' + b],
  ]
  for (const v of [
    'attack',
    'open',
    'unlock',
    'turn',
    'dig',
    'inflate',
    'light',
    'burn',
    'cut',
    'fill',
    'break',
    'plug',
    'melt',
    'touch',
    'push',
  ])
    choices.push([label(v) + ' with ' + o.name, v + ' ' + b + ' with ' + a])
  choices.push(['Pour on', 'pour ' + a + ' on ' + b], ['Apply to', 'put ' + a + ' on ' + b])
  return choices
}

// Keep the grammar available without asking players to sift through 42 verbs
// for a simple two-item interaction. Use physical properties and tool types
// rather than matching the walkthrough to avoid spoiling solutions.
export function pairing(a: Item, b: Item) {
  const primary: Action[] = [],
    other: Action[] = []
  const weapon = [36, 165, 227, 232, 246]
  const creature = [70, 150, 164, 199, 211]
  const tools: Record<number, string[]> = {
    12: ['burn', 'light', 'melt'],
    17: ['burn', 'light'],
    26: ['burn', 'light', 'melt'],
    36: ['break', 'cut'],
    96: ['unlock', 'open'],
    109: ['inflate'],
    114: ['turn', 'open'],
    132: ['dig'],
    165: ['cut'],
    227: ['cut'],
    232: ['cut'],
    236: ['turn', 'break'],
    246: ['cut'],
  }
  const seen = new Set<string>()
  for (const [tool, target] of [
    [a, b],
    [b, a],
  ]) {
    for (const [name, cmd] of combine(tool, target)) {
      if (seen.has(cmd)) continue
      seen.add(cmd)
      const verb = cmd.split(' ')[0]
      const label =
        (
          {
            'Put in': 'Put ' + tool.name + ' in ' + target.name,
            Give: 'Give ' + tool.name + ' to ' + target.name,
            'Throw at': 'Throw ' + tool.name + ' at ' + target.name,
            'Tie to': 'Tie ' + tool.name + ' to ' + target.name,
            'Pour on': 'Pour ' + tool.name + ' on ' + target.name,
            'Apply to': 'Put ' + tool.name + ' on ' + target.name,
          } as Record<string, string>
        )[name] || name.replace(' with ', ' ' + target.name + ' with ')
      const plausible =
        (name === 'Put in' && tool.take && target.container) ||
        (name === 'Apply to' && tool.take && [35, 79, 169, 250].includes(target.id)) ||
        (name === 'Give' && tool.take && creature.includes(target.id)) ||
        (name === 'Throw at' && tool.take && creature.includes(target.id)) ||
        (name === 'Tie to' && tool.id === 58) ||
        (name === 'Pour on' && [138, 186, 6].includes(tool.id)) ||
        (verb === 'attack' && weapon.includes(tool.id) && creature.includes(target.id)) ||
        (tools[tool.id] || []).includes(verb)
      ;(plausible ? primary : other).push([label, cmd])
    }
  }
  if (!primary.length) primary.push(...other.splice(0, 4))
  return { primary, other }
}
