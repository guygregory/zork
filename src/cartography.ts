import { regions, type Chart, type Point } from './regions'
type Paper = CanvasRenderingContext2D

// The atlas is schematic. Contours and margin drawings are pen decoration,
// never connections between rooms. Only recorded journeys acquire route ink.
export function cartography(ctx: Paper, chart: Chart, known: number[]) {
  const index = regions.indexOf(chart)
  let seed = 150111 + 1667 * index
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.rect(7, 7, 946, 514)
  ctx.clip()
  contours(ctx, random)
  drawRegion(ctx, index, new Set(known), random)
  border(ctx, index)
  ctx.restore()
}

type Random = () => number
function contours(c: Paper, random: Random) {
  const mix = (a: number, b: number, x: number) => a + (b - a) * x * x * (3 - 2 * x)
  const layers = [231, 111, 42, 17].map((n) => {
    const w = Math.ceil(960 / n) + 1,
      h = Math.ceil(528 / n) + 1
    const grid = Float32Array.from({ length: w * h }, random)
    return (x: number, y: number) => {
      const u = x / n,
        v = y / n,
        a = Math.floor(u),
        b = Math.floor(v)
      const i = a + b * w,
        t = u - a
      return mix(mix(grid[i], grid[i + 1], t), mix(grid[i + w], grid[i + 1 + w], t), v - b)
    }
  })
  const [a, b, d, e] = layers
  const field = (x: number, y: number) => a(x, y) * 15 + b(x, y) * 7 + d(x, y) * 1.84 + e(x, y) * 0.36
  const step = 4,
    previous = new Float32Array(960 / step + 1)
  const lines = [new Path2D(), new Path2D()]
  for (let y = 0; y <= 528; y += step) {
    let tl = 0,
      bl = 0
    for (let x = 0; x <= 960; x += step) {
      const tr = previous[x / step],
        br = field(x, y)
      previous[x / step] = br
      if (x && y) {
        const lowest = Math.ceil(Math.min(tl, tr, bl, br))
        const highest = Math.max(tl, tr, bl, br)
        for (let k = lowest; k < highest; k++) {
          const path = lines[Number(k % 4 === 0)]
          let next = false
          const cross = (u: number, v: number) => {
            if (next) path.lineTo(u, v)
            else path.moveTo(u, v)
            next = !next
          }
          if (tl < k !== tr < k) cross(x - (step * (tr - k)) / (tr - tl), y - step)
          if (tr < k !== br < k) cross(x, y - (step * (br - k)) / (br - tr))
          if (br < k !== bl < k) cross(x - (step * (br - k)) / (br - bl), y)
          if (bl < k !== tl < k) cross(x - step, y - (step * (bl - k)) / (bl - tl))
        }
      }
      tl = tr
      bl = br
    }
  }
  c.lineWidth = 0.73
  c.strokeStyle = '#c2bc7b27'
  c.stroke(lines[0])
  c.lineWidth = 1
  c.strokeStyle = '#c2bc7b37'
  c.stroke(lines[1])
}
// The plate in the margin and the engraving have separate coordinates.
// Artwork is revealed by a visit, without moving a label or suggesting
// that a neighbouring room is an exit.
function border(c: Paper, index: number) {
  c.save()
  c.beginPath()
  for (let x = 18; x < 950; x += 12) {
    const n = x % 60 === 18 ? 7 : 3
    for (const y of [8, 520]) {
      c.moveTo(x, y)
      c.lineTo(x, y + (y === 8 ? n : -n))
    }
  }
  for (let y = 18; y < 522; y += 12) {
    const n = y % 60 === 18 ? 7 : 3
    for (const x of [8, 952]) {
      c.moveTo(x, y)
      c.lineTo(x + (x === 8 ? n : -n), y)
    }
  }
  c.lineWidth = 0.87
  c.strokeStyle = '#dcc5876b'
  c.stroke()
  const x = index === 0 ? 875 : 902,
    y = index === 0 ? 173 : index === 1 ? 438 : 60
  c.translate(x, y)
  c.fillStyle = '#0c1916ce'
  c.beginPath()
  c.arc(0, 0, 36, 0, Math.PI * 2)
  c.fill()
  c.beginPath()
  for (const r of [8, 22, 24, 32, 36]) {
    c.moveTo(r, 0)
    c.arc(0, 0, r, 0, Math.PI * 2)
  }
  for (let i = 0; i < 48; i++) {
    c.rotate(Math.PI / 24)
    c.moveTo(32, 0)
    c.lineTo(i % 3 === 0 ? 26 : 29, 0)
  }
  c.stroke()
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4)
    c.beginPath()
    c.moveTo(0, i % 2 ? 39 : 23)
    c.lineTo(5, 0)
    c.lineTo(-5, 0)
    c.closePath()
    c.fillStyle = '#947a48'
    c.fill()
    c.beginPath()
    c.moveTo(0, i % 2 ? 39 : 23)
    c.lineTo(5, 0)
    c.lineTo(0, 0)
    c.closePath()
    c.fillStyle = '#dfbf7b'
    c.fill()
  }
  c.beginPath()
  c.arc(0, 0, 3, 0, Math.PI * 2)
  c.fillStyle = '#10211e'
  c.fill()
  c.restore()
}

