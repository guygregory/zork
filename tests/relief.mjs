// Check material height, viewing parallax and grazing sunlight independently.
// The shader test uses a known plane at one metre and a single raised lip.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'
import { microRelief, traceMasonry } from '../src/parallax.ts'
import { monitorSamplers } from './samplers.mjs'
import profiles from '../tools/art/relief.json' with { type: 'json' }
import sources from '../tools/art/sources.json' with { type: 'json' }

const open = () =>
  chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })

test('Relief follows the camera and only the raised edge shadows the groove', async () => {
  const browser = await open()
  try {
    const page = await browser.newPage()
    await page.evaluate(monitorSamplers)
    const result = await page.evaluate(
      ({ helpers, body }) => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 257
        const gl = canvas.getContext('webgl2', { antialias: false })
        const program = gl.createProgram()
        function stage(kind, src) {
          const shader = gl.createShader(kind)
          gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + src)
          gl.compileShader(shader)
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
          gl.attachShader(program, shader)
        }
        stage(
          gl.VERTEX_SHADER,
          `
        out vec2 vMapUv;
        void main(){
          vMapUv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
          gl_Position=vec4(vMapUv*2.-1.,0.,1.);
        }
      `,
        )
        stage(
          gl.FRAGMENT_SHADER,
          `
        in vec2 vMapUv;
        uniform sampler2D map,normalMap;
        uniform vec3 eye,sun;
        out vec4 report;
        ${helpers}
        void main(){
          vec3 vViewPosition=eye-vec3(vMapUv-.5,0.);
          vec4 diffuseColor=vec4(1.);
          ${body}
          report=vec4(.5+32.*(joint.uv.x-vMapUv.x),joint.depth,sunOnFacet(joint,normalize(sun)),
            1.-abs(diffuseColor.r-surfaceData.r));
        }
      `,
        )
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
        gl.useProgram(program)
        gl.uniform2f(gl.getUniformLocation(program, 'reliefScale'), 0.018, 0.25)
        const src = new Uint8Array(256 * 256 * 4)
        const t = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, t)
        for (const field of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D, field, gl.LINEAR)
        function paint(wall) {
          for (let i = 0; i < 256 * 256; i++) {
            src[4 * i] = i % 256 < 128 ? 20 : 251
            src[4 * i + 3] = wall ? (i % 256 > 128 ? 239 : 159) : 191
          }
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, src)
        }
        function read(x, sun = 0, distance = 1) {
          gl.uniform3f(gl.getUniformLocation(program, 'eye'), x, 0, distance)
          gl.uniform3f(gl.getUniformLocation(program, 'sun'), sun, 0, 1)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          const sample = new Uint8Array(4)
          gl.readPixels(128, 128, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
          if (gl.getError()) throw Error('Height lookup failed')
          return Array.from(sample)
        }
        paint(false)
        const flat = [read(-1), read(0), read(1), read(1, 0, 12), read(3, 0, 0.1)]
        paint(true)
        const seam = [read(0, -1), read(0, 1)]
        return { flat, seam, samplers: window.peakSamplers }
      },
      { helpers: microRelief, body: traceMasonry },
    )
    assert.equal(result.samplers, 2)
    // On the flat sample, the hit is 4.5 mm behind the modelling plane.
    for (const [i, [u, depth, light, registration]] of result.flat.entries()) {
      const shift = i < 3 ? 0.0045 * (1 - i) : 0
      assert.ok(Math.abs(u - (0.5 + 32 * shift) * 255) < 2, JSON.stringify(result))
      assert.ok(Math.abs(depth - (i < 3 ? 0.5 : 0.25) * 255) < 2)
      assert.equal(light, 255)
      assert.equal(registration, 255)
    }
    const [open, blocked] = result.seam
    assert.ok(open[1] > 185 && open[1] < 195 && open[1] === blocked[1])
    assert.equal(open[2], 255)
    assert.ok(blocked[2] < 100, JSON.stringify(result))
  } finally {
    await browser.close()
  }
})

test('Tiled masonry and board scans match their slope maps after WebP decoding', async () => {
  const browser = await open()
  try {
    const page = await browser.newPage()
    for (const [name, [low, datum, high, mm]] of Object.entries(profiles)) {
      const span = sources.materials[name]
      assert.ok(Number.isInteger(span) && low < datum && datum < high && mm >= 1 && mm <= 40, name)
      const data = fs.readFileSync('public/materials/' + name + '.nr.webp').toString('base64')
      const stats = await page.evaluate(
        async ({ data, span }) => {
          const image = new Image()
          image.src = 'data:image/webp;base64,' + data
          await image.decode()
          if (image.width !== span || image.height !== span) throw Error('Unexpected texture size')
          const c = document.createElement('canvas')
          c.width = c.height = span
          const ctx = c.getContext('2d', { willReadFrequently: true })
          ctx.drawImage(image, 0, 0)
          const src = ctx.getImageData(0, 0, span, span).data
          const levels = new Set()
          let power = 0,
            gradient = 0,
            product = 0
          for (let y = 1; y < span - 1; y += 2)
            for (let x = 1; x < span - 1; x += 2) {
              const i = 4 * (x + y * span)
              levels.add(src[i + 3])
              const dx = src[i - 4 + 3] - src[i + 4 + 3],
                dy = src[i + span * 4 + 3] - src[i - span * 4 + 3]
              const u = src[i] - 127.5,
                v = src[i + 1] - 127.5
              power += u * u + v * v
              gradient += dx * dx + dy * dy
              product += dx * u + dy * v
            }
          return {
            min: Math.min(...levels),
            max: Math.max(...levels),
            levels: levels.size,
            correlation: product / Math.sqrt(gradient * power),
          }
        },
        { data, span },
      )
      const label = name + ' ' + JSON.stringify(stats)
      if (process.env.STATS) console.log(label)
      assert.equal(stats.min, 127, label)
      assert.equal(stats.max, 255, label)
      assert.ok(stats.levels >= 27, label)
      assert.ok(stats.correlation > 0.2, label)
    }
  } finally {
    await browser.close()
  }
})
