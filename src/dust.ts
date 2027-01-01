import * as T from 'three'
import { prism, windowUniforms } from './rose'
import type { LightField } from './atmosphere'

// Screen-space size is bounded, even when a mote passes close to the camera.
// A compact disc with a broad, faint halo keeps dust from reading as square
// confetti against dark ceilings. Time comes from the world's animation clock.
export function dust(random: () => number, outside: boolean, field: LightField) {
  const { sun, beam } = field
  const g = new T.BufferGeometry(),
    pos = [],
    seeds = []
  for (let i = 0; i < (outside ? 690 : 1145); i++) {
    pos.push((random() - 0.5) * 17, random() * 6.42, (random() - 0.5) * 17)
    seeds.push(random(), random())
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('seeds', new T.Float32BufferAttribute(seeds, 2))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      ...(field.glazing ? windowUniforms(field) : {}),
      clock: { value: 0 },
      scale: { value: 1 },
      lightView: { value: sun.shadow.matrix },
      occlusion: { value: null as T.DepthTexture | null },
      brightness: { value: 0 },
      sunlight: { value: sun.color },
      carried: { value: field.carrying ? 0.47 : 0.208 },
      beamMap: { value: null as T.DepthTexture | null },
      beamView: { value: beam.shadow.matrix },
      beamColor: { value: beam.color },
      beamPower: { value: 0 },
      beamFocal: { value: 0 },
      cone: { value: new T.Vector2(Math.cos(beam.angle), Math.cos(beam.angle * (1 - beam.penumbra))) },
    },
    vertexShader:
      (field.glazing ? prism : '') +
      `
      attribute vec2 seeds;
      uniform float clock,scale,brightness,carried;
      uniform highp sampler2DShadow occlusion,beamMap;
      uniform mat4 beamView;
      uniform float beamPower,beamFocal;
      uniform vec2 cone;
      uniform vec3 beamColor;
      uniform mat4 lightView;
      uniform vec3 sunlight;
      varying vec3 hue;
      varying float power;
      void main(){
        vec3 p=position;
        float phase=seeds.x*6.283+clock*(.16+.18*seeds.y);
        p+=vec3(.21*sin(phase),.16*sin(phase+seeds.y),.34*cos(.751*phase));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float distance=-eye.z;
        // Use the same shadow field as the ray marcher. Dust only
        // lights up as it crosses an actual patch of sun or lantern light.
        vec4 world=modelMatrix*vec4(p,1.);
        vec3 sl=(lightView*world).xyz;
        float lit=0.;
        if(brightness>0. && all(greaterThan(sl,vec3(.001))) && all(lessThan(sl,vec3(.999))))
          lit=texture(occlusion,sl)*brightness;
        float nearLight=carried/(.78+.32*dot(eye.xyz,eye.xyz));
        float glint=0.;
        if(beamPower>0.){
          vec4 conePoint=beamView*world;
          vec3 uvz=conePoint.xyz/max(.12,conePoint.w);
          if(conePoint.w>.12&&all(greaterThan(uvz,vec3(0.)))&&all(lessThan(uvz,vec3(1.)))){
            vec2 slope=(uvz.xy*2.-1.)*beamFocal;
            float ca=inversesqrt(1.+dot(slope,slope));
            float r=conePoint.w/ca;
            float spot=smoothstep(cone.x,cone.y,ca);
            glint=beamPower*spot*texture(beamMap,uvz)/(.73+.184*r*r);
          }
        }
        vec3 warm=mix(vec3(1.058,.852,.63),beamColor*1.746,min(1.,glint));
        vec3 beamTint=sunlight;
        ${field.glazing ? 'if(world.y<aperture.y)beamTint*=filterSun(windowPlane(world.xyz),2.64);' : ''}
        hue=mix(warm,beamTint*1.33,clamp(lit,0.,1.));
        power=(.059+.56*pow(seeds.y,3.))*(.66+.34*cos(phase*2.))*(.079+nearLight+lit+glint);
        power*=smoothstep(.29,1.04,distance)*(1.-smoothstep(6.,10.,distance));
        gl_Position=projectionMatrix*eye;
        gl_PointSize=scale*clamp((.48+.6*seeds.x)*11./(max(distance,.0)+1.),1.25,4.1);
      }`,
    fragmentShader: `
      varying float power;
      varying vec3 hue;
      void main(){
        vec2 xy=gl_PointCoord-.5;
        float a=power*(1.-smoothstep(.007,.248,dot(xy,xy)));
        gl_FragColor=vec4(hue,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const cloud = new T.Points(g, material)
  cloud.userData.skipMirror = true
  cloud.onBeforeRender = () => {
    const shadow = sun.shadow.map?.depthTexture
    const depth = beam.shadow.map?.depthTexture
    material.uniforms.beamMap.value = depth || null
    material.uniforms.beamPower.value = depth && beam.castShadow ? beam.intensity * 0.056 : 0
    material.uniforms.beamFocal.value = 1 / beam.shadow.camera.projectionMatrix.elements[5]
    material.uniforms.occlusion.value = shadow || null
    material.uniforms.brightness.value = shadow ? Math.min(1.81, sun.intensity * (outside ? 0.12 : 0.167)) : 0
  }
  return cloud
}
