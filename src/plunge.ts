import * as T from 'three'
import type { Kit } from './craft'
import { grain } from './grain'
import { spindrift } from './spray'

// Both the horizontal reach and the falling sheets follow one fault
// in the escarpment. Evaluate it in the valley's frame to avoid seams.
export const brink = `
  float ledge(float x){
    return 1.233*sin(.329*x)+.519*sin(.826*x+1.89)+.231*sin(1.844*x)
      -.00519*x*x;
  }`

// The texture and the geometry use time since leaving the edge as their
// vertical coordinate. Downward acceleration stretches the thread of water.
const vertex = `
  ${brink}
  uniform float time,reach,rise,width,seed,channel;
  varying vec2 st;
  varying float distanceToEye;
  void main(){
    float t=1.-uv.y;
    float u=uv.x;
    st=vec2(u,t);
    float expansion=.234*pow(t,2.);
    float advect=t-time*inversesqrt(2.*rise/9.81);
    float a=6.283*(u*3.81+seed+.091*advect);
    // Keep the broad ribbons continuous. Small eddies belong in the
    // density field, where they cannot fold triangles through each other.
    float rough=.572*sin(a)+.296*cos(a*2.16)+.084*sin(4.87*a);
    float flicker=.363*sin(advect*14.1+a)+.203*cos(a*3.234+advect*5.27);
    vec3 p=vec3((u-.5)*width*(1.+expansion),rise*(1.-t*t),reach*t);
    p.z+=width*(.016+.021*t)*rough+width*(.0011+.015*t)*flicker;
    p.x+=width*(.0021+.027*t*t)*sin(a-advect*14.);
    if(rise>130.)p.z+=ledge(p.x+channel)*(1.-t)*(1.-t);
    p.y+=width*.006*rough+(width*.018*t*t)*flicker;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    distanceToEye=length(eye.xyz);
    gl_Position=projectionMatrix*eye;
  }`
