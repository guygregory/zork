import * as T from 'three'
import type { State } from './world'

// Pressure fluctuations at the wick drive both the emitting volume and its
// illumination. Evaluate every source *before* packing this frame's lights.
// The fire may be behind the player or only visible in a reflection.
function pressure(t: number) {
  return 1 + 0.036 * Math.sin(7.13 * t) + 0.046 * Math.sin(9.77 * t) + 0.021 * Math.sin(18.31 * t)
}

export function carriedLight(s: State) {
  return s.epilogue
    ? undefined
    : [146, 12, 26, 17].find((id) => s.inventory.some((o) => o.id === id && o.lit))
}

// A match burns for one turn. Raise it to eye level for that turn, even
// when a brighter source in the inventory is illuminating the room.
export function inHand(s: State) {
  if (!s.epilogue && s.inventory.some((o) => o.id === 17 && o.lit)) return 17
  return carriedLight(s)
}

type Source = { lamp: T.PointLight; power: number; amount: number; offset: number }

export function firelight(scene: T.Scene, lamp: T.PointLight, amount = 1, offset = 0) {
  const sources: Source[] = (scene.userData.fires ??= [])
  sources.push({ lamp, power: lamp.intensity, amount, offset })
}

export function updateFires(scene: T.Scene) {
  const sources: Source[] | undefined = scene.userData.fires
  if (!sources) return
  const t = scene.userData.waveTime ?? 0
  for (const { lamp, power, amount, offset } of sources)
    lamp.intensity = power * (1 + amount * (pressure(t + offset) - 1))
}

// Periodic, continuously differentiable lattice sampled at four scales.
// Share the same 250 KiB texture between all wicks and fires. The gradient
// and detail channels travel at different speeds in the rising gases.
let field: T.Data3DTexture | undefined
function flow() {
  if (field) return field
  const n = 40
  const data = new Uint8Array(n * n * n * 4)
  let seed = 48371
  const next = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  const ease = (t: number) => t * t * (3 - 2 * t)
  const mix = T.MathUtils.lerp
  const layer = (d: number) => {
    const grid = Float32Array.from({ length: d ** 3 }, next)
    const at = (x: number, y: number, z: number) => grid[(x % d) + d * ((y % d) + d * (z % d))]
    return (x: number, y: number, z: number) => {
      const u = (x * d) / n,
        v = (y * d) / n,
        w = (z * d) / n
      const i = Math.floor(u),
        j = Math.floor(v),
        k = Math.floor(w)
      const a = ease(u - i),
        b = ease(v - j),
        c = ease(w - k)
      const slice = (l: number) =>
        mix(mix(at(i, j, l), at(i + 1, j, l), a), mix(at(i, j + 1, l), at(i + 1, j + 1, l), a), b)
      return mix(slice(k), slice(k + 1), c)
    }
  }
  const left = layer(4),
    front = layer(4),
    large = layer(5),
    medium = layer(9),
    fine = layer(18)
  let i = 0
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = medium(x, y, z),
          b = fine(x, y, z)
        data[i++] = 255 * left(x, y, z)
        data[i++] = 255 * front(x, y, z)
        data[i++] = 255 * (0.54 * large(x, y, z) + 0.29 * a + 0.17 * b)
        data[i++] = 255 * (0.64 * b + 0.36 * a)
      }
  const t = new T.Data3DTexture(data, n, n, n)
  t.minFilter = t.magFilter = T.LinearFilter
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping
  t.needsUpdate = true
  return (field = t)
}

export function releaseFlow() {
  field?.dispose()
  field = undefined
}

const vertex = `
  varying vec3 local,eye;
  void main(){
    local=position;
    eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`

