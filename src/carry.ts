import * as T from 'three'
import { type Kit, bend, hoop, eased } from './craft'
import { inHand } from './combustion'
import { matchstick } from './matchstick'
import { tailor } from './wardrobe'
import { brassLamp, handLight } from './equipment'
import { sculpt, tex } from './library'
import { grain } from './grain'
import { localGloss } from './gloss'
import type { State } from './world'

const clamp = T.MathUtils.clamp

// The moving world light is offset to avoid casting the player's own
// silhouette down a narrow passage. At this range use the actual bulb or
// flame position instead. Occlusion between the fingers is in the sculpt.
function leather(source: T.Object3D) {
  const wick = new T.Vector3()
  const hide = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      wick: { value: wick },
      grain: { value: grain },
      highlights: { value: null },
      skin: { value: tex('brown_leather') },
    },
    vertexShader: `
      varying vec3 local,n,ray,ao;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        local=position;
        ao=color;
        ray=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:
      localGloss +
      `
      varying vec3 local,n,ray,ao;
      uniform vec3 wick;
      uniform sampler2D skin,grain;
      void main(){
        vec3 V=normalize(ray),N=normalize(n);
        vec3 L=normalize(wick+ray);
        vec2 uv=local.xy*.473+local.z*vec2(.336,.211);
        vec4 spots=texture2D(grain,uv);
        vec3 skinColor=texture2D(skin,uv).rgb;
        vec3 leather=mix(vec3(.119,.061,.037),skinColor,.474)*(.71+.61*spots.g);
        vec3 R=reflect(-V,N);
        mat3 inv=transpose(mat3(viewMatrix));
        vec3 room=nearbyReflection(cameraPosition-inv*ray,inv*R,.38,vec3(.046,.064,.073));
        float diffuse=max(.0,dot(L,N)*.88+.12);
        float wet=pow(max(0.,dot(R,L)),19.)*spots.r;
        float rim=pow(max(0.,1.-abs(dot(N,V))),3.);
        vec3 fill=vec3(.369,.49,.561)*(.885+.397*N.y)+room*.629;
        vec3 fire=vec3(1.,.546,.19);
        vec3 sheen=fire*.273*wet+room*(.081+.34*rim);
        float gleam=max(0.,dot(R,normalize(vec3(-.478,.871,-.24))));
        sheen+=vec3(.134,.173,.205)*pow(gleam,19.)*(.46+.83*spots.a);
        vec3 color=(leather*(fill+fire*diffuse*2.5)+sheen)*ao;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  hide.onBeforeRender = (_renderer, _scene, eye) => {
    wick.setFromMatrixPosition(source.matrixWorld).applyMatrix4(eye.matrixWorldInverse)
  }
  return hide
}

