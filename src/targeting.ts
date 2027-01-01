import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { State } from './world'

// A merged staircase can have hundreds of treads, bolts and straps. Whole
// batches move with their parent, so store the boxes in that parent's
// coordinates and transform one ray, rather than thousands of matrices.
type Part = { slot: number; box: T.Box3 }
type Branch = { box: T.Box3; children?: [Branch, Branch]; parts?: Part[] }
const batches = new WeakMap<T.InstancedMesh, { branch: Branch; count: number }>()
function split(parts: Part[]): Branch {
  const box = new T.Box3()
  for (const item of parts) box.union(item.box)
  if (parts.length <= 8) return { box, parts }
  const extent = box.getSize(new T.Vector3())
  const axis = extent.x > extent.y && extent.x > extent.z ? 'x' : extent.y > extent.z ? 'y' : 'z'
  parts.sort((a, b) => a.box.min[axis] + a.box.max[axis] - (b.box.min[axis] + b.box.max[axis]))
  const half = parts.length >> 1
  return { box, children: [split(parts.slice(0, half)), split(parts.slice(half))] }
}
function partition(mesh: T.InstancedMesh) {
  const cached = batches.get(mesh)
  if (cached?.count === mesh.count) return cached.branch
  const parts: Part[] = []
  const matrix = new T.Matrix4()
  for (let slot = 0; slot < mesh.count; slot++) {
    mesh.getMatrixAt(slot, matrix)
    const box = mesh.geometry.boundingBox!.clone().applyMatrix4(matrix)
    box.expandByScalar(0.000001)
    parts.push({ slot, box })
  }
  const branch = split(parts)
  batches.set(mesh, { branch, count: mesh.count })
  return branch
}

