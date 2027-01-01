import * as T from 'three'
import { windPatches } from './visibility'
import { breeze } from './breeze'
import { tex } from './library'
import type { Kit } from './craft'

// One batch per leaf species. Each spray has a stem axis, roll, length and
// taper. Local normals are bent toward the sky for light transmitted by leaves.
export function canopy(k: Kit, parent: T.Object3D, needle = false) {
  // One shoot has six vertices. Grow by whole shoots and build the
  // constant index pattern once, after the final population is known.
  let count = 0
  let flex = new Float32Array(768),
    positions = new Float32Array(2304),
    uv = new Float32Array(1536)
  let normals = new Float32Array(2304),
    colors = new Float32Array(2304)
  function grow(stream: Float32Array) {
    const next = new Float32Array(stream.length * 2)
    next.set(stream)
    return next
  }
  const { random } = k
  const v = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    t = new T.Vector3()
  const axis = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3()
  const tint = new T.Color()
  function spray(start: number[], tip: number[], width: number, roll: number, scale = 1) {
    if (count === flex.length) {
      flex = grow(flex)
      positions = grow(positions)
      uv = grow(uv)
      normals = grow(normals)
      colors = grow(colors)
    }
    a.set(start[0], start[1], start[2])
    b.set(tip[0], tip[1], tip[2])
    axis.copy(b).sub(a).normalize()
    across.set(-axis.z, 0, axis.x)
    if (across.lengthSq() < 0.001) across.set(1, 0, 0)
    across
      .normalize()
      .applyAxisAngle(axis, roll)
      .multiplyScalar(width * 0.5)
    up.crossVectors(axis, across).normalize()
    if (up.y < 0) up.negate()
    up.y += 1.43
    up.normalize()
    const spice = random(),
      n = Math.floor(random() * 4)
    // Isolate complete shoots from the foliage atlases. The other UV
    // islands are parts of the trunk or isolated, unconnected leaves.
    const x = needle ? [0.18, 0.648, 0.302, 0.616][n] : 0.548
    const y = needle ? [0.684, 0.611, 0.215, 0.166][n] : 0.366
    const w = needle ? [0.245, 0.301, 0.339, 0.331][n] : 0.305,
      h = needle ? [0.291, 0.372, 0.389, 0.407][n] : 0.611
    const turn = random() < 0.5
    const l = scale * (0.56 + 0.48 * random())
    tint.setRGB(l * (0.81 + spice * 0.61), l * (1 + 0.2 * spice), l * (0.71 + 0.14 * random()))
    for (let j = 0; j < 3; j++) {
      const r = j * 0.5
      v.copy(a).lerp(b, r)
      v.y += j === 1 ? width * 0.08 : 0
      for (let d = 0; d <= 1; d++) {
        t.copy(v).addScaledVector(across, (d * 2 - 1) * (0.729 + 0.27 * Math.sin(r * 2.716)))
        const i = count * 3
        positions[i] = t.x
        positions[i + 1] = t.y
        positions[i + 2] = t.z
        normals[i] = up.x
        normals[i + 1] = up.y
        normals[i + 2] = up.z
        const trim = needle ? 0 : j === 0 ? 0.036 : j === 1 ? 0.001 : 0.027
        uv[2 * count] = x + trim + (turn ? d : 1 - d) * (w - 2 * trim)
        uv[2 * count + 1] = y + r * h
        const mix = 0.61 + 0.39 * r
        colors[i] = tint.r * mix
        colors[i + 1] = tint.g * mix
        colors[i + 2] = tint.b * mix
        flex[count++] = r * (needle ? 0.42 : 1)
      }
    }
  }
  function crown(x: number, y: number, z: number, width: number, h: number, count: number, brightness = 1) {
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2
      const layer = random(),
        thick = width * (0.21 + 0.86 * random()) * Math.sqrt(1 - layer * layer * 0.86)
      const u = Math.cos(a) * thick,
        v = Math.sin(a) * thick
      const reach = h * (layer * 0.93 + 0.07 * random())
      const size = width * (0.173 + random() * 0.294)
      spray(
        [x + u * 0.28, y + reach * 0.39, z + v * 0.28],
        [x + u, y + reach, z + v],
        size,
        random() * 2.82 - 1.41,
        brightness * (0.63 + 0.48 * layer),
      )
    }
  }
  function finish() {
    const indices = count > 65535 ? new Uint32Array(count * 2) : new Uint16Array(count * 2)
    let at = 0
    for (let i = 0; i < count; i += 6) {
      for (let j = i; j < i + 4; j += 2) {
        indices[at++] = j
        indices[at++] = j + 1
        indices[at++] = j + 2
        indices[at++] = j + 2
        indices[at++] = j + 1
        indices[at++] = j + 3
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(positions.slice(0, 3 * count), 3))
    g.setAttribute('uv', new T.BufferAttribute(uv.slice(0, 2 * count), 2))
    g.setAttribute('flexibility', new T.BufferAttribute(flex.slice(0, count), 1))
    g.setAttribute('normal', new T.BufferAttribute(normals.slice(0, 3 * count), 3))
    g.setAttribute('color', new T.BufferAttribute(colors.slice(0, 3 * count), 3))
    g.setIndex(new T.BufferAttribute(indices, 1))
    const m = new T.MeshLambertMaterial({
      map: tex(needle ? 'spruce' : 'beech'),
      alphaTest: needle ? 0.327 : 0.405,
      vertexColors: true,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
      emissive: 0x080a04,
    })
    breeze(k.scene, m, false, needle)
    const leaves = new T.Mesh(g, m)
    windPatches(leaves, 12)
    leaves.castShadow = leaves.receiveShadow = true
    parent.add(leaves)
  }
  return { spray, crown, finish }
}

