import * as T from 'three'
import type { Kit } from './craft'
import type { State } from './world'
import { garden, skydome } from './garden'
import { captureAssets, scenery } from './library'
import { batch } from './batch'
import { detail } from './detail'
import { headroom } from './clearance'

// Only the current garden survives a turn. Keep the ground, ridge, plant
// buffers, wind clock, collision grid and transforms together. Windows,
// mailbox, items, exits and character poses are still rebuilt from the VM.
export function landscapeKey(s: State, economy: boolean) {
  if (s.dark || s.epilogue) return ''
  const trail = s.here === 64 && s.won
  const grate = s.here === 160 && s.visible.some((o) => o.id === 29)
  return [s.here, trail, grate, economy].join('/')
}

export function landscape(kit: Kit, s: State, economy: boolean) {
  const layer = new T.Scene()
  layer.name = 'Landscape'
  layer.userData.economy = economy
  layer.fog = kit.scene.fog
  layer.background = kit.scene.background
  const local = { ...kit, scene: layer, orbiting: [], place: scenery() }
  const pin = captureAssets(() => {
    skydome(local, s)
    garden(local, s, economy)
  })
  let ready = false
  let clearance: ReturnType<typeof headroom> = null
  type Binding = {
    plain: T.Material
    parts: T.Mesh[]
  }
  const bindings: Binding[] = []
  function mount(scene: T.Scene) {
    scene.fog = layer.fog
    scene.background = layer.background
    scene.backgroundRotation.copy(layer.backgroundRotation)
    scene.backgroundIntensity = layer.backgroundIntensity
    Object.assign(scene.userData, layer.userData)
    pin()
  }
  async function prepare(scene: T.Scene, economy: boolean, retired: Set<T.Material>) {
    if (!ready) {
      clearance = headroom(layer)
      layer.userData.field = scene.userData.field
      await detail(layer, economy)
      delete layer.userData.field
      batch(layer, [])
      // Each turn binds a fresh set of light/shadow uniforms. Store the
      // unmodified material hooks (in particular the wind shader) before
      // the first bind. The original CPU/GPU buffers remain in place.
      const groups = new Map<T.Material, Binding>()
      layer.traverse((node) => {
        if (!(node instanceof T.Mesh)) return
        const m = node.material
        if (!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial)) return
        let binding = groups.get(m)
        if (!binding) {
          const plain = m.clone()
          plain.customProgramCacheKey = m.customProgramCacheKey
          plain.onBeforeCompile = m.onBeforeCompile
          binding = { plain, parts: [] }
          groups.set(m, binding)
          bindings.push(binding)
        }
        binding.parts.push(node)
      })
    }
    // Keep opaque draw order stable, including at the seams between the
    // homestead and ground. Three sorts by material ID before testing depth.
    for (const { plain, parts } of bindings) {
      if (ready) retired.add(parts[0].material as T.Material)
      const m = plain.clone()
      m.customProgramCacheKey = plain.customProgramCacheKey
      m.onBeforeCompile = plain.onBeforeCompile
      for (const part of parts) part.material = m
    }
    ready = true
    return clearance
  }
  return { layer, mount, prepare }
}
