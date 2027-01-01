import * as T from 'three'
import { shadowLights } from '../src/shadows.ts'
import layout from '../src/fixtures.json'

// The receiver always faces the lamp. Rotate the whole rig through both
// halves of the octahedron and exercise every byte channel and row.
export function charts() {
  const renderer = new T.WebGLRenderer({ antialias: false })
  renderer.setSize(32, 32)
  const gl = renderer.getContext()
  const camera = new T.PerspectiveCamera(48, 1, 0.02, 30)
  const plane = new T.PlaneGeometry(2, 2)
  const station = 110
  const lamps = layout[station]
  const width = 192
  const size = width * width
  const bytes = new Uint8Array(4 * size * Math.ceil(lamps.length / 4))
  const depth = new T.DataTexture(bytes, width, bytes.length / (4 * width))
  const sample = new Uint8Array(4)
  function read(scene) {
    renderer.render(scene, camera)
    gl.readPixels(16, 16, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure')
    return [...sample.subarray(0, 3)]
  }
  const results = []
  for (const [index, [x, y, z, distance]] of lamps.entries()) {
    bytes.fill(255)
    depth.needsUpdate = true
    const scene = new T.Scene()
    const light = new T.PointLight(0xebce9f, 1.52, distance, 2)
    light.position.set(x, y, z)
    const portable = light.clone()
    portable.userData.portable = true
    portable.intensity = 0
    const shifted = light.clone()
    shifted.position.x += 0.61
    shifted.intensity = 0
    const g = index % 2 ? new T.MeshStandardMaterial({ roughness: 0.68 }) : new T.MeshLambertMaterial()
    const receiver = new T.Mesh(plane, g)
    const n = new T.Vector3(
      Math.sin(index * 2.43),
      Math.cos(index * 1.26) * 0.63,
      Math.cos(index * 2.43),
    ).normalize()
    receiver.position.copy(light.position).addScaledVector(n, -1.13)
    receiver.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n)
    camera.position.copy(light.position).addScaledVector(n, 0.428)
    camera.lookAt(receiver.position)
    scene.add(light, receiver, portable, shifted)
    const native = read(scene)
    shadowLights(scene, station, depth)
    if (scene.userData.mappedLights !== 1 || light.visible || !portable.visible || !shifted.visible)
      throw Error('Portable or moved light incorrectly coupled to static geometry')
    const white = read(scene)
    const offset = 4 * size * Math.floor(index / 4)
    for (let p = 0; p < size; p++) bytes[offset + 4 * p + (index % 4)] = 3
    depth.needsUpdate = true
    const dark = read(scene)
    light.intensity = 0
    scene.userData.updateLamps()
    const off = read(scene)
    results.push({ native, white, dark, off })
    g.dispose()
  }
  plane.dispose()
  depth.dispose()
  renderer.dispose()
  return results
}

// Hold a patch of grey constant in the centre and change only the surround.
// The first sample of a new location, fixed mode and reduced motion should
// all reproduce the original exposure. Test real HDR passes, with no timer.
export async function adaptation() {
  const { film } = await import('../src/hdr.ts')
  const renderer = new T.WebGLRenderer({ antialias: false })
  renderer.setSize(86, 58)
  renderer.toneMapping = T.ACESFilmicToneMapping
  const processing = film(renderer, false)
  if (!processing.supported) throw Error('HDR required')
  processing.configure(true, false)
  const gl = renderer.getContext()
  const world = new T.Scene()
  const camera = new T.PerspectiveCamera(65, 86 / 58, 0.04, 10)
  const light = new T.DirectionalLight()
  world.userData.field = { sun: light, haze: new T.Color(0), room: 1, outdoors: false, scatter: 0 }
  const plane = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial())
  plane.position.z = -1.14
  const sample = new T.Mesh(new T.PlaneGeometry(0.331, 0.331), new T.MeshBasicMaterial())
  sample.material.color.setScalar(0.23)
  sample.position.z = -1
  world.add(plane, sample)
  let time = 0
  const pixel = new Uint8Array(4)
  function look(value, steady = false) {
    plane.material.color.setScalar(value)
    world.userData.time = time += 0.116
    processing.render(world, camera, steady)
    gl.readPixels(43, 29, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('HDR WebGL failure')
    return pixel[1]
  }
  const base = look(0.12)
  const bright = Array.from({ length: 8 }, () => look(0.61))
  processing.diffuseGain.value = 0
  const frozen = Array.from({ length: 6 }, () => look(0.013))
  processing.diffuseGain.value = 1
  const dim = Array.from({ length: 16 }, () => look(0.013))
  const fixed = look(0.12, true)
  world.userData.field.room = 2
  const cut = look(0.12)
  processing.metering(false)
  const off = Array.from({ length: 4 }, () => look(0.013))
  processing.release()
  renderer.dispose()
  return { base, bright, frozen, dim, fixed, cut, off }
}

