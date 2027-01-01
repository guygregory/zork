// Optional offline art build. Inputs are the 1k CC0 distributions in Poly Haven's
// files API. No network, image encoder or mesh processing is needed by the game.
import { NodeIO, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  dedup,
  meshopt,
  prune,
  simplify,
  compactPrimitive,
  textureCompress,
  weld,
} from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const cache = process.env.ART_CACHE || path.resolve('node_modules/.art')
const output = path.resolve(import.meta.dirname, '../../public')
const inputs = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'sources.json')))
const profiles = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'relief.json')))
const selection = process.argv.slice(2)
const selected = (asset) => !selection.length || selection.includes(asset)
function source(file, entry) {
  const dest = path.join(cache, file)
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    if (!/^https:\/\/(dl|api)\.polyhaven\.(org|com)\//.test(entry.url)) throw Error(entry.url)
    execFileSync('curl', ['--retry', '2', '-fsSL', entry.url, '-o', dest + '.part'])
    fs.renameSync(dest + '.part', dest)
  }
  const data = fs.readFileSync(dest)
  if (entry.md5 && createHash('md5').update(data).digest('hex') !== entry.md5)
    throw Error('Unexpected source bytes for ' + file)
  return data
}
function manifest(name) {
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw Error(name)
  return JSON.parse(source(name + '.json', { url: 'https://api.polyhaven.com/files/' + name }))
}

