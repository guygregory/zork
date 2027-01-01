import * as T from 'three'

// Rays from a virtual camera below a reflecting surface travel upwards.
// Solve that inequality in clip space for the highest row that can be
// sampled. Leave room for the largest distortion allowed by each material
// and for the bilinear footprint in the coarsest mip. This is a scissor,
// so the view transform, pixel grid and texture coordinates do not change.
export function reflectionRows(view: T.PerspectiveCamera, level: number, rows: number, water: boolean) {
  const p = view.projectionMatrix.elements,
    m = view.matrixWorld.elements
  if (level - m[13] < 0.472 || m[5] >= -0.001 || p[0] <= 0 || p[5] <= 0) return rows
  const highest = (((Math.abs(m[1]) + m[1] * p[8]) / p[0] - m[9]) * p[5]) / -m[5] - p[9]
  // Floor warp + filter in V is at most .089 + .00175 on stone or
  // .044 + 2 * .022 + .00175 on boards. The largest possible
  // separation of an upward water normal from vertical is sqrt(2).
  const warp = water ? 0.197 * Math.SQRT2 : 0.091
  const guard = water ? 16 : 32
  return T.MathUtils.clamp(Math.ceil(rows * (0.5 + 0.5 * highest + warp)) + guard, 1, rows)
}

