import * as T from 'three'
import { lamplight, reflectedLight } from './lamplight'
import { lampMist, mistField } from './lamphaze'
import { prism } from './rose'
import { displayTransfer } from './display'
import { photometer } from './exposure'
import { transmission } from './refraction'
import type { LightField } from './atmosphere'

// The world stays in linear light up to the final pass. Render targets are
// allocated only for supported GPUs and released when the effect is disabled.
// ACES establishes the base grade shared by both display paths.
export function film(renderer: T.WebGLRenderer, software: boolean) {
  const water = transmission(renderer)
  const gl = renderer.getContext() as WebGL2RenderingContext
  let supported = !!gl.getExtension('EXT_color_buffer_float')
  // MAX_SAMPLES alone describes the device, not this color/depth pair.
  // Request only a count the driver reports for both actual formats.
  const counts = (fmt: number): Int32Array =>
    gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES) || new Int32Array()
  const depthCounts = counts(gl.DEPTH_COMPONENT24)
  const maxAA = supported
    ? Math.max(0, ...Array.from(counts(gl.RGBA16F)).filter((n) => n <= 4 && depthCounts.includes(n)))
    : 0
  let aa = software ? 0 : maxAA
  let limited = false
  let enabled = supported && !software
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const scene = new T.Scene()
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial())
  screen.frustumCulled = false
  scene.add(screen)
  const size = new T.Vector2()
  let source: T.WebGLRenderTarget | undefined, scattering: T.WebGLRenderTarget | undefined
  const down: T.WebGLRenderTarget[] = []
  const vertexShader = `
    varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
  `
  // The same uniform controls the baked diffuse term, the contact
  // contribution and the secondary light from the moving lamp.
  const diffuseGain = new T.Uniform(1)
  const diffuse = lamplight(renderer, screen, scene, camera, vertexShader)
  const meter = photometer(renderer, screen, scene, camera, vertexShader)
  let adapt = !software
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
      vec4 sampleLight(vec2 uv) {
        vec4 source=texture2D(src,uv);
        if (extract < .5) return source;
        vec3 c=clamp(source.rgb,0.,12.);
        float luminance=dot(c,vec3(.2126,.7152,.0722));
        vec3 halo=c*(smoothstep(.72,1.84,luminance)*max(0.,luminance-.65)/max(.001,luminance));
        return vec4(halo,min(luminance,1.42));
      }
      void main(){
        vec4 c=sampleLight(st)*.25;
        c+=(sampleLight(st+pitch*vec2(1.,1.))+sampleLight(st+pitch*vec2(-1.,1.))+
            sampleLight(st+pitch*vec2(-1.,-1.))+sampleLight(st+pitch*vec2(1.,-1.)))*.125;
        c+=(sampleLight(st+pitch*vec2(2.,0.))+sampleLight(st+pitch*vec2(-2.,0.))+
            sampleLight(st+pitch*vec2(0.,2.))+sampleLight(st+pitch*vec2(0.,-2.)))*.0625;
        gl_FragColor=c;
      }`,
  })
  // Reconstruct eye-space positions from the depth buffer. A ring of
  // neighboring surfaces contributes contact occlusion and a small diffuse
  // bounce. March through the sun's actual visibility field for shafts in air.
  const mist = mistField()
  const atmosphere = new T.ShaderMaterial({
    vertexShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      ...mist.uniforms,
      image: { value: null },
      depth: { value: null },
      pixel: { value: new T.Vector2() },
      lens: { value: new T.Vector4() },
      shadowView: { value: new T.Matrix4() },
      solarDisk: { value: new T.Vector2() },
      toSource: { value: new T.Vector3() },
      scatterTint: { value: new T.Color() },
      lampColor: { value: null },
      lampDirection: { value: null },
      hasBounce: { value: false },
      diffuseGain,
      fromEye: { value: new T.Matrix4() },
      windowFilm: { value: null },
      aperture: { value: new T.Vector4(0, 0, 0, 0) },
      slope: { value: new T.Vector2() },
      sunDepth: { value: null },
      air: { value: 0 },
      falloff: { value: 0 },
    },
    fragmentShader: `
      varying vec2 st;
      uniform sampler2D image,depth;
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 fromEye;
      ${prism}
      ${reflectedLight}
      ${lampMist}
      uniform mat4 shadowView;
      uniform vec4 lens;
      uniform vec2 pixel;
      uniform vec3 scatterTint,toSource;
      uniform vec2 solarDisk;
      uniform float air,falloff,diffuseGain;
      // The atmosphere runs at half resolution. Its texel centres land
      // on full-resolution texel edges. Fetch positions at exact integer
      // addresses so one rounded sample cannot flip the floor normal.
      ivec2 texel(ivec2 p){
        return clamp(p,ivec2(0),textureSize(depth,0)-1);
      }
      vec3 eyePosition(ivec2 p) {
        float d=texelFetch(depth,p,0).r;
        vec2 uv=(vec2(p)+.5)*pixel;
        float z=lens.z*lens.w/(lens.w-d*(lens.w-lens.z));
        return vec3((uv*2.-1.)*lens.xy,-1.)*z;
      }
      vec3 shorter(vec3 a,vec3 b){
        if(dot(b,b)==0.)return a;
        return dot(a,a)>0.&&abs(a.z)<abs(b.z)?a:b;
      }
      void main(){
        ivec2 center=ivec2(gl_FragCoord.xy)*2;
        const ivec2 dx=ivec2(1,0),dy=ivec2(0,1);
        vec3 p=eyePosition(center);
        vec3 n=cross(
          shorter(eyePosition(texel(center+dx))-p,p-eyePosition(texel(center-dx))),
          shorter(eyePosition(texel(center+dy))-p,p-eyePosition(texel(center-dy))));
        n*=inversesqrt(max(1.e-26,dot(n,n)));
        float angle=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 v=vec2(cos(6.283*angle),sin(6.283*angle));
        float ao=0.;
        vec3 bounce=vec3(0.);
        if(p.z> -22.&&p.z<-.58){
          float extent=clamp(.115-p.z*.073,.16,.76);
          for(int i=0;i<12;i++){
            float r=(float(i)+.52)/12.;
            vec2 span=v*extent*(.043+r*r)/(-2.*lens.xy*p.z*pixel);
            ivec2 tap=texel(center+ivec2(round(span)));
            vec3 offset=eyePosition(tap)-p;
            float reach=length(offset);
            float a=max(0.,dot(n,offset)-.002)/(reach+.002);
            float w=a*(1.-smoothstep(.0,extent,reach));
            ao+=w;
            bounce+=min(vec3(2.7),texelFetch(image,tap,0).rgb)*w;
            v=mat2(-.73737,.67549,-.67549,-.73737)*v;
          }
        }
        vec3 color=bounce*.0105*diffuseGain;
        if(hasBounce&&p.z<-.545&&p.z> -6.9)
          color+=reflected(p,n,max(vec3(0.),texelFetch(image,center,0).rgb))*clamp(exp2(-ao*.237),.37,1.);
        color+=backscatter(p,angle);
        if(air>.0001){
          vec3 d=normalize(p);
          float len=min(length(p),falloff);
          // Jitter within each stratum rather than shifting a whole column
          // of samples by one amount. This breaks up repeated lines in shafts
          // behind narrow slats and stays still when the player stops.
          const int taps=40;
          float stepLength=len/float(taps);
          vec3 origin=shadowView[3].xyz;
          vec3 stepSun=mat3(shadowView)*d*stepLength;
          vec3 integrated=vec3(0.);
          vec3 rayStep=mat3(fromEye)*d*stepLength;
          vec3 eye=fromEye[3].xyz;
          float loss=exp(-.06*stepLength);
          float transmission=1.;
          float seed=fract(dot(gl_FragCoord.xy,vec2(.75487766,.56984029)));
          // Distribute the same depth comparisons over the apparent disc of
          // the sun. One infinitesimal ray can put the entire camera path
          // inside a slat's shadow, leaving a black stripe through the air.
          vec2 dir=v;
          for(int j=0;j<taps;j++){
            seed=fract(seed+.61803399);
            vec3 sh=origin+stepSun*(float(j)+seed);
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            sh.xy+=dir*solarDisk*sqrt(seed);
            if(all(greaterThan(sh,vec3(.002)))&&all(lessThan(sh,vec3(.998)))){
              float flux=texture(sunDepth,sh)*transmission;
              vec3 tint=vec3(1.);
              if(aperture.w>0.&&flux>0.){
                vec3 samplePoint=eye+rayStep*(float(j)+seed);
                if(samplePoint.y<aperture.y)tint=filterSun(windowPlane(samplePoint),3.92);
              }
              integrated+=tint*flux;
            }
            transmission*=loss;
          }
          float g=clamp(dot(toSource,d),0.,1.);
          float phase=.27+.37*g*g+1.28*pow(g,9.);
          color+=scatterTint*(integrated*air*phase*stepLength);
        }
        gl_FragColor=vec4(color,clamp(exp2(-ao*.29),.32,1.));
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
      iris: { value: null as T.Texture | null },
      automatic: { value: false },
      extended: { value: false },
      strength: { value: 0.087 },
      coverage: { value: 0.872 },
      scatter: { value: null },
      depth: { value: null },
      pixel: { value: new T.Vector2() },
      lens: { value: new T.Vector2() },
      outside: { value: 0 },
    },
    fragmentShader: `
      varying vec2 st;
      ${displayTransfer}
      uniform sampler2D image,nearGlow,midGlow,wideGlow,iris;
      uniform bool automatic;
      uniform sampler2D scatter,depth;
      uniform vec2 pixel,lens;
      uniform float strength,outside,coverage;
      float distanceAt(vec2 uv) {
        float d=texture2D(depth,uv).r;
        return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
      }
      float weight(vec3 c) {
        float y=max(0.,dot(c,vec3(.25,.6,.15)));
        return sqrt(y/(1.+y));
      }
      // Resolve along edges using perceptual luminance for the search
      // and the original linear HDR samples for the result. Constrain the
      // long taps to the neighborhood range to retain thin rails and wires.
      vec3 antialias(vec3 base){
        vec2 p=pixel*.792;
        vec3 a=texture2D(image,st-p).rgb;
        vec3 b=texture2D(image,st+p).rgb;
        vec3 c=texture2D(image,st+vec2(p.x,-p.y)).rgb;
        vec3 d=texture2D(image,st+vec2(-p.x,p.y)).rgb;
        float lm=weight(base),la=weight(a),lb=weight(b),lc=weight(c),ld=weight(d);
        float low=min(lm,min(min(la,lb),min(lc,ld)));
        float high=max(lm,max(max(la,lb),max(lc,ld)));
        float contrast=high-low;
        if(contrast<max(.041,high*.124))return base;
        float mean=.25*(la+lb+lc+ld);
        vec2 gradient=vec2(ld+lb-la-lc,la+ld-lc-lb);
        float scale=min(abs(gradient.x),abs(gradient.y))+max(.033,mean*.168);
        vec2 axis=pixel*clamp(gradient/scale,-3.83,3.83);
        vec3 nearPair=.5*(texture2D(image,st+axis*.1667).rgb+texture2D(image,st-axis*.1667).rgb);
        vec3 wide=nearPair*.5+.25*(texture2D(image,st+axis*.5).rgb+texture2D(image,st-axis*.5).rgb);
        float y=weight(wide);
        vec3 resolved=(y<low||y>high)?nearPair:wide;
        float single=smoothstep(.231,.984,abs(lm-mean)/contrast);
        vec3 neighborhood=(a+b+c+d)*.25;
        resolved=mix(resolved,neighborhood,.453*single);
        return mix(base,resolved,coverage);
      }

      void main(){
        float z=distanceAt(st);
        vec4 fog=texture2D(scatter,st);
        float total=1.;
        // Joint bilateral reconstruction prevents light from the far wall
        // bleeding across the lantern, window frame or a nearby leaf.
        for(int i=0;i<4;i++){
          vec2 delta=vec2((i%2==0)?1.:-1.,i<2?1.:-1.)*pixel*1.72;
          float w=.78/(1.+abs(distanceAt(st+delta)-z)*14.);
          fog+=texture2D(scatter,st+delta)*w;
          total+=w;
        }
        fog/=total;
        vec3 linearColor=max(vec3(0.),antialias(texture2D(image,st).rgb))*fog.a+fog.rgb;
        vec3 diffusion=.27*texture2D(nearGlow,st).rgb+.37*texture2D(midGlow,st).rgb+.36*texture2D(wideGlow,st).rgb;
        linearColor+=diffusion*strength;
        vec2 q=2.*st-1.;
        float rolloff=1.-.195*smoothstep(.38,1.86,dot(q,q));
        vec3 shadows=vec3(.89,.978,1.057);
        float l=dot(linearColor,vec3(.2126,.7152,.0722));
        linearColor*=mix(shadows,vec3(1.02,1.,.982),smoothstep(.015,.52,l));
        if(automatic)linearColor*=texelFetch(iris,ivec2(0),0).r;
        gl_FragColor=vec4(linearColor*rolloff,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 filmColor=gl_FragColor.rgb;
        float value=dot(filmColor,vec3(.23,.68,.09));
        filmColor=mix(vec3(value),filmColor,.936-.044*outside);
        float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        gl_FragColor.rgb=filmColor+.009*dither;
        #ifdef TONE_MAPPING
          if(extended){
            // Preserve paper white and shadow detail. Use the exposed
            // light *before* ACES clipping to restore bright highlights.
            vec3 radiance=linearColor*rolloff*toneMappingExposure;
            vec3 hot=max(vec3(0.),radiance-1.);
            vec3 headroom=3.*(1.-exp(-hot*.183))*smoothstep(vec3(0.),vec3(1.05),hot);
            vec3 base=sRGBTransferEOTF(vec4(filmColor,1.)).rgb;
            gl_FragColor.rgb=encodeLight(base+headroom)+dither/255.;
          }
        #endif
      }`,
  })
  function release() {
    meter.release()
    finish.uniforms.iris.value = null
    releaseBuffers()
  }
  function releaseBuffers() {
    diffuse.release()
    atmosphere.uniforms.lampColor.value = atmosphere.uniforms.lampDirection.value = null
    water.release()
    source?.dispose()
    scattering?.dispose()
    scattering = undefined
    source = undefined
    down.splice(0).forEach((target) => target.dispose())
  }
  function configure(request: boolean, useMSAA = !software) {
    const desired = useMSAA ? maxAA : 0
    if (aa !== desired) releaseBuffers()
    aa = desired
    enabled = supported && request
    if (!enabled) release()
  }
  // Draw carried equipment in a reserved slice of the depth buffer. It can
  // overlap a rail without cutting through it. Keep correct depth between the
  // blade, handle, globe and flame, and let HDR glare work across their edges.
  function foreground(world: T.Scene, eye: T.PerspectiveCamera) {
    if (!world.userData.firstPerson) return
    const { lamp, beam } = world.userData.field as LightField
    const fill = lamp.intensity,
      spot = beam.intensity
    const oldMask = eye.layers.mask,
      background = world.background,
      field = eye.fov
    const clear = renderer.autoClear,
      shadow = renderer.shadowMap.autoUpdate
    try {
      // The scene spot is an approximation of the lamp's reflector. At
      // arm's length the housing cuts that beam off. Only light leaking
      // sideways through the globe should illuminate a hand or blade.
      beam.intensity = 0
      lamp.intensity = fill * 0.174
      // Keep equipment at arm’s length across the full field-of-view range.
      if (field !== 65) {
        eye.fov = 65
        eye.updateProjectionMatrix()
      }
      eye.layers.set(2)
      world.background = null
      renderer.autoClear = false
      renderer.shadowMap.autoUpdate = false
      gl.depthRange(0, 0.615)
      renderer.render(world, eye)
    } finally {
      lamp.intensity = fill
      beam.intensity = spot
      gl.depthRange(0, 1)
      if (field !== 65) {
        eye.fov = field
        eye.updateProjectionMatrix()
      }
      eye.layers.mask = oldMask
      world.background = background
      renderer.autoClear = clear
      renderer.shadowMap.autoUpdate = shadow
    }
  }
  function present(extended: boolean) {
    finish.uniforms.extended.value = extended
    renderer.setRenderTarget(null)
    renderer.render(scene, camera)
  }
  function render(world: T.Scene, eye: T.PerspectiveCamera, steady = false, extended = false) {
    const field = world.userData.field as LightField | undefined
    if (!enabled || !field) {
      water.render(world, eye, null)
      foreground(world, eye)
      return null
    }
    renderer.getDrawingBufferSize(size)
    const w = Math.max(1, size.x),
      h = Math.max(1, size.y)
    const samples = limited || w * h > 2500000 ? 0 : aa
    if (!source || source.width !== w || source.height !== h || source.samples !== samples) {
      releaseBuffers()
      source = new T.WebGLRenderTarget(w, h, {
        type: T.HalfFloatType,
        depthBuffer: true,
        depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
        samples,
      })
      scattering = new T.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), {
        type: T.HalfFloatType,
        depthBuffer: false,
      })
      for (const divisor of [4, 8, 16])
        down.push(
          new T.WebGLRenderTarget(Math.ceil(w / divisor), Math.ceil(h / divisor), {
            type: T.HalfFloatType,
            depthBuffer: false,
          }),
        )
    }
    const refresh = field.beam?.shadow.needsUpdate || field.beam?.shadow.autoUpdate
    const composite = water.render(world, eye, source)!
    finish.uniforms.coverage.value = source.samples > 1 ? 0.421 : 0.872
    const volume = diffuseGain.value ? diffuse.trace(field.beam, eye, composite, refresh) : null
    foreground(world, eye)
    const a = atmosphere.uniforms
    a.fromEye.value.copy(eye.matrixWorld)
    mist.update(
      field.beam,
      eye,
      world.fog instanceof T.FogExp2 ? world.fog.density : 0,
      world.userData.waveTime ?? 0,
    )
    a.hasBounce.value = !!volume
    a.lampColor.value = volume?.textures[0] || null
    a.lampDirection.value = volume?.textures[1] || null
    const sun = field.sun
    a.image.value = composite.texture
    a.depth.value = composite.depthTexture
    a.pixel.value.set(1 / w, 1 / h)
    a.lens.value.set(
      1 / eye.projectionMatrix.elements[0],
      1 / eye.projectionMatrix.elements[5],
      eye.near,
      eye.far,
    )
    a.toSource.value.copy(sun.position).sub(sun.target.position).transformDirection(eye.matrixWorldInverse)
    a.shadowView.value.multiplyMatrices(sun.shadow.matrix, eye.matrixWorld)
    const bounds = sun.shadow.camera
    // The high, barred wells above the two halls diffuse the sun through
    // mist. Allow a wider penumbra for the air in those chambers only.
    const diffuseWell = field.room === 52 || field.room === 110
    const penumbra = diffuseWell ? 0.146 : 0.00465 * (field.outdoors ? 11.9 : 8.13)
    a.solarDisk.value.set(penumbra / (bounds.right - bounds.left), penumbra / (bounds.top - bounds.bottom))
    a.windowFilm.value = field.glazing?.image || null
    a.aperture.value.w = 0
    if (field.glazing) {
      a.aperture.value.copy(field.glazing.aperture)
      a.slope.value.copy(field.glazing.slope)
    }
    a.sunDepth.value = sun.shadow.map?.depthTexture || null
    a.scatterTint.value.copy(field.haze)
    a.air.value = sun.castShadow && a.sunDepth.value ? field.scatter : 0
    a.falloff.value = field.airRange ?? (field.outdoors ? 24 : 10)
    screen.material = atmosphere
    renderer.setRenderTarget(scattering!)
    renderer.render(scene, camera)
    const u = filter.uniforms
    screen.material = filter
    for (let i = 0; i < down.length; i++) {
      const prior = i ? down[i - 1] : composite
      u.src.value = prior.texture
      u.pitch.value.set(1.51 / prior.width, 1.51 / prior.height)
      u.extract.value = i ? 0 : 1
      renderer.setRenderTarget(down[i])
      renderer.render(scene, camera)
    }
    finish.uniforms.automatic.value = adapt && !steady
    finish.uniforms.iris.value =
      adapt && !steady
        ? meter.read(down[2].texture, field.room, world.userData.time ?? 0, !diffuseGain.value)
        : null
    screen.material = finish
    finish.uniforms.image.value = composite.texture
    finish.uniforms.scatter.value = scattering!.texture
    finish.uniforms.depth.value = composite.depthTexture
    finish.uniforms.pixel.value.copy(a.pixel.value)
    finish.uniforms.lens.value.set(eye.near, eye.far)
    finish.uniforms.outside.value = field.outdoors ? 1 : 0
    finish.uniforms.nearGlow.value = down[0].texture
    finish.uniforms.midGlow.value = down[1].texture
    finish.uniforms.wideGlow.value = down[2].texture
    present(extended)
    return composite.depthTexture
  }
  return {
    diffuseGain,
    get supported() {
      return supported
    },
    metering(request: boolean) {
      adapt = request && !software
      if (!adapt) meter.release()
    },
    release,
    restore() {
      supported = !!gl.getExtension('EXT_color_buffer_float')
      if (!supported) enabled = false
    },
    limitSamples(value: boolean) {
      limited = value
    },
    get samples() {
      return source?.samples || 0
    },
    render,
    present,
    configure,
    get active() {
      return enabled
    },
  }
}
