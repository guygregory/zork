// Horizontal wave vector in radians per metre, amplitude in metres and
// intrinsic frequency in radians per second. Flow advects the whole field.
const trains = [
  [0.67, 1.018, 0.029, 1.287],
  [1.84, 2.23, 0.024, 1.42],
  [-2.514, 3.827, 0.0116, 0.872],
  [4.764, 1.738, 0.006, 2.37],
  [-0.184, 5.834, 0.00613, 2.891],
]
export const displacement = trains.map(([x, z, a, w]) => `wave(p,vec2(${x},${z}),${a}*chop,${w});`).join('\n')

// Fit a supporting plane to the water below a floating body. Integrating
// each sine over a rectangle gives the mean at its centre. First moments
// give the pitch and roll, so short waves have less leverage on the boat
// than on the little anchored buoy. This has no variable time step.
const sinc = (p: number) => (Math.abs(p) < 0.001 ? 1 - (p * p) / 6 : Math.sin(p) / p)
const slope = (p: number) => (Math.abs(p) < 0.001 ? p : (3 * (sinc(p) - Math.cos(p))) / p)
export function flotation(
  flow: [number, number],
  chop: number,
  x: number,
  z: number,
  yaw: number,
  beam: number,
  length: number,
) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const terms = trains.map(([kx, kz, a, w]) => {
    const u = ((kx * c - kz * s) * beam) / 2,
      v = ((kx * s + kz * c) * length) / 2
    const h = a * chop
    return {
      phase: kx * x + kz * z,
      rate: w + kx * flow[0] + kz * flow[1],
      level: h * sinc(u) * sinc(v),
      dx: (h * slope(u) * sinc(v) * 2) / beam,
      dz: (h * slope(v) * sinc(u) * 2) / length,
    }
  })
  const pose = { height: 0, pitch: 0, roll: 0 }
  return (seconds: number) => {
    let y = 0,
      dx = 0,
      dz = 0
    for (const t of terms) {
      const phase = t.phase - seconds * t.rate
      const angle = Math.cos(phase)
      y += t.level * Math.sin(phase)
      dx += t.dx * angle
      dz += t.dz * angle
    }
    pose.height = y
    pose.pitch = -Math.atan(dz)
    pose.roll = Math.atan(dx)
    return pose
  }
}