// Targets may be nested (a window in a house, a treasure in a case).
// Visit each mesh only once. A tree over local triangles stays valid as
// things slide, float or rotate, and all the copies of a scan can share it.
export function targeting() {
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  const sphere = new T.Sphere()
  const proxy = new T.Mesh(),
    transform = new T.Matrix4()
  const local = new T.Ray(),
    inverse = new T.Matrix4(),
    contact = new T.Vector3()
  let endSq = 0
  const result: T.Intersection[] = []
  const targets: { object: T.Object3D; owner: T.Object3D; id: string | number }[] = []
  ray.layers.enable(1)
  ray.firstHitOnly = true
  function prepare(groups: T.Object3D[], story?: Pick<State, 'visible' | 'exits'>) {
    // Adjacent views share whole buildings, including doors on the far
    // side. Only an object in scope for this turn can take a click. If a
    // detail is decorative here its parent may still be interactive.
    const scope = story
      ? new Set<string | number>([...story.visible.map((o) => o.id), ...story.exits.map((e) => e.dir)])
      : undefined
    const vertical = story?.exits.filter((e) => e.dir === 'up' || e.dir === 'down')
    function resolve(id: string | number) {
      if (!scope || scope.has(id)) return id
      // Some stairs (Hades and the last Coal Mine room) have a direction
      // in Release 119 with no STAIRS object. Never guess between exits.
      if (id === 177 && vertical?.length === 1) return vertical[0].dir
      return undefined
    }
    targets.length = 0
    const seen = new Set<T.Object3D>()
    for (const root of groups) {
      root.traverse((object) => {
        if (
          seen.has(object) ||
          object.userData.distant ||
          !(object instanceof T.Mesh || object instanceof T.Sprite || object instanceof T.Line)
        )
          return
        seen.add(object)
        let owner: T.Object3D | null = object
        let id: string | number | undefined
        while (owner) {
          id = owner.userData.id && resolve(owner.userData.id)
          if (id) break
          owner = owner.parent
        }
        if (!owner || !id) return
        if (object instanceof T.Mesh) {
          const geometry = object.geometry as T.BufferGeometry
          if (!geometry.boundingSphere) geometry.computeBoundingSphere()
          if (!geometry.boundingBox) geometry.computeBoundingBox()
          if (object instanceof T.InstancedMesh) {
            if (!object.boundingSphere) object.computeBoundingSphere()
            if (object.userData.fixedInstances && object.count >= 12) partition(object)
          }
          if (
            !geometry.boundsTree &&
            !geometry.morphAttributes.position &&
            (geometry.index?.count ?? geometry.attributes.position.count) > 1620
          ) {
            // A separate ordering table preserves the draw order, shared
            // index buffers, normals and selection of individual faces.
            geometry.boundsTree = new MeshBVH(geometry, { indirect: true, targetLeafSize: 16 })
          }
        }
        targets.push({ object, owner, id })
      })
    }
  }
  function test(mesh: T.Mesh) {
    const tree = mesh.geometry.boundsTree
    // A coiling line exposes just part of its index buffer. Three's
    // native raycaster follows that range as the last loop pays out.
    const partial =
      mesh.geometry.drawRange.count < (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)
    if (tree && !partial) tree.raycastObject3D(mesh, ray, result)
    else mesh.raycast(ray, result)
  }
  function reachable(bounds: T.Sphere, world: T.Matrix4) {
    sphere.copy(bounds).applyMatrix4(world)
    return sphere.distanceToPoint(ray.ray.origin) <= ray.far && ray.ray.intersectsSphere(sphere)
  }
  function candidate(object: T.InstancedMesh, i: number) {
    object.getMatrixAt(i, transform)
    proxy.matrixWorld.multiplyMatrices(object.matrixWorld, transform)
    if (reachable(object.geometry.boundingSphere!, proxy.matrixWorld)) test(proxy)
  }
  function crosses(box: T.Box3) {
    return (
      box.containsPoint(local.origin) ||
      (!!local.intersectBox(box, contact) && contact.distanceToSquared(local.origin) <= endSq)
    )
  }
  function query(object: T.InstancedMesh, branch: Branch) {
    if (!crosses(branch.box)) return
    if (branch.children) {
      query(object, branch.children[0])
      query(object, branch.children[1])
    } else {
      for (const part of branch.parts!) if (crosses(part.box)) candidate(object, part.slot)
    }
  }
  function pick(eye: T.Camera, x: number, y: number) {
    ray.far = 14
    ray.setFromCamera(pointer.set(x, y), eye)
    let best: number | string = 0
    for (const { object, owner, id } of targets) {
      // An aperture may use an invisible picking mesh. A hidden owning
      // group, such as a treasure still waiting to appear, has no target.
      if (!owner.visible || !object.layers.test(ray.layers)) continue
      if (object instanceof T.InstancedMesh) {
        if (!reachable(object.boundingSphere!, object.matrixWorld)) continue
        proxy.geometry = object.geometry
        proxy.material = object.material
        if (object.userData.fixedInstances && object.count >= 12) {
          inverse.copy(object.matrixWorld).invert()
          local.copy(ray.ray).applyMatrix4(inverse)
          ray.ray.at(ray.far, contact).applyMatrix4(inverse)
          endSq = local.origin.distanceToSquared(contact) + 0.000001
          query(object, partition(object))
        } else for (let i = 0; i < object.count; i++) candidate(object, i)
      } else if (object instanceof T.Mesh) {
        if (reachable(object.geometry.boundingSphere!, object.matrixWorld)) test(object)
      } else if (object.visible) object.raycast(ray, result)
      for (const hit of result) {
        if (object.userData.captionWidth && hit.uv) {
          // The texture has transparent padding. Keep an ample hit area
          // around the diamond and letters, clear of neighboring props.
          const radius = hit.uv.y < 0.413 ? 0.121 + 0.033 * Number(object.userData.captionWidth) : 0.157
          if (Math.abs(hit.uv.x - 0.5) > radius) continue
        }
        if (hit.distance < ray.far) {
          best = id
          ray.far = hit.distance
        }
      }
      result.length = 0
    }
    return best
  }
  return { prepare, pick }
}
