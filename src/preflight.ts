import * as T from 'three'

// Retrieving the three compile logs for every successful program forces
// separate trips to the GPU process. In production, inspect the link result
// once per program, after submission. Keep Three's complete diagnostics in
// development and in the offline room tests.
export function checkPrograms(renderer: T.WebGLRenderer) {
  renderer.debug.checkShaderErrors = false
  const seen = new WeakSet<WebGLProgram>()
  return () => {
    const programs = renderer.info.programs
    if (!programs) return
    const gl = renderer.getContext()
    for (const shader of programs) {
      const program = shader.program as WebGLProgram | undefined
      if (!program || seen.has(program)) continue
      if (gl.isContextLost()) return
      seen.add(program)
      if (gl.getProgramParameter(program, gl.LINK_STATUS) === false) {
        console.error('Shader failed to link', shader.name, gl.getProgramInfoLog(program))
      }
    }
  }
}

// Compile while the progress indicator can still paint. Linking mesh
// programs on a live HDR framebuffer needs a matching output color space
// and tone mapping, but never needs to render a throwaway full-sized frame.
export function preflight(renderer: T.WebGLRenderer) {
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile')
  const scratch = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const uploaded = new WeakMap<T.Texture, number>()
  const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
  return async (scene: T.Scene, camera: T.Camera, hdr: boolean) => {
    if (!parallel) return
    const before = renderer.getRenderTarget()
    let programs: Promise<unknown>
    try {
      if (hdr) renderer.setRenderTarget(scratch)
      programs = renderer.compileAsync(scene, camera)
    } finally {
      renderer.setRenderTarget(before)
    }
    // Keep image uploads in short groups while the driver links programs.
    // Material clones with different UV transforms share one texture source.
    const images = new Set<T.Texture>()
    scene.traverseVisible((node) => {
      if (!(node instanceof T.Mesh)) return
      const m = node.material as T.MeshStandardMaterial
      for (const texture of [m.map, m.normalMap, m.roughnessMap, m.emissiveMap, m.alphaMap]) {
        if (texture?.image && !texture.isRenderTargetTexture && uploaded.get(texture) !== texture.version)
          images.add(texture)
      }
    })
    let start = performance.now()
    for (const texture of images) {
      renderer.initTexture(texture)
      uploaded.set(texture, texture.version)
      if (performance.now() - start > 7) {
        await pause()
        start = performance.now()
      }
    }
    await programs
  }
}
