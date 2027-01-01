import * as T from 'three'
import { type Kit, seeded, hoop, turn } from './craft'
import { layer } from './inscription'
import { metals } from './foundry'
import { reuse } from './visit'

const tau = 2 * Math.PI

// Small scraps carried through the broken fanlights. Construct in the
// window's own space so the two rooms accumulate debris on opposite sides.
function fall(k: Kit, glass: boolean) {
  const { random } = k
  const xyz: number[] = [],
    tints: number[] = [],
    ids: number[] = []
  const rib = [
    0.026, 0.024, 0.298, 0.426, 0.213, 0.563, 0.734, 0.536, 0.38, 0.786, 1, 0.714, 0.462, 0.753, 0.685, 0.511,
    0.321, 0,
  ]
  const colour = [0x986429, 0xbb7824, 0x512d15, 0xb2491e, 0xc2933c, 0x847835, 0x703416]
  const tone = new T.Color()
  for (let i = 0; i < (glass ? 92 : 224); i++) {
    const bay = (i % 4) - 1.5
    const drift = random() ** 2
    const spread = 0.651 + drift * 0.593
    const x = bay * 2.95 + (random() - 0.5) * spread * 1.817
    const y = 0.005 + random() * 0.004
    const z = -5.327 + drift * (glass ? 2.628 : 4.824)
    const a = tau * random(),
      sn = Math.sin(a),
      cs = Math.cos(a)
    const size = glass ? 0.036 + 0.135 * random() ** 2 : 0.057 + random() * 0.168
    const base = xyz.length / 3
    const vertex = (u: number, v: number, h: number, f: number) => {
      xyz.push(x + size * (u * cs - v * sn), y + size * h, z + size * (v * cs + u * sn))
      tints.push(tone.r * f, tone.g * f, tone.b * f)
    }
    if (glass) {
      const w = 0.083 + 0.373 * random(),
        r = 0.08 + random() * 0.361
      const corners = [
        [-0.481, -0.024],
        [0.372, -w],
        [0.516, 0.072],
        [r, 0.41 * w],
      ]
      const slope = 0.132 * random() ** 3
      for (const [u, v] of corners) {
        tone.setHex(0x92bcb1)
        vertex(u, v, 0.043 + slope * (u + 0.5), 0.61 + random() * 0.284)
      }
      for (const [u, v] of corners) {
        tone.setHex(0x215149)
        vertex(u * 0.987, v * 0.987, 0, 0.56)
      }
      ids.push(base, base + 2, base + 1, base, base + 3, base + 2)
      for (let q = 0; q < 4; q++) {
        const a = base + q,
          b = base + ((q + 1) % 4)
        ids.push(a, b, b + 4, a, b + 4, a + 4)
      }
      continue
    }
    // A curled oak blade with a narrow stalk, five lobes and a centre fold.
    tone.setHex(colour[Math.floor(random() * colour.length)])
    const width = 0.181 + random() * 0.203
    const curl = 0.079 + random() * 0.348
    const arch = 0.112 * random()
    const lean = (random() - 0.5) * 0.071
    for (let j = 0; j < rib.length; j++) {
      const t = j / (rib.length - 1)
      const edge = rib[j]
      const fold = arch * Math.sin(t * Math.PI) + curl * Math.pow(Math.abs(t - 0.471), 2)
      for (let c = -1; c <= 1; c++) {
        const w = edge * width * c
        const height = fold + Math.abs(w) * (0.141 + random() * 0.379) + lean * w
        vertex(
          t - 0.5 + Math.abs(w) * 0.19,
          w * (0.857 + random() * 0.343),
          height,
          (c ? 0.737 + random() * 0.36 : j < 2 ? 0.436 : 0.877) * (1 - 0.318 * t),
        )
      }
      if (j)
        for (let q = 0; q < 2; q++) {
          const b = base + 3 * j + q
          ids.push(b - 3, b - 2, b, b, b - 2, b + 1)
        }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(ids)
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function draught(kit: Kit, p: T.Group, maintenance: boolean) {
  const k = seeded(kit, maintenance ? 4498 : 21842)
  for (const glass of [true, false]) {
    // Local generators keep the water marks identical on a second visit.
    const rng = seeded(k, (maintenance ? 76 : 391) + (glass ? 1021 : 118))
    const g = reuse(k, glass ? 'shards' : 'leaves', () => fall(rng, glass))
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: glass ? 0.154 : 0.724,
      metalness: glass ? 0.662 : 0.014,
    })
    const scatter = k.mesh(p, g, m, 0, 0, 0, 1, 1, 1)
    scatter.userData.noBake = true
    scatter.castShadow = !glass
  }
  // Iron water collecting on a ledge before flowing down the glazing bars.
  // The pigment passes through the same weathering shader as painted signs.
  layer(
    k,
    p,
    0,
    0.692,
    -5.678,
    11.747,
    1.271,
    (c, w, h) => {
      const { random } = k
      for (let i = 0; i < 4; i++)
        for (const v of [0.112, 0.316, 0.474, 0.711, 0.874]) {
          const at = (i + v) * w * 0.25
          for (let j = 0; j < 19; j++) {
            const x = at + (random() - 0.5) * w * 0.032
            const y = (0.128 + random() ** 3 * 0.997) * h
            const width = 0.713 + random() ** 2 * 7.103
            const g = c.createLinearGradient(0, 0, 0, y)
            g.addColorStop(0, j % 2 ? '#26100cd1' : '#9c4810c6')
            g.addColorStop(0.7, j % 2 ? '#45221570' : '#65451f58')
            g.addColorStop(1, '#54361b00')
            c.fillStyle = g
            c.fillRect(x, 0, width, y)
          }
        }
    },
    0.534,
  )
}

// A railway-style office clock, stopped in the abandoned waiting room.
export function officeClock(k: Kit) {
  const { mesh, box, group, orb, scene, mat } = k
  const { steel, verdigris, copper, rubber } = metals(k)
  const frame = group(scene, 0, 4.705, -5.716)
  frame.rotation.z = -0.036
  turn(
    frame,
    verdigris,
    0,
    0,
    0,
    [
      [0, 0],
      [0.582, 0],
      [0.628, 0.062],
      [0.626, 0.19],
      [0.662, 0.217],
      [0.644, 0.267],
      [0.596, 0.279],
      [0.564, 0.251],
      [0, 0.249],
    ],
    72,
  ).rotation.x = Math.PI * 0.5
  hoop(frame, steel, 0, 0, 0.221, 0.656, 0.024, 72)
  hoop(frame, copper, 0, 0, 0.265, 0.567, 0.014, 72)
  mesh(frame, new T.CircleGeometry(0.57, 72), mat(0xecdaba), 0, 0, 0.256, 1, 1, 1)
  layer(
    k,
    frame,
    0,
    0,
    0.26,
    1.117,
    1.117,
    (c, w, h) => {
      c.translate(w / 2, h / 2)
      c.scale(w / 512, h / 512)
      c.fillStyle = '#161711'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = 'bold 20px Georgia'
      c.fillText('F. C. D.', 0, 98)
      c.font = 'bold 53px Georgia'
      for (let i = 0; i < 60; i++) {
        const a = (i * tau) / 60
        if (i % 5 === 0) c.fillText(String(i === 0 ? 12 : i / 5), 185 * Math.sin(a), -185 * Math.cos(a))
        c.save()
        c.rotate(a)
        c.fillRect(i % 5 ? -1.56 : -4, -247, i % 5 ? 3.1 : 8, i % 5 ? 13 : 25)
        c.restore()
      }
      c.strokeStyle = '#6a4f27'
      c.beginPath()
      c.arc(0, 0, 138, 0, tau)
      c.stroke()
    },
    0.29,
  )
  for (const [a, length, z] of [
    [0.868, 0.303, 0.293],
    [-1.193, 0.462, 0.314],
  ]) {
    const pointer = group(frame, 0, 0, z)
    pointer.rotation.z = a
    box(pointer, rubber, 0, length * 0.416, 0, 0.026, length * 1.23, 0.013)
    mesh(pointer, orb, rubber, 0, length * 0.71, 0, 0.051, 0.116, 0.017)
    mesh(pointer, orb, copper, 0, -0.141 * length, 0, 0.048, 0.064, 0.029)
  }
  mesh(frame, orb, copper, 0, 0, 0.334, 0.09, 0.09, 0.056)
}
