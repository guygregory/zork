import * as T from 'three'

// A waterfall accelerates as it falls. Coordinates in the noise field follow
// time since leaving the rim. Spray breaks up its edges near the pool.
const noise = `
float hash12(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float valueNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1.,0.)),f.x),
             mix(hash12(i+vec2(0.,1.)),hash12(i+1.),f.x),f.y);
}
`

const vertex = `
  varying vec2 st;
  uniform float time;
  void main() {
    st=uv;
    vec3 p=position;
    float h=1.-uv.y;
    p.z+=2.0*sqrt(h)+.1*sin(19.*uv.x+time)+.041*cos(71.*uv.x-2.*time);
    p.x+=(.14*sin(23.*uv.y+time*1.91)+.07*cos(44.*uv.y-time*2.7))*h*h;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
const fragment =
  noise +
  `
  varying vec2 st;
  uniform float time;
  void main() {
    float v=1.-st.y;
    vec2 q=vec2(st.x*38.,sqrt(.03+v)*11.-time*5.);
    float eddies=valueNoise(vec2(st.x*14.,st.y*3.-time*.45));
    q.x+=.45*eddies+.15*sin(4.*q.y+q.x);
    float water=.5*valueNoise(q)+.28*valueNoise(q*vec2(4.,2.))+.22*valueNoise(q*vec2(14.,4.));
    float thickness=valueNoise(vec2(st.x*25.,.35*time));
    float edge=smoothstep(.01,.12,min(st.x,1.-st.x)+.05*eddies);
    float foam=smoothstep(.4,1.,v+.26*water);
    float light=clamp(water*.89+.24*foam+.46*thickness,0.,1.);
    vec3 c=mix(vec3(.035,.155,.177),vec3(1.0,1.18,1.25),light);
    gl_FragColor=vec4(c,edge*clamp(.25+water+.5*thickness,.0,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
export function waterfall(x: number, base: number, z: number, w: number, h: number) {
  const clock = { value: 0 }
  const veil = new T.Mesh(
    new T.PlaneGeometry(w, h, 48, 64),
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { time: clock },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  veil.position.set(x, h * 0.5 + base, z)
  veil.onBeforeRender = () => {
    clock.value = performance.now() * 0.001
  }
  const spray = new T.Mesh(
    new T.PlaneGeometry(w * 1.72, h * 0.42),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `
      varying vec2 st;uniform float time;
      void main(){
        vec2 p=vec2(st.x*11.,st.y*3.-time*.83);
        float n=.67*valueNoise(p)+.33*valueNoise(2.8*p);
        float a=(1.-smoothstep(.2,.73,length((st-.5)*vec2(1.25,1.8))+.3*(n-.4)))*(.2+.69*n);
        gl_FragColor=vec4(.88,.96,.98,a);
        #include <colorspace_fragment>
      }`,
      uniforms: { time: clock },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  spray.position.set(0, -h * 0.455, 2.55)
  spray.renderOrder = 3
  veil.add(spray)
  return veil
}
export function spectrum(solid: boolean, walking: boolean) {
  const arch = new T.Mesh(
    new T.RingGeometry(5.1, 6.8, 100, 2, 0, Math.PI),
    new T.ShaderMaterial({
      uniforms: { opacity: { value: solid ? 0.83 : 0.42 } },
      vertexShader: `
      varying vec2 q;
      void main(){
        q=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform float opacity;varying vec2 q;
      void main(){
        float band=(length(q)-5.1)/1.7;
        float hue=(1.-band)*.76;
        vec3 rgb=clamp(abs(mod(hue*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
        float a=smoothstep(.0,.23,band)*(1.-smoothstep(.76,1.,band));
        gl_FragColor=vec4(.08+.88*rgb,a*opacity);
        #include <colorspace_fragment>
      }`,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  arch.position.set(0, 0, -6.6)
  arch.renderOrder = 4
  if (walking) {
    arch.rotation.y = Math.PI / 2
    arch.position.set(0, -5.25, 2)
    for (let i = 0; i < 7; i++) {
      const rail = new T.Mesh(
        new T.BoxGeometry(0.34, 0.055, 14),
        new T.MeshBasicMaterial({
          color: new T.Color().setHSL(i * 0.115, 0.8, 0.59),
          transparent: true,
          opacity: 0.76,
        }),
      )
      rail.position.set(-1.5, 5.48, i * 0.34 - 1)
      arch.add(rail)
    }
  }
  return arch
}
