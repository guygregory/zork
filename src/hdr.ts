import * as T from 'three'

// The world stays in linear light up to the final pass. Render targets are
// allocated only for supported GPUs and released when the effect is disabled.
// The final ACES transform is for a standard sRGB browser canvas.
export function film(renderer: T.WebGLRenderer, software: boolean) {
  const gl = renderer.getContext()
  const supported = !!gl.getExtension('EXT_color_buffer_float')
  let enabled = supported && !software
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const scene = new T.Scene()
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial())
  screen.frustumCulled = false
  scene.add(screen)
  const size = new T.Vector2()
  let source: T.WebGLRenderTarget | undefined
  const down: T.WebGLRenderTarget[] = []
  const vertexShader = `
    varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
  `
  const filter = new T.ShaderMaterial({
    vertexShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { src: { value: null }, pitch: { value: new T.Vector2() }, extract: { value: 0 } },
    fragmentShader: `
      varying vec2 st;
      uniform sampler2D src;
      uniform vec2 pitch;
      uniform float extract;
      vec3 sampleLight(vec2 uv) {
        vec3 c=clamp(texture2D(src,uv).rgb,0.,12.);
        if (extract < .5) return c;
        float luminance=dot(c,vec3(.2126,.7152,.0722));
        return c*(smoothstep(.72,1.84,luminance)*max(0.,luminance-.65)/max(.001,luminance));
      }
      void main(){
        vec3 c=sampleLight(st)*.25;
        c+=(sampleLight(st+pitch*vec2(1.,1.))+sampleLight(st+pitch*vec2(-1.,1.))+
            sampleLight(st+pitch*vec2(-1.,-1.))+sampleLight(st+pitch*vec2(1.,-1.)))*.125;
        c+=(sampleLight(st+pitch*vec2(2.,0.))+sampleLight(st+pitch*vec2(-2.,0.))+
            sampleLight(st+pitch*vec2(0.,2.))+sampleLight(st+pitch*vec2(0.,-2.)))*.0625;
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const finish = new T.ShaderMaterial({
    vertexShader,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      image: { value: null },
      nearGlow: { value: null },
      midGlow: { value: null },
      wideGlow: { value: null },
      strength: { value: 0.112 },
    },
    fragmentShader: `
      varying vec2 st;
      uniform sampler2D image,nearGlow,midGlow,wideGlow;
      uniform float strength;
      void main(){
        vec3 linearColor=texture2D(image,st).rgb;
        vec3 diffusion=.26*texture2D(nearGlow,st).rgb+.37*texture2D(midGlow,st).rgb+.37*texture2D(wideGlow,st).rgb;
        gl_FragColor=vec4(linearColor+diffusion*strength,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  function release() {
    source?.dispose()
    source = undefined
    down.splice(0).forEach((target) => target.dispose())
  }
  function configure(request: boolean) {
    enabled = supported && request
    if (!enabled) release()
  }
  function render(world: T.Scene, eye: T.Camera) {
    if (!enabled) {
      renderer.render(world, eye)
      return
    }
    renderer.getDrawingBufferSize(size)
    const w = Math.max(1, size.x),
      h = Math.max(1, size.y)
    if (!source || source.width !== w || source.height !== h) {
      release()
      source = new T.WebGLRenderTarget(w, h, {
        type: T.HalfFloatType,
        depthBuffer: true,
        samples: software || w * h > 2500000 ? 0 : Math.min(4, renderer.capabilities.maxSamples),
      })
      for (const divisor of [4, 8, 16])
        down.push(
          new T.WebGLRenderTarget(Math.ceil(w / divisor), Math.ceil(h / divisor), {
            type: T.HalfFloatType,
            depthBuffer: false,
          }),
        )
    }
    renderer.setRenderTarget(source)
    renderer.render(world, eye)
    const u = filter.uniforms
    screen.material = filter
    for (let i = 0; i < down.length; i++) {
      const prior = i ? down[i - 1] : source
      u.src.value = prior.texture
      u.pitch.value.set(1.51 / prior.width, 1.51 / prior.height)
      u.extract.value = i ? 0 : 1
      renderer.setRenderTarget(down[i])
      renderer.render(scene, camera)
    }
    screen.material = finish
    finish.uniforms.image.value = source.texture
    finish.uniforms.nearGlow.value = down[0].texture
    finish.uniforms.midGlow.value = down[1].texture
    finish.uniforms.wideGlow.value = down[2].texture
    renderer.setRenderTarget(null)
    renderer.render(scene, camera)
  }
  return {
    supported,
    render,
    configure,
    get active() {
      return enabled
    },
  }
}
