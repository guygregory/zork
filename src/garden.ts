import { oldOak } from './oak'
import { understory } from './understory'
import { rocks } from './geology'
import { surfaceFinish } from './lighting'
import { flowerbed, flints } from './flowerbed'
import { breeze, drift } from './breeze'
import { boundary, mountainSky, ridge } from './woodland'
import { driftwood } from './terrain'
import { pavement } from './stonework'
import * as T from 'three'
import { windPatches } from './visibility'
import { bough, canopy, trees } from './foliage'
import { type Kit, seeded, tiling } from './craft'
import { tex } from './library'
import type { State } from './world'

const pi = Math.PI,
  tau = pi * 2
export function trackX(z: number, room: number) {
  if (room === 64) return 0.426 * Math.sin(z * 0.695) - Math.min(3.491, Math.max(0, (z + 5.287) * 0.291))
  if (room === 85)
    return 0.219 * Math.sin(z * 0.78 + 0.017 * room) + 2.953 * T.MathUtils.smoothstep(-z, -1.137, 5.164)
  return Math.sin(z * 0.478 + room * 0.24) * 0.96 + 0.14 * Math.sin(z * 1.37)
}
export function skydome(k: Kit, s: State) {
  if (s.here === 167) return mountainSky(k)
  if (s.name.includes('House')) return ridge(k, s.here)
  if (/Forest|House|Clearing|Tree|Stone Barrow/.test(s.name)) {
    const clearing = s.here === 128
    const sky = new T.MeshBasicMaterial({
      map: tex(clearing ? 'sunset_forest' : 'forest_slope'),
      side: T.BackSide,
      fog: false,
      depthWrite: true,
    })
    sky.color.setRGB(1.71, 1.627, 1.61)
    const dome = new T.Mesh(new T.SphereGeometry(26, 64, 32), sky)
    // Match the lower edge of the panorama to the same aerial perspective
    // as the understory, including when looking down from the egg branch.
    if (k.scene.fog instanceof T.FogExp2) {
      const fog = k.scene.fog
      sky.onBeforeCompile = (shader) => {
        shader.uniforms.haze = { value: fog.color }
        shader.uniforms.falloff = { value: fog.density }
        shader.vertexShader =
          'varying vec3 backgroundRay;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nbackgroundRay=vec3(modelMatrix*vec4(transformed,1.))-cameraPosition;',
          )
        shader.fragmentShader =
          'uniform vec3 haze; uniform float falloff; varying vec3 backgroundRay;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          float path=(1./gl_FragCoord.w)*falloff;
          // Even a rising sight line passes through several metres of
          // cool air. Let only the high canopy and open sky escape the mist.
          float clearAir=smoothstep(.046,.671,normalize(backgroundRay).y);
          outgoingLight=mix(haze,outgoingLight,mix(exp(-path*path),1.,clearAir));
          #include <opaque_fragment>`,
          )
      }
    }
    dome.rotation.y = clearing ? 2.17 : -0.968
    dome.position.y = 2.54
    dome.userData.noBake = true
    dome.renderOrder = -100
    k.scene.add(dome)
    return
  }
  const sky = tex('sky')
  sky.mapping = T.EquirectangularReflectionMapping
  k.scene.background = sky
  k.scene.backgroundRotation.y = 2.2
  k.scene.backgroundIntensity = 1.66
}
function litter(k: Kit, s: State, house: boolean) {
  const { random, scene, mesh, rock, mat } = k
  const bark = mat(0xb1a083, 'bark_brown_02')
  const colors = [0xb99245, 0x98642b, 0x625733, 0xb9803a, 0x9e5029, 0xa27236]
  const g = new T.BufferGeometry(),
    v: number[] = [],
    c: number[] = []
  const shade = new T.Color()
  // Low curled leaves. The bent midrib and point catch a different highlight
  // than the scalloped edges. Densities follow the sides of the worn track.
  for (let i = 0; i < (house ? 690 : 1420); i++) {
    const z = random() * 18 - 9
    const x = i % 3 ? random() * 18 - 9 : trackX(z, s.here) + (i % 2 ? 1 : -1) * (0.862 + random() * 0.516)
    if (s.here === 160 && Math.abs(x) < 1.146 && Math.abs(z + 1) < 1.146) continue
    const size = 0.048 + random() * 0.126,
      y = 0.014 + random() * 0.008
    const a = random() * tau,
      dx = Math.sin(a) * size,
      dz = Math.cos(a) * size
    shade.setHex(colors[Math.floor(random() * colors.length)])
    for (const d of [-0.232, 0.232]) {
      v.push(
        x - dx * 0.5,
        y,
        z - dz * 0.5,
        x + dx * 0.5,
        y + 0.011,
        z + dz * 0.5,
        x + d * dz,
        y + size * 0.157,
        z - d * dx,
      )
      for (let j = 0; j < 3; j++) {
        const light = [0.59, 0.86, 1][j]
        c.push(shade.r * light, shade.g * light, shade.b * light)
      }
    }
    if (i % 19 === 0) {
      const twig = mesh(scene, rock, bark, x, 0.022, z, 0.037, 0.024, 0.46 * random() + 0.123)
      twig.castShadow = false
      twig.rotation.y = a
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  g.computeVertexNormals()
  const leaves = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  leaves.receiveShadow = true
  scene.add(leaves)
}

// Coordinates along the diagonal trail in the player's local frame.
// Only the story can uncover the last fork in front of the White House.
type Trail = Pick<State, 'here' | 'won'>
function branch(s: Trail) {
  if (s.here === 64 && s.won) return pi * 0.25
  if (s.here === 244) return pi * 0.75
  if (s.here === 221) return pi * 1.25
  return 0
}
function fork(z: number, id: number) {
  if (id === 64) return -0.538 * Math.sin(z * 1.086) - 0.855 * T.MathUtils.smoothstep(z, 5, 8.97)
  if (id === 244) return -0.62 * Math.sin(z * 0.893) - 0.076 * z
  return 0.362 * Math.sin(z * 0.795)
}
function lawn(k: Kit, s: Trail, house: boolean, economy: boolean, yard?: T.Group, verge?: { gap: number }) {
  const { scene, random } = k
  // Seven five-vertex blades per tuft and at most five blooms every
  // eighteenth tuft. Fill the vertex streams directly instead of resizing
  // millions of boxed numbers, then release space reserved for the paths.
  const tuftCount = verge ? 2950 : 8400
  const flowers = Math.ceil(tuftCount / 18) * 5 * 21
  const capacity = (tuftCount * (economy ? 21 : 35) + flowers) * 3
  const v = new Float32Array(capacity),
    c = new Float32Array(capacity),
    n = new Float32Array(capacity)
  const indices = new Uint32Array(tuftCount * (economy ? 21 : 63) + flowers)
  const ends: number[] = []
  let cursor = 0,
    drawn = 0
  const triangle = (a: number, b: number, c: number) => {
    indices[drawn++] = a
    indices[drawn++] = b
    indices[drawn++] = c
  }
  const shade = new T.Color()
  const bearing = branch(s),
    sn = Math.sin(bearing),
    cs = Math.cos(bearing)
  const vertex = (x: number, y: number, z: number, light: number, normalX = 0, normalZ = 0) => {
    v[cursor] = x
    c[cursor] = shade.r * light
    n[cursor++] = normalX
    v[cursor] = y
    c[cursor] = shade.g * light
    n[cursor++] = 0.81
    v[cursor] = z
    c[cursor] = shade.b * light * 0.93
    n[cursor++] = normalZ
  }
  for (let i = 0; i < tuftCount; i++) {
    const z = verge ? random() * 8.939 - 5.761 : random() * 20 - 10,
      x = random() * 21 - 10.5
    if (verge && Math.abs(x) < verge.gap) continue
    if (s.here === 160 && Math.abs(x) < 1.277 && Math.abs(z + 1) < 1.183) continue
    const lane = Math.abs(x - trackX(z, s.here))
    const path = Math.abs(z - 0.27 * Math.sin(x * 0.617))
    const side = s.here === 137 || s.here === 209
    const dist = verge
      ? Math.abs(z + 0.27 * Math.sin(x * 0.617))
      : side || s.here === 244
        ? path
        : Math.min(lane, path + 0.36)
    if (dist < 0.681 + random() * 0.591) continue
    if (house && z < -4.8 && Math.abs(x - (s.here === 85 ? 3.219 : 0)) < 1.648) continue
    const meadow =
      0.67 + 0.311 * Math.sin(z * 2.365 + Math.cos(4.3 * x)) + 0.233 * Math.cos(x * 1.617 + z * 1.18)
    const arc = sn * x + cs * z
    // Flatten the grass where the new path is revealed. Keep consuming
    // the same random sequence so no trees or flowerbeds jump between visits.
    const edge = bearing && arc > 0 ? Math.abs(cs * x - sn * z - fork(arc, s.here)) : 100
    const margin = side && z > 0 ? Math.min(edge, lane) : edge
    // Tall blades used to poke through the floor when looking in from
    // the sill. Keep the same random stream for the rest of the garden.
    const inside = house && z < (side ? -5.833 : -6.258) && Math.abs(x) < (side ? 4.33 : 5.27)
    const cut = !!verge || (!inside && margin > 0.513 && (!yard || (z > -5.994 && x > -7.1)))
    const h = (0.137 + random() ** 2 * 0.436) * Math.min(1, (dist - 0.57) * 1.43) * meadow
    const start = drawn,
      first = cursor
    const tint = 0.196 + 0.043 * Math.cos(0.897 * x - 0.841 * z)
    const warmth = random() > 0.91
    for (let j = 0; j < 7; j++) {
      const angle = random() * tau,
        xx = Math.sin(angle),
        zz = Math.cos(angle),
        r = 0.117 * random()
      const ax = x + r * xx,
        az = z + r * zz
      const u = h * (0.614 + 0.537 * random())
      const w = (0.005 + 0.011 * random()) * Math.min(1, u * 8)
      const sideX = -zz * w,
        sideZ = xx * w
      const lean = u * (0.3 + 0.627 * random())
      shade.setHSL(
        warmth ? 0.132 : tint + (random() - 0.5) * 0.05,
        0.28 + random() * 0.374,
        0.217 + random() * 0.161,
      )
      const base = cursor / 3
      if (economy) {
        // A single tapered triangle in software. Keep the same integrated
        // width and the same root, tip and random sequence as the curved
        // blade. Fewer stems at the perimeter still carry every bloom.
        const edge = x * x + z * z > 23
        if (edge && j > 3) continue
        const width = edge ? 1.637 : 1.348
        vertex(ax - sideX * width, -0.024, az - sideZ * width, 0.206, xx, zz)
        vertex(ax + sideX * width, -0.024, az + sideZ * width, 0.206, xx, zz)
        vertex(ax + lean * xx + 0.113 * u, u, az + lean * zz, 1.26, 0.419 * xx, 0.419 * zz)
        triangle(base, base + 1, base + 2)
        continue
      }
      vertex(ax - sideX, -0.024, az - sideZ, 0.155, xx, zz)
      vertex(ax + sideX, -0.024, az + sideZ, 0.155, xx, zz)
      const bx = ax + lean * 0.224 * xx,
        bz = az + lean * 0.224 * zz
      vertex(bx - sideX * 0.738, u * 0.61, bz - sideZ * 0.738, 0.732, 0.687 * xx, 0.687 * zz)
      vertex(bx + sideX * 0.738, u * 0.61, bz + sideZ * 0.738, 0.745, 0.687 * xx, 0.687 * zz)
      vertex(ax + lean * xx + 0.113 * u, u, az + lean * zz, 1.26, 0.419 * xx, 0.419 * zz)
      triangle(base, base + 1, base + 2)
      triangle(base + 2, base + 1, base + 3)
      triangle(base + 2, base + 3, base + 4)
    }
    if (i % 18 || meadow < 0.55 || dist > 3.57) {
      if (!cut) {
        drawn = start
        cursor = first
      } else ends.push(drawn)
      continue
    }
    const petals = i % 5 === 0 ? 0xb38eac : i % 3 === 0 ? 0xffc447 : 0xfff7d7
    for (let q = 0; q < 5; q++) {
      const ox = x + (random() - 0.5) * 0.516,
        oz = z + (random() - 0.5) * 0.41
      const oy = 0.158 + h * 0.678 + random() * 0.139
      shade.setHex(0x536334)
      const base = cursor / 3
      vertex(ox - 0.006, 0, oz, 0.38)
      vertex(ox + 0.006, 0, oz, 0.38)
      vertex(ox + 0.06, oy, oz, 1)
      triangle(base, base + 1, base + 2)
      const width = 0.024 + random() * 0.03
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6,
          at = cursor / 3
        shade.setHex(0xfda51b)
        vertex(ox + 0.06, oy, oz, 0.85)
        shade.setHex(petals)
        for (let t = 0; t < 2; t++) {
          const b = a + t * 0.814
          vertex(
            ox + 0.06 + width * Math.sin(b),
            oy + 0.009 + 0.019 * Math.sin(b),
            oz + width * Math.cos(b),
            1,
          )
        }
        triangle(at, at + 1, at + 2)
      }
    }
    if (!cut) {
      drawn = start
      cursor = first
    } else ends.push(drawn)
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.BufferAttribute(v.slice(0, cursor), 3))
  geom.setAttribute('color', new T.BufferAttribute(c.slice(0, cursor), 3))
  geom.setAttribute('normal', new T.BufferAttribute(n.slice(0, cursor), 3))
  geom.setIndex(new T.BufferAttribute(indices.slice(0, drawn), 1))
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  breeze(scene, m, true)
  const grass = new T.Mesh(geom, m)
  windPatches(grass, ends)
  grass.receiveShadow = true
  const ground = yard ?? scene
  ground.add(grass)
}
function lane(k: Kit, s: Trail, cross = false, bearing = 0, yard?: T.Group, gap = 0) {
  const partial = !!bearing || (!cross && (s.here === 137 || s.here === 209))
  const geom = new T.PlaneGeometry(3.49, 27, 16, 135)
  const positions = geom.getAttribute('position'),
    uv = geom.getAttribute('uv')
  const rgba = []
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = -positions.getY(i)
    const X =
      x * (partial ? 0.623 : 1) +
      (bearing ? fork(z, s.here) : cross ? 0.27 * Math.sin(z * 0.617) : trackX(z, s.here))
    const edge =
      Math.abs(x) * 0.916 +
      0.198 * Math.sin(z * 2.611) +
      0.117 * Math.cos(z * 6.711 + x * 2) +
      k.random() * 0.31
    const well =
      s.here === 160
        ? T.MathUtils.smoothstep(
            Math.max(Math.abs(cross ? z : X), Math.abs(1 + (cross ? -X : z))),
            0.909,
            1.421,
          )
        : 1
    const span = partial ? T.MathUtils.smoothstep(z, -0.079, 0.712) : 1
    const opacity = (1 - T.MathUtils.smoothstep(edge, 0.719, 1.643)) * well * span
    positions.setX(i, X)
    positions.setZ(
      i,
      0.006 + Math.sin(z * 3.243 + x * 6.217) * 0.003 + (cross ? -0.004 : bearing ? 0.003 : 0),
    )
    uv.setY(i, z * 0.234)
    const shade = 0.735 + 0.265 * k.random()
    rgba.push(shade, shade, shade, opacity)
  }
  geom.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  geom.computeVertexNormals()
  const path = k.mat(0xb39872, 'grass_path_2').clone()
  path.vertexColors = path.transparent = true
  path.depthWrite = false
  if (yard && !cross) {
    // First 37 rows are behind the plane of the window.
    const start = 37 * 16 * 6
    geom.setDrawRange(start, geom.index!.count - start)
  }
  if (gap) {
    const triangles = geom.index!.array
    const edge = Math.floor((13.5 - gap) * 5) * 16 * 6
    geom.setIndex([...triangles.slice(0, edge), ...triangles.slice(-edge)])
  }
  const model = k.mesh(yard ?? k.scene, geom, path, 0, 0, 0, 1, 1, 1)
  model.rotation.x = -pi * 0.5
  model.rotation.y = bearing || (cross ? pi * 0.5 : 0)
  model.rotation.order = 'YXZ'
  model.castShadow = false
}

