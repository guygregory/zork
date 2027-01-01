import * as T from 'three'
import { localGloss } from './gloss'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { type Kit, bend, hoop, turn } from './craft'

const pi = Math.PI,
  tau = 2 * pi
const vertex = `
  varying vec3 place,facet,ray;
  void main(){
    vec3 origin=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    ray=position-origin;
    place=position;
    facet=normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

// Trace reflections inside the actual cut. Plane offsets, outward normals and
// the vertex shader all use the stone's local space, even in the rotating
// inventory viewer. The panorama is the same bake used by wet floors.
const fragment =
  localGloss +
  `
  uniform mat4 modelMatrix;
  uniform vec4 cuts[N];
  uniform vec3 absorption;
  uniform float ior,dispersion,hasTransport;
  uniform sampler2D transport;
  varying vec3 place,facet,ray;
  vec3 illumination(vec3 dir){
    vec3 v=normalize(mat3(modelMatrix)*dir);
    vec2 uv=vec2(atan(v.x,-v.z)/6.2831853,asin(clamp(v.y,-1.,1.))/3.141593)+.5;
    uv=clamp(uv,.006,.994);
    vec3 room=textureLod(transport,vec2(uv.x,(616.+uv.y*84.)/float(textureSize(transport,0).y)),0.).rgb;
    vec3 l=room*room*8.*hasTransport;
    if(hasTransport>.5)l=nearbyReflection((modelMatrix*vec4(place,1.)).xyz,v,.0,l);
    // A warm key, cold rim and small white catchlights. Also supplies
    // reflected highlights when inventory is lit by its own studio lights.
    float a=clamp(dot(v,vec3(-.409,.751,.518)),0.,1.);
    float b=clamp(dot(v,vec3(.601,.572,-.558)),0.,1.);
    float c=clamp(dot(v,vec3(-.85,-.426,-.311)),0.,1.);
    vec3 tint=vec3(1.,.799,.556)*pow(a,25.)*6.316+
       vec3(.412,.691,1.)*pow(b,14.)*5.59+vec3(.799,.938,1.)*pow(c,19.)*1.937;
    tint+=vec3(.62,.823,.971)*smoothstep(.241,.63,v.y)*.567;
    tint+=vec3(.934,.951,.998)*smoothstep(.951,.987,abs(sin(13.*v.x+3.131*v.z)))*.477;
    return l*1.237+tint*(1.-.263*hasTransport)+vec3(.036,.048,.065);
  }
  vec3 through(vec3 d,vec3 n,float index){
    vec3 stepDir=refract(d,n,1./index);
    vec3 p=place;
    float distanceInStone=0.;
    vec3 result=vec3(0.);
    float weight=1.;
    for(int i=0;i<5;i++){
      float nearest=100.;
      vec3 outward=vec3(0.,1.,0.);
      for(int j=0;j<N;j++){
        vec4 plane=cuts[j];
        float facing=dot(stepDir,plane.xyz);
        if(facing<.0001)continue;
        float lengthToPlane=(plane.w-dot(p,plane.xyz))/facing;
        if(lengthToPlane>0.00005&&lengthToPlane<nearest){
          nearest=lengthToPlane;
          outward=plane.xyz;
        }
      }
      if(nearest>20.)break;
      p+=stepDir*nearest;
      distanceInStone+=nearest;
      vec3 escape=refract(stepDir,-outward,index);
      if(dot(escape,escape)>.01){
        float f=pow((index-1.)/(index+1.),2.);
        float reflected=mix(f,1.,pow(1.-clamp(dot(escape,outward),0.,1.),5.));
        result+=weight*(1.-reflected)*illumination(escape)*exp(-distanceInStone*absorption);
        weight*=reflected;
        if(weight<.085)break;
      }
      stepDir=reflect(stepDir,outward);
    }
    return result+weight*illumination(stepDir)*exp(-distanceInStone*absorption)*.28;
  }
  void main(){
    vec3 n=normalize(facet),d=normalize(ray);
    float f0=pow((ior-1.)/(ior+1.),2.);
    float f=mix(f0,1.,pow(1.-clamp(dot(-d,n),0.,1.),5.));
    vec3 outside=illumination(reflect(d,n));
    vec3 inside=through(d,n,ior);
    if(dispersion>.001){
      inside.r=through(d,n,ior-dispersion*.51).r;
      inside.b=through(d,n,ior+dispersion*.49).b;
    }
    gl_FragColor=vec4(mix(inside,outside,f),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
function cut(emerald: boolean) {
  const vertices: T.Vector3[] = []
  const ring = (points: number, r: number, y: number, shift = 0) => {
    for (let i = 0; i < points; i++) {
      const a = ((i + shift) * tau) / points
      vertices.push(new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
    }
  }
  if (emerald) {
    for (const [r, y] of [
      [0.326, -0.57],
      [0.709, -0.341],
      [0.921, -0.132],
      [1, 0.017],
      [1, 0.058],
      [0.918, 0.157],
      [0.76, 0.243],
      [0.619, 0.288],
    ]) {
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          vertices.push(
            new T.Vector3(x * r, y, 0.388 * z * r),
            new T.Vector3(0.799 * x * r, y, 0.589 * z * r),
          )
        }
    }
  } else {
    vertices.push(new T.Vector3(0, -0.858, 0))
    ring(8, 0.797, -0.186, 0.5)
    ring(16, 1, 0)
    ring(16, 1, 0.027)
    ring(8, 0.818, 0.211, 0.5)
    ring(8, 0.573, 0.342)
  }
  return facets(vertices)
}

function facets(vertices: T.Vector3[]) {
  const geo = new ConvexGeometry(vertices)
  const normals = geo.getAttribute('normal'),
    points = geo.getAttribute('position')
  const cuts: T.Vector4[] = []
  for (let i = 0; i < points.count; i += 3) {
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    const v = new T.Vector3().fromBufferAttribute(points, i)
    const plane = new T.Vector4(...n.toArray(), n.dot(v))
    if (cuts.every((f) => f.dot(plane) - f.w * plane.w < 0.999999)) cuts.push(plane)
  }
  return { geo, cuts }
}

export function stone(k: Kit, p: T.Group, emerald: boolean) {
  const { geo, cuts } = cut(emerald)
  const m = new T.ShaderMaterial({
    defines: { N: cuts.length },
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      cuts: { value: cuts },
      ior: { value: emerald ? 1.59 : 2.417 },
      dispersion: { value: emerald ? 0.009 : 0.044 },
      absorption: { value: emerald ? new T.Vector3(2.91, 0.29, 1.242) : new T.Vector3(0.112, 0.068, 0.029) },
      transport: { value: null },
      highlights: { value: null },
      hasTransport: { value: 0 },
    },
  })
  m.userData.panorama = true
  const r = emerald ? 0.174 : 0.234
  const center = k.mesh(p, geo, m, 0, 0, 0, r, r, r)
  center.rotation.set(emerald ? 0.28 : 0.681, -0.427, emerald ? 0.044 : 0.13)
  center.updateMatrix()
  const floor = new T.Vector3()
  let ymin = 0
  for (let i = 0; i < geo.attributes.position.count; i++)
    ymin = Math.min(ymin, floor.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(center.matrix).y)
  center.position.y = -ymin
}

export function bracelet(k: Kit, p: T.Group) {
  const { mat, mesh, orb, group } = k
  const gold = mat(0xbf8739),
    silver = mat(0xd0b389)
  silver.metalness = 0.641
  silver.roughness = 0.26
  const blue = mat(0x224de9).clone()
  blue.roughness = 0.131
  blue.metalness = 0.419
  blue.flatShading = true
  blue.emissive.setHex(0x061a72)
  const stone = new T.IcosahedronGeometry(1, 0)
  const mount = group(p, 0, 0.071, 0)
  for (const y of [-0.039, 0.039]) hoop(mount, gold, 0, y, 0, 0.169, 0.009, 43).rotation.x = pi * 0.5
  turn(
    mount,
    gold,
    0,
    0,
    0,
    [
      [0.146, -0.036],
      [0.165, -0.036],
      [0.173, -0.019],
      [0.178, 0.014],
      [0.167, 0.041],
      [0.144, 0.041],
      [0.143, 0.034],
      [0.146, -0.036],
    ],
    41,
  )
  const s = group(mount, 0, 0, 0)
  const n = 13
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    const g = group(s, Math.sin(a) * 0.178, 0, Math.cos(a) * 0.178)
    g.rotation.y = a
    mesh(g, stone, blue, 0, 0.004, 0.014, 0.033, 0.038, 0.027).rotation.z = 0.198 * i
    hoop(g, silver, 0, 0.003, 0.014, 0.033, 0.0051, 12)
    for (const d of [-1, 1]) {
      const jewel = mesh(g, stone, blue, 0, 0.047 * d, 0, 0.023, 0.026, 0.023)
      jewel.rotation.x = 0.593 * d
      for (const h of [-1, 1]) mesh(g, orb, gold, d * 0.029, 0.026 * h, 0.019, 0.009, 0.019, 0.013)
      bend(
        g,
        gold,
        [
          [d * 0.034, 0.031, 0.011],
          [d * 0.043, 0.01, 0.007],
          [d * 0.037, -0.01, 0.011],
          [d * 0.043, -0.036, 0.002],
        ],
        0.0039,
        9,
        5,
      )
    }
  }
}

