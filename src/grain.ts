import * as T from 'three'

// A seamless four-octave field. Channels represent fine pitting, weathering,
// damp patches and their small-scale fluctuations. Fixed on the world, never
// on the camera. The water shader uses two differently moving copies.
function noiseField() {
  let seed = 40812
  const next = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  const n = 256,
    values = new Uint8Array(n * n * 4)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const mix = T.MathUtils.lerp
  const layers = [4, 8, 16, 32, 64, 128].map((div) => {
    const samples = Array.from({ length: div * div }, next)
    const lookup = (x: number, y: number) => samples[(x % div) + (y % div) * div]
    return (x: number, y: number) => {
      const u = (x * div) / n,
        v = (y * div) / n,
        i = Math.floor(u),
        j = Math.floor(v)
      const a = smooth(u - i),
        b = smooth(v - j)
      return mix(mix(lookup(i, j), lookup(i + 1, j), a), mix(lookup(i, j + 1), lookup(i + 1, j + 1), a), b)
    }
  })
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [a, b, c, d, e, f] = layers.map((fn) => fn(x, y))
      const q = (y * n + x) * 4
      values[q] = next() * 255
      values[q + 1] = (f * 0.19 + e * 0.31 + d * 0.5) * 255
      values[q + 2] = (a * 0.43 + b * 0.27 + c * 0.14 + d * 0.09 + e * 0.05 + f * 0.02) * 255
      values[q + 3] = (c * 0.73 + f * 0.27) * 255
    }
  const noise = new T.DataTexture(values, n, n)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.magFilter = T.LinearFilter
  noise.generateMipmaps = true
  noise.needsUpdate = true
  return noise
}
export const grain = noiseField()

export function catchmentOffset(zone: number) {
  return new T.Vector2(Math.sin(zone * 4.7129) * 5.436, Math.sin(zone * 1.26) * 5.128)
}

// Evaluate the wet floor at a planted shoe. Match the base mip's linear
// filtering, repeating UVs and half-texel offset without a GPU readback.
function sample(u: number, v: number) {
  const { width: n, data } = grain.image
  const x = u * n - 0.5,
    y = v * n - 0.5
  const i = Math.floor(x),
    j = Math.floor(y),
    mix = T.MathUtils.lerp
  const at = (a: number, b: number, c: number) => data![((b & (n - 1)) * n + (a & (n - 1))) * 4 + c] / 255
  const channel = (c: number) =>
    mix(mix(at(i, j, c), at(i + 1, j, c), x - i), mix(at(i, j + 1, c), at(i + 1, j + 1, c), x - i), y - j)
  return { g: channel(1), b: channel(2) }
}
export function wetFloor(shift: T.Vector2, u: number, v: number) {
  const x = u + shift.x,
    z = v + shift.y
  const coarse = sample(x * 0.156 + 0.331, z * 0.156 + 0.676),
    detail = sample(x * 0.633, z * 0.633)
  const dirt = coarse.b * 0.63 + detail.b * 0.27 + detail.g * 0.1
  const pools = coarse.b * 0.746 + detail.b * 0.171 + 0.041 * detail.g + 0.042 * coarse.g
  return { edge: 0.3275 - 0.213 * (dirt - 0.51), pools }
}
export function wetBoot(zone: number, moisture: number, foot: { u: number; v: number; nearest: number }) {
  const { edge, pools } = wetFloor(catchmentOffset(zone), foot.u, foot.v)
  return foot.nearest < edge || (moisture > 0.32 && pools > 0.716 - 0.37 * moisture)
}
