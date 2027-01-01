import * as T from 'three'

type Chunk = { root: T.Object3D; items: T.Mesh[] }

// Instancing for identical meshes. Merge individually shaped pieces such as
// roots, bent rails, arch stones and turned trim without losing their UVs.
// Each moving joint or interactive object defines its own coordinate space.
export function batch(scene: T.Object3D, moving: T.Group[]) {
  const repeats = new Map<string, Chunk>()
  const trim = new Map<string, Chunk>()
  const add = (list: Map<string, Chunk>, key: string, root: T.Object3D, node: T.Mesh) => {
    if (!list.has(key)) list.set(key, { root, items: [] })
    list.get(key)!.items.push(node)
  }
  const keyFor = (o: T.Mesh, owner: T.Object3D) =>
    [
      owner.id,
      (o.material as T.Material).id,
      o.castShadow,
      o.receiveShadow,
      o.renderOrder,
      !!o.userData.noBake,
      !!o.userData.skipMirror,
    ].join('/')
  scene.updateMatrixWorld()
  function visit(node: T.Object3D, owner: T.Object3D) {
    if (node instanceof T.Camera || node.userData.keepSeparate) return
    // A decorative copy of a changing prop has no target ID. Keep it
    // under its transient root so the offline exporter still omits it.
    if (
      !node.visible ||
      node.userData.transient ||
      node.userData.id ||
      node.userData.movable ||
      node.userData.hinge ||
      node.userData.arm ||
      node.userData.look ||
      moving.includes(node as T.Group)
    )
      owner = node
    if (
      node !== owner &&
      node instanceof T.Mesh &&
      !(node instanceof T.InstancedMesh) &&
      !node.material.transparent &&
      !node.userData.localMap &&
      node.visible &&
      !node.children.length &&
      (node.material instanceof T.MeshBasicMaterial || node.material instanceof T.MeshStandardMaterial) &&
      node.matrixWorld.determinant() > 0
    ) {
      add(repeats, keyFor(node, owner) + '/' + node.geometry.id, owner, node)
    }
    for (const child of node.children) visit(child, owner)
  }
  visit(scene, scene)
  function attach(combined: T.Mesh, root: T.Object3D, items: T.Mesh[]) {
    const source = items[0]
    combined.castShadow = source.castShadow
    combined.receiveShadow = source.receiveShadow
    combined.renderOrder = source.renderOrder
    combined.userData.noBake = source.userData.noBake
    combined.userData.skipMirror = source.userData.skipMirror
    items.forEach((child) => child.removeFromParent())
    root.add(combined)
  }
  const m = new T.Matrix4()
  for (const { root, items } of repeats.values()) {
    const source = items[0],
      g = source.geometry
    if (items.length < 4) {
      if (g.attributes.position.count < 5400 && !g.userData.library) {
        const signature = Object.entries(g.attributes)
          .map(([k, x]) => k + x.itemSize)
          .join('.')
        for (const item of items) add(trim, [keyFor(item, root), !!g.index, signature].join('/'), root, item)
      }
      continue
    }
    const packed = new T.InstancedMesh(g, source.material, items.length)
    const inverse = root.matrixWorld.clone().invert()
    items.forEach((child, i) => packed.setMatrixAt(i, m.multiplyMatrices(inverse, child.matrixWorld)))
    packed.userData.fixedInstances = true
    packed.instanceMatrix.needsUpdate = true
    packed.computeBoundingSphere()
    attach(packed, root, items)
  }
  for (const { root, items } of trim.values()) {
    if (items.length < 3) continue
    const geo = combine(root, items)
    if (geo) attach(new T.Mesh(geo, items[0].material), root, items)
  }
}

// Architectural trim is made of thousands of small rigid parts. Write
// straight into the joined buffers. Cloning every source, transforming
// those copies and joining them touched the same vertices several times.
// Uncommon vertex formats remain separate, with their attributes intact.
function combine(root: T.Object3D, items: T.Mesh[]) {
  const layout = items[0].geometry.attributes
  if (layout.position.itemSize !== 3 || (layout.normal && layout.normal.itemSize !== 3) || layout.tangent)
    return
  const attributes = Object.keys(layout)
  let vertices = 0,
    indices = 0
  for (const mesh of items) {
    const g = mesh.geometry
    if (g.morphAttributes && Object.keys(g.morphAttributes).length) return
    const count = g.attributes.position.count
    for (const key of attributes) {
      const attr = g.attributes[key]
      if (
        !attr ||
        'isInterleavedBufferAttribute' in attr ||
        attr.normalized ||
        attr.itemSize !== layout[key].itemSize ||
        !(attr.array instanceof Float32Array) ||
        attr.count !== count
      )
        return
    }
    vertices += count
    if (g.index) indices += g.index.count
  }
  const geometry = new T.BufferGeometry()
  const copies: Record<string, Float32Array> = {}
  for (const key of attributes) {
    const n = layout[key].itemSize
    const storage = (copies[key] = new Float32Array(n * vertices))
    geometry.setAttribute(key, new T.BufferAttribute(storage, n))
  }
  const id = indices ? (vertices >= 65535 ? new Uint32Array(indices) : new Uint16Array(indices)) : null
  const inverse = root.matrixWorld.clone().invert()
  const matrix = new T.Matrix4()
  const normal = new T.Matrix3()
  const point = new T.Vector3()
  let offset = 0,
    cursor = 0
  for (const mesh of items) {
    matrix.multiplyMatrices(inverse, mesh.matrixWorld)
    const g = mesh.geometry,
      src = g.attributes
    if (g.index && id) {
      const a = g.index.array
      for (let i = 0; i < a.length; i++) id[cursor++] = a[i] + offset
    }
    for (const key of attributes) {
      const a = src[key].array,
        out = copies[key]
      if (key === 'position') {
        for (let i = 0; i < a.length; i += 3)
          point
            .fromArray(a, i)
            .applyMatrix4(matrix)
            .toArray(out, 3 * offset + i)
      } else if (key === 'normal') {
        normal.getNormalMatrix(matrix)
        for (let i = 0; i < a.length; i += 3)
          point
            .fromArray(a, i)
            .applyNormalMatrix(normal)
            .toArray(out, 3 * offset + i)
      } else out.set(a, offset * src[key].itemSize)
    }
    offset += src.position.count
  }
  if (id) geometry.setIndex(new T.BufferAttribute(id, 1))
  return geometry
}
