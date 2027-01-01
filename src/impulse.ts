// Each pair of bytes stores reflected energy at low and high frequencies.
// The geometry tracer resolves the early arrivals most finely. The tail
// can use much wider cells once there are many paths of similar length.
export function endTime(bin: number) {
  return (bin < 48 ? (bin + 1) * 2 : bin < 80 ? 96 + (bin - 47) * 8 : 352 + (bin - 79) * 24) * 0.001
}

const energy = (code: number) => (code === 0 ? 0 : 10 ** ((code - 255) / 30))

// Reconstruct a diffuse pressure response at the device's native sample
// rate. Use uncorrelated phases at the two ears. A shelving filter follows
// the ratio of the two traced bands. Its level depends on the energy per
// sample, so changing sample rate or bin width does not change the mix.
export function impulse(pairs: Uint8Array, rate: number, seed: number) {
  const bins = pairs.length / 2
  if (!bins || pairs.length % 2 || bins > 128) return
  const count = Math.round(endTime(bins - 1) * rate)
  const ear = [new Float32Array(count), new Float32Array(count)]
  const decay = Math.exp((-2 * Math.PI * 1560) / rate)
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  let strength = 0
  for (let k = 0; k < pairs.length; k += 2) strength += energy(pairs[k])
  if (!strength) return
  const level = 0.284 / Math.sqrt(1 + strength * 0.811)
  for (const samples of ear) {
    let low = 0,
      at = 0
    for (let bin = 0; bin < bins; bin++) {
      const end = Math.round(endTime(bin) * rate)
      const scale = level * Math.sqrt(6 / (end - at))
      const bass = scale * Math.sqrt(energy(pairs[2 * bin]))
      const treble = scale * Math.sqrt(energy(pairs[2 * bin + 1]))
      for (; at < end; at++) {
        const pressure = random() - random()
        low = low * decay + (1 - decay) * pressure
        const taper = Math.min(1, (count - 1 - at) / (rate * 0.023))
        samples[at] = (treble * pressure + (bass - treble) * low) * taper
      }
    }
  }
  return ear
}
