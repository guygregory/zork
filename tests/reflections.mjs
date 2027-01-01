import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { planar } from '../src/reflections.ts'

function setup() {
  const scene = new T.Scene()
  const eye = new T.PerspectiveCamera(67, 1.6, 0.01, 256)
  eye.position.set(0, 1.61, 0)
  eye.lookAt(0, -3, -13)
  const frames = []
  let target = null
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: (t) => (target = t),
    getDrawingBufferSize: (v) => v.set(800, 500),
    extensions: { has: () => true },
    render: (scene, camera) => {
      assert.ok(target)
      assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
      for (const o of scene.children) assert.ok(!o.visible)
      frames.push(camera.position.y)
    },
  }
  function plane(x, y, z, water, secondary = false) {
    const m = new T.ShaderMaterial()
    const sheet = new T.Mesh(new T.PlaneGeometry(20, 76).rotateX(-Math.PI / 2), m)
    sheet.userData.waterPlane = water
    sheet.userData.secondary = secondary
    m.userData.polish = !water
    sheet.position.set(x, y, z)
    scene.add(sheet)
    return sheet
  }
  const deck = plane(0, 0, 0, false)
  const west = plane(-14, -0.67, -15, true)
  const east = plane(14, -17, -7, true, true)
  const mirror = planar(renderer, false)
  mirror.prepare(scene)
  return { scene, eye, frames, mirror, deck, west, east, renderer }
}

test('three heights keep independent clip planes, textures and refresh clocks', () => {
  const { scene, eye, frames, mirror, west, east, deck, renderer } = setup()
  mirror.render(scene, eye, true, 1)
  assert.deepEqual(frames, [-1.61, -2.95, -35.61])
  assert.equal(renderer.getRenderTarget(), null)
  assert.ok(scene.children.every((o) => o.visible))
  const layers = [mirror.uniforms, west.material.uniforms, east.material.uniforms]
  assert.equal(new Set(layers.map((u) => u.wetView.value)).size, 3)
  for (const [i, o] of [deck, west, east].entries()) {
    const m = layers[i].wetMatrix.value.elements
    assert.ok(Math.abs(-(m[14] + m[15]) / (m[6] + m[7]) + 0.012 - o.position.y) < 1e-6)
  }
  const steady = east.material.uniforms.wetMatrix.value.clone()
  mirror.render(scene, eye, true, 9)
  assert.equal(frames.length, 3)
  west.position.y = -4
  mirror.render(scene, eye, true, 14)
  assert.equal(frames.length, 4)
  assert.equal(frames[3], -9.61)
  assert.ok(steady.equals(east.material.uniforms.wetMatrix.value))
  mirror.release()
  assert.ok(layers.every((u) => !u.wetView.value && !u.hasView.value))
})

test('water behind the player is skipped and a changed field of view invalidates the image', () => {
  const { scene, eye, frames, mirror, west, east } = setup()
  eye.lookAt(4, -0.5, 0)
  mirror.render(scene, eye, true, 0)
  assert.equal(frames.length, 2)
  assert.equal(west.material.uniforms.hasView.value, 0)
  assert.equal(east.material.uniforms.hasView.value, 1)
  eye.fov = 78
  eye.updateProjectionMatrix()
  mirror.render(scene, eye, true, 3)
  assert.equal(frames.length, 4)
  scene.remove(east)
  mirror.prepare(scene)
  assert.equal(east.material.uniforms.wetView.value, null)
  eye.lookAt(-5, -1, 0)
  mirror.render(scene, eye, true, 4)
  assert.equal(west.material.uniforms.hasView.value, 1)
  assert.equal(frames.length, 6)
  mirror.release()
})

import { reflectionRows } from '../src/reflections.ts'

test('the horizon scissor contains every distorted sample with margin for trilinear filtering', () => {
  const view = new T.PerspectiveCamera()
  let tested = 0,
    trimmed = 0
  const p = new T.Vector3()
  for (const [width, height] of [
    [1350, 900],
    [820, 350],
    [540, 920],
  ])
    for (const fov of [50, 65, 90]) {
      view.fov = fov
      view.aspect = width / height
      view.updateProjectionMatrix()
      view.position.set(0.321, -1.6, 0.314)
      for (let i = 0; i < 24; i++) {
        view.rotation.set(Math.sin(i * 0.661) * 1.39, i * 1.721, Math.PI + 0.33 * Math.sin(i * 1.081), 'YXZ')
        view.updateMatrixWorld()
        for (const water of [true, false]) {
          const rows = reflectionRows(view, 0, height, water)
          for (let v = 0; v <= 32; v++)
            for (let u = 0; u <= 22; u++) {
              const t = v / 32
              p.set(u / 11 - 1, 2 * t - 1, 0.93).unproject(view)
              if (p.y < view.position.y) continue
              const postWarp = t + (water ? 0.197 * Math.SQRT2 : 0.091)
              assert.ok(rows >= Math.min(height, height * postWarp + (water ? 15 : 31)))
              tested++
              if (rows < height) trimmed++
            }
        }
      }
      // Very near a crest the camera can be below part of the geometry.
      view.position.y = -0.12
      assert.equal(reflectionRows(view, 0, height, true), height)
    }
  assert.ok(tested > 36000 && trimmed > 14000)
})

test('a subpixel translation can reuse the last view, but movement accumulates from the actual draw', () => {
  const { scene, eye, frames, mirror } = setup()
  mirror.render(scene, eye, true, 7)
  const first = frames.length
  eye.position.y += 0.00004
  mirror.render(scene, eye, true, 11)
  assert.equal(frames.length, first)
  for (let j = 0; j < 8; j++) {
    eye.position.y += 0.000072
    mirror.render(scene, eye, true, 14 + j * 3)
  }
  assert.ok(frames.length > first)
  const second = frames.length
  eye.rotation.y += 0.02
  mirror.render(scene, eye, true, 57)
  assert.equal(frames.length, second + 3)
  mirror.render(scene, eye, true, 150)
  assert.equal(frames.length, second + 6)
  mirror.release()
})
