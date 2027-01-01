import * as T from 'three'
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js'

// Orthographically scan the underside of a loose prop. View-independent
// contact is still visible where the object hides the floor from the depth
// pass, in the mirror and in the single-pass WebGL path.
function footprint(root: T.Object3D, center: T.Vector3, density: number, w: number, h: number) {
  const depth = new Float32Array(w * h).fill(0.4)
  const v = new T.Vector3()
  let occupied = false
  root.traverseVisible((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o.material.opacity < 0.14) return
    const geometry = o.geometry as T.BufferGeometry
    const points = geometry.attributes.position
    const buffer = new Float32Array(points.count * 3)
    let bottom = Infinity
    for (let i = 0; i < points.count; i++) {
      v.fromBufferAttribute(points, i).applyMatrix4(o.matrixWorld).sub(center)
      buffer[3 * i] = v.x * density + (w - 1) * 0.5
      buffer[3 * i + 1] = (h - 1) * 0.5 - v.z * density
      buffer[3 * i + 2] = v.y
      bottom = Math.min(bottom, v.y)
    }
    if (bottom > 0.31) return
    const indices = geometry.index?.array
    const vertices = indices?.length ?? points.count
    for (let j = 0; j < vertices; j += 3) {
      const a = 3 * (indices ? indices[j] : j),
        b = 3 * (indices ? indices[j + 1] : j + 1),
        c = 3 * (indices ? indices[j + 2] : j + 2)
      const ax = buffer[a],
        ay = buffer[a + 1],
        az = buffer[a + 2]
      const bx = buffer[b],
        by = buffer[b + 1],
        bz = buffer[b + 2]
      const cx = buffer[c],
        cy = buffer[c + 1],
        cz = buffer[c + 2]
      if (Math.min(az, bz, cz) > 0.31 || Math.max(az, bz, cz) < -0.053) continue
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
      if (Math.abs(area) < 1e-6) continue
      const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        right = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)))
      const low = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        high = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)))
      for (let y = low; y <= high; y++) {
        for (let x = left; x <= right; x++) {
          const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area
          const t = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area
          if (u < 0 || t < 0 || u + t > 1) continue
          const d = az + (bz - az) * u + (cz - az) * t
          const at = y * w + x
          if (d < depth[at]) {
            depth[at] = Math.max(0, d)
            occupied = true
          }
        }
      }
    }
  })
  if (!occupied) return

  // Integrate at three scales. A thin blade leaves a sharp, narrow mark.
  // A raised handle occludes only part of the broadest lobe. Two separable
  // box filters give each scale soft edges with no random sampling.
  const shade = new Uint8Array(depth.length)
  const samples = new Float32Array(depth.length)
  const scratch = new Float32Array(depth.length)
  const blur = (radius: number) => {
    const scale = 1 / (2 * radius + 1)
    for (let y = 0; y < h; y++) {
      const start = y * w
      let sum = 0
      for (let x = -radius; x < w; x++) {
        if (x + radius < w) sum += samples[start + x + radius]
        if (x > radius) sum -= samples[start + x - radius - 1]
        if (x >= 0) scratch[start + x] = sum * scale
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0
      for (let y = -radius; y < h; y++) {
        if (y + radius < h) sum += scratch[(y + radius) * w + x]
        if (y > radius) sum -= scratch[(y - radius - 1) * w + x]
        if (y >= 0) samples[y * w + x] = sum * scale
      }
    }
  }
  for (const [span, weight] of [
    [0.014, 100],
    [0.043, 83],
    [0.114, 51],
  ]) {
    const radius = Math.max(1, Math.round(span * density * 0.76))
    for (let i = 0; i < depth.length; i++) {
      const distance = Math.max(0, depth[i] - 0.006) / span
      samples[i] = depth[i] > 0.31 ? 0 : weight / (1 + distance * distance)
    }
    blur(radius)
    blur(radius)
    for (let i = 0; i < shade.length; i++) shade[i] += Math.max(0, Math.round(samples[i]))
  }
  return shade
}

type Stamp = { left: number; top: number; w: number; h: number; shape: T.BufferGeometry; shade: Uint8Array }
const down = new T.Vector3(0, -1, 0)
const topDown = new T.Euler(-Math.PI / 2, 0, 0)

