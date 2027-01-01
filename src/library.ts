import * as T from 'three'
import { releaseDetail } from './detail'
import relicGrid from './relic.bin?url'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import art from '../tools/art/sources.json'

export type Asset = keyof typeof art.models
export const packed = (name: string) => Object.hasOwn(art.materials, name)

const textureLoader = new T.TextureLoader()
const library = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const models = new Map<Asset, Promise<T.Group | undefined>>()
const textures = new Map<string, { image: T.Texture; ready: Promise<void> }>()
const tiles = new Map<string, T.Texture>()
const pending = new Set<Promise<void>>()
const boundsOf = new WeakMap<T.Object3D, T.Box3>()

// Track decoded originals, not just the compressed download sizes. A 1K
// material can take over 10 MiB with normals and both mip chains. Keep the
// current room and everything viewed in the inventory pinned until a new
// room is assembled. Eviction never detaches assets from the active view.
// Keep just the resources here. When the bundler inlines a loader inside
// place(), a stored cleanup closure can also pin the original mount point
// and its entire room until the model falls out of the cache.
type Allocation = { stamp: number; bytes: number } & (
  { name: Asset; images: Set<T.Texture>; geos: Set<T.BufferGeometry> } | { name: string; map: T.Texture }
)
const recent = new Map<string, Allocation>()
let stamp = 0
const sizeOf = (map: T.Texture) => {
  const image = map.image as { width?: number; height?: number } | null
  return Math.ceil((image?.width || 0) * (image?.height || 0) * 4 * (map.generateMipmaps ? 4 / 3 : 1))
}
let capture: Set<string> | undefined
// Scenery builders declare all dependencies synchronously, even when a
// decoder finishes later. Retained layers must renew those cache entries.
export function captureAssets(build: () => void) {
  const assets = new Set<string>()
  const before = capture
  capture = assets
  try {
    build()
  } finally {
    capture = before
  }
  return () => {
    for (const asset of assets) touch(asset)
  }
}
function touch(key: string) {
  capture?.add(key)
  const record = recent.get(key)
  if (record) record.stamp = stamp
}
export function beginVisit() {
  stamp++
}
function release(item: Allocation, evict = false) {
  if ('geos' in item) {
    for (const g of item.geos) releaseDetail(g)
    for (const t of item.images) t.dispose()
    if (evict) models.delete(item.name)
  } else {
    for (const [key, t] of tiles) {
      if (t.source !== item.map.source) continue
      t.dispose()
      if (evict) tiles.delete(key)
    }
    item.map.dispose()
    if (evict) textures.delete(item.name)
  }
}
export function trim(mib: number) {
  let total = 0,
    active = 0
  for (const r of recent.values()) {
    total += r.bytes
    if (r.stamp === stamp) active += r.bytes
  }
  const budget = mib * 1048576
  if (total > budget) {
    const oldest = Array.from(recent.entries()).sort((a, b) => a[1].stamp - b[1].stamp)
    for (const [key, r] of oldest) {
      if (r.stamp === stamp || total <= budget) break
      release(r, true)
      recent.delete(key)
      total -= r.bytes
    }
  }
  return { cachedMiB: Math.round(total / 1048576), activeMiB: Math.round(active / 1048576) }
}

function retain(name: Asset, model: T.Group) {
  const images = new Set<T.Texture>(),
    geos = new Set<T.BufferGeometry>()
  model.traverse((child) => {
    if (!(child instanceof T.Mesh)) return
    geos.add(child.geometry)
    for (const value of Object.values(child.material)) if (value instanceof T.Texture) images.add(value)
  })
  let bytes = 0
  for (const t of images) bytes += sizeOf(t)
  for (const geo of geos) {
    bytes += geo.index?.array.byteLength || 0
    for (const attr of Object.values(geo.attributes))
      bytes += attr.count * attr.itemSize * attr.array.BYTES_PER_ELEMENT
  }
  recent.set('model:' + name, { name, bytes, stamp, images, geos })
  return model
}

