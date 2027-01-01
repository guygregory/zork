import { perches } from './effects'
import { packet } from './packet'
import { nailed } from './threshold'
import { grate, leaves } from './grating'
import { dinghy, bundle, buoy } from './raft'
import { hatch } from './hatch'
import { wealth } from './mint'
import { egg, nest, bauble, canary } from './clockwork'
import { tool } from './implements'
import { elvish, stiletto, knife } from './armory'
import { bottle, sandwich, garlic } from './provisions'
import { manuscript } from './parchment'
import { stone as gemstone, bracelet, scarab, trident } from './jewels'
import { vampire } from './roost'
import { spoil } from './haulage'
import { manual } from './museum'
import { tex } from './library'
import { treasure, ivoryTorch } from './reliquary'
import { button, toolChests } from './station'
import { literature } from './print'
import { weapon } from './wardrobe'
import { skeleton, skull } from './necropolis'
import { mailbox } from './postbox'
import * as T from 'three'
import { worktable } from './scullery'
import { persian, displayCase } from './residence'
import { turn, hoop, bend } from './craft'
import { actor } from './actors'
import type { Item, State } from './world'
// Coordinates are relative to each room. IDs are the Release 119 object numbers.
export function model(k: any, o: Item, s: State, loose: number) {
  const { scene, mat, mesh, box, group, block, orb, rock, orbiting } = k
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
    paper = mat(0xf2d9a5)
  const container = k.inspecting
    ? undefined
    : o.parent === 99
      ? scene.userData.packet
      : o.parent === 208
        ? scene.userData.raft
        : o.parent === 185
          ? scene.userData.buoy
          : o.parent === 108
            ? scene.userData.basket
            : o.parent === 207
              ? scene.userData.drum
              : undefined
  const obj = (x: number, y: number, z: number) => group(container || scene, x, y, z, id)
  const ball = (g: any, m: any, x: number, y: number, z: number, w: number, h = w, d = w) =>
    mesh(g, orb, m, x, y, z, w, h, d)
  if (!k.inspecting) {
    if (
      [131, 113, 190, 183, 234, 71, 84, 35, 79, 108, 203, 101, 207].includes(id) ||
      (id === 57 && s.here === 11) ||
      (id === 58 && [11, 18].includes(s.here) && s.ropeTied)
    )
      return false
    if (id === 208 && scene.userData.raft) return false
    if ([9, 200, 210].includes(id)) return false
    if ([63, 151, 212, 225].includes(id)) {
      button(k, s, id)
      return false
    }
    if (id === 237) {
      toolChests(k)
      return false
    }
    if (id === 49) return false
  }
  if (id === 230) {
    mailbox(
      k,
      o.open,
      s.visible.some((i) => i.id === 76 && i.parent === 230),
    )
    return false
  }
  if (id === 76 && o.parent === 230 && !k.inspecting) return false
  if (id === 243) return false
  if (id === 169 || id === 250) {
    const g = obj(0, 0, -1.8)
    worktable(k, g)
    block(0, -1.8, 3.4, 1.5)
    return false
  }
  if (id === 197) {
    const g = obj(0, 0, -4.75)
    displayCase(k, g, o.open)
    block(0, -4.75, 3, 1)
    return false
  }
  if (id === 55) {
    const g = obj(has(240) ? -3.1 : 0, 0.025, -0.12)
    persian(k, g)
    return false
  }
  if (id === 240) {
    const g = s.here === 33 ? obj(2.201, 4.014, -2.74) : obj(0, 0, 0)
    hatch(k, g, s.here === 33 ? 'cellar' : 'living room', o.open)
    return false
  }
  if (id === 100 && s.breach) return false
  if (id === 100) {
    const door = obj(-5.42, 1.5, 0)
    door.rotation.y = Math.PI * 0.5
    nailed(k, door)
    return false
  }
  if (id === 190) {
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
    99: [-0.65, 0.893, -1.6],
    138: [0.65, 0.893, -1.6],
    146: [0.95, 2.22, -4.6],
    227: [0, 2.9, -5.34],
    58: [0.74, 0.903, -1.7],
    165: [-0.73, 0.925, -1.56],
    29: [0, 0.083, -1],
    157: has(29) && s.here === 160 ? [1.966, 0.018, -1.724] : [0, 0.018, -1],
  }
  let fixed: number[] | undefined = places[id]
  if (
    ((id === 146 || id === 227) && s.here !== 75) ||
    (id === 58 && s.here !== 187) ||
    (id === 165 && s.here !== 187) ||
    ([99, 138].includes(id) && (s.here !== 27 || o.parent !== 169))
  )
    fixed = undefined
  if (id === 133 && o.parent === s.here && !k.inspecting) fixed = perches[s.here]?.grass
  if (s.here === 155 && id === 132) fixed = [1.743, 0, 0.361]
  if (s.here === 5 && id === 135) fixed = [-0.29, 0.62, -1.865]
  if (s.here === 5 && o.parent === 135) fixed = [-0.29, 0.684, -1.865]
  if (o.parent === 79) fixed = [0, 1.176, 0]
  if (o.parent === 35 || (id === 26 && o.parent === 129)) fixed = [0, 1.236, 2.534]
  if (s.here === 2 && id === 83) fixed = [-1.812, 0.876, -1.283]
  if (s.here === 82 && id === 242) fixed = [1.269, 1.057, -2.602]
  if (container)
    fixed =
      o.parent === 207
        ? [0, 0.013, 0]
        : id === 12
          ? [-0.196, 0.097, -0.127]
          : id === 114
            ? [0.226, 0.276, 0.104]
            : [0.038, 0.109, 0.186]
  if (container && o.parent === 208) fixed = id === 180 ? [0.081, 0.449, -0.798] : [0.164, 0.251, -0.163]
  if (container && o.parent === 185) fixed = [0, 0.459, 0]
  if (s.here === 182 && id === 185) fixed = scene.userData.buoyAt
  if (s.here === 111 && [68, 219].includes(id)) fixed = scene.userData.folded || [-1, 0, -0.77]
  if (s.here === 95 && id === 229) fixed = scene.userData.trunk
  if (s.here === 191 && id === 109) fixed = scene.userData.pump
  if (s.here === 30 && id === 132) fixed = scene.userData.shovel
  if (s.here === 125 && id === 154) fixed = scene.userData.gold
  if (s.here === 241 && id === 179) fixed = [0, 0.796, -1.043]
  if (s.here === 220 && id === 41) fixed = [0.413, 1.967, -5.721]
  if (s.here === 122 && id === 92) fixed = [5.634, 1.524, 0]
  if (s.here === 120 && [17, 215].includes(id))
    fixed = [id === 17 ? -2.166 : -2.89, 1.208, id === 17 ? -1.201 : -1.307]
  if (s.here === 224 && [114, 195, 236].includes(id))
    fixed = [id === 114 ? -2.568 : id === 236 ? -1.739 : -3.048, 0.91, -2.398]
  if (s.here === 4 && id === 23) fixed = [-1.82, 0.388, -2.05]
  if (s.here === 13 && id === 140) fixed = [1.391, 0.611, -2.392]
  if (s.here === 218) {
    const remains: Record<number, number[]> = {
      206: [-1.048, 0.004, 0.096],
      91: [-1.969, 0, 0.814],
      96: [-0.077, 0, 0.534],
      97: [-0.442, 0, 0.312],
      232: [0.379, 0, -0.441],
    }
    if (remains[id]) fixed = remains[id]
  }
  if (s.here === 156 && id === 60) fixed = [0.483, 0.007, 1.475]
  if (s.here === 46 && id === 214) fixed = [-1.488, 0.049, -0.951]
  if (s.here === 8 && id === 181) fixed = [-0.673, 0.04, -0.433]
  if (s.here === 235 && id === 70) fixed = [-1.872, 3.549, -2.222]
  if (s.here === 235 && id === 10) fixed = [-1.467, 0.822, -1.604]
  if (s.here === 155 && id === 126) fixed = scene.userData.scarab
  if (s.here === 205 && id === 201) fixed = [-1.723, 0.031, -0.93]
  if (id === 157 && s.here !== 160) fixed = s.here === 216 ? [0.387, 0.015, -0.028] : undefined
  if (s.here === 216 && id === 29) fixed = [0, 4.072, -0.51]
  if (s.here === 82) {
    const haul: Record<number, number[]> = {
      10: [-1.434, 0, -0.586],
      214: [0.623, 0, -0.594],
      229: [-0.676, 0, -2.154],
      246: [0.934, 0, 0.083],
    }
    if (haul[id]) fixed = haul[id]
    if ([105, 115, 80, 149].includes(id)) fixed = [-0.107, 0, -1.084]
  }
  if (o.parent === 197) {
    fixed = [0, 0, 0]
  } else if (!k.inspecting && o.parent === 138) return false
  else if (container && o.parent === 99) fixed = [0, 0, 0]
  const a = ((loose % 5) - 2) * 0.58,
    r = 2.9 + Math.floor(loose / 5)
  const [x, y, z] = fixed || [Math.sin(a) * r, 0.09, -Math.cos(a) * r]
  const g = obj(x, y, z)
  if (!k.inspecting && !container && fixed && ![29, 157, 185, 208, 227].includes(id) && s.here !== 5)
    g.userData.contactCaster = true
  if (s.here === 122 && id === 92) {
    g.scale.set(3.139, 3.099, 1)
    g.rotation.y = -Math.PI * 0.5
  }
  if (!k.inspecting && [105, 115].includes(o.parent) && [80, 149].includes(id)) {
    const shell = scene.userData.egg
    if (shell) {
      shell.add(g)
      g.position.set(0.016, 0.153, 0)
      g.scale.setScalar(0.439)
    }
  }
  if (id === 179) scene.userData.coffin = g
  if (o.parent === 179 && !k.inspecting && scene.userData.coffin) {
    scene.userData.coffin.add(g)
    g.position.set(-0.366, 0.25, 0)
    g.rotation.z = -Math.PI * 0.5
  }
  if (!k.inspecting && o.parent === 197) {
    const contents = s.visible.filter((item) => item.parent === 197)
    const cols = Math.max(5, Math.ceil(contents.length / 4))
    const n = contents.indexOf(o)
    g.userData.shelf = { col: n % cols, row: Math.floor(n / cols), cols }
    if ([23, 204].includes(id)) g.rotation.z = -1.027
    if (id === 24) g.rotation.set(1.379, -0.139, 0.03, 'YXZ')
    if ([126, 201, 214].includes(id)) g.rotation.x = 0.702
  } else if (
    !k.inspecting &&
    (!fixed || (s.here === 218 && id !== 206) || (s.here === 82 && [10, 214, 246, 229].includes(id)))
  ) {
    g.userData.onFloor = true
  }
  if (container) {
    if (o.parent === 185) g.scale.setScalar(0.43)
    if (o.parent === 208 && id === 180) g.rotation.y = -0.156
    if (id === 12) g.rotation.z = 0.168
    if (id === 114) g.rotation.z = 1.176
    g.userData.transient = true
  }
  if (container && o.parent === 99) {
    if (id === 14 || id === 217) {
      packFood(k, g, id, s)
      return false
    }
    // The player can also put other small objects into the sack.
    g.userData.packetSlot = s.visible.filter((item) => item.parent === 99).indexOf(o)
  }
  if (o.parent === 35 && id === 196) g.rotation.y = Math.PI
  if (treasure(k, g, o, !!k.inspecting) || tool(k, g, o, !!k.inspecting) || wealth(k, g, o)) return !fixed
  if (id === 14 || id === 217) {
    if (id === 14) sandwich(k, g)
    else garlic(k, g)
    return !fixed
  }
  if (id === 76 || id === 24 || id === 180) {
    manuscript(k, g, id)
    return !fixed
  }
  if (id === 138 || id === 186) {
    bottle(k, g, o.open, id === 186 || has(186) || s.inventory.some((t) => t.id === 186), id === 186)
    return !fixed
  }
  if (id === 60 || id === 142) {
    spoil(k, g, 36, 0.207, 0, 0.018, 0, 0.428)
    mesh(g, rock, mat(id === 60 ? 0x302e32 : 0x524e45, 'dark_rock_02'), 0, 0.058, 0, 0.372, 0.176, 0.267)
    return !fixed
  }
  if (id === 36) {
    const axe = weapon(k, g, 0)
    if (s.here === 127 && o.parent === s.here && !k.inspecting) {
      // Match the grip origin and scale in the troll's right hand. Let
      // placeLoot settle the same forged head on the rock beside him.
      axe.position.set(0, 0, 0)
      axe.rotation.set(0, 0, 0)
      g.scale.setScalar(1.19)
      g.position.set(1.464, 0, -0.522)
      g.rotation.set(-Math.PI * 0.5, 0, -0.843)
    } else if (!k.inspecting) axe.rotation.set(-Math.PI * 0.5, 0.1, 0.437)
    g.position.y = 0.093
    return !fixed
  }
  if (id === 70) {
    vampire(k, g)
    return !fixed
  }
  if (id === 135) {
    nest(k, g)
    scene.userData.nest = g
    return !fixed
  }
  if (id === 105 || id === 115) {
    egg(k, g, o.open, id === 115)
    scene.userData.egg = g
    if (!k.inspecting && o.parent === 135 && scene.userData.nest) {
      scene.userData.nest.add(g)
      g.position.set(0, 0.061, 0)
    }
    return !fixed
  }
  if (id === 206) {
    skeleton(k, g)
    g.rotation.y = 0.64
    return !fixed
  }
  if (id === 114 || id === 236) {
    k.place(
      g,
      id === 114 ? 'flathead_screwdriver' : 'adjustable_wrench',
      0,
      0,
      0,
      id === 114 ? 0.472 : 0.544,
      id === 114 ? -0.488 : 0.418,
      'max',
    )
    return !fixed
  }
  if (id === 17 || id === 215) {
    literature(k, g, id)
    return !fixed
  }
  if (id === 41) {
    manual(k, g)
    g.rotation.z = -0.126
    return !fixed
  }
  if (id === 10) {
    const jade = mat(0x24865e, 'worn_plaster_wall').clone()
    jade.roughness = 0.201
    jade.metalness = 0.156
    jade.normalScale.setScalar(0.043)
    jade.emissive.setHex(0x022815)
    k.place(g, 'horse_statue_01', 0, 0.047, 0, 0.432, 0.149, 'max', -1, jade)
    turn(
      g,
      jade,
      0,
      0,
      0,
      [
        [0, 0.001],
        [0.185, 0.001],
        [0.185, 0.019],
        [0.17, 0.026],
        [0.169, 0.037],
        [0.189, 0.044],
        [0.181, 0.052],
        [0, 0.052],
      ],
      32,
    ).scale.z = 0.743
    hoop(g, gold, 0, 0.022, 0, 0.177, 0.005, 36).rotation.x = Math.PI * 0.5
    g.children.at(-1).scale.y = 0.743
    g.rotation.y = 0.302
  } else if (id === 12) {
    ivoryTorch(k, g)
  } else if (id === 23) {
    trident(k, g)
  } else if (id === 80 || id === 149) {
    canary(k, g, id === 149)
  } else if (id === 92) {
    const masterpiece = new T.MeshStandardMaterial({
      map: tex('aragain'),
      color: 0xfff5ed,
      roughness: 0.589,
      normalMap: tex('hessian_380.nr', 4),
      normalScale: new T.Vector2(0.162, 0.148),
    })
    mesh(g, new T.PlaneGeometry(), masterpiece, 0, 0.38, -0.008, 0.982, 0.745, 1)
    box(g, wood, 0, 0.38, -0.032, 0.971, 0.738, 0.032)
    k.place(g, 'fancy_picture_frame_01', 0, -0.028, 0, 1.071, 0, 'x', 0)
    for (const d of [-1, 1]) {
      box(g, gold, 0, 0.38 + d * 0.383, 0.005, 1.026, 0.008, 0.039)
      box(g, gold, d * 0.515, 0.38, 0.015, 0.011, 0.796, 0.031)
    }
  } else if (id === 119 || id === 192) {
    gemstone(k, g, id === 119)
  } else if (id === 126) {
    scarab(k, g)
  } else if (id === 133) {
    bauble(k, g)
  } else if (id === 140) {
    skull(k, g, 0, 0, 0, 1.941, true).rotation.y = -0.576
  } else if (id === 185) {
    buoy(k, g, o.open)
    scene.userData.buoy = g
    if (!k.inspecting && s.here === 182) {
      g.userData.float = -0.163
      g.userData.swell = scene.userData.flotation?.(g.position.x, g.position.z, 0, 0.419, 0.419)
      orbiting.push(g)
    }
  } else if (id === 208) dinghy(k, g)
  else if (id === 219 || id === 68) bundle(k, g, id === 68)
  else if (id === 214) {
    bracelet(k, g)
  } else if ([227, 165, 232, 246].includes(id)) {
    if (!k.inspecting) {
      if (id === 227 && s.here === 75 && o.parent === 75) g.rotation.z = -1.57
      else {
        g.rotation.set(-Math.PI * 0.5, 0.316, -0.026, 'YXZ')
        if (!fixed) g.position.y = 0.066
      }
    }
    if (id === 227) elvish(k, g, s.swordGlow)
    else if (id === 246) stiletto(k, g)
    else knife(k, g, id === 232)
  } else if (id === 99) {
    packet(k, g, o.open)
    if (k.inspecting && o.open) {
      for (const food of [...s.visible, ...s.inventory].filter((other) => other.parent === 99)) {
        if (food.id !== 14 && food.id !== 217) continue
        const inside = k.group(g)
        packFood(k, inside, food.id, s)
      }
    }
  } else if (id === 29) {
    grate(k, g, s, o.open)
  } else if (id === 157) {
    leaves(k, g)
  } else if (o.read || id === 92) box(g, paper, 0, 0.02, 0, 0.42, 0.04, 0.53)
  else if (o.container) box(g, wood, 0, 0.25, 0, 0.58, 0.5, 0.55)
  else
    mesh(g, rock, mat(id === 119 ? 0x32b481 : id === 192 ? 0xaee1ed : 0xbf8739), 0, 0.21, 0, 0.38, 0.46, 0.38)
  return !fixed
}

