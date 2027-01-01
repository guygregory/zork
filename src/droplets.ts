import * as T from 'three'
import { Impacts } from './capillary'
import { drip } from './sound'
import { lens } from './bead'
import type { Kit } from './craft'

// One clock controls the bead at the tip, free fall, spray and rings.
// The impact time depends only on the height above the film of water.
export function droplets(k: Kit, sites: number[][]) {
  if (!sites.length) return
  const { scene, random } = k
  const count = sites.length * 5
  const fall = new T.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(T.DynamicDrawUsage)
  const geometry = new T.BoxGeometry()
  geometry.setAttribute('fall', fall)
  const material = lens(k.lightField)
  const drop = new T.InstancedMesh(geometry, material, count)
  scene.add(drop)
  drop.name = 'Seepage'
  drop.frustumCulled = false
  drop.userData.noBake = true
  drop.userData.skipMirror = true
  drop.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const m = new T.Object3D()
  const impacts = (scene.userData.impacts = new Impacts(sites, random))
  const bead = (x: number, y: number, z: number, w: number, h: number, speed = 0) => {
    // Integrate a short trailing shutter. At the first frame of the fall
    // never extend it past the attachment point on the ceiling.
    const trace = speed * Math.min(0.00467, speed / 19.62)
    fall.setX(drop.count, trace)
    m.position.set(x, y + 0.5 * trace, z)
    m.scale.set(w, h + trace, w)
    m.updateMatrix()
    drop.setMatrixAt(drop.count++, m.matrix)
  }
  scene.userData.drops = (now: number) => {
    drop.count = 0
    if (k.lightField.carrying) material.uniforms.strength.value = k.lightField.lamp.intensity
    sites.forEach(([x, top, z], i) => {
      const { y, speed, growth, age, hit } = impacts.rain(i, now * 0.001)
      if (hit) drip([x, 0.01, z], 0.967 + 0.143 * Math.sin(i * 4.91 + now * 0.00217))
      if (y > 0) bead(x, y, z, 0.011, Math.min(y * 2, 0.012 + 0.007 * Math.exp(-speed * 2)), speed)
      if (growth > 0) bead(x, top - 0.008 * growth, z, 0.012 * growth, 0.021 * growth)
      if (age < 0 || age > 0.205) return
      for (let j = 0; j < 4; j++) {
        const angle = i * 3.7821 + j * 1.5817
        const v = 0.823 + 0.161 * Math.cos(angle * 2.61)
        const h = age * (v - 4.905 * age)
        if (h < 0.001) continue
        const r = age * (0.352 + 0.25 * Math.sin(angle * 2.72))
        bead(x + Math.cos(angle) * r, h, z + Math.sin(angle) * r, 0.006, Math.min(h * 2, 0.009))
      }
    })
    drop.instanceMatrix.needsUpdate = true
    fall.needsUpdate = true
  }
  scene.userData.drops(0)
}
