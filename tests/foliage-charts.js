import * as T from 'three'
import { cutoutCoverage } from '../src/coverage.ts'

// Use an actual cutout atlas. The magnified, unfiltered draw is integrated
// over each pixel in JS and serves as the reference for a moving branch.
export async function foliageCharts() {
  const renderer = new T.WebGLRenderer({ antialias: false })
  const gl = renderer.getContext()
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera.position.z = 2
  const map = await new T.TextureLoader().loadAsync('/materials/beech.webp')
  map.minFilter = map.magFilter = T.LinearFilter
  map.generateMipmaps = false
  map.offset.set(0.548, 0.366)
  map.repeat.set(0.305, 0.611)
  const create = () => {
    const m = new T.MeshBasicMaterial({ map, alphaTest: 0.405 })
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb=vec3(1.);',
      )
    }
    return m
  }
  const binary = create(),
    smooth = create()
  const branch = new T.Mesh(new T.PlaneGeometry(1.366, 1.773), smooth)
  branch.rotation.z = 0.328
  scene.add(branch)
  cutoutCoverage(scene, false)
  cutoutCoverage(scene, false)
  const size = 128,
    k = 6
  const target = (n) => new T.WebGLRenderTarget(n, n)
  const high = target(size * k),
    low = target(size),
    sampled = target(size)
  sampled.samples = 4
  function read(m, fbo) {
    branch.material = m
    renderer.setRenderTarget(fbo)
    renderer.render(scene, camera)
    const n = fbo.width
    const pixels = new Uint8Array(n * n * 4)
    renderer.readRenderTargetPixels(fbo, 0, 0, n, n, pixels)
    return pixels
  }
  let area = 0,
    change = 0,
    old = 0,
    err = 0,
    intermediate = 0,
    single = 0
  for (let j = 0; j < 6; j++) {
    branch.position.x = (j * 2) / size / 6
    const truth = read(binary, high)
    const hard = read(binary, sampled)
    const aa = read(smooth, sampled)
    const solo = read(smooth, low)
    const basic = read(binary, low)
    for (let row = 0; row < size; row++)
      for (let col = 0; col < size; col++) {
        const i = (row * size + col) * 4
        if (aa[i] > 0 && aa[i] < 255) intermediate++
        single += Math.abs(solo[i] - basic[i])
        let ideal = 0
        for (let y = row * k; y < (row + 1) * k; y++)
          for (let x = col * k; x < (col + 1) * k; x++) ideal += truth[4 * (size * k * y + x)]
        ideal /= k * k
        area += ideal
        change += aa[i] - ideal
        old += Math.abs(hard[i] - ideal)
        err += Math.abs(aa[i] - ideal)
      }
  }
  const error = gl.getError()
  for (const r of [binary, smooth, branch.geometry, map, high, low, sampled]) r.dispose()
  renderer.dispose()
  return { error, single, intermediate, coverage: change / area, before: old / area, after: err / area }
}
