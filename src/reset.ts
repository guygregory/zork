import * as T from 'three'

// Dispose GPU bindings on the old context. The geometries, images and
// transforms themselves remain in memory, so Three can upload them again
// after the browser restores the context. Never delete an old WebGL handle
// from the new context.
export function releaseBindings(root: T.Object3D) {
  const materials = new Set<T.Material>(),
    images = new Set<T.Texture>()
  const buffers = new Set<T.BufferGeometry>()
  const image = (texture: unknown) => {
    if (texture instanceof T.Texture && !texture.isRenderTargetTexture) images.add(texture)
  }
  root.traverse((node) => {
    if (
      node instanceof T.Mesh ||
      node instanceof T.Points ||
      node instanceof T.Line ||
      node instanceof T.Sprite
    ) {
      buffers.add(node.geometry)
      for (const m of Array.isArray(node.material) ? node.material : [node.material]) materials.add(m)
      if (node.customDepthMaterial) materials.add(node.customDepthMaterial)
      if (node instanceof T.InstancedMesh) node.dispose()
      if ('getRenderTarget' in node && typeof node.getRenderTarget === 'function')
        node.getRenderTarget().dispose()
    } else if (
      node instanceof T.DirectionalLight ||
      node instanceof T.SpotLight ||
      node instanceof T.PointLight
    ) {
      node.shadow.dispose()
      node.shadow.map = null
    }
  })
  for (const m of materials) {
    for (const value of Object.values(m)) image(value)
    if (m instanceof T.ShaderMaterial) {
      for (const uniform of Object.values(m.uniforms)) image(uniform.value)
    }
    m.dispose()
  }
  buffers.forEach((g) => g.dispose())
  images.forEach((t) => t.dispose())
}
