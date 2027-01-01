import * as T from 'three'
import { dapple } from './dapple'

// The PCF shadow pass already produces two attachments. Hardware depth
// comparisons use the depth texture. The MeshDepthMaterial colour attachment
// also stores (1 - clip depth), coarse but adequate to estimate the distance
// from a receiver to a blocker in an orthographic sun view. A white clear
// texel never blocks the sun. No extra light view or copy is needed.
const diskKernel = `
  uniform highp sampler2D blockers;
  uniform vec3 solarScale;
  #ifdef LEAF_MOTION
    uniform highp vec2 leafPhase;
    uniform highp vec2 leafAxis;
  #endif
  vec4 gapAt(ivec2 pixel,ivec2 size,float receiver){
    vec4 sampleData=texelFetch(blockers,clamp(pixel,ivec2(0),size-1),0);
    float value=sampleData.r;
    float gap=(value-(1.-receiver))*solarScale.z;
    // Reject the white clear and the half-quantum uncertainty of a
    // receiver that is its own nearest visible surface.
    float w=step(value,.998)*smoothstep(.19,.61,gap);
    vec2 motion=vec2(0.);
    #ifdef LEAF_MOTION
      if(sampleData.a<.5)motion=(2.*sampleData.gb-1.)*w;
    #endif
    return vec4(max(0.,gap)*w,w,motion);
  }

  float sampleSolarDisk(highp sampler2DShadow depth,vec2 size,vec3 receiver,vec2 dz,out vec2 footprint){
    footprint=vec2(0.);
    vec2 center=receiver.xy*size;
    vec4 found=gapAt(ivec2(center),ivec2(size),receiver.z);
    vec2 limit=clamp(solarScale.xy*9.*size,vec2(2.25),vec2(8.));
    // Five depth reads near the sun ray determine the angular extent
    // of the blocker. The corners of the circumscribed square reach
    // both sides of a cast edge even at the maximum filter radius.
    for(int i=0;i<4;i++){
      vec2 dir=vec2((i%2)==0?-1.:1.,i<2?-1.:1.);
      vec2 offset=dir*limit;
      found+=gapAt(ivec2(center+offset),ivec2(size),receiver.z+dot(dz,offset/size));
    }
    // Hardware bilinear comparison already resolves an edge whose
    // projected diameter is smaller than a texel.
    if(found.y<=0.)return texture(depth,receiver);
    float gap=found.x/max(1.,found.y);
    vec2 penumbra=solarScale.xy*size*gap;
    vec2 r=clamp(sqrt(vec2(.94)+penumbra*penumbra),vec2(.97),limit);
    footprint=r/size;
    vec2 flutter=vec2(0.);
    #ifdef LEAF_MOTION
      // Fold coherent canopy motion into the existing disk taps. The
      // radius bounds the change and static blockers damp it. Preserve
      // the contact end of the filter, especially at a wall or trunk.
      float sway=dot(found.zw,leafPhase)/max(2.,found.y);
      flutter=clamp(-sway*leafAxis*size,-.61*r,.61*r)*smoothstep(.73,3.341,gap);
    #endif
    // Work in a rotating basis to avoid twelve separate trigonometric
    // evaluations. Each comparison includes four bilinearly filtered taps.
    float phi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
    vec2 v=vec2(cos(phi),sin(phi));
    float light=0.;
    for(int i=0;i<12;i++){
      vec2 offset=(flutter+v*sqrt((float(i)+.5)/12.)*r)/size;
      float ref=receiver.z+clamp(dot(dz,offset),-.0024,.0024);
      light+=texture(depth,vec3(receiver.xy+offset,ref));
      v=mat2(-.737369,.675490,-.675490,-.737369)*v;
    }
    return light/12.;
  }
`

export function diskUniforms(shadow: T.DirectionalLightShadow) {
  const { left, right, top, bottom, near, far } = shadow.camera
  // Angular half-width of the solar disc, in radians. The light-space
  // projection across two rooms can be wider than it is tall.
  const angle = 0.00465
  return {
    blockers: {
      get value() {
        return shadow.map?.texture ?? null
      },
    },
    solarScale: { value: new T.Vector3(angle / (right - left), angle / (top - bottom), far - near) },
  }
}

