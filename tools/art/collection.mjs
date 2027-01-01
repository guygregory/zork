// Generate browser textures from public domain originals using the Met
// collection API. Portraits are held at eye level, and the landscape also
// turns up in the portable item viewer. Use the original plates for both.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const sources = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'sources.json')))
const collection = new Map(Object.entries(sources.collection).map(([key, value]) => [Number(key), value]))

const cache = process.env.ART_CACHE || path.resolve('node_modules/.art')
const dest = process.env.ART_OUTPUT || path.resolve(import.meta.dirname, '../../public/materials')
function source(rel, url) {
  const file = path.join(cache, rel)
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    execFileSync('curl', ['--retry', '2', '-fsSL', url, '-o', file + '.part'])
    fs.renameSync(file + '.part', file)
  }
  return file
}

async function pack(id) {
  const [width, height] = collection.get(id)
  const info = source(
    'art/' + id + '.json',
    'https://collectionapi.metmuseum.org/public/collection/v1/objects/' + id,
  )
  const item = JSON.parse(fs.readFileSync(info, 'utf8'))
  if (
    item.objectID !== id ||
    item.isPublicDomain !== true ||
    !item.primaryImage.startsWith('https://images.metmuseum.org/')
  )
    throw Error('Check the publication status of ' + id)
  const asset = id === 446642 ? 'art/silk' : id < 20000 ? 'portraits/' + id : 'art/' + id
  const input = source(asset + '.jpg', item.primaryImage)
  const name = id === 446642 ? 'silk' : 'art-' + id
  fs.mkdirSync(dest, { recursive: true })
  const image = await sharp(input)
    .rotate()
    .resize({ width, height, fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb')
    .webp({ quality: id === 446642 ? 91 : 89, smartSubsample: true, effort: 5 })
    .toFile(path.join(dest, name + '.webp'))
  console.log(name, image.width, image.height, Math.ceil(image.size / 1024), 'KiB')
}
const selected = process.argv.slice(2).map(Number)
for (const id of selected.length ? selected : collection.keys()) {
  if (!collection.has(id)) throw Error('Unknown catalogue number ' + id)
  await pack(id)
}
