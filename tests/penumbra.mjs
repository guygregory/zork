// View the same two occluders from the floor. Both are a straight edge,
// one 8 cm above the receiver and one 8 m away in the parallel sun view.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { meridian } from './meridian.mjs'

const server = await createServer({
  server: { host: '127.0.0.1', port: +process.env.PORT || 5225, hmr: false, strictPort: true },
  logLevel: 'error',
  // Use the exact Three.js runtime resolved by Vite for the scene. The
  // material decorator checks class identity as well as shader features.
  plugins: [
    {
      name: 'solar-test',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/penumbra.ts')) return code + '\nexport { T }'
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(-1050))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  const result = await page.evaluate(async () => {
    const { T, sunlight, waterSun, diskUniforms } = await import('/src/penumbra.ts')
    const renderer = new T.WebGLRenderer()
    renderer.outputColorSpace = T.LinearSRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    const width = 640,
      height = 320
    renderer.setSize(width, height, false)
    const gl = renderer.getContext()
    const scene = new T.Scene()
    const floor = new T.Mesh(new T.PlaneGeometry(4, 3), new T.MeshLambertMaterial())
    floor.receiveShadow = true
    scene.add(floor)
    const sun = new T.DirectionalLight(0xffffff, Math.PI)
    sun.position.set(0, 0, 18)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { near: 0.2, far: 90, left: -3.2, right: 3.2, top: 3.2, bottom: -3.2 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.radius = 2.45
    sun.shadow.bias = -0.00008
    sun.shadow.normalBias = 0.014
    sun.shadow.camera.layers.enable(2)
    scene.add(sun, sun.target)
    const camera = new T.OrthographicCamera(-1.28, 1.28, 0.64, -0.64, 0.1, 50)
    camera.position.z = 3
    const plates = []
    for (const [sign, gap] of [
      [-1, 0.08],
      [1, 8],
    ]) {
      const plate = new T.Mesh(new T.BoxGeometry(2, 1, 0.026), new T.MeshStandardMaterial())
      plate.position.set(-1, sign * 0.5, gap)
      plate.layers.set(2)
      plate.castShadow = true
      plates.push(plate)
      scene.add(plate)
    }
    // Only one caster sways. It starts at ground level and then moves
    // to canopy height. Keep the same shadow map through the wind cycle.
    const size = plates[0].geometry.attributes.position.count
    plates[0].geometry.setAttribute(
      'flexibility',
      new T.Float32BufferAttribute(new Float32Array(size).fill(1), 1),
    )
    const time = { value: 0 }
    let high = true,
      passes = 0
    plates[0].onBeforeShadow = () => passes++
    sunlight(scene, sun, () => high, time)
    if (!floor.material.customProgramCacheKey().endsWith(':solar'))
      throw Error('Shadow hook was not installed')
    const image = new Uint8Array(4 * width * height)
    const draw = () => {
      renderer.render(scene, camera)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, image)
      return [80, 240].map((row) => {
        const curve = []
        for (let x = 280; x < 360; x++) {
          let v = 0
          for (let y = row - 24; y < row + 24; y++) v += image[(y * width + x) * 4]
          curve.push(Math.round(v / 48))
        }
        const edge = curve.filter((v) => v > 24 && v < 231)
        return { width: edge.length, dark: curve[0], bright: curve.at(-1), profile: curve.slice(28, 52) }
      })
    }
    const soft = draw()
    high = false
    const fixed = draw()
    high = true
    plates[0].position.z = 8
    plates[1].position.z = 0.08
    const moved = draw()
    sun.shadow.autoUpdate = false
    const last = passes
    time.value = Math.PI / (2 * 2.35 * 0.93)
    const left = draw()
    time.value *= 3
    const right = draw()
    high = false
    const still = draw()
    time.value = 0
    const settled = draw()
    // Substitute the water receiver without changing either occluder
    // or refreshing its cached depth. Check incident and submerged rays.
    const plane = floor.material
    floor.material = new T.ShaderMaterial({
      uniforms: {
        ...diskUniforms(sun.shadow),
        shadow: { value: sun.shadow.map.depthTexture },
        lightView: { value: sun.shadow.matrix },
        hasShadow: { value: 1 },
        through: { value: false },
      },
      vertexShader: `
        varying vec3 sh;
        uniform mat4 lightView;
        void main(){
          sh=(lightView*modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying vec3 sh;
        uniform highp sampler2DShadow shadow;
        uniform float hasShadow;
        uniform bool through;
        ${waterSun}
        void main(){
          float lit=incidentSun(sh);
          gl_FragColor=vec4(vec3(through?transmittedSun(sh):lit),1.);
        }
      `,
    })
    const water = draw()
    floor.material.uniforms.through.value = true
    const submerged = draw()
    floor.material.dispose()
    plane.dispose()
    const error = gl.getError()
    sun.shadow.dispose()
    renderer.dispose()
    return { soft, fixed, moved, error, left, right, still, settled, water, submerged, extra: passes - last }
  })
  if (process.env.STATS) console.log(JSON.stringify(result))
  assert.deepEqual(errors, [])
  assert.equal(result.error, 0)
  for (const { dark, bright } of [
    ...result.soft,
    ...result.fixed,
    ...result.moved,
    ...result.water,
    ...result.submerged,
  ]) {
    assert.ok(dark <= 1 && bright >= 249, 'An occluder must shadow only the left side')
  }
  const sizes = (values) => values.map((v) => v.width)
  const [contact, distant] = sizes(result.soft)
  assert.ok(contact >= 1 && contact <= 4 && distant >= 3 * contact && distant >= 8)
  const [a, b] = sizes(result.fixed)
  assert.ok(Math.abs(a - b) <= 1 && a >= contact && b < distant)
  assert.ok(Math.abs(result.moved[0].width - distant) <= 1 && Math.abs(result.moved[1].width - contact) <= 1)
  for (const [far, near] of [sizes(result.water), sizes(result.submerged)]) {
    assert.ok(far >= 7 && near <= 3 && far >= 3 * near, 'Water edge widths ' + [far, near])
  }
  console.log('Water edge widths in pixels', { surface: sizes(result.water), bed: sizes(result.submerged) })
  assert.equal(result.extra, 0, 'Should reuse the shadow depth map')
  assert.deepEqual(result.left[1], result.right[1])
  assert.deepEqual(result.still, result.settled)
  const centre = (v) => v.profile.reduce((x, c) => x + c / 255, 0)
  const shift = centre(result.left[0]) - centre(result.right[0])
  assert.ok(shift > 1.5 && shift <= 7, 'Canopy edge shift ' + shift)
  console.log('Moving edge shift in pixels', shift.toFixed(2))
  console.log('Shadow edge widths in pixels', { contact, distant, fixed: [a, b], moved: sizes(result.moved) })
  const skies = await page.evaluate(meridian)
  console.log('Panorama seam and control pixels', skies)
  assert.deepEqual(errors, [])
  for (const { seam, elsewhere, error } of skies) {
    assert.equal(error, 0)
    assert.ok(seam <= 2 && elsewhere >= 250)
  }
} finally {
  await browser.close()
  await server.close()
}