export function scarab(k: Kit, p: T.Group) {
  const { mesh, orb, group, mat } = k
  const gold = mat(0xbf8739)
  const enamel = (color: number) => {
    const m = mat(color, 'marble_01').clone()
    m.normalScale.setScalar(0.154)
    m.metalness = 0.238
    m.roughness = 0.192
    return m
  }
  const jade = enamel(0x0e927b),
    lapis = enamel(0x104696),
    ruby = enamel(0x9b2207)
  const scale = group(p)
  scale.rotation.y = -0.366
  mesh(scale, orb, gold, 0, 0.056, -0.009, 0.249, 0.092, 0.354)
  mesh(scale, orb, gold, 0, 0.08, 0.153, 0.157, 0.113, 0.127)
  mesh(scale, orb, lapis, 0, 0.088, 0.165, 0.14, 0.106, 0.113)
  mesh(scale, orb, gold, 0, 0.111, 0.071, 0.246, 0.127, 0.1)
  mesh(scale, orb, jade, 0, 0.119, 0.07, 0.226, 0.113, 0.089)
  for (const d of [-1, 1]) {
    const wing = group(scale, d * 0.049, 0.09, -0.054)
    wing.rotation.y = -d * 0.138
    mesh(wing, orb, gold, 0, 0, 0, 0.143, 0.143, 0.266)
    mesh(wing, orb, jade, d * 0.004, 0.011, 0, 0.138, 0.142, 0.247)
    for (let j = 0; j < 4; j++) {
      const x = d * (0.012 + 0.013 * j)
      const h = 0.08 - x * x * 9.33
      bend(
        wing,
        gold,
        [
          [x * 0.462, 0.029, -0.113],
          [x * 0.763, h - 0.011, -0.078],
          [x, h, 0.002],
          [x * 0.696, 0.041, 0.092],
        ],
        0.0023,
        11,
        5,
      )
    }
    for (let j = -1; j <= 1; j++) {
      const points = [
        [d * 0.087, 0.061, j * 0.092],
        [d * 0.152, 0.079, j * 0.123],
        [d * 0.171, 0.016, j * 0.162],
        [d * 0.124, 0.01, j * 0.193],
      ]
      bend(scale, gold, points, 0.009, 11)
      mesh(scale, orb, lapis, d * 0.146, 0.078, j * 0.124, 0.037, 0.034, 0.046)
    }
    mesh(scale, orb, gold, d * 0.052, 0.113, 0.173, 0.052, 0.039, 0.043)
    mesh(scale, orb, ruby, d * 0.054, 0.122, 0.179, 0.038, 0.034, 0.033)
    bend(
      scale,
      gold,
      [
        [0.029 * d, 0.086, 0.185],
        [0.073 * d, 0.081, 0.23],
        [0.033 * d, 0.099, 0.234],
      ],
      0.005,
    )
    for (let j = 0; j < 6; j++) {
      const a = (pi * j) / 6
      mesh(
        scale,
        orb,
        j % 2 ? lapis : ruby,
        0.112 * d * Math.sin(a),
        0.094,
        0.154 * Math.cos(a),
        0.031,
        0.038,
        0.029,
      )
    }
  }
  bend(
    scale,
    gold,
    [
      [0, 0.089, -0.185],
      [0, 0.129, -0.147],
      [0, 0.167, -0.046],
      [0, 0.169, 0.064],
    ],
    0.005,
  )
  const inset = hoop(scale, gold, 0, 0.178, 0.072, 0.029, 0.006)
  inset.rotation.x = pi * 0.5
  mesh(scale, new T.IcosahedronGeometry(0.027, 0), lapis, 0, 0.18, 0.073, 1, 0.67, 1)
}

