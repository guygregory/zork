import { actor } from './actors'
import type { Item, State } from './world'
// Coordinates are relative to each room. IDs are the Release 119 object numbers.
export function model(k: any, o: Item, s: State, loose: number) {
  const { scene, mat, mesh, box, group, block, orb, cyl, rock, orbiting } = k
  const id = o.id,
    has = (n: number) => s.visible.some((o) => o.id === n)
  if (
    [
      65, 77, 121, 1, 213, 177, 43, 56, 6, 226, 103, 98, 28, 59, 88, 107, 118, 144, 155, 222, 223, 231, 239,
    ].includes(id) ||
    (id === 243 && s.here === 85)
  )
    return false
  const wood = mat(0x73452b, 'worn_planks'),
    iron = mat(0x282c2c, 'rust_coarse_01'),
    gold = mat(0xbf8739),
    paper = mat(0xf2d9a5),
    black = mat(0x141b1a),
    steel = mat(0xb4b9b8),
    red = mat(0xad3023)
  const obj = (x: number, y: number, z: number) => group(scene, x, y, z, id)
  const pole = (g: any, m: any, x: number, y: number, z: number, w: number, h: number) =>
    mesh(g, cyl, m, x, y, z, w, h, w)
  const ball = (g: any, m: any, x: number, y: number, z: number, w: number, h = w, d = w) =>
    mesh(g, orb, m, x, y, z, w, h, d)
  if (!k.inspecting) {
    if (
      [113, 190, 183, 234, 71, 84].includes(id) ||
      (id === 57 && s.here === 11) ||
      (id === 58 && [11, 18].includes(s.here) && s.ropeTied)
    )
      return false
    if (id === 208 && s.boat) return false
    if (id === 9) {
      const g = obj(1.71, 0, -2.97)
      box(g, iron, 0, 0.88, 0, 1.51, 1.76, 0.62)
      box(g, wood, 0, 1.24, 0.341, 1.29, 0.92, 0.061)
      for (const x of [-0.534, 0.534]) for (const y of [0.876, 1.605]) ball(g, gold, x, y, 0.39, 0.055)
      block(1.71, -2.97, 1.51, 0.62)
      return false
    }
    if (id === 200) {
      ball(
        obj(1.71, 1.52, -2.554),
        mat(s.gateReady ? 0x52ff82 : 0x294633, '', 1, s.gateReady),
        0,
        0,
        0,
        0.242,
        0.242,
        0.173,
      )
      return false
    }
    if (id === 210) {
      const g = obj(1.71, 1.083, -2.52)
      pole(g, steel, 0, 0, 0, 0.328, 0.23).rotation.x = Math.PI * 0.5
      const nut = mesh(g, rock, gold, 0, 0, 0.177, 0.29, 0.29, 0.169)
      nut.rotation.z = s.gatesOpen ? 0.88 : 0.09
      return false
    }
    if ([63, 151, 212, 225].includes(id)) {
      const index = [225, 63, 151, 212].indexOf(id)
      const g = obj(-1.099 + index * 0.737, 1.303, -4.05)
      const tint = [0x2863c5, 0xebbe1e, 0x7c4626, 0xb71d1e][index]
      pole(g, steel, 0, 0, 0, 0.469, 0.123).rotation.x = Math.PI * 0.5
      pole(g, mat(tint), 0, 0, 0.088, 0.366, 0.158).rotation.x = Math.PI * 0.5
      return false
    }
    if (id === 101) {
      const g = obj(-1.88, 1.121, -2.29)
      box(g, steel, 0, 0, 0, 0.251, 0.244, 0.08)
      box(g, gold, 0, 0, 0.055, 0.045, 0.122, 0.042)
      return false
    }
  }
  if (id === 230) {
    const g = obj(0.98, 0, 0.32)
    g.rotation.y = -0.42
    box(g, wood, 0, 0.62, 0, 0.16, 1.24, 0.18)
    box(g, wood, 0, 1.13, 0, 0.28, 0.1, 0.83)
    const roof = pole(g, iron, 0, 1.46, 0, 0.48, 0.78)
    roof.rotation.x = Math.PI / 2
    box(g, iron, 0, 1.32, 0, 0.48, 0.29, 0.78)
    box(g, black, 0, 1.32, 0.397, 0.42, 0.26, 0.015)
    ball(g, black, 0, 1.45, 0.395, 0.42, 0.42, 0.02)
    const lid = group(g, 0, 1.18, 0.42)
    lid.userData = { hinge: 'x', angle: 1.65 }
    lid.rotation.x = o.open ? 1.65 : 0
    box(lid, iron, 0, 0.135, 0, 0.455, 0.29, 0.026)
    ball(lid, iron, 0, 0.28, 0, 0.454, 0.454, 0.04)
    box(lid, gold, 0, 0.41, 0.036, 0.1, 0.03, 0.06)
    box(g, red, 0.265, 1.63, 0.12, 0.035, 0.5, 0.045)
    box(g, red, 0.265, 1.86, 0.02, 0.04, 0.14, 0.24)
    block(0.98, 0.32, 0.43, 0.75)
    return false
  }
  if (id === 76 && o.parent === 230) {
    box(obj(0.72, 1.26, 0.83), paper, 0, 0, 0, 0.29, 0.03, 0.36).rotation.y = -0.41
    return false
  }
  if (id === 243) {
    const g = obj(0, 1.9, -5.48)
    box(g, mat(0xffda92, '', 1, true), 0, 0, 0, 2.2, 2, 0.1)
    for (const i of [-1, 0, 1]) {
      box(g, wood, i * 1.1, !i && o.open ? 0.54 : 0, 0.1, 0.08, !i && o.open ? 1.08 : 2.2, 0.17)
      box(g, wood, 0, !i && o.open ? 0.15 : i, 0.1, 2.3, 0.08, 0.17)
    }
    return false
  }
  if (id === 169 || id === 250) {
    const g = obj(0, 0, -1.8)
    box(g, wood, 0, 0.97, 0, 3.4, 0.12, 1.5)
    for (const x of [-1.46, 1.46]) for (const z of [-0.6, 0.6]) box(g, wood, x, 0.45, z, 0.14, 0.92, 0.14)
    block(0, -1.8, 3.4, 1.5)
    return false
  }
  if (id === 197) {
    const g = obj(0, 0, -4.75)
    box(g, wood, 0, 1, -0.45, 3, 2, 0.08)
    for (const x of [-1.5, 1.5]) box(g, wood, x, 1, 0, 0.14, 2, 1)
    for (let i = 0; i <= 4; i++) box(g, wood, 0, 0.16 + i * 0.48, 0, 3.15, 0.09, 1.05)
    for (const x of [-1, 1]) {
      const door = group(g, x * 1.5, 1.1, 0.55)
      door.userData = { hinge: 'y', angle: x * 1.4 }
      door.rotation.y = o.open ? x * 1.4 : 0
      box(door, wood, -x * 1.43, 0, 0, 0.08, 1.9, 0.06)
      ball(door, gold, -x * 1.4, 0, 0.07, 0.1)
    }
    block(0, -4.75, 3, 1)
    return false
  }
  if (id === 55) {
    const g = obj(has(240) ? -3.1 : 0, 0.025, -0.12)
    box(g, red, 0, 0, 0, 3.7, 0.03, 4.5)
    for (let j = 0; j < 3; j++)
      for (let i of [-1, 1]) {
        box(g, gold, i * (1.76 - j * 0.055), 0.02, 0, 0.024, 0.01, 4.35)
        box(g, gold, 0, 0.02, i * (2.18 - j * 0.055), 3.55, 0.01, 0.024)
      }
    for (let i = 0; i < 4; i++)
      box(g, i % 2 ? red : gold, 0, 0.022 + i * 0.003, 0, 2 - i * 0.45, 0.012, 2 - i * 0.45).rotation.y =
        0.785
    return false
  }
  if (id === 240) {
    const g = obj(0, s.here === 33 ? 3.86 : 0.05, 0)
    box(g, black, 0, 0, 0, 1.6, 0.06, 1.95)
    const lid = group(g, 0, 0.07, -0.94)
    lid.userData = { hinge: 'x', angle: -1.57 }
    lid.rotation.x = o.open ? -1.57 : 0
    box(lid, wood, 0, 0, 0.94, 1.64, 0.08, 1.9)
    for (const i of [-1, 1]) box(lid, iron, i * 0.57, 0.05, 0.94, 0.11, 0.025, 1.9)
    box(lid, gold, 0, 0.08, 1.57, 0.27, 0.07, 0.08)
    return false
  }
  if (id === 100 && s.breach) return false
  if (id === 100 || id === 190) {
    const g = obj(-5.42, 1.5, 0)
    g.rotation.y = Math.PI / 2
    box(g, wood, 0, 0, 0, 2, 3, 0.16)
    for (let i of [-1, 1]) box(g, iron, 0, 0.86 * i, 0.12, 2, 0.12, 0.07)
    ball(g, gold, 0.71, 0, 0.17, 0.14)
    return false
  }
  if ([150, 199, 164, 211].includes(id)) {
    actor(k, id, s)
    return false
  }
  if ([150, 164].includes(o.parent) && !k.inspecting) return false
  const places: Record<number, number[]> = {
    108: [0, 0.45, -1.35],
    203: [0, 0.09, -1.35],
    207: [-1.88, 0, -2.81],
    79: [-0.83, 0, -2.51],
    35: [-2.65, 0.03, -1.1],
    99: [-0.65, 1.05, -1.6],
    138: [0.65, 1.05, -1.6],
    146: [0.95, 2.15, -4.6],
    227: [0, 2.9, -5.34],
    58: [0.74, 1.07, -1.7],
    165: [-0.73, 1.07, -1.56],
    29: [0, 0.05, -1],
    157: [0, 0.05, -1],
    183: [0, 1.65, -4],
    234: [0, 1.65, -4],
  }
  let fixed: number[] | undefined = places[id]
  if (
    ((id === 146 || id === 227) && s.here !== 75) ||
    (id === 58 && s.here !== 187) ||
    (id === 165 && s.here !== 187) ||
    ([99, 138].includes(id) && s.here !== 27)
  )
    fixed = undefined
  if (s.here === 5 && id === 135) fixed = [-0.29, 0.62, -1.865]
  if (s.here === 5 && o.parent === 135) fixed = [-0.29, 0.677, -1.865]
  if (o.parent === 79) fixed = [-0.83, 0.957, -2.51]
  if (o.parent === 108) fixed = [-0.227 + 0.17 * (id % 4), 0.656, -1.14]
  if (s.here === 241 && id === 179) fixed = [0, 0.986, -2.73]
  if (s.here === 122 && id === 92) fixed = [-3, 1.39, -5.55]
  if (s.here === 120 && [17, 215].includes(id)) fixed = [id === 17 ? -2.57 : -3.27, 1.208, -2.99]
  if (s.here === 4 && id === 23) fixed = [-1.82, 0.388, -2.24]
  if (s.here === 216 && id === 29) fixed = [0, 4.15, -0.51]
  if (o.parent === 197) {
    const n = s.visible.filter((t) => t.parent === 197).indexOf(o)
    fixed = [-1.15 + (n % 5) * 0.55, 0.22 + Math.floor(n / 5) * 0.48, -4.49]
  } else if (o.parent === 138 || (o.parent === 208 && id === 180)) return false
  else if (o.parent === 99) fixed = [id === 217 ? -0.35 : -1, 1.08, -1.14]
  const a = ((loose % 5) - 2) * 0.58,
    r = 2.9 + Math.floor(loose / 5)
  const [x, y, z] = fixed || [Math.sin(a) * r, 0.09, -Math.cos(a) * r]
  const g = obj(x, y, z)
  if (s.here === 122 && id === 92) g.scale.set(1.78, 1.62, 1)
  if (s.here === 241 && id === 179) g.scale.setScalar(2.31)
  if (s.here === 245 && id === 203) {
    pole(g, iron, 0, 2.05, 0, 0.058, 4.21)
    return false
  }
  if (s.here === 249 && id === 203) g.position.y = 3.38
  if ([196, 26].includes(id) && o.parent === 35) {
    g.position.set(id === 26 ? -2.4 : -2.9, 1, -1.1)
  }
  if (o.parent === 197) g.scale.setScalar(0.46)
  const green = mat(0x179573),
    ruby = mat(0xca2521),
    blue = mat(0x22579f),
    gem = mat(0x91ddeb)
  const ring = (m: any, cx: number, cy: number, cz: number, r: number, count = 16) => {
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count
      box(g, m, cx + r * Math.sin(a), cy, cz + r * Math.cos(a), (6.5 * r) / count, 0.045, 0.042).rotation.y =
        a
    }
  }
  const fire = mat(0xffbb3d, '', 1, true)
  const glitter = [blue, ruby, green, gem]

  if (id === 14 || id === 217) {
    if (id === 14) {
      for (let i = 0; i < 3; i++) box(g, i === 1 ? green : paper, 0, 0.04 + i * 0.043, 0, 0.28, 0.037, 0.23)
    } else {
      for (let i = 0; i < 7; i++)
        ball(g, paper, 0.053 * Math.sin(i), 0.066, 0.053 * Math.cos(i), 0.083, 0.13, 0.078)
      pole(g, green, 0, 0.14, 0, 0.027, 0.104)
    }
    return !fixed
  }
  if (id === 60 || id === 142) {
    mesh(g, rock, black, 0, 0.1, 0, 0.32, 0.23, 0.25)
    return !fixed
  }
  if (id === 70) {
    ball(g, black, 0, 2, 0, 0.28, 0.58, 0.27)
    ball(g, black, 0, 2.34, 0, 0.29)
    for (const j of [-1, 1]) {
      ball(g, red, 0.068 * j, 2.39, 0.129, 0.045)
      ball(g, black, 0.43 * j, 2.13, 0, 0.84, 0.33, 0.07).rotation.z = j * 0.45
    }
    orbiting.push(g)
    return !fixed
  }
  if (id === 96) {
    box(g, steel, 0, 0.04, 0, 0.37, 0.05, 0.05)
    ball(g, steel, -0.18, 0.04, 0, 0.13, 0.05, 0.16)
    box(g, steel, 0.16, 0.04, 0.056, 0.09, 0.05, 0.075)
    return !fixed
  }
  if (id === 108 || id === 203 || id === 135) {
    const nest = id === 135
    const h = nest ? 0.12 : 0.57
    for (let i = 0; i < 5; i++) ring(wood, 0, (h * i) / 5, 0, (nest ? 0.2 : 0.36) + i * 0.012)
    for (let i = 0; i < 10; i++)
      pole(g, wood, Math.cos(i * 0.628) * 0.37, h / 2, Math.sin(i * 0.628) * 0.37, 0.05, h)
    if (!nest) pole(g, iron, 0, 2.46, 0, 0.04, 4)
    return !fixed
  }
  if (id === 35 || id === 79) {
    box(g, iron, 0, 0.41, 0, 1.31, 0.82, 0.8)
    box(g, paper, 0, 0.85, 0, 1.58, 0.13, 1)
    return !fixed
  }
  if (id === 9 || id === 200) {
    box(g, iron, 0, 0.84, 0, 0.93, 1.62, 0.55)
    for (let i of [-1, 0, 1]) ball(g, i ? red : green, i * 0.25, 1.41, 0.29, 0.125)
    return !fixed
  }
  if (id === 57) {
    box(g, wood, 0, 0.91, 0, 2.7, 0.08, 0.1)
    for (let x of [-1.25, 0, 1.25]) box(g, wood, x, 0.47, 0, 0.1, 0.91, 0.1)
    return !fixed
  }
  if (id === 206) {
    ball(g, paper, 0, 0.14, 0, 0.32, 0.32, 0.32)
    for (let x of [-0.08, 0.08]) ball(g, black, x, 0.14, 0.14, 0.085)
    for (let i = 0; i < 6; i++) box(g, paper, 0, 0.03, -0.32 - i * 0.08, 0.36 - i * 0.022, 0.036, 0.035)
    return !fixed
  }
  if (id === 131) {
    ball(g, mat(0xb7985f), 0, -0.16, 0, 3, 0.72, 2.31)
    return !fixed
  }
  if (id === 181) {
    box(g, wood, 0, 0.1, 0, 1.4, 0.19, 0.19)
    return !fixed
  }
  if (id === 49 || id === 136) {
    ball(g, id === 49 ? gem : paper, 0, 0.04, 0, 0.42, 0.09, 0.35)
    return !fixed
  }
  if (id === 195) {
    pole(g, steel, 0, 0.156, 0, 0.09, 0.3)
    pole(g, red, 0, 0.32, 0, 0.077, 0.059)
    return !fixed
  }
  if (id === 113) {
    box(g, iron, 0, 0.72, 0, 1, 1.44, 0.9)
    return !fixed
  }
  if (id === 17 || id === 196 || id === 215 || id === 41) {
    const w = id === 17 ? 0.43 : 1
    g.scale.setScalar(w)
    box(g, id === 196 ? black : red, 0, 0.04, 0, 0.43, 0.09, 0.57)
    box(g, paper, 0, 0.051, 0.009, 0.435, 0.053, 0.568)
    box(g, gold, 0, 0.091, 0, 0.21, 0.009, 0.1)
    return !fixed
  }
  if (id === 10) {
    ball(g, green, 0, 0.24, 0, 0.19, 0.31, 0.16)
    ball(g, green, 0, 0.44, 0, 0.136)
    for (let i of [-1, 1]) ball(g, green, 0.086 * i, 0.25, 0.05, 0.075, 0.18, 0.08)
    pole(g, green, 0, 0.07, 0, 0.3, 0.12)
  } else if (id === 12) {
    pole(g, paper, 0, 0.33, 0, 0.085, 0.64)
    pole(g, gold, 0, 0.57, 0, 0.14, 0.18)
    ball(g, fire, 0, 0.78, 0, 0.15, 0.34, 0.13)
    ball(g, mat(0xffed96, '', 1, true), 0, 0.74, 0.055, 0.09, 0.17, 0.075)
  } else if (id === 23) {
    pole(g, gem, 0, 0.34, 0, 0.044, 0.62)
    box(g, gem, 0, 0.62, 0, 0.33, 0.045, 0.05)
    for (let i of [-1, 0, 1]) pole(g, gem, i * 0.145, 0.74, 0, 0.036, i ? 0.24 : 0.38)
  } else if (id === 26) {
    for (const i of [-1, 1]) {
      pole(g, paper, i * 0.085, 0.17, 0, 0.085, 0.36)
      pole(g, black, i * 0.085, 0.37, 0, 0.008, 0.04)
      if (o.lit) ball(g, fire, i * 0.085, 0.4, 0, 0.044, 0.12, 0.045)
    }
  } else if ([36, 132].includes(id)) {
    pole(g, wood, 0, 0.52, 0, 0.055, 1.08)
    if (id === 36) box(g, steel, 0.1, 0.95, 0, 0.43, 0.23, 0.055)
    else {
      ball(g, iron, 0, 0.16, 0, 0.34, 0.44, 0.08)
      box(g, wood, 0, 1, 0, 0.22, 0.05, 0.05)
    }
  } else if ([63, 151, 212, 225, 210, 101].includes(id)) {
    const m = mat(({ 63: 0xf9c519, 151: 0x653223, 212: 0xb8190e, 225: 0x2556da } as any)[id] || 0xbbbab2)
    box(g, iron, 0, 0.76, 0, 0.48, 1.52, 0.34)
    ball(g, m, 0, 1.29, 0.2, 0.22, 0.22, 0.11)
    if (id === 101) box(g, steel, 0, 1.4, 0.35, 0.055, 0.51, 0.055).rotation.x = 0.4
  } else if (id === 80 || id === 149) {
    ball(g, gold, 0, 0.155, 0, 0.31, 0.18, 0.17)
    ball(g, gold, 0.11, 0.25, 0, 0.15)
    for (let j of [-1, 1]) {
      ball(g, black, 0.14, 0.271, j * 0.062, 0.028)
      ball(g, gold, -0.02, 0.18, j * 0.084, 0.21, 0.085, 0.05)
    }
    box(g, gold, -0.17, 0.17, 0, 0.2, 0.03, 0.11).rotation.z = -0.4
    box(g, gold, 0.21, 0.24, 0, 0.09, 0.04, 0.053)
    pole(g, iron, 0, 0.06, 0, 0.03, 0.12)
  } else if ([83, 168].includes(id)) {
    const m = id === 168 ? fire : gold
    pole(g, m, 0, 0.05, 0, 0.34, 0.056)
    ball(g, m, 0, 0.127, 0, 0.29, 0.29, 0.29)
    pole(g, wood, 0, 0.33, 0, 0.07, 0.24)
  } else if (id === 92) {
    box(g, gold, 0, 0.38, 0, 0.94, 0.76, 0.055)
    box(g, mat(0x778894), 0, 0.38, 0.04, 0.83, 0.65, 0.03)
    ball(g, paper, 0.15, 0.5, 0.065, 0.18, 0.18, 0.01)
    for (let i = 0; i < 4; i++)
      box(g, mat(0x183e39), i * 0.16 - 0.28, 0.29, 0.07, 0.14, 0.23, 0.02).rotation.z = 0.45
    box(g, green, 0, 0.16, 0.08, 0.84, 0.21, 0.03)
  } else if (id === 97) {
    ball(g, wood, 0, 0.18, 0, 0.46, 0.38, 0.39)
    pole(g, wood, 0, 0.35, 0, 0.26, 0.08)
    for (let i = 0; i < 7; i++)
      pole(g, gold, 0.082 * Math.sin(i), 0.393 + 0.012 * (i % 3), 0.074 * Math.cos(i), 0.107, 0.014)
  } else if (id === 109 || id === 114 || id === 236) {
    const pump = id === 109
    pole(g, steel, 0, 0.28, 0, pump ? 0.11 : 0.04, 0.53)
    if (pump) {
      box(g, iron, 0, 0.04, 0, 0.36, 0.06, 0.18)
      box(g, wood, 0, 0.59, 0, 0.34, 0.054, 0.05)
    }
    if (id === 114) pole(g, red, 0, 0.49, 0, 0.072, 0.25)
    if (id === 236)
      for (const i of [-1, 1]) box(g, steel, 0.046 * i, 0.56, 0, 0.042, 0.14, 0.06).rotation.z = -0.37 * i
  } else if (id === 119 || id === 192) {
    const m = id === 119 ? green : gem
    const stone = mesh(g, rock, m, 0, 0.193, 0, 0.44, 0.41, 0.44)
    stone.rotation.z = 0.57
    pole(g, m, 0, 0.31, 0, 0.34, 0.05)
  } else if (id === 126) {
    ball(g, green, 0, 0.09, 0, 0.24, 0.18, 0.34)
    ball(g, blue, 0, 0.075, 0.17, 0.13)
    box(g, gold, 0, 0.17, 0, 0.012, 0.02, 0.24)
    for (const side of [-1, 1])
      for (let i = -1; i <= 1; i++)
        box(g, gold, 0.118 * side, 0.056, i * 0.1, 0.146, 0.023, 0.022).rotation.y = i * side * 0.27
  } else if (id === 133) {
    ball(g, gold, 0, 0.18, 0, 0.34)
    pole(g, gold, 0, 0.37, 0, 0.077, 0.074)
    ring(ruby, 0, 0.17, 0, 0.163)
  } else if (id === 140) {
    ball(g, gem, 0, 0.23, 0, 0.37, 0.36, 0.35)
    box(g, gem, 0, 0.097, 0.095, 0.26, 0.16, 0.17)
    for (let x of [-1, 1]) ball(g, black, x * 0.082, 0.2, 0.147, 0.093)
    for (let i = -2; i <= 2; i++) box(g, black, 0.043 * i, 0.065, 0.184, 0.008, 0.069, 0.007)
  } else if (id === 154) {
    ball(g, iron, 0, 0.22, 0, 0.59, 0.44, 0.59)
    ring(gold, 0, 0.38, 0, 0.251)
    for (let i = 0; i < 18; i++)
      pole(g, gold, Math.sin(i) * 0.17, 0.4 + (i % 4) * 0.02, Math.cos(i) * 0.17, 0.126, 0.024)
  } else if (id === 179 || id === 229) {
    const m = id === 179 ? gold : wood
    box(g, m, 0, 0.18, 0, 0.88, 0.36, 0.45)
    const lid = group(g, 0, 0.36, -0.22)
    lid.rotation.x = o.open ? -1.31 : 0
    box(lid, m, 0, 0.04, 0.22, 0.9, 0.12, 0.46)
    for (let x of [-0.3, 0.3]) box(g, gold, x, 0.19, 0.01, 0.06, 0.38, 0.48)
    box(g, black, 0, 0.28, 0.239, 0.09, 0.1, 0.016)
    if (id === 229) for (let i = 0; i < 8; i++) ball(g, glitter[i % 4], -0.365 + i * 0.1, 0.53, 0, 0.082)
  } else if (id === 185) {
    ball(g, red, 0, 0.24, 0, 0.36, 0.52, 0.36)
    pole(g, paper, 0, 0.23, 0, 0.372, 0.096)
  } else if (id === 201) {
    box(g, steel, 0, 0.1, 0, 0.48, 0.17, 0.26)
    box(g, steel, 0, 0.19, 0, 0.4, 0.04, 0.21)
  } else if (id === 204) {
    pole(g, gold, 0, 0.29, 0, 0.055, 0.62)
    for (let i = 0; i < 7; i++)
      ball(
        g,
        [ruby, mat(0xff7620), gold, green, blue, mat(0x46267c), mat(0xb05aaf)][i],
        0.12 * Math.cos(i * 0.5236),
        0.595 + 0.12 * Math.sin(i * 0.5236),
        0,
        0.072,
      )
  } else if (id === 207) {
    box(g, iron, 0, 0.67, 0, 1.4, 1.35, 1)
    box(g, black, 0, 1.36, 0, 1.24, 0.04, 0.85)
    box(g, steel, 0, o.open ? 1.88 : 1.42, o.open ? -0.48 : 0, 1.4, 0.1, 1).rotation.x = o.open ? -1.57 : 0
    for (let i = -2; i <= 2; i++) box(g, black, i * 0.23, 0.61, 0.508, 0.1, 0.9, 0.04)
  } else if (id === 208 || id === 219) {
    if (id === 208) {
      ball(g, mat(0xbd6828), 0, 0.17, 0, 2.6, 0.58, 1.56)
      ball(g, black, 0, 0.36, 0, 2.14, 0.34, 1.19)
    } else
      for (let j = 0; j < 4; j++) box(g, mat(0xcd8341), 0, j * 0.05, 0, 0.85, 0.05, 0.68).rotation.y = j * 0.1
  } else if (id === 214) {
    ring(gold, 0, 0.06, 0, 0.19)
    for (let j = 0; j < 10; j++)
      ball(g, blue, 0.19 * Math.cos(j * 0.628), 0.09, 0.19 * Math.sin(j * 0.628), 0.055)
  } else if (id === 242) {
    pole(g, steel, 0, 0.035, 0, 0.26, 0.07)
    pole(g, steel, 0, 0.17, 0, 0.05, 0.27)
    ball(g, steel, 0, 0.36, 0, 0.32, 0.28, 0.32)
    ring(gold, 0, 0.45, 0, 0.15)
  } else if (id === 146) {
    pole(g, gold, 0, 0.07, 0, 0.3, 0.13)
    pole(g, mat(o.lit ? 0xffd678 : 0xcab88b, '', 1, o.lit), 0, 0.27, 0, 0.22, 0.31)
    pole(g, gold, 0, 0.46, 0, 0.3, 0.085)
    for (let i of [-1, 1]) {
      pole(g, gold, 0.13 * i, 0.34, 0, 0.025, 0.55)
    }
    box(g, gold, 0, 0.61, 0, 0.27, 0.024, 0.025)
  } else if ([227, 165, 232, 246].includes(id)) {
    if (id === 227 && s.here === 75) g.rotation.z = -1.57
    else {
      g.rotation.x = -1.53
      g.scale.setScalar(0.61)
    }
    box(g, steel, 0, 0.21, 0, 0.1, 1.28, 0.05)
    box(g, gold, 0, -0.44, 0, 0.45, 0.07, 0.08)
    pole(g, wood, 0, -0.63, 0, 0.075, 0.35)
    ball(g, gold, 0, -0.82, 0, 0.13)
  } else if (id === 99) {
    box(g, mat(0xb08b53), 0, 0.22, 0, 0.45, 0.44, 0.28)
    box(g, wood, 0, 0.46, 0, 0.5, 0.07, 0.29)
  } else if (id === 138) {
    const glass = mat(0x406049)
    pole(g, glass, 0, 0.17, 0, 0.19, 0.34)
    ball(g, glass, 0, 0.33, 0, 0.19)
    pole(g, glass, 0, 0.44, 0, 0.08, 0.25)
  } else if ([29, 157].includes(id)) {
    if (id === 29) {
      const grate = group(g, 0, 0.041, -0.77)
      grate.userData = { hinge: 'x', angle: -1.68 }
      grate.rotation.x = o.open ? -1.68 : 0
      box(g, s.here === 216 && o.open ? mat(0xffde98, '', 1, true) : black, 0, 0, 0, 1.57, 0.045, 1.57)
      for (let i = -5; i <= 5; i++) box(grate, iron, i * 0.15, 0.04, 0.77, 0.061, 0.087, 1.58)
      for (let z of [0, 0.77, 1.54]) box(grate, iron, 0, 0.048, z, 1.59, 0.092, 0.079)
    } else {
      for (let i = 0; i < 78; i++) {
        const x = k.random() * 2.19 - 1.095,
          z = k.random() * 1.92 - 0.96
        const hue = [0x9c4724, 0x774e23, 0xb5932b, 0x684829, 0x584f1c][i % 5]
        const leaf = mesh(
          g,
          rock,
          mat(hue),
          x,
          0.15 * (1.46 - Math.hypot(x, z)) + k.random() * 0.072,
          z,
          0.52,
          0.066,
          0.34,
        )
        leaf.rotation.set(k.random() * 0.17, k.random() * 6, k.random() * 0.38)
      }
    }
  } else if ([183, 234].includes(id)) {
    box(g, gold, 0, 0, 0, 2.65, 3, 0.15)
    box(g, steel, 0, 0, 0.1, 2.4, 2.8, 0.1)
  } else if (id === 58) {
    for (let i = 0; i < 12; i++)
      pole(g, mat(0xb99669), Math.sin(i * 0.524) * 0.22, 0.04, Math.cos(i * 0.524) * 0.22, 0.13, 0.08)
  } else if ([105, 115].includes(id)) {
    ball(g, gold, 0, 0.224, 0, 0.283, 0.418, 0.29)
    ring(gold, 0, 0.205, 0, 0.146, 18)
    for (let i = 0; i < 9; i++)
      ball(g, glitter[i % 4], 0.14 * Math.sin(i * 0.698), 0.21, 0.141 * Math.cos(i * 0.698), 0.051)
    if (id === 115) box(g, black, 0, 0.24, 0.14, 0.02, 0.231, 0.009).rotation.z = 0.407
  } else if (o.read || id === 92) box(g, paper, 0, 0.02, 0, 0.42, 0.04, 0.53)
  else if (o.container) box(g, wood, 0, 0.25, 0, 0.58, 0.5, 0.55)
  else if ([105, 115].includes(id)) ball(g, gold, 0, 0.2, 0, 0.29, 0.4, 0.29)
  else
    mesh(g, rock, mat(id === 119 ? 0x32b481 : id === 192 ? 0xaee1ed : 0xbf8739), 0, 0.21, 0, 0.38, 0.46, 0.38)
  return !fixed
}
