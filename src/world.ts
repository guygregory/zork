import { belowNest, visit } from './songbird'
import { deliversBauble } from './effects'
import { arrival, footing } from './arrival'
import { approach, crossing, passages, straightAhead } from './walking'
import { pushingForward, type Axes } from './touch'
import { updateFires, releaseFlow } from './combustion'
import { releaseBindings } from './reset'
import { pacing, scaledRatio } from './pacing'
import { checkPrograms, preflight } from './preflight'
import { wraiths } from './wraiths'
import { beforeFall, continueFall, encounter, inFog } from './encounter'
import { grip } from './grip'
import { wayfinding } from './wayfinding'
import { targeting } from './targeting'
import { tintSun } from './rose'
import { epilogue } from './epilogue'
import { atRift, rift } from './rift'
import { barrow } from './barrow'
import { weir } from './weir'
import { stream } from './stream'
import { lake, reservoir } from './lake'
import { shimmer } from './prism'
import { retarget } from './sluice'
import { floodHeight } from './spray'
import { mooring, type Berth } from './raft'
import { elvish } from './armory'
import { stockroom } from './visit'
import type { Kit } from './craft'
import { rotateItem } from './studio'
import { mine } from './mine'
import { gallery, studio as atelier } from './museum'
import { passage, treasury } from './hideout'
import { rotunda } from './dome'
import { balconyView } from './lean'
import { temple, egypt } from './ritual'
import { silver } from './silver'
import { works } from './works'
import { settleBones, underworld } from './necropolis'
import { cellar } from './undercroft'
import { sunlight } from './penumbra'
import { dust } from './dust'
import { homestead } from './homestead'
import { delivery as moveMail } from './postbox'
import { windowHeight } from './casement'
import { residence } from './residence'
import { highlands, elevated } from './highlands'
import { headroom } from './clearance'
import { film } from './hdr'
import { detail } from './detail'
import { batch } from './batch'
import { escape } from './escape'
import { instanceVisibility } from './visibility'
import { debris } from './chips'
import { garden, skydome } from './garden'
import { landscape, landscapeKey } from './landscape'
import { onRiver, river } from './river'
import { carry } from './carry'
import { cavern, isMine } from './cavern'
import { compass, bearings as paths, facing } from './compass'
import { output } from './display'
import { footStrike, Impacts } from './capillary'
import { Tracks } from './tracks'
import { wetBoot } from './grain'
import { Gait } from './gait'
import { footfall, trackSounds } from './sound'
import { surface } from './water'
import { shadowLights } from './shadows'
import { cutoutCoverage } from './coverage'
import { indirect, probe, releaseProbes } from './lighting'
import { releaseGeology } from './geology'
import { loaded, packed, scenery, tex, beginVisit, trim, releaseLibrary } from './library'
import { daylight, placeLamp, type LightField } from './atmosphere'
import { planar } from './reflections'
import * as T from 'three'
import { model, placeLoot } from './props'
import { groundContacts } from './contact'
export type Item = {
  id: number
  name: string
  parent: number
  fallen?: boolean
  fighting?: boolean
  hidden: boolean
  open: boolean
  take: boolean
  lit: boolean
  container: boolean
  read: boolean
}
export type State = {
  here: number
  epilogue: string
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
  grateUnlocked: boolean
  baubleAt: number
  windowAjar: boolean
  quiet: boolean
  roomLit: boolean
  maintenanceLit: boolean
  houseView: {
    window: boolean
    sack: boolean
    unfolded: boolean
    bottle: boolean
    uncorked: boolean
    water: boolean
    rugMoved: boolean
    trapOpen: boolean
  }
  dug: number
  flood: number
  swordGlow: number
  sleeping: boolean
  breach: boolean
  won: boolean
  rainbow: boolean
  ritual: number
  mirrorBroken: boolean
  ropeTied: boolean
  skullInCrypt: boolean
  torchOnPedestal: boolean
  gateReady: boolean
  gatesOpen: boolean
  basketRaised: boolean
}
export const outdoor = (s: State) =>
  !s.epilogue &&
  (s.here === 178 ||
    /House|Forest|Tree|Clearing|Canyon (View|Bottom)|Rocky Ledge|Shore|Beach|Falls|Rainbow|River|Stone Barrow|Dam Base|Mountain/.test(
      s.name,
    ))
const house = (s: State) => [64, 137, 209, 85].includes(s.here)
const vec = T.Vector3,
  pi = Math.PI
