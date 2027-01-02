import assert from 'node:assert/strict'
import { crossingTime } from '../src/walking.ts'

// Read the rendered camera and the visible progress bar together. Timing
// the room change alone would also pass if the player stood still.
export function watchApproach() {
  const devtools = (window.__THREE_DEVTOOLS__ ??= new EventTarget())
  let x
  devtools.addEventListener('observe', ({ detail }) => {
    if (!detail.isWebGLRenderer) return
    const render = detail.render
    detail.render = function (scene, camera, ...rest) {
      if (camera.isPerspectiveCamera && Object.hasOwn(scene.userData, 'economy')) x = camera.position.x
      return render.call(this, scene, camera, ...rest)
    }
  })
  window.startWalkTrace = () => {
    const bar = document.querySelector('#target')
    const samples = []
    const observer = new MutationObserver(() => {
      const progress = bar.style.getPropertyValue('--crossing')
      if (
        progress &&
        (bar.classList.contains('walking') || (samples.length && progress === '1')) &&
        samples.at(-1)?.progress !== Number(progress)
      )
        samples.push({ x, progress: Number(progress) })
    })
    observer.observe(bar, { attributes: true, attributeFilter: ['style', 'class'] })
    window.finishWalkTrace = () => {
      observer.disconnect()
      return samples
    }
  }
}

// North of House, walking east from the centre. The sign is at -6.6 m,
// but the walkable path continues another 90 cm past it.
export async function checkApproach(page, speed) {
  const samples = await page.evaluate(() => window.finishWalkTrace())
  const edge = -7.5
  const start = edge + (speed * crossingTime) / 1000
  assert.ok(samples.length >= 5, JSON.stringify(samples))
  assert.equal(samples[0].progress, 0)
  assert.equal(samples.at(-1).progress, 1)
  assert.ok(Math.abs(samples.at(-1).x - edge) < 0.003)
  for (const { x, progress } of samples) {
    const expected = start - (start - edge) * progress
    assert.ok(
      x >= edge - 0.001 && x <= expected + 0.003 && x >= expected - speed * 0.061,
      JSON.stringify({ x, expected, progress }),
    )
  }
  console.log('Going East from', samples[0].x.toFixed(3), 'to', samples.at(-1).x.toFixed(3), 'metres')
}