const fragment = `
  uniform sampler2D noiseMap;
  uniform float time,rise,width,seed,channel,fogK,intensity;
  uniform vec3 haze;
  varying vec2 st;
  varying float distanceToEye;
  void main(){
    float t=st.y;
    float rate=inversesqrt(2.*rise/9.81);
    float transit=t-time*rate;
    float depth=clamp(rise/61.,0.,1.);
    vec2 flow=vec2(st.x*1.573,transit*mix(.5,1.812,depth));
    vec2 wake=texture2D(noiseMap,vec2(.37*st.x+seed,.566*transit)).ba-.5;
    flow.x+=wake.x*(.134*t*t+.019)+.016*t*wake.y;
    flow.y+=.181*t*wake.x;
    float strip=texture2D(noiseMap,vec2(flow.x*.349+seed,seed*.238+time*.022)).g;
    vec4 slow=texture2D(noiseMap,flow*.418+seed*4.);
    flow.x+=.039*(slow.b-.5)+t*t*.059*(slow.b-.5);
    vec4 rough=texture2D(noiseMap,flow+seed*1.236);
    vec4 fine=texture2D(noiseMap,flow*vec2(3.48,2.21)+rough.gb*.018);
    vec4 spray=texture2D(noiseMap,flow*vec2(8.61,5.64)+fine.bb*.073);
    float filaments=texture2D(noiseMap,flow*vec2(4.123,.731)+seed).g;
    float sheets=.153*strip+.214*slow.a+.142*rough.g+.109*fine.g+.199*spray.b+.254*filaments;
    float billow=smoothstep(.354,.681,.41*slow.b+.169*rough.a+.42*fine.b+1.281*wake.x*.26);
    sheets+=.231*t*(billow-.5);
    float widthMask=.5-abs(st.x-.5);
    float edge=smoothstep(.011,.165,widthMask+.058*(slow.g-.52)+.084*t*(rough.a-.5));
    float density=smoothstep(.26,.631,sheets+.12*t);
    float vapor=smoothstep(.157,.713,sheets+.19*t);
    float fractures=clamp(1.094-1.36*t*t,.0,1.);
    vec3 glass=mix(vec3(.036,.113,.168),vec3(.194,.496,.546),sheets);
    vec3 white=mix(vec3(.248,.452,.561),vec3(1.246,1.451,1.519),rough.g*.747+fine.a*.387);
    vec3 color=mix(glass,white,clamp(vapor*(.628+.237*t)+.12*fine.b+.181*billow,0.,1.));
    float shade=.327*rough.b+.196*slow.b+.25*strip+.312*billow+.226*filaments;
    float shadow=.276+.85*smoothstep(.392,.976,shade);
    shadow*=.769+.273*rough.b+.117*fine.b+.094*spray.a;
    float shafts=smoothstep(.18,.841,strip+.24*slow.b-.11);
    vec3 reflected=mix(vec3(.422,.573,.647),vec3(1.17,1.083,.872),shafts*.731+billow*.318);
    color*=shadow*intensity*reflected;
    if(rise>130.){
      float rim=1.-smoothstep(.013,.12+.09*slow.a+.063*strip,t);
      color=mix(color,vec3(.851,1.013,1.127)*(.882+.23*spray.g),rim*(.52+.47*fine.g));
    }
    color+=vec3(.187,.22,.241)*smoothstep(.4,.981,t)*(.541+billow);
    float outcrop=abs(st.x-.48);
    color*=1.-.316*smoothstep(.272,.55,outcrop)*fractures;
    float alpha=edge*mix(.216+.784*density,.19+.747*spray.b,1.-fractures);
    // On a long drop the water accelerates and entrains air. The heaviest
    // jets keep a dark core. Light streams separate into turbulent foam.
    // Address by lateral position on the lip and seconds since release.
    // The breakup stays in the same place on overlaps between sheets.
    if(rise>80.){
      float across=channel+width*(st.x-.5);
      float birth=transit/rate;
      float age=t/rate;
      vec2 q=vec2(across*.0184,birth*.163);
      vec4 surge=texture2D(noiseMap,q*vec2(.82,.237)+.731);
      float flux=texture2D(noiseMap,vec2(across*.024,.912+.237*surge.g)).b;
      float fresh=smoothstep(.16,3.94,age);
      float churn=clamp(.307+.624*fresh-.456*(flux-.34),0.,1.);
      q+=vec2(.104*surge.b+.038*surge.a,.163*surge.g)*fresh;
      vec4 roll=texture2D(noiseMap,q*vec2(3.76,.977));
      vec4 curl=texture2D(noiseMap,q*vec2(9.64,2.25)+.084*roll.ag);
      float pocket=.33*roll.b+.169*roll.a+.36*curl.b+.141*curl.g;
      float foam=smoothstep(.356,.644,pocket+(churn-.5)*.127);
      float jet=smoothstep(.357,.719,.823*flux+.274*surge.g);
      float peak=smoothstep(.568,.737,pocket-.063*(jet-.57));
      float groove=.54*strip+.19*roll.g+.246*rough.a;
      float cords=smoothstep(.328,.659,groove);
      float mass=clamp(.126+.317*jet+.538*foam+.256*cords,0.,1.);
      float base=mix(.563,1.27,mass);
      vec3 whitecap=vec3(1.071,1.168,1.218)*(1.07+.26*curl.g+.146*filaments);
      vec3 shaded=color*base*mix(vec3(.647,.829,.974),vec3(1.044,1.021,1.014),mass);
      shaded+=vec3(.132,.146,.148)*peak;
      float whitewater=clamp(.41*churn*foam+.317*peak,0.,1.);
      color=mix(shaded,whitecap,whitewater);
      alpha*=.476+.524*mix(mass,1.,.67*fresh);
      // Near the brink the water still transmits the cool river colour.
      float rim=1.-smoothstep(.08,.674,age);
      color=mix(color,vec3(.053,.331,.384),rim*(1.-cords)*.673);
    }
    color=mix(color,haze,1.-exp(-fogK*fogK*distanceToEye*distanceToEye));
    gl_FragColor=vec4(color,alpha*smoothstep(.001,.088,1.011-t));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function plunge(
  k: Kit,
  p: T.Object3D,
  x: number,
  base: number,
  z: number,
  width: number,
  rise: number,
  reach: number,
  layers = 2,
  brightness = 1,
) {
  const fog = k.scene.fog
  const source = k.group(p, x, base, z)
  for (let i = 0; i < layers; i++) {
    const veil = new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        reach: { value: reach * (0.71 + 0.294 * i) },
        channel: { value: x },
        rise: { value: rise + 0.007 * i },
        width: { value: width * (1 + 0.13 * i) },
        noiseMap: { value: grain },
        seed: { value: k.random() * 6.283 },
        fogK: { value: fog instanceof T.FogExp2 ? fog.density : 0 },
        haze: { value: fog?.color || k.lightField.sky },
        intensity: { value: (0.672 + 0.261 * i) * brightness },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: vertex,
      fragmentShader: fragment,
    })
    const geo = new T.PlaneGeometry(1, 1, Math.min(103, Math.ceil(width * 5.77)), rise > 84 ? 89 : 56)
    geo.boundingSphere = new T.Sphere(
      new T.Vector3(0, rise * 0.5, reach * 0.5),
      0.673 * Math.hypot(width, rise, reach),
    )
    const sheet = new T.Mesh(geo, veil)
    sheet.renderOrder = -207 + i
    sheet.onBeforeRender = (_r, scene) => {
      veil.uniforms.time.value = scene.userData.time ?? 0
    }
    source.add(sheet)
  }
  const scale = Math.min(width * 0.511, rise * 0.441)
  spindrift(k, source, 0, 0.104, reach * 0.82, width, Math.min(5.1, 0.69 * scale), 615, false, brightness)
  spindrift(k, source, 0, 0.107, reach * 0.781, width * 1.13, scale * 0.773, 85, true, brightness)
  return source
}
