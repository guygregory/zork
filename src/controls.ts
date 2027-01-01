// Each action is identified by its default physical key. Only overrides
// are saved, so players who kept the defaults get the new shortcuts.
export const remappable: Record<string, string> = {
  KeyW: 'Forward',
  KeyS: 'Back',
  KeyA: 'Strafe left',
  KeyD: 'Strafe right',
  ShiftLeft: 'Run',
  ControlLeft: 'Crouch',
  KeyE: 'Action',
  KeyR: 'Nearby',
  Tab: 'Inventory',
  KeyF: 'Lantern',
  KeyT: 'Travel',
  KeyC: 'Controls',
  KeyJ: 'Journal',
  KeyV: 'Speech',
  KeyM: 'Wait',
  KeyH: 'Toggle interface',
  KeyG: 'Compare lighting',
}

export function upgradeKeys(saved: Record<string, string>) {
  const keys: Record<string, string> = {}
  for (const [old, code] of Object.entries(saved)) {
    const action = old === 'KeyM' ? 'KeyT' : old === 'KeyT' ? 'KeyM' : old
    if (remappable[action] && code !== old) keys[action] = code
  }
  // An existing custom action may already use C, M or T. Give any
  // displaced default the key that the player freed in that swap.
  const actions = Object.keys(remappable)
  const used = new Set(Object.values(keys))
  const free = actions.filter((key) => keys[key] && !used.has(key))
  for (const action of actions) {
    if (!keys[action] && used.has(action)) keys[action] = free.shift()!
  }
  return keys
}
