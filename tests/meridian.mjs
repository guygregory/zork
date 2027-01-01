// Force the longitude seam through the middle of a black band on a
// white panorama. One wrong mip selection on a 2x2 pixel quad turns it
// into a dotted white line. Check the band and a bright control patch.
export async function meridian() {
  const { T } = await import('/src/penumbra.ts')
  const { sky } = await import('/src/alpine.ts')
  const renderer = new T.WebGLRenderer()
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  const w = 510,
    h = 242
  renderer.setSize(w, h, false)
  const camera = new T.PerspectiveCamera(58, w / h, 0.1, 200)
  camera.rotation.x = 0.723
  const gl = renderer.getContext()
  const pixels = new Uint8Array(w * h * 4)
  const results = []
  for (const evening of [0, 1]) {
    const scene = new T.Scene()
    scene.fog = new T.FogExp2()
    const sun = new T.DirectionalLight()
    sun.position.set(0.012, 0.68, 1)
    sky({ scene, lightField: { sun } }, evening)
    const dome = scene.children[0]
    const data = new Uint8Array(512 * 256 * 4).fill(255)
    const longitude = evening ? 0.1377 : 0.101
    for (let x = 0; x < 512; x++)
      if (Math.abs(x / 512 - longitude) < 0.044) {
        for (let y = 0; y < 256; y++) {
          const i = (y * 512 + x) * 4
          data[i] = data[i + 1] = data[i + 2] = 0
        }
      }
    const tex = new T.DataTexture(data, 512, 256)
    const sampler = dome.material.uniforms.env.value
    tex.wrapS = sampler.wrapS
    tex.wrapT = sampler.wrapT
    tex.anisotropy = sampler.anisotropy
    tex.generateMipmaps = true
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.magFilter = T.LinearFilter
    tex.needsUpdate = true
    dome.material.uniforms.env.value = tex
    let seam = 0,
      elsewhere = 255
    for (let i = -2; i <= 2; i++) {
      camera.rotation.y = 0.0047 * i
      renderer.render(scene, camera)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      for (let y = 103; y <= 151; y++) {
        const base = y * w
        for (let x = 241; x < 269; x++) seam = Math.max(seam, pixels[(base + x) * 4])
        elsewhere = Math.min(elsewhere, pixels[(base + 71) * 4])
      }
    }
    results.push({ evening, seam, elsewhere, error: gl.getError() })
    tex.dispose()
    dome.geometry.dispose()
    dome.material.dispose()
  }
  renderer.dispose()
  return results
}
