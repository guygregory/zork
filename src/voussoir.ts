import { Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// A voussoir is a wedge-shaped block in an arch. Here the arch lies
// horizontally. In the block's local frame positive Z points outwards.
export function voussoir(radius: number, count: number) {
  const width = 2 * radius * Math.tan(Math.PI / count)
  const shape = new RoundedBoxGeometry(width, 0.713, 0.38, 2, 0.012)
  const { position, normal } = shape.attributes
  const n = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    position.setX(i, (x * (radius + z)) / radius)
    // Inverse transpose of the taper, retaining the smooth cut edges.
    n.fromBufferAttribute(normal, i)
    n.z -= (n.x * x) / (radius + z)
    n.x *= radius / (radius + z)
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return shape
}