// Branches taper individually but the bark furrows repeat in each ring.
// Keep the original precision through the final rotation into tree space.
const barkRings = new Map<string, Float64Array[]>()
function section(sides: number, pieces: number, length: number) {
  const key = sides + '/' + pieces
  let rings = barkRings.get(key)
  if (!rings) barkRings.set(key, (rings = []))
  for (let j = rings.length; j < length; j++) {
    const row = new Float64Array(3 * (sides + 1))
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (j * 0.058) / pieces
      row[3 * i] =
        0.998 +
        0.087 * Math.sin(5 * a + j * 0.04) +
        0.042 * Math.cos(8 * a) +
        0.008 * Math.sin(a * 7 + j * 1.71)
      row[3 * i + 1] = Math.cos(a)
      row[3 * i + 2] = Math.sin(a)
    }
    rings.push(row)
  }
  return rings
}

// Taper, twist and furrow a continuous trunk. The same cross sections are
// used for long roots, broken-off boughs and the perch in the treetop.
export function bough(
  p: T.Object3D,
  material: T.Material,
  coords: number[][],
  radii: number[],
  sides = 9,
  subdivisions?: number,
) {
  const original = coords.map(([x, y, z]) => new T.Vector3(x, y, z))
  const count = original.length - 1
  const pieces = subdivisions ?? (radii[0] > 0.28 && count > 1 ? 4 : 1)
  const points = pieces > 1 ? new T.CatmullRomCurve3(original).getPoints(count * pieces) : original
  if (pieces > 1) sides = Math.max(sides, 16)
  const rings = section(sides, pieces, points.length)
  const vertices = points.length * (sides + 1)
  const pos = new Float32Array(vertices * 3),
    color = new Float32Array(vertices * 3),
    uv = new Float32Array(vertices * 2)
  const Index = vertices > 65535 ? Uint32Array : Uint16Array
  const index = new Index((points.length - 1) * sides * 6)
  let at = 0
  const axis = new T.Vector3(),
    across = new T.Vector3(1, 0, 0),
    up = new T.Vector3(),
    q = new T.Vector3()
  let len = 0
  for (let j = 0; j < points.length; j++) {
    const previous = Math.min(count - 1, Math.floor(j / pieces))
    const center = points[j],
      r = T.MathUtils.lerp(radii[previous], radii[previous + 1], j / pieces - previous)
    axis
      .copy(points[Math.min(j + 1, points.length - 1)])
      .sub(points[Math.max(0, j - 1)])
      .normalize()
    if (Math.abs(axis.dot(across)) > 0.99) across.set(0, 0, 1)
    up.crossVectors(axis, across).normalize()
    across.crossVectors(up, axis).normalize()
    if (j) len += points[j - 1].distanceTo(center)
    const ring = rings[j]
    for (let i = 0; i <= sides; i++) {
      const rr = r * ring[i * 3]
      q.copy(center)
        .addScaledVector(across, rr * ring[i * 3 + 1])
        .addScaledVector(up, rr * ring[i * 3 + 2])
      const b = Math.min(1, 0.46 + Math.max(0, q.y) * 0.81)
      const idx = j * (sides + 1) + i
      color[3 * idx] = color[3 * idx + 1] = b
      color[3 * idx + 2] = b * 0.91
      pos[3 * idx] = q.x
      pos[3 * idx + 1] = q.y
      pos[3 * idx + 2] = q.z
      uv[2 * idx] = (i / sides) * Math.max(0.314, radii[0] * 3.72)
      uv[2 * idx + 1] = len / 2.533
      if (j && i) {
        const below = idx - sides - 1
        index[at++] = below - 1
        index[at++] = below
        index[at++] = idx
        index[at++] = below - 1
        index[at++] = idx
        index[at++] = idx - 1
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.BufferAttribute(color, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geometry.setIndex(new T.BufferAttribute(index, 1))
  geometry.computeVertexNormals()
  const limb = new T.Mesh(geometry, material)
  limb.castShadow = limb.receiveShadow = true
  p.add(limb)
  return limb
}

export function trees(k: Kit) {
  const { random, scene, group, block } = k
  const deciduous = canopy(k, scene)
  const bark = k.mat(0xe4dacc, 'bark_brown_02').clone()
  bark.vertexColors = true
  function trunk(x: number, z: number, h: number, r: number, feature = false, base = 0) {
    const g = group(scene, x, base, z, feature ? 107 : 0)
    const drift = (random() - 0.5) * 1.43
    bough(
      g,
      bark,
      [
        [0, -0.17, 0],
        [0.02, 0.22, 0.024],
        [0.091, 1.4, -0.036],
        [0.138, h * 0.325, 0.122],
        [0.025, h * 0.492, 0.07],
        [drift * 0.374, h * 0.66, 0.21],
        [drift, h * 0.815, 0.09],
        [drift * 0.67, h, 0.31],
      ],
      [r * 1.74, r * 1.25, r, r * 0.887, r * 0.677, r * 0.577, r * 0.4, r * 0.083],
      14,
    )
    block(x, z, 2.11 * r, 2.11 * r)
    for (let j = 0; j < 7; j++) {
      const a = j * 0.8976 + random() * 0.343,
        xx = Math.cos(a),
        zz = Math.sin(a),
        len = r * (1.544 + random() * 1.87)
      bough(
        g,
        bark,
        [
          [0, 0.663, 0],
          [r * xx, 0.266, r * zz],
          [xx * len * 0.749, 0.053, zz * len * 0.641],
          [xx * len, -0.11, zz * len],
        ],
        [r * 0.552, r * 0.607, r * 0.393, 0.036],
        7,
      )
    }
    for (let j = 0; j < 11; j++) {
      const a = feature && j < 3 ? 2.713 + j * 0.811 : j * 2.39996 + random() * 0.32
      const lx = Math.sin(a),
        lz = Math.cos(a)
      const lift = h * (0.27 + j * 0.051) + 0.41 * random()
      const reach = (h * 0.14 + random() * h * 0.122) * (0.99 - j * 0.018)
      const rise = (0.51 + random() * 0.762) * reach
      const end = [lx * reach, rise + lift, lz * reach]
      bough(
        g,
        bark,
        [
          [0.077, lift, 0.119],
          [lx * reach * 0.339, lift + rise * 0.23, lz * reach * 0.342],
          [lx * reach * 0.756, lift + rise * 0.573, lz * reach * 0.686],
          end,
        ],
        [r * 0.491, r * 0.375, r * 0.21, 0.027],
        7,
      )
      for (let d of [-1, 1]) {
        const ex = lx * reach * 0.899 + d * 0.385 * reach * lz,
          ez = lz * reach * 0.878 - d * 0.385 * reach * lx
        const ey = rise + lift + random() * 1.18
        bough(
          g,
          bark,
          [
            [lx * reach * 0.47, lift + rise * 0.366, lz * reach * 0.46],
            [ex, ey, ez],
          ],
          [r * 0.213, 0.016],
          6,
        )
        deciduous.crown(
          ex + x,
          ey + base - 0.531,
          ez + z,
          1.36 + random() * 0.71,
          1.25 + random() * 0.85,
          30,
          1.18,
        )
      }
      deciduous.crown(x + end[0], base + end[1] - 0.287, z + end[2], 1.837, 1.563, 32)
    }
    return g
  }
  return { trunk, bark, finish: deciduous.finish }
}
