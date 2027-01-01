import * as T from 'three'
import { type Kit, seeded, localLight } from './craft'
import { surfaceFinish } from './lighting'
import { wrapSurface } from './wrapped'
import { reuse } from './visit'
import { land, crags, smooth } from './terrain'
import { rocks } from './geology'
import type { Altitude } from './terrain'

type Form = 'stalactite' | 'boss' | 'column'
const pi = Math.PI,
  tau = 2 * pi

// In plan, the split is much longer along the chasm than across it.
// Trace a ring on the roof and then climb the sides of a real shaft.
// Its upper end leans towards the sun. Continue the lower ring out to
// the walls so the daylight and the ceiling share one unbroken edge.
export function fissure(
  kit: Kit,
  rock: T.MeshStandardMaterial,
  chasm: T.Group,
  width: number,
  cx: number,
  roof: Altitude,
) {
  const k = seeded(kit, 42714 + Math.trunc(cx * 13))
  const { mesh, random } = k
  const { sun } = kit.lightField
  const local = sun.position
    .clone()
    .sub(sun.target.position)
    .applyQuaternion(chasm.quaternion.clone().invert())
  const cz = -3.586
  const n = 208,
    wall = 42,
    rows = 97
  const shape = new T.PlaneGeometry(1, 1, n, rows)
  const { position: p, uv } = shape.attributes
  const color: number[] = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * tau,
      u = Math.cos(a),
      v = Math.sin(a)
    const run = 2.347 * u
    const end = Math.min(
      (38.728 + (u > 0 ? -cx : cx)) / Math.max(0.0001, Math.abs(run)),
      (9.867 + (v > 0 ? -cz : width + cz)) / Math.max(0.0001, Math.abs(v)),
    )
    const cut =
      2.266 +
      0.624 * land(cx + u * 1.831, v * 2.678) +
      0.28 * land(u * 7.114, cx + v * 5.612) +
      0.178 * crags(u * 17.6, v * 13.614)
    const slip = land(3.115 * u, 2.981 * v)
    const arch = roof(cx + run * cut, cz + v * cut)
    for (let j = 0; j <= rows; j++) {
      const rise = Math.max(0, 1 - j / wall),
        t = Math.max(0, (j - wall) / (rows - wall))
      const slope = t * (0.263 + 0.737 * t)
      const taper = 1 - smooth(t, 0.104, 0.664)
      const vein = crags(u * 9.736 + rise, v * 8.531 - 0.046 * j)
      const lamina = j * 0.149 + 0.859 * slip + 0.482 * vein
      const seam = 1 - smooth(Math.abs(lamina - Math.round(lamina)), 0, 0.144)
      const step = (0.167 * vein + 0.118 * seam + 0.066 * land(i * 0.74, j * 0.63)) * taper
      const r = cut + slope * (end - cut) + 1.096 * rise ** 2 + step
      const lift = rise * (5.328 + slip * 0.763 + 0.46 * vein)
      const x = cx + run * r + (local.x * lift) / local.y
      const z = cz + v * r + (local.z * lift) / local.y
      const y = (rise > 0 ? arch : roof(x, z)) + lift + (0.247 * slip + 0.095 * vein - 0.114 * seam) * taper
      const index = i + j * (n + 1)
      p.setXYZ(index, x, y, z)
      uv.setXY(index, (x + rise * u * 4.633) / 5.621, (z + rise * v * 4.119) / 5.621)
      const growth = smooth(rise, 0.41, 1) * smooth(0.27 * slip + vein, -0.527, 0.6)
      const a0 = 0.82 + 0.234 * vein - 0.24 * seam + 0.157 * taper
      color.push(a0 * (0.889 - 0.31 * growth), a0 * (0.954 + 0.153 * growth), a0 * (1 - 0.492 * growth))
    }
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  wrapSurface(shape)
  const rim = rock.clone()
  rim.vertexColors = true
  rim.side = T.DoubleSide
  mesh(chasm, shape, rim, 0, 0, 0, 1, 1, 1)
  // Pull the roots of these deposits from vertices on the shaft itself.
  for (let j = 0; j < 56; j++) {
    const i = Math.floor(random() * n) + (n + 1) * (wall - 3 + Math.floor(6 * random()))
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const w = 0.071 + random() ** 2 * 0.431,
      h = 0.283 + random() ** 1.717 * 2.531
    mesh(chasm, deposition(k, 'stalactite', j % 5), rock, x, y - h, z, w, h + 0.532, w)
    const lip = mesh(chasm, rocks[j % 5], rock, x, y, z, w * 2.983, w * 1.676, w * 2.693)
    lip.rotation.set(0.18 * j, -0.377 * j, 0.27)
  }
}

