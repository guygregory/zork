import * as T from 'three'
import { beamDecay, finiteSource } from './falloff'

// The spotlight's shadow camera already sees all the opaque surfaces hit
// by the lamp, even behind the player's hand. Reuse that view. Depths are
// metres in eye space throughout, so the small light volume follows a turn
// without losing precision in the outer chambers or along the river.
const common = `
  uniform highp sampler2DShadow lampDepth;
  uniform mat4 viewToLamp;
  uniform vec3 origin;
  float unobstructed(vec3 p,float bias){
    vec3 path=p-origin;
    vec4 beam=viewToLamp*vec4(p-path*min(.42,bias/max(.01,length(path))),1.);
    if(beam.w<=.12)return 1.;
    vec3 ndc=beam.xyz/beam.w;
    if(any(lessThan(ndc,vec3(0.)))||any(greaterThan(ndc,vec3(1.))))return 1.;
    return texture(lampDepth,ndc);
  }
`

// A 16 x 10 sunflower of rays, uniform in solid angle out to 58 degrees.
// The depth texture uses hardware comparisons, so bracket the first visible
// surface in metres. The per-texel normal uses the shorter neighbour on
// each axis to avoid fictitious slopes across railings and door frames.
const samplePatches =
  common +
  finiteSource +
  `
  uniform mat4 lampToView;
  uniform sampler2D image,depth;
  uniform vec4 lens;
  uniform vec2 focal,limits,cone;
  uniform vec3 power;
  layout(location=1) out highp vec4 orientation;
  layout(location=2) out highp vec4 flux;

  vec3 hit(vec2 uv){
    float lo=limits.x,hi=min(limits.y,8.);
    for(int i=0;i<12;i++){
      float z=.5*(lo+hi);
      float level=(limits.y/(limits.y-limits.x))*(1.-limits.x/z);
      if(texture(lampDepth,vec3(uv,level))>.5)lo=z;
      else hi=z;
    }
    return vec3((2.*uv-1.)/focal,-1.)*(.5*(lo+hi));
  }
  vec3 closer(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
  void main(){
    float i=floor(gl_FragCoord.y)*16.+floor(gl_FragCoord.x);
    float angle=2.39996323*i;
    const float cap=.47;
    const float solidAngle=6.2831853*cap/160.;
    float cosine=1.-(i+.5)*(cap/160.);
    vec2 slope=vec2(cos(angle),sin(angle))*sqrt(1.-cosine*cosine)/cosine;
    vec2 uv=.5+.5*slope*focal;
    vec3 center=hit(uv);
    float r=length(center);
    gl_FragColor=vec4(0.);
    orientation=vec4(0.);
    flux=vec4(0.);
    if(r>7.88||r<.22)return;

    vec2 stepSize=vec2(2.)/vec2(textureSize(lampDepth,0));
    vec2 h=vec2(stepSize.x,0.),v=vec2(0.,stepSize.y);
    vec3 east=closer(hit(uv+h)-center,center-hit(uv-h));
    vec3 up=closer(hit(uv+v)-center,center-hit(uv-v));
    vec3 normal=cross(east,up);
    float area=length(normal);
    if(area<1.e-9)return;
    normal/=area;
    float incidence=dot(normal,-center/r);
    if(incidence<.045)return;
    vec3 p=(lampToView*vec4(center,1.)).xyz;
    vec2 st=.5-.5*p.xy/(lens.xy*p.z);
    // Estimate diffuse radiance only on the lit face. Cap glare from brass
    // trim, water, bare filaments or daylight. A face behind an occluder
    // must never inherit the colour of that occluder.
    float coneWeight=smoothstep(cone.x,cone.y,cosine);
    float limit=coneWeight*incidence*pow(lanternRange(r),-${beamDecay})*.31831;
    vec3 irradiance=power*limit;
    vec3 outgoing=irradiance*.083;
    if(p.z<-.02&&all(greaterThan(st,vec2(0.)))&&all(lessThan(st,vec2(1.)))){
      float dz=texture2D(depth,st).r;
      float z=lens.z*lens.w/(lens.w-dz*(lens.w-lens.z));
      float confidence=1.-smoothstep(.023,.094,abs(z+p.z)/max(1.,z));
      confidence*=smoothstep(0.,.063,min(.5-abs(st.x-.5),.5-abs(st.y-.5)));
      vec3 visible=clamp(texture2D(image,st).rgb,vec3(0.),irradiance*.69);
      outgoing=mix(outgoing,visible,confidence);
    }
    float areaOnSurface=solidAngle*r*r/max(.17,incidence);
    gl_FragColor=vec4(p,areaOnSurface);
    orientation=vec4(mat3(lampToView)*normal,1.);
    flux=vec4(outgoing*areaOnSurface*(1.-smoothstep(6.,7.88,r)),1.);
  }
`

