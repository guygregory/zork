// The same packet of sunlight can cover a much smaller triangle on the
// bed than on the surface. Bound the gain near folds (a zero-area image
// under a point sun) to account for the finite solar disk and scattering.
export const rayDensity = `
  float concentration(vec2 dx,vec2 dz){
    float ratio=abs(dx.x*dz.y-dx.y*dz.x);
    return clamp(1./max(.25,ratio),.386,4.);
  }
`

export const shallowLight =
  rayDensity +
  `
  uniform float waterline;

  // Use the filtered first band of the actual wind normal field. Shorter
  // wavelengths are unresolved after transmission through the surface.
  vec2 sunPath(vec2 st,float scale,float lod){
    vec2 bump=(textureLod(windMap,st,lod).xy-.5)*scale;
    vec3 normal=normalize(vec3(bump.x,1.,bump.y));
    vec3 ray=refract(-sunDir,normal,1./waterIndex);
    return ray.xz/max(.19,-ray.y);
  }

  float caustic(vec3 point,float strength){
    float h=waterline-point.y;
    if(h<.02||h>2.68||sunDir.y<.039||hasShadow<.5||sunColor.g<=.019)return 1.;
    vec3 flatRay=refract(-sunDir,vec3(0.,1.,0.),1./waterIndex);
    vec2 entry=point.xz+h*flatRay.xz/flatRay.y;
    vec3 sh=(lightView*vec4(entry.x,waterline+.019,entry.y,1.)).xyz;
    float sun=1.;
    if(all(greaterThan(sh,vec3(0.)))&&all(lessThan(sh,vec3(1.))))sun=transmittedSun(sh);
    if(sun<.002)return 1.;

    // Use world space at the estimated incident point. Moving the eye
    // shifts the view of a bright patch, never the patch on the bed.
    vec4 eddy=textureLod(noiseMap,entry*.069-flow*time*.027,0.);
    vec2 base=(entry-flow*time)*.167+time*vec2(.015,-.021)+(eddy.ba-.5)*(.269*.041);
    float scale=strength*(.39+.112*eddy.a);
    float stride=.055+.026*h;
    float lod=log2(stride*256.*.167)-.28;
    vec2 stepSize=vec2(.167*stride,0.);
    base+=.167*h*(flatRay.xz/(-flatRay.y)-sunPath(base,scale,lod));
    base-=(stepSize.xy+stepSize.yx)/3.;
    vec2 centre=sunPath(base,scale,lod);
    vec2 dx=vec2(1.,0.)+h/stride*(sunPath(base+stepSize.xy,scale,lod)-centre);
    vec2 dz=vec2(0.,1.)+h/stride*(sunPath(base+stepSize.yx,scale,lod)-centre);
    float amount=smoothstep(.02,.279,h)*(1.-smoothstep(1.56,2.68,h));
    amount*=sun*smoothstep(.09,1.91,sunColor.g)*.773;
    return mix(1.,concentration(dx,dz),amount);
  }`
