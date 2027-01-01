import bank from './responses.json'
import { impulse } from './impulse'

const returns: Record<string, string> = bank

// Some recordings contain much more energy under 25 Hz than in the
// audible band. Recover headroom ahead of the limiter. The two pole pairs
// of a 38 Hz Butterworth high-pass leave even 80 Hz within 0.02 dB.
// Web Audio specifies Q for high- and low-pass sections in decibels.
export function filterRumble(audio: BaseAudioContext, input: AudioNode, output: AudioNode) {
  const stages = [Math.PI / 8, (3 * Math.PI) / 8].map((angle) => {
    const filter = audio.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 38
    filter.Q.value = -20 * Math.log10(2 * Math.cos(angle))
    return filter
  })
  input.connect(stages[0]).connect(stages[1]).connect(output)
  return stages
}

// Keep the direct, spatialised voice in the dry path. Only effects feed
// the room. The score and the location recordings have their own space.
// The player's effects volume sits after the sum of dry and reflected
// sound, so lowering the slider also quiets a tail already in flight.
export function reflections(audio: AudioContext, input: GainNode, output: GainNode) {
  let room = -1
  let current: { node: ConvolverNode; amount: GainNode } | undefined
  return function listen(id: number) {
    if (id === room) return
    room = id
    const t = audio.currentTime
    if (current) {
      const { node, amount } = current
      current = undefined
      input.disconnect(node)
      amount.gain.cancelScheduledValues(t)
      amount.gain.setTargetAtTime(0, t, 0.093)
      setTimeout(() => {
        node.disconnect()
        amount.disconnect()
      }, 620)
    }
    if (!returns[id]) return
    try {
      const cells = Uint8Array.from(atob(returns[id]), (v) => v.charCodeAt(0))
      const channels = impulse(cells, audio.sampleRate, id + 1349)
      if (!channels) return
      const buffer = audio.createBuffer(2, channels[0].length, audio.sampleRate)
      buffer.getChannelData(0).set(channels[0])
      buffer.getChannelData(1).set(channels[1])
      const node = audio.createConvolver()
      node.normalize = false
      node.buffer = buffer
      const amount = audio.createGain()
      amount.gain.setValueAtTime(0, t)
      amount.gain.setTargetAtTime(1, t, 0.032)
      input.connect(node).connect(amount).connect(output)
      current = { node, amount }
    } catch {
      // Some browsers have no convolver. All direct cues are still audible.
    }
  }
}
