import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { carve, contours } from '../src/aperture.ts'

for (const reversed of [false, true])
  test(
    'a curved ' + (reversed ? 'ceiling' : 'floor') + ' aperture has a sealed rim and continuous shading',
    () => {
      const geo = new T.PlaneGeometry(6, 6, 60, 60)
      geo.rotateX(-Math.PI * 0.5)
      if (reversed) {
        const idx = geo.index.array
        for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]
      }
      const src = geo.attributes.position
      const rgb = new Float32Array(src.count * 3)
      for (let i = 0; i < src.count; i++) {
        const y = 0.428 * src.getX(i) - 0.21 * src.getZ(i)
        src.setY(i, y)
        rgb.set([0.1 * y + 0.5, 0.795 - 0.1 * y, 0.12], i * 3)
      }
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
      const cut = carve(geo, (x, z) => x * x + z * z < 1)
      geo.computeVertexNormals()
      const { position, uv, color, normal } = geo.attributes
      const edges = new Map()
      const p = new T.Vector3(),
        v = new T.Vector3(),
        w = new T.Vector3()
      let area = 0
      for (let i = 0; i < geo.index.count; i += 3) {
        const [a, b, c] = geo.index.array.subarray(i, i + 3)
        p.fromBufferAttribute(position, a)
        v.fromBufferAttribute(position, b).sub(p)
        w.fromBufferAttribute(position, c).sub(p)
        const face = v.cross(w).y
        assert.ok(reversed ? face < 0 : face > 0)
        area += Math.abs(face) * 0.5
        for (const [s, t] of [
          [a, b],
          [b, c],
          [c, a],
        ]) {
          const key = Math.min(s, t) * position.count + Math.max(s, t)
          if (edges.has(key)) {
            assert.deepEqual(edges.get(key), [t, s])
            edges.delete(key)
          } else edges.set(key, [s, t])
        }
      }
      assert.ok(Math.abs(area - 36 + Math.PI) < 0.006, area)
      const rim = new Map()
      for (const [s, t] of edges.values()) {
        const { x, y, z } = p.fromBufferAttribute(position, s)
        if (Math.max(Math.abs(x), Math.abs(z)) > 2.999) continue
        assert.ok(Math.abs(Math.hypot(x, z) - 1) < 0.00017)
        assert.ok(Math.abs(y - 0.428 * x + 0.21 * z) < 1e-6)
        assert.ok(Math.abs(uv.getX(s) - (0.5 + x / 6)) < 1e-6)
        assert.ok(Math.abs(uv.getY(s) - (0.5 - z / 6)) < 1e-6)
        assert.ok(Math.abs(color.getX(s) - (0.5 + 0.1 * y)) < 1e-6)
        assert.ok(Math.abs(normal.getY(s)) > 0.89)
        assert.ok(!rim.has(s))
        rim.set(s, t)
      }
      assert.ok(rim.size > 90)
      assert.deepEqual(cut, rim)
      const loops = contours(geo, cut)
      assert.equal(loops.length, 1)
      assert.equal(loops[0].length, rim.size)
      const start = rim.keys().next().value
      let point = start
      do {
        const next = rim.get(point)
        assert.ok(rim.delete(point))
        point = next
      } while (point !== start)
      assert.equal(rim.size, 0)
      geo.dispose()
    },
  )