class Pen {
  constructor(
    public c: Paper,
    public roll: Random,
  ) {}
  ink(points: number[], weight = 1, alpha = 1, fill = false) {
    const c = this.c
    c.save()
    c.globalAlpha *= alpha
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    if (fill) {
      c.closePath()
      c.fill()
    }
    c.lineWidth = weight
    c.stroke()
    c.restore()
  }
  rect(x: number, y: number, w: number, h: number, weight = 1) {
    this.ink([x, y, x + w, y, x + w, y + h, x, y + h], weight, 1, true)
  }
  wheel(x: number, y: number, r: number, spokes: number) {
    const c = this.c
    c.save()
    c.translate(x, y)
    for (const size of [r, r * 0.84, r * 0.19]) {
      c.beginPath()
      c.arc(0, 0, size, 0, Math.PI * 2)
      if (size === r) c.fill()
      c.stroke()
    }
    for (let i = 0; i < spokes; i++) {
      c.rotate((Math.PI * 2) / spokes)
      this.ink([r * 0.2, 0, r * 0.84, 0])
    }
    c.restore()
  }
  evergreen(x: number, y: number, h: number) {
    const r = this.roll
    this.ink([x, y, x + 1, y - h], 1.3, 0.9)
    for (let j = 0; j < 17; j++) {
      const t = j / 17,
        a = 1 + h * t * 0.23,
        b = y - h + h * t * 0.71
      this.ink([x - a * r(), b + a * 0.54, x, b - 2, x + a * r(), b + a * 0.76], 1.2, 0.46 + 0.51 * r())
    }
  }
  bed(x: number, y: number, w: number, depth: number) {
    for (let j = 0; j < 44; j++) {
      const q = this.roll(),
        u = x + (this.roll() - 0.5) * w * (1 - q * 0.52)
      const v = y + q * depth
      this.ink(
        [u, v, u + 2 + this.roll() * 14, v - 0.25 + this.roll() * 0.54],
        0.89,
        (1 - q * 0.79) * (0.43 + 0.51 * this.roll()),
      )
    }
  }
}
function cottage(p: Pen) {
  for (const d of [-1, 1])
    for (let j = 0; j < 7; j++) p.evergreen(d * (56 + j * 6), 3 + p.roll() * 9, 27 + p.roll() * 63)
  p.rect(-31, -52, 82, 57, 1.4)
  for (let j = -47; j < 5; j += 4) p.ink([-31, j, 51, j], 0.84, 0.71)
  p.rect(22, -96, 10, 33)
  p.rect(20, -97, 14, 5)
  p.ink([-50, -44, -16, -87, 35, -87, 56, -45], 1.61, 1, true)
  for (let j = -82; j < -45; j += 4) p.ink([-18, j, 35 + (j + 87) * 0.49, j], 0.85, 0.64)
  p.ink([-52, -45, -21, -89, 9, -44, 9, 5, -52, 5], 1.52, 1, true)
  for (let j = -44; j <= 0; j += 4) p.ink([-51, j, 9, j], 0.85, 0.59)
  p.ink([-58, -41, -21, -94, 15, -41], 2.1)
  p.ink([-56, -40, -21, -90, 12, -41])
  for (const [x, y] of [
    [-21, -60],
    [-39, -21],
    [-3, -21],
    [19, -21],
    [39, -21],
  ]) {
    p.rect(x - 5, y - 8, 10, 15)
    p.ink([x, y - 8, x, y + 7], 0.78)
    p.ink([x - 5, y, x + 5, y], 0.78)
    p.ink([x - 7, y + 8, x + 7, y + 8], 1.4)
  }
  p.rect(-28, -20, 14, 25)
  p.ink([-32, -12, -10, -7, -10, -4, -32, -9], 1, 1, true)
  p.ink([-35, -20, -21, -30, -7, -20], 1.45, 1, true)
  p.rect(-32, 5, 22, 4)
  p.rect(-35, 9, 28, 4)
  p.ink([-69, 19, -69, -7, -64, -7, -64, 19])
  p.rect(-77, -15, 22, 10)
  p.ink([-62, -11, -62, -21, -57, -21, -57, -18, -62, -18], 1.46)
  p.bed(0, 10, 208, 20)
  p.ink([-34, 15, -41, 19, -47, 28, -81, 36], 1.05, 0.76)
  p.ink([-9, 15, -16, 23, -20, 31, -57, 41], 1.05, 0.76)
}

