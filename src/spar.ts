import * as T from 'three'
import { seeded, type Kit } from './craft'
import { chipSeed } from './chips'
import { reuse } from './visit'

// Calcite has three equal cleavage axes. Alternate long and short faces
// around a scalenohedral tip. Split the vertices at every change of plane
// so individual faces, even on a tiny crystal, can pick up the lantern.
function crystal() {
  const points: number[] = [],
    colors: number[] = [],
    uv: number[] = []
  const ring = (i: number, level: number) => {
    const a = (i * Math.PI) / 3
    const r = level === 0 ? 0.296 : 0.496
    return [
      r * Math.sin(a) + 0.095 * level,
      level === 0 ? 0 : 0.59 + 0.122 * Math.cos(i * Math.PI),
      r * Math.cos(a),
    ]
  }
  const face = (a: number[], b: number[], c: number[], shade: number) => {
    for (const [x, y, z] of [a, b, c]) {
      const v = (0.122 + 0.878 * Math.sqrt(y)) * shade
      points.push(x, y, z)
      colors.push(v, v * (0.754 + y * 0.246), v * (0.528 + y * 0.466))
      uv.push((x + 0.37 * z) * 0.36, y * 0.87)
    }
  }
  const point = [0.142, 1, 0.057]
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6
    const a = ring(i, 0),
      b = ring(next, 0),
      c = ring(next, 1),
      d = ring(i, 1)
    const shade = 0.779 + 0.139 * Math.cos(i * 3.643)
    face(a, b, c, shade)
    face(a, c, d, shade)
    face(d, c, point, 1)
    face([0.0, 0, 0.0], b, a, 0.5)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

// On the wet fringes of the maze clusters of small crystals grow out of
// the older, opaque limestone. These are surface detail. Like the chips
// at their feet, they have no bearing on exits or on the random sequence
// used to build the surrounding rock.
export function spar(k: Kit, anchors: number[][]) {
  if (!k.stock || !anchors.length) return
  const { random } = seeded(k, 472583 + k.lightField.room)
  const g = reuse(k, 'spar', crystal)
  const mat = k.mat(0xfff3d8, 'marble_cliff_02', 0.534).clone()
  mat.vertexColors = true
  mat.userData.spar = true
  mat.normalScale.set(0.036, 0.091)
  mat.roughness = 0.197
  mat.metalness = 0.046
  const fans = new T.InstancedMesh(g, mat, anchors.length * 36)
  fans.name = 'Calcite'
  fans.userData.fixedInstances = fans.userData.noBake = true
  fans.castShadow = fans.receiveShadow = true
  fans.count = 0
  const transform = new T.Object3D()
  const color = new T.Color()
  for (const [x, z] of anchors) {
    const bearing = Math.atan2(z, x)
    for (let l = 0; l < 3; l++) {
      const look = bearing + (random() - 0.5) * 2.65
      const offset = 0.144 + 0.376 * random()
      const cx = x - offset * Math.cos(look),
        cz = z - offset * Math.sin(look)
      const h = 0.147 + 0.34 * random() ** 1.6
      chipSeed(k, cx, cz, h * 0.771)
      for (let i = 0; i < 12; i++) {
        const angle = i * 2.39996 + look
        const arm = Math.sqrt(i / 12)
        const reach = arm * h * 0.44
        const length = Math.max(0.061, h * (1 - 0.546 * arm) * (0.784 + 0.53 * random()))
        const w = length * (0.122 + 0.225 * random())
        transform.position.set(cx + reach * Math.cos(angle), -0.029, cz + reach * Math.sin(angle))
        transform.scale.set(w, length, w * (0.651 + random() * 0.572))
        transform.rotation.set(
          0.081 + arm * (0.27 + 0.81 * random()),
          1.571 - angle,
          random() * 0.317 - 0.181,
          'YXZ',
        )
        transform.rotateY(random() * 6.283)
        transform.updateMatrix()
        fans.setMatrixAt(fans.count, transform.matrix)
        const strength = 0.74 + 0.678 * random()
        fans.setColorAt(
          fans.count++,
          color.setRGB(
            strength,
            strength * (0.869 + 0.166 * random()),
            strength * (0.743 + 0.461 * random()),
          ),
        )
      }
    }
  }
  k.scene.add(fans)
}
