import * as T from 'three'
import { localGloss } from './gloss'
import { flame, coals } from './combustion'
import { grain } from './grain'
import { bend, hoop, turn } from './craft'

const pi = Math.PI
const space = `
  varying vec3 p,n,ray;
  void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    p=position;
    ray=-v.xyz;
    n=normalMatrix*normal;
    gl_Position=projectionMatrix*v;
  }`
const finish = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// The lantern is usually the closest reflecting surface in the picture.
// Transform the glint back from eye space so windows travel across the brass
// and glass as we turn. The wick stays with its housing.
const surrounding =
  localGloss +
  `
  vec3 sheen(vec3 eyeRay,vec3 reflected,float rough){
    mat3 toWorld=transpose(mat3(viewMatrix));
    return nearbyReflection(cameraPosition-toWorld*eyeRay,toWorld*reflected,rough,vec3(0.));
  }`

// Metals at arm's length need the reflection of the wick and the dark side
// of the housing. The player's own spot light is inside this model.
function brass(lit: boolean, wood = false, spent = false) {
  return new T.ShaderMaterial({
    uniforms: {
      grain: { value: grain },
      highlights: { value: null },
      lit: { value: lit ? 1 : 0 },
      wood: { value: wood ? 1 : 0 },
      spent: { value: spent ? 1 : 0 },
    },
    vertexShader: space,
    fragmentShader:
      surrounding +
      `
    varying vec3 p,n,ray;
    uniform sampler2D grain;
    uniform float lit,wood,spent;
    void main(){
      vec3 V=normalize(ray),N=normalize(n);
      vec2 uv=vec2(atan(p.z,p.x)*.15915,p.y*2.94);
      vec4 spots=texture2D(grain,uv);
      vec3 R=reflect(-V,N);
      float polish=pow(max(0.,1.-abs(dot(N,V))),3.);
      float rake=.57+.43*sin(uv.y*417.+spots.a*4.);
      float key=max(0.,dot(N,normalize(vec3(-.86,.64,.28))));
      float stained=smoothstep(.21,.63,.59*spots.b+.31*spots.g+.1*rake);
      vec3 alloy=mix(vec3(.13,.106,.074),vec3(.758,.386,.115),stained);
      float env=.022+.205*key*key+.096*smoothstep(.0,.86,R.y);
      float glint=pow(max(.0,dot(R,normalize(vec3(-.71,.39,.57)))),53.);
      glint+=.51*pow(max(.0,dot(R,normalize(vec3(.17,-.85,.48)))),15.);
      float bar=(1.-smoothstep(.007,.065,abs(R.x+.43+.275*R.y)));
      float wear=.31+.69*spots.a;
      float bounce=exp(-abs(p.y-.087)*12.)*(.36+.64*abs(N.y));
      vec3 c=alloy*(env+wear*(glint*3.4+.726*bar)+.19*polish);
      c+=vec3(1.,.406,.091)*bounce*lit*(.147+.97*glint+.51*polish);
      c+=vec3(.075,.119,.19)*pow(max(.0,R.x),8.);
      c*=.631+spots.r*.33+.19*rake;
      c=mix(c,vec3(.23,.301,.254)*c*spots.b+.032*spots.r,spent);
      if(wood<.5)c+=sheen(ray,R,.214+.167*(1.-stained))*alloy*(.66+.23*polish)*(1.-.81*spent);
      if(wood>.5){
        vec3 rib=texture2D(grain,uv*vec2(6.,.94)).rgb;
        float rings=.72+.28*sin(uv.x*198.+rib.g*4.+sin(164.*p.y)*.48);
        float heated=max(.0,p.y+.222);
        float shadow=smoothstep(-.064,-.041,p.y);
        vec3 ivory=vec3(.715,.53,.314)*(.154+key*.724+.97*heated)*(.511+.36*rings+.37*rib.g);
        c=ivory*(1.-.626*shadow)+.077*c+vec3(.75,.294,.069)*heated*heated*4.;
      }
      gl_FragColor=vec4(c,1.);` +
      finish,
  })
}

