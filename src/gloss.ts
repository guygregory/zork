// The octahedral view at a point contains both incoming radiance and the
// distance to its first hit. Parallax correction is in world space. A probe
// separated from the object by a partition has no vote in its reflection.
export const localGloss = `
uniform sampler2D highlights;
vec2 octahedron(vec3 direction){
  vec3 n=direction/max(.00001,dot(abs(direction),vec3(1.)));
  return n.z<0.?(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xy)):n.xy;
}
float firstHit(vec2 center,vec3 direction){
  float d=textureLod(highlights,center+.08*octahedron(direction),0.).a;
  d=max(0.,(255.*d-24.)/231.);
  return 16.*d*d;
}
vec4 reflectedSample(vec2 tile,vec3 point,vec3 ray,float lod){
  vec2 center=(tile+.5)*.2;
  vec2 xz=(tile-2.)*2.28;
  vec3 delta=point-vec3(xz.x,1.714,xz.y);
  float dist2=dot(delta,delta);
  float dist=sqrt(dist2);
  float reach=firstHit(center,delta);
  float margin=.091+.063*dist;
  float visible=1.-smoothstep(.0,margin*1.56,dist-reach);
  // First estimate the direction using a fixed travel distance. Intersect
  // the ray with a sphere whose radius is the recorded depth at that angle.
  float radius=firstHit(center,delta+ray*4.);
  float b=dot(delta,ray);
  float travel=sqrt(max(0.,radius*radius+b*b-dist2))-b;
  float parallax=smoothstep(.05,.59,travel)*(1.-smoothstep(12.,16.,radius));
  vec3 incident=ray+parallax*delta/max(.59,travel);
  vec3 c=textureLod(highlights,center+.08*octahedron(incident),lod).rgb;
  return vec4(c*c*12.,1.)*visible;
}
vec3 nearbyReflection(vec3 point,vec3 ray,float rough,vec3 fallback){
  if(rough>=.69||textureSize(highlights,0).x!=400)return fallback;
  vec2 p=point.xz/2.28+2.;
  float outside=max(abs(p.x-2.),abs(p.y-2.));
  if(outside>=2.92)return fallback;
  vec2 tile=clamp(floor(p),0.,3.);
  vec2 t=smoothstep(vec2(0.),vec2(1.),p-tile);
  float lod=clamp(rough*4.2-.26,0.,3.);
  vec4 lo=mix(reflectedSample(tile,point,ray,lod),
              reflectedSample(tile+vec2(1.,0.),point,ray,lod),t.x);
  vec4 hi=mix(reflectedSample(tile+vec2(0.,1.),point,ray,lod),
              reflectedSample(tile+vec2(1.),point,ray,lod),t.x);
  vec4 light=mix(lo,hi,t.y);
  float blend=smoothstep(.02,.43,light.w)*(1.-smoothstep(.44,.69,rough))*(1.-smoothstep(2.,2.92,outside));
  return mix(fallback,light.rgb/max(.001,light.w),blend);
}
`
