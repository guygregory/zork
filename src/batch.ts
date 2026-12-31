import * as T from 'three'

// Combine repeated solid details under the same interactive parent. Keep lids,
// held objects and actors on separate transforms so animations still work.
export function batch(scene: T.Scene, moving: T.Group[]) {
  const lists = new Map<string, { root: T.Object3D; items: T.Mesh[] }>()
  scene.updateMatrixWorld()
  function visit(node: T.Object3D, owner: T.Object3D) {
    if (node instanceof T.Camera || moving.includes(node as T.Group)) return
    if (node.userData.id || node.userData.hinge) owner = node
    if (
      node instanceof T.Mesh &&
      !(node instanceof T.InstancedMesh) &&
      !node.material.transparent &&
      !node.userData.localMap &&
      (node.material instanceof T.MeshBasicMaterial || node.material instanceof T.MeshStandardMaterial)
    ) {
      const key = [owner.id, node.geometry.id, node.material.id, node.castShadow, node.receiveShadow].join(
        '/',
      )
      let group = lists.get(key)
      if (!group) {
        group = { root: owner, items: [] }
        lists.set(key, group)
      }
      group.items.push(node)
    }
    for (const child of node.children) visit(child, owner)
  }
  visit(scene, scene)
  const m = new T.Matrix4()
  for (const { root, items } of lists.values()) {
    if (items.length < 4) continue
    const source = items[0],
      packed = new T.InstancedMesh(source.geometry, source.material, items.length)
    const inverse = root.matrixWorld.clone().invert()
    packed.castShadow = source.castShadow
    packed.receiveShadow = source.receiveShadow
    items.forEach((child, i) => {
      packed.setMatrixAt(i, m.multiplyMatrices(inverse, child.matrixWorld))
      child.removeFromParent()
    })
    packed.instanceMatrix.needsUpdate = true
    packed.computeBoundingSphere()
    root.add(packed)
  }
}