// Cast only onto the actual support. Clipping to its triangles keeps the
// shadow on the lip of a shelf and out of the air above an open trapdoor.
// Run before static batching, while each shelf still has its own transform.
export function groundContacts(scene: T.Scene, move?: T.Object3D, onlyMoving = false) {
  const casters = scene.children.filter(
    (g) =>
      g.visible &&
      (g === move) === onlyMoving &&
      (g.userData.onFloor || g.userData.shelf || g.userData.contactCaster),
  )
  if (!casters.length) return
  scene.updateMatrixWorld()
  const supports: T.Mesh[] = []
  const soil = scene.userData.soil as T.Mesh | undefined
  if (soil) {
    soil.updateWorldMatrix(true, false)
    supports.push(soil)
  }
  const omit = new Set(casters)
  if (move) omit.add(move)
  for (const root of scene.children) {
    if (omit.has(root)) continue
    root.traverseVisible((o) => {
      if (
        !(o instanceof T.Mesh) ||
        o instanceof T.InstancedMesh ||
        o.material.transparent ||
        !o.receiveShadow
      )
        return
      const geometry = o.geometry as T.BufferGeometry
      if ((geometry.index?.count ?? geometry.attributes.position.count) > 7200) return
      supports.push(o)
    })
  }
  const ray = new T.Raycaster(undefined, down, 0, 0.138)
  const bounds = new T.Box3(),
    at = new T.Vector3(),
    extent = new T.Vector3()
  const normal = new T.Vector3(),
    matrix = new T.Matrix3()
  const support = () =>
    ray
      .intersectObjects(supports, false)
      .find(
        (h) =>
          h.face &&
          normal.copy(h.face.normal).applyNormalMatrix(matrix.getNormalMatrix(h.object.matrixWorld)).y >
            0.998,
      )
  const stamps: Stamp[] = []
  let left = 0,
    top = 0,
    width = 0,
    height = 0
  for (const root of casters) {
    bounds.setFromObject(root, true)
    if (bounds.isEmpty()) continue
    bounds.getCenter(at)
    bounds.getSize(extent)
    const longest = Math.max(extent.x, extent.z)
    if (longest > 2.64 || longest < 0.016) continue
    ray.ray.origin.copy(at)
    ray.ray.origin.y = bounds.min.y + 0.064
    let hit = support()
    if (!hit) {
      // Handles and blades can overhang a shelf even when the foot is
      // completely supported. Try the placement pivot as a second anchor.
      ray.ray.origin.setFromMatrixPosition(root.matrixWorld).clamp(bounds.min, bounds.max)
      ray.ray.origin.y = bounds.min.y + 0.064
      hit = support()
    }
    if (!hit) continue
    at.y = hit.point.y
    const density = Math.min(206, 241 / (longest + 0.379))
    const w = Math.ceil((extent.x + 0.379) * density),
      h = Math.ceil((extent.z + 0.379) * density)
    const shade = footprint(root, at, density, w, h)
    if (!shade) continue
    const shape = new DecalGeometry(
      hit.object as T.Mesh,
      at,
      topDown,
      new T.Vector3(w / density, h / density, 0.0012),
    )
    if (left + w > 768) {
      left = 0
      top = height
    }
    stamps.push({ left, top, w, h, shape, shade })
    left += w
    width = Math.max(width, left)
    height = Math.max(height, top + h)
  }
  if (!stamps.length) return
  const image = new Uint8Array(4 * width * height)
  const position: number[] = [],
    uv: number[] = []
  for (const stamp of stamps) {
    const { left, top, w, h, shape, shade } = stamp
    for (let j = 0; j < h; j++) {
      const start = (top + j) * width + left
      for (let i = 0; i < w; i++) image[4 * (start + i) + 3] = shade[j * w + i]
    }
    const { position: points, uv: coords } = shape.attributes
    for (let i = 0; i < points.count; i++) {
      position.push(points.getX(i), points.getY(i), points.getZ(i))
      uv.push((left + coords.getX(i) * w) / width, (top + coords.getY(i) * h) / height)
    }
    shape.dispose()
  }
  const map = new T.DataTexture(image, width, height)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    fog: false,
    toneMapped: false,
  })
  const shadow = new T.Mesh(geometry, material)
  shadow.name = 'Contact shadows'
  shadow.userData.localMap = shadow.userData.noBake = true
  // The thin path layers blend over the forest floor with depth writes
  // disabled. Draw contact last so that a path cannot paint it over.
  shadow.renderOrder = soil ? 1 : -20
  shadow.raycast = () => {}
  scene.add(shadow)
  return shadow
}
