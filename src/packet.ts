import * as T from 'three'
import type { Kit } from './craft'

// A grocery sack is one crimped sheet. The side pleats tuck in as the
// mouth narrows, then the two layers turn over together. Open and closed
// sections keep the same topology so we can unfold it in the player's hand.
const { sin, cos, abs } = Math
const clamp = T.MathUtils.smoothstep
const cols = 56,
  rows = 35

function surface(open: boolean) {
  const vertices = [],
    colors = [],
    uv = [],
    indices = []
  for (let face = 0; face < 4; face++) {
    const narrow = face % 2 === 1,
      sign = face < 2 ? 1 : -1
    const offset = vertices.length / 3
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const shoulder = clamp(t, 0.37, 0.81)
      for (let i = 0; i <= cols; i++) {
        const a = i / cols,
          u = 2 * a - 1
        const sx = narrow ? sign : u * sign,
          sz = narrow ? -u * sign : sign
        const crease = 1 - abs(u)
        const lift = clamp(t, 0.006, 0.21)
        // Triangular folds start at the two bottom corners. Roughen the
        // intervening paper without separating neighboring panel edges.
        const delta = abs(t - 0.229 * crease)
        const diagonal = Math.max(0, 1 - delta * 32)
        const waviness = sin(sx * 7.15 + 4.11 * sz + t * 8)
        const grooves =
          0.0016 * sin(16 * sx + 11 * sz + 8 * t + 3.813 * waviness) +
          0.0013 * cos(sx * 9 - t * 7 + sz * 5) +
          0.00084 * sin(48 * t - 13 * sx - 7 * sz + 3.58 * waviness) +
          0.00051 * cos(97 * sx + 82 * sz - 44 * t)
        const crinkle = grooves * lift
        const tuck = clamp(t, 0.027, 0.213) * (0.026 + shoulder * (open ? -0.009 : 0.071))
        const pinch = open ? 1 - 0.137 * shoulder : 1 - 0.959 * shoulder
        let x = 0.182 * sx + 0.014 * t + 0.0041 * sin(9 * t + 3 * sz) * lift
        let y = 0.438 * t
        let z = 0.131 * sz * pinch + 0.005 * sin(4 * sx + t * 6.61) * lift
        if (narrow) {
          x -= sign * (tuck * crease + 0.007 * diagonal * Math.min(1, crease * 11))
        } else {
          const bulge = crease * 0.014 * sin(t * 4.6) * lift
          z +=
            sign *
            (bulge -
              0.005 * diagonal * Math.min(1, crease * 11) +
              0.005 * sin((u * 0.63 - t) * 11 + 1.9 * waviness) * crease * lift) *
            pinch
        }
        const rag = (i % 2 === 0 ? 0 : 0.0027) + 0.0013 * sin(sx * 10 + sz * 16)
        if (open) {
          y = 0.329 * t + lift * (0.01 * sin(4 * sx + 2 * sz + t) + 0.0051 * sz) + rag * Number(j === rows)
          z += 0.013 * sz * clamp(t, 0.881, 1)
          x += 0.009 * sx * clamp(t, 0.94, 1)
        } else {
          // Two tight folds at the top. Duplicate the signed offset of
          // the sheet to wrap the bottom layer inside the roll.
          const fold = [
            [0.356, 0, 1],
            [0.366, 0.001, 1],
            [0.371, 0.007, 0.61],
            [0.367, 0.013, -0.91],
            [0.348, 0.014, -1],
            [0.342, 0.021, 0],
            [0.348, 0.027, 1],
            [0.365, 0.027, 1],
          ]
          if (j >= 28) {
            const [height, depth, curl] = fold[j - 28]
            y = height + sz * 0.003 * sin((j - 28) * 1.6) + 0.007 * sx + rag * Number(j === rows)
            z = depth + sz * 0.00346 * curl + 0.006 * sin(5 * sx + 6.89)
          } else y += 0.007 * sx * shoulder
        }
        vertices.push(x + crinkle * 0.83, y + crinkle, z + crinkle * (open ? 1 : pinch))
        const shade =
          (narrow ? 1 - 0.31 * crease : 1) *
          (1 - 0.123 * diagonal) *
          (0.69 + 0.31 * lift) *
          (open || j !== 28 ? 1 : 0.66) *
          (1 + 0.023 * sin(43 * sx + 35 * sz + 103 * t))
        colors.push(shade, shade, shade)
        uv.push(a + 0.238 * face, t * 0.786)
        if (i > 0 && j > 0) {
          const v = offset + i + j * (cols + 1)
          indices.push(v - cols - 2, v - cols - 1, v, v - cols - 2, v, v - 1)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}

export function packet(k: Kit, g: T.Group, open: boolean, distant = false) {
  const paper = k.mat(0xe6b981, 'leather_white', 0.837).clone()
  paper.roughness = 0.872
  paper.normalScale.setScalar(0.39)
  paper.side = T.DoubleSide
  paper.vertexColors = true
  const geo = surface(false),
    spread = surface(true)
  geo.morphAttributes.position = [spread.attributes.position]
  geo.morphAttributes.normal = [spread.attributes.normal]
  geo.morphAttributes.color = [spread.attributes.color]
  const body = k.mesh(g, geo, paper, 0, 0, 0, 1, 1, 1)
  body.userData.keepSeparate = true
  body.morphTargetInfluences![0] = open ? 1 : 0
  g.userData.fold = (amount: number) => {
    body.morphTargetInfluences![0] = amount
  }
  const bottom = k.mat(0x805131, 'decrepit_wallpaper', 0.61)
  k.box(g, bottom, 0, 0.004, 0, 0.363, 0.007, 0.26)
  for (const side of [-1, 1]) {
    const flap = k.box(g, bottom, 0.089 * side, 0.009, 0, 0.176, 0.005, 0.252)
    flap.rotation.y = 0.017 * side
  }
  if (!distant) k.scene.userData.packet = g
}
