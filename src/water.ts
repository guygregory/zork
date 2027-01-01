import * as T from 'three'
import type { Kit } from './craft'
import { capillary } from './capillary'
import { grain } from './grain'
import { poolSources, waterLight } from './waterLight'
import { diskUniforms, waterSun } from './penumbra'
import { shallowLight } from './focusing'
import { submergedRay } from './underwater'
import { brink } from './plunge'
import { displacement, flotation } from './swell'

// A periodic derivative field keeps even the smallest ripples fixed to the
// flowing surface when the view moves. The mip chain filters distant waves.
function wind() {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  let key = 139062
  const rand = () => {
    key = (Math.imul(1664525, key) + 1013904223) >>> 0
    return key / 4294967296
  }
  const field = new Float32Array(n * n)
  for (let j = 0; j < 96; j++) {
    const freq = 5.4 * Math.pow(11, rand())
    const angle = (rand() - 0.5) * Math.PI,
      phase = rand() * 6.283
    const u = Math.round(freq * Math.cos(angle)),
      v = Math.round(freq * Math.sin(angle) * 1.91)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        field[n * y + x] += Math.sin(((x * u + y * v) * 6.283185) / n + phase) / freq
  }
  const get = (x: number, y: number) => field[((y + n) % n) * n + ((x + n) % n)]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x)
      data[i] = T.MathUtils.clamp(128 + 286 * (get(x + 1, y) - get(x - 1, y)), 0, 255)
      data[i + 1] = T.MathUtils.clamp(128 + 211 * (get(x, y + 1) - get(x, y - 1)), 0, 255)
      data[i + 2] = T.MathUtils.clamp(128 + 189 * get(x, y), 0, 255)
      data[i + 3] = 255
    }
  const tx = new T.DataTexture(data, n, n)
  tx.wrapS = tx.wrapT = T.RepeatWrapping
  tx.generateMipmaps = tx.needsUpdate = true
  tx.minFilter = T.LinearMipmapLinearFilter
  tx.magFilter = T.LinearFilter
  tx.anisotropy = 4
  return tx
}
let windMap: T.Texture | undefined

type Water = {
  height: number
  x?: number
  z?: number
  width: number
  length: number
  flow: [number, number]
  chop?: number
  color?: number
  rapids?: [number, number, number, number][]
  secondary?: boolean
  spill?: [number, number]
}

