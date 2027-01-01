// Preserve a wide field of view for the camera. The shader reconstructs a
// hot directional sun above these sRGB panoramas before the HDR passes.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const cache = process.env.ART_CACHE || path.resolve('node_modules/.art')
const out = process.env.ART_OUTPUT || path.resolve(import.meta.dirname, '../../public/materials')
const { panoramas } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'sources.json')))
const selection = process.argv.slice(2)
for (const id of selection) if (!Object.hasOwn(panoramas, id)) throw Error('Unknown sky ' + id)
fs.mkdirSync(out, { recursive: true })
for (const [id, [folder, quality]] of Object.entries(panoramas)) {
  if (selection.length && !selection.includes(id)) continue
  const name = id + '_4k.hdr'
  const src = path.join(cache, folder, name)
  if (!fs.existsSync(src)) {
    fs.mkdirSync(path.dirname(src), { recursive: true })
    execFileSync('curl', [
      '-fsSL',
      '--retry',
      '2',
      'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/' + name,
      '-o',
      src + '.part',
    ])
    fs.renameSync(src + '.part', src)
  }
  const dest = path.join(out, id + '.webp')
  execFileSync('convert', [
    src,
    '-colorspace',
    'sRGB',
    '-resize',
    '3072x1536',
    '-quality',
    String(quality),
    dest,
  ])
  console.log(id, fs.statSync(dest).size)
}
