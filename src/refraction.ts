import * as T from 'three'

// Split only scenes with a body of water. Render all opaque geometry once
// into a color/depth pair. Seed the final target with those two attachments
// before drawing water, spray, glass and particles. The water samples the
// original pair, so no draw reads the framebuffer it is writing.
// Keep multisampling on the detailed shore and distant scenery. Only the
// composited transparent layer needs a second, single-sample target.
export function transmission(renderer: T.WebGLRenderer) {
  let combined: T.WebGLRenderTarget | undefined
  let below: T.FramebufferTexture | undefined
  // A second refracting surface can see the river and spray, which were
  // themselves transparent and therefore absent from the opaque pass.
  // Copy only on a draw that requests it, once the river has been composed.
  function snapshot() {
    const { width, height } = combined!
    if (!below) {
      below = new T.FramebufferTexture(width, height)
      below.type = T.HalfFloatType
      below.minFilter = below.magFilter = T.LinearFilter
    }
    renderer.copyFramebufferToTexture(below)
    return below
  }
  const stage = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const copy = new T.ShaderMaterial({
    uniforms: { image: { value: null as T.Texture | null }, depth: { value: null as T.Texture | null } },
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 st;
      uniform sampler2D image,depth;
      void main(){gl_FragColor=texture2D(image,st);gl_FragDepth=texture2D(depth,st).r;}`,
    depthFunc: T.AlwaysDepth,
    depthWrite: true,
    blending: T.NoBlending,
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), copy)
  sheet.frustumCulled = false
  stage.add(sheet)
  function release() {
    below?.dispose()
    below = undefined
    combined?.dispose()
    combined = undefined
    copy.uniforms.image.value = copy.uniforms.depth.value = null
  }
  function render(world: T.Scene, eye: T.PerspectiveCamera, opaque: T.WebGLRenderTarget | null) {
    const surfaces = world.userData.surfaces as T.ShaderMaterial[] | undefined
    if (!surfaces?.length || !opaque) {
      if (combined) release()
      if (surfaces) for (const m of surfaces) m.uniforms.hasBed.value = 0
      renderer.setRenderTarget(opaque)
      renderer.render(world, eye)
      return opaque
    }
    const { width: w, height: h } = opaque
    if (!combined || combined.width !== w || combined.height !== h) {
      release()
      combined = new T.WebGLRenderTarget(w, h, {
        type: T.HalfFloatType,
        depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
      })
    }
    if (below && !world.userData.crystal) {
      below.dispose()
      below = undefined
    }
    if (!world.userData.layersReady) {
      world.traverse((node: any) => {
        if (node.isLight) node.layers.enable(1)
        else if (node.material?.transparent && !node.layers.isEnabled(2)) node.layers.set(1)
      })
      world.userData.layersReady = true
    }
    const oldMask = eye.layers.mask,
      background = world.background
    const clear = renderer.autoClear,
      shadow = renderer.shadowMap.autoUpdate
    try {
      eye.layers.set(0)
      renderer.setRenderTarget(opaque)
      renderer.render(world, eye)
      for (const m of surfaces) {
        const u = m.uniforms
        u.hasBed.value = 1
        u.bed.value = opaque.texture
        u.bedZ.value = opaque.depthTexture
        u.lens.value.set(eye.near, eye.far, 1 / w, 1 / h)
      }
      copy.uniforms.image.value = opaque.texture
      copy.uniforms.depth.value = opaque.depthTexture
      renderer.setRenderTarget(combined)
      renderer.render(stage, camera)
      eye.layers.set(1)
      world.background = null
      renderer.autoClear = false
      renderer.shadowMap.autoUpdate = false
      if (world.userData.crystal) world.userData.snapshot = snapshot
      renderer.render(world, eye)
      return combined
    } finally {
      delete world.userData.snapshot
      eye.layers.mask = oldMask
      renderer.autoClear = clear
      renderer.shadowMap.autoUpdate = shadow
      world.background = background
    }
  }
  return { render, release }
}
