import { localGloss } from './gloss'
import { tumblingGlass, silveredEdges, silverPlate } from './fragments'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { State } from './world'
import { type Kit, seeded, localLight } from './craft'
import { grain } from './grain'
import { traveller } from './traveller'
import { masonry, fallout, frieze, skylight, hallFloor } from './vault'
import { reaches } from './reaches'
import { column, plinth } from './stonework'

const pi = Math.PI
// The projected reflection stays sharp under the tarnish. Irregular opaque
// patches grow in from the edge where moisture has lifted the silver backing.
function pane(k: Kit, s: State, parent: T.Group, w: number, h: number) {
  const cracked = s.mirrorBroken
  const geometry = cracked ? silverPlate(w, h, seeded(k, 52110).random) : new T.PlaneGeometry(w, h)
  const glass = new Reflector(geometry, {
    textureWidth: 1280,
    textureHeight: 864,
    clipBias: 0.002,
    multisample: 0,
  })
  parent.add(glass)
  const m = glass.material as T.ShaderMaterial
  m.uniforms.grain = { value: grain }
  if (cracked) {
    m.side = T.DoubleSide
    m.uniforms.highlights = { value: null }
    const clock = (m.uniforms.elapsed = { value: 2 })
    k.scene.userData.shatter = clock
    k.box(parent, k.mat(0x30373b, 'seaworn_stone_tiles', 4), 0, 0, -0.053, w, h, 0.07)
  }
  m.vertexShader = cracked
    ? tumblingGlass
    : `varying vec2 pane;
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    void main(){
      pane=uv;
      vUv=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  m.fragmentShader = `
    varying vec2 pane;
    varying vec4 vUv;
    uniform sampler2D tDiffuse,grain;
    ${cracked ? localGloss + 'varying vec4 shard; varying vec3 ray, location, outgoing;' : ''}
    void main(){
      vec2 coords=pane*vec2(4.35,2.86);
      vec4 patina=texture2D(grain,coords);
      vec4 drip=texture2D(grain,coords*vec2(3.2,.27));
      vec2 toEdge=min(pane,1.-pane)*vec2(1.46,1.);
      float border=exp(-min(toEdge.x,toEdge.y)*24.);
      float damage=patina.b+patina.r*.27+patina.g*.17+drip.a*.18+border*.536;
      float oxide=smoothstep(1.10,1.19,damage);
      vec3 tint=mix(vec3(.174,.125,.078),vec3(.035,.032,.018),smoothstep(1.13,1.20,damage));
      vec2 q=vUv.xy/vUv.w+(patina.bg-.5)*.0013;
      ${cracked ? silveredEdges : 'vec3 c=texture2D(tDiffuse,q).rgb*vec3(.653,.775,.852);'}
      c+=vec3(.033,.042,.048)*(.16+.932*drip.a*patina.b+.376*patina.g);
      gl_FragColor=vec4(mix(c,tint*(.64*patina.r+patina.g),oxide),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  const { person, wick } = traveller(k, s)
  const { lamp, beam } = k.lightField
  const original = new T.Vector3()
  const draw = glass.onBeforeRender
  const hidden: T.Object3D[] = []
  glass.onBeforeRender = (...args) => {
    const [renderer, scene, eye] = args
    if (!renderer.extensions.has('EXT_color_buffer_float'))
      glass.getRenderTarget().texture.type = T.UnsignedByteType
    scene.traverse((o) => {
      if (o.visible && (o === eye || o instanceof T.Sprite || o.userData.skipMirror)) {
        o.visible = false
        hidden.push(o)
      }
    })
    person.visible = true
    // The first-person light is close to the eye. In the silver, use
    // the visible flame so the face, knuckles and sleeve receive light
    // from the hand. Restore the real light before the main pass resumes.
    const strength = lamp.intensity,
      spot = beam.intensity
    try {
      if (wick) {
        original.copy(lamp.position)
        wick.getWorldPosition(lamp.position)
        lamp.intensity = 1.081
        beam.intensity = 0
      }
      draw.apply(glass, args)
    } finally {
      if (wick) {
        lamp.position.copy(original)
        lamp.updateMatrixWorld()
        lamp.intensity = strength
        beam.intensity = spot
      }
      person.visible = false
      for (const o of hidden) o.visible = true
      hidden.length = 0
    }
  }
}

export function silver(k: Kit, s: State) {
  const { scene, box, group, place, block } = k
  const { sides, granite, base, cap, metal } = masonry(k, s, 7.78)
  reaches(k, s, sides)
  hallFloor(k, 'granite_tile_03', 0xacb9b8, 3.67, [], 0.274)
  skylight(k, 7.728, -2.412, 2.649, 2.162, true, true)
  const frame = group(sides[2], 0, 3.322, -5.461, s.visible.find((o) => o.id === 183 || o.id === 234)?.id)
  const w = 9.088,
    h = 6.074
  box(frame, granite, 0, 0, -0.19, w + 0.437, h + 0.459, 0.287)
  for (const d of [-1, 1]) {
    for (const [distance, t, depth] of [
      [0.021, 0.034, 0.06],
      [0.063, 0.063, 0.116],
      [0.14, 0.13, 0.081],
      [0.236, 0.071, 0.136],
      [0.289, 0.034, 0.12],
    ]) {
      const m = distance === 0.14 ? base : metal
      box(frame, m, 0, d * (h * 0.5 + distance), 0, w + distance * 2, t, depth)
      box(frame, m, d * (w * 0.5 + distance), 0, 0, t, h + distance * 2, depth)
    }
    for (let j = -22; j <= 22; j++)
      box(frame, metal, j * 0.201, d * (h * 0.5 + 0.149), 0.053, 0.074, 0.074, 0.057).rotation.z = pi * 0.25
    for (let j = -14; j <= 14; j++)
      box(frame, metal, d * (w * 0.5 + 0.149), j * 0.212, 0.053, 0.074, 0.074, 0.057).rotation.z = pi * 0.25
    column(k, sides[2], d * 5.104, -5.068, 0.354, 7.369, cap, metal)
    for (const i of [0, 1, 3]) {
      frieze(k, sides[i], 4.765, d * 3.415 - 1.681, d * 3.415 + 1.681, -5.735, 0x203635)
      column(k, sides[i], 2.116 * d, -5.317, 0.31, 6.998, granite, metal)
      localLight(sides[i], d * 3.637, 3.351, -4.636, 0x8bc9fe, 2.453, 3.46)
    }
  }
  for (const i of [0, 2]) {
    for (const d of [-1, 1]) {
      const x = d * (i === 0 ? 3.764 : 4.321)
      const z = i === 0 ? -4.71 : -3.816
      const altar = group(sides[i], x, 0, z)
      altar.rotation.y = -d * (i === 0 ? 0.31 : 0.92)
      plinth(k, altar, base, 0.838, 0.864, metal)
      place(altar, 'gothic_statue', 0, 0.88, 0, 2.573)
      block(x, z * (i ? -1 : 1), 1.68, 1.68)
    }
  }
  block(0, 5.495, 10, 0.283)
  pane(k, s, frame, w, h)
  localLight(scene, 1.162, 4.819, 4.62, 0x83dedb, 12.091, 6.23)
  fallout(k)
}
