// Encode a known riverbed into a perspective depth image. Compare the WebGL
// path through that image with an independent analytic ray/plane intersection.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { PerspectiveCamera, Vector3, Matrix4 } from 'three'
import { throughDrop } from '../src/snell.ts'
import { rayDensity } from '../src/focusing.ts'
import { submergedRay } from '../src/underwater.ts'

const scenes = [
  { pitch: 65, depth: 0.39 },
  { pitch: 31, depth: 1.16 },
  { pitch: 74, depth: 1.33, slope: [0.106, -0.112], wave: [0.28, -0.11] },
  { pitch: 42, depth: 0.97, slope: [0.163, 0.082], wave: [-0.21, 0.24] },
  { pitch: 58, depth: 1.4, aspect: 2.31, wave: [0.41, 0.09] },
  { pitch: 29, depth: 1.14, occluded: true },
]

function pool({ depth, aspect = 1.6, pitch, slope = [0, 0], wave = [0, 0], occluded = false }) {
  const a = (pitch * Math.PI) / 180,
    s = Math.sin(a),
    c = Math.cos(a)
  const lens = new PerspectiveCamera(63, aspect, 0.035, 180)
  const view = new Matrix4().makeRotationX(a)
  const size = 537,
    fx = lens.projectionMatrix.elements[0],
    fy = lens.projectionMatrix.elements[5]
  const height = 1.6,
    d = height / s
  const [x, z] = slope
  const data = new Float32Array(size * size)
  const { near, far } = lens
  for (let j = 0; j < size; j++) {
    const v = ((2 * j + 1) / size - 1) / fy
    for (let i = 0; i < size; i++) {
      const u = ((2 * i + 1) / size - 1) / fx
      // Perspective parameterisation. Unit steps along this ray cover
      // one metre in camera Z, not one metre along the vector.
      let t = (height + depth - z * d * c) / (x * u - z * (v * s + c) - v * c + s)
      if (occluded && v < -0.031) t = d * 0.68
      data[i + size * j] = t < near || t > far ? 1 : (far * (t - near)) / (t * (far - near))
    }
  }
  // Construct the transmitted ray in the plane of incidence.
  const eye = new Vector3(0, s, c)
  const normal = new Vector3(wave[0], 1, wave[1]).normalize()
  const theta = Math.acos(eye.dot(normal))
  const beta = Math.asin(Math.sin(theta) / 1.333)
  const tangent = normal.clone().multiplyScalar(eye.dot(normal)).sub(eye).normalize()
  const ray = tangent.multiplyScalar(Math.sin(beta)).addScaledVector(normal, -Math.cos(beta))
  const t = depth / (x * ray.x + z * ray.z - ray.y)
  const hit = ray.clone().multiplyScalar(t).applyMatrix4(view)
  hit.z -= d
  hit.applyMatrix4(lens.projectionMatrix)
  return {
    input: {
      size,
      data: Buffer.from(data.buffer).toString('base64'),
      eye: eye.toArray(),
      normal: normal.toArray(),
      view: view.toArray(),
      projection: lens.projectionMatrix.toArray(),
      near,
      far,
      d,
      height,
    },
    expected: [0.5 + 0.5 * hit.x, 0.5 + 0.5 * hit.y, t, 1],
  }
}

