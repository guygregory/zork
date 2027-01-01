import * as T from 'three'
import { highlightFootprint } from './highlights'
import { emboss } from './bindings'
import { cornea } from './iris'
import { cleavage } from './cleavage'
import { punctual } from './falloff'
import { capillary } from './capillary'
import { tidemark } from './tidemark'
import { finish } from './enamel'
import { oldGlass } from './windowglass'
import { endgrain } from './hewn'
import { heatSeal } from './vinyl'
import { windRipples } from './drifts'
import { impressions } from './tracks'
import { localGloss } from './gloss'
import { grain, catchmentOffset } from './grain'
import { microRelief, traceMasonry } from './parallax'
import profiles from '../tools/art/relief.json'
import { packed } from './library'
import type { LightField } from './atmosphere'
import type { Reflection } from './reflections'
import { modelSample, irregularSurface, groundCover, variedMaps } from './variation'
import { bedding, exposedRock, reliefNormals, strata } from './outcrop'
import { hasFixtures } from './shadows'
import probes from './probes.json'

const modelMap = T.ShaderChunk.map_fragment.replace(
  'vec4 sampledDiffuseColor = texture2D( map, vMapUv );',
  modelSample,
)

const maps = new Map<string, Promise<T.Texture | null>>()
const textureLoader = new T.TextureLoader()
export function releaseProbes() {
  // This data texture is injected in onBeforeCompile, outside the material
  // map slots. A later room can also bind the same image to a water shader.
  grain.dispose()
  for (const pending of maps.values()) pending.then((t) => t?.dispose())
}

export function probe(room: number, kind: 'light' | 'depth' | 'gloss' | 'sky' = 'light') {
  const shadows = kind === 'depth'
  if (shadows ? !hasFixtures(room) : !(probes as number[]).includes(room)) return Promise.resolve(null)
  const id =
    (shadows
      ? './shadows/l'
      : kind === 'gloss'
        ? './gloss/g'
        : kind === 'sky'
          ? './skylight/s'
          : './lighting/r') +
    room +
    '.webp'
  if (!maps.has(id)) {
    maps.set(
      id,
      textureLoader
        .loadAsync(id)
        .then((tex) => {
          tex.flipY = false
          tex.colorSpace = T.NoColorSpace
          tex.generateMipmaps = !shadows && kind !== 'sky'
          tex.minFilter = shadows
            ? T.NearestFilter
            : kind === 'sky'
              ? T.LinearFilter
              : T.LinearMipmapLinearFilter
          if (shadows) tex.magFilter = T.NearestFilter
          return tex
        })
        .catch(() => {
          console.warn('Lighting unavailable for room', id)
          maps.delete(id)
          return null
        }),
    )
  }
  const current = maps.get(id)!
  maps.delete(id)
  maps.set(id, current)
  if (maps.size > 18) {
    const oldest = maps.keys().next().value!
    const expired = maps.get(oldest)!
    maps.delete(oldest)
    expired.then((t) => t?.dispose())
  }
  return current
}