export function planar(renderer: T.WebGLRenderer, software: boolean) {
  const view = new T.PerspectiveCamera()
  const focus = new T.Vector3(),
    size = new T.Vector2()
  const clip = new T.Plane(),
    plane = new T.Vector4(),
    q = new T.Vector4()
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    bounds = new T.Box3()
  function layer() {
    return {
      uniforms: {
        wetView: { value: null as T.Texture | null },
        wetMatrix: { value: new T.Matrix4() },
        hasView: { value: 0 },
      },
      height: 0,
      last: -Infinity,
      projection: new T.Matrix4(),
      origin: new T.Vector3(),
      rotation: new T.Quaternion(),
      buffer: undefined as T.WebGLRenderTarget | undefined,
      surface: undefined as T.Mesh | undefined,
      enabled: false,
    }
  }
  type Layer = ReturnType<typeof layer>
  const floor = layer()
  const layers: Layer[] = [floor]
  const masked: T.Object3D[] = []
  const hidden: T.Object3D[] = []
  const uniforms = floor.uniforms
  function discard(target: Layer) {
    target.buffer?.dispose()
    target.buffer = undefined
    target.uniforms.wetView.value = null
    target.uniforms.hasView.value = 0
    target.last = -Infinity
  }
  function prepare(scene: T.Scene) {
    masked.length = 0
    floor.enabled = false
    let cursor = 1
    scene.updateMatrixWorld(true)
    let standingMirror = false
    view.layers.enable(1)
    scene.traverse((item: any) => {
      if (item.isReflector) standingMirror = true
      if (item.isSprite || item.isCamera || item.isReflector || item.userData.skipMirror) masked.push(item)
      if (item.userData.waterPlane) {
        masked.push(item)
        const water = (layers[cursor++] ??= layer())
        water.enabled = true
        water.surface = item
        if (!item.geometry.boundingBox) item.geometry.computeBoundingBox()
        Object.assign(item.material.uniforms, water.uniforms)
      } else if (item.material?.userData.polish) {
        masked.push(item)
        floor.enabled = true
      }
    })
    while (layers.length > cursor) discard(layers.pop()!)
    for (const target of layers) {
      target.last = -Infinity
      target.uniforms.hasView.value = 0
      if (standingMirror) target.enabled = false
      if (!target.enabled && target.buffer) discard(target)
    }
  }

  // Each reflecting plane keeps its own projection. Dropping the upper
  // reservoir must not lower the image in a puddle on the dam or change a
  // reflected tree in the river. Most scenes have only a single plane.
  function draw(target: Layer, scene: T.Scene, eye: T.PerspectiveCamera, hdr: boolean, now: number) {
    if (!target.enabled) return
    const { surface, uniforms } = target
    if (surface) {
      surface.updateWorldMatrix(true, false)
      const current = surface.matrixWorld.elements[13]
      if (target.height !== current) {
        target.height = current
        target.last = -Infinity
      }
      bounds.copy(surface.geometry.boundingBox!).applyMatrix4(surface.matrixWorld).expandByScalar(0.214)
      if (!frustum.intersectsBox(bounds)) {
        uniforms.hasView.value = 0
        return
      }
    }
    const { height } = target
    if (eye.position.y < height + 0.045 || (!hdr && software)) {
      uniforms.hasView.value = 0
      return
    }
    const far = surface?.userData.secondary
    const ratio = (software ? 0.37 : hdr ? 0.62 : 0.44) * (far ? 0.753 : 1)
    const w = Math.max(4, Math.min(1536, Math.ceil(size.x * ratio)))
    const h = Math.max(4, Math.ceil((w * size.y) / size.x))
    if (!target.buffer || target.buffer.width !== w || target.buffer.height !== h) {
      discard(target)
      target.buffer = new T.WebGLRenderTarget(w, h, {
        type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      uniforms.wetView.value = target.buffer.texture
    }
    if (
      now >= target.last &&
      now - target.last < 80 &&
      uniforms.hasView.value &&
      target.projection.equals(eye.projectionMatrix) &&
      target.rotation.equals(eye.quaternion)
    ) {
      // Breathing can move the eye a fraction of a millimetre. Bound
      // the change in projection of the nearest possible reflector at
      // the corners of the lens. Compare with the last draw, so several
      // small movements cannot accumulate into a visible error.
      const lens = eye.projectionMatrix.elements
      const corner = 1 + 1 / (lens[0] * lens[0]) + 1 / (lens[5] * lens[5])
      const distance = Math.max(0.005, eye.position.y - height - 0.43)
      const tolerance = (0.37 * distance) / (corner * h * lens[5])
      if (target.origin.distanceToSquared(eye.position) <= tolerance * tolerance) return
    }
    const buffer = target.buffer
    const mirror = uniforms.wetMatrix.value
    target.last = now
    target.projection.copy(eye.projectionMatrix)
    target.origin.copy(eye.position)
    target.rotation.copy(eye.quaternion)
    view.position.copy(eye.position)
    view.position.y = height * 2 - view.position.y
    eye.getWorldDirection(focus)
    focus.y *= -1
    focus.add(view.position)
    view.up.set(0, 1, 0).applyQuaternion(eye.quaternion)
    view.up.y *= -1
    view.lookAt(focus)
    view.near = eye.near
    view.far = eye.far
    view.updateMatrixWorld()
    view.projectionMatrix.copy(eye.projectionMatrix)
    // Replace the near plane with the reflecting surface. Objects below it
    // cannot appear above the shoreline, even at very shallow viewing angles.
    clip.normal.set(0, 1, 0)
    clip.constant = -height + 0.012
    clip.applyMatrix4(view.matrixWorldInverse)
    plane.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant)
    const m = view.projectionMatrix.elements
    q.set((Math.sign(plane.x) + m[8]) / m[0], (Math.sign(plane.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14])
    plane.multiplyScalar(2 / plane.dot(q))
    m[2] = plane.x
    m[6] = plane.y
    m[10] = plane.z + 1
    m[14] = plane.w
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
    mirror.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
    const rows = reflectionRows(view, height, h, !!surface)
    buffer.scissor.set(0, 0, w, rows)
    buffer.scissorTest = rows < h
    const prior = renderer.getRenderTarget()
    for (const item of masked)
      if (item.visible) {
        hidden.push(item)
        item.visible = false
      }
    try {
      uniforms.hasView.value = 0
      renderer.setRenderTarget(buffer)
      renderer.render(scene, view)
    } finally {
      renderer.setRenderTarget(prior)
      hidden.forEach((item) => (item.visible = true))
      hidden.length = 0
    }
    uniforms.hasView.value = 1
  }
  function render(scene: T.Scene, eye: T.PerspectiveCamera, hdr: boolean, now: number) {
    if (!floor.enabled && layers.length === 1) return
    eye.updateMatrixWorld()
    renderer.getDrawingBufferSize(size)
    vp.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    frustum.setFromProjectionMatrix(vp)
    for (const target of layers) draw(target, scene, eye, hdr, now)
  }
  function release() {
    for (const target of layers) discard(target)
  }
  function invalidate() {
    for (const target of layers) target.last = -Infinity
  }
  return { prepare, render, uniforms, release, invalidate }
}
export type Reflection = ReturnType<typeof planar>