function pithead(p: Pen) {
  p.ink([-110, -11, -89, -17, -43, -81, -6, -76, 47, -24, 85, -37, 111, 2], 1.2, 0.46)
  p.rect(-37, -82, 6, 91)
  p.rect(1, -82, 6, 91)
  for (let j = -67; j <= -8; j += 22) {
    p.ink([-31, j, 1, j + 22, -31, j + 22, 1, j], 1.14)
  }
  p.ink([5, -73, 60, 8, 53, 8, 4, -63], 1.3, 1, true)
  p.ink([-38, -73, -66, 10, -71, 10, -38, -82], 1.3, 1, true)
  p.rect(-47, -78, 61, 6, 1.45)
  p.rect(-41, -104, 50, 26, 1.46)
  p.ink([-49, -104, -21, -117, 17, -104], 1.47, 1, true)
  p.wheel(-15, -91, 12, 10)
  p.ink([-25, -99, 60, -39])
  p.ink([-27, -87, 58, -32])
  p.ink([-27, -91, -27, 1])
  p.rect(40, -29, 52, 36)
  p.ink([35, -29, 50, -44, 83, -44, 98, -29], 1.34, 1, true)
  for (let j = 45; j < 86; j += 10) p.rect(j, -21, 6, 12)
  p.ink([-39, 8, -72, 32, -121, 41], 1.6, 0.92)
  p.ink([-21, 8, -47, 35, -79, 44], 1.6, 0.92)
  for (let j = 0; j < 7; j++) {
    const a = j / 6
    p.ink([-44 - 60 * a, 8 + a * 27, -17 - a * 34, 8 + a * 33], 1.3, 0.95)
  }
  p.ink([6, -12, 41, -12, 35, 2, 10, 2], 1.45, 1, true)
  for (const x of [15, 31]) p.wheel(x, 5, 4, 5)
  p.bed(0, 9, 224, 13)
}

function sanctuary(p: Pen) {
  p.ink([-118, 15, -96, 5, -92, -11, -79, -15, -70, -8, 72, -8, 86, -18, 97, -10, 100, 3, 118, 13], 1, 0.62)
  for (let d = 0; d < 4; d++) p.rect(-83 + d * 4, 11 - 5 * d, 166 - d * 8, 5)
  for (let x = -58; x <= 58; x += 23.2) {
    p.rect(x - 7, -10, 14, 6)
    p.ink([x - 5, -10, x - 4, -62, x + 4, -62, x + 5, -10], 1.1, 1, true)
    for (const dx of [-2, 0, 2]) p.ink([x + dx, -56, x + dx, -11], 0.81, 0.68)
    p.rect(x - 6, -63, 12, 5)
    p.rect(x - 8, -67, 16, 4)
  }
  p.rect(-71, -76, 142, 9)
  for (let j = -68; j < 69; j += 7) p.ink([j, -74, j, -69])
  p.ink([-78, -76, 0, -112, 78, -76], 1.6, 1, true)
  p.ink([-57, -81, 0, -106, 57, -81, -57, -81])
  p.wheel(0, -93, 8, 8)
  for (const d of [-1, 1]) {
    p.ink([d * 22, -89, d * 42, -82, d * 14, -82])
    p.ink([d * 71, -78, d * 71, -86, d * 67, -89, d * 74, -89, d * 71, -86])
  }
  p.bed(0, 19, 223, 19)
}

