import * as T from 'three'

export type Plait = { braid: T.BufferGeometry[]; spans: T.Vector3[] }

// Terminate all three strands on a complete ring of the tube. The free end
// follows that same station. The pitch of the twist stays constant even as
// the line accelerates. No vertex positions or UV coordinates are scaled.
function feed(plait: Plait, t: number) {
  const n = plait.spans.length - 1
  const at = Math.round(n * T.MathUtils.clamp(t, 0, 1))
  for (const g of plait.braid) {
    g.setDrawRange(0, at === n ? Infinity : Math.round(g.index!.count / n) * at)
  }
  return plait.spans[at]
}

export function payOut(
  rope: T.Group,
  coils: Plait,
  hitch: Plait,
  neck: Plait,
  swivel: T.Group,
  line: Plait,
  tail: T.Group,
) {
  rope.userData.keepSeparate = true
  const fringe = tail.children.filter((strand): strand is T.Mesh => strand instanceof T.Mesh)
  const g = 9.81
  const length = -line.spans.at(-1)!.y
  const drop = Math.sqrt((2 * length) / g)
  // A rope hanging from its upper end swings as a physical pendulum.
  const omega = Math.sqrt((1.5 * g) / length)
  return (ms: number) => {
    const time = ms * 0.001
    const { smoothstep } = T.MathUtils
    feed(coils, smoothstep(time, 0, 0.548))
    feed(hitch, smoothstep(time, 0.501, 0.825))
    feed(neck, smoothstep(time, 0, 0.21))
    const fall = Math.max(0, time - 0.21)
    tail.position.copy(feed(line, (fall * fall) / (drop * drop)))
    // Before release, the loose fibres are still behind the winding.
    // A zero draw range also removes them from the interaction ray.
    for (const strand of fringe) strand.geometry.setDrawRange(0, tail.position.y < -0.039 ? Infinity : 0)
    const catchTime = Math.max(0, fall - drop)
    const damping = Math.exp(-1.892 * catchTime) * (1 - smoothstep(time, 1.887, 2.457))
    const deflection = 1 - smoothstep(fall, 0, drop)
    swivel.rotation.z = (0.116 + 0.127 * deflection) * Math.sin(omega * fall + 0.461) * damping
    swivel.rotation.x = (0.119 + 0.26 * deflection) * Math.cos(omega * fall - 0.73) * damping
    return ms < 2457
  }
}
