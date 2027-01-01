// Gravity and linear drag, starting at the crest with no vertical velocity.
// Distances below the lip are positive. The shader follows this closed form.
export function descent(elapsed: number, terminal: number) {
  const relaxation = terminal / 9.81
  return terminal * (elapsed + relaxation * Math.expm1(-elapsed / relaxation))
}

// The free-fall time is a lower bound. Once the drop has had one relaxation
// time to accelerate it is ahead of the line v(t - tau). The upper bound
// remains valid for short falls too.
export function sprayDuration(rise: number, terminal: number) {
  let a = Math.sqrt((2 * rise) / 9.81)
  let b = rise / terminal + terminal / 9.81
  for (let step = 0; step < 20; step++) {
    const t = 0.5 * (a + b)
    if (descent(t, terminal) < rise) a = t
    else b = t
  }
  return 0.5 * (a + b)
}
