// Local damage to the two tiled floors at the dam. Draw in metres, with
// a fold about X to follow the opposite window wall in the other room.
// R = broken edges, G = loose dirt transferred by boots and dragged metal,
// B = seepage beneath the fanlights. Store linear weights, not albedo.
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

const size = 1536
let state = 14763
function random() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return state / 4294967296
}
function range(a, b) {
  return a + (b - a) * random()
}
const tau = 2 * Math.PI
const n = (x) => +x.toFixed(5)
const path = (points, width, value = 1) =>
  `<path opacity="${n(value)}" d="M${points.map((p) => p.map(n).join(',')).join(' L')}" stroke-width="${n(width)}" />`
const puddle = (x, y, w, h, value = 1, angle = 0) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w)}" ry="${n(h)}" opacity="${n(value)}" transform="rotate(${n(angle)} ${n(x)} ${n(y)})" fill="white" stroke="none"/>`
async function raster(shapes, blur = 0) {
  const data = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-6 -6 12 12"><rect x="-6" y="-6" width="12" height="12" fill="black"/><g stroke="white" fill="none" stroke-linejoin="round" stroke-linecap="round">${shapes.join('')}</g></svg>`
  let job = sharp(Buffer.from(data)).removeAlpha().greyscale()
  if (blur) job = job.blur(blur)
  return job.raw().toBuffer()
}
const fissures = []
function crack(x, y, angle, width, length, branch = 0) {
  const stroke = [[x, y]]
  const count = Math.ceil(length / 0.036)
  let a = angle
  for (let i = 0; i < count; i++) {
    if (i % 5 === 0) a = angle + range(-0.54, 0.54)
    const direction = a + range(-0.622, 0.622)
    x += (length / count) * Math.cos(direction)
    y += (length / count) * Math.sin(direction)
    stroke.push([x, y])
    if (random() < 0.13)
      fissures.push(
        puddle(
          x,
          y,
          range(0.003, 0.016),
          width * range(0.56, 1.13),
          range(0.53, 1),
          (direction * 180) / Math.PI,
        ),
      )
    if (branch < 2 && random() < 0.058)
      crack(x, y, a + range(0.634, 1.34) * (i % 2 ? 1 : -1), width * 0.622, 0.35 * length, branch + 1)
  }
  fissures.push(path(stroke, width, range(0.734, 1)))
}
for (const [x, z, w] of [
  [-2.9, 2.51, 0.54],
  [-1.54, 1.189, 1.13],
  [-3.93, -3.612, 0.81],
  [1.665, 2.401, 1.03],
  [0.461, -3.227, 0.88],
  [4.78, -0.224, 1.181],
  [-4.996, 0.621, 1.036],
  [2.49, -4.638, 0.71],
  [-0.184, 4.608, 0.66],
]) {
  const turns = Math.floor(range(3, 8))
  for (let i = 0; i < turns; i++) {
    crack(x, z, ((i + range(-0.37, 0.37)) * tau) / turns, range(0.006, 0.018), w * range(0.46, 1.468))
  }
  for (let i = 0; i < 16; i++)
    fissures.push(
      puddle(
        x + range(-0.052, 0.052),
        z + range(-0.048, 0.048),
        range(0.004, 0.034),
        range(0.005, 0.023),
        range(0.36, 0.87),
        range(-180, 180),
      ),
    )
}

const grit = []
function step(x, y, angle, d, strength) {
  const pattern = []
  for (let i = 0; i <= 13; i++) {
    const v = -0.138 + 0.019 * i
    if (i === 8 || i === 9 || random() < 0.169) continue
    const span = i === 0 || i === 13 ? 0.029 : i < 7 ? 0.051 : 0.042
    const h = i > 9 ? 0.016 : 0.011
    const side = i > 3 && i < 8 ? -0.007 * d : 0
    for (const sign of [-1, 1]) {
      if (random() < 0.147) continue
      pattern.push(
        path(
          [
            [side + sign * 0.007, v],
            [side + sign * span * range(0.78, 1.16), v - 0.012],
          ],
          h,
          strength * range(0.41, 1),
        ),
      )
    }
  }
  for (let i = 0; i < 28; i++)
    pattern.push(
      puddle(
        range(-0.068, 0.068),
        range(-0.146, 0.139),
        range(0.003, 0.014),
        range(0.005, 0.021),
        range(0.066, 0.483) * strength,
      ),
    )
  grit.push(`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)})">${pattern.join('')}</g>`)
}
for (const [x, y, a, count] of [
  [0.11, 5.43, -9, 9],
  [-0.26, 2.41, -43, 7],
  [-2.47, 0.32, 74, 5],
  [3.833, -4.119, 129, 7],
  [-0.88, -5.13, 169, 5],
]) {
  const theta = (a * tau) / 360
  for (let i = 0; i < count; i++) {
    const d = i % 2 ? -1 : 1
    const reach = 0.571 * i + range(-0.058, 0.112)
    const side = d * range(0.063, 0.136)
    step(
      x + Math.sin(theta) * reach + Math.cos(theta) * side,
      y - Math.cos(theta) * reach + Math.sin(theta) * side,
      a + d * range(3, 16),
      d,
      range(0.416, 0.957) * (1 - (0.6 * i) / count),
    )
  }
}
for (let i = 0; i < 23; i++) {
  const x = range(-5, 5),
    y = range(-5, 5),
    a = range(-tau, tau)
  const dx = Math.sin(a),
    dy = Math.cos(a)
  for (let j = 0; j < 6; j++) {
    const shift = range(-0.061, 0.061)
    const u = x + dy * shift,
      v = y - dx * shift
    const f = range(0.117, 0.845)
    grit.push(
      path(
        [
          [u, v],
          [u + dx * f, v + dy * f],
        ],
        range(0.004, 0.021),
        range(0.067, 0.55),
      ),
    )
  }
}
const tide = []
for (const y of [-4.38, -1.47, 1.483, 4.47]) {
  for (let j = 0; j < 32; j++) {
    const u = range(-1.226, 1.168)
    tide.push(
      puddle(
        -5.55 + random() ** 2 * 2.717,
        y + u,
        range(0.181, 1.501),
        range(0.069, 0.509),
        range(0.153, 0.699),
        range(-36, 36),
      ),
    )
  }
}
for (let i = 0; i < 38; i++)
  tide.push(
    puddle(
      range(-1.751, 5.58),
      range(-5.633, 5.553),
      range(0.232, 1.174),
      range(0.118, 0.716),
      range(0.152, 0.896),
      range(-67, 89),
    ),
  )
const channels = await Promise.all([raster(fissures), raster(grit), raster(tide, 12)])
const pixels = Buffer.alloc(size * size * 3)
for (let i = 0; i < size * size; i++) for (let j = 0; j < 3; j++) pixels[3 * i + j] = channels[j][i]
const output = fileURLToPath(new URL('../../public/materials/station.mask.webp', import.meta.url))
const file = await sharp(pixels, { raw: { width: size, height: size, channels: 3 } })
  .webp({ lossless: true, effort: 6 })
  .toFile(output)
console.log('Cast-iron impact marks, foot traffic and seepage', file.width, file.height, file.size)
