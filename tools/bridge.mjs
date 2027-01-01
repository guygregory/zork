// An airborne probe at the summit sees mostly open sky. Clear glass is
// deliberately absent from the opaque export, but the brasswork and the
// partial coverage of the coloured steps are significant this close to it.
// Use the actual transformed geometry. Both landings can see an intangible
// bow, so only the permanent crossing gets these transport surfaces.
import * as T from 'three'

function crystal() {
  // An alpha-tested, stratified screen gives the tracer fractional cover
  // without treating the luminous, translucent crystal as a solid bridge.
  // One cell corresponds to about eleven millimetres along the flight.
  const n = 96
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(n, n)
  const gradient = [0xf1563c, 0xfc8834, 0xfcd940, 0x75cc69, 0x59ddd8, 0x718cee, 0xb968e7]
  let seed = 202
  function next() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let y = 0; y < n; y++) {
    const t = 1 - (y + 0.5) / n
    const pos = t * (gradient.length - 1),
      j = Math.floor(pos)
    const c = new T.Color(gradient[j]).lerp(new T.Color(gradient[j + 1]), pos - j).convertLinearToSRGB()
    const alpha = 0.376 * T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, 0.098)
    for (let x = 0; x < n; x++) {
      image.data.set([255 * c.r, 255 * c.g, 255 * c.b, next() < alpha ? 255 : 0], 4 * (y * n + x))
    }
  }
  ctx.putImageData(image, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.repeat.x = 92
  map.wrapS = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, alphaTest: 0.5, emissive: 0x55484b })
}

// The glass body and its brass collars share a draw call, with a per
// vertex mixing weight. Retain the opaque facets of the cast metal.
export function brasses(geometry) {
  const indices = geometry.index.array
  const mix = geometry.getAttribute('filigree')
  const select = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (mix.getY(a) + mix.getY(b) + mix.getY(c) >= 3 * 0.6775) select.push(a, b, c)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', geometry.getAttribute('position'))
  g.setIndex(select)
  return g
}

export function traceCrossing(room, visit) {
  let rails = 0,
    deck = 0
  room.traverse((node) => {
    if (node.userData.id !== 59) return
    node.traverseVisible((part) => {
      if (!part.isMesh) return
      let proxy
      if (part.geometry.hasAttribute('filigree')) {
        const g = brasses(part.geometry)
        if (!g.index.count) throw Error('No metal in the banister')
        proxy = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xe9ae57 }))
        rails++
      } else if (part.material.uniforms?.surface?.value === 1 && part.geometry.hasAttribute('runNumber')) {
        proxy = new T.Mesh(part.geometry, crystal())
        deck++
      } else return
      proxy.matrixWorld.copy(part.matrixWorld)
      visit(proxy)
    })
  })
  if (rails !== 1 || deck !== 1) throw Error('Expected one solid crossing and one banister at the crest')
}
