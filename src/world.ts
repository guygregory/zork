import { footfall } from './sound'
import { surface } from './water'
import { landmarks } from './landmarks'
import { indirect } from './lighting'
import * as T from 'three'
import { model } from './props'
export type Item = {
  id: number
  name: string
  parent: number
  hidden: boolean
  open: boolean
  take: boolean
  lit: boolean
  container: boolean
  read: boolean
}
export type State = {
  here: number
  name: string
  visible: Item[]
  inventory: Item[]
  exits: { dir: string; to: number }[]
  moves: number
  score: number
  dark: boolean
  boat: boolean
  quit: boolean
  lowTide: boolean
  breach: boolean
  won: boolean
  rainbow: boolean
}
export const outdoor = (s: State) =>
  /House|Forest|Tree|Clearing|Canyon (View|Bottom)|Rocky Ledge|Shore|Beach|Falls|Rainbow|River|Stone Barrow|Dam Base|Mountain/.test(
    s.name,
  )
const house = (s: State) => [64, 137, 209, 85].includes(s.here)
const paths = ['north', 'ne', 'east', 'se', 'south', 'sw', 'west', 'nw']
const vec = T.Vector3,
  pi = Math.PI
const colors = { brass: 0xbf8739, iron: 0x292925, white: 0xe5ddc4, wood: 0x664326 }
let dirty = true
const loader = new T.TextureLoader()
const maps = new Map<string, T.Texture>()
function tex(name: string, repeat = 1) {
  const k = name + repeat
  if (!maps.has(k)) {
    const t = loader.load('./materials/' + name + '.webp', () => (dirty = true))
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.setScalar(repeat)
    t.anisotropy = 2
    maps.set(k, t)
  }
  return maps.get(k)!
}
export function world(host: HTMLElement, select: (id: number | string) => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  host.append(renderer.domElement)
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const camera = new T.PerspectiveCamera(65, 1, 0.035, 180)
  const resize = () => {
    dirty = true
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(innerWidth, innerHeight)
  }
  const quality = (n: number) => {
    renderer.setPixelRatio(Math.min(n, devicePixelRatio, software ? 0.65 : 2))
    resize()
  }
  quality(1.25)
  window.addEventListener('resize', resize)
  let transitions: ((t: number) => boolean)[] = [],
    handheld: T.Group | null = null
  let scene = new T.Scene(),
    state: State,
    focus: number | string = 0,
    seed = 1,
    active = false,
    phase = 0,
    bob = 0
  let lamp: T.PointLight,
    water: T.Mesh | null,
    particles: T.Points,
    orbiting: T.Group[] = []
  let hits: T.Object3D[] = [],
    blocks: number[][] = [],
    mats = new Map<string, T.Material>(),
    portals: { x: number; z: number; dir: string }[] = []
  const ray = new T.Raycaster(),
    keys = new Set<string>()
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const unitBox = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 24),
    orb = new T.SphereGeometry(0.5, 16, 12),
    rock = new T.DodecahedronGeometry(0.5, 0),
    sheet = new T.PlaneGeometry()
  function mat(color: number | string, name = '', rep = 1, glow = false) {
    const k = [color, name, rep, glow].join('/')
    if (!mats.has(k))
      mats.set(
        k,
        glow
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({
              color,
              roughness: color === colors.brass ? 0.32 : 0.83,
              metalness: color === colors.brass ? 0.55 : 0.05,
              map: name ? tex(name, rep) : null,
            }),
      )
    return mats.get(k)!
  }
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const o = new T.Mesh(geo, m)
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    parent.add(o)
    return o
  }
  function box(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    return mesh(p, unitBox, m, x, y, z, w, h, d)
  }
  function group(p: T.Object3D, x = 0, y = 0, z = 0, id: number | string = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    p.add(g)
    if (id) {
      g.userData.id = id
      hits.push(g)
    }
    return g
  }
  function block(x: number, z: number, w: number, d: number) {
    blocks.push([x - w / 2 - 0.24, x + w / 2 + 0.24, z - d / 2 - 0.24, z + d / 2 + 0.24])
  }
  function field() {
    const sky = tex('sky')
    sky.mapping = T.EquirectangularReflectionMapping
    scene.background = sky
    scene.backgroundRotation.y = 2.2
    scene.backgroundIntensity = 1.25
    scene.fog = new T.FogExp2(0xb5b9a4, 0.035)
    box(scene, mat(0xb8bc8f, 'grass_ground', 20), 0, -0.105, 0, 96, 0.2, 96)
    const path = new T.PlaneGeometry(2.4, 24, 9, 45)
    const coords = path.getAttribute('position')
    for (let i = 0; i < coords.count; i++) {
      const x = coords.getX(i),
        y = coords.getY(i)
      coords.setX(i, x + 0.37 * Math.sin(-y) + random() * 0.26)
      coords.setZ(i, 0.018 - random() * 0.032 * Math.abs(x))
    }
    const lane = mesh(scene, path, mat(0x9e885c, 'grass_path_2', 4), 0, 0, 0, 1, 1, 1)
    lane.rotation.x = -pi / 2
    lane.castShadow = false
    const bark = mat(0x624635, 'weathered_planks'),
      stone = mat(0x948776, 'rocky_terrain_02')
    const foliage = [0, 1, 2].map(
      (i) =>
        new T.MeshBasicMaterial({
          map: tex('tree' + i),
          alphaTest: 0.36,
          side: T.DoubleSide,
          color: 0xc4c29b,
        }),
    )
    for (let i = 0; i < (software ? 58 : 125); i++) {
      const a = random() * pi * 2,
        r = 10 + random() * 32,
        x = r * Math.sin(a),
        z = r * Math.cos(a)
      const h = 7 + random() * 15,
        t = i % 3
      const o = mesh(scene, sheet, foliage[t], x, h * 0.47, z, h * 0.75, h, 1)
      o.rotation.y = a + pi
      o.castShadow = false
      if (i < 42) {
        const b = o.clone()
        b.rotation.y += pi / 2
        scene.add(b)
      }
    }
    for (let i = 0; i < 44; i++) {
      const a = random() * pi * 2,
        r = 7.5 + random() * 6,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r
      const o = mesh(scene, rock, stone, x, 0.07, z, 0.6 + random() * 2, 0.4 + random(), 1.5)
      o.rotation.y = a
      if (!house(state) && i % 5 === 0) mesh(scene, cyl, bark, x, 6, z, 0.6, 13, 0.6)
    }
    // Thousands of grass blades share a single draw call.
    const pos: number[] = [],
      col: number[] = [],
      c = new T.Color()
    for (let i = 0; i < (software ? 12000 : 29000); i++) {
      const x = random() * 23 - 11.5,
        z = random() * 22 - 11
      if (z < -1 && /Falls|River|Shore|Beach/.test(state.name)) continue
      if (Math.abs(x - 0.45 * Math.sin(z)) < 0.9 + random() * 0.6 || Math.abs(z) < 0.65 + random() * 0.6)
        continue
      const h = 0.11 + random() ** 2 * 0.5,
        w = 0.012 + random() * 0.025
      c.setHSL(0.18 + random() * 0.09, 0.36 + random() * 0.28, 0.16 + random() * 0.24)
      pos.push(x - w, 0, z, x + w, 0, z + 0.02, x + 0.12 * random(), h, z + 0.11)
      col.push(c.r * 0.23, c.g * 0.23, c.b * 0.23, c.r * 0.6, c.g * 0.6, c.b * 0.6, c.r, c.g, c.b * 0.7)
    }
    for (let i = 0; i < 740; i++) {
      const x = random() * 17 - 8.5,
        z = random() * 17 - 8.5
      if (z < -1 && /Falls|River|Shore|Beach/.test(state.name)) continue
      if (Math.abs(x - 0.45 * Math.sin(z)) < 1.6) continue
      const y = 0.19 + random() * 0.26
      pos.push(x - 0.04, y, z, x + 0.04, y, z, x, y - 0.066, z + 0.04)
      const b = random() > 0.55 ? 0.09 : 0.82
      col.push(1, 0.81, b, 1, 0.84, b, 0.7, 0.44, 0.05)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    const grass = new T.Mesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
    grass.receiveShadow = true
    scene.add(grass)
    if (house(state)) facade()
    if (state.here === 244) {
      for (let i = 0; i < 16; i++)
        mesh(scene, rock, stone, (i % 2 ? 1 : -1) * (1.8 + random() * 1.5), random() * 2, -4, 2, 2.8, 3)
      box(scene, stone, 0, 3, -4, 6, 1, 3)
    }
  }
  function facade() {
    const g = group(scene, 0, 0, -6.6, 65),
      paint = mat(0xffffff, 'distressed_painted_planks', 2),
      trim = mat(0xecdcc1),
      slate = mat(0x494b4a, 'stone_wall_02', 3),
      dark = mat(0x31271e, 'worn_planks'),
      glow = mat(0xffb554, '', 1, true)
    block(0, -10.6, 10, 8.6)
    ;(paint as T.MeshStandardMaterial).color.setRGB(3.7, 3.9, 4)
    ;(paint as T.MeshStandardMaterial).map!.rotation = Math.PI / 2
    box(g, paint, 0, 2.7, -4, 10, 5.4, 8)
    box(g, slate, 0, 0.16, -4, 10.2, 0.32, 8.2)
    for (let i = 0; i < 32; i++) box(g, trim, 0, 0.39 + i * 0.157, 0.018, 10, 0.026, 0.04)
    for (const x of [-4.94, 4.94]) box(g, trim, x, 2.8, 0.05, 0.14, 5.2, 0.16)
    for (let i = 0; i < 24; i++) box(g, paint, 0, 5.4 + 0.14 * i, -4, 10 - i * 0.405, 0.145, 8.02)
    for (const s of [-1, 1]) {
      const o = box(g, slate, 2.6 * s, 7, -4, 6.65, 0.19, 9)
      o.rotation.z = -s * 0.59
      const t = box(g, trim, 2.6 * s, 6.98, 0.51, 6.65, 0.22, 0.15)
      t.rotation.z = -s * 0.59
    }
    box(g, slate, 3.1, 7.3, -5, 0.88, 3.4, 0.9)
    box(g, dark, 3.1, 9, -5, 1, 0.15, 1.1)
    function windowAt(x: number, y: number, id = 0) {
      const win = group(g, x, y, 0.12, id),
        open = id && state.visible.find((o) => o.id === id)?.open
      box(win, y > 6 ? glow : mat(0x22292a), 0, 0, 0, 1.14, 1.45, 0.08)
      for (const s of [-1, 1]) {
        box(win, trim, s * 0.58, 0, 0.07, 0.12, 1.6, 0.14)
        box(win, trim, 0, 0.76 * s, 0.08, 1.36, 0.12, 0.2)
        box(win, dark, 0.79 * s, 0, 0.015, 0.27, 1.47, 0.07)
      }
      box(win, trim, 0, open ? 0.35 : 0, 0.055, 0.045, open ? 0.7 : 1.46, 0.08)
      if (!open) box(win, trim, 0, 0, 0.07, 1.15, 0.045, 0.09)
      if (!id && y < 3)
        for (let i = 0; i < 3; i++)
          box(win, dark, 0, -0.4 + i * 0.37, 0.2, 1.48, 0.22, 0.06).rotation.z = i * 0.13 - 0.15
    }
    for (const x of [-3.15, 3.15]) {
      windowAt(x, 1.65)
      windowAt(x, 4.15)
    }
    windowAt(0, 6.52)
    if (state.here === 85) windowAt(0, 1.35, 243)
    else if (state.here === 64) {
      const door = group(g, 0, 0, 0.14, 121)
      box(door, dark, 0, 1.36, 0, 1.65, 2.58, 0.12)
      for (const s of [-1, 1]) {
        box(door, trim, s * 0.87, 1.4, 0, 0.15, 2.8, 0.3)
        box(door, mat(0x885738), 0, 1.42, 0.16, 2.35, 0.24, 0.09).rotation.z = s * 0.63
        mesh(g, cyl, trim, s * 1.35, 1.65, 1.5, 0.17, 2.7, 0.17)
      }
      box(g, slate, 0, 3.08, 0.97, 3.45, 0.25, 2.2)
      for (let i = 0; i < 3; i++) box(g, dark, 0, 0.07 + i * 0.1, 1.1 - i * 0.25, 3.3, 0.14, 2.5 - i * 0.5)
    } else windowAt(0, 1.65)
  }
  function room() {
    const inside = [27, 75, 187].includes(state.here),
      mine = /Mine|Shaft|Timber|Ladder|Machine/.test(state.name)
    const wall = mat(
      inside ? 0xab987a : 0x847e74,
      inside ? 'weathered_planks' : mine ? 'worn_planks' : 'stone_wall_02',
      2,
    )
    const wood = mat(0x77523b, 'worn_planks'),
      floor = mat(0xbba588, inside ? 'wood_floor_deck' : 'rocky_terrain_02', 4)
    box(scene, floor, 0, -0.11, 0, 14, 0.22, 14)
    box(scene, wall, 0, 4.52, 0, 14, 0.25, 14)
    for (let n = 0; n < 4; n++) {
      const side = group(scene)
      side.rotation.y = (-n * pi) / 2
      const passage = state.exits.some((e) => e.dir === paths[n * 2])
      for (const s of [-1, 1]) box(side, wall, s * 3.65, 2.2, -6, 5.4, 4.5, 0.5)
      box(side, wall, 0, passage ? 3.67 : 2.2, -6, 2, passage ? 1.56 : 4.5, 0.5)
      if (passage) {
        box(side, mat(0x070807), 0, 1.5, -6.9, 2.7, 3, 0.1)
        for (const s of [-1, 1]) box(side, wall, s * 1.06, 1.5, -6.3, 0.2, 3, 1.25)
      }
      if (inside || mine) {
        for (const i of [-5.6, -2.95, -1, 1, 2.95]) box(side, wood, i, 2.2, -5.68, 0.2, 4.4, 0.18)
        for (const i of [0.16, 3, 4.2]) box(side, wood, 0, i, -5.64, 11.8, 0.19, 0.16)
        if (n < 2) for (let i = -5; i <= 5; i += 2) box(side, wood, i, 4.27, 0, 0.23, 0.24, 12)
      } else {
        for (let i = 0; i < 22; i++) {
          const x = (random() * 4.85 + 1.25) * (i % 2 ? 1 : -1)
          const b = mesh(
            side,
            rock,
            mat(0x837e75, 'rock_face_03'),
            x,
            random() * 4.8,
            -5.86,
            1.3 + random() * 2,
            1.2 + random() * 2,
            1 + random() * 0.9,
          )
          b.rotation.z = random() * 2
        }
        if (/Temple|Egyptian|Altar|Hades|Dam|Gallery|Treasure/.test(state.name)) {
          for (const x of [-3.8, 3.8]) {
            mesh(side, cyl, wall, x, 2.2, -4, 0.78, 4.4, 0.78)
            for (const y of [0.2, 4.15]) box(side, wall, x, y, -4, 1, 0.45, 1)
          }
        }
      }
    }
    if (inside) {
      const light = new T.PointLight(0xffbc6e, 25, 11)
      light.position.set(-2, 2.8, 1)
      scene.add(light)
      if (state.here === 27)
        for (let i = 0; i < 12; i++) box(scene, wood, -4.2, i * 0.35, -i * 0.38, 1.6, 0.27, 0.4)
    }
  }
  function exits() {
    const facing = ({ 64: 2, 137: 4, 209: 0, 85: 6 } as Record<number, number>)[state.here] || 0
    const seen = new Set()
    const sorted = state.exits.slice().sort((a, b) => (paths.indexOf(a.dir) % 2) - (paths.indexOf(b.dir) % 2))
    for (const e of sorted) {
      if (!paths.includes(e.dir) || (seen.has(e.to) && house(state))) continue
      seen.add(e.to)
      const a = ((paths.indexOf(e.dir) - facing) * pi) / 4,
        r = outdoor(state) ? 6.6 : 5.3
      const x = Math.sin(a) * r,
        z = -Math.cos(a) * r
      const g = group(scene, x, 1.47, z, e.dir)
      const c = document.createElement('canvas')
      c.width = 256
      c.height = 92
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#0b110ed0'
      ctx.fillRect(1, 1, 254, 90)
      ctx.strokeStyle = '#d6b475'
      ctx.lineWidth = 3
      ctx.strokeRect(3, 3, 250, 86)
      ctx.font = '34px Georgia'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffe7b5'
      ctx.fillText('◇ ' + e.dir.toUpperCase(), 128, 59)
      const tx = new T.CanvasTexture(c)
      tx.colorSpace = T.SRGBColorSpace
      const sprite = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }))
      sprite.scale.set(1.28, 0.46, 1)
      g.add(sprite)
      portals.push({ x, z, dir: e.dir })
    }
  }
  function build(s: State, pose?: number[]) {
    const previous = state
    const same = state?.here === s.here
    if (
      same &&
      !pose &&
      previous.dark === s.dark &&
      previous.lowTide === s.lowTide &&
      previous.won === s.won &&
      previous.breach === s.breach &&
      previous.rainbow === s.rainbow &&
      JSON.stringify([s.visible, s.inventory, s.exits, s.boat]) ===
        JSON.stringify([previous.visible, previous.inventory, previous.exits, previous.boat])
    ) {
      state = s
      return
    }
    transitions = []
    state = s
    seed = s.here
    scene.traverse((o: any) => {
      if (o.geometry && ![unitBox, cyl, orb, rock, sheet].includes(o.geometry) && !o.isSprite)
        o.geometry.dispose()
      if (o.isSprite) o.material.map.dispose()
      if (o.material) o.material.dispose()
      if (o.shadow) o.shadow.dispose()
    })
    camera.clear()
    handheld = null
    dirty = true
    renderer.shadowMap.needsUpdate = true
    scene = new T.Scene()
    mats.clear()
    hits = []
    blocks = []
    portals = []
    orbiting = []
    water = null
    if (!same) {
      camera.position.set(house(s) ? -1.3 : 0, 1.58, house(s) ? 5.4 : 3.8)
      camera.rotation.set(house(s) ? 0.1 : -0.095, house(s) ? -0.15 : 0, 0, 'YXZ')
    }
    if (pose) {
      camera.position.set(pose[0], 1.58, pose[1])
      camera.rotation.set(pose[2], pose[3], 0, 'YXZ')
    }
    scene.background = new T.Color(0x010202)
    if (s.dark) return
    const outside = outdoor(s),
      bright = outside || [27, 75].includes(s.here)
    scene.add(new T.HemisphereLight(bright ? 0xfff6df : 0x99b9db, 0x735338, bright ? 1.92 : 0.76))
    const sun = new T.DirectionalLight(0xffd499, outside ? 3.4 : 1.25)
    sun.position.set(-8, 12, 6)
    sun.castShadow = outside
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 })
    sun.shadow.normalBias = 0.025
    scene.add(sun)
    lamp = new T.PointLight(0xffbd72, s.inventory.some((o) => o.lit) ? 35 : bright ? 4 : 20, 14)
    scene.add(lamp)
    if (outside) field()
    else room()
    if (
      /River|Falls|Reservoir|Stream|Beach|Shore|Dam Base/.test(s.name) &&
      !(s.lowTide && s.name.includes('Reservoir'))
    ) {
      water = surface(s.boat)
      scene.add(water)
    }
    const kit = { box, mat, group, mesh, block, colors, orb, rock, cyl, scene, orbiting, random }
    landmarks(kit, s)
    let loose = 0
    for (const item of s.visible) {
      if (model(kit, item, s, loose)) loose++
    }
    if (!software && same) {
      const start = performance.now()
      for (const g of hits) {
        const id = g.userData.id
        const before = previous.visible.find((o) => o.id === id)
        const after = s.visible.find((o) => o.id === id)
        if (!before || !after) continue
        if (before.open !== after.open) {
          for (const o of g.children.filter((c) => c.userData.hinge)) {
            const a = o.userData.hinge as 'x' | 'y'
            const final = o.rotation[a],
              initial = before.open ? o.userData.angle : 0
            transitions.push((now) => {
              const t = T.MathUtils.clamp((now - start) / 520, 0, 1)
              o.rotation[a] = T.MathUtils.lerp(initial, final, t * t * (3 - 2 * t))
              return t < 1
            })
          }
        }
        if (id === 55 && !previous.visible.some((o) => o.id === 240) && s.visible.some((o) => o.id === 240)) {
          transitions.push((now) => {
            const t = T.MathUtils.clamp((now - start) / 720, 0, 1)
            g.position.x = -3.1 * t * t * (3 - 2 * t)
            return t < 1
          })
        }
      }
    }
    if (!outside)
      indirect(
        scene,
        [27, 75, 187].includes(s.here)
          ? 0
          : /Temple|Altar|Hades|Land of the Dead|Egyptian|Treasure Room|Torch Room|Dome Room/.test(s.name)
            ? 2
            : 1,
        () => (dirty = true),
      )
    if (!outside && s.inventory.some((o) => o.lit && [146, 12, 26].includes(o.id))) {
      const held = group(camera, 0.32, -0.26, -0.58)
      handheld = held
      scene.add(camera)
      const brass = mat(0xbf8739),
        hot = mat(0xffdb82, '', 1, true)
      if (s.inventory.some((o) => o.id === 146 && o.lit)) {
        mesh(held, cyl, brass, 0, 0, 0, 0.135, 0.044, 0.135)
        mesh(held, cyl, hot, 0, 0.078, 0, 0.102, 0.124, 0.102)
        mesh(held, cyl, brass, 0, 0.15, 0, 0.134, 0.026, 0.134)
        mesh(held, cyl, brass, 0, 0.177, 0, 0.083, 0.03, 0.083)
        for (const x of [-0.058, 0.058]) box(held, brass, x, 0.078, 0, 0.01, 0.164, 0.01)
      } else {
        mesh(held, cyl, mat(0x935938), 0, -0.065, 0, 0.054, 0.29, 0.054)
        mesh(held, orb, hot, 0, 0.127, 0, 0.055, 0.154, 0.055)
      }
    }
    exits()
    const points = new T.BufferGeometry().setFromPoints(
      Array.from({ length: 190 }, () => new vec(random() * 16 - 8, random() * 6, random() * 16 - 8)),
    )
    particles = new T.Points(
      points,
      new T.PointsMaterial({ color: 0xffdc8f, transparent: true, opacity: 0.65, size: 0.023 }),
    )
    scene.add(particles)
  }
  // Examine objects using the same geometry as the room. Draw to a small
  // canvas only when it is opened or dragged, even on high-refresh displays.
  let studio: T.WebGLRenderer | undefined
  function inspectItem(item: Item, parent: HTMLElement) {
    const studioScene = new T.Scene(),
      things: T.Object3D[] = []
    const makeGroup = (p: T.Object3D, x = 0, y = 0, z = 0, id = 0) => {
      const o = new T.Group()
      o.position.set(x, y, z)
      p.add(o)
      if (id) things.push(o)
      return o
    }
    model(
      {
        box,
        mat,
        group: makeGroup,
        mesh,
        block: () => {},
        colors,
        orb,
        rock,
        cyl,
        scene: studioScene,
        orbiting: [],
        random,
      },
      item,
      state,
      0,
    )
    if (!things.length || !things[0].children.length) return
    const pivot = new T.Group()
    studioScene.add(pivot)
    pivot.add(things[0])
    const bounds = new T.Box3().setFromObject(pivot),
      d = bounds.getSize(new vec()).length()
    if (!d) return
    things[0].position.sub(bounds.getCenter(new vec()))
    pivot.scale.setScalar(2.4 / d)
    pivot.rotation.set(0.33, -0.38, 0)
    const eye = new T.PerspectiveCamera(38, 2.6, 0.01, 15)
    eye.position.z = 3.6
    const key = new T.DirectionalLight(0xffe0a2, 3)
    key.position.set(-2, 3, 3)
    const rim = new T.DirectionalLight(0xb1dcff, 3)
    rim.position.set(1, 1, -2)
    studioScene.add(new T.HemisphereLight(0xfff3e3, 0x877558, 1.65), key, rim)
    studio ??= new T.WebGLRenderer({ antialias: true, alpha: true })
    const screen = studio.domElement
    screen.className = 'inspect'
    screen.title = 'Drag to rotate'
    studio.setSize(624, 240, false)
    parent.append(screen)
    const draw = () => studio!.render(studioScene, eye)
    screen.onpointerdown = (e) => screen.setPointerCapture(e.pointerId)
    screen.onpointermove = (e) => {
      if (screen.hasPointerCapture(e.pointerId)) {
        pivot.rotation.y += e.movementX * 0.02
        pivot.rotation.x += e.movementY * 0.02
        draw()
      }
    }
    draw()
  }
  function pick(x: number, y: number) {
    if (state.dark) return 0
    ray.setFromCamera(new T.Vector2(x, y), camera)
    const hit = ray.intersectObjects(hits, true)[0]
    if (!hit || hit.distance > 14) return 0
    let o: T.Object3D | null = hit.object
    while (o && !o.userData.id) o = o.parent
    return o?.userData.id || 0
  }
  function turn(x: number, y: number) {
    if (x || y) dirty = true
    camera.rotation.y -= x
    camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - y, -1.4, 1.4)
  }
  let last = 0
  function frame(now: number) {
    if (!state || !active || (software && !dirty && !keys.size)) return
    dirty = false
    const dt = Math.min((now - last) * 0.001, 0.06)
    last = now
    const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
    turn(axis('ArrowRight', 'ArrowLeft') * dt * 1.9, axis('ArrowDown', 'ArrowUp') * dt * 1.45)
    const motion = new vec(axis('KeyD', 'KeyA'), 0, axis('KeyS', 'KeyW'))
      .normalize()
      .applyAxisAngle(new vec(0, 1, 0), camera.rotation.y)
      .multiplyScalar(dt * (keys.has('ShiftLeft') ? 5.3 : 2.9))
    const p = camera.position,
      r = outdoor(state) ? 7.5 : 5.25
    const can = (x: number, z: number) =>
      Math.abs(x) < r &&
      Math.abs(z) < r &&
      !blocks.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)
    let dist = 0
    if (can(p.x + motion.x, p.z)) {
      p.x += motion.x
      dist += motion.x ** 2
    }
    if (can(p.x, p.z + motion.z)) {
      p.z += motion.z
      dist += motion.z ** 2
    }
    phase += Math.sqrt(dist) * 3.5
    footfall(Math.sqrt(dist))
    p.y = T.MathUtils.lerp(p.y, (keys.has('ControlLeft') ? 1 : 1.6) + Math.sin(phase) * bob, 0.18)
    let next: number | string = 0
    if (!state.dark) {
      if (transitions.length) {
        transitions = transitions.filter((f) => f(now))
        renderer.shadowMap.needsUpdate = true
      }
      if (handheld) {
        handheld.position.x = (0.36 * camera.aspect) / 1.6
        handheld.rotation.z = Math.sin(phase) * 0.046
        handheld.position.y = -0.265 + 0.008 * Math.sin(phase * 0.5)
      }
      lamp.position.copy(p)
      lamp.position.y -= 0.12
      if (water) water.position.y = 0.07 + 0.03 * Math.sin(now * 0.002)
      particles.rotation.y = now * 0.000025
      orbiting.forEach((g, i) => {
        g.rotation.y = 0.08 * Math.sin(now * 0.001 + i)
      })
      next = pick(0, 0)
      const near = portals.find((a) => Math.hypot(a.x - p.x, a.z - p.z) < 0.8)
      if (near) next = near.dir
    }
    if (next !== focus) {
      focus = next
      select(next)
    }
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)
  return {
    fieldOfView: (value: number) => {
      camera.fov = value
      camera.updateProjectionMatrix()
      dirty = true
    },
    build,
    pick,
    inspectItem,
    turn,
    keys,
    quality,
    canvas: renderer.domElement,
    pose: () => [camera.position.x, camera.position.z, camera.rotation.x, camera.rotation.y],
    setBob: (n: number) => (bob = n),
    activate: (v: boolean) => {
      active = v
      keys.clear()
      if (v) {
        dirty = true
        focus = -1
        frame(performance.now())
      }
    },
  }
}