// For every position, sample an ambient cube aligned to the world. The GPU's
// bilinear filter interpolates across X/Z. Manually blend adjacent Y slices.
// Keep the last half texel off neighboring faces, even for distant scenery.
const transfer = `
uniform sampler2D transport,skyVisibility;
uniform float hasSkylight;
uniform vec3 extent;
uniform float bounce,exterior,gridBase,diffuseGain;
varying vec3 roomPoint;
vec2 atlasSize(){
  return vec2(textureSize(transport,0));
}
// Both maps see the same geometry. Subtract the first ray's clear view
// of the sky before adjusting the indirect exposure. Keep the sky colour,
// including light through stained glass, when the player holds G.
vec4 receiveLight(vec3 encoded,vec4 cover){
  vec3 total=6.*encoded*encoded;
  vec3 sky=min(total,6.*cover.rgb*cover.rgb)*hasSkylight;
  vec3 reflected=total-sky;
  float level=dot(reflected,vec3(.2126,.7152,.0722));
  // Recover low-level transfer on dark stone. Roll off the gain where
  // the return is already bright, particularly on pale sunlit plaster.
  float lift=mix(2.94,.24,exterior)/(1.+11.*level);
  float access=clamp((cover.a-.125)/.875,0.,1.);
  return vec4(sky+reflected*(1.+lift)*diffuseGain,access);
}
vec4 faceLight(vec3 p,float face){
  vec2 uv=vec2(p.x+face*28.,p.z+28.*floor(p.y));
  vec2 a=uv/atlasSize(),b=(uv+vec2(0.,28.))/atlasSize();
  float w=fract(p.y);
  vec3 t=mix(textureLod(transport,a,0.).rgb,textureLod(transport,b,0.).rgb,w);
  vec4 cover=mix(textureLod(skyVisibility,a,0.),textureLod(skyVisibility,b,0.),w);
  return receiveLight(t,cover);
}
// The closest static surface on each of the six projections has its
// own indirect light and a distance in A. Validate depth and orientation
// before replacing the general volume lookup. This preserves lighting on
// free-standing and moving props that pass in front of a baked surface.
vec4 surfaceLight(vec4 current,vec3 geometric){
  if(atlasSize().y<1484.)return current;
  vec3 q=abs(geometric);
  float incidence=max(q.x,max(q.y,q.z));
  if(incidence<=.63)return current;
  float side,limit,depth;
  vec2 uv;
  if(q.y>=max(q.x,q.z)){
    side=geometric.y>0.?5.:4.;
    limit=side<5.?extent.y+gridBase-1.71:1.71-gridBase;
    depth=(side<5.?1.:-1.)*(roomPoint.y-1.71);
    uv=.5+.5*roomPoint.xz/extent.xz;
  }else{
    bool onX=q.x>q.z;
    side=onX?step(geometric.x,0.):2.+step(geometric.z,0.);
    limit=onX?extent.x:extent.z;
    depth=onX?-sign(geometric.x)*roomPoint.x:-sign(geometric.z)*roomPoint.z;
    uv=vec2(.5+.5*(onX?roomPoint.z/extent.z:roomPoint.x/extent.x),(roomPoint.y-gridBase)/extent.y);
  }
  if(depth<.002||depth>limit||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return current;
  vec2 region=vec2(168.,side<4.?112.:168.);
  vec2 at=clamp(uv*region,vec2(.5),region-.5);
  at.y+=(side<4.?700.+side*112.:1148.+(side-4.)*168.);
  vec4 s=textureLod(transport,at/atlasSize(),0.);
  float error=abs((s.a-.22)*limit/.78-depth);
  float w=smoothstep(.63,.919,incidence)*(1.-smoothstep(.014+.002*limit,.045+.006*limit,error));
  if(w<=0.)return current;
  vec4 cover=textureLod(skyVisibility,at/atlasSize(),0.);
  return mix(current,receiveLight(s.rgb,cover),w*.946);
}
vec4 bounced(vec3 wn,vec3 geometric) {
  vec3 samplePoint=(roomPoint+wn*.21-vec3(0.,gridBase,0.))/extent;
  float radius=max(abs(samplePoint.x),abs(samplePoint.z));
  vec4 farLight=vec4(vec3(.53,.59,.69)*exterior,1.);
  // A floor texel has its own irradiance. Distant forest and ridges
  // fall entirely outside the volume. Neither needs twelve probe reads.
  if(radius>=1.38)return farLight;
  float floorMix=(1.-smoothstep(.032,.176,abs(roomPoint.y)))*smoothstep(.55,.93,geometric.y);
  vec4 value=vec4(0.);
  if(floorMix<1.){
    vec3 p=clamp(samplePoint*vec3(14.,16.,14.)+vec3(14.,-.5,14.),vec3(.5,0.,.5),vec3(27.5,14.999,27.5));
    value=faceLight(p,step(wn.x,0.))*wn.x*wn.x+
      faceLight(p,2.+step(wn.y,0.))*wn.y*wn.y+faceLight(p,4.+step(wn.z,0.))*wn.z*wn.z;
  }
  if(floorMix>.0){
    vec2 uv=roomPoint.xz/extent.xz*.5+.5;
    vec2 at=(clamp(uv*168.,.5,167.5)+vec2(0.,448.))/atlasSize();
    vec3 ground=textureLod(transport,at,0.).rgb;
    value=mix(value,receiveLight(ground,textureLod(skyVisibility,at,0.)),floorMix);
  }
  if(floorMix<.995)value=surfaceLight(value,geometric);
  return mix(farLight,value,1.-smoothstep(1.,1.38,radius));
}

vec3 incidentReflection(vec3 r,float rough,vec3 normalWorld) {
  vec3 upper=vec3(extent.x,extent.y+gridBase,extent.z);
  vec3 lower=vec3(-extent.x,gridBase-.12,-extent.z);
  vec3 d=(mix(lower,upper,step(vec3(0.),r))-roomPoint)/(sign(r)*max(abs(r),vec3(.00001))+vec3(.000001));
  float travel=max(0.,min(min(d.x,d.y),d.z));
  vec3 probeRay=normalize(roomPoint+travel*r-vec3(0.,1.81,.97));
  probeRay=normalize(mix(probeRay,r,exterior*.8));
  vec2 uv=vec2(atan(probeRay.x,-probeRay.z)/6.2831853,asin(clamp(probeRay.y,-1.,1.))/3.141593)+.5;
  float lod=rough*4.2;
  vec2 edge=vec2(.5*exp2(lod))/vec2(168.,84.);
  uv=clamp(uv,edge,1.-edge);
  vec3 c=textureLod(transport,vec2(uv.x,(616.+uv.y*84.)/atlasSize().y),lod).rgb;
  #ifdef COARSE_GLOSS
    return c*c*8.;
  #else
    return nearbyReflection(roomPoint+normalWorld*.034,r,rough,c*c*8.);
  #endif
}
`
// Kitchen fill and reflections reach past the open stairwell. Fade
// them over the last steps and above the ceiling, where the unlit
// loft begins. The full attic has its own lighting when entered.
const stairShadow = `
  float topStep=smoothstep(3.12,4.56,roomPoint.y)
    *(1.-smoothstep(.81,1.03,abs(roomPoint.x+4.035)))*smoothstep(3.3,4.8,roomPoint.z);
  // Do not shade the garden seen through the kitchen windows.
  float bay=step(abs(roomPoint.x+3.7),3.04)*step(abs(roomPoint.z-2.4),6.1);
  float loftShade=bay*max(topStep,smoothstep(4.04,4.64,roomPoint.y));
  outgoingLight*=mix(vec3(1.),vec3(.022,.031,.049),loftShade);
`
const reflection = `
uniform sampler2D wetView;
uniform mat4 wetMatrix;
uniform float hasView,moisture;
uniform vec2 catchment;
`
// Reflections stretch in the plane of incidence as the view grazes
// the floor. Sample a broader footprint over old wax than still water.
// Limit high energy before filtering to suppress unresolved sky pinholes.
const varnish = `
#define VARNISH
vec3 boardTap(vec2 uv,float lod){
  vec3 value=textureLod(wetView,clamp(uv,.002,.998),lod).rgb;
  float luminance=dot(value,vec3(.2126,.7152,.0722));
  return value/(1.+.68*max(luminance-.54,0.));
}
vec3 boardLobe(vec2 uv,float roughness,float ndv){
  float radius=clamp((roughness-.1)*.052,.003,.022);
  vec2 spread=vec2(0.,radius*(1.-ndv*.395));
  float footprint=float(textureSize(wetView,0).y)*radius*1.42;
  float lod=clamp(log2(max(1.,footprint)),0.,4.);
  return .32*boardTap(uv,lod)
    +.239*(boardTap(uv-spread,lod)+boardTap(uv+spread,lod))
    +.101*(boardTap(uv-spread*2.,lod)+boardTap(uv+spread*2.,lod));
}
`
const patina = `
  vec3 architecturalNormal=inverseTransformDirection(normal,viewMatrix);
  vec3 an=abs(architecturalNormal);
  vec2 layerUV = an.y>max(an.x,an.z)?roomPoint.xz:vec2(an.x>an.z?roomPoint.z:roomPoint.x,roomPoint.y);
  #ifdef POLISH
    layerUV+=catchment;
  #endif
  vec4 irregular=texture2D(scaleNoise,layerUV*.156+vec2(.331,.676));
  vec4 detail=texture2D(scaleNoise,layerUV*.633);
  float dirt=irregular.b*.63+detail.b*.27+detail.g*.1;
  // Dirt around a skirting board, mineral tracks under masonry and run-off.
  float skirt=(1.-smoothstep(.0,.22+irregular.a*.52,roomPoint.y))*(1.-smoothstep(.0,.64,an.y));
  float run=texture2D(scaleNoise,layerUV*vec2(.41,.036)).g;
  diffuseColor.rgb*=clamp(.62+.71*dirt+.08*irregular.a,.53,1.18);
  diffuseColor.rgb*=1.-skirt*(.24+.48*run);
  roughnessFactor=clamp(roughnessFactor+(detail.g-.5)*.125,.12,.99);
  #ifdef ERODED
    float flow=smoothstep(.44,.74,run*.7+irregular.b*.47-.07);
    float moss=smoothstep(.49,.71,dirt+.19*skirt+.085*flow);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.52,.37),.72*moss);
    diffuseColor.rgb*=1.-flow*.28;
    roughnessFactor=clamp(roughnessFactor-flow*.28,.16,.96);
  #endif
  #ifdef POLISH
    float pools=irregular.b*.746+detail.b*.171+.041*detail.g+.042*irregular.g;
    #ifdef TREADS
      vec2 scuffUV=roomPoint.xz*vec2(windowSide,-1.)*(1./12.)+.5;
      vec3 scars=texture2D(treads,scuffUV).rgb;
      float breakage=smoothstep(.02,.8,scars.r*(1.04+.33*detail.r));
      float traffic=smoothstep(.013,.726,scars.g)*(.47+.63*detail.g);
      float damp=smoothstep(.264,.811,scars.b+detail.a*.419-.258);
      pools+=damp*.127;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.414,.283,.163),traffic);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.43,.58,.416),damp*.47);
      diffuseColor.rgb*=1.-.811*breakage;
      roughnessFactor=mix(roughnessFactor,.749,clamp(traffic+breakage,.0,1.));
    #endif
    #ifdef DEBRIS
      float contact=texture2D(stoneDust,roomPoint.xz/14.+.5).r;
      contact*=smoothstep(.41,.83,architecturalNormal.y)*(1.-smoothstep(.02,.121,abs(roomPoint.y)));
      diffuseColor.rgb*=1.-.793*contact;
      pools-=.135*contact;
      roughnessFactor=mix(roughnessFactor,.823,contact);
    #endif
    float puddle=smoothstep(.695-.37*moisture,.737-.37*moisture,pools)*smoothstep(.18,.46,moisture)*smoothstep(.75,.99,architecturalNormal.y);
    #ifdef IMPACTS
      float pool;
      vec2 disturbed=capillarySlope(roomPoint.xz,dirt-.51,pool);
      float levelFloor=smoothstep(.92,.995,architecturalNormal.y)*(1.-smoothstep(.014,.13,abs(roomPoint.y)));
      puddle=max(puddle,levelFloor*pool);
      disturbed*=levelFloor*puddle;
    #endif
    diffuseColor.rgb*=1.-puddle*.4;
    roughnessFactor=mix(roughnessFactor,.074+.052*detail.g,puddle);
  #endif
`

