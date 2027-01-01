import * as T from 'three'
import { finiteSource } from './falloff'
import { sourceShadows } from './shadows'
import type { LightField } from './atmosphere'

// The same position table and radial depth atlas illuminate masonry and
// water. The carried lamp has its own live shadow projected from the hand.
export const waterLight =
  sourceShadows +
  finiteSource +
  `
uniform highp sampler2DShadow handDepth;
uniform mat4 handView;
uniform vec3 handPosition,handTarget,handPower;
uniform vec4 handCone;
uniform float shadowHand;

void scatterLight(vec3 L,vec3 power,vec3 n,vec3 eye,float blur,
                  inout vec3 glints,inout vec3 volume){
  float nl=clamp(dot(n,L),0.,1.);
  if(nl<=.001)return;
  float nv=clamp(dot(n,eye),.021,1.);
  vec3 h=normalize(L+eye);
  float nh=clamp(dot(n,h),0.,1.);
  float f=.021+.979*pow(1.-clamp(dot(h,eye),0.,1.),5.);
  float a2=blur*blur;
  float q=nh*nh*(a2-1.)+1.;
  float distribution=a2/(3.14159*q*q);
  float mask=.5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  glints+=power*(f*nl*distribution*mask);
  volume+=power*(.167*nl);
}

void illumination(vec3 point,vec3 n,vec3 eye,float blur,
                  inout vec3 glints,inout vec3 volume){
  for(int i=0;i<lightCount;i++){
    vec4 lamp=fixedSource[i];
    vec3 d=lamp.xyz-point;
    float rr=dot(d,d);
    if(rr>=lamp.w*lamp.w||d.y<-.09||rr<.0001)continue;
    vec4 color=radianceAtSource[i];
    float fade=rr/(lamp.w*lamp.w);
    float attenuation=pow(clamp(1.-fade*fade,0.,1.),2.)/max(.16,rr);
    float shadow=penumbra(-d,vec3(0.,1.,0.),lamp.w,int(color.w));
    scatterLight(d*inversesqrt(rr),color.rgb*(attenuation*shadow),n,eye,blur,glints,volume);
  }
  if(handPower.r<=0.)return;
  vec3 d=handPosition-point;
  float r=length(d);
  if(r>=handCone.z||r<.01)return;
  vec3 L=d/r;
  float angle=dot(L,normalize(handPosition-handTarget));
  float cone=smoothstep(handCone.x,handCone.y,angle);
  if(cone<.001)return;
  if(shadowHand>.5){
    vec4 p=handView*vec4(point+vec3(0.,.021,0.),1.);
    vec3 uv=p.xyz/max(.001,p.w);
    if(all(greaterThan(uv,vec3(0.)))&&all(lessThan(uv,vec3(1.))))
      cone*=texture(handDepth,uv);
  }
  float edge=1.-pow(r/handCone.z,4.);
  float gain=cone*edge*edge/pow(lanternRange(r),handCone.w);
  scatterLight(L,handPower*gain,n,eye,blur+.013,glints,volume);
}
`

export function poolSources({ beam }: LightField) {
  return {
    lightCount: { value: 0 },
    lampDepth: { value: null },
    handView: { value: beam.shadow.matrix },
    handDepth: { value: null },
    shadowHand: { value: 0 },
    handPosition: { value: beam.position },
    handTarget: { value: beam.target.position },
    handPower: { value: beam.color.clone().multiplyScalar(beam.intensity) },
    handCone: {
      value: new T.Vector4(
        Math.cos(beam.angle),
        Math.cos(beam.angle * (1 - beam.penumbra)),
        beam.distance,
        beam.decay,
      ),
    },
  }
}
