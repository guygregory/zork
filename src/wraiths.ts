import * as T from 'three'
import { type Kit, bend } from './craft'
import { cut } from './habits'
import { tailor } from './wardrobe'
import { grain } from './grain'
import { sculpt } from './library'

const { cos, sin, PI } = Math
const smooth = (x: number) => T.MathUtils.smootherstep(x, 0, 1)
const clamp = T.MathUtils.clamp
type Clock = { value: number }

// A dim core below a brighter scattering layer. Break up the free edge
// of the veil in world space, but preserve the occlusion sculpted into the
// cheeks, sockets and knuckles when the apparition turns its head.
function shroud(time: Clock, phase: Clock, figure: number, bone = false) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: bone ? T.FrontSide : T.DoubleSide,
    forceSinglePass: true,
    vertexColors: bone,
    uniforms: { time, phase, drift: { value: figure }, grain: { value: grain } },
    vertexShader: `
      uniform float time,drift;
      centroid varying vec3 point,view,n,occ;
      varying vec2 cloth;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        #ifdef USE_COLOR
          occ=color;
        #else
          float hem=1.-smoothstep(.0,1.64,p.y);
          p.x+=hem*(.098*sin(3.*p.y+drift+1.71*time)+.04*sin(7.*p.y+time*2.));
          p.z+=hem*hem*(.227*sin(4.*p.x+drift-.81*time)+.379);
          occ=vec3(1.);
        #endif
        point=p.xyz;
        cloth=uv;
        vec4 v=viewMatrix*p;
        view=-v.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform float time,phase,drift;
      uniform sampler2D grain;
      centroid varying vec3 point,view,n,occ;
      varying vec2 cloth;
      void main(){
        vec3 V=normalize(view);
        vec3 N=n*inversesqrt(max(.000001,dot(n,n)))*(gl_FrontFacing?1.:-1.);
        float f=1.-clamp(dot(N,V),0.,1.);
        vec3 nw=transpose(mat3(viewMatrix))*N;
        vec2 space=vec2(point.x+.682*point.z,point.y);
        vec4 veil=texture2D(grain,space*vec2(.473,.26)+vec2(drift,-time*.056));
        float facing=smoothstep(.0,1.,phase);
        float flee=smoothstep(2.,3.,phase);
        vec3 cold=mix(vec3(.145,.429,.521),vec3(.197,.584,.791),facing);
        float top=dot(nw,normalize(vec3(-.63,.734,-.4)))*.5+.5;
        float lateral=clamp(dot(nw,normalize(vec3(.94,-.32,-.24)))*.5+.5,0.,1.);
        float fire=pow(lateral,4.)+.63*pow(1.-lateral,5.);
        vec3 back=vec3(.979,.453,.167)*fire;
        float alpha;
        vec3 tint;
        #ifdef USE_COLOR
          tint=vec3(.136,.206,.202)*(.411+.731*top)+cold*top*top*.837+.444*back;
          tint+=pow(f,2.7)*cold*1.41;
          // A subpixel triangle at a silhouette can extrapolate outside its
          // vertex colour range. A fractional power needs a positive base.
          tint*=pow(clamp(occ,.01,1.),vec3(1.48));
          alpha=.919;
        #else
          float folds=texture2D(grain,cloth*vec2(1.811,.291)+veil.rg*.007).g;
          float haze=mix(folds,veil.b,.66);
          float rim=pow(f,1.65);
          float fringe=smoothstep(.042,.713,point.y+haze*.461-.28);
          tint=cold*(.327+.947*top*top+.632*rim)+.448*back+.09;
          tint*=.582+.74*haze;
          alpha=clamp(.117+.396*rim+.274*(haze-.356),.064,.703)*fringe;
        #endif
        float outflow=smoothstep(.19,.94,flee+(veil.b-.5)*.297);
        tint+=cold*.67*flee;
        alpha*=(1.-outflow)*smoothstep(.23,.678,length(view));
        gl_FragColor=vec4(tint,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

// A bias-cut hood and a second, torn outer mantle. Leave the face open.
// The same profile continues in folds from the shoulder down to the hem.
function robes(body: T.Group, hood: T.Group, cloth: T.Material, j: number) {
  const hem = (u: number) => 0.157 * sin(35 * u + j) + 0.127 * cos(103 * u + 1.712 * j) + 0.086 * cos(8 * u)
  const edge = (a: number, v: number) =>
    0.017 * sin(a * 11 + v * 2 + j) + 0.009 * sin(a * 24 - 2 * v) + 0.006 * cos(a * 31)
  cut(
    hood,
    cloth,
    (u, v) => {
      const a = (u - 0.5) * 4.527
      const r = 0.157 + 0.028 * v + edge(a, v) * 0.644
      const pinch = cos(1.541 * v)
      return [
        r * pinch * sin(a),
        (0.231 + edge(a, v)) * pinch * cos(a) - 0.296 * v * v - 0.019,
        0.157 + 0.082 * cos(a) - v * 0.342 - 0.046 * Math.abs(sin(a)) + 0.009 * sin(a * 6 + v * 3),
      ]
    },
    57,
    22,
  )
  cut(
    body,
    cloth,
    (u, v) => {
      const a = (u - 0.5) * (5.486 + 0.401 * v)
      const f = edge(a, v)
      const r = 0.236 + 0.109 * sin(v * 1.645) + f * (1.67 - v * 0.59)
      const w = 0.73 + 0.27 * sin(PI * v) + 0.49 * (1 - v) ** 4
      return [
        r * w * sin(a),
        1.451 * v + hem(u) * (1 - v) ** 3 - 0.115 * Math.abs(sin(a)) * v ** 4,
        (0.934 - 0.334 * v) * r * cos(a) - 0.421 * (1 - v) ** 3 + 0.054 * sin(a * 6 + 3 * v) * (1 - v),
      ]
    },
    76,
    24,
  )
  tailor(
    body,
    cloth,
    [
      [0.044, 0.22, 0.172, -0.156],
      [0.387, 0.168, 0.118, -0.061],
      [0.823, 0.164, 0.123],
      [1.122, 0.205, 0.144],
      [1.295, 0.231, 0.146],
      [1.375, 0.21, 0.129],
      [1.46, 0.076, 0.104],
    ],
    0.018,
    41,
    0.086,
  )
  for (let i = 0; i < 3; i++) {
    cut(
      body,
      cloth,
      (u, v) => {
        const a = (u - 0.5) * PI * 2
        const pleat = edge(a, v) * 0.647
        const r = 0.202 + pleat + 0.039 * i + 0.024 * v
        return [
          r * sin(a),
          1.502 - 0.059 * i - 0.11 * v + 0.063 * sin(a + 0.481 * i) - 0.117 * cos(a) + pleat,
          0.882 * r * cos(a),
        ]
      },
      52,
      6,
    )
  }
}

function reach(k: Kit, body: T.Group, d: number, cloth: T.Material, skin: T.Material) {
  const shoulder = k.group(body, d * 0.187, 1.295, 0.008)
  const elbow = k.group(shoulder, 0, -0.333, 0)
  const palm = k.group(elbow, 0, 0.295, 0)
  const bone = sculpt(palm, 'grasp', skin)
  bone.scale.set(1.174 * d, 1.092, 1.113)
  tailor(
    shoulder,
    cloth,
    [
      [-0.419, 0.137, 0.126],
      [-0.351, 0.124, 0.104],
      [-0.279, 0.089, 0.092],
      [-0.128, 0.101, 0.089],
      [0.017, 0.111, 0.098],
      [0.091, 0.061, 0.072],
      [0.104, 0.014, 0.012],
    ],
    0.013,
    32,
    0.037,
  )
  // A long, torn flap trails below the ulna. Separate the two bones
  // inside the sleeve so the moving wrist still reads through the gauze.
  for (const sign of [-1, 1])
    bend(
      elbow,
      cloth,
      [
        [sign * 0.029, -0.012, 0],
        [sign * 0.017, 0.11, 0.006],
        [sign * 0.022, 0.302, 0.001],
      ],
      0.015,
      9,
      7,
    )
  cut(
    elbow,
    cloth,
    (u, v) => {
      const a = (u - 0.5) * 2 * PI
      const r = 0.127 - 0.069 * v + 0.012 * sin(a * 8 + v)
      return [r * sin(a), 0.249 * v - 0.037, (r + 0.096 * (1 - v) ** 2) * cos(a)]
    },
    37,
    11,
  )
  return { shoulder, elbow, palm, d }
}

// Release 119 decides whether the bell has their attention and whether
// the candles hold them. These are poses, never an additional game timer.
// A departure uses a temporary, non-interactive group for the last flight.
export function wraiths(k: Kit, phase: number, leaving = false) {
  const { group, scene } = k
  const root = group(scene, 0, 0, 2.55, leaving ? undefined : 211)
  root.rotation.y = PI
  root.userData.transient = true
  const clock = (scene.userData.ceremony = { value: phase })
  const time = { value: 0 }
  const faces = shroud(time, clock, 0, true)
  const figures = Array.from({ length: 5 }, (_, i) => {
    const j = i - 2,
      side = j === 0 ? 1 : Math.sign(j)
    const cloth = shroud(time, clock, j)
    const body = group(root, 0.919 * j, 0, 0.269 * Math.abs(j))
    const head = group(body, 0, 1.537, 0.054)
    const aspect = 1 + 0.054 * cos(i * 2.087)
    body.scale.setScalar(aspect)
    const face = sculpt(head, 'wraith', faces, 0, 0, 0.009)
    face.scale.set(1.173, 1.267, 1.146)
    robes(body, head, cloth, j)
    const arms = [-1, 1].map((d) => reach(k, body, d, cloth, faces))
    return { body, head, arms, j, side }
  })
  // The shrouds emit light but cast no opaque silhouettes. Updating them
  // need not invalidate the static sun or beam shadow maps every frame.
  const update = (now: number, eye: T.Vector3) => {
    const t = (time.value = now * 0.001)
    const phase = clock.value
    root.visible = phase < 2.999
    if (!root.visible) return
    for (const { body, head, arms, j, side } of figures) {
      const turn = smooth(phase)
      const cower = smooth(phase - 1)
      const lag = 0.045 * Math.abs(j)
      const flight = smooth((phase - 2 - lag) / (1 - lag))
      const u = 1.163 * t + 2.319 * j
      const terror = cower * (1 - smooth(flight * 3.12))
      const x = j * 0.941 + 0.043 * sin(u) + side * flight * 6.797
      const h = 0.261 + 0.105 * sin(j * 2.13) + 0.062 * cos(u) + 0.057 * turn - 0.137 * terror
      const z = Math.abs(j) * 0.331 + 0.086 * cos(u * 0.741)
      body.position.set(x, h + flight * (1.41 + 0.43 * cos(j * 3.191)), z + flight * (-1.32 + j * 0.649))
      const gaze = clamp(Math.atan2(-eye.x - x, Math.max(0.3, root.position.z - eye.z - z)), -1.4, 1.4)
      const mock = side * (0.434 + 0.139 * sin(u + 0.415)) * (1 - turn)
      const bow = 0.31 * terror
      body.rotation.set(
        0.062 + 0.028 * sin(u) + bow,
        -mock + 0.612 * gaze + side * flight * 1.736,
        0.052 * cos(u * 1.03) - side * flight * 0.882,
        'YXZ',
      )
      head.rotation.set(
        -0.173 + 0.066 * cos(2 * u) + 0.167 * turn + 0.346 * terror,
        0.381 * gaze - 0.471 * mock,
        -mock * 0.179 + 0.103 * sin(u) * 0.9,
        'YXZ',
      )
      for (const { shoulder, elbow, palm, d } of arms) {
        const lifted = 0.192 * sin(u * 0.39 + j * d) + 0.177 * d * side
        shoulder.rotation.set(
          -0.807 - lifted - 0.493 * turn + 0.443 * terror,
          -0.073 * d,
          d * (0.582 + 0.111 * cos(u + 2 * d) - 0.376 * terror),
          'YXZ',
        )
        elbow.rotation.set(1.437 + lifted + 0.064 * sin(u) - 0.781 * terror, -0.186 * d, 0.339 * d, 'YXZ')
        palm.rotation.set(
          0.317 + 0.177 * sin(u + d) - 0.434 * terror,
          0.348 * d,
          -d * (0.076 + 0.32 * terror),
          'YXZ',
        )
      }
    }
  }
  scene.userData.haunt = update
  root.traverse((o) => {
    o.castShadow = false
  })
}
