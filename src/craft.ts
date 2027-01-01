import * as T from 'three'
import { chipSeed } from './chips'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { surfaceFinish } from './lighting'
import { tex, type scenery } from './library'
import type { Stock } from './visit'
import type { LightField } from './atmosphere'

type Parent = T.Object3D
export type Kit = {
  stock?: Stock
  scene: T.Scene
  random: () => number
  lightField: LightField
  place: ReturnType<typeof scenery>
  mesh: (
    p: Parent,
    geo: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => T.Mesh
  box: (p: Parent, m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) => T.Mesh
  mat: (color: number | string, name?: string, rep?: number, glow?: boolean) => T.MeshStandardMaterial
  group: (p: Parent, x?: number, y?: number, z?: number, id?: string | number) => T.Group
  block: (x: number, z: number, w: number, d: number) => void
  orb: T.BufferGeometry
  cyl: T.BufferGeometry
  rock: T.BufferGeometry
  orbiting: T.Group[]
}

// Shared vistas use their own repeatable sequence, independent of the
// active room and any props that have been picked up by the player.
export function seeded(k: Kit, seed: number): Kit {
  return {
    ...k,
    random: () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 4294967296
    },
  }
}

export function tiling(
  m: T.MeshStandardMaterial,
  meters: number,
  height = meters,
  kind: 'wear' | 'erosion' | 'polish' = 'wear',
) {
  const finish = surfaceFinish(m, kind)
  finish.userData.tile = new T.Vector2(meters, height)
  return finish
}
function add(p: Parent, geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) {
  const piece = new T.Mesh(geo, m)
  piece.position.set(x, y, z)
  piece.castShadow = piece.receiveShadow = true
  p.add(piece)
  return piece
}
export function eased(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.015,
) {
  return add(p, new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z)
}
export function turn(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  profile: number[][],
  segments = 24,
) {
  return add(
    p,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      segments,
    ),
    m,
    x,
    y,
    z,
  )
}
export function bend(p: Parent, m: T.Material, points: number[][], thick: number, segments = 16, radial = 7) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  return add(p, new T.TubeGeometry(path, segments, thick, radial, false), m, 0, 0, 0)
}
export function hoop(
  p: Parent,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  wire: number,
  n = 28,
) {
  return add(p, new T.TorusGeometry(r, wire, 7, n), m, x, y, z)
}
export function shaft(k: Kit, p: Parent, m: T.Material, a: number[], b: number[], thick: number) {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...b)
  const c = from.clone().lerp(to, 0.5)
  const beam = k.mesh(p, k.cyl, m, c.x, c.y, c.z, thick, from.distanceTo(to), thick)
  beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
  return beam
}
export function localLight(p: Parent, x: number, y: number, z: number, tint: number, power: number, r = 8) {
  const node = new T.PointLight(tint, power, r)
  node.position.set(x, y, z)
  p.add(node)
  return node
}
export function ember(tint: number, level = 4) {
  const m = new T.MeshBasicMaterial({ color: tint })
  m.color.multiplyScalar(level)
  return m
}
export function painting(
  k: Kit,
  p: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  id: number,
) {
  const { box, mat, mesh, group } = k
  const frame = group(p, x, y, z)
  const shadow = mat(0x30251c),
    leaf = mat(0xbf8739)
  box(frame, shadow, 0, 0, 0, w + 0.21, h + 0.21, 0.046)
  const paint = new T.MeshStandardMaterial({ map: tex('art-' + id), roughness: 0.56, color: 0xfff5e1 })
  mesh(frame, new T.PlaneGeometry(), paint, 0, 0, 0.031, w, h, 1)
  for (const d of [-1, 1]) {
    for (const [r, l, t] of [
      [0.005, 0.027, 0.071],
      [0.05, 0.08, 0.035],
      [0.091, 0.034, 0.057],
      [0.118, 0.018, 0.078],
    ]) {
      box(frame, r === 0.05 ? shadow : leaf, 0, d * (h * 0.5 + r), t, w + 2 * r + l, l, 0.04)
      box(frame, r === 0.05 ? shadow : leaf, d * (w * 0.5 + r), 0, t, l, h + 2 * r, 0.04)
    }
    for (let i = 0; i < 4; i++) {
      const corner = box(frame, leaf, d * (w * 0.5 + 0.066), h * 0.5 + 0.06, 0.068, 0.022, 0.17, 0.042)
      corner.rotation.z = i * Math.PI * 0.25
    }
  }
  return frame
}

// Narrow wedges around a true circular arch. Individual voussoirs can catch
// grazing sunlight on their sides and leave an uneven mortar line.
export function arch(
  k: Kit,
  p: Parent,
  stone: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
  depth: number,
  count = 17,
) {
  const group = k.group(p, x, y, z)
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.018) * Math.PI) / count,
      b = ((i + 0.982) * Math.PI) / count
    const R = r + t * (i === (count - 1) / 2 ? 1.27 : 1)
    const shape = new T.Shape()
    shape.moveTo(r * Math.cos(a), r * Math.sin(a))
    shape.lineTo(R * Math.cos(a), R * Math.sin(a))
    shape.lineTo(R * Math.cos(b), R * Math.sin(b))
    shape.lineTo(r * Math.cos(b), r * Math.sin(b))
    shape.closePath()
    const geometry = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSegments: 1,
      bevelThickness: 0.012,
      bevelSize: 0.007,
    })
    const block = add(group, geometry, stone, 0, 0, -depth * 0.5 + (k.random() - 0.5) * 0.025)
    block.scale.z = i === (count - 1) / 2 ? 1.13 : 1
  }
  return group
}
export function rubble(
  k: Kit,
  count: number,
  radius: number,
  materials: T.Material[],
  scatter = 0.3,
  dx = 0,
  dz = 0,
) {
  const { scene, mesh, random, rock } = k
  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2
    const r = radius * (1 - Math.pow(random(), 2) * scatter)
    const scale = 0.016 + Math.pow(random(), 4) * 0.26
    const h = scale * (0.19 + 0.41 * random())
    const x = dx + Math.sin(a) * r,
      z = dz + Math.cos(a) * r
    chipSeed(k, x, z, scale)
    const stone = mesh(
      scene,
      rock,
      materials[i % materials.length],
      x,
      h * 0.19,
      z,
      scale,
      h,
      scale * (0.38 + 0.79 * random()),
    )
    stone.rotation.set((random() - 0.5) * 0.54, a * 3, random() * 0.33)
    stone.castShadow = scale > 0.15
    stone.userData.noBake = true
  }
}