// Water is a receiver only. All rays that enter through the same
// patch of water see roughly the same angular size of the sun. Use
// the surface footprint again when integrating the submerged samples.
export const waterSun =
  diskKernel +
  `
  vec2 solarRadius=vec2(0.);
  float incidentSun(vec3 sh){
    if(hasShadow<.5||any(lessThanEqual(sh,vec3(0.)))||any(greaterThanEqual(sh,vec3(1.))))return 1.;
    return sampleSolarDisk(shadow,vec2(textureSize(shadow,0)),sh,vec2(0.),solarRadius);
  }
  float transmittedSun(vec3 sh){
    if(solarRadius.x<=0.)return texture(shadow,sh);
    vec3 u=vec3(solarRadius*vec2(.284,.649),0.);
    vec3 v=vec3(solarRadius*vec2(-.649,.284),0.);
    return .25*(texture(shadow,sh+u)+texture(shadow,sh-u)+texture(shadow,sh+v)+texture(shadow,sh-v));
  }
`

const solarDisk = `
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0
  uniform float softSun;
  ${diskKernel}
  float sunVisibility(sampler2DShadow depth,vec2 size,float amount,float bias,float radius,vec4 clip){
    #ifdef USE_REVERSED_DEPTH_BUFFER
      return getShadow(depth,size,amount,bias,radius,clip);
    #else
      if(softSun==0.||textureSize(blockers,0).x<2)
        return getShadow(depth,size,amount,bias,radius,clip);
      vec3 receiver=clip.xyz/clip.w;
      receiver.z+=bias;
      vec3 dx=dFdx(receiver),dy=dFdy(receiver);
      if(any(lessThan(receiver,vec3(0.)))||any(greaterThan(receiver,vec3(1.))))return 1.;
      // Receiver plane depth gradient, in shadow UV. Ignore degenerate
      // projections and cap the correction on silhouettes.
      float det=dx.x*dy.y-dx.y*dy.x;
      vec2 dz=vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z);
      dz=abs(det)<1.e-13?vec2(0.):clamp(dz/det,vec2(-2.),vec2(2.));
      vec2 footprint;
      return mix(1.,sampleSolarDisk(depth,size,receiver,dz,footprint),amount);
    #endif
  }
#else
  #define sunVisibility getShadow
#endif
`

export function sunlight(
  scene: T.Scene,
  sun: T.DirectionalLight,
  enabled: () => boolean,
  wind?: { value: number },
) {
  if (!sun.castShadow) return
  const shadow = sun.shadow
  const canopy = wind && dapple(scene, sun, wind)
  const values = {
    ...canopy,
    ...diskUniforms(shadow),
    softSun: {
      get value() {
        return enabled() ? 1 : 0
      },
    },
  }
  const seen = new Set<T.Material>()
  scene.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    const m = node.material
    if (!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) || seen.has(m)) return
    seen.add(m)
    const key = m.customProgramCacheKey() + (canopy ? ':dapple' : '') + ':solar'
    const before = m.onBeforeCompile
    m.needsUpdate = true
    m.customProgramCacheKey = () => key
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer)
      Object.assign(shader.uniforms, values)
      const prefix = '#include <shadowmap_pars_fragment>'
      if (canopy) shader.fragmentShader = '#define LEAF_MOTION\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader
        .replace(prefix, prefix + '\n' + solarDisk)
        .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin)
        .replace('getShadow( directionalShadowMap[', 'sunVisibility( directionalShadowMap[')
        .replace(
          'getDirectionalLightInfo( directionalLight, directLight );',
          `
          getDirectionalLightInfo( directionalLight, directLight );
          #if defined( SURFACE_RELIEF ) && defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0
            if(softSun>.5)directLight.color*=sunOnFacet(joint,directLight.direction);
          #endif
        `,
        )
    }
  })
}
