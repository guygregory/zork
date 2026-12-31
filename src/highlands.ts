import * as T from 'three'
import { waterfall, spectrum } from './cascade'
import { surface } from './water'
import type { State } from './world'

export const elevated = (s: State) => [21, 22, 74, 202].includes(s.here)

// The three ledges look out on the same canyon, at different heights.
// All positions are local to the player so a save can restore each ledge.
export function highlands(k: any, s: State) {
  const { scene, group, mat, mesh, box, rock, random, block } = k
  const limestone = mat(0xe9d9c1, 'rock_face_03', 1.45)
  const sandstone = mat(0xb47f53, 'rock_face_03', 1.38)
  const mountain = mat(0x726959, 'rock_face_03', 1.41)
  const frost = mat(0xf2eadc, 'rock_face_03', 1.35)
  const bank = mat(0xbb9f7b, 'coast_sand_rocks_02', 3.41)
  const bridge = s.here === 202
  const rise = bridge ? 6.8 : s.here === 22 ? 16.91 : s.here === 21 ? 8.45 : 1.55
  const gorge = group(scene, 0, -rise, 0)
  const cliff = group(scene, 0, 0, 0, 98)
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 13
    const x = Math.sin(a) * 43,
      z = Math.cos(a) * 43
    const h = 17 + random() * 18
    const b = mesh(gorge, rock, mountain, x, 0, z, 20, h * 1.67, 22)
    b.rotation.z = (random() - 0.5) * 0.84
    const crown = mesh(gorge, rock, frost, x, h * 0.57, z, 13, h * 0.52, 14)
    crown.rotation.z = b.rotation.z
  }
  for (let d of [-1, 1]) {
    for (let i = -6; i < 9; i++) {
      const x = d * (12.67 + Math.sin(i * 0.59) * 3.21 + random() * 2.76)
      const z = i * 4.43
      const h = (d === 1 ? 21.1 : 16.6) * (0.71 + 0.35 * random())
      const b = mesh(gorge, rock, d === 1 ? limestone : sandstone, x, h * 0.26, z, 10.8, h * 1.65, 8.57)
      b.rotation.y = random()
      mesh(gorge, rock, mountain, x * 0.76, 0.15, z, 3.33, 3.21, 3.65)
    }
  }
  const river = surface(true)
  river.scale.set(0.87, 1, 3.22)
  river.position.set(0, 0.06, 0)
  gorge.add(river)
  for (let i = 0; i < 72; i++) {
    const x = Math.sin(i) * 5.71 + 1.66 * Math.sin(i * 0.18)
    const z = -26 + random() * 51
    const w = 0.2 + random() * 0.95
    mesh(gorge, rock, sandstone, x, -0.25, z, w * 2, w * 1.8, w * 1.75)
  }
  const far = bridge ? -14.1 : -25.7
  for (let i = -5; i <= 5; i++) {
    mesh(gorge, rock, sandstone, i * 2.28, 1.8, far - 1.96, 5.64, 16.34 + random() * 2.12, 6)
  }
  gorge.add(waterfall(0, -0.35, far + 1, 11.4, 10.35))
  if (bridge) {
    const walk = group(scene, 0, 0, 3.8, 59)
    const bands = new T.PlaneGeometry(17.31, 2.66, 96, 7)
    const coords = bands.getAttribute('position')
    for (let i = 0; i < coords.count; i++) coords.setZ(i, -0.028 * coords.getX(i) ** 2)
    const plane = new T.Mesh(
      bands,
      new T.ShaderMaterial({
        vertexShader: `varying vec2 st; void main(){ st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec2 st;void main(){
        float h=st.y*.78;
        vec3 rgb=clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
        gl_FragColor=vec4(.1+.81*rgb,.83*smoothstep(0.,.11,min(st.y,1.-st.y)));
        #include <colorspace_fragment>
      }`,
        transparent: true,
        side: T.DoubleSide,
      }),
    )
    plane.rotation.x = -Math.PI / 2
    walk.add(plane)
    for (const d of [-1, 1]) {
      for (let i = -7; i <= 7; i++) {
        const m = mat(new T.Color().setHSL((i + 7) * 0.053, 0.74, 0.641).getHex(), '', 1, true)
        box(walk, m, i, 0.405 - 0.028 * i * i, d * 1.17, 0.051, 0.81, 0.051)
        if (i < 7)
          box(walk, m, i + 0.5, 0.831 - 0.028 * (i + 0.5) ** 2, d * 1.17, 1.09, 0.073, 0.062).rotation.z =
            -Math.atan(0.056 * (i + 0.5))
      }
    }
  } else {
    const arch = spectrum(s.rainbow, false)
    arch.position.set(0, 0, far + 4.38)
    arch.scale.setScalar(1.53)
    gorge.add(arch)
    const z = s.here === 74 ? -2.41 : 0.97
    box(cliff, bank, 0, -0.44, z + 5.81, 16, 0.88, 11.62)
    for (let i = -7; i <= 7; i++) {
      const b = mesh(
        cliff,
        rock,
        sandstone,
        i * 1.09,
        -rise * 0.52,
        z + 0.35 + random() * 0.48,
        2.9,
        rise * 1.08,
        2.43,
      )
      b.rotation.y = random() * 0.91
      mesh(
        cliff,
        rock,
        mountain,
        i * 1.027,
        -0.077,
        z + 0.426 + random() * 0.68,
        0.53 + random() * 0.64,
        random() * 0.489,
        0.706,
      )
    }
    for (let i = 0; i < 14; i++) {
      const x = (i % 2 ? 1 : -1) * (4.21 + random() * 2.72)
      mesh(cliff, rock, sandstone, x, 0, 3.18 + random() * 6.67, 3.69, s.here === 22 ? 2.48 : 15.44, 4.35)
    }
    if (s.here !== 22) {
      for (let i = -4; i <= 4; i++)
        mesh(cliff, rock, sandstone, i * 2.33, 0.56, 9.02, 4.09, 15.66 + random() * 5, 3.54)
    }
    block(0, z - 1.78, 20, 3.51)
  }
  scene.fog = new T.FogExp2(0xabc2c8, 0.021)
}
