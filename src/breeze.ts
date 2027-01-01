import * as T from 'three'
import { seeded, type Kit } from './craft'

// The near meadow, low shrubs and high branches see the same traveling
// fronts. Branch cards and flower stems are pinned at the root. Varying the
// phase across the crown gives a soft ripple as the wind reaches each tree.
function wind(scene: T.Scene) {
  return (scene.userData.wind ??= { value: 0 })
}
// Preserve light through a thin leaf. Three has already applied both
// the shadow map and distance attenuation to directLight.color at this
// point. Overlapping leaves still shade each other in the crown.
const leaves = T.ShaderChunk.lights_lambert_pars_fragment.replace(
  'vec3 irradiance = dotNL * directLight.color;',
  `
  float back=max(0.,-dot(geometryNormal,directLight.direction));
  float glancing=pow(max(0.,-dot(directLight.direction,geometryViewDir)),4.);
  vec3 transmission=vec3(.926,1.152,.416)*(.183+.753*glancing)*(.161+.839*back);
  vec3 irradiance=(dotNL+transmission)*directLight.color;`,
)

export function breeze(scene: T.Scene, m: T.MeshLambertMaterial, grass = false, needle = false) {
  const elapsed = wind(scene)
  m.customProgramCacheKey = () => (grass ? 'wind:grass' : needle ? 'wind:spruce' : 'wind:leaves')
  m.onBeforeCompile = (shader) => {
    shader.uniforms.breezeTime = elapsed
    shader.vertexShader =
      `
      uniform float breezeTime;
      ${grass ? '' : 'attribute float flexibility;'}
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float t=breezeTime;
      float front=dot(position.xz,vec2(.543,.324))-.93*t;
      float gust=.68+.32*sin(front*.827-position.z*.31);
      float flutter=sin(2.35*front+.57*position.y)+.27*sin(6.1*front-5.92*position.z+.78*t);
      float shift=gust*(.58+flutter);
      ${
        grass
          ? `
        // Stiffer at the bottom, so a leaning stem bends along its length.
        float weight=max(0.,position.y);
        float dx=.289*weight*weight*shift;
        transformed+=vec3(dx,-.156*abs(dx),.429*dx);
      `
          : `
        float dx=.052*flexibility*shift;
        transformed+=vec3(dx,.41*dx+.014*flexibility*flutter,.44*dx);
      `
      }
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>', leaves)
    // Mipmaps mix the gaps between needles into a single translucent
    // texel at distance. Keep the crown from disappearing behind its trunk.
    if (needle)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
      #define DISTANT_NEEDLES
      #include <alphatest_fragment>`,
      )
    if (grass)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal*=faceDirection;',
      )
  }
}

// A handful of curled leaves cross the light at different depths. Move
// their pivots in the vertex shader so an entire clearing is one draw.
export function drift(kit: Kit, house: boolean) {
  const { scene, random } = seeded(kit, 1225)
  const positions: number[] = [],
    tints: number[] = [],
    centers: number[] = [],
    index: number[] = []
  const colors = [0x865022, 0xbca540, 0xd98322, 0xe5b258, 0x868838].map((c) => new T.Color(c))
  for (let i = 0; i < 23; i++) {
    const x = random() * 18 - 11,
      z = random() * (house ? 12 : 18) - (house ? 4 : 9)
    const length = 0.057 + random() * 0.081
    const shade = colors[i % colors.length],
      phase = random(),
      speed = 0.035 + random() * 0.044
    const base = positions.length / 3
    for (const [u, v, w] of [
      [-0.56, 0.08, 0],
      [0, 0, 0],
      [-0.18, 0.051, -0.217],
      [0.178, 0.032, -0.152],
      [0.65, 0.09, 0],
      [0.17, 0.09, 0.132],
      [-0.13, 0.107, 0.211],
    ]) {
      positions.push(u * length, v * length, w * length)
      const amount = 1.12 + 0.63 * u
      tints.push(shade.r * amount, shade.g * amount, shade.b * amount)
      centers.push(x, z, phase, speed)
    }
    for (let j = 2; j <= 7; j++) index.push(base + 1, base + (j === 7 ? 0 : j), base + (j === 2 ? 0 : j - 1))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  g.setAttribute('drift', new T.Float32BufferAttribute(centers, 4))
  g.setIndex(index)
  g.computeVertexNormals()
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 17)
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.breezeTime = wind(scene)
    shader.vertexShader =
      `
      uniform float breezeTime;
      attribute vec4 drift;
      float wave;
      mat2 spin(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      wave=drift.z*27.+breezeTime*(1.2+drift.w*18.);
      mat2 flip=spin(.97*sin(wave)+.19);
      mat2 yaw=spin(1.29*wave);
      objectNormal.xy=flip*objectNormal.xy;
      objectNormal.xz=yaw*objectNormal.xz;
    `,
        )
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      float f=fract(drift.z+breezeTime*drift.w);
      transformed.xy=flip*transformed.xy;
      transformed.xz=yaw*transformed.xz;
      transformed*=smoothstep(.0,.077,f)*(1.-smoothstep(.917,.988,f));
      transformed+=vec3(drift.x+3.64*f+.42*sin(wave),8.1*(1.-f)+.112*cos(wave*1.07),drift.y+.33*cos(.79*wave)+1.14*f);
    `,
        )
  }
  const leaves = new T.Mesh(g, m)
  leaves.receiveShadow = true
  leaves.userData.noBake = true
  scene.add(leaves)
}