// The smaller side windows look across the worn path that follows the
// foundation. The kitchen projects through the middle of the eastern run.
export function gardenBorder(kit: Kit, row: T.Group, id: number, side: number, wing: boolean) {
  const k = seeded(kit, 32931 + side)
  const strip = k.group(row, 0, 0, -9.563)
  const outside = { here: 137, won: false }
  lane(k, outside, true, 0, strip, wing ? 3.663 : 0)
  lawn(k, outside, false, !!k.scene.userData.economy, strip, { gap: wing ? 3.984 : 0 })
  if (id === 187) return
  const plants = wing ? [-5.346, -4.369, 4.478, 5.601] : side === 3 ? [-2.463, 0.337, 3.366] : [-2.662, 2.36]
  flowerbed(k, 3088 + side, { row, plants })
}

// Face the path the player came in on. Reuse the two tracks, plants and
// key trees from Behind House, looking along the path in the other direction.
// The indoor set has a larger window. Match its jambs and sill before
// placing the outdoor geometry so the perspective holds as you approach it.
export function backGarden(kit: Kit) {
  const k = seeded(kit, 85)
  const { scene, place, random } = k
  const outside = { here: 85, won: false }
  const scale = 2.39 / 1.703,
    height = 2.51 / 1.619
  const yard = k.group(scene, 3.228 * scale, 2.235 - 1.664 * height, -5.662 - 6.44 * scale)
  yard.rotation.y = pi
  yard.scale.set(scale, height, scale)
  lane(k, outside, false, 0, yard)
  lane(k, outside, true, 0, yard)
  lawn(k, outside, true, !!scene.userData.economy, yard)
  const bushes = canopy(k, yard)
  for (let j = 0; j < 11; j++) {
    const x = 1.96 + 0.372 * j
    if (Math.abs(x - 3.216) < 1.012) continue
    bushes.crown(
      x,
      -0.046,
      -5.574 + random() * 0.384,
      0.762 + random() * 0.444,
      0.68 + random() * 0.63,
      58,
      1.17,
    )
  }
  // Keep clear sight of the crossing and let the shoulders of the path
  // disappear into the woods. The cards behind them start beyond the lawn.
  for (let i = 0; i < 58; i++) {
    const z = random() * 7.73 + 3.21
    const x = (i % 2 ? 1 : -1) * (2.296 + random() * 9)
    const r = 0.766 + random() * 1.676
    bushes.crown(x, -0.096, z, r, r * (0.546 + 0.637 * random()), 39, 1.27)
  }
  for (const d of [-1, 1]) {
    place(yard, 'rock_moss_set_01', d * 4.719, -0.136, -4.62, 1.38, random() * tau, 'max', d + 2)
    place(yard, 'shrub_02', d * 6.46, -0.04, 2.297, 1.739, random() * tau, 'y', 1)
    for (let j = 0; j < 7; j++)
      bushes.crown(d * (5.667 + 0.741 * random()), -0.062, j * 0.389 - 4.766, 0.873, 0.896, 32, 1.3)
  }
  bushes.finish()
  place(yard, 'tree_small_02', 5.67, 0, 6.9, 10.814, 2.731)
  place(yard, 'tree_small_02', -7.922, 0, 4.23, 11.8, 0.73)
}

