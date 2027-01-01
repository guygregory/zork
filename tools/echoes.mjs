// Reuse the tracer and stationary triangles of the lighting pass. This
// pass runs independently so the frequency response can be tuned without
// redoing the expensive indirect light calculations.
import { spawnSync } from 'node:child_process'
import { closeSync, existsSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const [root, exe] = process.argv.slice(2)
const index = 'src/responses.json'
const table = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {}
const rooms = JSON.parse(readFileSync('rooms.json', 'utf8'))
const wanted = process.env.ROOM_IDS?.split(',').map(Number)
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  logLevel: 'error',
})
const { arrival } = await server.ssrLoadModule('/src/arrival.ts')
await server.close()

// Energy retained after an encounter with a typical surface, at low
// and high frequencies. The growing gap gives a warmer, darker tail.
function construction(id, name) {
  if (/Forest|Tree|Clearing|House|Stone Barrow/.test(name)) return [0.485, 0.253]
  if ([27, 75, 187].includes(id)) return [0.697, 0.444]
  if (/Mine|Timber|Shaft|Ladder|Gas Room|Drafty|Smelly|Squeaky/.test(name)) return [0.745, 0.536]
  if (/Sandy|Cellar|Dead End|Maze|Passage/.test(name)) return [0.798, 0.611]
  if (/Temple|Gallery|Dome|Altar|Torch Room|Reservoir|Loud Room|Mirror|Chasm|Hades/.test(name) || id === 0)
    return [0.913, 0.737]
  return [0.858, 0.673]
}

for (const file of readdirSync(root).filter((f) => /^\d+\.tri$/.test(f))) {
  const id = Number(file.split('.')[0])
  if (wanted && !wanted.includes(id)) continue
  const room = rooms.find((r) => r.id === id)
  assert.ok(id === 0 || room)
  const name = room?.name ?? 'Epilogue'
  const [x, z, , , y = 1.58] =
    id === 0
      ? [0.31, 5.237, 0, 0, 1.493]
      : arrival({
          here: id,
          name,
          visible: [],
          exits: room.exits.map((e) => ({ dir: e.dir.toLowerCase() })),
        })
  const handle = openSync(join(root, file), 'r')
  try {
    const values = [x, y, z, ...construction(id, name)]
    const result = spawnSync(resolve(exe), ['--echoes', ...values.map(String)], {
      stdio: [handle, 'pipe', 'inherit'],
    })
    if (result.error) throw result.error
    assert.equal(result.status, 0, file)
    const b = result.stdout
    assert.ok(b.length <= 256 && b.length % 2 === 0, file + ' invalid response')
    table[id] = b.toString('base64')
    console.log('Traced', id, name, b.length / 2, 'time bins')
  } finally {
    closeSync(handle)
  }
}
writeFileSync(index, JSON.stringify(table) + '\n')
