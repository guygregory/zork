import * as T from 'three'

// A leaf can cover part of a pixel. Estimate that fraction from its alpha
// gradient, preserving the authored cutoff at 50% and keeping both ends
// of the texture's range exact. Alpha-to-coverage turns this fraction into
// a sample mask before the depth test. No blending or leaf sorting.
const edges = `
  #ifdef USE_ALPHATEST
    #ifdef DISTANT_NEEDLES
      float edgeCut=mix(alphaTest,.164,smoothstep(5.8,23.,vViewPosition.z));
    #else
      float edgeCut=alphaTest;
    #endif
    if(cutoutMSAA){
      float spread=clamp(fwidth(diffuseColor.a),.001,max(.001,2.*min(edgeCut,1.-edgeCut)));
      diffuseColor.a=clamp(.5+(diffuseColor.a-edgeCut)/spread,0.,1.);
      if(diffuseColor.a<=0.)discard;
    }else{
      if(diffuseColor.a<edgeCut)discard;
      diffuseColor.a=1.;
    }
  #endif
`
const bound = new WeakSet<T.Material>()
const casters = new WeakSet<T.Mesh>()

// Called after the light hooks and the batch pass. Reflections, the main
// view and the direct path can use different sample counts on one frame.
export function cutoutCoverage(scene: T.Scene, defaultMSAA: boolean) {
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material
    if (!(
      m instanceof T.MeshBasicMaterial ||
      m instanceof T.MeshStandardMaterial ||
      m instanceof T.MeshLambertMaterial
    ))
      return
    if (m.transparent || m.alphaTest <= 0 || (!m.map && !m.alphaMap)) return
    if (!casters.has(o)) {
      // The stock depth pass chooses .5 for alpha-to-coverage materials.
      // Shadow maps are single-sampled. Use the original threshold here,
      // just as the offline tracer does. The cached landscape can replace
      // the material on the same mesh between turns.
      const shadow = o.onBeforeShadow
      o.onBeforeShadow = (...args) => {
        shadow.call(o, ...args)
        args[5].alphaTest = (o.material as T.Material).alphaTest
      }
      casters.add(o)
    }
    if (bound.has(m)) return
    bound.add(m)
    const active = { value: false }
    const start = m.onBeforeRender
    const key = m.customProgramCacheKey() + ':leafCoverage'
    const compile = m.onBeforeCompile
    m.alphaToCoverage = true
    m.customProgramCacheKey = () => key
    m.onBeforeRender = (...args) => {
      start.call(m, ...args)
      const target = args[0].getRenderTarget()
      active.value = target ? target.samples > 1 : defaultMSAA
    }
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer)
      shader.uniforms.cutoutMSAA = active
      shader.fragmentShader =
        'uniform bool cutoutMSAA;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', edges)
    }
  })
}