async function material(name, pixels) {
  const data = manifest(name)
  const raw = async (k, file) =>
    sharp(source('textures/' + name + '/' + file + '.jpg', data[k]['1k'].jpg))
      .resize(pixels, pixels)
      .removeAlpha()
      .toColourspace('srgb')
      .raw()
      .toBuffer()
  const diffuse = await raw('Diffuse', 'd'),
    normal = await raw('nor_gl', 'n'),
    arm = await raw('arm', 'a')
  // Preserve two tangent components. The third is recovered from the length
  // constraint in GLSL. Store roughness in its place and bake fine occlusion
  // into the base color. Keep long-range occlusion separate in the light bake.
  for (let i = 0; i < diffuse.length; i += 3) {
    const ao = 0.51 + (0.49 * arm[i]) / 255
    for (let c = i; c < i + 3; c++) diffuse[c] = Math.round(diffuse[c] * ao)
    normal[i + 2] = arm[i + 1]
  }
  const rawInfo = { raw: { width: pixels, height: pixels, channels: 3 } }
  for (const [key, buf, q] of [
    ['', diffuse, 84],
    ['.nr', normal, 86],
  ]) {
    if (name === 'worn_mossy_plasterwall' && key) continue // diffuse mask on glazing
    const image = sharp(buf, rawInfo)
    if (key && profiles[name]) {
      // Low, nominal surface and peak in the CC0 displacement scan, then
      // total relief in mm. Keep 33 levels of height in the upper half
      // of alpha so premultiplied image decoders retain normal precision.
      const [low, , high] = profiles[name]
      // Some floors occupy less than twenty levels of an 8-bit scan.
      // Read lossless 16-bit PNG before normalising the useful range.
      const path = 'textures/' + name + '/h.png'
      const bytes = await sharp(source(path, data.Displacement['1k'].png))
        .resize(pixels, pixels)
        .removeAlpha()
        .toColourspace('rgb16')
        .raw({ depth: 'ushort' })
        .toBuffer()
      const scan = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2)
      const plane = Buffer.alloc(pixels * pixels)
      for (let i = 0; i < plane.length; i++) {
        const h = (scan[i * 3] / 257 - low) / (high - low)
        plane[i] = 127 + 4 * Math.max(0, Math.min(32, Math.round(h * 32)))
      }
      image.joinChannel(plane, { raw: { width: pixels, height: pixels, channels: 1 } })
    }
    await image
      .webp({ quality: q, smartSubsample: true, effort: 5 })
      .toFile(path.join(output, 'materials', name + key + '.webp'))
  }
}

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
async function asset(name, [maxTriangles, px]) {
  const data = manifest(name)
  const gltf = data.gltf['1k'].gltf,
    base = 'models/' + name + '/'
  const file = base + name + '.gltf'
  source(file, gltf)
  for (const [key, entry] of Object.entries(gltf.include)) {
    if (!/^(textures\/)?[\w.-]+$/.test(key)) throw Error(key)
    source(base + key, entry)
  }
  const doc = await io.read(path.join(cache, file))
  doc.setLogger(new Logger(Logger.Verbosity.ERROR))
  const root = doc.getRoot()
  const alpha = (data.Alpha ||
    data.leaves_alpha ||
    data.bristles_alpha ||
    data.twig_alpha ||
    data.glass_alpha)?.['1k']
  const masks = new Set()
  for (const m of root.listMaterials()) {
    const tx = m.getBaseColorTexture()
    // Offline glass has transmission. Transparent glass keeps this prop from
    // forcing another full render of the room on every frame.
    if (m.getExtension('KHR_materials_transmission')) {
      m.setExtension('KHR_materials_transmission', null)
      m.setAlphaMode('BLEND').setBaseColorFactor([0.45, 0.54, 0.6, 0.21])
    }
    if (alpha && tx && m.getAlphaMode() !== 'OPAQUE' && !masks.has(tx)) {
      const mask = await sharp(source(base + 'alpha.png', alpha.png || alpha.jpg))
        .resize(1024, 1024)
        .greyscale()
        .raw()
        .toBuffer()
      const rgba = await sharp(tx.getImage())
        .resize(1024, 1024)
        .joinChannel(mask, { raw: { width: 1024, height: 1024, channels: 1 } })
        .png()
        .toBuffer()
      tx.setImage(rgba).setMimeType('image/png')
      if (name === 'tree_small_02') m.setAlphaMode('MASK').setAlphaCutoff(0.48)
      masks.add(tx)
    }
  }
  await doc.transform(weld(), dedup(), prune())
  const tris = () =>
    root
      .listMeshes()
      .reduce(
        (n, m) => n + m.listPrimitives().reduce((a, p) => a + (p.getIndices()?.getCount() || 0) / 3, 0),
        0,
      )
  // Many tiny normal seams in the boulder would leave 54k faces in a
  // single stone. Relax the normal seams and explicitly weight UV error.
  if (name === 'boulder_01') {
    for (const mesh of root.listMeshes())
      for (const prim of mesh.listPrimitives()) {
        const index = prim.getIndices()
        const pos = prim.getAttribute('POSITION').getArray()
        const uv = prim.getAttribute('TEXCOORD_0').getArray()
        const [reduced] = MeshoptSimplifier.simplifyWithAttributes(
          new Uint32Array(index.getArray()),
          pos,
          3,
          uv,
          2,
          [0.153, 0.153],
          null,
          maxTriangles * 3,
          0.008,
          ['Permissive', 'Prune'],
        )
        index.setArray(reduced)
        compactPrimitive(prim)
      }
  } else if (tris() > maxTriangles)
    await doc.transform(
      simplify({ simplifier: MeshoptSimplifier, ratio: maxTriangles / tris(), error: 0.004 }),
    )
  await doc.transform(
    prune(),
    dedup(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 81, resize: [px, px], effort: 5 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeTexcoord: 13 }),
  )
  const dest = path.join(output, 'models', name + '.glb')
  await io.write(dest, doc)
  console.log(name, tris(), 'triangles', Math.round(fs.statSync(dest).size / 1024), 'KiB')
}

for (const [name, value] of Object.entries(inputs.models)) if (selected(name)) await asset(name, value)
for (const [name, value] of Object.entries(inputs.materials))
  if (selected(name)) {
    console.log(name, value)
    await material(name, value)
  }

// Thin cutout foliage for the procedural canopies.
for (const [name, part, key] of [
  ['tree_small_02', 'leaves', 'beech'],
  ['fir_tree_01', 'twig', 'spruce'],
]) {
  if (!selected(key)) continue
  const data = manifest(name)
  const alpha = data[part + '_alpha']['1k'].png
  const color = data[part + '_diff']['1k'].jpg
  const mask = await sharp(source(name + '.png', alpha))
    .greyscale()
    .raw()
    .toBuffer()
  await sharp(source(name + '-color.jpg', color))
    .joinChannel(mask, { raw: { width: 1024, height: 1024, channels: 1 } })
    .webp({ quality: 84, alphaQuality: 88, effort: 5 })
    .toFile(path.join(output, 'materials', key + '.webp'))
}
