import * as T from 'three'

type VisibilityPass = {
  prepare: (camera: T.Camera, view: T.Frustum, shadows: T.Frustum[]) => void
  restore: () => void
}

// WebGLRenderer uploads a mesh's buffers once, then draws its light
// passes before its colour pass. Put offscreen shadow casters at the
// end. The camera can drop that suffix without a second buffer upload.
// Retained gardens may join several scenes. Install this hook only once.
const slices = new WeakMap<T.Mesh, { size: number }>()
function viewSlice(mesh: T.Mesh) {
  const existing = slices.get(mesh)
  if (existing) return existing
  const slice = { size: -1 }
  const before = mesh.onBeforeRender
  mesh.onBeforeRender = (...args) => {
    before.call(mesh, ...args)
    if (slice.size < 0) return
    if (mesh instanceof T.InstancedMesh) mesh.count = slice.size
    else mesh.geometry.setDrawRange(0, slice.size)
  }
  slices.set(mesh, slice)
  return slice
}

const patches = new WeakMap<T.Mesh, VisibilityPass>()

// A meadow is one draw, with its tufts scattered in planting order. Group
// them spatially without sorting the triangles. Keeping that order matters
// where translucent edges or coplanar petals resolve to the same pixel.
// Register once for a single-owner mesh whose index buffer is never shared.
export function windPatches(mesh: T.Mesh, ends: number[] | number, span = 1.6) {
  const geometry = mesh.geometry
  const index = geometry.index
  if (!index || !index.count) return
  const position = geometry.attributes.position
  const flex = geometry.attributes.flexibility
  const full = index.array
  const bins = new Map<string, number>()
  const boxes: T.Box3[] = []
  const n = typeof ends === 'number' ? Math.ceil(full.length / ends) : ends.length
  const stops = new Uint32Array(n)
  const groups = new Uint32Array(n)
  const point = new T.Vector3()
  let begin = 0
  for (let j = 0; j < n; j++) {
    const end = typeof ends === 'number' ? Math.min(begin + ends, full.length) : ends[j]
    const first = full[begin]
    const x = Math.floor(position.getX(first) / span)
    const z = Math.floor(position.getZ(first) / span)
    const y = flex ? Math.floor(position.getY(first) / (span * 2)) : 0
    const key = x + '/' + y + '/' + z
    let cell = bins.get(key)
    if (cell === undefined) {
      cell = boxes.length
      boxes.push(new T.Box3())
      bins.set(key, cell)
    }
    const bounds = boxes[cell]
    for (let k = begin; k < end; k++) {
      point.fromBufferAttribute(position, full[k])
      bounds.expandByPoint(point)
    }
    stops[j] = end
    groups[j] = cell
    begin = end
  }
  if (begin !== full.length) throw Error('Incomplete foliage index ranges')
  if (boxes.length < 2) return
  // Bound the gust and flutter terms of breeze.ts, including motion above
  // the camera. A crown can flex by 0.052 * 1.85. Grass tips bend with y².
  for (const box of boxes) {
    const dx = flex ? 0.104 : 0.535 * Math.max(0, box.max.y) ** 2 + 0.01
    box.expandByVector(point.set(dx, flex ? 0.068 : 0.156 * dx, 0.45 * dx))
  }
  patchRanges(mesh, boxes, stops, groups)
}