// Keep one decoded image and GPU allocation per map. A different repeat or
// orientation needs its own UV transform, but can share the image source.
export function tex(name: string, repeat = 1, angle = 0) {
  const key = [name, repeat, angle].join('/')
  const image = tiles.get(key)
  if (image) {
    touch(name)
    pending.add(textures.get(name)!.ready)
    return image
  }
  if (!textures.has(name)) {
    let finish: () => void
    const ready = new Promise<void>((resolve) => (finish = resolve))
    const map = textureLoader.load('./materials/' + name + '.webp', finish!, undefined, () => {
      console.warn('Missing material', name)
      finish()
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.colorSpace = /\.(n|nr|mask)$/.test(name) || name === 'noise' ? T.NoColorSpace : T.SRGBColorSpace
    map.anisotropy = 8
    map.name = name
    const tracked = ready.then(() => {
      recent.set(name, { name, stamp, bytes: sizeOf(map), map })
    })
    textures.set(name, { image: map, ready: tracked })
  }
  touch(name)
  const data = textures.get(name)!
  const tile = data.image.clone()
  tile.repeat.setScalar(repeat)
  tile.rotation = angle
  tiles.set(key, tile)
  pending.add(data.ready)
  return tile
}

export async function loaded(progress?: (ready: number, total: number) => void) {
  const queue = Array.from(pending)
  pending.clear()
  if (!progress) {
    await Promise.all(queue)
    return
  }
  let ready = 0
  progress(0, queue.length)
  await Promise.all(queue.map((job) => job.then(() => progress(++ready, queue.length))))
}

// One set of mutable materials per scene. The decoded GLB stays in the cache,
// while shading and batching are free to change on each visit.
export function scenery() {
  const materials = new Map<T.Material, T.Material>()
  // Axis selects the physical length used to scale a prop. The anchor is
  // always the center of its footprint, so uneven author pivots don't float.
  return function place(
    parent: T.Object3D,
    name: Asset,
    x: number,
    y: number,
    z: number,
    length: number,
    angle = 0,
    axis: 'x' | 'y' | 'z' | 'max' = 'y',
    variant = -1,
    finish?: T.Material,
  ) {
    const mount = new T.Group()
    parent.add(mount)
    mount.name = name
    mount.position.set(x, y, z)
    mount.rotation.y = angle
    touch('model:' + name)
    if (!models.has(name)) {
      models.set(
        name,
        library
          .loadAsync('./models/' + name + '.glb')
          .then((g) => retain(name, g.scene))
          .catch((e) => {
            // A missing decorative prop must not strand a saved game.
            console.warn('Could not load scenery', name, e)
            models.delete(name)
            return undefined
          }),
      )
    }
    pending.add(
      models.get(name)!.then((prototype) => {
        if (!prototype) return
        const origin = variant < 0 ? prototype : prototype.children[variant % prototype.children.length]
        const copy = origin.clone()
        let bounds = boundsOf.get(origin)
        if (!bounds) {
          bounds = new T.Box3().setFromObject(copy, true)
          boundsOf.set(origin, bounds)
        }
        const size = bounds.getSize(new T.Vector3())
        const scale = length / (axis === 'max' ? Math.max(size.x, size.y, size.z) : size[axis])
        if (!Number.isFinite(scale)) return
        const center = bounds.getCenter(new T.Vector3())
        center.y = bounds.min.y
        copy.position.sub(center)
        const fitted = new T.Group()
        fitted.add(copy)
        fitted.scale.setScalar(scale)
        mount.add(fitted)
        copy.traverse((child) => {
          if (!(child instanceof T.Mesh)) return
          child.userData.asset = name
          child.geometry.userData.library = true
          child.receiveShadow = true
          child.castShadow = !child.material.transparent && length > 0.24
          if (finish) {
            child.material = finish
            return
          }
          const original = child.material
          if (!materials.has(original)) {
            const material = original.clone()
            if (material.map) {
              material.map.anisotropy = 4
              material.userData.modelMap = true
            }
            if (material.transparent) material.depthWrite = false
            if (material.alphaTest > 0) material.shadowSide = T.DoubleSide
            materials.set(original, material)
          }
          child.material = materials.get(original)
        })
      }),
    )
    return mount
  }
}

// Local-space meshes are shaped around their animation joints. Preserve the
// quantization transform from GLTFLoader and share geometry between actors.
type Sculpture =
  | 'rogue'
  | 'traveller'
  | 'bat'
  | 'troll'
  | 'cyclops'
  | 'relic'
  | 'torso'
  | 'arm'
  | 'fist'
  | 'lamp-grip'
  | 'torch-grip'
  | 'match-grip'
  | 'wraith'
  | 'grasp'
const sculptures = new Map<Sculpture, T.Group>()
const decoding = new Map<Sculpture, Promise<T.Group>>()
// An active GLB may also have appeared in an older room at another scale.
// Release every resident LOD and UV variant, including those outside the
// current scene graph. Their decoded data is still valid on restoration.
let grid: T.Data3DTexture | undefined, gridReady: Promise<void> | undefined
export function interior() {
  if (!grid) {
    const tex = (grid = new T.Data3DTexture(new Uint16Array([0x3c00]), 1, 1, 1))
    tex.format = T.RedFormat
    tex.type = T.HalfFloatType
    tex.unpackAlignment = 1
    tex.minFilter = tex.magFilter = T.LinearFilter
    tex.needsUpdate = true
    gridReady = fetch(relicGrid)
      .then(async (response) => {
        if (!response.ok || !response.body) throw Error('Missing crystal volume')
        const data = new Uint8Array(
          await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
        )
        if (data.length !== 69 * 89 * 87) throw Error('Invalid crystal volume')
        // A normalized 8-bit sampler can round the result of trilinear
        // filtering to a byte. Preserve sub-voxel changes in the exit normal.
        const table = Uint16Array.from({ length: 256 }, (_, i) =>
          T.DataUtils.toHalfFloat(0.17 * (i / 255 - 0.5)),
        )
        const samples = new Uint16Array(data.length)
        for (let i = 0; i < data.length; i++) samples[i] = table[data[i]]
        tex.image = { data: samples, width: 69, height: 89, depth: 87 }
        tex.needsUpdate = true
      })
      .catch((error) => {
        // Use the surface refraction on browsers without streaming gzip.
        console.warn('Could not load crystal volume', error)
      })
  }
  pending.add(gridReady!)
  return grid
}

export function releaseLibrary() {
  grid?.dispose()
  for (const item of recent.values()) release(item)
  for (const sculpture of sculptures.values())
    sculpture.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose()
    })
}
export function sculpt(parent: T.Object3D, id: Sculpture, material: T.Material, x = 0, y = 0, z = 0) {
  const mount = new T.Group()
  parent.add(mount)
  mount.position.set(x, y, z)
  const attach = (source: T.Group) => {
    const node = source.clone()
    node.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.userData.library = true
        o.material = material
        o.castShadow = !material.transparent
        o.receiveShadow = true
      }
    })
    mount.add(node)
  }
  if (sculptures.has(id)) attach(sculptures.get(id)!)
  else {
    if (!decoding.has(id)) {
      decoding.set(
        id,
        library
          .loadAsync('./models/' + id + '.glb')
          .then((g) => {
            sculptures.set(id, g.scene)
            return g.scene
          })
          .finally(() => decoding.delete(id)),
      )
    }
    pending.add(
      decoding
        .get(id)!
        .then(attach)
        .catch(() => {
          console.warn('Could not load scenery', id)
        }),
    )
  }
  return mount
}