// A frosted bulb inside a partially silvered, clear chimney, a knurled fuel
// cap, rolled edges and a pair of guards. Common model for room and inventory.
export function brassLamp(parent: T.Group, on: boolean, spent = false, broken = false, bail = parent) {
  const metal = brass(on, false, spent)
  const dark = new T.MeshBasicMaterial({ color: 0x271810 })
  const glass = new T.ShaderMaterial({
    uniforms: { grain: { value: grain }, highlights: { value: null }, power: { value: on ? 1 : 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: space,
    fragmentShader:
      surrounding +
      `
      varying vec3 p,n,ray;
      uniform sampler2D grain;
      uniform float power;
      void main(){
        vec3 V=normalize(ray),N=normalize(n);
        float angle=1.-abs(dot(N,V));
        float fresnel=.09+pow(angle,2.)*.82;
        vec3 R=reflect(-V,N);
        vec2 uv=vec2(atan(p.z,p.x)*.15915,p.y*3.2);
        vec4 noise=texture2D(grain,uv);
        float soot=smoothstep(.089,.147,p.y+.022*(noise.b-.5));
        float white=pow(max(.0,dot(R,normalize(vec3(-.91,.36,.61)))),8.);
        float stripe=1.-smoothstep(.001,.054,abs(R.x+.57+R.y*.47));
        vec3 c=vec3(.201,.168,.107)*noise.g+vec3(.643,.79,1.)*(white+.81*stripe+.29*fresnel);
        c+=power*vec3(.91,.32,.053)*(.27+noise.b)*(1.-soot)*exp(-abs(p.y-.083)*16.);
        c+=sheen(ray,R,.119+soot*.15)*(.51+fresnel*.77);
        c*=1.-soot*.63;
        gl_FragColor=vec4(c,clamp(.059+fresnel+.25*white+.67*stripe+.21*soot+.16*noise.r,0.,.94));` +
      finish,
  })
  const bulb = on
    ? new T.ShaderMaterial({
        vertexShader: space,
        fragmentShader:
          `
      varying vec3 p,n,ray;
      void main(){
        float a=abs(dot(normalize(n),normalize(ray)));
        float vertical=(1.-smoothstep(.011,.053,abs(p.y-.081)));
        float filament=exp(-140.*abs(p.y-.082));
        vec3 color=vec3(.39,.064,.009)+vec3(2.33,1.035,.179)*vertical*(.26+.74*a);
        color+=vec3(4.3,2.99,1.02)*(filament+.437*a*a*a*vertical);
        gl_FragColor=vec4(color,1.);` + finish,
      })
    : new T.MeshBasicMaterial({ color: spent ? 0x423930 : 0x958873 })

  turn(
    parent,
    metal,
    0,
    0,
    0,
    [
      [0, -0.018],
      [0.066, -0.018],
      [0.07, -0.016],
      [0.072, -0.013],
      [0.072, -0.009],
      [0.066, -0.006],
      [0.064, -0.005],
      [0.061, 0.01],
      [0.058, 0.013],
      [0.061, 0.016],
      [0.065, 0.017],
      [0.064, 0.021],
      [0.055, 0.024],
      [0.052, 0.029],
      [0, 0.029],
    ],
    48,
  )
  turn(
    parent,
    metal,
    0,
    0,
    0,
    [
      [0, 0.139],
      [0.061, 0.139],
      [0.071, 0.142],
      [0.071, 0.146],
      [0.05, 0.15],
      [0.046, 0.163],
      [0.038, 0.167],
      [0.037, 0.184],
      [0.045, 0.185],
      [0.042, 0.191],
      [0.027, 0.195],
      [0.021, 0.2],
      [0, 0.2],
    ],
    48,
  )
  turn(parent, dark, 0, 0, 0, [
    [0, 0.024],
    [0.041, 0.024],
    [0.036, 0.034],
    [0.024, 0.036],
    [0.017, 0.055],
    [0, 0.055],
  ])
  turn(parent, metal, 0, 0, 0, [
    [0.009, 0.031],
    [0.034, 0.033],
    [0.032, 0.04],
    [0.019, 0.043],
    [0.021, 0.049],
    [0.017, 0.055],
    [0, 0.055],
  ])
  turn(
    parent,
    bulb,
    0,
    0,
    0,
    [
      [0, 0.048],
      [0.013, 0.05],
      [0.02, 0.052],
      [0.029, 0.062],
      [0.032, 0.079],
      [0.028, 0.1],
      [0.02, 0.114],
      [0.009, 0.122],
      [0, 0.124],
    ],
    40,
  )
  const globe = turn(
    parent,
    glass,
    0,
    0,
    0,
    [
      [0.054, 0.024],
      [0.056, 0.03],
      [0.054, 0.036],
      [0.048, 0.054],
      [0.046, 0.092],
      [0.047, 0.118],
      [0.05, 0.13],
      [0.054, 0.139],
    ],
    52,
  )
  if (broken) {
    const p = globe.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (p.getZ(i) > 0.009 && p.getY(i) > 0.044)
        p.setY(i, 0.036 + 0.022 * (0.5 + 0.5 * Math.sin(737 * p.getX(i))))
    }
    globe.geometry.computeVertexNormals()
  }
  globe.castShadow = false
  for (const [y, r, t] of [
    [-0.004, 0.064, 0.001],
    [0.01, 0.061, 0.0014],
    [0.024, 0.055, 0.0018],
    [0.035, 0.035, 0.0019],
    [0.137, 0.056, 0.002],
    [0.171, 0.038, 0.0028],
    [0.182, 0.038, 0.0016],
  ]) {
    hoop(parent, dark, 0, y, 0, r, t, 40).rotation.x = pi * 0.5
  }
  bend(
    bail,
    metal,
    [
      [-0.063, 0.15, 0],
      [-0.07, 0.215, 0],
      [-0.043, 0.251, 0],
      [0, 0.26, 0],
      [0.043, 0.251, 0],
      [0.07, 0.215, 0],
      [0.063, 0.15, 0],
    ],
    0.0039,
    28,
    9,
  )
  bend(
    bail,
    dark,
    [
      [-0.032, 0.256, 0],
      [0, 0.26, 0],
      [0.032, 0.256, 0],
    ],
    0.0068,
  )
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3,
      x = Math.sin(a),
      z = Math.cos(a)
    bend(
      parent,
      metal,
      [
        [0.06 * x, 0.022, 0.06 * z],
        [0.057 * x, 0.079, 0.057 * z],
        [0.06 * x, 0.142, 0.06 * z],
      ],
      0.0022,
    )
    for (const y of [0.023, 0.139])
      turn(
        parent,
        metal,
        0.058 * x,
        y,
        0.058 * z,
        [
          [0.001, -0.005],
          [0.005, -0.003],
          [0.005, 0.003],
          [0.001, 0.005],
        ],
        10,
      )
  }
  for (const y of [0.051, 0.111]) hoop(parent, metal, 0, y, 0, 0.0575, 0.0013, 44).rotation.x = pi * 0.5
  for (let i = 0; i < 16; i++) {
    const angle = (i * pi) / 8
    const vent = new T.Mesh(new T.BoxGeometry(0.007, 0.01, 0.002), dark)
    vent.position.set(Math.sin(angle) * 0.037, 0.176, Math.cos(angle) * 0.037)
    vent.rotation.y = angle
    parent.add(vent)
  }
  for (const d of [-1, 1])
    turn(
      parent,
      metal,
      0.063 * d,
      0.15,
      0,
      [
        [0.009, -0.007],
        [0.01, 0.006],
        [0.006, 0.009],
        [0, 0.009],
      ],
      14,
    ).rotation.z = -d * pi * 0.5
  turn(
    parent,
    metal,
    0.014,
    0.002,
    0.066,
    [
      [0.009, -0.009],
      [0.008, 0.005],
      [0.012, 0.006],
      [0.012, 0.011],
      [0.01, 0.014],
      [0, 0.014],
    ],
    16,
  ).rotation.x = pi * 0.5
}