// Keep the ordering and the actual triangle indices from the terrain
// builder. There may be holes at caves or a reversed winding on one bank.
// Each bound contains the final, displaced vertices, not a regular plane.
function groundPatches(mesh: T.Mesh) {
  const g = mesh.geometry
  if (
    !(g instanceof T.PlaneGeometry) ||
    !g.index ||
    g.index.count < 12288 ||
    mesh instanceof T.InstancedMesh ||
    g.groups.length ||
    g.userData.library ||
    Object.keys(g.morphAttributes).length ||
    g.drawRange.start !== 0 ||
    g.drawRange.count !== Infinity
  )
    return
  const water = mesh.userData.waterPlane
  if (
    !water &&
    (!(mesh.material instanceof T.MeshStandardMaterial || mesh.material instanceof T.MeshLambertMaterial) ||
      mesh.material.displacementMap)
  )
    return
  const { widthSegments: nx, heightSegments: ny } = g.parameters
  const pos = g.attributes.position
  if (pos.count !== (nx + 1) * (ny + 1)) return
  const bin = 12
  const columns = Math.ceil(nx / bin)
  const boxes = Array.from({ length: columns * Math.ceil(ny / bin) }, () => new T.Box3())
  const index = g.index.array
  const stops: number[] = [],
    groups: number[] = []
  const point = new T.Vector3()
  let last = -1
  for (let i = 0; i < index.length; i += 3) {
    const x = index[i],
      y = index[i + 1],
      z = index[i + 2]
    const first = Math.min(x, y, z)
    const col = Math.min(nx - 1, first % (nx + 1)),
      row = Math.min(ny - 1, Math.floor(first / (nx + 1)))
    const key = Math.floor(col / bin) + Math.floor(row / bin) * columns
    if (key !== last) {
      if (last !== -1) stops.push(i)
      last = key
      groups.push(key)
    }
    const b = boxes[key]
    b.expandByPoint(point.fromBufferAttribute(pos, x))
    b.expandByPoint(point.fromBufferAttribute(pos, y))
    b.expandByPoint(point.fromBufferAttribute(pos, z))
  }
  stops.push(index.length)
  // The shader moves water above and below the mesh. At the falls its
  // lip curves along z by three harmonic terms and a quadratic. Only
  // points within 8.3 m of the brink get that additional displacement.
  const margin = water ? point.set(0.02, 0.478, 0.02) : point.setScalar(0.022)
  const spill =
    water && mesh.material instanceof T.ShaderMaterial ? mesh.material.uniforms.spill?.value : undefined
  for (const b of boxes) {
    if (b.isEmpty()) continue
    b.expandByVector(margin)
    if (spill?.z && b.max.z + mesh.position.z >= spill.y - 8.3) {
      const x = mesh.position.x - spill.x
      const reach = Math.max(Math.abs(b.min.x + x), Math.abs(b.max.x + x))
      b.min.z -= 2 + 0.0052 * reach * reach
      b.max.z += 2
    }
  }
  patchRanges(mesh, boxes, Uint32Array.from(stops), Uint32Array.from(groups))
}

function patchRanges(mesh: T.Mesh, boxes: T.Box3[], stops: Uint32Array, groups: Uint32Array) {
  const geometry = mesh.geometry
  const index = geometry.index!
  const { start, count } = geometry.drawRange
  const full = index.array
  const packed = full.slice()
  const n = stops.length
  const world = boxes.map((box) => box.clone())
  const transform = new T.Matrix4()
  const visible = new Uint8Array(boxes.length).fill(3)
  const slice = viewSlice(mesh)
  index.setUsage(T.DynamicDrawUsage)
  let length = 0,
    main = 0
  function prepare(camera: T.Camera, view: T.Frustum, shadows: T.Frustum[]) {
    if (!mesh.layers.test(camera.layers) || !mesh.visible) return
    if (!transform.equals(mesh.matrixWorld)) {
      transform.copy(mesh.matrixWorld)
      for (let i = 0; i < world.length; i++) world[i].copy(boxes[i]).applyMatrix4(transform)
    }
    let changed = false
    for (let i = 0; i < world.length; i++) {
      const box = world[i]
      if (box.isEmpty()) continue
      let active = +view.intersectsBox(box)
      if (!active && mesh.castShadow) {
        for (const light of shadows) {
          if (light.intersectsBox(box)) {
            active = 2
            break
          }
        }
      }
      if (visible[i] !== active) {
        visible[i] = active
        changed = true
      }
    }
    if (changed) {
      length = 0
      for (let pass = 1; pass <= (shadows.length && mesh.castShadow ? 2 : 1); pass++) {
        for (let i = 0, from = 0; i < n; from = stops[i++]) {
          if (visible[groups[i]] !== pass) continue
          const to = stops[i]
          for (let j = from; j < to; j++) packed[length++] = full[j]
        }
        if (pass === 1) main = length
      }
      index!.clearUpdateRanges()
      if (length) {
        index!.addUpdateRange(0, length)
        index!.needsUpdate = true
      }
    }
    slice.size = main
    index!.array = packed
    geometry.setDrawRange(0, length)
  }
  function restore() {
    slice.size = -1
    index!.array = full
    geometry.setDrawRange(start, count)
  }
  patches.set(mesh, { prepare, restore })
}

