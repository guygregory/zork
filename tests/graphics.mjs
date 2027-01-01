import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright'

const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const art = json('tools/art/sources.json')
const credits = fs.readFileSync('public/art.txt', 'utf8')

test('the quartz volume contains a solid dome, two hollow sockets and a nasal bridge', () => {
  const g = gunzipSync(fs.readFileSync('src/relic.bin'))
  assert.equal(g.length, 69 * 89 * 87)
  const at = (x, y, z) =>
    g[Math.round((x + 106) / 3.12) + 69 * (Math.round((y + 36) / 3.12) + 89 * Math.round((z + 142) / 3.12))]
  assert.ok(at(0, 143, -26) < 32)
  assert.ok(at(31, 112, 81) > 143 && at(-31, 112, 81) > 143)
  assert.ok(at(0, 112, 81) < 124)
  assert.equal(at(0, 0, 0), 255)
})

function webp(path) {
  const b = fs.readFileSync(path)
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', path)
  assert.equal(b.readUInt32LE(4) + 8, b.length, path + ' is truncated')
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', path)
  return b
}

// Validate what the browser decodes. A valid RIFF header alone cannot
// tell us that a depth value landed in a diffuse colour lookup.
async function checkReceivers(ids, reflections = false, sky = false) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const page = await browser.newPage()
    const damaged = []
    for (const id of ids) {
      const path =
        (sky ? 'public/skylight/s' : reflections ? 'public/gloss/g' : 'public/lighting/r') + id + '.webp'
      const problem = await page.evaluate(
        async ({ encoded, reflections, sky }) => {
          const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
          const source = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), {
            premultiplyAlpha: 'none',
            colorSpaceConversion: 'none',
          })
          const { width, height } = source
          const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
          ctx.drawImage(source, 0, 0)
          source.close()
          const { data } = ctx.getImageData(0, 0, width, height)
          if (sky) {
            if (width !== 168 || height !== 1488) return 'skylight dimensions'
            let closed = 0,
              open = 0
            for (let j = 0; j < height; j++)
              for (let x = 0; x < width; x++) {
                const at = 4 * (x + j * width)
                const access = data[at + 3]
                if (access < 32) return 'invalid visibility at ' + x + ',' + j
                if (j >= 616 && j < 700 && (access !== 255 || data[at] + data[at + 1] + data[at + 2] !== 0))
                  return 'reflection region overwritten'
                if (j < 448) {
                  if (access < 222) closed++
                  if (access > 222) open++
                }
              }
            return closed && open ? null : 'missing sky or contact coverage'
          }
          if (reflections) {
            if (width !== 400 || height !== 400) return 'wrong size'
            const depth = (x, y) => data[4 * (y * width + x) + 3]
            let first = 255,
              far = 0
            for (let ty = 0; ty < 400; ty += 80)
              for (let tx = 0; tx < 400; tx += 80) {
                for (let y = 0; y < 80; y++)
                  for (let x = 0; x < 80; x++) {
                    const d = depth(tx + x, ty + y)
                    first = Math.min(first, d)
                    far = Math.max(far, d)
                    if (d < 24) return 'missing depth at ' + (tx + x) + ',' + (ty + y)
                    // The hardware mip chain must see the adjacent part of
                    // the sphere past every edge, including the back pole.
                    if (x >= 8 && x < 72 && y >= 8 && y < 72) continue
                    let u = x,
                      v = y
                    if (u < 8 || u >= 72) {
                      u = (u < 8 ? 15 : 143) - u
                      v = 79 - v
                    }
                    if (v < 8 || v >= 72) {
                      v = (v < 8 ? 15 : 143) - v
                      u = 79 - u
                    }
                    if (d !== depth(tx + u, ty + v)) return 'octahedron seam at ' + (tx + x) + ',' + (ty + y)
                  }
              }
            return first === far ? 'no depth variation' : null
          }
          let holes = 0
          for (let row = 0; row < 1484; row++) {
            for (let x = 0; x < width; x++) {
              const a = data[4 * (row * width + x) + 3]
              if (row < 700) {
                if (a !== 255) return 'depth at (' + x + ', ' + row + ') overwrites illumination'
              } else if (a === 10) holes++
              else if (a < 56) return 'invalid receiver at (' + x + ', ' + row + ')'
            }
          }
          if (holes === 0 || holes === 784 * width) return 'missing receiver mask'
          return null
        },
        { encoded: fs.readFileSync(path).toString('base64'), reflections, sky },
      )
      if (problem) damaged.push(id + ' ' + problem)
    }
    assert.deepEqual(damaged, [])
  } finally {
    await browser.close()
  }
}

test('every room and the epilogue have a full set of depth-matched lightmaps', async () => {
  const expected = [0, ...json('rooms.json').map((r) => r.id)].sort((a, b) => a - b)
  assert.deepEqual(json('src/probes.json'), expected)
  assert.deepEqual(fs.readdirSync('public/lighting').sort(), expected.map((id) => 'r' + id + '.webp').sort())
  const incomplete = []
  for (const id of expected) {
    const b = webp('public/lighting/r' + id + '.webp')
    // VP8X stores canvas dimensions minus one. The alpha channel contains
    // hit depths for all six projected surfaces, never transparency.
    const full =
      b.toString('ascii', 12, 16) === 'VP8X' &&
      (b[20] & 0x10) !== 0 &&
      b.readUIntLE(24, 3) + 1 === 168 &&
      b.readUIntLE(27, 3) + 1 === 1488 &&
      b.toString('ascii', 30, 34) === 'ALPH'
    if (!full) incomplete.push(id)
  }
  assert.deepEqual(incomplete, [], 'Re-bake preview lighting for rooms ' + incomplete.join(', '))
  await checkReceivers(expected)
})

