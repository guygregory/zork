import * as T from 'three'

// A parametric grid has duplicate vertices where the texture wraps. Share
// positions and area-weighted normals across the seam while leaving the two
// different UVs and the original triangle order intact. Call before upload.
export function wrapSurface(grid: T.PlaneGeometry, both = false) {
  const { widthSegments: cols, heightSegments: rows } = grid.parameters
  const stride = cols + 1
  const edge = (i: number) => (i % stride === cols ? i - cols : i)
  const shared = (i: number) => edge(both && i >= stride * rows ? i - stride * rows : i)
  const { position } = grid.attributes
  const original = grid.index!
  const joined = original.clone()
  for (let i = 0; i < joined.count; i++) joined.setX(i, shared(original.getX(i)))
  function stitch(attribute: T.BufferAttribute | T.InterleavedBufferAttribute) {
    for (let j = 0; j <= rows; j++) {
      const i = j * stride + cols
      attribute.setXYZ(i, attribute.getX(i - cols), attribute.getY(i - cols), attribute.getZ(i - cols))
    }
    if (both)
      for (let i = 0; i < stride; i++) {
        attribute.setXYZ(rows * stride + i, attribute.getX(i), attribute.getY(i), attribute.getZ(i))
      }
  }
  stitch(position)
  grid.setIndex(joined)
  grid.computeVertexNormals()
  stitch(grid.attributes.normal)
  grid.setIndex(original)
}