// A hundred stones can share one draw call and still straddle the entire
// level. Keep that single draw, but upload only the transforms the current
// camera or an updating light can see. The original order is also used by
// the interaction BVH and must be restored after every render.
export function instanceVisibility(scene: T.Scene) {
  const view = new T.Frustum()
  const matrix = new T.Matrix4()
  const shadowVolumes: T.Frustum[] = []
  const lights: (T.DirectionalLight | T.SpotLight)[] = []
  const passes: VisibilityPass[] = []
  let recursive = false
  const unique = new Map<T.BufferGeometry, T.Mesh | null>()
  scene.traverse((node) => {
    // A standing mirror renders the same scene recursively in the middle
    // of a draw list. Its two rooms keep the complete instance stream.
    if ('isReflector' in node && node.isReflector) recursive = true
    if (node instanceof T.DirectionalLight || node instanceof T.SpotLight) lights.push(node)
    if (node instanceof T.Mesh) {
      const filter = patches.get(node)
      if (filter) passes.push(filter)
      else if (
        node.geometry instanceof T.PlaneGeometry &&
        node.geometry.index &&
        node.geometry.index.count >= 12288
      )
        unique.set(node.geometry, unique.has(node.geometry) ? null : node)
    }
    if (!(node instanceof T.InstancedMesh) || !node.userData.fixedInstances) return
    const count = node.count,
      geo = node.geometry
    const faces = (geo.index?.count ?? geo.attributes.position.count) / 3
    if (count * faces < 4800 || node.morphTexture) return
    const colour = node.instanceColor
    if (colour && (colour.itemSize !== 3 || !(colour.array instanceof Float32Array))) return
    if (!node.boundingSphere) node.computeBoundingSphere()
    const slice = viewSlice(node)
    const shadowOnly = new Uint32Array(count)
    const originalColour = colour?.array
    const tint = originalColour ? new Float32Array(originalColour.length) : undefined
    colour?.setUsage(T.DynamicDrawUsage)
    if (!geo.boundingSphere) geo.computeBoundingSphere()
    const attr = node.instanceMatrix
    const full = attr.array
    const packed = new Float32Array(full.length)
    const last = new Int32Array(count).fill(-1)
    const local: T.Sphere[] = []
    const bound = new T.Sphere()
    for (let j = 0; j < count; j++) {
      node.getMatrixAt(j, matrix)
      const sphere = geo.boundingSphere!.clone().applyMatrix4(matrix)
      sphere.radius += 0.082
      local.push(sphere)
    }
    attr.setUsage(T.DynamicDrawUsage)
    let length = 0,
      changed = false
    function append(i: number) {
      if (last[length] !== i) {
        last[length] = i
        const to = 16 * length,
          from = 16 * i
        for (let j = 0; j < 16; j++) packed[to + j] = full[from + j]
        if (tint && originalColour) {
          for (let j = 0; j < 3; j++) tint[3 * length + j] = originalColour[3 * i + j]
        }
        changed = true
      }
      length++
    }
    function prepare(camera: T.Camera) {
      if (!node.layers.test(camera.layers) || !node.visible) return
      length = 0
      changed = false
      let extra = 0
      for (let i = 0; i < count; i++) {
        bound.copy(local[i]).applyMatrix4(node.matrixWorld)
        if (view.intersectsSphere(bound)) append(i)
        else if (node.castShadow) {
          for (const volume of shadowVolumes) {
            if (volume.intersectsSphere(bound)) {
              shadowOnly[extra++] = i
              break
            }
          }
        }
      }
      slice.size = length
      for (let i = 0; i < extra; i++) append(shadowOnly[i])
      node.count = length
      attr.array = packed
      if (colour && tint) colour.array = tint
      if (changed) {
        // Include cached slots beyond the current length as well. They may
        // become visible again on a subsequent pass with no new transforms.
        attr.clearUpdateRanges()
        attr.needsUpdate = true
        if (colour) {
          colour.clearUpdateRanges()
          colour.needsUpdate = true
        }
      }
    }
    function restore() {
      slice.size = -1
      if (colour && originalColour) colour.array = originalColour
      attr.array = full
      node.count = count
    }
    passes.push({ prepare, restore })
  })
  if (recursive) return
  for (const mesh of unique.values()) {
    if (!mesh) continue
    groundPatches(mesh)
    const ranges = patches.get(mesh)
    if (ranges) passes.push(ranges)
  }
  if (!passes.length) return
  scene.onBeforeRender = (renderer, _scene, camera) => {
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    shadowVolumes.length = 0
    if (renderer.shadowMap.enabled && (renderer.shadowMap.autoUpdate || renderer.shadowMap.needsUpdate)) {
      for (const light of lights) {
        const shadow = light.shadow
        if (!light.castShadow || !(shadow.autoUpdate || shadow.needsUpdate)) continue
        shadow.updateMatrices(light)
        shadowVolumes.push(shadow.getFrustum())
      }
    }
    for (const pass of passes) pass.prepare(camera, view, shadowVolumes)
  }
  scene.onAfterRender = () => {
    for (const pass of passes) pass.restore()
  }
}
