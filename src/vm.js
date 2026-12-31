export function story(ZVM, bytes) {
  const v = new ZVM()
  let out = ''
  const Glk = new Proxy(
    {
      RefBox: class {
        get_value() {
          return 100
        }
      },
      RefStruct: class {},
      fatal_error(e) {
        throw e
      },
      glk_window_open(a, b, c, d) {
        return d === 3 ? 1 : 0
      },
      glk_put_jstring(s) {
        out += s
      },
    },
    { get: (o, k) => o[k] || (() => 0) },
  )
  v.prepare(bytes, { Glk })
  v.init()
  function send(cmd) {
    if (cmd && !v.quit) {
      const buf = v.read_data.buffer
      for (let i = 0; i < cmd.length; i++) buf[i] = cmd.charCodeAt(i)
      v.glk_event.get_field = (i) => [3, 1, cmd.length, 0][i]
      v.resume()
    }
    const msg = out.trim().replace(/>$/, '').trim()
    out = ''
    return msg
  }
  return { v, send }
}

// Release 119 object entries use 32 flag bits followed by parent, sibling,
// child and a big-endian pointer to the short name and packed properties.
const directions = [
  'land',
  'out',
  'in',
  'down',
  'up',
  'sw',
  'se',
  'nw',
  'ne',
  'south',
  'west',
  'east',
  'north',
]
export function game(ZVM, bytes) {
  const { v, send } = story(ZVM, bytes),
    m = v.m
  const word = (a) => m.getUint16(a),
    byte = (a) => m.getUint8(a),
    base = (id) => v.objects + id * 9
  const ids = Array.from({ length: 250 }, (_, i) => i + 1)
  const names = [
    '',
    ...ids.map((id) => {
      const p = word(base(id) + 7)
      return byte(p) ? String(v.decode(p + 1)) : ''
    }),
  ]
  const flag = (n) => !!word(v.globals + 2 * (n - 16))
  const rooms = ids.filter((id) => byte(base(id) + 4) === 39)
  function prop(id, key) {
    const p = v.find_prop(id, key)
    return p ? Array.from(m.getUint8Array(p, 1 + (byte(p - 1) >> 5))) : []
  }
  function snapshot() {
    const here = word(v.globals),
      obj = ids.map((id) => {
        const a = base(id),
          flags = m.getUint32(a)
        return {
          id,
          name: names[id],
          parent: byte(a + 4),
          hidden: !!(flags & 0x1000000),
          take: !!(flags & 0x4000),
          open: !!(flags & 0x100000),
          container: !!(flags & 0x2000),
          surface: !!(flags & 0x200000),
          transparent: !!(flags & 0x80000),
          lit: !!(flags & 0x1000),
          read: !!(flags & 0x8000),
        }
      })
    const list = (root, seen = new Set()) => {
      if (seen.has(root)) return []
      seen.add(root)
      return obj
        .filter((o) => o.parent === root && !o.hidden && o.id !== 44 && o.name)
        .flatMap((o) => [o, ...(o.open || o.surface || o.transparent ? list(o.id, seen) : [])])
    }
    const globals = prop(here, 5)
      .map((i) => obj[i - 1])
      .filter((o) => o && !o.hidden)
    const inventory = list(44),
      local = list(here),
      visible = [...local, ...globals]
    const dark = ![obj[here - 1], ...visible, ...inventory].some((o) => o.lit)
    const exits = directions.flatMap((dir, i) => {
      const value = prop(here, i + 19)
      if (!value.length || value.length === 2) return []
      if (here === 64 && ['sw', 'in'].includes(dir) && !flag(123)) return []
      if (here === 75 && dir === 'down' && obj[239].hidden) return []
      if (here === 75 && dir === 'west' && !flag(103)) return []
      if (here === 27 && dir === 'down') return []
      if (here === 78 && dir === 'east' && !flag(103)) return []
      if (here === 160 && dir === 'down' && obj[28].hidden) return []
      return [{ dir, to: value.length === 3 ? 0 : value[0] }]
    })
    return {
      here,
      lowTide: flag(30),
      breach: flag(103),
      won: flag(123),
      rainbow: flag(124),
      mirrorBroken: flag(51),
      ropeTied: flag(115),
      gateReady: flag(104),
      gatesOpen: flag(72),
      basketRaised: flag(137),
      name: names[here],
      inventory,
      visible: dark ? [] : visible,
      exits,
      score: m.getInt16(v.globals + 2),
      moves: word(v.globals + 4),
      dark,
      quit: !!v.quit,
      boat: obj[43].parent === 208,
    }
  }
  const save = () => ({
    ram: Array.from(new Uint8Array(v.save_file(v.pc, 1))),
    input: v.read_data,
    seed: v.xorshift_seed,
  })
  function restore(s) {
    if (!v.restore_file(Uint8Array.from(s.ram), 1)) throw Error('Incompatible story save')
    v.read_data = structuredClone(s.input)
    v.xorshift_seed = s.seed
  }
  return { snapshot, send, save, restore, rooms, names, prop }
}
