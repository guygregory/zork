import * as T from 'three'
import { type Kit, seeded } from './craft'
import { sprayDuration } from './drag'
import { brink } from './plunge'
import { grain } from './grain'

// Spray comes off the same ledge as the sheets but disperses in the air.
// One draw contains both the dense clumps and the fine windblown droplets.
// The velocity projected into the camera plane determines their apparent axis
// and foreshortening, including looking straight down from the bridge.
export function torrent(k: Kit, valley: T.Group, height: number, channels: readonly number[][]) {
  const { random } = seeded(k, 18053)
  const vertices = [],
    corners = [],
    motion = [],
    shape = [],
    triangles = []
  const count = k.scene.userData.economy ? 115 : 484
  const fall = Array.from({ length: 32 }, (_, i) => {
    const terminal = 18 + i * 1.163
    return [terminal, sprayDuration(height, terminal)]
  })
  for (const [channel, width, reach] of channels) {
    for (let j = 0; j < count; j++) {
      const i = vertices.length / 3
      const fine = j % 5 < 2
      const offset = random() - 0.5
      const x = channel + width * offset
      const [speed, period] = fall[Math.min(31, Math.floor(random() * 25) + (fine ? 0 : 7))]
      const ahead = reach * (0.91 + 0.524 * random()) + 1.667
      const phase = random()
      const seed = random()
      const radius = fine ? 0.026 + 0.091 * random() : 0.308 + 0.794 * random() ** 1.3
      const drift = offset * 4.81 + (random() - 0.39) * (fine ? 10.06 : 5.123)
      const strength = 0.396 + 0.577 * random()
      for (let c = 0; c < 4; c++) {
        vertices.push(x, height, -27.91)
        corners.push((c % 2) - 0.5, Math.floor(c / 2) - 0.5)
        motion.push(ahead, speed, period, phase)
        shape.push(radius, drift, seed, strength)
      }
      triangles.push(i, i + 1, i + 3, i, i + 3, i + 2)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(corners, 2))
  geometry.setAttribute('flow', new T.Float32BufferAttribute(motion, 4))
  geometry.setAttribute('plume', new T.Float32BufferAttribute(shape, 4))
  geometry.setIndex(triangles)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, height * 0.5, -16), Math.hypot(height * 0.56, 52))
  const fog = k.scene.fog as T.FogExp2
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      field: { value: grain },
      clock: { value: 0 },
      pixels: { value: 1 },
      fogK: { value: fog.density },
      haze: { value: fog.color },
      sun: { value: k.lightField.sun.position.clone().sub(k.lightField.sun.target.position).normalize() },
    },
    vertexShader: `
      ${brink}
      uniform float clock,pixels;
      uniform vec3 sun;
      attribute vec4 flow,plume;
      varying vec2 st,detail,slope;
      varying vec4 light;
      void main(){
        float t=fract(clock/flow.z+flow.w);
        float age=t*flow.z;
        float terminal=flow.y;
        float tau=terminal/9.81;
        float acceleration=1.-exp(-age/tau);
        float travelled=terminal*(age-tau*acceleration);
        float source=ledge(position.x);
        float phi=plume.z*6.2831853;
        float wobble=t*t*sin(phi+age*1.576);
        vec3 centre=position+vec3(t*t*plume.y+.813*wobble,-travelled,
                 source*(1.-t)*(1.-t)+flow.x*t+.527*wobble);
        vec3 velocity=vec3(2.*plume.y*t/flow.z,-terminal*acceleration,(flow.x-2.*source*(1.-t))/flow.z);
        vec4 eye=modelViewMatrix*vec4(centre,1.);
        vec3 look=normalize(eye.xyz);
        vec3 motion=mat3(modelViewMatrix)*normalize(velocity);
        vec3 visible=motion-look*dot(look,motion);
        vec2 along=visible.xy+vec2(.000021,0.);
        along/=max(.000001,length(along));
        vec2 across=vec2(along.y,-along.x);
        float grainSize=plume.x;
        float radius=grainSize*(.46+t*(1.172+.56*t));
        float streak=1.+(2.284+2.731*plume.z)*length(visible)*acceleration;
        float size=pixels*radius/max(.01,-eye.z);
        float coverage=clamp(size,0.,1.);
        eye.xy+=radius*(across*uv.x+along*uv.y*streak)/max(coverage,.04);
        st=uv;
        detail=vec2(.347*uv.x,.527*uv.y)+vec2(phi*.417,t*.34+11.91*plume.z);
        vec3 toSun=mat3(viewMatrix)*sun;
        slope=vec2(dot(toSun.xy,across),dot(toSun.xy,along));
        float weight=plume.w*smoothstep(.054,.407,t)*(1.-smoothstep(.91,1.,t));
        weight*=coverage*coverage*smoothstep(.231,1.749,-eye.z);
        light=vec4(weight,length(eye.xyz),step(.25,grainSize),dot(look,toSun));
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader: `
      varying vec2 st,detail,slope;
      varying vec4 light;
      uniform float fogK;
      uniform vec3 haze;
      uniform sampler2D field;
      void main(){
        float r=dot(st,st);
        vec4 vortices=texture2D(field,detail);
        vec4 curl=texture2D(field,detail*1.817+.056*vortices.ga);
        // Most of the mass is at the leading edge. Fine filaments of
        // water trail behind it as slower droplets are left in the air.
        vec4 threads=texture2D(field,vec2(detail.x*1.83,detail.y*.142)+.023*vortices.ba);
        float tail=1.-smoothstep(-.391,.279,st.y);
        float a=.257*vortices.b+.283*curl.g+.216*vortices.a+.244*threads.g;
        float stream=smoothstep(.311,.677,.516*threads.b+.484*threads.g);
        float depth=a+.133*(curl.b-.51)-r*1.161+.058*st.y-.246*tail*(1.-stream);
        float shape=(1.-smoothstep(.057,.238,r))*smoothstep(.216,.647,depth);
        shape*=.394+.592*stream;
        float alpha=light.x*mix(1.-smoothstep(.011,.214,r),shape,light.z);
        if(alpha<.001)discard;
        float scatter=.27*max(light.w,0.);
        float lit=dot(slope,st)+.482*vortices.b+.29*curl.b+.191*vortices.g;
        vec3 colour=mix(vec3(.125,.267,.379),vec3(1.297,1.391,1.429),
          smoothstep(.11,.737,lit+scatter));
        colour+=vec3(.884,.913,.896)*(.412+.481*curl.a)*(1.-light.z);
        float air=exp(-fogK*fogK*light.y*light.y);
        gl_FragColor=vec4(mix(haze,colour,air),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const cluster = new T.Mesh(geometry, material)
  cluster.userData.noBake = true
  cluster.renderOrder = -189
  cluster.onBeforeRender = (renderer, scene, camera) => {
    material.uniforms.clock.value = scene.userData.time ?? 0
    material.uniforms.pixels.value = 0.5 * renderer.domElement.height * camera.projectionMatrix.elements[5]
  }
  valley.add(cluster)
}
