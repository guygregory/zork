import * as T from 'three'

export type Opening = (x: number, z: number) => boolean

// Clip a tessellated height field before deriving its normals. Adjacent
// triangles share each cut edge's exact intersection, including the UVs
// and the rock tint. This also keeps the shadow caster watertight along
// the diagonal of each grid cell.
export function carve(plane: T.PlaneGeometry, opening: Opening) {
  const index = plane.index!
  const position = plane.attributes.position
  const count = position.count
  const outside = new Uint8Array(count)
  for (let i = 0; i < count; i++) outside[i] = Number(opening(position.getX(i), position.getZ(i)))

  type Cut = { a: number; b: number; t: number }
  const cuts: Cut[] = []
  const edges = new Map<number, number>()
  function split(a: number, b: number) {
    const key = Math.min(a, b) * count + Math.max(a, b)
    const existing = edges.get(key)
    if (existing !== undefined) return existing
    // Search from inside the rock towards the air in either winding.
    if (outside[a]) [a, b] = [b, a]
    const x = position.getX(a),
      z = position.getZ(a)
    const dx = position.getX(b) - x,
      dz = position.getZ(b) - z
    let lo = 0,
      hi = 1
    for (let j = 0; j < 14; j++) {
      const mid = (lo + hi) * 0.5
      if (opening(x + mid * dx, z + mid * dz)) hi = mid
      else lo = mid
    }
    const t = (lo + hi) * 0.5
    // Let the rim meet an existing grid vertex instead of leaving
    // duplicate vertices and slivers smaller than a float can resolve.
    let cut = t < 0.001 ? a : b
    if (t >= 0.001 && t <= 0.999) {
      cut = count + cuts.length
      cuts.push({ a, b, t })
    }
    edges.set(key, cut)
    return cut
  }

  const faces: number[] = []
  // Keep the cut edges in face order. A shaft can then start at each
  // exact vertex and wind the opposite way along its shared lip.
  const rim = new Map<number, number>()
  function emit(a: number, b: number, c: number) {
    if (a !== b && b !== c && a !== c) faces.push(a, b, c)
  }
  for (let i = 0; i < index.count; i += 3) {
    let a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    const n = outside[a] + outside[b] + outside[c]
    if (n === 3) continue
    if (n === 0) {
      faces.push(a, b, c)
      continue
    }
    // Rotate so a is on one side of the cut and b,c on the other.
    if (outside[a] === outside[b]) [a, b, c] = [c, a, b]
    else if (outside[a] === outside[c]) [a, b, c] = [b, c, a]
    const u = split(a, b),
      v = split(a, c)
    if (u !== v) {
      if (outside[a]) rim.set(v, u)
      else rim.set(u, v)
    }
    if (outside[a]) {
      emit(u, b, c)
      emit(u, c, v)
    } else emit(a, u, v)
  }
  plane.setIndex(faces)
  for (const [name, source] of Object.entries(plane.attributes)) {
    const size = source.itemSize
    const data = new Float32Array((count + cuts.length) * size)
    if (name !== 'normal') {
      data.set(source.array)
      for (let i = 0; i < cuts.length; i++) {
        const { a, b, t } = cuts[i]
        for (let j = 0; j < size; j++) {
          data[(count + i) * size + j] = (1 - t) * data[a * size + j] + t * data[b * size + j]
        }
      }
    }
    plane.setAttribute(name, new T.BufferAttribute(data, size))
  }
  return rim
}

// An arch may run out through the edge of the mesh. Only the closed
// contours carry on up through the stone.
export function contours(geo: T.BufferGeometry, edges: Map<number, number>) {
  const loops: T.Vector3[][] = []
  while (edges.size) {
    const first = edges.keys().next().value!
    let i = first
    const ring: T.Vector3[] = []
    do {
      ring.push(new T.Vector3().fromBufferAttribute(geo.attributes.position, i))
      const next = edges.get(i)
      if (next === undefined) break
      edges.delete(i)
      i = next
    } while (i !== first)
    if (i === first && ring.length >= 3) loops.push(ring)
  }
  return loops
}