function packFood(k: Parameters<typeof sandwich>[0], g: T.Group, id: number, s: State) {
  const hasLunch = s.visible.concat(s.inventory).some((o) => o.parent === 99 && o.id === 14)
  if (id === 14) {
    g.position.set(0.003, 0.014, 0.004)
    g.scale.setScalar(0.846)
    sandwich(k, g)
  } else {
    g.position.set(0.038, hasLunch ? 0.113 : 0.011, -0.023)
    g.rotation.y = 0.169
    garlic(k, g)
  }
}

// Fit each model after its mesh has loaded. Use the real silhouette of the
// open lid, blade or gemstones, including any contents inside the container.
export function placeLoot(scene: T.Scene) {
  const bounds = new T.Box3(),
    size = new T.Vector3()
  const bag = scene.userData.packet
  if (bag) {
    bag.updateWorldMatrix(true, true)
    const local = bag.matrixWorld.clone().invert()
    for (const g of bag.children) {
      const slot = g.userData.packetSlot
      if (slot === undefined) continue
      bounds.setFromObject(g, true)
      if (bounds.isEmpty()) continue
      bounds.applyMatrix4(local)
      bounds.getSize(size)
      const scale = Math.min(1, 0.227 / size.x, 0.179 / size.y, 0.173 / size.z)
      g.scale.multiplyScalar(scale)
      g.position.sub(bounds.getCenter(new T.Vector3()).multiplyScalar(scale))
      g.position.y += 0.011 + 0.5 * size.y * scale + 0.033 * Math.min(4, slot)
    }
  }
  scene.traverse((g) => {
    const shelf = g.userData.shelf
    if ((!shelf && !g.userData.onFloor) || g.parent !== scene) return
    bounds.setFromObject(g, true)
    if (bounds.isEmpty()) return
    if (shelf) {
      const { col, row, cols } = shelf
      const width = 2.772 / cols
      bounds.getSize(size)
      const scale = Math.min(1.412, (width - 0.039) / size.x, 0.332 / size.y, 0.688 / size.z)
      const x = (col + 0.5 - cols * 0.5) * width
      g.scale.multiplyScalar(scale)
      g.traverse((n) => {
        if (n instanceof T.PointLight) n.intensity *= scale * scale
      })
      g.position.set(
        x - scale * (bounds.min.x + bounds.max.x) * 0.5,
        0.211 + 0.479 * row - scale * bounds.min.y,
        -4.343 - scale * bounds.max.z,
      )
    } else {
      const { x, z } = g.position
      g.position.y += (scene.userData.ground?.(x, z) ?? 0) + 0.009 - bounds.min.y
    }
  })
}
