import { grain } from './grain'
import { localGloss } from './gloss'
import * as T from 'three'
import { type Kit, bend, eased, hoop, shaft, turn } from './craft'
import { surfaceFinish } from './lighting'

const pi = Math.PI,
  tau = pi * 2

// Forge the blade from left edge, right edge, and depth at each station.
// Split at the flats so the bevels catch light independently of the fuller.
function forge(k: Kit, p: T.Group, metal: T.Material, stations: number[][], groove = false) {
  const section = groove
    ? [
        [-1, 0],
        [-0.69, 1],
        [-0.21, 0.934],
        [-0.134, 0.522],
        [0.134, 0.522],
        [0.21, 0.934],
        [0.69, 1],
        [1, 0],
      ]
    : [
        [-1, 0],
        [-0.733, 0.953],
        [0.36, 1],
        [0.81, 0.29],
        [1, 0],
      ]
  const pos = [],
    uv = [],
    idx = []
  for (const d of [-1, 1])
    for (let j = 1; j < section.length; j++) {
      for (let i = 0; i < stations.length; i++) {
        const [y, l, r, z] = stations[i]
        const offset = pos.length / 3
        for (const a of [j - 1, j]) {
          const [w, h] = section[a]
          pos.push(T.MathUtils.lerp(l, r, w * 0.5 + 0.5), y, z * h * d)
          uv.push(w * 0.302 + 0.5, y * 1.29)
        }
        if (!i) continue
        if (d > 0) idx.push(offset - 2, offset - 1, offset, offset, offset - 1, offset + 1)
        else idx.push(offset - 1, offset - 2, offset, offset - 1, offset, offset + 1)
      }
    }
  const profile = new T.BufferGeometry()
  profile.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  profile.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  profile.setIndex(idx)
  profile.computeVertexNormals()
  k.mesh(p, profile, metal, 0, 0, 0, 1, 1, 1)
}

