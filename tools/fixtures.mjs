// Run after extraction. The fixture inventory keeps a depth map paired with
// its emitted position and range, even if game state adds or removes lights.
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { endianness } from 'node:os'
import assert from 'node:assert/strict'

const [root, exe] = process.argv.slice(2)
const directory = 'public/shadows'
const index = 'src/fixtures.json'
mkdirSync(directory, { recursive: true })
const table = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {}
const wanted = process.env.ROOM_IDS?.split(',').map(Number)
const scenes = readdirSync(root)
  .filter((f) => /^\d+\.tri$/.test(f))
  .map((f) => Number(f.slice(0, -4)))
  .sort((a, b) => a - b)
const read = endianness() === 'LE' ? 'readFloatLE' : 'readFloatBE'

function render(id, file) {
  const path = join(root, id + '.tri')
  const input = openSync(path, 'r')
  const header = Buffer.alloc(76)
  const entries = []
  try {
    assert.equal(readSync(input, header, 0, 76, 0), 76)
    assert.equal(header[read](0), 119.5)
    const count = header[read](13 * 4)
    for (let n = 0; n < count; n++) {
      const b = Buffer.alloc(28)
      assert.equal(readSync(input, b, 0, 28, 76 + 28 * n), 28)
      entries.push([0, 4, 8, 24].map((i) => Number(b[read](i).toFixed(4))))
    }
  } finally {
    closeSync(input)
  }
  if (!entries.length) {
    rmSync(file, { force: true })
    return entries
  }
  const data = openSync(path, 'r')
  try {
    const r = spawnSync(resolve(exe), ['--lamps'], {
      stdio: [data, 'pipe', 'inherit'],
      maxBuffer: 8 * 1024 * 1024,
    })
    if (r.error) throw r.error
    assert.equal(r.status, 0, path)
    const tmp = file + '.part'
    const webp = spawnSync(
      'convert',
      ['pam:-', '-strip', '-define', 'webp:lossless=true', '-define', 'webp:method=5', 'webp:' + tmp],
      {
        input: r.stdout,
        stdio: ['pipe', 'inherit', 'inherit'],
      },
    )
    if (webp.error) throw webp.error
    assert.equal(webp.status, 0, path)
    chmodSync(tmp, 0o644)
    renameSync(tmp, file)
  } finally {
    closeSync(data)
  }
  return entries
}
let done = 0
for (const id of scenes) {
  if (wanted && !wanted.includes(id)) continue
  table[id] = render(id, join(directory, 'l' + id + '.webp'))
  done += table[id].length
  console.log('Mapped room', id, table[id].length)
}
writeFileSync(index, JSON.stringify(table) + '\n')
console.log('Mapped', done, 'stationary light sources')