// One diffuse reflection. 18 x 14 x 14 samples at 50 cm spacing. Store
// the first angular moment too: the back of a nearby pillar should stay
// dark even if it shares its nearest sample with the illuminated face.
const volume = `
  const vec3 cells=vec3(18.,14.,14.);
  const vec3 corner=vec3(-4.25,-3.25,-.25);
  const vec3 stride=vec3(.5,.5,-.5);
`
const gather =
  common +
  volume +
  `
  uniform sampler2D positions,normals,radiance;
  layout(location=1) out highp vec4 moment;

  void main(){
    vec2 ij=floor(gl_FragCoord.xy);
    vec3 p=corner+stride*vec3(mod(ij.x,cells.x),ij.y,floor(ij.x/cells.x));
    vec3 color=vec3(0.);
    vec3 direction=vec3(0.);
    float total=0.;
    for(int i=0;i<160;i++){
      ivec2 addr=ivec2(i%16,i/16);
      vec4 source=texelFetch(positions,addr,0);
      if(source.w==0.)continue;
      vec3 ray=source.xyz-p;
      float r2=dot(ray,ray);
      if(r2>21.)continue;
      vec3 axis=ray*inversesqrt(.0001+r2);
      float facing=-dot(texelFetch(normals,addr,0).xyz,axis);
      if(facing<=.013)continue;
      // Block energy coming through a return wall or a thin partition.
      // Sample towards both ends; the emitter itself is known to be lit.
      float visible=unobstructed(p+ray*.163,.111);
      visible*=unobstructed(p+ray*.409,.079);
      if(visible<=.01)continue;
      visible*=unobstructed(p+ray*.612,.067);
      visible*=unobstructed(p+ray*.834,.053);
      float w=visible*facing*(1.-smoothstep(8.,21.,r2))/(r2+.087+.31831*source.w);
      vec3 light=texelFetch(radiance,addr,0).rgb*w;
      float l=dot(light,vec3(.26,.63,.11));
      color+=light;
      direction+=axis*l;
      total+=l;
    }
    gl_FragColor=vec4(color,1.);
    moment=vec4(direction,total);
  }
`

