// A spring tray behind the rural mailbox door. Express every pose as
// a function of one travel coordinate so the reverse trip also clears
// the bottom of the lid before the hinge starts to close.
const ease = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export const deliveryTime = 812
export function postPose(t: number) {
  const release = ease(t, 0, 0.641)
  const feed = ease(t, 0.514, 1)
  const signal = ease(t, 0.095, 0.789)
  // A softer stop for the sheet-metal door and the flag at their rests.
  const rebound = (q: number) => (q > 0 && q < 1 ? Math.sin(q * Math.PI * 2) * Math.sin(q * Math.PI) : 0)
  return {
    door: 1.656 * release + 0.031 * rebound((t - 0.641) / 0.359),
    flag: -0.14 - (Math.PI * 0.5 - 0.14) * signal - 0.034 * rebound((t - 0.789) / 0.211),
    tray: 0.171 + 0.369 * feed,
  }
}
