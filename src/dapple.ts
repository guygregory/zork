import * as T from 'three'

// The red channel holds blocker depth. On flexible plants, record the
// phase and amplitude of the dominant wave in the two unused channels.
// The alpha tag distinguishes it from stationary wood, stone and trim.
// Interpolating sine and cosine avoids a seam at a phase wrap.
function leafDepth() {
  const m = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking })
  m.customProgramCacheKey = () => 'swayDepth'
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute float flexibility;
      varying vec2 canopy;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float front=dot(position.xz,vec2(.543,.324));
      float phase=2.35*front+.57*position.y;
      float gust=.68+.19*sin(.827*front-position.z*.31);
      canopy=vec2(sin(phase),cos(phase))*gust*min(1.,flexibility);
    `,
      )
    shader.fragmentShader =
      'varying vec2 canopy;\n' +
      shader.fragmentShader.replace(
        'vec4( vec3( 1.0 - fragCoordZ ), opacity )',
        'vec4(1.-fragCoordZ,.5+.5*canopy,.25)',
      )
  }
  return m
}

export function dapple(scene: T.Scene, sun: T.DirectionalLight, time: { value: number }) {
  let leafy = false
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.castShadow || !o.geometry.hasAttribute('flexibility')) return
    leafy = true
    o.customDepthMaterial ??= leafDepth()
  })
  if (!leafy) return
  sun.shadow.needsUpdate = true
  // Project the average direction of canopy movement onto the light's
  // horizontal and vertical axes. Short twitches stay in the vertex shader.
  const { left, right, bottom, top } = sun.shadow.camera
  const rotation = new T.Matrix4().lookAt(sun.position, sun.target.position, sun.up).transpose()
  const path = new T.Vector3(1, 0.41, 0.44).applyMatrix4(rotation).multiplyScalar(0.052)
  const axis = new T.Vector2(path.x / (right - left), path.y / (top - bottom))
  const cycle = new T.Vector2()
  let previous = -1
  return {
    leafAxis: { value: axis },
    leafPhase: {
      get value() {
        if (time.value !== previous) {
          previous = time.value
          const phase = -2.35 * 0.93 * previous
          cycle.set(Math.cos(phase), Math.sin(phase))
        }
        return cycle
      },
    },
  }
}