// The warning light comes from the centre of the fuller. Keep the flats
// dark enough for objects in the room to travel across the polished metal,
// and let the very thin bevel catch a second glint under the moving blade.
function warning(level: number) {
  return new T.ShaderMaterial({
    uniforms: { highlights: { value: null }, grain: { value: grain }, level: { value: level } },
    vertexShader: `
      varying vec3 ray,n;
      varying vec2 sheet;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        ray=-eye.xyz;
        n=normalMatrix*normal;
        sheet=uv;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:
      localGloss +
      `
      uniform sampler2D grain;
      uniform float level;
      varying vec3 ray,n;
      varying vec2 sheet;
      void main(){
        float x=abs(sheet.x-.5)/.302;
        vec3 N=normalize(n),V=normalize(ray);
        vec3 R=reflect(-V,N);
        mat3 inv=transpose(mat3(viewMatrix));
        vec3 env=nearbyReflection(cameraPosition-inv*ray,inv*R,.169,vec3(.078,.112,.169));
        vec4 flecks=texture2D(grain,sheet*vec2(.437,2.11));
        float folded=.78+.26*flecks.a+.11*sin(418.*sheet.x+flecks.b*5.41);
        float bright=pow(max(.0,dot(R,normalize(vec3(-.576,.626,.527)))),6.);
        float flash=pow(max(.0,1.-abs(-.32+.42*R.y+R.x)),29.);
        float bevel=smoothstep(.674,.696,x);
        float core=1.-smoothstep(.15,.36,x);
        float edge=smoothstep(.913,.99,x);
        vec3 steel=vec3(.583,.769,.879)*(.047+.152*bevel+.307*bright+.511*flash);
        steel+=env*vec3(.672,.81,.86);
        steel*=folded;
        vec3 warn=vec3(.031,.203,.899)*(.136+.48*bevel+core*1.237+.27*bright);
        warn+=vec3(.305,.798,1.76)*(core*core*.69+edge*.737);
        gl_FragColor=vec4(steel+level*warn*(.573+.685*flecks.a),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

export function elvish(k: Kit, p: T.Group, glow = 0) {
  const { mat, group, mesh, orb } = k
  const steel = surfaceFinish(mat(0xcbdbe5, 'metal_plate_02', 0.549), 'wear')
  steel.metalness = 0.798
  steel.roughness = 0.201
  steel.normalScale.setScalar(0.067)
  const light = glow === 2 ? 1 : glow === 1 ? 0.23 : 0
  const silver = mat(0xc2d1d9).clone()
  silver.metalness = 0.875
  silver.roughness = 0.216
  const gold = mat(0xbf8739)
  const hide = mat(0x884c36, 'brown_leather', 1.716)
  const engraving = mat(0x345970).clone()
  engraving.emissive.setHex(0x90eaff)
  engraving.emissiveIntensity = light * 5.31
  const beryl = mat(0x1e9983).clone()
  beryl.roughness = 0.133
  beryl.metalness = 0.302
  const sword = group(p, 0, -0.416, 0)
  forge(
    k,
    sword,
    light ? warning(light) : steel,
    [
      [-0.017, -0.072, 0.072, 0.021],
      [0.074, -0.071, 0.071, 0.02],
      [0.129, -0.058, 0.058, 0.017],
      [0.206, -0.052, 0.052, 0.015],
      [0.497, -0.053, 0.053, 0.014],
      [0.863, -0.061, 0.061, 0.014],
      [0.989, -0.053, 0.053, 0.013],
      [1.117, -0.029, 0.029, 0.009],
      [1.193, -0.009, 0.009, 0.005],
      [1.226, -0.0002, 0.0002, 0.0002],
    ],
    true,
  )
  for (const d of [-1, 1]) {
    bend(
      sword,
      engraving,
      [
        [0, 0.069, 0.013 * d],
        [0, 0.243, 0.009 * d],
        [0, 0.877, 0.008 * d],
        [0, 1.085, 0.006 * d],
      ],
      0.003,
      18,
      5,
    )
    for (const q of [-1, 1]) {
      bend(
        sword,
        gold,
        [
          [0, 0.027, 0.022 * q],
          [d * 0.035, 0.087, 0.02 * q],
          [d * 0.028, 0.144, 0.017 * q],
          [d * 0.011, 0.253, 0.014 * q],
        ],
        0.0034,
        16,
        6,
      )
      for (let i = 0; i < 8; i++) {
        const y = 0.369 + i * 0.054
        const sigil = k.box(sword, engraving, d * 0.007, y, 0.0148 * q, 0.0021, 0.023, 0.0013)
        sigil.rotation.z = d * (i % 3 === 0 ? 0.624 : -0.811)
      }
    }
    // Swept, pierced quillons. The tips double back as leaves.
    bend(
      sword,
      gold,
      [
        [0, 0.016, 0],
        [d * 0.115, 0.011, 0],
        [d * 0.183, -0.044, 0],
        [d * 0.248, -0.056, 0],
        [d * 0.289, 0.002, 0],
      ],
      0.021,
      22,
      10,
    )
    bend(
      sword,
      silver,
      [
        [d * 0.027, -0.042, 0],
        [d * 0.115, -0.031, 0],
        [d * 0.23, 0.014, 0],
        [d * 0.295, 0.018, 0],
      ],
      0.009,
      16,
    )
    bend(
      sword,
      gold,
      [
        [d * 0.142, 0.003, -0.003],
        [d * 0.199, -0.015, 0.007],
        [d * 0.222, -0.032, 0],
        [d * 0.203, -0.053, 0],
      ],
      0.009,
      13,
    )
    mesh(sword, orb, gold, d * 0.284, 0.011, 0, 0.07, 0.049, 0.047)
    mesh(sword, orb, beryl, d * 0.283, 0.011, 0.019, 0.038, 0.028, 0.017)
    for (let j = 0; j < 6; j++)
      mesh(sword, orb, gold, d * (0.073 + 0.012 * j), 0.011 - 0.0022 * j, 0.019, 0.009, 0.009, 0.009)
    const guard = group(sword, 0, -0.004, 0.023 * d)
    guard.rotation.y = d === 1 ? 0 : pi
    mesh(guard, orb, gold, 0, 0, 0, 0.194, 0.134, 0.042)
    const mount = hoop(guard, silver, 0, 0, 0.018, 0.044, 0.006)
    mount.scale.set(1.302, 0.914, 1)
    mesh(guard, new T.IcosahedronGeometry(0.05, 0), beryl, 0, 0, 0.026, 1.006, 0.716, 0.392)
  }
  turn(
    sword,
    hide,
    0,
    0,
    0,
    [
      [0, -0.351],
      [0.041, -0.343],
      [0.037, -0.209],
      [0.042, -0.086],
      [0.056, -0.014],
      [0, 0],
    ],
    28,
  )
  for (let j = 0; j < 6; j++) {
    const pts = Array.from({ length: 35 }, (_, i) => {
      const t = i / 34,
        a = t * tau * 2.1 + (tau * j) / 6
      const r = 0.0415 + 0.006 * Math.cos(t * pi * 1.115)
      return [r * Math.sin(a), -0.065 - 0.263 * t, r * Math.cos(a)]
    })
    bend(sword, j % 3 === 0 ? gold : hide, pts, j % 3 === 0 ? 0.0021 : 0.005, 44, 6)
  }
  turn(
    sword,
    gold,
    0,
    0,
    0,
    [
      [0, -0.482],
      [0.033, -0.454],
      [0.068, -0.439],
      [0.074, -0.399],
      [0.052, -0.376],
      [0.04, -0.349],
      [0, -0.344],
    ],
    12,
  )
  for (const y of [-0.047, -0.064, -0.331, -0.346, -0.358]) {
    hoop(sword, y === -0.064 ? silver : gold, 0, y, 0, y > -0.2 ? 0.051 : 0.044, 0.008, 26).rotation.x =
      pi * 0.5
  }
  for (const d of [-1, 1]) {
    mesh(sword, orb, beryl, 0, -0.414, d * 0.064, 0.066, 0.069, 0.021)
    hoop(sword, silver, 0, -0.414, d * 0.063, 0.036, 0.005, 23)
  }
}

export function stiletto(k: Kit, g: T.Group) {
  const { mat, mesh, orb } = k
  const hide = mat(0x82482f, 'brown_leather')
  const silver = mat(0xbcc8da)
  silver.roughness = 0.182
  silver.metalness = 0.781
  const brass = mat(0xbf8739)
  const niello = mat(0x1f2225)
  turn(
    g,
    hide,
    0,
    0,
    0,
    [
      [0, -0.124],
      [0.023, -0.116],
      [0.018, -0.068],
      [0.023, 0.04],
      [0.019, 0.092],
      [0, 0.12],
    ],
    22,
  )
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    shaft(
      k,
      g,
      i % 2 ? brass : niello,
      [0.022 * Math.cos(a), -0.109, 0.021 * Math.sin(a)],
      [0.022 * Math.cos(a), 0.107, 0.022 * Math.sin(a)],
      0.004,
    )
  }
  turn(
    g,
    brass,
    0,
    0,
    0,
    [
      [0, -0.148],
      [0.027, -0.128],
      [0.029, -0.104],
      [0.022, -0.101],
      [0, -0.093],
    ],
    10,
  )
  for (const y of [-0.102, -0.089, 0.071, 0.086, 0.096])
    hoop(g, brass, 0, y, 0, 0.023, 0.003, 24).rotation.x = pi * 0.5
  bend(
    g,
    brass,
    [
      [-0.087, 0.137, 0],
      [-0.052, 0.109, 0],
      [0, 0.11, 0],
      [0.052, 0.108, 0],
      [0.092, 0.085, 0],
    ],
    0.011,
  )
  for (const d of [-1, 1]) mesh(g, orb, silver, d * 0.086, 0.112 - d * 0.026, 0, 0.026, 0.032, 0.033)
  turn(
    g,
    brass,
    0,
    0,
    0,
    [
      [0.021, 0.097],
      [0.033, 0.112],
      [0.026, 0.137],
      [0.016, 0.141],
    ],
    8,
  )
  const blade = turn(
    g,
    silver,
    0,
    0,
    0,
    [
      [0.024, 0.128],
      [0.022, 0.153],
      [0.016, 0.292],
      [0.012, 0.369],
      [0, 0.51],
    ],
    4,
  )
  blade.material = silver.clone()
  ;(blade.material as T.MeshStandardMaterial).flatShading = true
  for (const d of [-1, 1])
    bend(
      g,
      niello,
      [
        [d * 0.011, 0.151, 0.012],
        [d * 0.006, 0.249, 0.011],
        [0, 0.432, 0.006],
      ],
      0.0014,
    )
}

export function knife(k: Kit, g: T.Group, old: boolean) {
  const { mat, mesh, cyl, box } = k
  const metal = surfaceFinish(
    mat(old ? 0xab734c : 0xe4e7de, old ? 'rust_coarse_01' : 'metal_plate_02', 0.578),
    'wear',
  )
  metal.metalness = old ? 0.46 : 0.807
  metal.normalScale.setScalar(old ? 0.421 : 0.061)
  metal.roughness = old ? 0.582 : 0.217
  const dark = mat(old ? 0x3d2a19 : 0x41342b, 'dark_wood')
  const rivets = mat(old ? 0x776e4b : 0xbf8739)
  box(g, metal, 0, -0.112, 0, 0.058, 0.271, 0.022)
  const rows = old
    ? [
        [-0.018, -0.036, 0.041, 0.012],
        [0.027, -0.036, 0.041, 0.012],
        [0.072, -0.028, 0.042, 0.011],
        [0.094, -0.029, 0.046, 0.011],
        [0.103, -0.028, 0.034, 0.012],
        [0.117, -0.028, 0.041, 0.01],
        [0.134, -0.028, 0.034, 0.01],
        [0.145, -0.028, 0.046, 0.012],
        [0.232, -0.025, 0.036, 0.009],
        [0.263, -0.019, 0.021, 0.008],
        [0.278, -0.019, 0.026, 0.008],
        [0.321, -0.018, 0.009, 0.008],
        [0.397, -0.018, -0.016, 0.0006],
      ]
    : [
        [-0.012, -0.04, 0.024, 0.014],
        [0.031, -0.041, 0.027, 0.014],
        [0.042, -0.034, 0.051, 0.014],
        [0.058, -0.034, 0.061, 0.013],
        [0.134, -0.035, 0.056, 0.012],
        [0.176, -0.036, 0.044, 0.011],
        [0.279, -0.041, 0.02, 0.009],
        [0.342, -0.046, -0.009, 0.008],
        [0.398, -0.049, -0.048, 0.0002],
      ]
  forge(k, g, metal, rows)
  for (const d of [-1, 1]) {
    eased(g, dark, 0, -0.132, 0.019 * d, 0.066, 0.232, 0.021, 0.009)
    for (const y of [-0.21, -0.118, -0.037])
      mesh(g, cyl, rivets, 0, y, d * 0.029, 0.015, 0.008, 0.015).rotation.x = pi * 0.5
    if (!old) {
      for (let j = 0; j < 6; j++)
        box(g, metal, -0.034, 0.079 + j * 0.015, d * 0.003, 0.008, 0.005, 0.009).rotation.z = 0.442
      bend(
        g,
        rivets,
        [
          [-0.029, -0.022, d * 0.026],
          [-0.02, -0.114, d * 0.025],
          [-0.031, -0.21, d * 0.026],
        ],
        0.0023,
      )
    }
  }
  eased(g, rivets, 0, -0.004, 0, 0.139, 0.021, 0.057, 0.007)
  eased(g, rivets, 0, -0.247, 0, 0.074, 0.022, 0.066, 0.007)
  hoop(g, metal, 0, -0.272, 0, 0.021, 0.004)
}
