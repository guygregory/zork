// Move the glint over a complete field of ridges. Compare one shaded sample
// with the light collected at 144 different positions inside each pixel.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { highlightFootprint } from '../src/highlights.ts'

function distribution(x, y, roughness) {
  // GGX at normal incidence. The tangent-space map encodes the first
  // two components of a unit normal. The common factor 1/pi cancels.
  const u = 0.19 * Math.sin(0.756 * x + 0.193 * y)
  const v = 0.17 * Math.sin(1.027 * y - 0.23 * x)
  const d = u * u + v * v
  const a2 = roughness ** 4
  return a2 / (d + (1 - d) * a2) ** 2
}

test('normal map filtering preserves glints and reduces sampling error', async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage()
    const width = 128,
      height = 64
    const roughness = [0.15, 0.26, 0.4]
    const outputs = await page.evaluate(
      ({ source, width, height, roughness }) => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
        const program = gl.createProgram()
        function stage(type, code) {
          const shader = gl.createShader(type)
          gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + code)
          gl.compileShader(shader)
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
          gl.attachShader(program, shader)
        }
        stage(
          gl.VERTEX_SHADER,
          `
        void main(){
          gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
        }
      `,
        )
        stage(
          gl.FRAGMENT_SHADER,
          `
        uniform float finish;
        out vec4 result;
        void main(){
          vec2 p=gl_FragCoord.xy-.5;
          vec2 mapN=vec2(.19,.17)*sin(vec2(dot(p,vec2(.756,.193)),dot(p,vec2(-.23,1.027))));
          float roughnessFactor=finish;
          {
            ${source}
          }
          float n=round(roughnessFactor*65535.);
          // A single sharp crease changes slope in only one direction.
          // A texture seam can have a large derivative in both. Neither
          // represents a patch of tiny independent normals.
          mapN=vec2(.175,.09)*sin(p.x);
          roughnessFactor=finish;
          {
            ${source}
          }
          float crease=roughnessFactor;
          mapN=vec2(-.5)+mod(p,vec2(2.));
          roughnessFactor=finish;
          {
            ${source}
          }
          float seam=roughnessFactor;
          #define POLISH
          float puddle=1.;
          mapN=vec2(.19,.17)*sin(vec2(dot(p,vec2(.756,.193)),dot(p,vec2(-.23,1.027))));
          roughnessFactor=finish;
          {
            ${source}
          }
          result=vec4(floor(n/256.),mod(n,256.),round(roughnessFactor*255.),255.)/255.;
          if(max(abs(crease-finish),abs(seam-finish))>.00002)result.rg=vec2(1.);
        }
      `,
        )
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
        gl.useProgram(program)
        gl.disable(gl.DITHER)
        const data = new Uint8Array(width * height * 4)
        return roughness.map((r) => {
          gl.uniform1f(gl.getUniformLocation(program, 'finish'), r)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
          if (gl.getError() !== gl.NO_ERROR) throw Error('Failed to read highlight test')
          return btoa(String.fromCharCode(...data))
        })
      },
      { source: highlightFootprint, width, height, roughness },
    )
    for (const [i, r] of roughness.entries()) {
      const pixels = Buffer.from(outputs[i], 'base64')
      let raw = 0,
        filtered = 0,
        energy = 0,
        reference = 0
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const n = 4 * (x + width * y)
          const widthHere = pixels.readUInt16BE(n) / 65535
          assert.notEqual(pixels.readUInt16BE(n), 65535, 'broadened a single crease or texture seam')
          assert.ok(widthHere >= r - 0.00002 && widthHere <= 0.5)
          const flooded = pixels[n + 2] / 255
          // The water leaves nine percent of the original normal amplitude.
          const expected = (r ** 4 + 0.09 ** 2 * (widthHere ** 4 - r ** 4)) ** 0.25
          assert.ok(Math.abs(flooded - expected) < 0.0021, 'wet surface retained the full ridges')
          const estimate = distribution(x, y, widthHere)
          let integrated = 0
          for (let j = 0; j < 12; j++)
            for (let k = 0; k < 12; k++)
              integrated += distribution(x + (j - 5.5) / 12, y + (k - 5.5) / 12, r) / 144
          reference += integrated
          energy += estimate
          raw += Math.abs(distribution(x, y, r) - integrated)
          filtered += Math.abs(estimate - integrated)
        }
      const comparison = JSON.stringify({
        roughness: r,
        errorRatio: filtered / raw,
        energyRatio: energy / reference,
      })
      if (process.env.STATS) console.log(comparison)
      assert.ok(filtered < raw * [0.53, 0.65, 0.85][i], comparison)
      assert.ok(Math.abs(energy / reference - 1) < 0.04, comparison)
    }
  } finally {
    await browser.close()
  }
})
