// Build the game's actual room graphs without rendering. Use the same Z-machine
// snapshots as the browser tests. Only send stationary triangles to the baker.
import { explore } from '../tests/atlas.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const { frames, openHouse, missing, finale } = explore()
// Export the largest connected shell. When the doorway is still intact,
// its panels cast live shadows and the hidden lamps stay unbound.
for (const id of [27, 75, 78]) {
  const opened = openHouse.get(id)
  assert.ok(opened?.breach && opened.here === id)
  frames.set(id, opened)
}
assert.ok(finale.epilogue)
frames.set(0, finale)
assert.deepEqual(missing, [])
const root = process.argv[2]
assert.ok(root, 'Pass the destination directory for the triangle files')
await mkdir(root, { recursive: true })
const endpoint = '/' + randomUUID()
let destination
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 5184, hmr: false },
  plugins: [
    {
      name: 'lighting-export',
      configureServer(server) {
        server.middlewares.use(endpoint, async (req, res) => {
          if (req.method !== 'POST' || !destination) {
            res.writeHead(400).end()
            return
          }
          const chunks = []
          for await (const part of req) chunks.push(part)
          await writeFile(destination, Buffer.concat(chunks))
          res.writeHead(204).end()
        })
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Could not load')) errors.push(m.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    window.viewer = world(document.getElementById('world'), () => {}, true)
    window.T = await import('/node_modules/three/build/three.module.js')
  })
  const wanted = process.env.ROOM_IDS ? process.env.ROOM_IDS.split(',').map(Number) : null
  for (const [id, s] of frames) {
    if (wanted && !wanted.includes(id)) continue
    destination = join(root, id + '.tri')
    const count = await page.evaluate(
      async ({ s, endpoint }) => {
        const room = await viewer.build(s)
        const { sun, sky, bound } = room.userData.field
        room.updateMatrixWorld(true)
        const lights = []
        room.traverse((o) => {
          if (o.isPointLight && !o.userData.portable) {
            lights.push(
              ...o.getWorldPosition(new T.Vector3()).toArray(),
              ...o.color.clone().multiplyScalar(o.intensity).toArray(),
              o.distance || 15,
            )
          }
        })
        // A compact transport mesh, with the same UV transform as the renderer.
        // Keep the UVs at each vertex. Averaging a leaf card would put a solid
        // rectangular shadow in the bake and turn all the windows opaque.
        const swatchSize = 96
        const image = document.createElement('canvas')
        image.width = image.height = swatchSize
        const ctx = image.getContext('2d', { willReadFrequently: true })
        ctx.imageSmoothingQuality = 'high'
        const paints = [],
          maps = [],
          materials = new Map(),
          surfaces = new Map()
        function swatch(map) {
          if (!map?.image) return -1
          if (!surfaces.has(map.image)) {
            ctx.clearRect(0, 0, swatchSize, swatchSize)
            ctx.drawImage(map.image, 0, 0, swatchSize, swatchSize)
            surfaces.set(map.image, maps.length)
            maps.push(ctx.getImageData(0, 0, swatchSize, swatchSize).data)
          }
          return surfaces.get(map.image)
        }
        function finish(m) {
          if (materials.has(m)) return materials.get(m)
          const id = paints.length / 8
          materials.set(m, id)
          const tex = swatch(m.map)
          const color = m.color.clone().multiplyScalar(m.isMeshBasicMaterial ? 0.025 : 1.149)
          const emit = m.isMeshBasicMaterial
            ? m.color
            : m.emissive.clone().multiplyScalar(m.emissiveIntensity)
          paints.push(...color.toArray(), ...emit.toArray(), tex, m.alphaTest)
          if (m.map?.matrixAutoUpdate) m.map.updateMatrix()
          return id
        }

        const chunks = [],
          limit = 65536,
          stride = 19
        let triangles = 0,
          bytes = new Float32Array(stride * limit),
          i = 0
        const vec = new T.Vector3(),
          matrix = new T.Matrix4(),
          local = new T.Matrix4()
        const pa = new T.Vector3(),
          pb = new T.Vector3(),
          pc = new T.Vector3()
        const normal = new T.Vector3(),
          edge = new T.Vector3()
        const tex = new T.Vector2(),
          pigment = new T.Vector3()
        const fixtures = new Set([
          9, 43, 57, 65, 71, 77, 79, 84, 88, 98, 100, 107, 113, 121, 144, 169, 177, 183, 190, 197, 207, 213,
          222, 223, 230, 231, 237, 243, 250,
        ])
        function visit(o) {
          if (
            !o.visible ||
            o.isCamera ||
            o.userData.hinge ||
            o.userData.transient ||
            (o.userData.id && !fixtures.has(o.userData.id))
          )
            return
          const m = o.material
          if (
            o.isMesh &&
            (m.isMeshStandardMaterial ||
              m.isMeshBasicMaterial ||
              (m.isMeshLambertMaterial && o.castShadow)) &&
            !m.transparent &&
            !o.userData.noBake
          ) {
            const geo = o.geometry
            if (!geo.boundingSphere) geo.computeBoundingSphere()
            const { position: pos, uv, color } = geo.attributes,
              idx = geo.index
            const material = finish(m)
            const tile = m.userData.tile
            const map = m.map
            const painted = m.vertexColors && color
            for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
              matrix.copy(o.matrixWorld)
              if (o.isInstancedMesh) {
                o.getMatrixAt(n, local)
                matrix.multiply(local)
              }
              const radius = matrix.getMaxScaleOnAxis() * geo.boundingSphere.radius
              if (radius < 0.091) continue
              if (vec.copy(geo.boundingSphere.center).applyMatrix4(matrix).length() > 27 + radius) continue
              for (let j = 0; j < (idx ? idx.count : pos.count); j += 3) {
                const a = idx ? idx.getX(j) : j,
                  b = idx ? idx.getX(j + 1) : j + 1,
                  c = idx ? idx.getX(j + 2) : j + 2
                pa.fromBufferAttribute(pos, a).applyMatrix4(matrix)
                pb.fromBufferAttribute(pos, b).applyMatrix4(matrix)
                pc.fromBufferAttribute(pos, c).applyMatrix4(matrix)
                let plan = 0
                if (tile) {
                  normal.crossVectors(normal.subVectors(pb, pa), edge.subVectors(pc, pa))
                  const x = Math.abs(normal.x),
                    y = Math.abs(normal.y),
                    z = Math.abs(normal.z)
                  plan = y > Math.max(x, z) ? 1 : x > z ? 2 : 3
                }
                if (painted) pigment.set(0, 0, 0)
                for (let k = 0; k < 3; k++) {
                  const v = k === 0 ? a : k === 1 ? b : c,
                    p = k === 0 ? pa : k === 1 ? pb : pc
                  bytes[i++] = p.x
                  bytes[i++] = p.y
                  bytes[i++] = p.z
                  if (map) {
                    if (plan) {
                      tex.set(plan === 2 ? p.z : p.x, plan === 1 ? p.z : p.y)
                      if (m.userData.quarterTurn) tex.set(tex.y, tex.x)
                      tex.divide(tile)
                    } else if (uv) tex.fromBufferAttribute(uv, v).applyMatrix3(map.matrix)
                    else tex.set(0, 0)
                    bytes[i++] = tex.x
                    bytes[i++] = map.flipY ? 1 - tex.y : tex.y
                  } else i += 2
                  if (painted) pigment.add(vec.fromBufferAttribute(color, v))
                }
                if (painted) {
                  bytes[i++] = pigment.x / 3
                  bytes[i++] = pigment.y / 3
                  bytes[i++] = pigment.z / 3
                } else {
                  bytes[i++] = 1
                  bytes[i++] = 1
                  bytes[i++] = 1
                }
                bytes[i++] = material
                triangles++
                if (i === bytes.length) {
                  chunks.push(bytes)
                  bytes = new Float32Array(stride * limit)
                  i = 0
                }
              }
            }
          }
          for (const child of o.children) visit(child)
        }
        visit(room)
        if (s.here === 202) {
          const { traceCrossing } = await import('/tools/bridge.mjs')
          traceCrossing(room, visit)
        }
        chunks.push(bytes.subarray(0, i))
        // The same raster visible from below filters the rays in the bake.
        // It is not a solid surface in either shadow pass.
        const pane = room.userData.field.glazing
        if (pane) {
          const { width, height, data } = pane.image.image
          if (width !== height || data.length !== width * width * 4) throw Error('Invalid glazing')
          chunks.push(new Float32Array([...pane.aperture.toArray(), width]), data)
        }
        const header = new Float32Array([
          119.5,
          ...bound.toArray(),
          ...sun.position.clone().sub(sun.target.position).normalize().toArray(),
          ...sun.color.clone().multiplyScalar(sun.intensity).toArray(),
          ...sky.toArray(),
          lights.length / 7,
          room.userData.field.bottom,
          paints.length / 8,
          maps.length,
          swatchSize,
          triangles,
          ...lights,
          ...paints,
        ])
        const response = await fetch(endpoint, {
          method: 'POST',
          body: new Blob([header, ...maps, ...chunks]),
        })

        if (!response.ok) throw Error('Triangle export failed')
        return triangles
      },
      { s, endpoint },
    )
    assert.deepEqual(errors, [])
    console.log('Exported', id, s.name, count, 'triangles')
  }
} finally {
  await browser.close()
  await server.close()
}
