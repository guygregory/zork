export type Site = [number, number]

// Cut the wall once. Both sides of each fracture use the same bisector.
// This keeps the intact face closed right up to the moment of impact.
export function fracture(sites: Site[], width: number, height: number) {
  return sites.map(([x, y]) => {
    let points: Site[] = [
      [-width, 0],
      [width, 0],
      [width, height],
      [-width, height],
    ]
    for (const [u, v] of sites) {
      if (x === u && y === v) continue
      const nx = u - x,
        ny = v - y,
        limit = (u * u + v * v - x * x - y * y) * 0.5
      const kept: Site[] = []
      let a = points[points.length - 1]
      let d = a[0] * nx + a[1] * ny - limit
      for (const b of points) {
        const e = b[0] * nx + b[1] * ny - limit
        if (d > 0 !== e > 0) {
          kept.push([a[0] + ((b[0] - a[0]) * d) / (d - e), a[1] + ((b[1] - a[1]) * d) / (d - e)])
        }
        if (e <= 0) kept.push(b)
        a = b
        d = e
      }
      points = kept
    }
    return points
  })
}
