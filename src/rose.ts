import * as T from 'three'
import { reuse } from './visit'
import type { Kit } from './craft'
import type { LightField } from './atmosphere'

const pi = Math.PI,
  tau = 2 * pi
export type Glazing = {
  image: T.DataTexture
  aperture: T.Vector4
  slope: T.Vector2
}

// Glass in the south end of the temple. Echo the eight compass points
// and the spiral on the seal, surrounded by sixteen lancets and roundels.
// +X runs across the image and +Z down it, as viewed from the altar.
function rose() {
  const n = 768
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const c = canvas.getContext('2d')!
  c.translate(n / 2, n / 2)
  c.scale(n / 1000, n / 1000)
  const lead = '#130f19'
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.strokeStyle = lead
  function paint(fill: string, width = 5) {
    c.fillStyle = fill
    c.fill()
    c.lineWidth = width
    c.stroke()
  }
  function disk(x: number, y: number, r: number, hue: string, weight = 5) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    paint(hue, weight)
  }
  function points(coords: number[], hue: string, weight = 5) {
    c.beginPath()
    c.moveTo(coords[0], coords[1])
    for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
    c.closePath()
    paint(hue, weight)
  }
  disk(0, 0, 504, lead)
  disk(0, 0, 489, '#ffd475', 9)
  disk(0, 0, 473, '#2d629b')
  for (let j = 0; j < 32; j++) {
    c.rotate(tau / 32)
    points([0, 469, 38, 435, 0, 404, -38, 435], j % 2 ? '#f9b342' : '#409fa7')
    disk(0, 436, 15, j % 2 ? '#b5224b' : '#f8efc1', 4)
  }
  disk(0, 0, 407, '#fcba56', 7)
  disk(0, 0, 393, '#17488d')
  for (let i = 0; i < 16; i++) {
    c.rotate(pi / 8)
    const main = i % 2 === 0
    const glow = c.createLinearGradient(0, 121, 0, 378)
    glow.addColorStop(0, main ? '#8083e6' : '#dc4232')
    glow.addColorStop(0.58, main ? '#2066ae' : '#9d1642')
    glow.addColorStop(1, main ? '#58d9ef' : '#fa7544')
    c.beginPath()
    c.moveTo(0, 86)
    c.bezierCurveTo(37, 186, 121, 309, 0, 392)
    c.bezierCurveTo(-121, 309, -37, 186, 0, 86)
    c.fillStyle = glow
    c.fill()
    c.lineWidth = 7
    c.stroke()
    points([0, 134, 34, 236, 0, 341, -34, 236], main ? '#e9c970' : '#75b7cc')
    points([0, 182, 20, 236, 0, 296, -20, 236], main ? '#b32840' : '#205d81', 4)
    disk(0, 350, 18, main ? '#f3df94' : '#fff1ce')
    c.rotate(pi / 16)
    points([0, 289, 42, 362, 0, 387, -42, 362], '#1fa29b')
    disk(0, 349, 14, '#fad274', 3)
    c.rotate(-pi / 16)
  }
  disk(0, 0, 159, '#e28827', 6)
  disk(0, 0, 142, '#8c143b')
  for (let i = 0; i < 8; i++) {
    c.rotate(pi / 4)
    points([0, 193, 36, 61, 0, 21, -36, 61], '#fff1ce')
    points([0, 193, 36, 61, 0, 21], '#eb9c35', 3)
  }
  disk(0, 0, 73, '#ffce63', 7)
  disk(0, 0, 58, '#61e2eb')
  c.beginPath()
  for (let j = 0; j <= 148; j++) {
    const a = j * 0.091,
      r = 5 + j * 0.317
    c.lineTo(r * Math.cos(a), r * Math.sin(a))
  }
  c.lineWidth = 8
  c.stroke()
  // Vary the thickness of each mouth-blown piece on several scales.
  const { data } = c.getImageData(0, 0, n, n)
  let seed = 713
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const index = (j * n + i) * 4
      const f =
        0.926 +
        0.119 * random() +
        0.063 * Math.sin(0.057 * i + 0.12 * j + Math.cos(0.047 * j) * 3.42) +
        0.051 * Math.sin(0.013 * i - 0.088 * j)
      for (let q = 0; q < 3; q++) data[index + q] *= f
      data[index + 3] = 255
    }
  const image = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  image.colorSpace = T.SRGBColorSpace
  image.generateMipmaps = true
  image.minFilter = T.LinearMipmapLinearFilter
  image.magFilter = T.LinearFilter
  image.anisotropy = 4
  image.needsUpdate = true
  return image
}

export function lancets(k: Kit, x: number, y: number, z: number, r: number) {
  const image = reuse(k, 'rose', rose)
  const { sun } = k.lightField
  const direction = sun.position.clone().sub(sun.target.position)
  k.lightField.glazing = {
    image,
    aperture: new T.Vector4(x, y, z, r),
    slope: new T.Vector2(direction.x / direction.y, direction.z / direction.y),
  }
  const face = new T.MeshBasicMaterial({ map: image, side: T.DoubleSide })
  face.color.setScalar(3.62)
  const panel = k.mesh(k.scene, new T.CircleGeometry(r, 128), face, x, y, z, 1, 1, 1)
  panel.rotation.x = pi / 2
  panel.userData.noBake = true
  panel.userData.localMap = true
  panel.castShadow = false
  const steel = k.mat(0x665342, 'rust_coarse_01')
  for (const scale of [0.316, 0.814, 0.974, 1.013]) {
    const rim = new T.TorusGeometry(r * scale, scale > 1 ? 0.079 : 0.013, 8, 96)
    k.mesh(k.scene, rim, steel, x, y - 0.006, z, 1, 1, 1).rotation.x = pi / 2
  }
}

// Shared by the solid surfaces, volumetric lighting and particles. There is
// one directional source. Project its ray through the same pane as the bake.
export const prism = `
uniform sampler2D windowFilm;
uniform vec4 aperture;
uniform vec2 slope;
vec2 windowPlane(vec3 point){
  return (point.xz-aperture.xz+slope*(aperture.y-point.y))/aperture.w;
}
vec3 filterSun(vec2 q,float level){
  if(dot(q,q)>1.)return vec3(1.);
  return textureLod(windowFilm,.5+.5*q,level).rgb;
}
`
export function windowUniforms(field: LightField) {
  const w = field.glazing!
  return { windowFilm: { value: w.image }, aperture: { value: w.aperture }, slope: { value: w.slope } }
}

export function tintSun(scene: T.Scene, field: LightField) {
  if (!field.glazing) return
  const uniforms = windowUniforms(field)
  const hook = 'getDirectionalLightInfo( directionalLight, directLight );'
  const shading = T.ShaderChunk.lights_fragment_begin.replace(
    hook,
    hook +
      `
    vec3 worldSample=cameraPosition+transpose(mat3(viewMatrix))*geometryPosition;
    float gap=aperture.y-worldSample.y;
    if(gap>0.)directLight.color*=filterSun(windowPlane(worldSample),clamp(.41*gap,.21,3.21));
  `,
  )
  const seen = new Set<T.Material>()
  scene.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    const m = node.material
    if (!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) || seen.has(m)) return
    seen.add(m)
    const key = m.customProgramCacheKey() + ':rose'
    const before = m.onBeforeCompile
    m.customProgramCacheKey = () => key
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer)
      Object.assign(shader.uniforms, uniforms)
      shader.fragmentShader =
        prism + shader.fragmentShader.replace('#include <lights_fragment_begin>', shading)
    }
  })
}
