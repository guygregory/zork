import { Box3, Raycaster, Vector3 } from 'three'

// Exercise the same batched meshes the browser draws. Testing the translation
// or hinge angle alone can't see the boards clipping through the pile.
export function checkHatch(door, carpet, closed) {
  door.updateWorldMatrix(true, true)
  const light = door.getObjectByName('Stairwell bounce')
  const lid = door.children.find((n) => n.userData.hinge === 'x')
  const area = 1 - Math.max(0, Math.cos(lid.rotation.x))
  if (!light || Math.abs(light.intensity - 0.447 * area) > 1e-5)
    throw Error('Stairwell light lost contact with the moving lid')
  if (closed == null) return
  const ray = new Raycaster()
  function surface(x, z, dx, dz, side) {
    const direction = new Vector3(dx, -1, dz).normalize().multiplyScalar(side)
    const origin = new Vector3(x, 0, z).addScaledVector(direction, -0.35)
    ray.set(origin, direction)
    // A ray from below can strike a stair tread before reaching the
    // door. Require a second hit inside the thickness of the frame.
    return ray.intersectObject(door).find((hit) => !closed || Math.abs(hit.point.y) < 0.18)?.point.y
  }
  if (!closed) {
    // From the living room we must still see the stairs while closing.
    const y = surface(0, 0, 0, 0, 1)
    if (!(y < -0.2 && y > -1.5)) throw Error('Missing open stairwell at ' + y)
    return
  }
  carpet.updateWorldMatrix(true, true)
  const clearance = new Box3().setFromObject(carpet, true).min.y - new Box3().setFromObject(door, true).max.y
  const errors = []
  if (!(clearance > 0.001)) errors.push('Carpet clearance ' + (clearance * 1000).toFixed(2) + ' mm')
  // Test the seams between boards, and the narrow gap on each side of
  // the leaf. Look through the opening from above and from the cellar.
  for (const side of [1, -1]) {
    let gaps = 0
    const paths = [
      [0, 0],
      [-0.6, 0.2],
      [0.6, -0.2],
      [0.08, 0.43],
      [-0.08, -0.43],
    ]
    for (const [dx, dz] of paths) {
      for (const x of [
        -0.81, -0.803, -0.798, -0.57, -0.342, -0.114, 0, 0.114, 0.342, 0.57, 0.798, 0.803, 0.81,
      ]) {
        for (const z of [-0.958, -0.708, -0.351, 0.007, 0.264, 0.573, 0.955]) {
          const y = surface(x, z, dx, dz, side)
          if (y === undefined) gaps++
        }
      }
    }
    if (gaps) errors.push(gaps + ' sightlines through the closed door from ' + (side > 0 ? 'above' : 'below'))
  }
  if (errors.length) throw Error(errors.join(' / '))
}