// The sides of a cave deposit grow along the paths of successive drops.
// Flutes run all the way from roof to floor. Horizontal lips, oxides and
// small white bands at the water line follow the same distorted height.
export function deposition(k: Kit, kind: Form, seed: number) {
  return reuse(k, 'sinter/' + kind + '/' + seed, () => {
    const tall = kind === 'column'
    const wide = kind === 'boss'
    const n = tall ? 59 : wide ? 18 : 12,
      rows = tall ? 69 : wide ? 17 : 15
    const geo = new T.PlaneGeometry(1, 1, n, rows)
    const { position: p, uv } = geo.attributes
    const colour = []
    const h = tall ? 13.766 : wide ? 2.768 : 3.711
    const period = tall ? 13 + (seed % 5) : 4 + (seed % 3)
    for (let j = 0; j <= rows; j++) {
      const v = 1 - j / rows
      const t = wide ? 1 - v : v
      const base = wide
        ? Math.sqrt(t) * (0.579 + 0.45 * t ** 3)
        : 0.033 + 0.348 * t ** 0.79 + 0.623 * t ** 3.646
      const shaft = 0.578 + 0.676 * v ** 6 + 1.063 * (1 - v) ** 6 + 0.167 * land(v * 3.22, seed)
      const offset = 0.101 * Math.cos(t * 3.615 + seed) + 0.184 * (t - 0.52) * Math.sin(seed)
      for (let i = 0; i <= n; i++) {
        const u = (i % n) / n,
          a = tau * u
        const x = Math.sin(a),
          z = Math.cos(a)
        const warp = 0.136 * Math.sin(3 * a + seed) + 0.113 * Math.sin(8 * v + seed + 2 * x)
        const height = h * v + 0.037 * warp + 0.031 * x + 0.062 * z
        const rib = 0.5 + 0.5 * Math.cos(period * (a + warp * 0.41) + seed)
        const vein = land(3.743 * x + seed + 0.226 * height, 3.743 * z - 0.136 * height)
        const lip = 0.5 + 0.5 * Math.cos(height * 16.41 + 1.42 * vein + seed)
        const coarse = 0.718 + 0.229 * rib ** 2 + 0.214 * vein + 0.051 * Math.cos(3 * a - 4 * v)
        const r = (tall ? shaft : base) * coarse * (0.984 + 0.082 * lip ** 4)
        const idx = (n + 1) * j + i
        p.setXYZ(idx, x * r + offset, v + 0.083 * warp * t * (1 - t), z * r * (0.93 + 0.127 * Math.sin(seed)))
        uv.setXY(idx, (i / n) * (tall ? 2 : 1), height * 0.385)
        const ash = land(seed + 0.7, height * 2.66)
        const shade =
          (0.632 + 0.471 * rib + 0.293 * lip + 0.162 * vein) * (0.724 + 0.372 * smooth(ash, -0.78, 0.68))
        const ochre = smooth(ash + 0.58 * vein, 0.167, 0.986)
        colour.push(shade * (1 + 0.136 * ochre), shade * (1 - 0.237 * ochre), shade * (1 - 0.486 * ochre))
      }
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
    wrapSurface(geo)
    return geo
  })
}

// Follow the same contour at the head of each drip and on the solid
// underneath. The lip curls down and back in before the rock face falls
// away, exposing little shelves where the harder layers resist erosion.
function brim(yAt: (x: number) => number, zAt: (x: number) => number) {
  const sections = [
    [-6.517, 0.272],
    [-3.641, 0.282],
    [-1.44, 0.117],
    [0.126, 0.16],
    [0.819, 0.208],
    [1.347, 0.153],
    [1.919, 0.113],
    [1.974, 0.017],
    [1.917, -0.133],
    [1.843, -0.477],
    [1.736, -0.573],
    [1.211, -0.618],
    [1.168, -0.759],
    [1.216, -0.89],
    [0.479, -1.253],
    [0.381, -1.621],
    [0.506, -1.66],
    [0.476, -1.917],
    [-0.134, -1.972],
    [-0.441, -2.647],
    [-1.117, -4.172],
    [-1.781, -6.161],
    [-0.74, -8.827],
    [-2.031, -12.052],
    [-1.283, -16.591],
    [-1.459, -20.911],
    [-1.024, -30.944],
  ]
  const cols = 212,
    geo = new T.PlaneGeometry(1, 1, cols, sections.length - 1)
  const { position: p, uv } = geo.attributes
  const color: number[] = []
  sections.forEach(([z, y], j) => {
    const underside = 1 - smooth(y, -0.941, -0.471)
    for (let i = 0; i <= cols; i++) {
      const idx = j * (cols + 1) + i
      const x = (i / cols - 0.5) * 33.44
      const q = crags(x * 1.441, z + 2.19 * y)
      const scour = 0.314 * land(x * 0.821, y * 0.471) + 0.182 * land(x * 4.67, y * 0.74)
      const edge = zAt(x) + z + (0.32 + underside) * scour
      p.setXYZ(idx, x, yAt(x) + y + 0.076 * q, edge)
      uv.setXY(idx, x * 0.37, (y - z) * 0.291)
      const a = (0.677 + q * 0.36 + 0.239 * scour) * (1 - 0.686 * underside)
      color.push(a, a * 0.907, a * 0.714)
    }
  })
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.computeVertexNormals()
  return geo
}

// A natural balcony clings to the *opposite* wall. Sharply illuminated
// ribs at its lip give scale to the gulf. There is no crossing here.
export function organPipes(kit: Kit, chasm: T.Group, width: number, diagonal: boolean, roof: Altitude) {
  const k = seeded(kit, diagonal ? 8461 : 7461)
  const { group, mat, mesh, random } = k
  const glaze = surfaceFinish(mat(0xf3d6a9, 'marble_cliff_04'), 'wear')
  glaze.roughness = 0.327
  glaze.vertexColors = true
  const ivory = surfaceFinish(mat(0xebefcf, 'marble_cliff_02'), 'wear')
  ivory.vertexColors = true
  ivory.roughness = 0.391
  const shale = surfaceFinish(mat(0x68665f, 'dark_rock_02'), 'erosion')
  const stone = surfaceFinish(mat(0xc0b3a6, 'rock_boulder_cracked'), 'erosion')
  shale.userData.outcrop = stone.userData.outcrop = true
  const root = group(chasm, diagonal ? -0.711 : 3.814, 0, -width * 0.731)
  const zAt = (x: number) => 0.911 * Math.sin(x * 0.527) + 0.541 * land(x * 0.437, 2.614)
  const yAt = (x: number) => -2.881 + 0.111 * x + 0.828 * crags(x * 0.311, 1.413)
  const bed = stone.clone()
  bed.vertexColors = true
  mesh(root, brim(yAt, zAt), bed, 0, 0, 0, 1, 1, 1)
  for (let j = 0; j < 8; j++) {
    const x = (j - 3.5) * 3.907
    const z = zAt(x),
      y = yAt(x)
    for (let m = 0; m < 5; m++) {
      const w = 4.18 + random() * 2.646
      const tooth = mesh(
        root,
        rocks[(m + 3 * j) % 5],
        m === 1 ? stone : shale,
        x - 0.197 * m + random() * 0.316,
        y - 0.722 * m,
        z - 0.351 * m - 0.587,
        w,
        1.034 + random() * 1.713,
        4.863 + random() * 1.23,
      )
      tooth.rotation.set(-0.044 - 0.193 * random(), 0.581 * random(), 0.091 * Math.sin(j))
    }
    for (let i = 0; i < 6; i++) {
      const w = 1.843 + random() * 3.686
      const support = mesh(
        root,
        rocks[(i + j) % 5],
        i % 3 ? shale : stone,
        x - 0.644 + random() * 1.138,
        y - 4.093 - 2.337 * i,
        z - 0.763 - i * 0.317,
        w,
        4.512,
        4.218 + random(),
      )
      support.rotation.set(0.114, -0.263 + random() * 0.617, 0.18 * Math.sin(j * 7.491))
    }
    // Leave two openings where light can graze the edge of the next spur.
    if (j === 2 || j === 5) continue
    const waist = 0.649 + 0.776 * random()
    const core = mesh(
      root,
      deposition(k, 'column', j),
      j % 2 ? glaze : ivory,
      x,
      y - 0.914,
      z,
      waist,
      18.277 - y,
      waist,
    )
    core.rotation.y = j * 1.257
    for (let i = 0; i < 13; i++) {
      const a = 2.3999 * i + random() * 0.57
      const r = waist * (0.544 + random() * 0.791),
        u = x + r * Math.sin(a),
        v = Math.min(z + r * Math.cos(a), zAt(u) + 1.393)
      const h = 1.471 + random() ** 1.641 * 4.932,
        w = 0.116 + random() * 0.42
      const m = i % 3 ? glaze : ivory
      const scale = mesh(root, deposition(k, 'boss', i % 5), m, u, yAt(u) - 0.518, v, w, h, w * 1.081)
      scale.rotation.z = 0.119 * (random() - 0.5)
      const ceiling = 1.933 + random() * 7.416
      const back = diagonal ? Math.min(v, 1.197) : v
      const top = roof(root.position.x + u, root.position.z + back)
      mesh(
        root,
        deposition(k, 'stalactite', i % 5),
        m,
        u,
        top - ceiling,
        back,
        w * 1.648,
        ceiling + 1.058,
        w * 1.676,
      )
    }
  }

  // Pools spilling over the lip deposit a second fringe of short straws.
  for (let i = 0; i < 112; i++) {
    const x = (random() - 0.5) * 29.471,
      z = zAt(x) + 1.156 + random() * 0.548
    const y = yAt(x)
    const unit = 0.261 + random() * 0.957
    const v = mesh(
      root,
      rocks[i % 5],
      i % 4 ? shale : stone,
      x,
      y - 0.112,
      z,
      unit * 2.37,
      0.649 * unit,
      1.61 * unit,
    )
    v.rotation.y = 0.761 * i
    const w = 0.092 + random() * 0.214,
      h = 0.44 + random() ** 2 * 3.817
    mesh(
      root,
      deposition(k, 'stalactite', i % 5),
      i % 2 ? glaze : ivory,
      x,
      y - h - 0.462,
      z,
      w,
      h + 0.487,
      w,
    )
  }
  localLight(root, -0.637, 0.017, 2.681, 0x6edce5, 144.71, 12.31)
  localLight(root, 7.482, 4.074, 1.66, 0xffaa51, 132.91, 10.138)
  localLight(root, -7.511, -3.786, 3.581, 0x4c94df, 88.16, 9.613)
}