function tunnel(p: Pen) {
  const arc = (r: number, a: number): Point => [Math.sin(a) * r, -Math.cos(a) * r - 7]
  for (let i = 0; i < 17; i++) {
    const a = (i * Math.PI) / 17 - Math.PI / 2,
      b = a + Math.PI / 17
    const lower = i === 8 ? 38 : 42,
      upper = i === 8 ? 68 : 59 + p.roll() * 3
    p.ink([...arc(lower, a), ...arc(upper, a), ...arc(upper, b), ...arc(lower, b)], 1.06, 1, true)
    for (let j = 0; j < 3; j++)
      p.ink([...arc(upper - 4 * j, a), ...arc(upper - 1, (a + b) * 0.5)], 0.67, 0.78)
  }
  for (const d of [-1, 1]) {
    for (let y = -7; y <= 18; y += 9) p.rect(51 * d - 9, y, 18, 9)
    for (let j = 0; j < 6; j++) {
      const x = (70 + j * 9) * d
      p.ink(
        [
          x,
          20,
          x - 4 * d,
          4,
          x - 8 * d,
          -22 + p.roll() * 29,
          x - 3 * d,
          -31 + p.roll() * 9,
          x + d * 7,
          -6,
          x + d * 9,
          17,
        ],
        0.91,
        0.6,
        true,
      )
    }
    for (let j = 0; j < 6; j++) {
      const x = (4 + j * 6) * d,
        w = p.roll() * 3 + 1
      const y = arc(40, Math.asin(x / 40))[1] + 2
      p.ink([x - w, y, x + 1, y + 6 + p.roll() * 15, x + w, y], 1, 0.65)
    }
    p.ink([d * 23, -19, d * 23, 11, d * 43, 22], 1, 0.85)
  }
  for (let i = 0; i < 8; i++) {
    const x = 17 + i * 4,
      y = 4 + i * 0.55 * i
    p.ink([-x, y, x, y])
  }
  p.bed(0, 25, 226, 16)
}

function waterfall(p: Pen) {
  const r = p.roll
  for (let j = 0; j < 13; j++) {
    const d = j < 6 ? -1 : 1
    p.evergreen(d * (47 + r() * 49), -53 + r() * 29, 25 + r() * 46)
  }
  for (const d of [-1, 1]) {
    const rock = (x: number, y: number, h: number, w: number) => {
      p.ink(
        [d * x, y, d * (x - 2), y - h * 0.64, d * (x + 5), y - h, d * (x + w), y - h + 5, d * (x + w), y],
        0.96,
        1,
        true,
      )
      for (let j = 0; j < 5; j++)
        p.ink([d * (x + w - 4), y - h + 6 + 3 * j, d * (x + w * 0.56), y - h + 14 + 2 * j], 0.67, 0.84)
    }
    for (let j = 0; j < 4; j++) rock(32 + j * 16, -3 + r() * 8, 79 - j * 11 + r() * 7, 20)
    for (let j = 0; j < 3; j++) rock(39 + j * 23, 19 + r() * 6, 21 + r() * 16, 28)
  }
  p.ink([-41, -72, -32, -74, -19, -71, -9, -73, 13, -71, 35, -75, 43, -72], 1.62)
  for (let j = 0; j < 41; j++) {
    const x = j * 1.74 - 35
    const y = -72 + r() * 7
    p.ink([x, y, x * 1.04, -58, x * 1.12, -42, x * 1.23, -20 + r() * 34], 0.7 + r() * 0.6, 0.37 + r() * 0.52)
  }
  for (let i = 0; i < 72; i++) {
    const x = (r() - 0.5) * 93,
      y = -8 + r() * 23
    p.ink([x, y, x + r() * 6, y - 3 * r()], 1.35, 0.74)
  }
  p.bed(0, 14, 183, 23)
}

