// A ray leaving the water may turn back inside a hanging bead. Solve
// the far intersection in scaled coordinates but apply Snell's law to
// the geometric normals in metres. Refraction at only the front surface
// would miss the inversion of the room on the back of the drop.
export const throughDrop = `
  vec3 emerge(vec3 ray,vec3 surface,vec3 invR){
    const float water=1.333;
    vec3 inside=refract(ray,normalize(surface*invR),1./water);
    for(int i=0;i<2;i++){
      vec3 d=normalize(inside*invR);
      surface-=2.*dot(surface,d)*d;
      vec3 n=normalize(surface*invR);
      vec3 next=refract(inside,-n,water);
      if(dot(next,next)>.1)return next;
      inside=reflect(inside,n);
    }
    return inside;
  }
`