test('Refracted rays reach level and sloping riverbeds and reject the foreground', async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage()
    const { focus, drops } = await page.evaluate(
      ({ source, bundle, throughDrop }) => {
        const gl = document.createElement('canvas').getContext('webgl2', { antialias: false })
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
        uniform mat4 viewMatrix;
        uniform vec3 eye,normal;
        uniform vec4 lens;
        uniform highp sampler2D bedZ;
        uniform float height,z;
        out vec4 outputColour;
        ${source}
        ${bundle}
        ${throughDrop}
        uniform bool focus,bead;
        void main(){
          if(bead){
            vec3 dir=emerge(vec3(0.,0.,-1.),normal,vec3(1.));
            outputColour=vec4(.5+.5*dir,1.);
            return;
          }
          if(focus){
            vec2 x=vec2(1.,0.),z=vec2(.0,1.);
            outputColour=.25*vec4(concentration(x,z),concentration(x*.5,z),
              concentration(x+z,z-x),concentration(x,x));
            return;
          }
          vec2 uv=vec2(.5);
          vec4 hit=riverbed(uv,eye,normal,z,viewDepth(uv)-z,height);
          outputColour=vec4(hit.xy,hit.z*.25,hit.w);
        }
      `,
        )
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
        gl.useProgram(program)
        const field = (name) => gl.getUniformLocation(program, name)
        gl.viewport(0, 0, 1, 1)
        const tex = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, tex)
        for (const mode of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D, mode, gl.NEAREST)
        window.measure = ({ size, data, view, projection, eye, normal, near, far, d, height }) => {
          const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.R32F,
            size,
            size,
            0,
            gl.RED,
            gl.FLOAT,
            new Float32Array(bytes.buffer),
          )
          gl.uniformMatrix4fv(field('viewMatrix'), false, view)
          gl.uniformMatrix4fv(field('projectionMatrix'), false, projection)
          gl.uniform3fv(field('eye'), eye)
          gl.uniform3fv(field('normal'), normal)
          gl.uniform4f(field('lens'), near, far, 1 / size, 1 / size)
          gl.uniform1f(field('z'), d)
          gl.uniform1f(field('height'), height)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          const pixel = new Uint8Array(4)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
          if (gl.getError()) throw Error('WebGL failure in submerged optics test')
          return Array.from(pixel, (c, i) => (c * (i === 2 ? 4 : 1)) / 255)
        }
        // Parallel, converging, spreading and collapsed ray bundles.
        gl.uniform1i(field('focus'), 1)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        const values = new Uint8Array(4)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, values)
        gl.uniform1i(field('focus'), 0)
        const focus = Array.from(values, (k) => (4 * k) / 255)
        // Aim from either side of the optical axis, up to grazing incidence.
        gl.uniform1i(field('bead'), 1)
        const drops = [-0.98, -0.78, -0.552, -0.11, 0, 0.11, 0.552, 0.78, 0.98].map((x) => {
          gl.uniform3f(field('normal'), x, 0, Math.sqrt(1 - x * x))
          gl.drawArrays(gl.TRIANGLES, 0, 3)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, values)
          return { x, dir: Array.from(values.slice(0, 3), (v) => (v * 2) / 255 - 1) }
        })
        gl.uniform1i(field('bead'), 0)
        return { focus, drops }
      },
      { source: submergedRay, bundle: rayDensity, throughDrop },
    )
    // A sphere deflects a parallel ray by twice the difference
    // between the incidence and refraction angles at the first face.
    for (const { x, dir } of drops) {
      const angle = 2 * (Math.asin(x) - Math.asin(x / 1.333))
      const correct = [-Math.sin(angle), 0, -Math.cos(angle)]
      if (process.env.STATS) console.log('Drop', x, dir, correct)
      assert.ok(
        dir.every((v, i) => Math.abs(v - correct[i]) < 0.006),
        JSON.stringify({ x, dir, correct }),
      )
    }
    for (const [i, target] of [1, 2, 0.5, 4].entries())
      assert.ok(Math.abs(focus[i] - target) < 0.011, JSON.stringify(focus))
    for (const scene of scenes) {
      const { input, expected } = pool(scene)
      const value = await page.evaluate((input) => window.measure(input), input)
      const label = JSON.stringify({ scene, expected, value })
      if (process.env.STATS) console.log(label)
      if (scene.occluded) {
        assert.equal(value[3], 0, label)
        continue
      }
      for (let i = 0; i < 4; i++)
        assert.ok(Math.abs(value[i] - expected[i]) < [0.006, 0.006, 0.026, 0.01][i], label)
    }
  } finally {
    await browser.close()
  }
})
