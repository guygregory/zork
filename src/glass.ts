import * as T from 'three'
import { localGloss } from './gloss'

// Clear materials use the same HDR room panorama as the precious stones.
// In the object viewer the two broad studio lights move across the glass
// as the player turns it. The profile of the bottle includes both walls.
const vertex = `
  centroid varying vec3 point,face;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    point=p.xyz;
    face=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`
const roomView =
  localGloss +
  `
  uniform float hasTransport,liquid,weight;
  uniform sampler2D transport;
  centroid varying vec3 point,face;
  vec3 room(vec3 r){
    if(hasTransport>.5){
      vec2 uv=vec2(atan(r.x,-r.z)/6.2831853,asin(clamp(r.y,-1.,1.))/3.14159265)+.5;
      uv=(vec2(.5,616.5)+clamp(uv,0.,1.)*vec2(167.,83.))/vec2(textureSize(transport,0));
      vec3 e=textureLod(transport,uv,.41).rgb;
      return nearbyReflection(point,r,.081,e*e*8.);
    }
    float left=1.-smoothstep(.088,.104,abs(r.x+.583+r.y*.139));
    float right=1.-smoothstep(.053,.083,abs(r.x-.794+r.y*.051));
    float hair=1.-smoothstep(.022,.03,abs(r.x+.87));
    float slit=(1.-smoothstep(.002,.016,abs(r.y-.233)));
    float high=smoothstep(.53,.96,r.y);
    return vec3(.052,.081,.096)+vec3(.261,.189,.121)*smoothstep(.034,.737,-r.y)
      +vec3(.53,.83,1.)*(right*2.1+hair*.937+high*1.273)
      +vec3(1.,.9,.654)*(left*3.31*max(.11,.92+r.y)*smoothstep(-.61,.013,r.z)+slit*.721);
  }
`
const fragment =
  roomView +
  `
  void main(){
    vec3 direction=normalize(point-cameraPosition);
    vec3 n=normalize(face);
    float incidence=clamp(dot(n,-direction),0.,1.);
    float edge=pow(1.-incidence,4.);
    float fresnel=mix(mix(.043,.02,liquid),1.,edge);
    vec3 mirror=room(reflect(direction,n));
    vec3 inside=refract(direction,n,mix(.658,.75,liquid));
    vec3 beyond=room(inside);
    vec3 absorption=mix(vec3(.395,.112,.164),vec3(.686,.214,.148),liquid);
    vec3 tint=exp(-absorption/(.68*incidence+.227));
    vec3 reflected=mirror*fresnel*1.431;
    vec3 through=tint*(beyond*.25+vec3(.035,.073,.069)+liquid*vec3(.056,.129,.213));
    float shine=dot(reflected,vec3(.27,.61,.12));
    float alpha=weight*(1.-.38*incidence)+.626*edge+min(.59,shine*2.692);
    alpha=clamp(alpha,.03,.968);
    gl_FragColor=vec4(through+reflected/max(.038,alpha),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function clearware(density: number, liquid = false) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      transport: { value: null },
      highlights: { value: null },
      hasTransport: { value: 0 },
      liquid: { value: liquid ? 1 : 0 },
      weight: { value: density },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
  })
  material.userData.panorama = true
  return material
}

// Carved quartz has no convex hull that correctly describes the sockets,
// nasal cavity and teeth. Trace to the far surface in the original sculpt's
// metre coordinates. The scan was quantized when the GLB was compressed,
// so decode the mesh transform before entering the distance grid.
const quartzVertex = `
  uniform mat4 sculptMatrix;
  centroid varying vec3 point,face,localPoint,localRay,localNormal,patina;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    point=p.xyz;
    face=normalize(mat3(modelMatrix)*normal);
    vec3 origin=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    localPoint=(sculptMatrix*vec4(position,1.)).xyz;
    localRay=mat3(sculptMatrix)*(position-origin);
    localNormal=normal;
    patina=color;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`
const quartzFragment =
  roomView +
  `
  uniform highp sampler3D field;
  uniform mat4 modelMatrix;
  centroid varying vec3 localPoint,localRay,localNormal,patina;
  float carved(vec3 p){
    vec3 grid=(p+vec3(.106,.036,.142))/.00312+.5;
    return textureLod(field,grid/vec3(69.,89.,87.),0.).r;
  }
  vec3 gradient(vec3 p){
    vec2 d=vec2(.00429,0.);
    vec3 g=vec3(
      carved(p+d.xyy)-carved(p-d.xyy),
      carved(p+d.yxy)-carved(p-d.yxy),
      carved(p+d.yyx)-carved(p-d.yyx));
    return g*inversesqrt(max(dot(g,g),.0000001));
  }
  vec3 worldDirection(vec3 v){
    return normalize(mat3(modelMatrix)*v);
  }
  vec3 traceCrystal(vec3 ray,vec3 n,out float thickness){
    const float index=1.544;
    vec3 inside=refract(ray,n,1./index);
    vec3 p=localPoint-.0024*n;
    thickness=0.;
    if(textureSize(field,0).x<10)return inside;
    for(int bounce=0;bounce<2;bounce++){
      p+=inside*.0023;
      for(int i=0;i<25;i++){
        float stepSize=-carved(p);
        if(stepSize<.00036)break;
        p+=inside*stepSize;
        thickness+=stepSize;
      }
      vec3 farNormal=gradient(p);
      if(dot(inside,farNormal)<.001)break;
      vec3 through=refract(inside,-farNormal,index);
      if(dot(through,through)>.1)return through;
      inside=reflect(inside,farNormal);
      p-=farNormal*.0015;
    }
    return inside;
  }
  void main(){
    vec3 d=normalize(localRay);
    vec3 n=normalize(localNormal);
    n=dot(d,n)>0.?-n:n;
    float facing=clamp(dot(-d,n),0.,1.);
    float fresnel=.046+.954*pow(1.-facing,5.);
    float thickness;
    vec3 exitDir=worldDirection(traceCrystal(d,n,thickness));
    vec3 R=worldDirection(reflect(d,n));
    vec3 colour=exp(-vec3(6.91,2.61,1.344)*thickness);
    // A single pixel over the teeth can cover half the hemisphere after
    // an internal reflection. Fade subpixel glints into the cone average.
    vec3 cone=fwidth(exitDir);
    float blur=smoothstep(.089,1.34,length(cone));
    vec3 wide=mix(vec3(.39,.454,.498),vec3(.238,.214,.191),hasTransport);
    vec3 transmit=(mix(room(exitDir),wide,blur*.94)*.816+vec3(.089,.216,.264))*colour;
    vec3 bounce=room(R)*1.79;
    vec3 studio=vec3(.89,.964,1.);
    float glint=pow(clamp(dot(R,normalize(vec3(.417,.694,.586))),0.,1.),176.);
    glint+=pow(clamp(dot(R,normalize(vec3(-.786,.332,-.417))),0.,1.),213.);
    float band=smoothstep(.924,.966,abs(dot(R,normalize(vec3(.693,-.277,.107)))));
    vec3 radiance=mix(transmit,bounce,fresnel)+studio*(.13*band+2.83*glint+.212*fresnel);
    vec3 occ=pow(clamp(patina,vec3(.02),vec3(1.)),vec3(1.7));
    gl_FragColor=vec4(radiance*occ+.032*colour,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
export function quartz(field: T.Data3DTexture) {
  const material = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      transport: { value: null },
      highlights: { value: null },
      hasTransport: { value: 0 },
      field: { value: field },
      sculptMatrix: { value: new T.Matrix4() },
    },
    vertexShader: quartzVertex,
    fragmentShader: quartzFragment,
  })
  material.userData.panorama = true
  material.onBeforeRender = (_renderer, _scene, _camera, _geometry, object) => {
    material.uniforms.sculptMatrix.value.copy(object.matrix)
  }
  return material
}