// Pores, freckles and faded patches follow the local quantized mesh
// through its entire animation. Object-space triplanar blending avoids
// abrupt changes at the temples and the edges of the knuckles.
const complexion = `
  vec3 w=pow(abs(dermisNormal),vec3(3.));
  w/=max(.001,w.x+w.y+w.z);
  vec4 pigmentation=texture2D(scaleNoise,dermis.yz*.84)*w.x
    +texture2D(scaleNoise,dermis.zx*.84)*w.y
    +texture2D(scaleNoise,dermis.xy*.84)*w.z;
  vec4 fine=texture2D(scaleNoise,dermis.xy*1.82+dermis.zz*vec2(.69,-.75));
  float spot=smoothstep(.57,.76,pigmentation.g*.8+fine.g*.25);
  float flushed=smoothstep(.39,.77,.6*pigmentation.b+.44*fine.a);
  diffuseColor.rgb*=mix(vec3(.79,.82,.86),vec3(1.17,.922,.76),flushed);
  diffuseColor.rgb*=clamp(1.+.63*(pigmentation.a-.5)+.47*(fine.g-.5)-.492*spot,.28,1.16);
  roughnessFactor=clamp(.49+.25*pigmentation.b-.103*flushed+.13*(fine.g-.5),.28,.81);
  // Resolve a height-field perturbation in the tangent plane. The
  // hardware mip chain flattens this detail before it can sparkle.
  float relief=(fine.r*.37+fine.g*.48+pigmentation.g*.32)*.252;
  vec3 dx=normalize(dFdx(-vViewPosition)),dy=normalize(dFdy(-vViewPosition));
  vec3 r1=cross(dy,normal),r2=cross(normal,dx);
  float orientation=dot(dx,r1);
  vec3 change=dFdx(relief)*r1+dFdy(relief)*r2;
  normal=normalize(max(.21,abs(orientation))*normal-sign(orientation)*change);
`