export const reflectedLight =
  volume +
  `
  uniform sampler2D lampColor,lampDirection;
  uniform bool hasBounce;

  vec4 blendCell(sampler2D grid,vec3 q){
    float k=floor(q.z);
    vec2 coord=(q.xy+.5+vec2(k*cells.x,0.))/(cells.xy*vec2(cells.z,1.));
    return mix(texture2D(grid,coord),texture2D(grid,coord+vec2(1./cells.z,0.)),q.z-k);
  }
  vec3 reflected(vec3 p,vec3 n,vec3 base){
    vec3 q=(p+.123*n-corner)/stride;
    vec3 margin=min(q,cells-1.-q);
    float fade=smoothstep(0.,1.417,min(min(margin.x,margin.y),margin.z));
    if(fade==0.)return vec3(0.);
    vec4 direction=blendCell(lampDirection,q);
    float mu=clamp(dot(n,direction.xyz)/max(direction.w,.0001),-1.,1.);
    float irradiance=max(0.,.217+.5*mu+.267*mu*mu);
    vec3 incoming=blendCell(lampColor,q).rgb;
    // A diffuse receiver. Retain the local pattern in areas barely
    // reached by the direct light, and roll off high-intensity hot spots.
    vec3 reflectance=.074+.405*sqrt(base/(.34+base));
    return fade*irradiance*reflectance*.229*incoming/(1.+.293*incoming);
  }
`
export function lamplight(
  renderer: T.WebGLRenderer,
  screen: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>,
  scene: T.Scene,
  camera: T.Camera,
  vertexShader: string,
) {
  let patches: T.WebGLRenderTarget | undefined
  let grid: T.WebGLRenderTarget | undefined
  const base = { vertexShader, depthTest: false, depthWrite: false, toneMapped: false }
  const shared = {
    lampDepth: { value: null as T.DepthTexture | null },
    viewToLamp: { value: new T.Matrix4() },
    origin: { value: new T.Vector3() },
  }
  const measure = new T.ShaderMaterial({
    ...base,
    fragmentShader: samplePatches,
    uniforms: {
      ...shared,
      lampToView: { value: new T.Matrix4() },
      image: { value: null as T.Texture | null },
      depth: { value: null as T.Texture | null },
      lens: { value: new T.Vector4() },
      focal: { value: new T.Vector2() },
      limits: { value: new T.Vector2() },
      cone: { value: new T.Vector2() },
      power: { value: new T.Color() },
    },
  })
  const illuminate = new T.ShaderMaterial({
    ...base,
    fragmentShader: gather,
    uniforms: {
      ...shared,
      positions: { value: null as T.Texture | null },
      normals: { value: null as T.Texture | null },
      radiance: { value: null as T.Texture | null },
    },
  })
  let previous: T.DepthTexture | null = null
  let intensity = -1
  const color = new T.Color()
  const view = new T.Matrix4(),
    lens = new T.Matrix4()
  function release() {
    previous = null
    patches?.dispose()
    grid?.dispose()
    patches = grid = undefined
    const u = measure.uniforms,
      g = illuminate.uniforms
    shared.lampDepth.value = null
    u.depth.value = u.image.value = null
    g.positions.value = g.normals.value = g.radiance.value = null
  }
  function trace(light: T.SpotLight, eye: T.PerspectiveCamera, frame: T.WebGLRenderTarget, refresh = true) {
    const shadow = light?.shadow
    const map = shadow?.map?.depthTexture
    if (
      !light?.castShadow ||
      light.intensity <= 0 ||
      !map ||
      !frame.depthTexture ||
      map.compareFunction !== T.LessEqualCompare
    )
      return null
    // Revisit every moving frame. At rest share the shadow camera's
    // invalidation rules for held objects, animated enemies and doors.
    if (
      !refresh &&
      grid &&
      previous === map &&
      intensity === light.intensity &&
      color.equals(light.color) &&
      view.equals(eye.matrixWorld) &&
      lens.equals(eye.projectionMatrix)
    )
      return grid
    previous = map
    intensity = light.intensity
    color.copy(light.color)
    view.copy(eye.matrixWorld)
    lens.copy(eye.projectionMatrix)
    patches ??= new T.WebGLRenderTarget(16, 10, {
      type: T.HalfFloatType,
      count: 3,
      depthBuffer: false,
      magFilter: T.NearestFilter,
      minFilter: T.NearestFilter,
    })
    grid ??= new T.WebGLRenderTarget(18 * 14, 14, { type: T.HalfFloatType, count: 2, depthBuffer: false })
    const u = measure.uniforms
    const beam = shadow.camera
    shared.lampDepth.value = map
    shared.viewToLamp.value.multiplyMatrices(shadow.matrix, eye.matrixWorld)
    u.lampToView.value.multiplyMatrices(eye.matrixWorldInverse, beam.matrixWorld)
    shared.origin.value.setFromMatrixPosition(u.lampToView.value)
    u.lens.value.set(
      1 / eye.projectionMatrix.elements[0],
      1 / eye.projectionMatrix.elements[5],
      eye.near,
      eye.far,
    )
    u.focal.value.set(beam.projectionMatrix.elements[0], beam.projectionMatrix.elements[5])
    u.limits.value.set(beam.near, beam.far)
    u.cone.value.set(Math.cos(light.angle), Math.cos(light.angle * (1 - light.penumbra)))
    u.power.value.copy(light.color).multiplyScalar(light.intensity)
    u.image.value = frame.texture
    u.depth.value = frame.depthTexture
    screen.material = measure
    renderer.setRenderTarget(patches)
    renderer.render(scene, camera)
    const g = illuminate.uniforms
    g.positions.value = patches.textures[0]
    g.normals.value = patches.textures[1]
    g.radiance.value = patches.textures[2]
    screen.material = illuminate
    renderer.setRenderTarget(grid)
    renderer.render(scene, camera)
    renderer.setRenderTarget(frame)
    return grid
  }
  return { trace, release }
}
