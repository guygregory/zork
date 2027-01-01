import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'
import { irregularSurface, modelSample, variedMaps } from '../src/variation.ts'

test('Course lines and boards stay aligned', () => {
  for (const name of [
    'weathered_planks',
    'wood_floor_worn',
    'marble_tiles',
    'blue_floor_tiles_01',
    'brick_wall_005',
  ])
    assert.equal(irregularSurface(name), false, name)
})

test('Irregular plaster and rock keep their colour and detail without exact repeats', async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage()
    for (const name of ['rock_face_03', 'damaged_plaster', 'sand_02', 'worn_rock_natural_01']) {
      assert.ok(irregularSurface(name))
      const input = fs.readFileSync('public/materials/' + name + '.webp').toString('base64')
      const result = await page.evaluate(
        async ({ input, source }) => {
          const dim = 512,
            canvas = document.createElement('canvas')
          canvas.width = canvas.height = dim
          const gl = canvas.getContext('webgl2', { antialias: false })
          if (!gl) throw Error('No WebGL 2')
          const program = gl.createProgram()
          const compile = (kind, code) => {
            const shader = gl.createShader(kind)
            gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + code)
            gl.compileShader(shader)
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
            gl.attachShader(program, shader)
          }
          compile(
            gl.VERTEX_SHADER,
            `out vec2 uv;
          uniform bool skew;
          void main(){
            vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
            gl_Position=vec4(p*2.-1.,0.,1.);
            uv=4.*p-2.;
            if(skew)uv=mat2(1.,1.,0.,1.)*uv+vec2(.002,.0054);
          }`,
          )
          // Intentionally use the same bitmap for both inputs. Its blue
          // channel checks registration even at boundaries and negative UVs.
          compile(
            gl.FRAGMENT_SHADER,
            `
          uniform sampler2D map,normalMap;
          uniform bool vary;
          in vec2 uv;
          out vec4 color;
          ${source}
          void main(){
            vec3 c,p;
            if(vary)scatterMaps(uv,dFdx(uv),dFdy(uv),c,p);
            else c=p=texture(map,uv).rgb;
            color=vec4(c,p.b);
          }`,
          )
          gl.linkProgram(program)
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
          gl.useProgram(program)
          const file = Uint8Array.from(atob(input), (x) => x.charCodeAt(0))
          const image = await createImageBitmap(new Blob([file], { type: 'image/webp' }), {
            colorSpaceConversion: 'none',
          })
          const t = gl.createTexture()
          gl.bindTexture(gl.TEXTURE_2D, t)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
          gl.generateMipmap(gl.TEXTURE_2D)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
          image.close()
          const draw = (vary) => {
            gl.uniform1i(gl.getUniformLocation(program, 'vary'), vary)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            const pixels = new Uint8Array(dim * dim * 4)
            gl.readPixels(0, 0, dim, dim, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            if (gl.getError() !== gl.NO_ERROR) throw Error('Material render failed')
            let sum = 0,
              square = 0,
              count = 0,
              repeatedX = 0,
              repeatedY = 0,
              slope = 0
            const value = (i) => (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3
            for (let y = 0; y < (dim * 3) / 4; y++)
              for (let x = 0; x < (dim * 3) / 4; x++) {
                const i = 4 * (y * dim + x)
                if (Math.abs(pixels[i + 2] - pixels[i + 3]) > 1) throw Error('Channels out of step')
                const c = value(i)
                sum += c
                square += c * c
                count++
                slope += Math.abs(c - value(i + 4))
                repeatedX += Math.abs(c - value(i + dim))
                repeatedY += Math.abs(c - value(i + dim * dim))
              }
            return {
              mean: sum / count,
              contrast: Math.sqrt(square / count - (sum / count) ** 2),
              slope: slope / count,
              dx: repeatedX / count,
              dy: repeatedY / count,
            }
          }
          return [0, 1].map((mode) => {
            gl.uniform1i(gl.getUniformLocation(program, 'skew'), mode)
            return { aligned: draw(0), varied: draw(1) }
          })
        },
        { input, source: variedMaps },
      )
      for (const projection of result) {
        const { aligned: a, varied: b } = projection
        console.log(
          name,
          JSON.stringify(projection, (_, x) => (typeof x === 'number' ? Number(x.toFixed(2)) : x)),
        )
        assert.ok(a.dx < 0.05 && a.dy < 0.05, name + ' reference')
        assert.ok(b.dx > 0.37 * a.contrast && b.dy > 0.37 * a.contrast, name + ' still periodic')
        assert.ok(Math.abs(b.mean - a.mean) < 0.069 * a.mean, name + ' mean')
        assert.ok(b.contrast > 0.76 * a.contrast && b.contrast < 1.2 * a.contrast, name + ' contrast')
        assert.ok(b.slope > 0.71 * a.slope && b.slope < 1.32 * a.slope, name + ' fine detail')
      }
    }
  } finally {
    await browser.close()
  }
})

test('model textures keep valid filter results and recover a collapsed face from its base texels', async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage()
    // Model a driver that fails on a constant UV. The regular lookup gets
    // a different, finite colour to prove a valid filter result is retained.
    const actual = await page.evaluate(
      (source) => {
        const canvas = document.createElement('canvas')
        canvas.width = 5
        canvas.height = 1
        const gl = canvas.getContext('webgl2', { antialias: false })
        const program = gl.createProgram()
        function stage(type, body) {
          const shader = gl.createShader(type)
          gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + body)
          gl.compileShader(shader)
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
          gl.attachShader(program, shader)
        }
        stage(
          gl.VERTEX_SHADER,
          `
        void main() {
          gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
        }
      `,
        )
        stage(
          gl.FRAGMENT_SHADER,
          `
        out vec4 colour;
        uniform sampler2D map;
        uniform uint missing;
        void main() {
          int i=int(gl_FragCoord.x);
          vec2 vMapUv=i==0?vec2(.25):i==1?vec2(.5,.25):i==2?vec2(.75,-.25):vec2(1.,.5);
          vec4 result=i<4?vec4(uintBitsToFloat(missing)):vec4(.25,.75,1.,1.);
          ${source}
          colour=sampledDiffuseColor;
        }
      `,
        )
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
        gl.useProgram(program)
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          2,
          2,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255]),
        )
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        return [0x7fc00000, 0x7f800000].map((bad) => {
          gl.uniform1ui(gl.getUniformLocation(program, 'missing'), bad)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          const pixels = new Uint8Array(20)
          gl.readPixels(0, 0, 5, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          if (gl.getError() !== gl.NO_ERROR) throw Error('Model texture check failed')
          return [...pixels]
        })
      },
      modelSample.replace('texture2D(map,vMapUv)', 'result'),
    )
    const expected = [
      255, 0, 0, 255, 128, 128, 0, 255, 255, 255, 255, 255, 128, 128, 128, 255, 64, 191, 255, 255,
    ]
    for (const pixels of actual)
      assert.ok(
        pixels.every((v, i) => Math.abs(v - expected[i]) <= 1),
        JSON.stringify(pixels),
      )
  } finally {
    await browser.close()
  }
})
