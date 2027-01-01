import * as T from 'three'
import type { Kit } from './craft'
import { grain } from './grain'

// Aragain Falls strikes the pool in a line across the valley. A shallow
// cloud rolls downstream, breaking into taller plumes above each jet.
// Evaluate in valley coordinates, common to the six overlooks. Only the
// floating-point path has a separate depth texture for soft intersections.
export function mist(k: Kit, valley: T.Group, base: T.ShaderMaterial) {
  const u = base.uniforms
  const volume = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      valley: { value: valley.position },
      time: { value: 0 },
      noiseMap: { value: grain },
      hasBed: u.hasBed,
      depth: u.bedZ,
      lens: u.lens,
      sunDir: u.sunDir,
      sun: u.sunColor,
      fogK: u.fogK,
      haze: u.haze,
    },
    vertexShader: `
      varying vec3 look;
      void main(){
        vec2 focal=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        look=transpose(mat3(viewMatrix))*vec3(position.xy/focal,-1.);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec3 look;
      uniform vec4 lens;
      uniform vec3 valley,sunDir,haze,sun;
      uniform float time,hasBed,fogK;
      uniform sampler2D depth,noiseMap;
      // Broad eddies ride the wind. The small billows rise faster than
      // their parent eddies and curl back over their own shaded bases.
      vec2 cloud(vec3 p){
        vec3 q=p-time*vec3(.486,1.13,1.926);
        vec4 roll=textureLod(noiseMap,q.xy*.0123+q.zy*vec2(.006,.003),.37);
        vec2 plane=(q.xz+vec2(.747,-1.12)*q.y)*.023;
        vec4 curl=textureLod(noiseMap,plane+(roll.ba-.5)*.126,.41);
        vec4 fine=textureLod(noiseMap,plane*2.271+vec2(-.023,.012)*time+curl.rg*.037,.86);
        float stream=cos(p.x*.511+.713*roll.g+.321*time);
        float height=11.62+stream*2.74+(roll.b-.5)*11.31+(curl.b-.5)*6.72;
        float radius=length(vec2(.026*p.x,.053*(p.z+10.62-.396*p.y)));
        float envelope=(1.-smoothstep(.31,1.23,radius))*(1.-smoothstep(.01,height+6.3,p.y));
        float airy=.469*roll.b+.267*curl.b+.184*fine.b+.081*curl.g;
        float blend=smoothstep(.317,.677,airy);
        float wet=exp(-.33*p.y)*.276;
        return vec2(envelope*(wet+.912*blend),.644*airy+.159*fine.g+.241*smoothstep(.0,17.,p.y)+.074*stream);
      }
      void main(){
        if(hasBed<.5)discard;
        vec3 origin=cameraPosition-valley;
        vec3 ray=normalize(look);
        vec3 radii=vec3(52.,34.,32.);
        vec3 v=(origin-vec3(.0,1.,-5.))/radii;
        vec3 d=ray/radii;
        float a=dot(d,d),b=dot(v,d),c=dot(v,v)-1.;
        float disc=b*b-a*c;
        if(disc<=0.)discard;
        float start=max(0.,(-b-sqrt(disc))/a);
        float end=(-b+sqrt(disc))/a;
        if(end<=start)discard;
        float z=texture2D(depth,gl_FragCoord.xy*lens.zw).r;
        float dist=lens.x*lens.y/(lens.y-z*(lens.y-lens.x));
        end=min(end,dist*length(look));
        if(ray.y<-.0001)end=min(end,-origin.y/ray.y);
        if(end<=start)discard;
        const int steps=19;
        float stepLength=(end-start)/float(steps);
        float trans=1.,light=0.;
        float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        for(int i=0;i<steps;i++){
          seed=fract(seed+.618034);
          vec3 p=origin+ray*(start+(float(i)+.14+.72*seed)*stepLength);
          vec2 mist=cloud(p);
          float absorbed=1.-exp(-.133*mist.x*stepLength);
          light+=absorbed*trans*mist.y;
          trans*=1.-absorbed;
          if(trans<.018)break;
        }
        float alpha=1.-trans;
        if(alpha<.001)discard;
        float lift=smoothstep(.19,.884,light/max(alpha,.001));
        float sunlit=max(.0,dot(ray,sunDir));
        vec3 color=vec3(.093,.192,.289)+(.032+.333*lift+.143*pow(sunlit,5.))*sun;
        color=mix(color,haze,1.-exp(-fogK*fogK*start*start));
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  // When this volume is active retain the high-frequency spray, and
  // reduce only the large puffs at the base of the main cataract.
  valley.traverse((node) => {
    if (node instanceof T.Points && node.material?.defines?.MIST && node.material.uniforms.size.value > 2) {
      node.material.uniforms.volume = u.hasBed
    }
  })
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), volume)
  m.userData.noBake = m.userData.skipMirror = true
  m.frustumCulled = false
  m.renderOrder = 8
  m.onBeforeRender = () => {
    volume.uniforms.time.value = k.scene.userData.time || 0
  }
  valley.add(m)
}
