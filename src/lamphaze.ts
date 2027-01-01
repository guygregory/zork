import * as T from 'three'
import { beamDecay, finiteSource } from './falloff'
import { grain } from './grain'

// In the same eye space as the atmosphere pass. Integrate single
// scattering towards the player, stopping at the first opaque surface.
// The camera and light are only a hand's breadth apart, so concentrate
// samples in the first two metres. A slow drift is fixed in the world.
export const lampMist =
  finiteSource +
  `
  uniform highp sampler2DShadow mistDepth;
  uniform sampler2D suspended;
  uniform mat4 toBeam;
  uniform vec3 mistOrigin,mistColour;
  uniform vec2 mistCone,airFlow;
  uniform float density;

  vec3 backscatter(vec3 hit,float seed){
    float reach=min(8.2,length(hit));
    if(density<=0.||reach<=.24)return vec3(0.);
    vec3 ray=normalize(hit);
    vec4 beam=toBeam*vec4(ray,0.);
    vec3 stepWorld=mat3(fromEye)*ray;
    float sum=0.;
    // Henyey-Greenstein phase function for a mildly forward-scattering
    // medium. At the edge of the beam the angle varies at arm's length.
    const float g=.31;
    const float phaseScale=(1.-g*g)*.07957747;
    const int taps=14;
    for(int i=0;i<taps;i++){
      float u=(float(i)+.5)/float(taps);
      float ds=(reach-.24)*2.*u/float(taps);
      float t=.24+(reach-.24)*u*u+.47*ds*(seed-.5);
      seed=fract(seed+.61803399);
      vec4 q=toBeam[3]+t*beam;
      if(q.w<=.12)continue;
      vec3 path=t*ray-mistOrigin;
      float r=max(length(path),.12);
      float cone=smoothstep(mistCone.x,mistCone.y,q.w/r);
      if(cone<=0.)continue;
      vec3 shadowPoint=q.xyz/q.w;
      float visible=texture(mistDepth,shadowPoint);
      if(visible<=0.)continue;
      vec3 world=fromEye[3].xyz+stepWorld*t;
      vec2 uv=world.xz*.157+world.y*vec2(.134,-.209)+airFlow;
      vec4 vapour=textureLod(suspended,uv,1.5);
      float wisp=.35+1.24*smoothstep(.275,.732,.31*vapour.g+.69*vapour.b);
      float low=1.-smoothstep(.061,1.49,world.y);
      float cosine=clamp(dot(path,-ray)/r,-1.,1.);
      float phase=phaseScale*pow(1.+g*g-2.*g*cosine,-1.5);
      float energy=cone*visible*pow(lanternRange(r),-${beamDecay});
      sum+=ds*phase*wisp*(.73+low)*energy*exp(-.058*(r+t));
    }
    return sum*density*mistColour;
  }
`

export function mistField() {
  const uniforms = {
    suspended: { value: grain },
    mistDepth: { value: null as T.DepthTexture | null },
    toBeam: { value: new T.Matrix4() },
    mistOrigin: { value: new T.Vector3() },
    mistColour: { value: new T.Color() },
    mistCone: { value: new T.Vector2() },
    density: { value: 0 },
    airFlow: { value: new T.Vector2() },
  }
  function update(beam: T.SpotLight | undefined, eye: T.PerspectiveCamera, fog: number, time: number) {
    const u = uniforms
    u.density.value = 0
    const depth = beam?.shadow.map?.depthTexture
    u.mistDepth.value = depth ?? null
    if (!beam?.castShadow || beam.intensity <= 0 || !depth || depth.compareFunction !== T.LessEqualCompare)
      return
    u.density.value = 0.035 * fog
    u.toBeam.value.multiplyMatrices(beam.shadow.matrix, eye.matrixWorld)
    u.mistOrigin.value.setFromMatrixPosition(beam.matrixWorld).applyMatrix4(eye.matrixWorldInverse)
    u.mistColour.value.copy(beam.color).multiplyScalar(beam.intensity)
    u.mistCone.value.set(Math.cos(beam.angle), Math.cos(beam.angle * (1 - beam.penumbra)))
    u.airFlow.value.set(0.00341 * time, -0.0057 * time)
  }
  return { uniforms, update }
}