// A red or blue painted reflector to the left of a white lantern. The
// receiving probe is off to its right. Slide a black divider between the
// two, then turn the lamp away. Read the actual half-float light grid.
export async function reflection() {
  const { lamplight } = await import('../src/lamplight.ts')
  const renderer = new T.WebGLRenderer({ antialias: false })
  const w = 160,
    h = 100
  renderer.setSize(w, h)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const gl = renderer.getContext()
  const scene = new T.Scene()
  const eye = new T.PerspectiveCamera(72, w / h, 0.035, 70)
  const beam = new T.SpotLight(0xffffff, 19, 14, 1.202, 0.61, 1.78)
  beam.position.set(0, 0, 0)
  beam.target.position.set(0, 0, -2)
  beam.castShadow = true
  beam.shadow.mapSize.setScalar(512)
  beam.shadow.camera.near = 0.12
  beam.shadow.bias = -0.00016
  beam.shadow.normalBias = 0.015
  const card = new T.Mesh(new T.BoxGeometry(2.28, 3.42, 0.039), new T.MeshStandardMaterial({ roughness: 1 }))
  card.position.set(-1.389, 0.072, -3.58)
  const divider = new T.Mesh(new T.BoxGeometry(0.132, 6.251, 3.226), new T.MeshBasicMaterial({ color: 0 }))
  divider.position.set(0.406, 0, -2.153)
  card.castShadow = divider.castShadow = true
  scene.add(beam, beam.target, card, divider)
  const stage = new T.Scene()
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial())
  screen.frustumCulled = false
  stage.add(screen)
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const bounce = lamplight(
    renderer,
    screen,
    stage,
    camera,
    'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  )
  const frame = new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
  })
  function read(color, closed = false) {
    card.material.color.setHex(color)
    divider.visible = closed
    renderer.setRenderTarget(frame)
    renderer.render(scene, eye)
    const grid = bounce.trace(beam, eye, frame)
    if (!grid) return null
    const pixels = new Uint16Array(4)
    // (1.25, 0.25, -1.75) metres
    renderer.readRenderTargetPixels(grid, 3 * 18 + 11, 7, 1, 1, pixels)
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('Light probe failed')
    return [...pixels.subarray(0, 3)].map((x) => Number(T.DataUtils.fromHalfFloat(x).toFixed(5)))
  }
  const red = read(0xec1406)
  const blue = read(0x0619ec)
  const dividerDown = read(0xec1406, true)
  const reopened = read(0xec1406)
  beam.target.position.set(2.081, 0, 0.473)
  const away = read(0xec1406)
  beam.intensity = 0
  const off = read(0xec1406)
  bounce.release()
  renderer.setRenderTarget(null)
  frame.dispose()
  renderer.dispose()
  return { red, blue, dividerDown, reopened, away, off }
}

import { localGloss } from '../src/gloss.ts'