const lobe = `
  vec3 worldN=inverseTransformDirection(normal,viewMatrix);
  vec3 lineOfSight=normalize(cameraPosition-roomPoint);
  // Interpolated unit vectors can produce 1 + one ulp at normal incidence.
  // GLSL pow(x,5.) is undefined even for a microscopically negative x.
  float ndv=clamp(dot(worldN,lineOfSight),0.,1.);
  vec3 reflected=reflect(-lineOfSight,worldN);
  vec3 coat=incidentReflection(reflected,material.roughness,worldN)*bounce;
  vec3 specTint=mix(vec3(.038),diffuseColor.rgb,metalnessFactor);
  specTint=mix(specTint,vec3(1.),pow(1.-ndv,5.));
  #ifdef POLISH
    vec4 planarProjection=wetMatrix*vec4(roomPoint,1.);
    vec2 st=planarProjection.xy/max(.001,planarProjection.w)*.5+.5;
    #ifdef VARNISH
      // Maximum scanline offset .044 + .00175 + 2*.022 < .091.
      vec2 warp=worldN.xz*.044+.0035*(detail.ga-.5);
      vec3 film=boardLobe(st+warp,roughnessFactor,ndv);
    #else
      vec2 warp=worldN.xz*mix(.089,.017,puddle)+.0035*(detail.ga-.5);
      vec3 film=textureLod(wetView,clamp(st+warp,.002,.998),clamp((roughnessFactor-.1)*5.,0.,4.)).rgb;
    #endif
    float border=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
    float coverage=hasView*smoothstep(.0,.035,border)*smoothstep(.78,.97,architecturalNormal.y)*(1.-smoothstep(.1,.33,abs(roomPoint.y)));
    coat=mix(coat,film,coverage);
    specTint*=1.+puddle*1.1;
  #endif
  outgoingLight+=coat*specTint*(1.-smoothstep(.19,.93,material.roughness)*.96);
`