test('the direct sky and local visibility fields align with each light atlas', async () => {
  const expected = [0, ...json('rooms.json').map((r) => r.id)]
  assert.deepEqual(fs.readdirSync('public/skylight').sort(), expected.map((id) => 's' + id + '.webp').sort())
  for (const id of expected)
    assert.equal(webp('public/skylight/s' + id + '.webp').toString('ascii', 12, 16), 'VP8L')
  await checkReceivers(expected, false, true)
})

test('local reflection fields have 25 views with seamless depth at the folds', async () => {
  const expected = [0, ...json('rooms.json').map((r) => r.id)].sort((a, b) => a - b)
  assert.deepEqual(fs.readdirSync('public/gloss').sort(), expected.map((id) => 'g' + id + '.webp').sort())
  for (const id of expected) webp('public/gloss/g' + id + '.webp')
  await checkReceivers(expected, true)
})

test('models load without external dependencies and have valid mesh data', () => {
  const originals = [
    'arm',
    'bat',
    'cyclops',
    'fist',
    'lamp-grip',
    'torch-grip',
    'match-grip',
    'wraith',
    'grasp',
    'relic',
    'rogue',
    'torso',
    'traveller',
    'troll',
  ]
  const files = fs.readdirSync('public/models').sort()
  assert.deepEqual(files, [...Object.keys(art.models), ...originals].map((id) => id + '.glb').sort())
  for (const name of files) {
    const b = fs.readFileSync('public/models/' + name)
    assert.equal(b.toString('ascii', 0, 4), 'glTF', name)
    assert.equal(b.readUInt32LE(4), 2, name)
    assert.equal(b.readUInt32LE(8), b.length, name)
    const end = 20 + b.readUInt32LE(12)
    const g = JSON.parse(b.toString('utf8', 20, end))
    assert.ok(g.meshes.length > 0, name)
    assert.equal(
      g.buffers.some((buf) => buf.uri),
      false,
      name,
    )
    assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'), name)
    assert.ok(
      (g.images || []).every((img) => !img.uri && g.bufferViews[img.bufferView]),
      name,
    )
    assert.equal(end + 8 + b.readUInt32LE(end), b.length, name)
    for (const mesh of g.meshes)
      for (const p of mesh.primitives) {
        assert.ok(g.accessors[p.attributes.POSITION].count > 0, name)
        assert.ok(g.accessors[p.attributes.NORMAL].count > 0, name)
        assert.equal(g.accessors[p.indices].count % 3, 0, name)
      }
  }
})

test('The damage atlas uses lossless RGB samples on the dam floor grid', () => {
  const b = webp('public/materials/station.mask.webp')
  assert.equal(b.toString('ascii', 12, 16), 'VP8L')
  assert.equal(b[20], 0x2f)
  const frame = b.readUInt32LE(21)
  assert.equal((frame & 16383) + 1, 1536)
  assert.equal(((frame >>> 14) & 16383) + 1, 1536)
})

test('packed materials include both maps and every external source is credited', () => {
  const names = Object.keys(art.materials)
  for (const name of names) {
    webp('public/materials/' + name + '.webp')
    if (name !== 'worn_mossy_plasterwall') webp('public/materials/' + name + '.nr.webp')
  }
  for (const name of [...Object.keys(art.models), ...names]) {
    assert.ok(credits.includes('https://polyhaven.com/a/' + name + '\n'), name)
  }
  for (const title of ['aragain', 'west-study']) webp('public/materials/' + title + '.webp')
  assert.ok(credits.includes('The Light at Aragain'))
  const exhibit = fs.readdirSync('public/materials').filter((name) => /^art-\d+\.webp$/.test(name))
  assert.equal(exhibit.length, 8)
  for (const name of [...exhibit, 'silk.webp']) {
    const id = name === 'silk.webp' ? '446642' : name.slice(4, -5)
    assert.ok(credits.includes('https://www.metmuseum.org/art/collection/search/' + id + '\n'), id)
    webp('public/materials/' + name)
  }
})

test('stationary light positions and lossless depth fields agree', () => {
  const table = json('src/fixtures.json')
  const ids = [0, ...json('rooms.json').map((r) => r.id)].sort((a, b) => a - b)
  assert.deepEqual(Object.keys(table).map(Number), ids)
  const files = ids
    .filter((id) => table[id].length)
    .map((id) => 'l' + id + '.webp')
    .sort()
  assert.deepEqual(fs.readdirSync('public/shadows').sort(), files)
  for (const id of ids) {
    const lamps = table[id]
    if (!lamps.length) continue
    assert.ok(lamps.length <= 16, 'shader budget exceeded in ' + id)
    for (const location of lamps) {
      assert.equal(location.length, 4)
      assert.ok(location.every(Number.isFinite) && location[3] > 0)
    }
    const b = webp('public/shadows/l' + id + '.webp')
    assert.equal(b.toString('ascii', 12, 16), 'VP8L', 'depth data must use a lossless codec')
    assert.equal(b[20], 0x2f)
    const dimensions = b.readUInt32LE(21)
    assert.equal((dimensions & 0x3fff) + 1, 192)
    assert.equal(((dimensions >>> 14) & 0x3fff) + 1, 192 * Math.ceil(lamps.length / 4))
  }
})