function sluices(p: Pen) {
  for (const d of [-1, 1]) for (let j = 0; j < 4; j++) p.evergreen(d * (53 + j * 11), -4, 67 + p.roll() * 39)
  p.rect(-75, -71, 150, 76)
  for (let j = -72; j <= 66; j += 6) p.ink([j, -72, j, -82], 1, 0.82)
  p.ink([-78, -80, 78, -80])
  p.rect(-79, -75, 158, 5)
  for (let j = -66; j <= 70; j += 22) {
    p.ink([j - 7, 4, j - 4, -47, j - 4, -69, j + 4, -69, j + 4, -47, j + 7, 4], 1.17, 1, true)
    if (j === 66) break
    p.rect(j + 5, -61, 12, 24)
    for (let i = 0; i < 6; i++) {
      p.ink([j + 5, -59 + i * 4, j + 17, -59 + i * 4], 0.83, 0.71)
      p.ink([j + 6 + i * 2, -36, j + 4 + i * 2, -9 + p.roll() * 16], 0.77, 0.49 + 0.43 * p.roll())
    }
  }
  p.rect(-27, -100, 54, 26)
  p.ink([-30, -100, 0, -112, 30, -100], 1.3, 1, true)
  for (const x of [-17, 0, 17]) p.rect(x - 4, -94, 8, 13)
  p.bed(0, 7, 205, 26)
}
function drawRegion(c: Paper, index: number, known: Set<number>, random: Random) {
  const p = new Pen(c, random)
  c.save()
  c.strokeStyle = '#b2b76b'
  c.fillStyle = '#152820'
  c.globalAlpha = 0.49
  // Small stands of trees beside the discovered wooded areas.
  if (index === 0) {
    for (const [id, x, y] of [
      [87, 81, 250],
      [167, 776, 93],
      [221, 638, 406],
      [32, 707, 168],
      [238, 288, 166],
      [128, 802, 245],
    ]) {
      if (!known.has(id)) continue
      for (let j = 0; j < 9; j++) p.evergreen(x + (j - 4) * 9, y + random() * 8, 21 + random() * 34)
    }
  }
  // Wave marks are local to a surveyed bank. No implied crossing.
  if (index === 3 || index === 4) {
    c.strokeStyle = '#91ccc1'
    const layout = regions[index].layout
    for (const id of index === 3 ? [191, 95, 123, 86] : [37, 174, 45, 182, 53, 47]) {
      if (!known.has(id)) continue
      const [u, v] = layout[id]
      for (const side of [-1, 1]) {
        const x = u * 9.6 + side * 66
        for (let y = -26; y < 34; y += 6) {
          const start = x + random() * 10
          const height = v * 5.28 + y
          p.ink(
            [
              start - 7,
              height,
              start,
              height - 2,
              start + 6,
              height,
              start + 12,
              height - 2,
              start + 18,
              height,
            ],
            0.81,
            0.67,
          )
        }
      }
    }
  }
  // Coordinates are in the 960 by 528 drawing space, independent of CSS size.
  type Plate = [number[], number, number, number, (p: Pen) => void]
  const plates: Plate[] = [
    [[64, 137, 209, 85], 831, 416, 0.91, cottage],
    [[33, 127, 175, 69, 25], 387, 144, 0.86, tunnel],
    [[2, 129], 748, 176, 0.96, sanctuary],
    [[178, 120, 111], 701, 150, 1, sluices],
    [[22, 47, 74, 21], 717, 157, 1, waterfall],
    [[188, 245, 3, 90, 112, 173, 156], 419, 293, 1.07, pithead],
  ]
  const [seen, x, y, s, illustrate] = plates[index]
  if (seen.some((id) => known.has(id))) {
    c.translate(x, y)
    c.scale(s, s)
    c.strokeStyle = '#cfb87c'
    c.fillStyle = '#10211d'
    c.globalAlpha = 0.71
    illustrate(p)
  }
  c.restore()
}
