import * as T from 'three'
// Animate a sum of travelling waves analytically, including surface normals.
export function surface(river: boolean) {
  const clock = { value: 0 }
  const shader = new T.ShaderMaterial({
    uniforms: { clock, flow: { value: river ? 1.4 : 0.16 } },
    vertexShader: `
   varying vec3 point;
   varying vec3 n;
   uniform float clock,flow;
   void main(){
    vec3 p=position;
    float t=clock*flow;
    float a=3.*p.x+1.7*p.z+t, b=6.*p.z-1.1*p.x-2.5*t;
    float c=9.*p.x-11.*p.z+2.*t;
    p.y+=.032*sin(a)+.023*sin(b)+.009*sin(c);
    n=normalize(vec3(-.096*cos(a)+.0253*cos(b)-.081*cos(c),1.,-.054*cos(a)-.138*cos(b)+.099*cos(c)));
    point=(modelMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`,
    fragmentShader: `
   varying vec3 point;
   varying vec3 n;
   void main(){
    vec3 v=normalize(cameraPosition-point);
    float fresnel=pow(1.-max(0.,dot(v,normalize(n))),3.);
    vec3 reflection=reflect(-v,normalize(n));
    float glint=pow(max(0.,dot(reflection,normalize(vec3(-.38,.36,-.86)))),48.);
    vec3 color=mix(vec3(.014,.084,.09),vec3(.42,.58,.62),fresnel)+vec3(.96,.79,.53)*glint;
    gl_FragColor=vec4(color,.91);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
    transparent: true,
    side: T.DoubleSide,
  })
  const geometry = new T.PlaneGeometry(24, river ? 24 : 8, 144, 96)
  geometry.rotateX(-Math.PI / 2)
  const water = new T.Mesh(geometry, shader)
  water.position.set(0, 0.14, river ? 0 : -5)
  water.onBeforeRender = () => {
    clock.value = performance.now() * 0.001
  }
  return water
}
