import * as T from 'three'
import { ExtendedTriangle, MeshBVH } from 'three-mesh-bvh'

type Face = {
  box: T.Box3
  matrix: T.Matrix4
  inverse: T.Matrix4
  solidBox: boolean
  geometry: T.BufferGeometry
}

const outcrop = /^(?:rock_face_|boulder_|coast_rocks_|coastal_cliff_|namaqualand_|rock_moss_set_)/
const radius = 0.215
const scale = 0.5
const key = (x: number, z: number) => x + 1024 * z

// The footprint rectangles cover floor hazards, furnishings and machinery.
// In a cave the rock can lean over an otherwise clear footprint. Put the
// actual ledges into a coarse grid, then test a capsule from hip to eye.
// Build before batching so that culling cannot move physical surfaces.
export function headroom(scene: T.Scene) {
  const bins = new Map<number, Face[]>()
  const ground = scene.userData.ground
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return
    const geometry = o.geometry as T.BufferGeometry
    const solidBox = !!o.userData.solidBox
    if (!solidBox && !geometry.userData.ledge && !outcrop.test(o.userData.asset ?? '')) return
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const box = geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld)
    const { min, max } = box
    if (max.x < -16 || min.x > 16 || max.z < -16 || min.z > 16) return
    if (!ground && (max.y < 0.55 || min.y > 1.93)) return
    if (Math.max(max.x - min.x, max.y - min.y, max.z - min.z) < 0.32) return
    const record = {
      box,
      solidBox,
      matrix: o.matrixWorld.clone(),
      inverse: o.matrixWorld.clone().invert(),
      geometry,
    }
    const x0 = Math.floor(Math.max(-16, min.x - 0.45) * scale),
      x1 = Math.floor(Math.min(16, max.x + 0.45) * scale)
    const z0 = Math.floor(Math.max(-16, min.z - 0.45) * scale),
      z1 = Math.floor(Math.min(16, max.z + 0.45) * scale)
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const index = key(i, j)
        if (!bins.has(index)) bins.set(index, [])
        bins.get(index)!.push(record)
      }
  })
  if (!bins.size) return null
  const volume = new T.Box3(),
    query = new T.Box3(),
    body = new T.Line3()
  const center = new T.Vector3()
  const triangle = new ExtendedTriangle()
  const toWorld = new T.Matrix4()
  const callbacks = {
    intersectsBounds: (b: T.Box3) => query.intersectsBox(b),
    intersectsTriangle: (face: ExtendedTriangle) => {
      // The scales are deliberately nonuniform. Only the broad test can
      // happen in local space. Measure final separation in world metres.
      triangle.a.copy(face.a).applyMatrix4(toWorld)
      triangle.b.copy(face.b).applyMatrix4(toWorld)
      triangle.c.copy(face.c).applyMatrix4(toWorld)
      triangle.needsUpdate = true
      return triangle.closestPointToSegment(body) < radius
    },
  }
  return (x: number, z: number) => {
    const nearby = bins.get(key(Math.floor(x * scale), Math.floor(z * scale)))
    if (!nearby) return true
    const y = ground?.(x, z) ?? 0
    body.start.set(x, y + 0.832, z)
    body.end.set(x, y + 1.631, z)
    volume.min.set(x - radius, body.start.y - radius, z - radius)
    volume.max.set(x + radius, body.end.y + radius, z + radius)
    for (const { box, solidBox, matrix, inverse, geometry } of nearby) {
      if (!volume.intersectsBox(box)) continue
      query.copy(volume).applyMatrix4(inverse)
      if (!query.intersectsBox(geometry.boundingBox!)) continue
      // Angled masonry piers can share the same unit cube as hundreds
      // of decorative pieces. Only marked instances have a solid core.
      // A restored eye may be entirely inside it without touching a face.
      if (solidBox && geometry.boundingBox!.containsPoint(body.getCenter(center).applyMatrix4(inverse)))
        return false
      toWorld.copy(matrix)
      if (!geometry.boundsTree)
        geometry.boundsTree = new MeshBVH(geometry, { indirect: true, targetLeafSize: 10 })
      if (geometry.boundsTree.shapecast(callbacks)) return false
    }
    return true
  }
}