// Poseidon's trident. Fit long octagonal cuts to the haft, counterweight
// and three points. Work in metres, with the same optical path as a gem.
function crystal(k: Kit, parent: T.Group, x: number, y: number, profile: number[][]) {
  const points = []
  for (const [r, h] of profile) {
    if (!r) points.push(new T.Vector3(0, h, 0))
    else
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * tau) / 8
        points.push(new T.Vector3(r * Math.cos(a), h, r * Math.sin(a)))
      }
  }
  const { geo, cuts } = facets(points)
  const m = new T.ShaderMaterial({
    defines: { N: cuts.length },
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      cuts: { value: cuts },
      ior: { value: 1.578 },
      dispersion: { value: 0.018 },
      absorption: { value: new T.Vector3(21.473, 3.187, 4.718) },
      transport: { value: null },
      highlights: { value: null },
      hasTransport: { value: 0 },
    },
  })
  m.userData.panorama = true
  k.mesh(parent, geo, m, x, y, 0, 1, 1, 1)
}

export function trident(k: Kit, p: T.Group) {
  const { mat, mesh, orb } = k
  const gold = mat(0xbf8739)
  const verdigris = mat(0x286663, 'metal_plate_02', 0.419).clone()
  verdigris.roughness = 0.27
  verdigris.normalScale.setScalar(0.113)
  verdigris.metalness = 0.42
  const pearl = mat(0xc1ffef).clone()
  pearl.roughness = 0.176
  pearl.metalness = 0.253
  pearl.emissive.setHex(0x103e47)
  const band = (x: number, y: number, r: number, h: number) => {
    turn(
      p,
      verdigris,
      x,
      y,
      0,
      [
        [r * 0.67, -h],
        [r * 0.87, -h],
        [r, -h * 0.71],
        [r, h * 0.65],
        [r * 0.9, h],
        [r * 0.77, h],
      ],
      24,
    )
    for (const d of [-1, 1]) hoop(p, gold, x, y + h * 0.725 * d, 0, r, 0.0048, 25).rotation.x = pi * 0.5
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10
      mesh(p, orb, gold, x + r * Math.cos(a), y, r * Math.sin(a), 0.012, 0.016, 0.012)
    }
  }
  crystal(k, p, 0, 0, [
    [0, 0],
    [0.046, 0.057],
    [0.043, 0.099],
    [0.026, 0.137],
  ])
  crystal(k, p, 0, 0.1, [
    [0.029, 0],
    [0.029, 0.963],
  ])
  band(0, 0.124, 0.039, 0.031)
  band(0, 0.374, 0.033, 0.018)
  band(0, 0.967, 0.036, 0.021)
  // Spiral ferrules, a shell-shaped boss and curling wave motifs.
  for (const d of [-1, 1]) {
    const spiral = (phase: number) =>
      Array.from({ length: 39 }, (_, i) => {
        const a = phase + (tau * 1.33 * i) / 38
        return [0.029 * Math.cos(a), 0.15 + (0.219 * i) / 38, 0.029 * Math.sin(a)]
      })
    bend(p, gold, spiral(d * pi * 0.5), 0.0037, 48, 6)
    bend(
      p,
      gold,
      [
        [0.009 * d, 1.033, 0],
        [0.127 * d, 1.082, 0],
        [0.203 * d, 1.17, 0],
        [0.206 * d, 1.328, 0],
      ],
      0.022,
      22,
      10,
    )
    bend(
      p,
      verdigris,
      [
        [0.036 * d, 1.027, 0],
        [0.151 * d, 1.077, 0],
        [0.211 * d, 1.17, 0],
        [0.214 * d, 1.324, 0],
      ],
      0.017,
      22,
      9,
    )
    bend(
      p,
      gold,
      [
        [0.196 * d, 1.173, 0],
        [0.16 * d, 1.129, 0],
        [0.113 * d, 1.137, 0],
        [0.108 * d, 1.181, 0],
        [0.139 * d, 1.193, 0],
        [0.149 * d, 1.173, 0],
      ],
      0.0083,
      28,
      8,
    )
    mesh(p, orb, pearl, 0.143 * d, 1.164, 0, 0.029, 0.027, 0.026)
    band(0.207 * d, 1.32, 0.032, 0.03)
    crystal(k, p, 0.207 * d, 1.327, [
      [0.025, 0],
      [0.043, 0.053],
      [0.044, 0.085],
      [0, 0.24],
    ])
    for (let j = 0; j < 4; j++) {
      const u = (j + 0.35) / 4
      bend(
        p,
        gold,
        [
          [0.026 * d, 1.036, 0],
          [0.04 * d, 1.049, 0.052 * u],
          [0.052 * d, 1.107, 0.037 * u],
        ],
        0.0049,
        11,
        6,
      )
    }
  }
  band(0, 1.063, 0.061, 0.055)
  crystal(k, p, 0, 1.101, [
    [0.046, 0],
    [0.058, 0.07],
    [0.048, 0.181],
    [0, 0.516],
  ])
  for (const z of [-1, 1]) {
    hoop(p, gold, 0, 1.066, 0.061 * z, 0.04, 0.009)
    mesh(p, orb, pearl, 0, 1.066, 0.061 * z, 0.068, 0.068, 0.044)
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.298
      const fin = mesh(
        p,
        orb,
        gold,
        0.071 * Math.sin(a),
        1.067 + 0.066 * Math.cos(a),
        0.049 * z,
        0.015,
        0.063,
        0.013,
      )
      fin.rotation.z = -a
    }
  }
}
