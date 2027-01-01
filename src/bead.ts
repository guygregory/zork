import * as T from 'three'
import type { LightField } from './atmosphere'
import { throughDrop } from './snell'
import { localGloss } from './gloss'
import { finiteSource } from './falloff'

// Each box only bounds the swept drop. Recover the actual fragment on
// the ellipsoid by tracing the eye ray in its unit-sphere space. The
// falling drops and the beads on the tips remain a single instanced draw.
const vertex = `
  attribute float fall;
  centroid varying vec3 front,origin,axis;
  varying float travel;
  void main() {
    vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
    front=p.xyz;
    origin=instanceMatrix[3].xyz;
    travel=fall;
    axis=max(vec3(.0001),.5*vec3(instanceMatrix[0].x,instanceMatrix[1].y-fall,instanceMatrix[2].z));
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`

const fragment =
  localGloss +
  finiteSource +
  throughDrop +
  `
  centroid varying vec3 front,origin,axis;
  varying float travel;
  uniform vec3 lightPoint,bulb;
  uniform float strength;
  vec3 viewAt(vec3 r){
    vec3 sky=mix(vec3(.046,.029,.018),vec3(.21,.35,.48),smoothstep(-.21,.93,r.y));
    vec3 view=nearbyReflection(origin,r,.154,sky);
    float dist=length(lightPoint-origin);
    vec3 towards=(lightPoint-origin)/max(.001,dist);
    float lamp=clamp(dot(towards,r),0.,1.);
    float gloss=.13*pow(lamp,6.)+8.4*pow(lamp,62.);
    return view+.14*sky+bulb*(strength*gloss/pow(lanternRange(dist),1.7));
  }
  void main(){
    vec3 invR=1./axis;
    vec3 ray=normalize(front-cameraPosition);
    vec3 d=normalize(ray*invR);
    vec3 p=(front-origin)*invR;
    vec3 span=vec3(0.,travel*invR.y,0.);
    vec3 line=p-dot(p,d)*d;
    float aa=clamp(.35*length(fwidth(line)),.012,.42);
    float fade=smoothstep(.096,.226,length(front-cameraPosition));
    if(fade<=0.)discard;
    vec4 average=vec4(0.);
    // Seven equally spaced samples over the exposure, or just one for
    // the stationary bead. Integrate in premultiplied linear light.
    int count=travel>.0008?7:1;
    vec3 offset=span-dot(span,d)*d;
    for(int i=0;i<7;i++){
      if(i>=count)break;
      float t=(float(i)+.5)/float(count)-.5;
      vec3 u=line+t*offset;
      float h=1.-dot(u,u);
      if(h<=-aa)continue;
      vec3 surface=normalize(u-sqrt(max(h,.0))*d);
      vec3 n=normalize(surface*invR);
      float cosine=clamp(-dot(n,ray),0.,1.);
      float fresnel=.0204+.9796*pow(1.-cosine,5.);
      vec3 reflected=viewAt(reflect(ray,n));
      vec3 bent=viewAt(emerge(ray,surface,invR));
      vec3 water=mix(bent*vec3(.87,.966,1.),reflected,fresnel);
      float coverage=smoothstep(-aa,aa,h)*(.82+.18*fresnel);
      average+=vec4(water,1.)*coverage;
    }
    if(average.a<=.001)discard;
    gl_FragColor=vec4(average.rgb/average.a,fade*average.a/float(count));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function lens(field: LightField) {
  const { lamp, carrying } = field
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      highlights: { value: null },
      lightPoint: { value: lamp.position },
      bulb: { value: lamp.color },
      strength: { value: carrying ? lamp.intensity : 0 },
    },
    transparent: true,
    depthWrite: false,
  })
  return material
}
