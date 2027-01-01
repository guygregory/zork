import * as T from 'three'
import table from './fixtures.json'

const layout = table as Record<number, number[][]>
const maximum = 16

// The maps encode a radial distance from each *stationary* source.
// A single dynamic loop lets neighboring rooms share compiled programs
// even when the number of lanterns, braziers or track lamps is different.
export const sourceShadows = `
uniform int lightCount;
uniform vec4 fixedSource[${maximum}];
uniform vec4 radianceAtSource[${maximum}];
uniform highp sampler2D lampDepth;

float penumbra(vec3 delta,vec3 wall, float reach,int slot){
  // Move the receiver away from the surface before folding it onto the
  // octahedron. The offset also covers quantization and a pixel footprint.
  float d=length(delta);
  vec3 v=delta+wall*(.005+.012*d);
  v/=max(dot(abs(v),vec3(1.)),.00001);
  if(v.z<0.)v.xy=(1.-abs(v.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),v.xy));
  vec2 uv=clamp((.5*v.xy+.5)*192.-.5,vec2(0.),vec2(190.999));
  ivec2 texel=ivec2(uv)+ivec2(0,192*(slot/4));
  int k=slot%4;
  vec4 blocker=vec4(texelFetch(lampDepth,texel,0)[k],
                    texelFetch(lampDepth,texel+ivec2(1,0),0)[k],
                    texelFetch(lampDepth,texel+ivec2(0,1),0)[k],
                    texelFetch(lampDepth,texel+ivec2(1,1),0)[k]);
  float margin=.012+d*.019;
  vec4 view=smoothstep(vec4(d-2.28*margin),vec4(d-.68*margin),reach*blocker*blocker);
  vec2 frac=fract(uv);
  vec2 rows=mix(view.xz,view.yw,frac.x);
  return mix(.18,1.,mix(rows.x,rows.y,frac.y));
}
`

const direct = `
#if defined(RE_Direct)
  {
  // Back-transform once, not once per light. The view matrix here can also
  // belong to a planar water reflection or a virtual camera behind glass.
  mat3 toWorld=transpose(mat3(viewMatrix));
  vec3 surfaceWorld=cameraPosition+toWorld*geometryPosition;
  vec3 wallNormal=toWorld*nonPerturbedNormal;
  vec3 worldN=toWorld*geometryNormal;
  for(int s=0;s<lightCount;s++){
    vec4 lamp=fixedSource[s];
    vec3 delta=lamp.xyz-surfaceWorld;
    float squared=dot(delta,delta);
    if(squared>=lamp.w*lamp.w||dot(delta,worldN)<=0.)continue;
    float dist=sqrt(squared);
    vec4 source=radianceAtSource[s];
    float visibility=penumbra(-delta,wallNormal,lamp.w,int(source.w));
    directLight.color=source.rgb*(visibility*getDistanceAttenuation(dist,lamp.w,2.));
    directLight.direction=mat3(viewMatrix)*delta/max(dist,.00001);
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  }
#endif
`

export function hasFixtures(id: number) {
  return !!layout[id]?.length
}

export function shadowLights(scene: T.Scene, id: number, map: T.Texture | null) {
  if (!map || !hasFixtures(id)) return
  const lights: T.PointLight[] = []
  const position = new Float32Array(maximum * 4)
  const color = new Float32Array(maximum * 4)
  const point = new T.Vector3()
  const materials = new Set<T.MeshStandardMaterial | T.MeshLambertMaterial>()
  scene.traverse((node) => {
    if (
      node instanceof T.Mesh &&
      (node.material instanceof T.MeshStandardMaterial || node.material instanceof T.MeshLambertMaterial)
    ) {
      materials.add(node.material)
    }
  })
  // The player can change a room. A lamp that has actually moved (e.g. a
  // different water level) must never use another light's old depth field.
  scene.traverseVisible((node) => {
    if (
      !(node instanceof T.PointLight) ||
      node.userData.portable ||
      node.castShadow ||
      node.decay !== 2 ||
      node.distance === 0 ||
      lights.length >= maximum
    )
      return
    node.getWorldPosition(point)
    const match = layout[id].findIndex(
      ([x, y, z, r]) =>
        Math.abs(x - point.x) + Math.abs(y - point.y) + Math.abs(z - point.z) + Math.abs(r - node.distance) <
        0.003,
    )
    if (match < 0) return
    const offset = 4 * lights.length
    point.toArray(position, offset)
    position[offset + 3] = node.distance
    color[offset + 3] = match
    lights.push(node)
  })
  if (!lights.length) return
  for (const lamp of lights) lamp.visible = false
  const update = () => {
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i]
      color[4 * i] = l.color.r * l.intensity
      color[4 * i + 1] = l.color.g * l.intensity
      color[4 * i + 2] = l.color.b * l.intensity
    }
  }
  update()
  scene.userData.updateLamps = update
  scene.userData.mappedLights = lights.length
  const uniforms = {
    lightCount: { value: lights.length },
    fixedSource: { value: position },
    radianceAtSource: { value: color },
    lampDepth: { value: map },
  }
  for (const surface of scene.userData.surfaces ?? []) Object.assign(surface.uniforms, uniforms)
  for (const m of materials) {
    const key = m.customProgramCacheKey() + ':fixedLights'
    const before = m.onBeforeCompile
    m.customProgramCacheKey = () => key
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer)
      Object.assign(shader.uniforms, uniforms)
      const begin = '#include <lights_fragment_begin>'
      shader.fragmentShader = sourceShadows + shader.fragmentShader.replace(begin, begin + direct)
    }
  }
}