export function surfaceFinish<TMaterial extends T.MeshStandardMaterial>(
  material: TMaterial,
  kind: 'polish' | 'erosion' | 'wear',
): TMaterial {
  const m = material.clone()
  m.userData[kind] = true
  return m
}

export function surfaceNormals(isPacked: boolean) {
  return isPacked
    ? T.ShaderChunk.normal_fragment_maps.replace(
        'mapN.xy *= normalScale;',
        `
        roughnessFactor=clamp(roughnessFactor*(.37+.93*(mapN.z*.5+.5)),.11,.98);
        mapN.z=sqrt(max(.002,1.-dot(mapN.xy,mapN.xy)));
        mapN.xy *= normalScale;`,
      )
    : '#include <normal_fragment_maps>'
}

export function indirect(
  scene: T.Scene,
  lights: LightField,
  atlas: T.Texture | null,
  mirror: Reflection,
  gloss: T.Texture | null,
  diffuseGain: T.IUniform<number>,
  skylight: T.Texture | null,
) {
  const zone = lights.room
  // On CPU renderers use the room panorama for opaque surfaces. The
  // wet-floor mirror, moving reflections on water and colour bounces
  // retain their own passes. Native resolution always takes full detail.
  const glossSource = scene.userData.economy ? '#define COARSE_GLOSS\n' : localGloss
  const catchment = catchmentOffset(zone)
  const pulse = { value: 0 }
  if (scene.userData.resonance)
    scene.userData.waft = (now: number) => {
      pulse.value = now * 0.001
    }
  const seen = new Set<T.MeshStandardMaterial>()
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    if (obj.material instanceof T.ShaderMaterial && obj.material.uniforms.highlights)
      obj.material.uniforms.highlights.value = gloss
    if (obj.material instanceof T.ShaderMaterial && obj.material.userData.panorama) {
      obj.material.uniforms.transport.value = atlas
      obj.material.uniforms.hasTransport.value = atlas ? 1 : 0
    }
    if (!(obj.material instanceof T.MeshStandardMaterial) || seen.has(obj.material)) return
    const m = obj.material
    seen.add(m)
    const isPacked = packed(m.map?.name || '') && !!m.normalMap
    const polish = !!m.userData.polish
    const boards = polish && m.map?.name === 'wood_floor_worn'
    const eroded = !!m.userData.erosion
    const painted = !!m.userData.print
    const dune = m.userData.sandCut as { value: number } | undefined
    const skin = !!m.userData.skin
    const spar = m.userData.spar as true | 'needle' | undefined
    const impacts: Float32Array | undefined = polish ? scene.userData.impacts?.waves : undefined
    const chips = polish && !!scene.userData.contact
    const treads = !!m.userData.windowSide && !!scene.userData.treads
    const vinyl = !!m.userData.vinyl
    const sawn = !!m.userData.sawn
    const gilding = m.userData.gilding as T.Texture | undefined
    const pane = m.userData.pane as T.Vector4 | undefined
    const enamel = !!m.userData.enamel
    const wear = polish || eroded || m.userData.wear || painted || enamel
    const tile = m.userData.tile as T.Vector2 | undefined
    const ripple = !!scene.userData.resonance && polish
    const cliff = !!m.userData.outcrop && isPacked
    const mineral = isPacked && (eroded || cliff || (tile && wear && !polish)) && exposedRock(m.map!.name)
    const broken =
      isPacked &&
      wear &&
      !painted &&
      !skin &&
      irregularSurface(m.map!.name) &&
      m.normalMap!.name === m.map!.name + '.nr'
    const tide = wear && scene.userData.tide
    const tracks = wear && (dune || m.map?.name === 'damp_beach_sand_02') && scene.userData.tracks
    const seam = m.userData.bedding as T.Vector3 | undefined
    const profile =
      tile &&
      isPacked &&
      !mineral &&
      !painted &&
      !broken &&
      !scene.userData.economy &&
      m.normalMap!.name === m.map!.name + '.nr'
        ? profiles[m.map!.name as keyof typeof profiles]
        : undefined
    const key = [
      'transport',
      zone === 27,
      !!m.userData.modelMap,
      !!gilding,
      sawn,
      !!pane,
      !!tracks,
      !!scene.userData.economy,
      !!profile,
      spar,
      vinyl,
      !!tide,
      enamel,
      !!dune,
      impacts?.length,
      chips,
      treads,
      mineral,
      cliff,
      !!broken,
      !!seam,
      skin,
      ripple,
      painted,
      isPacked,
      polish,
      boards,
      eroded,
      !!wear,
      !!tile,
      !!m.userData.quarterTurn,
    ].join('.')
    m.customProgramCacheKey = () => key
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        skyVisibility: { value: skylight || grain },
        hasSkylight: { value: skylight && atlas ? 1 : 0 },
        transport: { value: atlas || grain },
        highlights: { value: gloss || grain },
        extent: { value: lights.bound },
        gridBase: { value: lights.bottom },
        bounce: { value: atlas ? 1 : 0 },
        exterior: { value: lights.outdoors ? 1 : 0 },
        scaleNoise: { value: grain },
        moisture: { value: lights.wet },
        pulse,
        diffuseGain,
        catchment: { value: catchment },
        ...mirror.uniforms,
      })
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_pars_begin>', punctual)
      shader.vertexShader =
        'varying vec3 roomPoint;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec4 surfacePoint = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          surfacePoint=instanceMatrix*surfacePoint;
        #endif
        roomPoint=(modelMatrix*surfacePoint).xyz;
      `,
        )
      if (tracks) {
        shader.uniforms.trackMap = { value: tracks }
        shader.fragmentShader = 'uniform highp sampler2D trackMap;\n' + shader.fragmentShader
      }
      if (dune) {
        shader.uniforms.sandCut = dune
        shader.fragmentShader = 'uniform float sandCut;\n' + shader.fragmentShader
      }
      if (seam) {
        shader.uniforms.bedDip = { value: seam }
        shader.fragmentShader = 'uniform vec3 bedDip;\n' + shader.fragmentShader
      }
      if (tile) {
        shader.uniforms.meters = { value: tile }
        if (mineral) {
          shader.fragmentShader =
            '#define ROCK_TILE\nuniform vec2 meters;\n' +
            shader.fragmentShader.replace('#include <map_fragment>', '')
        } else
          shader.vertexShader =
            'uniform vec2 meters;\n' +
            shader.vertexShader.replace(
              '#include <logdepthbuf_vertex>',
              `
          vec3 planeNormal=abs(inverseTransformDirection(normalize(transformedNormal),viewMatrix));
          vec2 masonryUV=planeNormal.y>max(planeNormal.x,planeNormal.z)?roomPoint.xz:
            vec2(planeNormal.x>planeNormal.z?roomPoint.z:roomPoint.x,roomPoint.y);
          ${m.userData.quarterTurn ? 'masonryUV=masonryUV.yx;' : ''}
          #ifdef USE_MAP
          vMapUv=masonryUV/meters;
          #endif
          #ifdef USE_NORMALMAP
          vNormalMapUv=masonryUV/meters;
          #endif
          #include <logdepthbuf_vertex>
        `,
            )
      }
      if (tide) {
        shader.uniforms.tide = { value: tide }
        shader.fragmentShader = 'uniform vec2 tide;\n' + shader.fragmentShader
      }
      if (impacts) {
        shader.uniforms.impacts = { value: impacts }
        shader.fragmentShader =
          '#define IMPACTS ' + impacts.length / 4 + '\n' + capillary + shader.fragmentShader
      }
      if (chips) {
        shader.uniforms.stoneDust = { value: scene.userData.contact }
        shader.fragmentShader = '#define DEBRIS\nuniform sampler2D stoneDust;\n' + shader.fragmentShader
      }
      if (treads) {
        shader.uniforms.treads = { value: scene.userData.treads }
        shader.uniforms.windowSide = { value: m.userData.windowSide }
        shader.fragmentShader =
          '#define TREADS\nuniform sampler2D treads;\nuniform float windowSide;\n' + shader.fragmentShader
      }
      if (enamel || pane) {
        if (pane) {
          shader.uniforms.paneSize = { value: pane }
          shader.uniforms.reveal = { value: m.userData.reveal }
        } else shader.uniforms.roundEdges = { value: m.userData.enamel === 1 ? 1 : 0 }
        const varying = 'varying vec2 joinery;\n'
        shader.vertexShader =
          varying +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\njoinery=uv;')
        shader.fragmentShader =
          varying +
          (pane ? 'uniform vec4 paneSize;\nuniform vec3 reveal;\n' : 'uniform float roundEdges;\n') +
          shader.fragmentShader
      }
      if (spar) {
        const varying = 'varying vec3 crystal;\n'
        const point = spar === 'needle' ? 'position+vec3(0.,.5,0.)' : 'position'
        shader.vertexShader =
          varying +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\ncrystal=' + point + ';',
          )
        shader.fragmentShader = varying + shader.fragmentShader
      }
      if (skin) {
        const varying = 'varying vec3 dermis,dermisNormal;\n'
        shader.vertexShader =
          varying +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          dermis=position;
          dermisNormal=normal;
        `,
          )
        shader.fragmentShader = varying + shader.fragmentShader
      }
      if (gilding) {
        const press = 'varying vec4 pressUV;\n'
        shader.uniforms.goldLeaf = { value: gilding }
        shader.vertexShader =
          press +
          'attribute vec4 tooling;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npressUV=tooling;')
        shader.fragmentShader =
          press +
          'uniform sampler2D goldLeaf;\n' +
          shader.fragmentShader.replace('#include <metalnessmap_fragment>', emboss)
      }
      if (painted) {
        shader.uniforms.faded = { value: m.userData.print }
        shader.fragmentShader =
          'uniform float faded;\n' +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            `
          #include <map_fragment>
          vec4 speck=texture2D(scaleNoise,roomPoint.xy*.51+roomPoint.zy*.43+roomPoint.xz*.231);
          diffuseColor.a*=1.-faded*smoothstep(.51,.756,speck.r*.369+speck.g*.57+speck.a*.18);
          diffuseColor.rgb*=.69+.47*speck.b;
        `,
          )
      }
      let normalMap = mineral
        ? reliefNormals.replace('#include <normal_fragment_maps>', surfaceNormals(true))
        : surfaceNormals(isPacked)
      if (profile) {
        const [low, datum, high, millimetres] = profile
        // Narrow trim uses the same scan as floorboards. Do not cut
        // deeper into the wood than a small fraction of the board width.
        const depth = Math.min(0.001 * millimetres, Math.min(tile!.x, tile!.y) * 0.014)
        shader.uniforms.reliefScale = { value: new T.Vector2(depth, (high - datum) / (high - low)) }
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <normalmap_pars_fragment>', '#include <normalmap_pars_fragment>\n' + microRelief)
          .replace('#include <map_fragment>', traceMasonry)
        normalMap = normalMap.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz', 'surfaceData')
      }
      if (cliff) {
        shader.uniforms.surveyOrigin = { value: scene.userData.surveyOrigin || new T.Vector3() }
        shader.fragmentShader = 'uniform vec3 surveyOrigin;\n' + shader.fragmentShader
        normalMap += strata
      }
      if (broken || mineral) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normalmap_pars_fragment>',
          '#include <normalmap_pars_fragment>\n' + variedMaps,
        )
        if (!mineral) {
          shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', groundCover)
          normalMap = normalMap.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz', 'poreTexture')
        }
      }
      if (m.userData.modelMap)
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', modelMap)
      // Distant impacts send concentric waves through the puddles. These
      // perturb both the direct highlight and the projected reflection.
      const waves = ripple
        ? `
        vec2 d=roomPoint.xz-vec2(-1.723,-.93);
        float r=length(d);
        float front=fract(r*.204-pulse*.697);
        float ripple=sin(front*64.)*smoothstep(.0,.24,front)*(1.-smoothstep(.25,.96,front));
        vec2 offset=ripple*normalize(d+vec2(.000001))*.067*puddle;
        normal=normalize(normal+mat3(viewMatrix)*vec3(offset.x,0.,offset.y));
      `
        : ''
      shader.fragmentShader =
        glossSource +
        transfer +
        (ripple ? 'uniform float pulse;\n' : '') +
        (wear || skin || vinyl || spar || pane ? 'uniform sampler2D scaleNoise;\n' : '') +
        (polish ? '#define POLISH\n' + reflection + (boards ? varnish : '') : '') +
        (eroded ? '#define ERODED\n' : '') +
        shader.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            (wear ? patina : '') +
              normalMap +
              (vinyl ? heatSeal : '') +
              (enamel ? finish : '') +
              (pane ? oldGlass : '') +
              (sawn ? endgrain : '') +
              (dune ? windRipples : '') +
              (seam ? bedding : '') +
              (skin ? complexion : '') +
              (tide ? tidemark : '') +
              (tracks ? impressions : '') +
              (polish
                ? `
        #ifdef TREADS
          // Tilt each broken lip into its fissure. Floodwater smooths
          // the underlying relief and reflects through the same normal.
          vec2 pixelStep=vec2(1./1536.,0.);
          float edgeX=texture2D(treads,scuffUV+pixelStep.xy).r-texture2D(treads,scuffUV-pixelStep.xy).r;
          float edgeZ=texture2D(treads,scuffUV+pixelStep.yx).r-texture2D(treads,scuffUV-pixelStep.yx).r;
          normal=normalize(normal+.391*mat3(viewMatrix)*vec3(windowSide*edgeX,0.,-edgeZ));
        #endif
        normal=normalize(mix(normal,normalize(mat3(viewMatrix)*vec3(0.,1.,0.)),.91*puddle));
        #ifdef IMPACTS
          normal=normalize(normal+mat3(viewMatrix)*vec3(disturbed.x,0.,disturbed.y));
        #endif
      ` + waves
                : ''),
          )
          .replace(
            '#include <lights_fragment_begin>',
            `
        // The environment and planar reflection lookups are prefiltered.
        // Account for the footprint once, only on direct light sources.
        #if defined(USE_NORMALMAP_TANGENTSPACE) && !defined(ROCK_TILE)
          float surfaceWidth=material.roughness;
          ${highlightFootprint.replaceAll('roughnessFactor', 'material.roughness')}
          material.roughness=min(1.,material.roughness);
        #endif
        #include <lights_fragment_begin>
        #if defined(USE_NORMALMAP_TANGENTSPACE) && !defined(ROCK_TILE)
          material.roughness=surfaceWidth;
        #endif
      `,
          )
          .replace(
            '#include <lights_fragment_maps>',
            `
        #include <lights_fragment_maps>
        vec3 indirectDirection=inverseTransformDirection(normal,viewMatrix);
        vec4 energy=bounced(indirectDirection,inverseTransformDirection(nonPerturbedNormal,viewMatrix));
        // Reduce only the hemisphere fill in contact with nearby walls.
        // Baked transfer already includes visibility along each ray.
        float openWeight=mix(.148+.661*energy.a,.352+.648*energy.a,exterior);
        irradiance*=mix(1.,openWeight,hasSkylight);
        irradiance+=mix(mix(vec3(.32,.38,.47),vec3(.69,.75,.83),exterior),energy.rgb,bounce);
      `,
          )
          .replace(
            '#include <opaque_fragment>',
            lobe + (spar ? cleavage : '') + (zone === 27 ? stairShadow : '') + '\n#include <opaque_fragment>',
          )
      // The warm haze belongs to the sunlit room below the opening.
      if (zone === 27)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <fog_fragment>',
          T.ShaderChunk.fog_fragment.replace('fogColor', '(fogColor*(1.-.91*loftShade))'),
        )
    }
    if (m.userData.cornea) cornea(m)
  })
}
