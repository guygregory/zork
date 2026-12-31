import { highlands, elevated } from './highlands'
import { film } from './hdr'
import { batch } from './batch'
import { garden, trackX } from './garden'
import { features } from './features'
import { brassLamp, handLight } from './equipment'
import { cavern, isCave, isMine, isHall } from './cavern'
import { compass, bearings as paths, facing } from './compass'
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
  mirrorBroken: boolean
  ropeTied: boolean
  gateReady: boolean
  gatesOpen: boolean
  basketRaised: boolean
}
export const outdoor = (s: State) =>
  s.here === 178 ||
  /House|Forest|Tree|Clearing|Canyon (View|Bottom)|Rocky Ledge|Shore|Beach|Falls|Rainbow|River|Stone Barrow|Dam Base|Mountain/.test(
    s.name,
  )
const house = (s: State) => [64, 137, 209, 85].includes(s.here)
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
    t.colorSpace = name.endsWith('.n') ? T.NoColorSpace : T.SRGBColorSpace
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
  const bearing = compass()
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const processing = film(renderer, !!software)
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
  let contour: ((x: number, z: number) => boolean) | null = null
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
              normalMap:
                name && !['distressed_painted_planks', 'rust_coarse_01', 'leafy_grass'].includes(name)
                  ? tex(name + '.n', rep)
                  : null,
              normalScale: new T.Vector2(0.74, 0.74),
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
  function field(kit: any) {
    const sky = tex('sky')
    sky.mapping = T.EquirectangularReflectionMapping
    scene.background = sky
    scene.backgroundRotation.y = 2.2
    scene.backgroundIntensity = house(state) ? 1.04 : 1.25
    scene.fog = new T.FogExp2(0xb5b9a4, 0.035)
    if (elevated(state)) {
      highlands(kit, state)
      return
    }
    const shore =
      state.here === 178 || /River|Falls|Rainbow|Beach|Shore|Dam Base|Canyon|Ledge/.test(state.name)
    const forest = /Forest|Up a Tree|Clearing/.test(state.name)
    box(
      scene,
      mat(
        shore ? 0xccac88 : 0xb8bc8f,
        shore ? 'coast_sand_rocks_02' : forest ? 'forest_ground_04' : 'grass_ground',
        20,
      ),
      0,
      state.here === 178 ? -9 : state.here === 5 ? -4 : state.boat ? -1 : -0.105,
      0,
      96,
      0.2,
      96,
    )
    if (!shore && state.here !== 5) {
      const path = new T.PlaneGeometry(2.4, 24, 9, 45)
      const coords = path.getAttribute('position')
      for (let i = 0; i < coords.count; i++) {
        const x = coords.getX(i),
          y = coords.getY(i)
        coords.setX(i, x + trackX(-y, state.here) + random() * 0.16)
        coords.setZ(i, 0.016 - random() * 0.018 * Math.abs(x) ** 2)
      }
      const lane = mesh(scene, path, mat(0x9e885c, 'grass_path_2', 4), 0, 0, 0, 1, 1, 1)
      lane.rotation.x = -pi / 2
      lane.castShadow = false
    }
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
      if (shore && Math.abs(x) < 8 && z < 0) continue
      if (state.here === 178 && r < 20) continue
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
      if (state.here === 178) continue
      const o = mesh(scene, rock, stone, x, 0.07, z, 0.6 + random() * 2, 0.4 + random(), 1.5)
      o.rotation.y = a
      if (!shore && !house(state) && i % 5 === 0) mesh(scene, cyl, bark, x, 6, z, 0.6, 13, 0.6)
    }
    // Thousands of grass blades share a single draw call.
    const pos: number[] = [],
      col: number[] = [],
      c = new T.Color()
    for (let i = 0; i < (software ? 12000 : 29000); i++) {
      const x = random() * 23 - 11.5,
        z = random() * 22 - 11
      if (shore || state.here === 5) continue
      if (Math.abs(x - trackX(z, state.here)) < 0.9 + random() * 0.6 || Math.abs(z) < 0.65 + random() * 0.6)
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
      if (shore || state.here === 5) continue
      if (Math.abs(x - trackX(z, state.here)) < 1.6) continue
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
    if (shore && !state.boat && state.here !== 178) {
      for (let i = 0; i < 62; i++) {
        const w = random() ** 2 * 0.89 + 0.12
        const z = -1.15 + Math.sin(i * 0.25) * 0.19 + random() * 0.38
        const b = mesh(scene, rock, stone, i * 0.32 - 9.8, 0.026, z, w, w * 0.76, w * 1.24)
        b.rotation.y = random() * pi
      }
    }
    if (!shore) garden({ scene, random, mat, mesh, rock, box, cyl, group, block }, state, !!software)
    if (house(state)) facade()
    if (state.here === 244) {
      const tomb = group(scene, 0, 0, -5, 113)
      const slab = mat(0x90948a, 'rock_face_03')
      for (let i = 0; i < 55; i++) {
        const side = i % 2 ? 1 : -1
        const x = side * (2.76 + random() * 5.51)
        mesh(
          tomb,
          rock,
          stone,
          x,
          random() * (3.29 - Math.abs(x) * 0.36),
          -1.5 - random() * 4.77,
          3.1,
          3.9,
          4.16,
        ).rotation.y = random()
      }
      for (const side of [-1, 1]) {
        box(tomb, slab, side * 1.868, 1.95, 0, 0.963, 3.9, 1.7)
        for (let j = 0; j < 8; j++)
          box(tomb, mat(0xbca98b), side * 1.868, 0.392 + j * 0.435, 0.873, 0.26, 0.26, 0.082).rotation.z =
            0.78
      }
      box(tomb, slab, 0, 4.24, 0, 5.94, 0.82, 2.32)
      box(tomb, mat(0x020403, '', 1, true), 0, 2, -0.84, 3.21, 4, 0.12)
      const door = group(tomb, 1.39, 1.93, 0.75, 190)
      door.rotation.y = 1.55
      box(door, slab, -1.36, 0, 0, 2.71, 3.84, 0.36)
      mesh(door, cyl, mat(0x997242), -2.36, 0, 0.23, 0.212, 0.174, 0.212).rotation.x = Math.PI * 0.5
      block(0, -5.8, 14, 3.27)
      block(1.42, -3.05, 0.42, 3.07)
    }
  }
  function facade() {
    const g = group(scene, 0, 0, -6.6, 65),
      paint = mat(0xffffff, 'distressed_painted_planks', 2),
      trim = mat(0xecdcc1),
      slate = mat(0x494b4a, 'stone_wall_02', 3),
      dark = mat(0x31271e, 'worn_planks'),
      glow = mat(0xffb554, '', 1, true)
    if (state.here === 137 || state.here === 209) {
      g.rotation.y = state.here === 137 ? -pi / 2 : pi / 2
      g.position.z = -11.6
      g.translateZ(4)
      block(0, -11.6, 8.6, 10)
    } else block(0, -10.6, 10, 8.6)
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
    const brick = mat(0x885131, 'stone_wall_02', 2)
    const rear = state.here === 85
    box(g, brick, rear ? -3.1 : 3.1, 7.6, rear ? -6 : -2, 0.88, 4.3, 0.9)
    for (const y of [9.42, 9.62, 9.79]) box(g, dark, rear ? -3.1 : 3.1, y, rear ? -6 : -2, 1, 0.1, 1.1)
    for (let i = 0; i < 6; i++)
      box(g, trim, 0, 5.33 - i * 0.038, 0.103, 10.31 - i * 0.075, 0.047, 0.37 - i * 0.049)
    for (const d of [-1, 1]) {
      for (let i = 0; i < 12; i++) box(g, trim, 5.12 * d, 5.17, -i * 0.69, 0.28, 0.19, 0.099)
      for (let i = 0; i < 2; i++)
        for (const side of [-1, 1]) {
          const sideWindow = group(g, 5.08 * d, 1.72 + i * 2.43, -4.2 + side * 1.79, 213)
          sideWindow.rotation.y = d * Math.PI * 0.5
          box(sideWindow, mat(0x253030), 0, 0, 0, 1.14, 1.46, 0.11)
          for (const v of [-1, 1]) {
            box(sideWindow, trim, 0.592 * v, 0, 0.04, 0.114, 1.64, 0.13)
            box(sideWindow, trim, 0, 0.765 * v, 0.091, 1.36, 0.115, 0.188)
          }
          for (const v of [-1, 0, 1])
            box(sideWindow, dark, 0, v * 0.42, 0.16, 1.4, 0.245, 0.12).rotation.z = 0.12 * v
        }
    }
    function windowAt(x: number, y: number, id = 0) {
      const win = group(g, x, y, 0.12, id),
        open = id && state.visible.find((o) => o.id === id)?.open
      box(win, y > 6 ? glow : mat(0x22292a), 0, 0, 0, 1.14, 1.45, 0.08)
      box(win, trim, 0, -0.845, 0.106, 1.61, 0.115, 0.294)
      box(win, trim, 0, 0.849, 0.106, 1.64, 0.15, 0.246)
      for (const d of [-1, 1]) {
        for (let j = 0; j < 10; j++)
          box(win, mat(0x594738), d * 0.788, -0.611 + 0.138 * j, 0.067, 0.216, 0.036, 0.066)
      }
      for (const s of [-1, 1]) {
        box(win, trim, s * 0.58, 0, 0.07, 0.12, 1.6, 0.14)
        box(win, trim, 0, 0.76 * s, 0.08, 1.36, 0.12, 0.2)
        box(win, dark, 0.79 * s, 0, 0.015, 0.27, 1.47, 0.07)
      }
      box(win, trim, 0, open ? 0.35 : 0, 0.055, 0.045, open ? 0.7 : 1.46, 0.08)
      if (!open) box(win, trim, 0, 0, 0.07, 1.15, 0.045, 0.09)
      if (!id && y < 6)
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
      box(g, slate, 0, 3.08, 0.97, 3.65, 0.25, 2.2)
      box(g, trim, 0, 2.927, 0.991, 3.52, 0.097, 2.19)
      for (const d of [-1, 1]) {
        box(door, trim, d * 0.984, 1.36, 0.127, 0.1, 2.68, 0.165)
        box(door, trim, 0, 2.687, 0.18, 2.28, 0.17, 0.34)
        for (const y of [0.37, 2.89]) box(g, trim, d * 1.35, y, 1.5, 0.312, 0.218, 0.311)
        for (const y of [0.51, 2.732]) mesh(g, cyl, trim, d * 1.35, y, 1.5, 0.241, 0.115, 0.241)
        const lamp = group(g, d * 1.29, 1.894, 0.184)
        box(lamp, dark, 0, 0, 0, 0.209, 0.369, 0.186)
        box(lamp, glow, 0, 0, 0.093, 0.135, 0.265, 0.13)
        for (const y of [-0.167, 0.167]) box(lamp, dark, 0, y, 0.091, 0.218, 0.071, 0.221)
        box(g, trim, d * 1.342, 1.17, 0.871, 0.129, 0.114, 1.396)
        for (let j = 0; j < 5; j++) box(g, trim, d * 1.342, 0.722, 0.315 + 0.233 * j, 0.064, 0.862, 0.081)
      }
      for (let i = 0; i < 3; i++) box(g, dark, 0, 0.07 + i * 0.1, 1.1 - i * 0.25, 3.3, 0.14, 2.5 - i * 0.5)
    } else windowAt(0, 1.65)
  }
  function room() {
    const inside = [27, 75, 187].includes(state.here),
      mine = isMine(state)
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
      const passage = state.exits.some((e) => e.dir === paths[(n * 2 + facing(state.here)) % 8])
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
        if (!isHall(state))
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
      if (state.here === 27) {
        const stairs = group(scene, -4.2, 0, -1.29, 177)
        for (let i = 0; i < 12; i++) box(stairs, wood, 0, 0.154 + i * 0.35, -i * 0.365, 1.6, 0.33, 0.4)
        block(-4.2, -3.44, 1.6, 4.11)
      }
      if (state.here === 187) {
        const stairs = group(scene, -3.2, 0, 1.31, 177)
        box(stairs, mat(0x080809, '', 1, true), 0, 0.015, 0, 1.67, 0.041, 3.34)
        for (let d of [-1, 1]) {
          box(stairs, wood, d * 0.86, 1, 0, 0.08, 0.113, 3.48)
          for (let n = 0; n < 7; n++) box(stairs, wood, d * 0.86, 0.52, -1.64 + n * 0.547, 0.064, 1.04, 0.072)
        }
      }
    }
  }
  function exits() {
    const front = facing(state.here)
    const seen = new Set()
    const sorted = state.exits.slice().sort((a, b) => (paths.indexOf(a.dir) % 2) - (paths.indexOf(b.dir) % 2))
    for (const e of sorted) {
      if (!paths.includes(e.dir) || (seen.has(e.to) && house(state))) continue
      if ((state.here === 85 && e.dir === 'west') || (state.here === 27 && e.dir === 'east')) continue
      seen.add(e.to)
      const a = ((paths.indexOf(e.dir) - front) * pi) / 4,
        r = outdoor(state) ? 6.6 : 5.3
      const x = Math.sin(a) * r,
        z = -Math.cos(a) * r + (state.here === 202 ? 3.8 : 0)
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
  function build(s: State, pose?: number[], reset = false) {
    const previous = state
    const same = !reset && state?.here === s.here
    if (
      same &&
      !pose &&
      previous.dark === s.dark &&
      previous.lowTide === s.lowTide &&
      previous.won === s.won &&
      previous.breach === s.breach &&
      previous.rainbow === s.rainbow &&
      previous.mirrorBroken === s.mirrorBroken &&
      previous.ropeTied === s.ropeTied &&
      previous.gateReady === s.gateReady &&
      previous.gatesOpen === s.gatesOpen &&
      previous.basketRaised === s.basketRaised &&
      JSON.stringify([s.visible, s.inventory, s.exits, s.boat]) ===
        JSON.stringify([previous.visible, previous.inventory, previous.exits, previous.boat])
    ) {
      state = s
      return
    }
    transitions = []
    state = s
    seed = s.here
    const retired = new Set<T.Material>()
    scene.traverse((o: any) => {
      if (o.geometry && ![unitBox, cyl, orb, rock, sheet].includes(o.geometry) && !o.isSprite)
        o.geometry.dispose()
      if (o.isSprite || o.userData.localMap) o.material.map.dispose()
      if (o.isReflector) o.dispose()
      if (o.isInstancedMesh) o.dispose()
      if (o.material && !o.isReflector) retired.add(o.material)
      if (o.shadow) o.shadow.dispose()
    })
    for (const material of retired) material.dispose()
    // The lamp attaches the camera to the prior scene. A detached camera
    // must become a root again for matrix updates on unlit and outdoor views.
    camera.removeFromParent()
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
    contour = null
    if (!same) {
      camera.position.set(house(s) ? -1.3 : 0, 1.58, house(s) ? 5.4 : 3.8)
      camera.rotation.set(house(s) ? 0.1 : -0.095, house(s) ? -0.15 : 0, 0, 'YXZ')
      if (s.here === 85) camera.rotation.set(-0.021, -0.109, 0, 'YXZ')
      if (s.here === 64) {
        camera.position.set(-3.78, 1.58, 6.17)
        camera.rotation.set(0.118, -0.246, 0, 'YXZ')
      }
      if (s.here === 5) camera.rotation.x = -0.154
      if ([21, 22].includes(s.here)) camera.position.z = 2.22
      if (elevated(s))
        camera.rotation.x = s.here === 22 ? -0.406 : s.here === 21 ? -0.27 : s.here === 74 ? -0.083 : -0.312
      if ([52, 110].includes(s.here)) {
        camera.position.set(0, 1.6, -3.72)
        camera.rotation.set(0.03, pi, 0, 'YXZ')
      }
      if (s.here === 247) camera.position.set(2.1, 1.6, 2.8)
      if (s.here === 11) camera.rotation.x = -0.332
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
    const twilight = /Forest|Tree/.test(s.name)
    const sun = new T.DirectionalLight(
      house(s) ? 0xffd490 : 0xffd499,
      outside ? (twilight ? 1.7 : 3.65) : 1.25,
    )
    sun.position.set(-9, house(s) ? 6.41 : 12, 6)
    sun.castShadow = outside
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 })
    sun.shadow.normalBias = 0.025
    scene.add(sun)
    lamp = new T.PointLight(0xffbd72, s.inventory.some((o) => o.lit) ? 35 : bright ? 4 : 20, 14)
    scene.add(lamp)
    const kit = { box, mat, group, mesh, block, colors, orb, rock, cyl, scene, orbiting, random }
    if (outside) field(kit)
    else if (isCave(s)) contour = cavern(kit, s)
    else room()
    if (
      !elevated(s) &&
      /River|Falls|Rainbow|Reservoir|Stream|Beach|Shore|Dam Base/.test(s.name) &&
      !(s.lowTide && s.name.includes('Reservoir'))
    ) {
      water = surface(s.boat || s.here === 202)
      scene.add(water)
    }
    landmarks(kit, s)
    features(kit, s)
    let loose = 0
    for (const item of s.visible) {
      if (model(kit, item, s, loose)) loose++
    }
    batch(scene, orbiting)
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
      if (s.inventory.some((o) => o.id === 146 && o.lit)) brassLamp(held, true)
      else
        handLight(
          held,
          s.inventory.some((o) => o.id === 12 && o.lit),
        )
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
        inspecting: true,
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
      r = state.boat ? 1 : outdoor(state) ? 7.5 : 5.25
    const can = (x: number, z: number) =>
      (state.boat
        ? Math.abs(x) < 0.73 && Math.abs(z - 3.7) < 1.6
        : contour
          ? contour(x, z)
          : Math.abs(x) < r && Math.abs(z) < r) &&
      (state.here !== 202 || Math.abs(z - 3.8) < 1.19) &&
      (state.here !== 5 || (Math.abs(x) < 1.29 && z > -0.74 && z < 4.55)) &&
      (state.here !== 178 || Math.abs(x) < 6.5) &&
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
    footfall(Math.sqrt(dist), keys.has('ShiftLeft'))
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
        const t = now * 0.001 + i
        g.rotation.y = 0.08 * Math.sin(t)
        if (g.userData.float) g.position.y = g.userData.float + 0.12 * Math.sin(t * 1.27)
        if (g.userData.breath) {
          g.scale.y = 1 + 0.012 * Math.sin(t * 2.15)
          g.children.forEach((c) => {
            if (c.userData.arm) c.rotation.x = 0.079 * Math.sin(2 * t + c.userData.arm)
          })
        }
      })
    }
    // Render updates the camera and object transforms before raycasting.
    // The very first frame matters on devices which render only on demand.
    bearing(state, camera.rotation.y)
    processing.render(scene, camera)
    if (!state.dark) {
      next = pick(0, 0)
      const near = portals.find((a) => Math.hypot(a.x - p.x, a.z - p.z) < 0.8)
      if (near) next = near.dir
    }
    if (next !== focus) {
      focus = next
      select(next)
    }
  }
  renderer.setAnimationLoop(frame)
  return {
    processing,
    fieldOfView: (value: number) => {
      camera.fov = value
      camera.updateProjectionMatrix()
      dirty = true
    },
    build,
    pick,
    // Static point in the player's local frame at the moment of interaction.
    soundPosition(id: number): [number, number, number] | undefined {
      const target = hits.find((g) => g.userData.id === id)
      if (!target) return undefined
      const point = camera.worldToLocal(target.getWorldPosition(new vec()))
      return [point.x, point.y, point.z]
    },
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