export function garden(k: Kit, s: State, economy = false) {
  const { scene, group, mat, mesh, box, place, rock, block, random } = k
  const id = s.here,
    house = s.name.includes('House')
  const up = id === 5
  const ground = up ? -4 : 0
  const meadow = house || id === 128 || id === 160 || id === 244
  const regular = id !== 137 && id !== 209 && id !== 244
  const layer = tiling(
    mat(meadow ? 0xb6bb94 : 0xceceba, meadow ? 'forest_leaves_02' : 'forest_ground_04'),
    5.33,
  )
  const soil =
    id === 160 && s.visible.some((o) => o.id === 29)
      ? pavement(k, layer, [{ x: 0, z: -1, width: 1.738, length: 1.738 }], 39)
      : box(scene, layer, 0, ground - 0.106, 0, 77, 0.2, 77)
  soil.castShadow = false
  // Contact stamps are built before the retained landscape is attached.
  // Publish this receiver without walking the entire canopy on each turn.
  scene.userData.soil = soil
  // The distant tree line comes from a forest panorama. Near silhouettes
  // belong to real geometry, with parallax through the understory.
  if (!up) {
    if (regular) lane(k, s)
    else if (id !== 244) lane(seeded(k, 14), s)
    lane(k, s, true)
    const yaw = branch(s)
    if (yaw) lane(seeded(k, 77), s, false, yaw)
    lawn(k, s, house, economy)
    litter(k, s, house)
    drift(k, house)
    flints(k, id, trackX)
    if (house) flowerbed(k, id)
  }
  const b = trees(k)
  const shrubs = canopy(k, scene)
  const needles = canopy(k, scene, true)
  const shelf = understory(k, s, ground, trackX)
  const moss = surfaceFinish(mat(0xc9c9a9, 'mossy_rock', 1.17), 'erosion')
  const bark = mat(0xc8b59a, 'jolcham_oak_bark_01').clone()
  bark.vertexColors = true
  for (let j = 0; j < 87; j++) {
    const a = (j * tau) / 87 + random() * 0.19
    const r = 9.637 + random() * 6.81,
      z = Math.cos(a) * r
    let x = Math.sin(a) * r
    if ((id === 167 || id === 87) && x > 1.41 && Math.abs(z) < 5.82) continue
    if (house && z < -5.58 && Math.abs(x) < 5.3) continue
    if (
      house &&
      ((z > 4.6 && Math.abs(x - trackX(z, id)) < 2.26) ||
        Math.abs(z) < 1.73 ||
        (id === 64 && x > 4 && Math.abs(x - z + 1.5) < 2.7))
    )
      continue
    const w = 2.47 + random() * 2.61
    // Keep the whole spray, including the bent leaf tips, outside the
    // open kitchen. Moving the crown preserves all later seeded plants.
    if (id === 85 && z < -5.6 && Math.abs(x) < 5.13 + 0.718 * w) x = Math.sign(x) * (5.13 + 0.718 * w)
    const base = shelf(x, z)
    const mound = mesh(
      scene,
      rocks[j % 5],
      moss,
      x,
      base - 0.169,
      z,
      w * 0.637,
      w * (0.253 + random() * 0.198),
      w * 0.583,
    )
    mound.rotation.set(0.217 * Math.sin(a * 4.61), -a, 0.283 * Math.cos(2.1 * a))
    if (j % 3 !== 0) shrubs.crown(x, base - 0.1, z, w * 0.55, w * 0.481, 60, 1.32)
    if (j % 4 === 1) {
      const h = 10 + random() * 6.444
      bough(
        scene,
        bark,
        [
          [x, ground - 0.51, z],
          [x + 0.24, 2, z + 0.06],
          [x - 0.3, h * 0.51, z - 0.26],
          [x + 0.642, h, z],
        ],
        [0.453, 0.372, 0.281, 0.047],
        8,
      )
      for (let i = 0; i < 6; i++) {
        const height = h * (0.303 + i * 0.119)
        needles.crown(x, height, z, 2.81 - 0.286 * i, 2.32, 36, 1.282)
      }
    }
  }
  if (house) {
    if (id === 64) scene.userData.mouths = { west: { a: -2.731, r: 8.362 }, sw: { a: 2.493, r: 7.268 } }
    b.trunk(-7.88, -2.32, 13.32, 0.534)
    b.trunk(7.57, -5.41, 11.94, 0.457)
    // A third crown breaks up the sidelight on the porch and the path.
    place(scene, 'tree_small_02', -7.922, 0, 4.23, 11.8, 0.73)
    place(scene, 'tree_small_02', 5.67, 0, 6.9, 10.814, 2.731)
    block(5.67, 6.9, 0.91, 0.98)
    for (let d of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        const x = d * (1.96 + j * 0.372),
          z = -5.731 + random() * 0.493
        if (id === 85 && Math.abs(x - 3.216) < 1.012) continue
        shrubs.crown(x, -0.046, z, 0.793 + random() * 0.488, 0.645 + random() * 0.68, 58, 1.17)
        if (j % 4 === 0) place(scene, 'shrub_02', x, 0, z + 0.249, 0.779 + random() * 0.67, j, 'y', j + d + 1)
      }
      place(scene, 'rock_moss_set_01', d * 4.719, -0.136, -4.62, 1.38, random() * tau, 'max', d + 2)
      place(scene, 'shrub_02', d * 6.46, -0.04, 2.297, 1.739, random() * tau, 'y', 1)
    }
    if (id === 137 || id === 209) {
      const pile = group(scene, id === 137 ? 2.678 : -2.31, 0.024, -5.79)
      for (let j = 0; j < 15; j++) {
        const log = mesh(
          pile,
          k.cyl,
          bark,
          (j % 6) * 0.328 - 0.946,
          0.113 + Math.floor(j / 6) * 0.28,
          random() * 0.121,
          0.322,
          0.926,
          0.312,
        )
        log.rotation.x = pi * 0.5
        log.rotation.z = random() * 3
      }
      block(pile.position.x, pile.position.z, 2, 0.976)
    }
  } else {
    const count = meadow ? 4 : 6
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.3 + random() * 0.517) * tau) / count
      const r = meadow ? 8.11 : 6.46 + random() * 2.534
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r
      if (Math.abs(x) < 1.52 || Math.abs(z) < 1.4 || (id === 167 && x > 0 && Math.abs(z) < 3.36)) continue
      b.trunk(x, z, 12.32 + random() * 3.35, 0.295 + random() * 0.243, false, ground)
      shrubs.crown(x, ground, z, 2.23, 1.39, 61)
    }
    for (const d of [-1, 1]) {
      place(
        scene,
        'tree_small_02',
        d * (4.882 + random() * 0.65),
        ground,
        -6.84,
        11.642 + random() * 2.03,
        random() * tau,
      )
      block(d * 5.13, -6.84, 1.269, 0.91)
    }
    if (up) {
      // Layers of soft pine branches below the perch.
      for (let i = 0; i < 64; i++) {
        const a = ((i + random()) * tau) / 64,
          r = 13 + random() * 7
        const x = r * Math.cos(a),
          z = r * Math.sin(a)
        for (let j = 0; j < 3; j++) needles.crown(x, -3.28 + 1.792 * j, z, 4.2 - 0.633 * j, 2.161, 51, 1.424)
      }
    }
    if (id === 238 || up) {
      oldOak(k, ground)
      if (up) {
        for (let j = 0; j < 9; j++)
          shrubs.crown((j % 2 ? 1 : -1) * (2 + random() * 2), -2.4, random() * 12 - 6, 2, 3.38, 97)
      }
    }
    if (!up) {
      const d = id % 2 ? 1 : -1
      place(scene, 'tree_stump_01', d * 2.848, -0.09, -2.61, 1.07, random() * tau)
      block(d * 2.848, -2.61, 0.776, 0.857)
      driftwood(k, scene, () => ground, -d * 4.753, -4.832, 3.943, random() * 0.839)
      place(scene, 'root_cluster_01', d * 4.228, -0.172, 2.341, 2.411, random() * tau, 'max')
      for (let i = 0; i < 9; i++) {
        const x = (i % 2 ? 1 : -1) * (3.03 + random() * 3.857)
        const z = random() * 12.68 - 6.26
        if (Math.abs(z) < 1.11) continue
        const w = 0.61 + random() * 1.934
        place(scene, 'rock_moss_set_01', x, -0.13, z, w, random() * tau, 'max', i)
        if (w > 1.12) block(x, z, w * 0.699, w * 0.69)
        shrubs.crown(x, 0, z + 0.23, 1.12, 0.968, 47)
      }
    }
  }
  for (let i = 0; i < 48; i++) {
    const z = random() * 14 - 7,
      d = i % 2 ? 1 : -1
    const x = trackX(z, id) + d * (1.51 + random() ** 2 * 3.728)
    if (Math.abs(z) < 0.93 || (id === 64 && Math.hypot(x - 0.98, z - 0.32) < 0.917)) continue
    const h = 0.336 + random() * 0.467
    if (i % 4 === 2) place(scene, 'shrub_02', x, ground - 0.029, z, h * 1.219, random() * tau, 'y', i % 3)
    else place(scene, 'fern_02', x, ground - 0.032, z, h, random() * tau, 'y', i)
  }
  if (!house) boundary(k, s, b, shrubs, shelf)
  b.finish()
  shrubs.finish()
  needles.finish()
}
