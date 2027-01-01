import * as T from 'three'
import type { Kit } from './craft'
import { grain } from './grain'

export const floodHeight = (step: number) =>
  [0.04, 0.052, 0.082, 0.166, 0.247, 0.32, 0.461, 0.537, 0.729, 0.876, 1.028, 1.143, 1.233, 1.493, 1.684][
    Math.min(14, Math.max(0, step))
  ]

// Ballistic droplets and larger, rising pockets of wind-blown mist share
// a seeded point buffer. No per-particle allocation in the animation loop.
export function spindrift(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  width: number,
  scale: number,
  count = 512,
  mist = false,
  brightness = 1,
) {
  const pos: number[] = [],
    key: number[] = []
  for (let i = 0; i < count; i++) {
    pos.push(width * (k.random() - 0.5), 0, (k.random() - 0.5) * scale * 0.66)
    key.push(k.random(), k.random(), k.random(), k.random())
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(key, 4))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    defines: mist ? { MIST: 1 } : {},
    uniforms: {
      illumination: { value: brightness },
      volume: { value: 0 },
      time: { value: 0 },
      size: { value: scale },
      pixel: { value: 840 },
      clouds: { value: grain },
    },
    vertexShader: `
      attribute vec4 seed;
      uniform float time,size,pixel,volume;
      varying float weight;
      varying vec2 offset;
      void main(){
        vec3 p=position;
        float a=seed.w*6.283;
        float speed=(.59+.47*seed.y);
        #ifdef MIST
          float t=fract(seed.x+time*.184*speed);
          p+=size*vec3(2.16*t*cos(a)+.43*t,(.66+.81*seed.z)*t,2.12*t*sin(a)+1.438*t);
          float d=size*(.71+.543*t+seed.w*.36);
          weight=(.079-.062*volume)*smoothstep(0.,.247,t)*(1.-smoothstep(.42,1.,t));
        #else
          float duration=(.171+.686*seed.y)*sqrt(size);
          float t=fract(seed.x+time/duration);
          float life=t*duration;
          float dir=.287+1.346*seed.z;
          p+=vec3(cos(a)*dir,4.91*(duration-life),sin(a)*dir+.432)*life*sqrt(size);
          p.y=position.y+4.91*life*(duration-life);
          float d=size*(.009+.037*seed.w);
          weight=.743*(1.-t*t);
        #endif
        offset=seed.zw+vec2(time*.031,0.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        weight*=smoothstep(.23,1.,-eye.z);
        gl_Position=projectionMatrix*eye;
        // At the distant overlooks one droplet can be much smaller
        // than a pixel. Conserve its projected area at the raster limit.
        float sizeOnScreen=d*pixel/max(.01,-eye.z);
        gl_PointSize=clamp(sizeOnScreen,1.2,181.);
        float coverage=min(1.,sizeOnScreen/1.2);
        weight*=coverage*coverage;
      }`,
    fragmentShader: `
      varying float weight;
      varying vec2 offset;
      uniform sampler2D clouds;
      uniform float illumination;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=1.-smoothstep(.019,.243,dot(p,p));
        #ifdef MIST
          vec4 v=texture2D(clouds,offset+.29*p);
          a*=.084+1.914*v.b*.81+.366*v.g;
          vec3 color=vec3(1.076,1.264,1.376);
        #else
          vec3 color=mix(vec3(.639,.863,.923),vec3(2.139,2.157,2.295),smoothstep(-.261,.162,p.y));
        #endif
        gl_FragColor=vec4(color*illumination,a*weight);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const points = new T.Points(geo, material)
  points.position.set(x, y, z)
  points.userData.skipMirror = true
  points.frustumCulled = false
  points.renderOrder = 9
  points.onBeforeRender = (r, scene) => {
    material.uniforms.time.value = scene.userData.time ?? 0
    material.uniforms.pixel.value = r.domElement.height
  }
  p.add(points)
  return points
}

export function rupture(k: Kit, g: T.Group, step: number) {
  const points = [],
    indices = [],
    params = []
  const scale = Math.sqrt(Math.max(0.001, 1 - floodHeight(step) / 1.076))
  if (scale < 0.04) return
  for (let i = 0; i < 27; i++) {
    const start = points.length / 3
    const offset = Math.sin(3.1141 * i) * 0.363
    const reach = 2.433 + 0.534 * k.random()
    const lateral = k.random() * 0.584
    const r = 0.006 + k.random() ** 2 * 0.041
    for (let j = 0; j <= 40; j++) {
      const t = j / 40
      for (let u = 0; u <= 4; u++) {
        const a = Math.PI * 0.5 * u
        const width = r * (1.28 - 0.481 * t)
        points.push(
          -reach * t + Math.sin(a) * width * t,
          0.073 * t - 1.211 * t * t + Math.sin(a) * width,
          (lateral + offset) * t + Math.cos(a) * width - 0.167 * t * t,
        )
        params.push(t, i, a)
        if (j && u) {
          const n = start + j * 5 + u
          indices.push(n - 6, n - 1, n, n - 6, n, n - 5)
        }
      }
    }
  }
  const spray = new T.BufferGeometry()
  spray.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  spray.setAttribute('jet', new T.Float32BufferAttribute(params, 3))
  spray.setIndex(indices)
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, noiseMap: { value: grain }, front: { value: 1 } },
    side: T.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    transparent: true,
    vertexShader: `attribute vec3 jet;
    varying vec3 v;
    uniform float time;
    void main(){
      v=jet;
      float phase=(v.x-.571*time)*61.+v.y;
      vec3 p=position+vec3(.027*sin(phase*.46),.037*sin(phase),.022*cos(phase*.82))*v.x;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying vec3 v;
    uniform float time,front;
    uniform sampler2D noiseMap;
    void main(){
      if(v.x>front)discard;
      vec2 uv=vec2((v.x-time*1.613)*1.73,v.y*.673+.033*sin(v.z));
      vec4 field=texture2D(noiseMap,uv);
      float b=.81*field.a+.389*field.g;
      float spec=pow(abs(sin(v.z+b)),6.);
      vec3 c=mix(vec3(.049,.143,.176),vec3(.701,.904,1.056),.471*spec+b*b*.75);
      gl_FragColor=vec4(c,.393*smoothstep(.296,.862,b+.099-v.x*v.x*.11));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const jet = new T.Mesh(spray, material)
  jet.renderOrder = 5
  jet.onBeforeRender = (_r, scene) => {
    material.uniforms.time.value = scene.userData.time ?? 0
  }
  g.add(jet)
  const drops = spindrift(k, g, -2.562 * scale, floodHeight(step) - 1.076, 0.166 * scale, 0.442, 0.326, 547)
  const mist = spindrift(
    k,
    g,
    -2.498 * scale,
    floodHeight(step) - 1.076,
    0.166 * scale,
    0.738,
    0.212,
    16,
    true,
  )
  k.scene.userData.impactPoint = (height: number, front: number) => {
    material.uniforms.front.value = front
    const f = Math.sqrt(Math.max(0, 1 - height / 1.076))
    drops.visible = mist.visible = front >= f * 0.936 && f > 0.04
    drops.position.set(-2.562 * f, height - 1.076, 0.166 * f)
    mist.position.set(-2.498 * f, height - 1.076, 0.166 * f)
  }
}
