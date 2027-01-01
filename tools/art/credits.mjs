// Optional rebuild of the offline credits. Metadata only. The player
// never connects to either catalogue, even when opening the art credits.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const root = import.meta.dirname
const sources = JSON.parse(fs.readFileSync(path.join(root, 'sources.json')))
const cache = process.env.ART_CACHE || path.resolve('node_modules/.art')
function metadata(key, url) {
  const file = path.join(cache, key + '.json')
  if (!fs.existsSync(file)) {
    const data = execFileSync('curl', ['-fsSL', '--retry', '2', url], { maxBuffer: 65 * 1024 * 1024 })
    JSON.parse(data)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, data)
  }
  return JSON.parse(fs.readFileSync(file))
}
const lines = [
  'Zork I 3D · Art credits',
  '',
  'Architecture, sculpture, costumes and effects',
  '',
  'The rooms, character sculptures, machinery, ornaments, clothing, shaders and real-time effects were made for this edition.',
  'The title illustration, The Light at Aragain in the Gallery and the White House study on the Studio easel were generated with OpenAI.',
  'The Studio drawing is based on the west elevation in the game.',
  '',
  'The Metropolitan Museum of Art · Open Access',
  'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
  '',
  'Public-domain collection images used under CC0. Some are cropped or repeated on the modeled surfaces.',
  '',
]
for (const id of Object.keys(sources.collection).map(Number)) {
  const item = metadata('art/' + id, 'https://collectionapi.metmuseum.org/public/collection/v1/objects/' + id)
  if (item.objectID !== id || !item.isPublicDomain) throw Error('Check collection record ' + id)
  lines.push(
    [item.title, item.artistDisplayName, item.objectDate].filter(Boolean).join(' · '),
    '  ' + item.objectURL,
    '',
  )
}
lines.push(
  'Poly Haven · CC0',
  'https://polyhaven.com/license',
  '',
  'Models were scaled, simplified and repacked for the browser. Some also supply foliage cutouts.',
  'Surface maps combine color and occlusion. Normal and roughness maps share a texture. Skies use resized panoramas.',
  '',
)
const categories = [
  [
    'models',
    'Models and foliage',
    [...Object.keys(sources.models), 'fir_tree_01', 'tree_small_02', 'pine_tree_01'],
  ],
  [
    'textures',
    'Materials',
    [
      ...Object.keys(sources.materials),
      'coast_sand_rocks_02',
      'forest_ground_04',
      'grass_path_2',
      'worn_planks',
    ],
  ],
  ['hdris', 'Panoramas', ['evening_meadow', ...Object.keys(sources.panoramas)]],
]
for (const [key, title, items] of categories) {
  const data = metadata(key, 'https://api.polyhaven.com/assets?t=' + key)
  lines.push(title, '')
  for (const name of [...new Set(items)].sort()) {
    const asset = data[name]
    if (!asset) throw Error('Missing credit ' + name)
    lines.push(
      asset.name + ' · ' + Object.keys(asset.authors).join(', '),
      '  https://polyhaven.com/a/' + name,
      '',
    )
  }
}
fs.writeFileSync(path.join(root, '../../public/art.txt'), lines.join('\n').trimEnd() + '\n')
