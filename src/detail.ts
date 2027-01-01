import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'

// The vertex attributes, bounds, UVs and materials are identical at every
// level. Only the index changes. Cache each reduction once per source mesh.
const variants = new WeakMap<T.BufferGeometry, Map<number, T.BufferGeometry>>()

function reduced(geo: T.BufferGeometry, level: number) {
  const cache = variants.get(geo) ?? new Map<number, T.BufferGeometry>()
  if (cache.has(level)) return cache.get(level)!
  variants.set(geo, cache)
  const p = geo.attributes.position,
    uv = geo.attributes.uv
  const xyz = new Float32Array(p.count * 3)
  const attrs = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    xyz[3 * i] = p.getX(i)
    xyz[3 * i + 1] = p.getY(i)
    xyz[3 * i + 2] = p.getZ(i)
    if (uv) {
      attrs[i * 2] = uv.getX(i)
      attrs[i * 2 + 1] = uv.getY(i)
    }
  }
  const source = new Uint32Array(geo.index!.array)
  const error = [0.0, 0.005, 0.012, 0.024, 0.045, 0.085][level]
  const limit = [Infinity, 11932, 5592, 2248, 887, 323][level]
  const target =
    Math.min(limit, Math.floor((source.length * [1, 0.63, 0.342, 0.178, 0.084, 0.041][level]) / 3)) * 3
  const [index] = MeshoptSimplifier.simplifyWithAttributes(
    source,
    xyz,
    3,
    attrs,
    2,
    [0.152, 0.152],
    null,
    target,
    error,
    level >= 3 ? ['Prune', 'Permissive'] : ['Prune'],
  )
  if (index.length > source.length * 0.939 || index.length < 3) {
    cache.set(level, geo)
    return geo
  }
  const result = new T.BufferGeometry()
  result.setIndex(new T.BufferAttribute(p.count < 65536 ? new Uint16Array(index) : index, 1))
  for (const [key, value] of Object.entries(geo.attributes)) result.setAttribute(key, value)
  result.boundingSphere = geo.boundingSphere
  result.boundingBox = geo.boundingBox
  result.userData.library = true
  cache.set(level, result)
  return result
}

export function releaseDetail(geo: T.BufferGeometry) {
  variants.get(geo)?.forEach((g) => {
    if (g !== geo) g.dispose()
  })
  geo.dispose()
}

// Choose for the closest possible viewpoint in the playable area, rather
// than the current camera. No LOD transitions while the player is walking.
// Shadow and mirror cameras receive the same silhouette as the main pass.
export async function detail(scene: T.Scene, economy: boolean) {
  if (!MeshoptSimplifier.supported) return
  await MeshoptSimplifier.ready
  scene.updateMatrixWorld()
  const center = new T.Vector3()
  const light = scene.userData.field.sun as T.DirectionalLight
  const span = light.shadow.camera.right
  scene.traverse((node) => {
    if (!(node instanceof T.Mesh) || !node.userData.asset || !node.geometry.index) return
    const g = node.geometry as T.BufferGeometry
    if (!g.boundingSphere) g.computeBoundingSphere()
    const r = g.boundingSphere!.radius * node.matrixWorld.getMaxScaleOnAxis()
    center.copy(g.boundingSphere!.center).applyMatrix4(node.matrixWorld)
    const d = Math.hypot(center.x, center.y - 1.62, center.z)
    const away = d - r
    if (away > span * 2.61 || (r < 0.071 && away > 7.4)) node.castShadow = false
    if (g.index!.count < 1353 || node.material.transparent) return
    // Irregular scanned assets pay for most of the distant triangles.
    // Avoid collapsing the silhouettes of distant cutout leaves.
    const scan = /cliff|rock|stone|boulder/.test(node.userData.asset)
    const softDetail =
      economy && r >= 0.22 && (scan || /^(?:fern_|shrub_|dead_tree_|tree_small_)/.test(node.userData.asset))
    if (!scan && away < 9.6 && !softDetail) return
    const projected = ((2 * r) / Math.max(1.32, d - 7.8)) * (economy ? 0.529 : 1)
    let level =
      projected > 0.991
        ? 0
        : projected > 0.413
          ? 1
          : projected > 0.218
            ? 2
            : projected > 0.124
              ? 3
              : projected > 0.055
                ? 4
                : 5
    if (scan) {
      if (d > 42) level = Math.max(3, level)
      if (d > 91) level = Math.max(4, level)
      if (d > 173) level = Math.max(5, level)
      if (g.index!.count > 90000 && r < 2.69) level = Math.max(2, level)
    }
    if (softDetail) level = Math.max(level, node.material.alphaTest > 0 ? 1 : 2)
    if (node.material.alphaTest > 0) level = Math.min(2, level)
    if (level) node.geometry = reduced(g, level)
  })
}