const colors = { brass: 0xbf8739, iron: 0x292925, white: 0xe5ddc4, wood: 0x664326 }
export function world(
  host: HTMLElement,
  select: (id: number | string, progress?: number) => void,
  baking = false,
  walk?: { enabled: () => boolean; enter: (dir: string) => void; stick?: Axes },
) {
  const stick = walk?.stick
  const departure = crossing()
  let routes: ReturnType<typeof passages> = []
  function stopWalking() {
    if (departure.cancel()) {
      select(focus)
      dirty = true
    }
  }
  let dirty = true,
    suspended = false
  // Time spent loading or browsing a menu never advances the scene.
  let elapsed = 0,
    last: number | undefined,
    lastShadow = -1e3
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const checkWorld = import.meta.env.PROD ? checkPrograms(renderer) : undefined
  renderer.info.autoReset = false
  renderer.shadowMap.autoUpdate = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  host.append(renderer.domElement)
  const bearing = compass()
  const signs = wayfinding(renderer)
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const processing = film(renderer, !!software)
  const display = output(renderer.domElement, () => {
    dirty = true
  })
  let warmup = baking ? null : preflight(renderer)
  const reflections = planar(renderer, !!software)
  let lightField: LightField
  let requestedScale = 1.25
  let auto = false,
    level = 0
  const camera = new T.PerspectiveCamera(65, 1, 0.035, 180)
  const stance = balconyView(camera)
  camera.layers.enable(1)
  const resize = () => {
    dirty = true
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    const maxPixels = Math.min(12582912, renderer.capabilities.maxTextureSize ** 2)
    const ratio =
      requestedScale === 0
        ? devicePixelRatio
        : Math.min(devicePixelRatio, requestedScale, software ? 0.72 : 2)
    const pixels = innerWidth * innerHeight
    const target = Math.min(
      scaledRatio(ratio, pixels, level),
      Math.sqrt(maxPixels / pixels),
      renderer.capabilities.maxTextureSize / Math.max(innerWidth, innerHeight),
    )
    if (target !== renderer.getPixelRatio()) renderer.setPixelRatio(target)
    if (
      renderer.domElement.width !== Math.floor(innerWidth * target) ||
      renderer.domElement.height !== Math.floor(innerHeight * target)
    )
      renderer.setSize(innerWidth, innerHeight)
    processing.limitSamples(level > 0)
  }
  const makeMeter = () =>
    pacing(gl as WebGL2RenderingContext, (next) => {
      level = next
      resize()
    })
  let meter = makeMeter()
  const quality = (n: number, adaptive = false) => {
    meter.reset(true)
    requestedScale = n
    auto = !!(adaptive && n !== 0 && !software && !baking)
    level = 0
    resize()
  }
  quality(1.25)
  window.addEventListener('resize', resize)
  let budget = { cachedMiB: 0, activeMiB: 0 }
  const stock = stockroom()
  const releaseLater = new Set<T.Material>()
  let gravel: ReturnType<typeof debris>
  let clearance: ReturnType<typeof headroom> = null
  let contour: ((x: number, z: number) => boolean) | null = null
  let sounds: { at: number; emit: () => void }[] = []
  let transitions: ((t: number) => boolean)[] = [],
    strike: ReturnType<typeof grip> = null,
    blade: T.Group | null = null,
    handheld: ReturnType<typeof carry> = null
  const gait = new Gait()
  let tracks: Tracks | undefined
  let scene = new T.Scene(),
    state: State,
    focus: number | string = 0,
    seed = 1,
    active = false,
    bob = 0
  let particles: ReturnType<typeof dust>,
    orbiting: T.Group[] = []
  let hits: T.Object3D[] = [],
    blocks: number[][] = [],
    mats = new Map<string, T.Material>(),
    portals: { x: number; z: number; dir: string; sprite: T.Sprite }[] = []
  const targets = targeting(),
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
              roughness: color === colors.brass ? 0.29 : name === 'rust_coarse_01' ? 0.55 : 0.79,
              metalness: color === colors.brass ? 0.79 : name === 'rust_coarse_01' ? 0.49 : 0.018,
              map: name ? tex(name, rep) : null,
              normalMap: packed(name) ? tex(name + '.nr', rep) : name ? tex(name + '.n', rep) : null,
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
  let grounds:
    | {
        key: string
        view: ReturnType<typeof landscape>
        after: number
        walls: number[][]
        targets: T.Object3D[]
      }
    | undefined
  const onDemand = () => !!software || (auto && meter.onDemand)
  const economy = () => !!software && requestedScale !== 0
  function field(kit: Kit) {
    if (baking) {
      skydome(kit, state)
      garden(kit, state)
    } else {
      if (!grounds) {
        const view = landscape(kit, state, economy())
        grounds = {
          key: landscapeKey(state, economy()),
          view,
          after: seed,
          walls: blocks.slice(),
          targets: hits.slice(),
        }
        mats.clear()
      } else {
        // Continue the random sequence at precisely the same point as on
        // first entry. Picking and collision retain the original order.
        seed = grounds.after
        blocks.push(...grounds.walls)
        hits.push(...grounds.targets)
      }
      grounds.view.mount(scene)
    }
    if (house(state)) homestead(kit, state)
    if (state.here === 244) barrow(kit)
  }
  function exits() {
    const front = facing(state.here)
    const seen = new Set()
    const sorted = state.exits.slice().sort((a, b) => (paths.indexOf(a.dir) % 2) - (paths.indexOf(b.dir) % 2))
    for (const e of sorted) {
      const manual = scene.userData.mouths?.[e.dir]
      if ((!manual && !paths.includes(e.dir)) || (seen.has(e.to) && house(state))) continue
      if ((state.here === 85 && e.dir === 'west') || (state.here === 27 && e.dir === 'east')) continue
      seen.add(e.to)
      const a = manual?.a ?? ((paths.indexOf(e.dir) - front) * pi) / 4,
        r = manual?.r ?? scene.userData.thresholds?.[e.dir] ?? (outdoor(state) ? 6.6 : 5.3)
      const x = Math.sin(a) * r,
        z = -Math.cos(a) * r + (scene.userData.crossing?.(x) ?? 0)
      const markerHeight =
        [188, 3, 112, 173].includes(state.here) && ['west', 'east'].includes(e.dir)
          ? 2.371
          : state.here === 2 && e.dir === 'north'
            ? 2.351
            : state.here === 241 && e.dir === 'west'
              ? 3.494
              : 1.47
      const g = group(
        scene,
        x,
        manual?.y ?? markerHeight + (scene.userData.crossing ? scene.userData.ground(x, z) : 0),
        z,
        e.dir,
      )
      if (state.here === 2 && e.dir === 'east') g.position.x = 3.634
      if (state.here === 111 && e.dir === 'north') g.position.x = -1.848
      if (state.here === 245 && e.dir === 'north') g.position.x = 0.863
      const sprite = signs.add(g, e.dir)
      portals.push({ x: g.position.x, z: g.position.z, dir: e.dir, sprite })
    }
    routes = passages(state, portals)
  }
  async function build(
    s: State,
    pose?: number[],
    reset = false,
    progress?: (ready: number, total: number) => void,
    reply = '',
  ) {
    const previous = state
    const priorLight = scene.userData.field as LightField | undefined
    const priorWater = scene.userData.floodPlane?.position.y
    const priorTide = scene.userData.tide?.x
    const priorSluice = scene.userData.sluice
    const priorRitual = scene.userData.ceremony?.value
    const same = !reset && state?.here === s.here && state.epilogue === s.epilogue
    if (
      same &&
      !pose &&
      scene.userData.economy === economy() &&
      previous.dark === s.dark &&
      previous.lowTide === s.lowTide &&
      previous.windowAjar === s.windowAjar &&
      previous.grateUnlocked === s.grateUnlocked &&
      previous.quiet === s.quiet &&
      previous.won === s.won &&
      previous.breach === s.breach &&
      JSON.stringify(previous.houseView) === JSON.stringify(s.houseView) &&
      previous.sleeping === s.sleeping &&
      previous.swordGlow === s.swordGlow &&
      previous.roomLit === s.roomLit &&
      previous.maintenanceLit === s.maintenanceLit &&
      previous.flood === s.flood &&
      previous.dug === s.dug &&
      previous.rainbow === s.rainbow &&
      previous.mirrorBroken === s.mirrorBroken &&
      previous.ritual === s.ritual &&
      previous.ropeTied === s.ropeTied &&
      previous.skullInCrypt === s.skullInCrypt &&
      previous.torchOnPedestal === s.torchOnPedestal &&
      previous.gateReady === s.gateReady &&
      previous.gatesOpen === s.gatesOpen &&
      previous.baubleAt === s.baubleAt &&
      previous.basketRaised === s.basketRaised &&
      JSON.stringify([s.visible, s.inventory, s.exits, s.boat]) ===
        JSON.stringify([previous.visible, previous.inventory, previous.exits, previous.boat])
    ) {
      state = s
      return scene
    }
    const animateEncounter =
      same && !baking && !onDemand() && !reduceMotion.matches && !s.dark && !previous.dark
    const priorFall = animateEncounter ? beforeFall(scene, previous, s) : undefined
    const fading = animateEncounter && inFog(scene, previous, s, reply)
    stance.stand()
    transitions = []
    sounds = []
    state = s
    if (s.here === 75 && !s.dark) await document.fonts.load('40px UnifrakturMaguntia').catch(() => {})
    beginVisit()
    if (same && grounds?.key === landscapeKey(s, economy())) grounds.view.layer.removeFromParent()
    else grounds = undefined
    seed = s.here
    // Queue directly into the shared set emptied after the next draw.
    // A separate set in build's closure would let a deferred lighting
    // callback retain the last scene through its materials, turn by turn.
    const retired = baking ? new Set<T.Material>() : releaseLater
    scene.traverse((o: any) => {
      if (
        o.geometry &&
        !stock.has(o.geometry) &&
        !o.geometry.userData.library &&
        ![unitBox, cyl, orb, rock, sheet].includes(o.geometry) &&
        !o.isSprite
      )
        o.geometry.dispose()
      if ((o.isSprite || o.userData.localMap) && !stock.has(o.material.map)) o.material.map.dispose()
      if (o.isReflector) o.dispose()
      if (o.isInstancedMesh) o.dispose()
      if (o.material && !o.isReflector) retired.add(o.material)
      if (o.customDepthMaterial) retired.add(o.customDepthMaterial)
      if (o.shadow) o.shadow.dispose()
    })
    if (!same || s.dark) stock.clear()
    if (!same) {
      tracks?.texture.dispose()
      tracks = undefined
    } else if (previous.dug !== s.dug) tracks?.dig()
    // Keep the old programs alive through the next draw so an inventory
    // change doesn't recompile every shader in a furnished room.
    if (baking) {
      for (const material of retired) material.dispose()
      retired.clear()
    }
    // The lamp attaches the camera to the prior scene. A detached camera
    // must become a root again for matrix updates on unlit and outdoor views.
    camera.removeFromParent()
    camera.clear()
    handheld = null
    blade = null
    strike = null
    dirty = true
    renderer.shadowMap.needsUpdate = true
    scene = new T.Scene()
    scene.userData.economy = economy()
    if (!baking && !s.epilogue && [30, 40, 67, 155].includes(s.here)) {
      tracks ??= new Tracks()
      scene.userData.tracks = tracks.texture
    }
    mats.clear()
    hits = []
    blocks = []
    signs.clear()
    portals = []
    routes = []
    orbiting = []
    gravel = undefined
    clearance = null
    contour = null
    if (!same) {
      gait.reset()
      const [x, z, pitch, yaw, height = 1.58] = arrival(s)
      camera.position.set(x, height, z)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    }
    if (
      s.here === 160 &&
      s.visible.some((o) => o.id === 29) &&
      Math.abs(camera.position.x) < 1.058 &&
      Math.abs(camera.position.z + 1) < 1.058
    )
      camera.position.z = Math.sign(camera.position.z + 1 || 1) * 1.087 - 1
    if (
      s.here === 75 &&
      s.visible.some((o) => o.id === 240 && o.open) &&
      Math.abs(camera.position.x) < 1.083 &&
      Math.abs(camera.position.z) < 1.242
    )
      camera.position.z = Math.sign(camera.position.z || 1) * 1.269
    if (s.epilogue) {
      camera.position.set(0.31, 1.493, 5.237)
      camera.rotation.set(0.041, camera.aspect > 1.22 ? -0.242 : 0.057, 0, 'YXZ')
    }
    if (pose) {
      camera.position.set(pose[0], 1.58, pose[1])
      camera.rotation.set(pose[2], pose[3], 0, 'YXZ')
    }
    camera.far = elevated(s) ? 840 : s.here === 178 || onRiver(s) ? 474 : 180
    camera.updateProjectionMatrix()
    scene.background = new T.Color(0x010202)
    if (s.dark) return scene
    const outside = outdoor(s)
    const station = s.epilogue ? 0 : s.here
    const lighting = baking ? null : probe(station)
    const depths = baking ? null : probe(station, 'depth')
    const gloss = baking ? null : probe(station, 'gloss')
    const skylight = baking ? null : probe(station, 'sky')
    lightField = daylight(scene, s, outside, !!software && requestedScale !== 0)
    scene.userData.field = lightField
    if (s.here === 178 && !baking && same && !pose && !onDemand() && !reduceMotion.matches)
      scene.userData.sluice = retarget(elapsed, previous, s, priorSluice)
    if (!baking && lightField.wet > 0.21 && !s.boat) scene.userData.impacts = new Impacts()
    renderer.toneMappingExposure = lightField.exposure
    const kit: Kit = {
      stock: baking ? undefined : stock,
      box,
      mat: mat as Kit['mat'],
      group,
      mesh,
      block,
      orb,
      rock,
      cyl,
      scene,
      orbiting,
      random,
      place: scenery(),
      lightField,
    }
    scene.userData.escape = !!(
      s.here === 78 &&
      s.breach &&
      same &&
      !previous.breach &&
      !previous.dark &&
      !previous.sleeping &&
      !reduceMotion.matches &&
      !onDemand() &&
      !baking &&
      previous.visible.some((o) => o.id === 199)
    )
    if (s.epilogue) epilogue(kit, s.epilogue)
    else if (elevated(s)) contour = highlands(kit, s)
    else if (atRift(s)) contour = rift(kit, s)
    else if (onRiver(s)) contour = river(kit, s)
    else if (s.here === 178) contour = weir(kit, s)
    else if (outside) field(kit)
    else if ([27, 75, 187].includes(s.here)) residence(kit, s)
    else if ([224, 120].includes(s.here)) works(kit, s)
    else if (s.here === 33) cellar(kit)
    else if ([52, 110].includes(s.here)) silver(kit, s)
    else if ([2, 129].includes(s.here)) temple(kit, s)
    else if (s.here === 241) egypt(kit, s)
    else if ([11, 18].includes(s.here)) contour = rotunda(kit, s)
    else if (s.here === 82) treasury(kit, s)
    else if (s.here === 117) passage(kit)
    else if (s.here === 122) gallery(kit, s)
    else if (s.here === 220) atelier(kit, s)
    else if (s.here === 67 || s.here === 86) contour = stream(kit, s)
    else if (reservoir(s)) contour = lake(kit, s)
    else if (isMine(s)) contour = mine(kit, s)
    else
      contour = cavern(
        kit,
        s,
        !onDemand() && !reduceMotion.matches && same && !pose ? previous.dug : undefined,
      )
    // Only the two banks keep their world origin as the lake fills or
    // empties. Out on the water the VM can move the boat or the player.
    if (
      same &&
      !reduceMotion.matches &&
      !onDemand() &&
      !baking &&
      !pose &&
      (s.here === 123 || s.here === 191) &&
      priorTide !== undefined &&
      priorTide !== scene.userData.tide.x
    ) {
      const { tide, reservoirPlane } = scene.userData
      const start = elapsed,
        end = tide.x
      tide.x = reservoirPlane.position.y = priorTide
      transitions.push((now) => {
        const t = (now - start) / 2068
        tide.x = reservoirPlane.position.y = T.MathUtils.lerp(priorTide, end, T.MathUtils.smoothstep(t, 0, 1))
        return t < 1
      })
    }
    if (s.here === 224 && s.flood > 0) {
      const end = floodHeight(s.flood)
      const impact = (level: number) => 5.147 - 2.56 * Math.sqrt(Math.max(0, 1 - level / 1.076))
      const pool = (scene.userData.floodPlane = surface(kit, {
        height: end,
        width: 16,
        length: 18,
        flow: [-0.068, 0.017],
        chop: 0.094,
        rapids: [[impact(end), -0.211, 0.815, 0.914]],
        color: 0x284445,
      }))
      if (same && !onDemand() && !reduceMotion.matches && !pose && priorWater !== end) {
        const start = elapsed
        const from = priorWater ?? -0.017
        const duration = priorWater === undefined ? 1201 : 774
        transitions.push((now) => {
          const t = (now - start) / duration
          const front = priorWater === undefined ? T.MathUtils.clamp((now - start - 86) / 489, 0, 1) : 1
          const level = T.MathUtils.lerp(
            from,
            end,
            T.MathUtils.smoothstep(t, priorWater === undefined ? 0.31 : 0, 1),
          )
          pool.position.y = level
          pool.material.uniforms.turbulence.value[0].x = impact(level)
          scene.userData.impactPoint?.(level, front)
          return t < 1
        })
      }
    }
    if ([38, 13].includes(s.here)) underworld(kit, s)
    mooring(kit, s)
    const berth = scene.userData.berth as Berth | undefined
    if (berth && s.boat && (!same || !previous.boat) && !pose) {
      camera.position.set(
        berth.x + 0.294 * Math.sin(berth.yaw),
        berth.y + 1.702,
        berth.z + 0.294 * Math.cos(berth.yaw),
      )
      camera.rotation.set(
        berth.afloat ? (s.here === 182 ? -0.263 : s.here === 37 ? 0.01 : -0.146) : -0.43,
        berth.yaw + (s.here === 182 ? 0.237 : 0),
        0,
        'YXZ',
      )
    } else if (same && previous.boat && !s.boat && !pose) {
      const [x, z, pitch, yaw] = onRiver(s) ? arrival(s) : [0, 3.711, -0.226, 0]
      camera.position.set(x, 1.59 + (scene.userData.ground?.(x, z) ?? 0), z)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    }
    let loose = 0
    if (!s.epilogue)
      for (const item of s.visible) {
        if (model(kit, item, s, loose)) loose++
      }
    if (
      !baking &&
      !onDemand() &&
      !reduceMotion.matches &&
      !pose &&
      same &&
      s.here === 38 &&
      priorRitual !== undefined
    ) {
      const leave = previous.ritual === 2 && !s.visible.some((o) => o.id === 211)
      if (leave) wraiths(kit, 2, true)
      const clock = scene.userData.ceremony
      const target = leave ? 3 : s.ritual
      if (clock && target !== priorRitual) {
        const start = elapsed
        const duration = leave ? 2190 : target === 1 ? 1320 : 972
        const initial = leave ? 2 : priorRitual
        clock.value = initial
        transitions.push((now) => {
          const t = Math.min(1, (now - start) / duration)
          clock.value = initial + (target - initial) * t
          return t < 1
        })
      }
    }
    if (
      !onDemand() &&
      !reduceMotion.matches &&
      same &&
      scene.userData.liftMotion &&
      previous.basketRaised !== s.basketRaised
    ) {
      if (!s.visible.some((o) => o.id === 108)) {
        for (const cargo of previous.visible.filter((o) => o.parent === 108)) {
          const count = hits.length
          model(kit, cargo, s, loose)
          hits.splice(count)
        }
      }
      const move = scene.userData.liftMotion
      let start = -1
      move(0)
      transitions.push((now) => {
        if (start < 0) start = now
        const t = T.MathUtils.clamp((now - start) / 1540, 0, 1)
        move(t)
        return t < 1
      })
    }
    if (
      !baking &&
      !onDemand() &&
      !reduceMotion.matches &&
      same &&
      !pose &&
      scene.userData.tie &&
      !previous.ropeTied
    ) {
      const tie = scene.userData.tie(),
        start = elapsed
      transitions.push((now) => tie(now - start))
    }
    if (scene.userData.escape) transitions.push(escape(kit, previous, camera.position))
    if (!baking && !onDemand() && !reduceMotion.matches && !s.epilogue)
      strike = grip(kit, s, same ? previous : undefined)
    if (!baking && !s.epilogue && s.swordGlow) {
      blade = new T.Group()
      blade.name = 'Drawn sword'
      blade.scale.setScalar(0.678)
      blade.rotation.set(-0.874, 0.146, 0.032, 'YXZ')
      elvish(kit, blade, s.swordGlow)
      blade.traverse((o) => {
        o.castShadow = false
        o.receiveShadow = false
      })
      const gleam = new T.PointLight(0x4d99ff, s.swordGlow === 2 ? 2.841 : 0.793, 4.131)
      gleam.userData.portable = true
      gleam.position.set(0, 0.127, 0.082)
      blade.add(gleam)
    }
    if (!baking && !outside && !s.epilogue) handheld = carry(kit, s)
    const ornament =
      !baking && s.here === 5 && s.baubleAt === 238 ? belowNest(kit) : hits.find((g) => g.userData.id === 133)
    await loaded(progress)
    if (s.here === 38 || s.here === 13 || s.visible.some((o) => o.id === 206)) settleBones(scene)
    placeLoot(scene)
    const delivery =
      !baking && !onDemand() && !reduceMotion.matches && same && deliversBauble(previous, s)
        ? ornament
        : undefined
    const dropped = priorFall?.grip && hits.find((g) => g.userData.id === 36 && g.parent === scene)
    const moving = delivery || dropped
    if (!baking) groundContacts(scene, moving)
    const landingShadow = moving ? groundContacts(scene, moving, true) : undefined
    if (priorFall) continueFall(scene, priorFall, dropped, landingShadow?.material)
    if (!s.boat && !s.epilogue) clearance = headroom(scene)
    if (grounds) {
      const outdoorClearance = await grounds.view.prepare(scene, economy(), releaseLater)
      if (outdoorClearance) {
        const other = clearance
        clearance = other ? (x, z) => outdoorClearance(x, z) && other(x, z) : outdoorClearance
      }
    }
    const eye = camera.position
    if (!s.epilogue && ((pose && reset) || (same && !pose)) && !can(eye.x, eye.z)) {
      const [homeX, homeZ] = s.boat && berth ? [berth.x, berth.z] : arrival(s)
      const [x, z] = footing(can, eye.x, eye.z, homeX, homeZ)
      eye.set(x, 1.58, z)
      if (same && !pose) eye.y += scene.userData.ground?.(x, z) ?? 0
    }
    if (s.boat && berth && pose) eye.y = berth.y + 1.702
    if ((!same || pose) && !s.boat) eye.y += scene.userData.ground?.(eye.x, eye.z) ?? 0
    if (delivery) transitions.push(visit(kit, s.here, delivery, eye, elapsed, landingShadow?.material))
    if (s.here === 64 && same && !pose && !baking && !onDemand() && !reduceMotion.matches) {
      const animation = moveMail(kit, previous, s, elapsed)
      if (animation) transitions.push(animation)
    }
    budget = trim(baking ? 513 : software ? 267 : 363)
    if (!baking) await detail(scene, economy())
    batch(scene, orbiting)
    if (fading) scene.add(...fading)
    if (baking) return scene
    // The garden was already batched, including its own collision grid.
    if (grounds) scene.add(grounds.view.layer)
    if (!onDemand() && !reduceMotion.matches && same) {
      const start = elapsed
      if (s.mirrorBroken && !previous.mirrorBroken && scene.userData.shatter) {
        const clock = scene.userData.shatter
        clock.value = 0
        transitions.push((now) => {
          clock.value = Math.min(2, (now - start) * 0.001)
          return clock.value < 2
        })
      }
      if (s.rainbow !== previous.rainbow && scene.userData.spectrum) {
        const front = scene.userData.spectrum
        front.value = previous.rainbow ? 1 : 0
        const pot =
          s.here === 125 && s.rainbow && !previous.visible.some((o) => o.id === 154)
            ? hits.find((o) => o.userData.id === 154)
            : undefined
        const appear = pot ? shimmer(scene, pot) : null
        transitions.push((now) => {
          const t = T.MathUtils.clamp((now - start) / 1460, 0, 1)
          front.value = s.rainbow ? t : 1 - t
          appear?.(t)
          return t < 1
        })
      }
      if (scene.userData.excavate) {
        const dig = scene.userData.excavate()
        transitions.push((now) => dig((now - start) * 0.001))
      }
      if (scene.userData.sluice) {
        const run = scene.userData.sluice.run
        if (run(start)) transitions.push(run)
      }
      for (const g of hits) {
        const id = g.userData.id
        const before = previous.visible.find((o) => o.id === id)
        const after = s.visible.find((o) => o.id === id)
        if (!before || !after) continue
        if (id === 243 && (before.open !== after.open || previous.windowAjar !== s.windowAjar)) {
          for (const pane of g.children.filter((o) => o.userData.travel)) {
            const initial = windowHeight(pane.userData.travel, before.open, previous.windowAjar)
            const final = pane.position.y
            transitions.push((now) => {
              const t = T.MathUtils.clamp((now - start) / (after.open ? 794 : 517), 0, 1)
              pane.position.y = T.MathUtils.lerp(initial, final, t * t * (3 - 2 * t))
              return t < 1
            })
          }
        }
        if (before.open !== after.open) {
          if (g.userData.fold) {
            const set = g.userData.fold
            transitions.push((now) => {
              const t = T.MathUtils.clamp((now - start) / 618, 0, 1)
              const v = t * t * (3 - 2 * t)
              set(after.open ? v : 1 - v)
              return t < 1
            })
          }
          for (const o of g.children.filter((c) => c.userData.hinge)) {
            const a = o.userData.hinge as 'x' | 'y'
            const final = o.rotation[a],
              initial = before.open ? o.userData.angle : 0
            transitions.push((now) => {
              const t = T.MathUtils.clamp((now - start) / 520, 0, 1)
              o.rotation[a] = T.MathUtils.lerp(initial, final, t * t * (3 - 2 * t))
              o.userData.onSwing?.()
              return t < 1
            })
          }
        }
        if (
          id === 157 &&
          s.here === 160 &&
          !previous.visible.some((o) => o.id === 29) &&
          s.visible.some((o) => o.id === 29)
        ) {
          const { x, z } = g.position
          transitions.push((now) => {
            const t = T.MathUtils.clamp((now - start) / 558, 0, 1)
            const f = t * t * (3 - 2 * t)
            g.position.x = f * x
            g.position.z = f * (z + 1) - 1
            return t < 1
          })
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
    if (blade) {
      camera.add(blade)
      scene.add(camera)
    }
    if (strike) {
      camera.add(strike.root)
      scene.add(camera)
      strike.root.traverse((o) => {
        o.castShadow = false
        o.receiveShadow = true
      })
    }
    if (handheld) {
      camera.add(handheld.root)
      scene.add(camera)
    }
    if (blade || handheld || strike) {
      scene.userData.firstPerson = true
      for (const prop of [blade, handheld?.root, strike?.root]) {
        if (!prop) continue
        batch(prop, [])
        prop.traverse((node) => {
          if (node instanceof T.Mesh) {
            node.layers.set(2)
            node.castShadow = false
          }
        })
      }
      scene.traverse((node) => {
        if (node instanceof T.Light) node.layers.enable(2)
      })
    }
    gravel = debris(kit)
    indirect(
      scene,
      lightField,
      await lighting,
      reflections,
      await gloss,
      processing.diffuseGain,
      await skylight,
    )
    shadowLights(scene, station, await depths)
    tintSun(scene, lightField)
    // Keep the direct renderer's shaders small on software and economy
    // devices. If a player enables HDR in this room, install the disk
    // filter before the next reflection or world draw.
    if (lightField.sun.castShadow) {
      const install = () => {
        sunlight(
          scene,
          lightField.sun,
          () => processing.active && level === 0,
          !software && !reduceMotion.matches ? scene.userData.wind : undefined,
        )
        scene.userData.installSunlight = undefined
      }
      if (processing.active && level === 0) install()
      else scene.userData.installSunlight = install
    }
    cutoutCoverage(scene, !!renderer.getContextAttributes().antialias)
    if (!s.epilogue) exits()
    particles = dust(random, outside, lightField)
    scene.add(particles)
    reflections.prepare(scene)
    instanceVisibility(scene)
    targets.prepare(hits, s)
    camera.updateMatrixWorld()
    // Switching on a lantern in a furnished room can change the program
    // for every material, even though the player hasn't moved.
    const relight =
      !same ||
      priorLight?.carrying !== lightField.carrying ||
      !!priorLight?.placedLamp !== !!lightField.placedLamp
    if (relight && warmup && !suspended) await warmup(scene, camera, processing.active)
    dirty = true
    return scene
  }
  // Examine objects using the same geometry as the room. Draw to a small
  // canvas only when it is opened or dragged, even on high-refresh displays.
  let studio: T.WebGLRenderer | undefined
  let checkStudio: (() => void) | undefined
  let inspectTicket = 0
  let previousStudio: T.Scene | undefined
  async function inspectItem(item: Item, parent: HTMLElement) {
    const ticket = ++inspectTicket
    if (previousStudio) {
      previousStudio.traverse((object: any) => {
        if (object.userData.localMap) object.material.map.dispose()
        if (object.isMesh) {
          if (
            !object.geometry.userData.library &&
            ![unitBox, cyl, orb, rock, sheet].includes(object.geometry)
          )
            object.geometry.dispose()
          object.material.dispose()
        }
      })
      previousStudio = undefined
    }
    const studioScene = new T.Scene(),
      things: T.Object3D[] = []
    const makeGroup = (p: T.Object3D, x = 0, y = 0, z = 0, id = 0) => {
      const o = new T.Group()
      o.position.set(x, y, z)
      p.add(o)
      if (id) things.push(o)
      return o
    }
    const cache = mats
    mats = new Map()
    model(
      {
        box,
        mat,
        place: scenery(),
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
    mats = cache
    if (!things.length || !things[0].children.length) return
    previousStudio = studioScene
    if (!studio) {
      studio = new T.WebGLRenderer({ antialias: true, alpha: true })
      if (import.meta.env.PROD) checkStudio = checkPrograms(studio)
    }
    const screen = studio.domElement
    screen.className = 'inspect'
    screen.title = 'Drag to rotate'
    studio.setSize(1016, 452, false)
    parent.append(screen)
    await loaded()
    if (ticket !== inspectTicket || !screen.isConnected) return
    rotateItem(studio, studioScene, things[0], item.id)
    checkStudio?.()
  }
  const screenPoint = new T.Vector3()
  let markers = true
  function fadeSigns(departing?: string) {
    camera.updateMatrixWorld()
    for (const { sprite, dir } of portals) {
      screenPoint.copy(sprite.parent!.position).applyMatrix4(camera.matrixWorldInverse)
      const z = -screenPoint.z
      if (
        !markers ||
        z < 0.62 ||
        (dir === 'east' && scene.userData.escape && scene.userData.flight < 5.052)
      ) {
        sprite.visible = false
        continue
      }
      // Keep distant paths readable while retaining perspective on approach.
      const h = (0.555 * camera.projectionMatrix.elements[5] * innerHeight) / (2 * z)
      const scale = T.MathUtils.clamp(T.MathUtils.clamp(h, 53, 94) / h, 0.34, 2.76)
      sprite.scale.set(1.48 * scale, 0.555 * scale, 1)
      const allowance = (camera.projectionMatrix.elements[0] * 0.42 * scale) / z
      screenPoint.applyMatrix4(camera.projectionMatrix)
      const edge = Math.min(
        1 - Math.abs(screenPoint.x) - allowance,
        1 - Math.abs(screenPoint.y) - allowance * 0.75 * camera.aspect,
      )
      const f = T.MathUtils.smoothstep(edge, -0.02, 0.064) * T.MathUtils.smoothstep(z, 0.62, 1.68)
      // The reticle already names the exit under the player's aim.
      // Keep its pick area, but avoid printing the word twice where
      // the direction marker would overlap the action or progress bar.
      const centred =
        Math.abs(screenPoint.x) * innerWidth < 104 &&
        Math.abs(screenPoint.y * innerHeight + innerHeight * 0.084) < 128
      sprite.material.opacity = dir === departing || (centred && dir === focus) ? 0 : 0.94 * f
      sprite.visible = f > 0.008
    }
  }
  function pick(x: number, y: number) {
    if (state.dark) return 0
    return targets.pick(camera, x, y)
  }
  function turn(x: number, y: number) {
    if (x || y) {
      dirty = true
      handheld?.turn(x, y)
    }
    camera.rotation.y -= x
    camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - y, -1.4, 1.4)
  }
  function can(x: number, z: number): boolean {
    const r = outdoor(state) ? 7.5 : 5.25
    const berth = scene.userData.berth as Berth | undefined
    function nearBoat(x: number, z: number) {
      if (!berth || !scene.userData.raft) return false
      const a = berth.yaw,
        dx = x - berth.x,
        dz = z - berth.z
      const u = dx * Math.cos(a) - dz * Math.sin(a),
        v = dz * Math.cos(a) + dx * Math.sin(a)
      if (state.boat) return Math.abs(u) < 0.673 && Math.abs(v) < 1.351
      return u * u + Math.max(0, Math.abs(v) - 1.023) ** 2 < 1.466 ** 2
    }
    return (
      (state.boat ? nearBoat(x, z) : contour ? contour(x, z) : Math.abs(x) < r && Math.abs(z) < r) &&
      (state.boat || !nearBoat(x, z)) &&
      (state.here !== 5 || (Math.abs(x) < 1.29 && z > -0.74 && z < 4.55)) &&
      (state.here !== 178 || Math.abs(x) < 6.5) &&
      (state.boat || !blocks.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) &&
      (!clearance || clearance(x, z))
    )
  }
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let skipped = false
  function resting() {
    return (
      !dirty && !keys.size && !stick?.x && !stick?.z && onDemand() && !transitions.length && !sounds.length
    )
  }
  function frame(timestamp: number) {
    if (!state || !active || suspended) return
    // A still view must not starve a click on a heavily overloaded
    // machine. Always finish active motion and its sound cues. Track the
    // frame clock while idle so the next input never incurs the whole gap.
    if (resting()) {
      skipped = true
      if (!software) last = timestamp
      return
    }
    dirty = false
    renderer.info.reset()
    const since = last === undefined ? 0 : Math.max(0, timestamp - last)
    last = timestamp
    const dt = Math.min(0.06, since * 0.001)
    elapsed += Math.min(133, since)
    const now = elapsed
    scene.userData.time = now * 0.001
    scene.userData.waveTime = reduceMotion.matches ? 0 : now * 0.001
    const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
    turn(axis('ArrowRight', 'ArrowLeft') * dt * 1.9, axis('ArrowDown', 'ArrowUp') * dt * 1.45)
    const steering = stick && (stick.x || stick.z)
    const destination =
      markers &&
      routes.length &&
      (steering ? pushingForward(stick) : straightAhead(keys)) &&
      !document.hidden &&
      walk?.enabled() &&
      !(scene.userData.escape && scene.userData.flight < 5.052)
        ? approach(routes, camera.position, camera.rotation.y, camera.rotation.x, can)
        : undefined
    if (!destination) stopWalking()
    // The stick already has a length in [0,1]. Only keyboard diagonals
    // need normalising. Both inputs share the same collisions and gait.
    const motion = steering
      ? new vec(stick.x, 0, stick.z)
      : new vec(axis('KeyD', 'KeyA'), 0, axis('KeyS', 'KeyW')).normalize()
    motion
      .applyAxisAngle(new vec(0, 1, 0), camera.rotation.y)
      .multiplyScalar(destination ? 0 : dt * (keys.has('ShiftLeft') ? 5.3 : 2.9))
    stance.stand()
    const p = camera.position
    const berth = scene.userData.berth as Berth | undefined
    let dist = 0
    if (motion.x && can(p.x + motion.x, p.z)) {
      p.x += motion.x
      dist += motion.x ** 2
    }
    if (motion.z && can(p.x, p.z + motion.z)) {
      p.z += motion.z
      dist += motion.z ** 2
    }
    const running = keys.has('ShiftLeft')
    const travel = state.boat ? 0 : Math.sqrt(dist)
    const foot = gait.step(travel, running)
    const groundY = scene.userData.ground?.(p.x, p.z) ?? 0
    const still = reduceMotion.matches
    const animate = !onDemand() && !still
    const phase = animate ? gait.phase : 0
    const lift = animate ? gait.lift(dt, travel, running, keys.has('ControlLeft')) : 0
    const impacts = scene.userData.impacts as Impacts | undefined
    const strike = impacts?.walk(
      Math.min(0.133, since * 0.001),
      Math.abs(groundY) < 0.12 ? foot : 0,
      p.x,
      p.z,
      camera.rotation.y,
      running,
      still,
    )
    if (foot) {
      footfall(foot, !!strike && wetBoot(lightField.room, lightField.wet, strike))
      if (tracks) {
        const { u, v } = strike ?? footStrike(foot, p.x, p.z, camera.rotation.y)
        tracks.press(u, v, camera.rotation.y, foot, running)
      }
    }
    scene.userData.waft?.(still ? 0 : now)
    scene.userData.drops?.(still ? 0 : now)
    scene.userData.clock?.(reduceMotion.matches ? 0 : now)
    if (scene.userData.wind && !reduceMotion.matches && !software) scene.userData.wind.value = now * 0.001
    if (scene.userData.rocking) scene.userData.rocking(scene.userData.waveTime)
    const ground = state.boat && berth ? scene.userData.raft.position.y + 0.102 : groundY
    if (!state.epilogue)
      p.y = T.MathUtils.lerp(
        p.y,
        ground + (keys.has('ControlLeft') ? 1 : 1.6) + lift * bob,
        onDemand() ? 1 : 1 - Math.exp(-12 * dt),
      )
    if (state.here === 11) stance.look()
    scene.userData.traveller?.(camera, dt, animate)
    let next: number | string = 0
    if (!state.dark) {
      if (transitions.length) {
        transitions = transitions.filter((f) => f(now))
        lightField.sun.shadow.needsUpdate = true
        lightField.beam.shadow.needsUpdate = true
        if (lightField.placedLamp) lightField.placedLamp.shadow.needsUpdate = true
      }
      if (sounds.length)
        sounds = sounds.filter((cue) => {
          // Compare with the same millisecond precision as the motion.
          if (now + 0.5 < cue.at) return true
          cue.emit()
          return false
        })
      updateFires(scene)
      scene.userData.updateLamps?.()
      scene.userData.haunt?.(reduceMotion.matches || software ? 0 : now, p)
      // Idle breathing changes silhouettes in a fixed light. Refresh
      // those maps at most fifteen times a second until the eye moves.
      if (!software && orbiting.length && now - lastShadow >= 1000 / 15) {
        lightField.sun.shadow.needsUpdate = true
        lightField.beam.shadow.needsUpdate = true
        if (lightField.placedLamp) lightField.placedLamp.shadow.needsUpdate = true
        lastShadow = now
      }
      if (blade) {
        const cut = blade.userData.cut || 0,
          back = blade.userData.back || 0
        // Carry the edge up through the reticle and let the wrist drop
        // on the follow-through. Recover below the target so it reads
        // as one strike, even as the opponent starts to go down.
        const arc = Math.sin(Math.PI * cut)
        blade.position.x =
          -0.261 * camera.aspect + 0.462 * cut - 0.061 * back + 0.261 * (camera.aspect - 16 / 9) * arc
        blade.position.y =
          -0.36 +
          Math.sin(phase * 0.5) * 0.012 * gait.weight +
          0.061 * back -
          0.092 * cut +
          arc * (blade.userData.returning ? -0.243 : 0.269)
        blade.position.z = -0.806 - 0.154 * cut + 0.074 * back
        blade.rotation.set(
          -0.874 - 0.21 * cut + 0.23 * back - (blade.userData.returning ? 0.318 * arc : 0),
          0.146 - 0.643 * cut,
          0.067 + 0.034 * (Math.cos(phase) - 1) * gait.weight - 0.959 * cut + 0.37 * back,
          'YXZ',
        )
      }
      handheld?.pose(camera.aspect, phase, dt, travel > 0, animate, blade?.userData.cut || 0)
      placeLamp(lightField, camera)
      particles.material.uniforms.clock.value = still ? 0 : now * 0.001
      particles.material.uniforms.scale.value = T.MathUtils.clamp(renderer.domElement.height / 860, 0.76, 2.2)
      particles.rotation.y = still ? 0 : now * 0.000018
      orbiting.forEach((g, i) => {
        if (g.userData.swell) {
          const t = scene.userData.waveTime
          const motion = g.userData.swell(t)
          g.position.y = g.userData.float + motion.height
          g.rotation.set(motion.pitch, 0.19 * Math.sin(t * 0.684), motion.roll, 'YXZ')
          return
        }
        if (g.userData.perform) return g.userData.perform(still ? 0 : now, p)
        const t = (still ? 0 : now) * 0.001 + i
        g.rotation.y = (g.userData.restYaw || 0) + 0.08 * Math.sin(t)
        if (g.userData.float) g.position.y = g.userData.float + 0.12 * Math.sin(t * 1.27)
      })
    }
    // Render updates the camera and object transforms before raycasting.
    // The very first frame matters on devices which render only on demand.
    bearing(state, camera.rotation.y)
    if (portals.length) fadeSigns(destination?.dir)
    if (gravel) gravel(camera, renderer.domElement.height)
    // Use the real frame clock for the sampling interval. The simulation
    // caps its time step, so it can lag far behind a stalled display.
    // After an idle interval only the simulation clock is current.
    // Resume measuring after the next actual pair of draws.
    if (auto && !document.hidden) meter.begin(timestamp, skipped ? 0 : since)
    skipped = false
    try {
      if (processing.active && level === 0) scene.userData.installSunlight?.()
      if (!state.dark) reflections.render(scene, camera, processing.active, now)
      const high = !!(display.active && processing.active && scene.userData.field)
      const depth = processing.render(scene, camera, reduceMotion.matches, high)
      if (markers && portals.length) signs.draw(camera, depth, high)
      if (!display.present(high)) {
        // A rejected external image must never leave the encoded buffer
        // on the screen. Reuse this frame's light without advancing time.
        processing.present(false)
        if (markers && portals.length) signs.draw(camera, depth)
        display.present(false)
      }
    } finally {
      if (auto) meter.end()
    }
    checkWorld?.()
    trackSounds()
    for (const material of releaseLater) material.dispose()
    releaseLater.clear()
    if (!state.dark) {
      next = pick(0, 0)
      const near = portals.find((a) => Math.hypot(a.x - p.x, a.z - p.z) < 0.8)
      if (near) next = near.dir
    }
    if (destination) {
      // Keep the manual target ready for an immediate cancellation.
      focus = next
      const progress = departure.step(destination, since)
      select(destination.dir, progress)
      if (progress >= 1) walk!.enter(destination.dir)
    } else if (next !== focus) {
      // On-demand rendering also needs one frame to retire or restore
      // a sign when the reticle changes on the last frame of motion.
      if (typeof next === 'string' || typeof focus === 'string') dirty = true
      focus = next
      select(next)
    }
  }
  // Three restores its own buffers and programs. Reacquire optional
  // extensions, shadow maps, timer queries and our offscreen passes too.
  // Keep the existing CPU scene, game state and animation time.
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    suspended = true
    stopWalking()
    meter.reset(true)
    processing.release()
    reflections.release()
    signs.release()
    releaseBindings(scene)
    for (const material of releaseLater) material.dispose()
    releaseLater.clear()
    stock.release()
    releaseLibrary()
    tracks?.texture.dispose()
    releaseProbes()
    releaseGeology()
    releaseFlow()
    for (const geometry of [unitBox, cyl, orb, rock, sheet]) geometry.dispose()
    trim(0)
    keys.clear()
    last = undefined
    dirty = true
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    processing.restore()
    meter = makeMeter()
    level = 0
    if (warmup) warmup = preflight(renderer)
    scene.traverse((node) => {
      if (node instanceof T.DirectionalLight || node instanceof T.SpotLight || node instanceof T.PointLight)
        node.shadow.needsUpdate = true
    })
    renderer.shadowMap.needsUpdate = true
    if (state && !state.dark) reflections.prepare(scene)
    resize()
    last = undefined
    keys.clear()
    suspended = false
    dirty = true
  })
  renderer.setAnimationLoop(frame)
  return {
    processing,
    display,
    fieldOfView: (value: number) => {
      camera.fov = value
      camera.updateProjectionMatrix()
      dirty = true
    },
    build,
    encounter(prev: State | null, cmd: string, message: string) {
      if (onDemand() || reduceMotion.matches) return
      if (state.here === 224 && prev?.here === 224 && /^(?:push|press) /.test(cmd)) {
        const control = state.visible.find((o) => o.name.includes('button') && cmd.endsWith(o.name))
        const cap = control && hits.find((o) => o.userData.id === control.id)?.userData.button
        if (cap) {
          const end = cap.position.z
          const from =
            control.id === 63
              ? prev.gateReady
              : control.id === 225
                ? prev.flood !== 0
                : control.id === 212
                  ? prev.roomLit
                  : false
          const start = elapsed
          transitions.push((now) => {
            const t = (now - start) / 314
            cap.position.z =
              T.MathUtils.lerp(from ? 0.061 : 0.101, 0.043, T.MathUtils.smoothstep(t, 0, 0.327)) +
              (end - 0.043) * T.MathUtils.smoothstep(t, 0.384, 1)
            return t < 1
          })
        }
      }
      const tool = cmd.match(/^(?:attack|kill|hit|strike) .+ with (.+)$/)?.[1]
      const animate = tool && strike?.swing(tool, camera.aspect)
      encounter(scene, prev, state, cmd, message, blade, transitions, animate || undefined)
    },
    cycle() {
      const run = scene.userData.pressure
      if (!run || onDemand() || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      let start = -1
      transitions.push((now) => {
        if (start < 0) start = now
        const t = T.MathUtils.clamp((now - start) / 2190, 0, 1)
        run(t)
        return t < 1
      })
    },
    pick,
    // Cues and their motion share the simulation clock.
    scheduleSound(delay: number, emit: () => void, motionOnly: boolean) {
      if (onDemand() || reduceMotion.matches || !transitions.length) {
        if (!motionOnly) emit()
        return
      }
      sounds.push({ at: elapsed + delay, emit })
    },
    soundField() {
      return {
        fires: (scene.userData.braziers ?? []).map((fire: T.PointLight) =>
          fire.getWorldPosition(new vec()).toArray(),
        ),
        landmark: scene.userData.landmark,
      }
    },
    // Called during playback after the camera and object matrices refresh.
    soundPosition(id: number | [number, number, number]): [number, number, number] | undefined {
      if (typeof id !== 'number') {
        const p = camera.worldToLocal(new vec(...id))
        return [p.x, p.y, p.z]
      }
      const target = hits.find((g) => g.userData.id === id)
      if (!target) return undefined
      const point = camera.worldToLocal(target.getWorldPosition(new vec()))
      return [point.x, point.y, point.z]
    },
    inspectItem,
    turn,
    keys,
    quality,
    canAdapt: !software,
    get suspended() {
      return suspended
    },
    showBounce(enabled: boolean) {
      if (!!processing.diffuseGain.value === enabled) return
      processing.diffuseGain.value = Number(enabled)
      reflections.invalidate()
      dirty = true
    },
    stopWalking,
    showMarkers(visible: boolean) {
      stopWalking()
      markers = visible
      dirty = true
    },
    canvas: renderer.domElement,
    canStand: can,
    stats: () => ({
      level,
      mappedLights: scene.userData.mappedLights ?? 0,
      ...budget,
      ...renderer.info.render,
      ...renderer.info.memory,
      programs: renderer.info.programs?.length,
    }),
    pose: () => stance.pose(),
    setBob: (n: number) => (bob = n),
    invalidate: () => {
      dirty = true
    },
    activate: (v: boolean, redraw = false) => {
      if (!active || !v) {
        last = undefined
        if (auto) meter.reset()
      }
      active = v
      stopWalking()
      if (keys.has('ControlLeft') || redraw) dirty = true
      keys.clear()
      if (v) {
        // The composited canvas remains visible behind the pause menu.
        // A stationary view only needs its current prompt restored.
        if (resting()) {
          select(focus)
          return
        }
        focus = -1
        frame(performance.now())
      }
    },
  }
}
