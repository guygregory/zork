// Snell's law at the water surface. Return screen coordinates of the bed,
// distance travelled *in water* in metres, and confidence. The input depth
// buffer is the opaque view from this same eye, before water or equipment.
export const submergedRay = `
  const float waterIndex=1.333;
  uniform mat4 projectionMatrix;

  float viewDepth(vec2 st){
    float d=textureLod(bedZ,st,0.).r;
    return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
  }

  vec4 riverbed(vec2 origin,vec3 eye,vec3 normal,float z,float gap,float height){
    // Keep the unobstructed sample if the bent ray leaves the screen, or
    // goes behind something whose back is missing from the depth image.
    float straight=gap/max(.167,(mat3(viewMatrix)*eye).z);
    vec4 fallback=vec4(origin,straight,0.);
    float incidence=dot(eye,normal);
    if(height<.001||incidence<.018||gap<.004)return fallback;
    vec3 ray=refract(-eye,normal,1./waterIndex);
    float down=-ray.y;
    if(down<.09)return fallback;
    vec3 viewRay=mat3(viewMatrix)*ray;
    vec2 focal=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    vec2 shift=.5*focal*viewRay.xy+(origin-.5)*viewRay.z;
    // First intersect the plane through the bed point behind this
    // fragment. On level ground the first estimate is already exact.
    float lower=0.;
    float dlo=height*gap/z;
    float upper=4.2;
    float dhi=0.;
    if(dlo>=4.2)return fallback;
    float t=min(upper,dlo/down);
    float error=1e6;
    vec3 hit=fallback.xyz;
    for(int i=0;i<4;i++){
      float level=z-t*viewRay.z;
      if(level<=lens.x)break;
      vec2 at=origin+shift*(t/level);
      vec2 border=min(at,1.-at);
      if(any(lessThanEqual(border,vec2(.0))))break;
      // A depth residual along view Z converts to vertical distance
      // via the slope of the original (unrefracted) camera ray.
      float dz=viewDepth(at)-level;
      float delta=(height+t*down)*dz/level;
      if(delta+t*down<.0)break;
      if(abs(delta)<error){
        error=abs(delta);
        hit=vec3(at,t);
      }
      if(error<.0021)break;
      if(delta<.0){
        upper=t;
        dhi=delta;
      }else{
        if(t>=upper)break;
        lower=t;
        dlo=delta;
      }
      // A sloping bank usually brackets a root in one or two samples.
      // Stay inside the bracket, even at the face of a submerged step.
      t=dhi<.0?mix(lower,upper,dlo/(dlo-dhi)):min(upper,t+delta/down);
    }
    vec2 edges=min(hit.xy,1.-hit.xy);
    float trust=smoothstep(.003,.056,min(edges.x,edges.y));
    trust*=smoothstep(.018,.122,incidence)*smoothstep(.09,.266,down);
    trust*=1.-smoothstep(.009+.016*hit.z,.04+.048*hit.z,error);
    return vec4(hit,trust);
  }
`
