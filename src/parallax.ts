// In a tiled surface the mortar at the bottom of a joint and the lip of
// the stone cannot share a colour sample at oblique viewing angles. Trace
// the depth scan stored in the fourth channel of the existing normal map.
// X is the full range in metres, Y is the depth of the modelling plane.
export const microRelief = `
#define SURFACE_RELIEF
uniform vec2 reliefScale;
struct Facet {
  vec2 uv;
  float depth, level, range;
  vec3 face, gradU, gradV;
};

float recess(vec2 q,float mip){
  return clamp((1.-textureLod(normalMap,q,mip).a)*(255./128.),0.,1.);
}

vec2 reliefRay(Facet tile,vec3 ray,float angle){
  vec2 plane=vec2(dot(ray,tile.gradU),dot(ray,tile.gradV));
  vec2 shift=plane*(tile.range/max(angle,.185));
  // A few tessellated mouldings cross the boundary of a box projection.
  // Suppress the long UV discontinuity there and at grazing angles.
  return shift*min(1.,.021/max(.00001,length(shift)));
}

Facet reliefAt(vec2 q,vec2 u,vec2 v,vec3 eye){
  vec3 x=dFdx(-eye),y=dFdy(-eye);
  vec3 face=cross(x,y);
  float area=length(face);
  face/=max(1.e-12,area);
  float distanceToEye=length(eye);
  vec3 toward=eye/max(.0001,distanceToEye);
  float angle=dot(face,toward);
  float width=max(length(u),length(v));
  float ramp=(1.-smoothstep(3.57,7.55,distanceToEye))*smoothstep(.085,.265,angle);
  ramp*=1.-smoothstep(.007,.017,width);
  Facet tile=Facet(q,reliefScale.y,0.,reliefScale.x*ramp,face,vec3(0.),vec3(0.));
  if(tile.range<.00001||area<1.e-11)return tile;
  // Reciprocal basis of the actual triangle, including non-uniform scale,
  // UV rotation and reflected cameras. No tangent buffer is necessary.
  vec3 i=cross(y,face)/area;
  vec3 j=cross(face,x)/area;
  tile.gradU=i*u.x+j*v.x;
  tile.gradV=i*u.y+j*v.y;
  vec2 dim=vec2(textureSize(normalMap,0));
  tile.level=log2(max(1.,.817*width*max(dim.x,dim.y)));
  vec2 march=-reliefRay(tile,toward,angle);
  vec2 origin=q-march*reliefScale.y;
  // Find the first change of sign. Keep the coarse step count constant so
  // a moving eye cannot toggle between two different sampling patterns.
  float above=0.,air=recess(origin,tile.level);
  float below=1.,rock=0.;
  for(int k=1;k<=9;k++){
    float t=float(k)*(1./9.);
    float gap=recess(origin+t*march,tile.level)-t;
    if(gap<=0.){below=t;rock=-gap;break;}
    above=t;
    air=gap;
  }
  // Interpolate the bracketing slopes. A near-flat floor typically has a
  // near-zero residual on the first trial.
  float depth=mix(above,below,air/max(.000001,air+rock));
  float gap=recess(origin+depth*march,tile.level)-depth;
  float next=gap>0.?mix(depth,below,gap/max(.000001,gap+rock)):
    mix(above,depth,air/max(.000001,air-gap));
  tile.uv=origin+next*march;
  tile.depth=next;
  return tile;
}

// Only the direct sun can be hidden by the lip of a joint here. Skylight,
// lamplight and local reflections keep their own visibility estimates.
float sunOnFacet(Facet tile,vec3 light){
  float angle=dot(tile.face,light);
  if(angle<=.055||tile.range<.00001||tile.depth<.053)return 1.;
  vec2 march=reliefRay(tile,light,angle);
  float shade=0.;
  for(int k=1;k<=5;k++){
    float t=float(k)*.2;
    float stepUp=tile.depth*t*t;
    float hit=recess(tile.uv+march*stepUp,tile.level);
    shade=max(shade,tile.depth-stepUp-hit);
  }
  float grazing=smoothstep(.055,.161,angle);
  return 1.-.754*grazing*smoothstep(.046,.198,shade)*smoothstep(.0001,.002,tile.range);
}
`

export const traceMasonry = `
  vec2 courseX=dFdx(vMapUv),courseY=dFdy(vMapUv);
  Facet joint=reliefAt(vMapUv,courseX,courseY,vViewPosition);
  // Match pigment, tangent slope and roughness at the very same hit.
  // Use the derivatives before tracing, never the discontinuous new UV.
  vec4 sampledDiffuseColor=textureGrad(map,joint.uv,courseX,courseY);
  vec3 surfaceData=textureGrad(normalMap,joint.uv,courseX,courseY).rgb;
  diffuseColor*=sampledDiffuseColor;
`