const body = `
  uniform highp sampler3D noiseMap;
  uniform float clock,fuel,candle;
  uniform mat4 projectionMatrix,modelViewMatrix;
  varying vec3 local,eye;

  void main(){
    // Rasterise the far faces, so a view inside the fire still has a ray.
    vec3 ray=normalize(local-eye);
    // Project the bounding cylinder onto the ray. Anchor the samples
    // to its centre. Stepping from the nearest box face instead causes
    // horizontal bands as rays skim the top of the volume.
    float halfSpan=.488*length(ray.xz)+.5*abs(ray.y);
    float mid=dot(vec3(0.,.445,0.)-eye,ray);
    float entry=max(0.,mid-halfSpan);
    float distance=mid+halfSpan-entry;
    const int steps=24;
    float ds=distance/float(steps);
    float t=clock*mix(1.,.74,candle);
    vec3 start=eye+ray*entry;
    vec3 result=vec3(0.);
    float transmission=1.;
    float first=1.;
    for(int i=0;i<steps;i++){
      float u=(float(i)+.5)/float(steps);
      vec3 p=start+ray*(distance*u);
      float h=max(0.,p.y+.046);
      vec3 st=p*vec3(.31,.469,.31)+t*vec3(.032,-.463,.057);
      vec4 roll=texture(noiseMap,st)-.5;
      vec2 shift=vec2(sin(h*6.4-t*5.22),sin(h*3.8-t*5.9))*h*.071;
      shift+=roll.rg*(.021+.253*h);
      vec3 lane=p;
      lane.xz+=shift;
      lane.y-=t*.858;
      vec4 detail=texture(noiseMap,lane*vec3(1.183,.418,1.183)+vec3(.231,.039*t,.169))-.5;
      lane.xz+=detail.rg*.087;
      vec4 wisps=texture(noiseMap,lane*vec3(3.473,1.976,3.473)+.067*t)-.5;
      shift+=detail.rg*(.044+.089*h)+wisps.rg*.027;
      float chaos=mix(.96,.159,candle);
      float r=length(p.xz+chaos*shift);
      float rough=roll.b*.123+detail.b*.197+detail.a*.106+wisps.b*.122+wisps.a*.059;
      float size=mix(.158,.121,candle)*(.719+.327*smoothstep(0.,.169,h));
      size-=mix(.211,.194,candle)*h*sqrt(h);
      float edge=size*mix(.97,fuel,chaos)+rough*chaos-r;
      float mass=smoothstep(-.041,.027,edge)*smoothstep(.009,.094,h)*(1.-smoothstep(.761,.971,h));
      mass*=1.-smoothstep(.337,.488,length(p.xz));
      float hot=smoothstep(-.018,.088,edge-.037*h);
      float white=smoothstep(.013,.112,edge-.094*h);
      vec3 emission=vec3(2.15,.237,.009)*smoothstep(-.036,.001,edge);
      emission+=vec3(5.43,3.38,.647)*hot+vec3(3.86,2.631,2.276)*white;
      emission=mix(emission,vec3(.057,.167,1.16),candle*(1.-smoothstep(.041,.161,h)));
      float weight=transmission*(1.-exp2(-ds*mass*10.23));
      float opacity=1.-transmission;
      if(opacity<.038&&opacity+weight>=.038)first=u+((.038-opacity)/weight-.5)/float(steps);
      result+=emission*weight;
      transmission-=weight;
    }
    if(transmission>.995)discard;
    // Test at the front of the emissive gas, not the bounding box. This
    // keeps the rim, coals and wick visible even from below a brazier.
    first=mix(.52,first,smoothstep(.038,.119,1.-transmission));
    // At grazing angles the burning wick is embedded in the source.
    // Stabilise this depth at the axis to avoid alternating sparks of
    // fire and charcoal along nearly tangent facets.
    float grazing=(1.-smoothstep(.15,.69,abs(ray.y)))*(1.-smoothstep(.047,.181,start.y+ray.y*first*distance));
    float centre=dot(vec3(0.,.077,0.)-start,ray)/distance;
    first=mix(first,clamp(centre,0.,1.),grazing);
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(start+ray*(distance*first),1.);
    gl_FragDepth=gl_DepthRange.near+gl_DepthRange.diff*(.5+.5*clip.z/clip.w);
    gl_FragColor=vec4(result/(1.-transmission),1.-transmission);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// Transfer heat through the cracks in a broken bed of charcoal. Noise
// follows the actual facets, so a rotating torch never swims in its grain.
export function coals(parent: T.Object3D) {
  const material = new T.ShaderMaterial({
    uniforms: { ash: { value: flow() }, time: { value: 0 } },
    vertexShader: `
      varying vec3 local,facet;
      void main(){
        vec4 point=instanceMatrix*vec4(position,1.);
        local=point.xyz;
        facet=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*point;
      }`,
    fragmentShader: `
      uniform highp sampler3D ash;
      uniform float time;
      varying vec3 local,facet;
      void main(){
        vec4 soot=texture(ash,local*26.);
        vec4 scale=texture(ash,local*8.38);
        float glow=dot(facet,normalize(vec3(.0,.091,.0)-local));
        float heat=.42+.39*glow+.24*scale.r-.117*length(local.xz)*36.+.044*sin(time*8.+scale.g*5.);
        float crack=abs(soot.r-.47+.139*(scale.g-.5)+.163*(soot.a-.5));
        float magma=1.-smoothstep(.009,.072,crack);
        float flake=pow(soot.a,4.)*smoothstep(.53,.79,scale.g);
        float hot=smoothstep(.241,.846,heat+.279*(soot.b-.5)+.289*magma);
        vec3 ember=vec3(.065,.044,.038)*(.131+.78*soot.g+.54*facet.y);
        ember+=vec3(.539,.301,.168)*flake;
        ember+=vec3(1.56,.138,.004)*hot*hot;
        ember+=vec3(4.45,1.427,.129)*magma*(.053+.947*hot);
        gl_FragColor=vec4(ember,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const fuel = new T.InstancedMesh(new T.DodecahedronGeometry(0.0096), material, 27)
  const pebble = new T.Object3D()
  for (let i = 0; i < fuel.count; i++) {
    const a = i * 2.4,
      r = 0.027 * Math.sqrt(i / fuel.count)
    pebble.position.set(
      r * Math.sin(a),
      0.063 + 0.0047 * Math.cos(7 * a) + 0.005 * (1 - r / 0.027),
      r * Math.cos(a),
    )
    pebble.rotation.set(a, 5 * a, 1.7 * a)
    pebble.scale.set(1.18 + 0.29 * Math.sin(7 * a), 0.68 + 0.24 * Math.sin(3 * a), 1)
    pebble.updateMatrix()
    fuel.setMatrixAt(i, pebble.matrix)
  }
  fuel.onBeforeRender = (_r, scene) => {
    material.uniforms.time.value = scene.userData.waveTime ?? 0
  }
  parent.add(fuel)
}

// Incandescent flecks cool and drift away. Orient each narrow streak along
// the projected velocity of the ember, including the view from above.
function sparks(parent: T.Mesh, clock: T.IUniform<number>, count: number) {
  const geometry = new T.BufferGeometry()
  const corners = [],
    params = [],
    indices = []
  for (let i = 0; i < count; i++) {
    const a = i * 4
    indices.push(a, a + 1, a + 2, a, a + 2, a + 3)
    for (let j = 0; j < 4; j++) {
      corners.push(j === 1 || j === 2 ? 1 : -1, j < 2 ? -1 : 1)
      params.push(i * 2.39996, (i * 0.5279 + 0.913) % 1, (i * 0.4177 + 0.237) % 1, (i * 0.835 + 0.58) % 1)
    }
  }
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(12 * count), 3))
  geometry.setAttribute('corner', new T.Float32BufferAttribute(corners, 2))
  geometry.setAttribute('path', new T.Float32BufferAttribute(params, 4))
  geometry.setIndex(indices)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.711, 0), 1.191)
  const material = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      attribute vec2 corner;
      attribute vec4 path;
      varying vec2 coord;
      varying float heat;
      vec3 flight(float u){
        float a=path.x+u*2.13+sin(u*6.43+path.y*5.01)*.724;
        float r=.087+.107*path.y+u*u*(.219+.184*path.z);
        return vec3(r*cos(a),.017+u*(1.71+.47*path.z-.531*u),r*sin(a));
      }
      void main(){
        float cycle=clock*(.73+.51*path.z)+path.w;
        float u=fract(cycle);
        heat=(1.-smoothstep(.34,1.,u))*smoothstep(.038,.379,u);
        heat*=smoothstep(-.68,.35,sin(floor(cycle)*15.631+path.x));
        vec3 p=flight(u);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        vec2 speed=(mat3(modelViewMatrix)*(flight(u+.021)-p)).xy;
        vec2 axis=normalize(speed+vec2(.00001,0.));
        float w=(.0027+.004*path.y)*length(modelViewMatrix[0].xyz);
        float l=w+.38*length(speed);
        eye.xy+=axis*corner.y*l+vec2(axis.y,-axis.x)*corner.x*w;
        coord=corner;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying float heat;
      void main(){
        float v=heat*(1.-smoothstep(.0,.96,dot(coord,coord)));
        gl_FragColor=vec4(4.126,1.249*heat,.061,v);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const embers = new T.Mesh(geometry, material)
  embers.userData.distant = true
  embers.onBeforeRender = parent.onBeforeRender
  parent.add(embers)
}

export function flame(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  height: number,
  delay = 0,
  kind: 'torch' | 'bowl' | 'taper' | 'coals' = 'torch',
) {
  const clock = { value: 0 },
    fuel = { value: 1 }
  const material = new T.ShaderMaterial({
    uniforms: { noiseMap: { value: flow() }, clock, fuel, candle: { value: kind === 'taper' ? 1 : 0 } },
    transparent: true,
    depthWrite: false,
    side: T.BackSide,
    vertexShader: vertex,
    fragmentShader: body,
  })
  const fire = new T.Mesh(new T.BoxGeometry().translate(0, 0.445, 0), material)
  fire.onBeforeRender = (_r, scene) => {
    clock.value = (scene.userData.waveTime ?? scene.userData.time ?? 0) + delay
    fuel.value = pressure(clock.value)
  }
  fire.position.set(x, y, z)
  fire.scale.set(w, height, w)
  if (kind === 'bowl' || kind === 'torch') sparks(fire, clock, kind === 'bowl' ? 27 : 9)
  parent.add(fire)
  return fire
}
