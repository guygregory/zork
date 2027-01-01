import * as T from 'three'

// Trace both the narrow column below each tip and a wider space for
// splash and ripple at the bottom. Boxes alone reject too many sites
// between sloping crystals. Test nearby facets, including individual
// needles in instanced sprays. Only run once, before batching the room.
export function catchments(scene: T.Scene, tips: T.Vector3[]) {
  if (!tips.length) return []
  const candidates = tips.map((tip) => {
    const { x, y, z } = tip
    const pool = new T.Box3(
      new T.Vector3(x - 0.259, 0.004, z - 0.259),
      new T.Vector3(x + 0.259, 0.273, z + 0.259),
    )
    const path = new T.Box3(
      new T.Vector3(x - 0.015, 0.004, z - 0.015),
      new T.Vector3(x + 0.015, y - 0.019, z + 0.015),
    )
    return { tip, pool, path, blocked: false }
  })
  const bounds = new T.Box3()
  const face = new T.Triangle()
  function test(g: T.BufferGeometry, matrix: T.Matrix4) {
    if (!g.boundingBox) g.computeBoundingBox()
    bounds.copy(g.boundingBox!).applyMatrix4(matrix)
    if (bounds.max.y <= 0.004) return
    const idx = g.index,
      position = g.attributes.position
    const end = idx ? idx.count : position.count
    for (const site of candidates) {
      if (site.blocked) continue
      const small = site.path.intersectsBox(bounds),
        wide = site.pool.intersectsBox(bounds)
      if (!small && !wide) continue
      for (let i = 0; i < end; i += 3) {
        face.a.fromBufferAttribute(position, idx ? idx.getX(i) : i).applyMatrix4(matrix)
        face.b.fromBufferAttribute(position, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(matrix)
        face.c.fromBufferAttribute(position, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(matrix)
        if ((small && site.path.intersectsTriangle(face)) || (wide && site.pool.intersectsTriangle(face))) {
          site.blocked = true
          break
        }
      }
    }
  }
  const matrix = new T.Matrix4()
  scene.updateMatrixWorld(true)
  scene.traverseVisible((o) => {
    if (!(o instanceof T.Mesh)) return
    if (o instanceof T.InstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, matrix)
        test(o.geometry, matrix.premultiply(o.matrixWorld))
      }
    } else test(o.geometry, o.matrixWorld)
  })
  const sources: T.Vector3[] = []
  for (const { tip, blocked } of candidates.sort((a, b) => a.tip.y - b.tip.y)) {
    if (blocked || sources.some((q) => Math.hypot(tip.x - q.x, tip.z - q.z) <= 0.82)) continue
    sources.push(tip)
    if (sources.length === 7) break
  }
  return sources
}