function sleeve(k: Kit, p: T.Group, lamp: boolean) {
  const { group, mat, mesh, orb } = k
  const arm = group(p, 0.068, lamp ? 0.037 : 0, lamp ? -0.007 : 0)
  arm.rotation.z = Math.PI * 0.5 - (lamp ? 0.275 : 0.131)
  const wool = mat(0x617779, 'poly_wool_herringbone', 1.23)
  const hide = mat(0xc9b6af, 'brown_leather', 0.65).clone()
  hide.normalScale.setScalar(0.479)
  const edge = mat(0x321e16)
  const bronze = mat(0x996734).clone()
  bronze.roughness = 0.387
  bronze.metalness = 0.766
  tailor(
    arm,
    wool,
    [
      [-0.461, 0.109, 0.101],
      [-0.268, 0.074, 0.067],
      [-0.217, 0.064, 0.061],
      [-0.207, 0.071, 0.067],
      [-0.184, 0.062, 0.059],
      [-0.177, 0.069, 0.063],
      [-0.158, 0.053, 0.051],
      [-0.148, 0.047, 0.046],
    ],
    0.004,
  )
  tailor(
    arm,
    hide,
    [
      [-0.164, 0.059, 0.061],
      [-0.16, 0.061, 0.061],
      [-0.142, 0.057, 0.059],
      [-0.097, 0.047, 0.047],
      [-0.057, 0.042, 0.041],
      [-0.033, 0.037, 0.036],
      [-0.019, 0.036, 0.036],
      [-0.009, 0.039, 0.038],
      [0.003, 0.038, 0.037],
      [0.007, 0.033, 0.032],
    ],
    0.0011,
  )
  const thread = mat(0x916640)
  const stitch = new T.CylinderGeometry(0.00051, 0.00051, 0.003, 5)
  for (let j = 0; j < 39; j++) {
    const a = (j * Math.PI) / 29 - 0.91
    mesh(arm, stitch, thread, 0.0389 * Math.sin(a), -0.007, 0.0389 * Math.cos(a), 1, 1, 1).rotation.set(
      0,
      a,
      Math.PI * 0.5,
      'YXZ',
    )
  }
  for (const [y, r] of [
    [-0.158, 0.061],
    [-0.078, 0.048],
    [-0.05, 0.044],
    [0.002, 0.038],
  ]) {
    hoop(arm, edge, 0, y, 0, r, 0.0017, 44).rotation.x = Math.PI * 0.5
  }
  tailor(
    arm,
    edge,
    [
      [-0.078, 0.047, 0.047],
      [-0.05, 0.042, 0.042],
    ],
    0.00048,
  )
  // Leather-bound cuff with a keeper, tongue, rivets and two lines of thread.
  for (const d of [-1, 1]) {
    eased(arm, bronze, d * 0.016, -0.064, 0.043, 0.003, 0.037, 0.004, 0.001)
    eased(arm, bronze, 0, -0.064 + 0.017 * d, 0.046 - 0.003 * d, 0.034, 0.003, 0.004, 0.001)
    mesh(arm, orb, bronze, d * 0.025, -0.064, 0.038, 0.005, 0.005, 0.005)
    bend(
      arm,
      edge,
      [
        [d * 0.015, -0.155, 0.058],
        [d * 0.012, -0.108, 0.049],
        [d * 0.011, -0.076, 0.043],
      ],
      0.0012,
      9,
      6,
    )
  }
  eased(arm, bronze, -0.008, -0.064, 0.048, 0.022, 0.002, 0.003, 0.001)
}

export function carry(k: Kit, s: State) {
  const source = inHand(s)
  if (!source) return null
  const lamp = source === 146,
    torch = source === 12,
    match = source === 17
  const root = new T.Group()
  const pivot = k.group(root, 0, lamp ? -0.11 : 0, 0)
  pivot.userData.movable = true
  if (match) {
    const tip = matchstick(k, pivot)
    sculpt(root, 'match-grip', leather(tip))
  } else {
    const item = k.group(pivot, 0, lamp ? -0.15 : 0.115, 0)
    const wick = k.group(item, 0, lamp ? 0.088 : 0.107, 0)
    if (lamp) brassLamp(item, true, false, false, k.group(root, 0, -0.26, 0))
    else handLight(item, torch)
    sculpt(root, lamp ? 'lamp-grip' : 'torch-grip', leather(wick))
  }
  sleeve(k, root, lamp)
  let sway = 0,
    swing = 0,
    velocity = 0,
    walk = 0
  return {
    root,
    turn(dx: number, dy: number) {
      sway = clamp(sway - 0.136 * dx, -0.064, 0.064)
      velocity = clamp(velocity + dy * 1.6 + dx * 0.49, -1.5, 1.5)
    },
    pose(aspect: number, phase: number, dt: number, moving: boolean, animate: boolean, cut = 0) {
      if (!animate) {
        sway = swing = velocity = walk = phase = 0
      } else {
        sway *= Math.exp(-dt * 7.2)
        walk += (+moving - walk) * (1 - Math.exp(-dt * 10.6))
        const force = walk * Math.cos(phase * 0.5) * 3.84
        velocity += (force - 59.4 * swing - 4.31 * velocity) * dt
        swing += velocity * dt
      }
      const offset = Math.sin(phase) * walk
      if (match) {
        root.position.set(0.224 * aspect + sway * 0.54, -0.196 + 0.004 * offset, -0.464 + 0.003 * offset)
      } else
        root.position.set(
          0.309 * aspect + sway + 0.139 * cut,
          (lamp ? -0.151 : -0.39) + 0.006 * offset - 0.104 * cut,
          -0.74 + 0.003 * offset + 0.041 * cut,
        )
      root.rotation.set(0, -0.56, 0.028 * offset - 0.67 * sway, 'YXZ')
      // The wire stays captured by the fingers. The case is free to
      // swing on its two studs. A torch is rigid in the closed hand.
      if (lamp) pivot.rotation.x = swing
    },
  }
}