export function handLight(parent: T.Group, torch: boolean) {
  if (torch) {
    const metal = brass(true)
    turn(
      parent,
      brass(true, true),
      0,
      0,
      0,
      [
        [0, -0.25],
        [0.022, -0.25],
        [0.025, -0.244],
        [0.023, -0.231],
        [0.02, -0.212],
        [0.018, -0.164],
        [0.019, -0.119],
        [0.021, -0.055],
        [0.023, -0.031],
        [0, -0.03],
      ],
      28,
    )
    for (const y of [-0.234, -0.172, -0.071, -0.062])
      hoop(parent, metal, 0, y, 0, y < -0.2 ? 0.023 : y < -0.1 ? 0.019 : 0.021, 0.0021).rotation.x = pi * 0.5
    turn(
      parent,
      metal,
      0,
      0,
      0,
      [
        [0.014, -0.056],
        [0.024, -0.049],
        [0.024, -0.021],
        [0.032, -0.012],
        [0.032, -0.003],
        [0.026, 0.006],
        [0.032, 0.018],
        [0.04, 0.046],
        [0.04, 0.058],
        [0.035, 0.063],
        [0, 0.06],
      ],
      12,
    )
    for (const y of [-0.042, -0.016, 0.031, 0.047])
      hoop(parent, metal, 0, y, 0, y < 0 ? 0.024 : 0.037, 0.002).rotation.x = pi * 0.5
    coals(parent)
    flame(parent, 0, 0.062, 0, 0.243, 0.266)
  } else {
    // The two altar tapers burn down to different heights. Light leaks
    // through the translucent rim and the thicker runs of wax below it.
    const cotton = new T.MeshBasicMaterial({ color: 0x321b0e })
    const wax = new T.ShaderMaterial({
      uniforms: { grain: { value: grain } },
      vertexShader: space,
      fragmentShader:
        `varying vec3 p,n,ray;
        uniform sampler2D grain;
        void main(){
          vec3 N=normalize(n);
          float warm=exp(-abs(p.y)*22.);
          float high=pow(max(0.,dot(reflect(-normalize(ray),N),normalize(vec3(-.41,.82,.34)))),8.);
          float mottled=texture2D(grain,p.xy*22.).g;
          vec3 c=vec3(.73,.574,.331)*(.142+.116*mottled+.147*high-.146*N.x);
          c+=vec3(1.,.412,.071)*warm*(.878+.742*warm);
          gl_FragColor=vec4(c,1.);` + finish,
    })
    for (const d of [-1, 1]) {
      const x = 0.011 * d,
        top = 0.046 + 0.018 * d
      turn(
        parent,
        wax,
        x,
        top,
        0,
        [
          [0, -0.221 - top],
          [0.011, -0.221 - top],
          [0.011, 0.001],
          [0.008, 0.002],
          [0.005, -0.003],
          [0, -0.004],
        ],
        23,
      )
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047 + 0.35 * d
        const drip = 0.017 + 0.013 * Math.sin(j * 4 + 1.24 * d)
        turn(
          parent,
          wax,
          x + 0.0106 * Math.sin(a),
          top,
          0.0106 * Math.cos(a),
          [
            [0, -drip],
            [0.0015, -drip + 0.002],
            [0.0012, -drip * 0.5],
            [0.002, -0.001],
            [0, 0.001],
          ],
          8,
        )
      }
      turn(
        parent,
        cotton,
        x,
        top,
        0,
        [
          [0.001, -0.004],
          [0.0007, 0.009],
        ],
        8,
      )
      flame(parent, x, top + 0.004, 0, 0.04, 0.063, d * 0.791, 'taper')
    }
  }
}