// Two adjacent reflection probes have red and blue illumination. At the
// midpoint they should contribute equally until a wall hides one of them.
export function glaze() {
  const renderer = new T.WebGLRenderer({ antialias: false })
  renderer.setSize(8, 8)
  const gl = renderer.getContext()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3)
  camera.position.z = 1
  const scene = new T.Scene()
  const image = new Uint8Array(400 * 400 * 4)
  function tile(x, channel, reach) {
    for (let i = 0; i < 80; i++)
      for (let j = 0; j < 80; j++) {
        const index = ((160 + j) * 400 + 80 * x + i) * 4
        image[index + channel] = 62
        image[index + 3] = reach
      }
  }
  tile(2, 0, 255)
  tile(3, 2, 255)
  const texture = new T.DataTexture(image, 400, 400)
  texture.needsUpdate = true
  texture.magFilter = texture.minFilter = T.LinearFilter
  const point = { value: new T.Vector3() }
  const rough = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { point, rough, highlights: { value: texture } },
    fragmentShader:
      localGloss +
      `
      uniform float rough;
      uniform vec3 point;
      void main(){
        vec3 c=nearbyReflection(point,vec3(0.,0.,1.),rough,vec3(0.,.25,0.));
        gl_FragColor=vec4(c,1.);
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  scene.add(mesh)
  const read = (x, r = 0.06) => {
    point.value.set(x, 1.714, 0)
    rough.value = r
    renderer.render(scene, camera)
    const data = new Uint8Array(4)
    gl.readPixels(4, 4, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure')
    return [...data.slice(0, 3)]
  }
  const left = read(0),
    right = read(2.28),
    middle = read(1.14)
  const roughStone = read(1.14, 0.78),
    outside = read(-10)
  tile(2, 0, 28)
  texture.needsUpdate = true
  const partition = read(1.14)
  tile(3, 2, 28)
  texture.needsUpdate = true
  const both = read(1.14)
  mesh.geometry.dispose()
  material.dispose()
  texture.dispose()
  renderer.dispose()
  return { left, right, middle, roughStone, outside, partition, both }
}

import { tintSun } from '../src/rose.ts'

// Four panes suspended over a white floor, viewed from above. The source
// is slanted. The displacement of the projected colour must compensate
// exactly, both with and without the stationary light shader.
export function glazing() {
  const renderer = new T.WebGLRenderer({ antialias: false })
  renderer.setSize(64, 64)
  const gl = renderer.getContext()
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 20)
  camera.position.set(0, 7, 0)
  camera.up.set(0, 0, -1)
  camera.lookAt(0, 0, 0)
  const image = new T.DataTexture(
    new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 0, 255]),
    2,
    2,
  )
  image.needsUpdate = true
  const aperture = new T.Vector4(1, 2, 0, 2)
  const slope = new T.Vector2(0.5, 0)
  function rig(material, withFixture) {
    const scene = new T.Scene()
    const floor = new T.Mesh(new T.PlaneGeometry(8, 8), material)
    floor.rotation.x = -Math.PI / 2
    scene.add(floor)
    const sky = new T.DirectionalLight(0xffffff, 1)
    sky.position.set(1, 2, 0)
    scene.add(sky)
    if (withFixture) {
      const [x, y, z, r] = layout[110][0]
      const fixture = new T.PointLight(0xffffff, 0, r)
      fixture.position.set(x, y, z)
      scene.add(fixture)
      shadowLights(scene, 110, image)
    }
    tintSun(scene, { glazing: { image, aperture, slope } })
    renderer.render(scene, camera)
    const result = []
    for (const [x, y] of [
      [24, 40],
      [40, 40],
      [24, 24],
      [40, 24],
      [8, 32],
      [56, 32],
    ]) {
      const data = new Uint8Array(4)
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
      if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure')
      result.push([...data.slice(0, 3)])
    }
    floor.geometry.dispose()
    material.dispose()
    return result
  }
  const values = [
    rig(new T.MeshStandardMaterial(), false),
    rig(new T.MeshStandardMaterial(), true),
    rig(new T.MeshLambertMaterial(), true),
  ]
  image.dispose()
  renderer.dispose()
  return values
}

// Read a neutral surface at the centre of the beam, in linear light.
// Compare both lobes with Three's native curve, including at hand range.
export async function closeLight() {
  const { punctual, fillDecay, beamDecay } = await import('../src/falloff.ts')
  const renderer = new T.WebGLRenderer({ antialias: false })
  renderer.setSize(17, 17)
  const camera = new T.PerspectiveCamera(48, 1, 0.02, 30)
  camera.position.z = 1.9
  const world = new T.Scene()
  const target = new T.WebGLRenderTarget(17, 17)
  renderer.setRenderTarget(target)
  const plain = new T.MeshLambertMaterial()
  const soft = plain.clone()
  soft.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_pars_begin>', punctual)
  }
  const board = new T.Mesh(new T.PlaneGeometry(3, 3), plain)
  world.add(board)
  const row = new Uint8Array(4)
  const read = (m) => {
    board.material = m
    renderer.render(world, camera)
    renderer.readRenderTargetPixels(target, 8, 8, 1, 1, row)
    if (row[0] !== row[1] || row[1] !== row[2]) throw Error('Non-neutral grey card')
    return row[0]
  }
  const lamps = [
    new T.PointLight(0xffffff, 0.85, 9, fillDecay),
    new T.SpotLight(0xffffff, 0.85, 14, 1.202, 0.61, beamDecay),
    new T.PointLight(0xffffff, 0.85, 9, 2),
  ]
  const records = []
  for (const lamp of lamps) {
    const curve = []
    world.add(lamp)
    for (const range of [0.08, 0.21, 0.41, 0.79, 1.06, 1.45, 1.6, 2.3, 3.5]) {
      lamp.position.set(0, 0, range)
      curve.push([read(plain), read(soft)])
    }
    records.push(curve)
    world.remove(lamp)
  }
  const gl = renderer.getContext()
  if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('Falloff WebGL failure')
  board.geometry.dispose()
  plain.dispose()
  soft.dispose()
  target.dispose()
  renderer.dispose()
  return records
}

// Keep the view ray fixed. Move a blocker in the lamp camera alone to
// measure how much light reaches the air in front of it.
export async function illuminatedAir() {
  const { mistField, lampMist } = await import('../src/lamphaze.ts')
  const renderer = new T.WebGLRenderer()
  renderer.setSize(32, 32)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const eye = new T.PerspectiveCamera(72, 1, 0.035, 70)
  const world = new T.Scene()
  const beam = new T.SpotLight(0xffb766, 19, 14, 1.202, 0.61, 1.78)
  beam.position.set(0, 0, 0)
  beam.target.position.set(0, 0, -2)
  beam.castShadow = true
  beam.shadow.mapSize.setScalar(256)
  beam.shadow.camera.near = 0.12
  const card = new T.Mesh(new T.BoxGeometry(2, 2, 0.02), new T.MeshBasicMaterial())
  card.castShadow = true
  world.add(beam, beam.target, card)
  const scene = new T.Scene()
  const mist = mistField()
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { ...mist.uniforms, fromEye: { value: eye.matrixWorld }, range: { value: 0 } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
      uniform mat4 fromEye;
      uniform float range;
      ${lampMist}
      void main(){gl_FragColor=vec4(backscatter(vec3(0.,0.,-range),.5),1.);}
    `,
    }),
  )
  screen.frustumCulled = false
  scene.add(screen)
  function sample(blocker, range = 5, fog = 0.06, time = 0) {
    renderer.setRenderTarget(null)
    card.visible = blocker !== 0
    card.position.z = -blocker
    renderer.render(world, eye)
    mist.update(beam, eye, fog, time)
    screen.material.uniforms.range.value = range
    renderer.setRenderTarget(target)
    renderer.render(scene, eye)
    const pixel = new Uint16Array(4)
    renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel)
    const gl = renderer.getContext()
    if (gl.getError() !== 0 || gl.isContextLost()) throw Error('Scattering chart failed')
    return [...pixel.slice(0, 3)].map((v) => T.DataUtils.fromHalfFloat(v))
  }
  const full = sample(0)
  const stopped = sample(0.19)
  const partial = sample(1.1)
  const near = sample(0, 0.77)
  const thin = sample(0, 5, 0.03)
  const drift = sample(0, 5, 0.06, 4)
  const restored = sample(0)
  beam.target.position.set(0, 1, 1)
  const away = sample(0)
  beam.intensity = 0
  beam.target.position.set(0, 0, -2)
  const off = sample(0)
  renderer.setRenderTarget(null)
  target.dispose()
  beam.shadow.dispose()
  renderer.dispose()
  return { full, stopped, partial, near, thin, drift, restored, away, off }
}