const waves = `
  ${brink}
  uniform vec3 spill;
  varying vec3 location;
  varying vec2 slope;
  uniform float time,chop;
  uniform vec2 flow;
  void wave(inout vec3 p,vec2 k,float a,float speed){
    float phase=dot(p.xz-flow*time,k)-time*speed;
    p.y+=a*sin(phase);
    slope+=a*k*cos(phase);
  }
  void main(){
    slope=vec2(0.);
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    ${displacement}
    if(spill.z>.5){
      float d=p.z-spill.y;
      p.z+=ledge(p.x-spill.x)*smoothstep(-8.3,.0,d);
      p.y-=.201*smoothstep(-1.2,.59,d);
    }
    location=p;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const surfaceShader = `
  ${waterLight}
  ${brink}
  uniform vec3 spill;
  varying vec3 location;
  varying vec2 slope;
  uniform sampler2D bedZ,bed,wetView,windMap,noiseMap;
  uniform highp sampler2DShadow shadow;
  uniform mat4 wetMatrix,lightView;
  uniform float time,hasBed,hasView,exterior,chop,hasShadow,fogK;
  uniform vec3 tint,sunDir,sunColor,haze;
  uniform vec2 flow;
  uniform vec4 lens,turbulence[4];
  uniform vec4 boatPose;
  uniform vec3 buoyPose;

  // Work from the waterline of the inflated hull. The bow rides high,
  // the transom is almost square, and the two sides narrow near the front.
  // A pressure ridge and short, broken trains spread out from that edge.
  void disturbance(inout vec2 normal,inout float spray,vec2 p,vec2 distortion){
    float range=length(p-buoyPose.xy);
    if(buoyPose.z>.5&&range<1.93){
      vec2 radial=(p-buoyPose.xy)/max(range,.003);
      float wave=range+.017*dot(distortion,radial);
      float radii=exp(-2.14*range);
      normal+=radial*(.147*cos(wave*33.8-time*6.72)+.091*cos(wave*17.-time*3.381))*radii;
      spray+=.346*(1.-smoothstep(.235,.419,wave));
    }
    if(dot(boatPose.zw,boatPose.zw)<.5)return;
    mat2 across=mat2(boatPose.z,-boatPose.w,boatPose.w,boatPose.z);
    vec2 local=transpose(across)*(p-boatPose.xy);
    if(any(greaterThan(abs(local),vec2(3.71,4.9))))return;
    vec2 xy=local-vec2(0.,clamp(local.y,-.756,.945));
    float radial=length(xy);
    vec2 direction=across*(xy/max(.0001,radial));
    float edge=radial-(1.227-.18*smoothstep(.54,1.861,-local.y));
    float d=max(0.,edge)+.069*dot(direction,distortion);
    float strength=clamp(.424+.471*length(flow),.49,1.21);
    float impact=strength*(.711-.273*dot(normalize(flow+vec2(.001)),direction));
    float ripple=cos(15.2*d-time*3.54)+.468*cos(26.*d-time*5.8);
    normal+=direction*(.088*impact*ripple*exp(-1.892*d));
    spray+=impact*(1.-smoothstep(.018,.36,d))*(.57+.42*distortion.y);
  }

  ${submergedRay}
  ${waterSun}
  ${shallowLight}
  void main(){
    vec2 p=location.xz;
    float roll=0.;
    float upstream=0.;
    float lip=0.;
    if(spill.z>.5){
      float crossChannel=p.x-spill.x;
      upstream=spill.y+ledge(crossChannel)-p.y;
      float margin=abs(crossChannel)+.31*sin(p.y*1.72);
      if(margin>30.64+1.437*smoothstep(.1,2.76,upstream)+10.*smoothstep(3.24,9.2,upstream))discard;
      roll=1.-smoothstep(.45,9.64,upstream);
      lip=1.-smoothstep(.01,2.31,upstream);
    }
    vec2 advected=p-flow*time;
    mat2 rot=mat2(.669,.743,-.743,.669);
    vec4 eddy=texture2D(noiseMap,p*.069-flow*time*.027);
    vec2 swirl=(eddy.ba-.5)*.269;
    float tidal=0.;
    for(int i=0;i<4;i++){
      vec4 r=turbulence[i];
      vec2 d=(p-r.xy)*r.zw+swirl;
      tidal=max(tidal,1.-smoothstep(.069,1.23,dot(d,d)));
    }
    vec2 stretch=normalize(flow+vec2(.0001,.0001));
    vec2 trail=stretch*dot(advected,stretch);
    vec4 crest=texture2D(noiseMap,(advected-.41*trail)*.357+swirl*.583);
    vec4 fleck=texture2D(noiseMap,advected*.918-swirl*.17);
    vec3 w1=texture2D(windMap,advected*.167+time*vec2(.015,-.021)+swirl*.041).rgb-.5;
    vec3 w2=texture2D(windMap,rot*(advected*.436+time*vec2(-.016,.024))+.029*swirl).rgb-.5;
    vec2 ripples=w1.xy+.44*w2.xy*rot;
    float range=length(cameraPosition-location);
    float energy=.207+.63*chop+tidal;
    vec2 localTilt=ripples*energy*(.39+.112*eddy.a);
    // Seen from the crest, capillary ripples are smaller than one pixel.
    // Longer waves still turn the light, with foam collecting in narrow
    // bands along the current. Keep the small field at the waterline.
    float high=smoothstep(3.1,13.7,cameraPosition.y-location.y);
    float streak=0.;
    if(high>0.){
      vec2 reach=advected-.661*trail;
      vec4 roll=texture2D(windMap,reach*.0241+swirl*.297);
      localTilt+=(roll.xy-.5)*high*(.67+.369*chop);
      vec4 curl=texture2D(noiseMap,reach*.174+roll.xy*.213+swirl*.42);
      streak=high*smoothstep(.398,.758,.532*curl.b+.298*curl.a+.173*roll.g);
    }
    float spray=0.;
    disturbance(localTilt,spray,p,eddy.ag+fleck.bg-1.);
    #ifdef IMPACTS
      float pool;
      localTilt+=capillarySlope(p,0.,pool);
    #endif
    vec3 n=normalize(vec3(localTilt.x-slope.x,1.,localTilt.y-slope.y));
    vec3 eye=normalize(cameraPosition-location);
    float f=clamp(dot(n,eye),0.,1.);
    float fresnel=.024+.976*pow(1.-f,5.);
    vec3 R=reflect(-eye,n);

    // The real view from below the surface, sampled along the perturbed
    // normal. Fall back to sky near the boundaries of that view.
    vec4 q=wetMatrix*vec4(location,1.);
    vec2 uv=.5+.5*q.xy/max(.001,q.w);
    vec2 delta=(mat3(viewMatrix)*(n-vec3(0.,1.,0.))).xy;
    vec2 st=uv+delta*vec2(-.139,.197)*min(1.,8./max(.1,range));
    vec2 edge=min(st,1.-st);
    float coverage=hasView*smoothstep(0.,.056,min(edge.x,edge.y));
    vec3 reflected=textureLod(wetView,clamp(st,.001,.999),.16+1.217*tidal+.54*energy).rgb;
    vec3 sky=mix(vec3(.071,.109,.133),vec3(.381,.614,.84),smoothstep(-.1,.36,R.y));
    sky*=.103+.924*exterior;
    reflected=mix(sky,reflected,coverage);

    vec3 sh=(lightView*vec4(location+vec3(0.,.019,0.),1.)).xyz;
    float sun=incidentSun(sh);
    float ndl=max(.0,dot(n,sunDir));
    float sparkle=max(.0,dot(R,sunDir));
    vec3 spec=sunColor*sun*(pow(sparkle,681.)*7.913+pow(sparkle,93.)*.312);
    vec3 volume=vec3(0.);
    illumination(location,n,eye,.076+.043*energy+.062*tidal,spec,volume);
    vec3 upwelling=tint*(.163+.21*exterior+sun*ndl*(.51+.47*exterior)+volume);
    upwelling*=.732+.541*eddy.b+.258*crest.a;
    float depth=1.91;
    vec3 floorLight=upwelling;
    if(hasBed>.5){
      vec2 screen=gl_FragCoord.xy*lens.zw;
      float faceDepth=1./gl_FragCoord.w;
      depth=max(.001,viewDepth(screen)-faceDepth);
      vec4 hit=riverbed(screen,eye,n,faceDepth,depth,cameraPosition.y-location.y);
      vec3 absorption=vec3(1.77,.981,.804);
      vec3 direct=textureLod(bed,screen,0.).rgb;
      float path=depth*range/faceDepth;
      vec3 through=mix(upwelling,direct,exp(-path*absorption));
      if(hit.w>0.){
        floorLight=textureLod(bed,hit.xy,0.).rgb;
        vec3 bottom=location+hit.z*refract(-eye,n,1./waterIndex);
        floorLight*=caustic(bottom,.207+.63*chop);
        vec3 bent=mix(upwelling,floorLight,exp(-hit.z*absorption));
        through=mix(through,bent,hit.w);
      }
      upwelling=through;
    }
    #ifdef SUSPENSION
    // The roof apertures light the suspended silt under the lake surface.
    // Integrate a short path along the refracted eye ray, so illuminated
    // patches have depth and don't move with the reflection of the sky.
    if(hasShadow>.5&&ndl>.0){
      vec3 ray=refract(-eye,n,1./waterIndex);
      vec3 sunRay=refract(-sunDir,n,1./waterIndex);
      vec3 offset=ray-sunRay*ray.y/min(-.12,sunRay.y);
      float penetration=min(1.37,depth);
      vec3 stepLight=mat3(lightView)*offset*penetration;
      float shaft=.294*sun+.432*transmittedSun(sh+.236*stepLight)
                +.274*transmittedSun(sh+.719*stepLight);
      vec3 silt=vec3(.010,.047,.044)*sunColor*(1.-exp(-vec3(3.041,1.557,1.204)*penetration));
      upwelling+=silt*shaft*ndl*(.415+.957*eddy.g+.341*crest.b+.533*w1.z);
    }
    #endif
    vec3 water=mix(upwelling,reflected,clamp(fresnel+.092+.123*exterior,0.,1.))+spec;
    // Foam dissolves down-current from an impact. Depth brings the same
    // fine breaker pattern right up to each stone, post and riverbank.
    lip=max(lip,(1.-smoothstep(.023,.325*chop+.09,depth))*smoothstep(.0,.056,depth));
    float bubbles=crest.b*.49+fleck.a*.47+fleck.g*.178+crest.g*.18;
    // Foam rafts should keep pockets of clear water even at full force.
    // Sample slow, large eddies as well as the small wind-driven field.
    vec4 raft=texture2D(noiseMap,advected*.026+swirl*.27);
    float turbulenceBias=tidal*(.312+.598*(raft.b-.5)+.336*(eddy.a-.54));
    float wake=smoothstep(.773,1.112,bubbles+turbulenceBias+.196*lip+
                       .121*clamp(chop-1.,0.,1.));
    float foam=clamp((.28*chop*chop+.836*tidal+.661*lip)*wake+
              .162*lip+tidal*.073,0.,.937);
    if(spill.z>.5){
      // Branching streaks of turbulent foam, then a much darker reach under
      // the overhang. A few streaks persist in the shadow of the cavern.
      vec2 curl=vec2(p.x*.184,advected.y*.08)+swirl*.873;
      vec4 channel=texture2D(noiseMap,curl);
      float white=smoothstep(.351,.69,.3*eddy.a+.31*crest.a+.47*channel.a);
      foam=clamp(foam*(.363+.334*white)+(.156+.493*white)*roll+lip*.358,0.,.983);
    }
    vec3 froth=mix(vec3(.134,.174,.191),vec3(1.41,1.528,1.546),sun*ndl)*(.71+.427*fleck.g);
    froth*=(.49+.51*exterior)*(.74+.46*eddy.g+.113*raft.a);
    foam=clamp(foam+streak*(.153*chop+.278*tidal)+spray*smoothstep(.31,.66,.43*fleck.a+.31*crest.b+.26*eddy.g),0.,1.);
    froth+=volume*.352;
    water=mix(water,froth,foam);
    if(spill.z>.5){
      water+=roll*.07*vec3(.43,.91,1.);
      water*=mix(1.,.008,smoothstep(39.,74.,upstream+.11*abs(spill.x-p.x)+1.14*eddy.a));
    }
    water=mix(water,haze,1.-exp(-fogK*fogK*range*range));
    float alpha=hasBed>.5?1.:clamp(.574+.48*fresnel+.378*foam+.146*exterior,.39,.99);
    gl_FragColor=vec4(water,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Concentrate the grid where the player can approach the water. The sinh
// spacing is continuous at the origin and remains stable as the player walks.
// Far tiers use the same ripple shader without wasting thousands of vertices.
function waterGrid(o: Water) {
  const far = o.secondary || Math.abs(o.height) > 19
  const viewRadius = 9.14
  function axis(span: number, center: number) {
    const left = Math.asinh((center - span * 0.5) / viewRadius)
    const right = Math.asinh((center + span * 0.5) / viewRadius)
    const segments = far
      ? Math.min(72, Math.ceil(span * 1.61))
      : Math.min(219, Math.ceil((right - left) * viewRadius * 5.36))
    return {
      segments,
      at: (u: number) =>
        far ? (u - 0.5) * span : Math.sinh(left + (right - left) * u) * viewRadius - center,
    }
  }
  const x = axis(o.width, o.x || 0),
    z = axis(o.length, o.z || 0)
  const grid = new T.PlaneGeometry(1, 1, x.segments, z.segments)
  const pos = grid.attributes.position
  for (let j = 0; j <= z.segments; j++) {
    for (let i = 0; i <= x.segments; i++) {
      pos.setXYZ(j * (x.segments + 1) + i, x.at(i / x.segments), 0, z.at(j / z.segments))
    }
  }
  grid.deleteAttribute('uv')
  grid.deleteAttribute('normal')
  return grid
}

export function surface(k: Kit, o: Water) {
  const { scene, lightField: light } = k
  if (!o.secondary)
    scene.userData.flotation = (x: number, z: number, yaw: number, beam: number, length: number) =>
      flotation(o.flow, o.chop ?? 0.816, x, z, yaw, beam, length)
  const { sun } = light
  windMap ??= wind()
  const rapids = Array.from({ length: 4 }, (_, i) => {
    const entry = o.rapids?.[i]
    return entry
      ? new T.Vector4(entry[0], entry[1], 1 / entry[2], 1 / entry[3])
      : new T.Vector4(8192, 8192, 1, 1)
  })
  const boots: Float32Array | undefined = light.room === 224 ? scene.userData.impacts?.waves : undefined
  const geometry = waterGrid(o)
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    defines: scene.userData.tide ? { SUSPENSION: 1 } : {},
    uniforms: {
      ...poolSources(light),
      ...diskUniforms(sun.shadow),
      impacts: { value: boots },
      spill: { value: o.spill ? new T.Vector3(...o.spill, 1) : new T.Vector3() },
      waterline: { value: o.height },
      time: { value: 0 },
      flow: { value: new T.Vector2(...o.flow) },
      chop: { value: o.chop ?? 0.816 },
      boatPose: { value: new T.Vector4(0, 0, 0, 0) },
      buoyPose: { value: new T.Vector3() },
      windMap: { value: windMap },
      noiseMap: { value: grain },
      turbulence: { value: rapids },
      tint: { value: new T.Color(o.color ?? 0x246263) },
      exterior: { value: light.outdoors ? 1 : 0 },
      haze: { value: scene.fog?.color || light.sky },
      fogK: { value: scene.fog instanceof T.FogExp2 ? scene.fog.density : 0 },
      shadow: { value: null },
      hasShadow: { value: 0 },
      lightView: { value: sun.shadow.matrix },
      sunDir: { value: sun.position.clone().sub(sun.target.position).normalize() },
      sunColor: { value: sun.color.clone().multiplyScalar(sun.intensity * 0.44) },
      bedZ: { value: null },
      bed: { value: null },
      hasBed: { value: 0 },
      lens: { value: new T.Vector4() },
      hasView: { value: 0 },
      wetView: { value: null },
      wetMatrix: { value: new T.Matrix4() },
    },
    vertexShader: waves,
    fragmentShader: boots
      ? '#define IMPACTS ' + boots.length / 4 + '\n' + capillary + surfaceShader
      : surfaceShader,
  })
  const plane = new T.Mesh(geometry, shader)
  plane.position.set(o.x ?? 0, o.height, o.z ?? 0)
  plane.renderOrder = -300
  plane.userData = { waterPlane: true, noBake: true, secondary: o.secondary }
  const surfaces = (scene.userData.surfaces ??= [])
  surfaces.push(shader)
  plane.onBeforeRender = () => {
    shader.uniforms.waterline.value = plane.position.y
    shader.uniforms.time.value = scene.userData.waveTime ?? scene.userData.time ?? 0
    const { raft, berth, buoy, river } = scene.userData
    if (raft && berth?.afloat && !o.secondary)
      shader.uniforms.boatPose.value.set(berth.x, berth.z, Math.cos(berth.yaw), Math.sin(berth.yaw))
    if (river && buoy) shader.uniforms.buoyPose.value.set(buoy.position.x, buoy.position.z, 1)
    shader.uniforms.shadow.value = sun.shadow.map?.depthTexture ?? null
    shader.uniforms.handDepth.value = light.beam.shadow.map?.depthTexture ?? null
    shader.uniforms.shadowHand.value = light.beam.castShadow && light.beam.shadow.map?.depthTexture ? 1 : 0
    shader.uniforms.hasShadow.value = sun.castShadow && sun.shadow.map?.depthTexture ? 1 : 0
  }
  scene.add(plane)
  return plane
}
