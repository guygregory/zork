import * as T from 'three'
import { packed } from './library'
import { surfaceNormals } from './lighting'

// In the inspection view there is no room behind the camera. Reflect two
// long diffusers and a dim sweep instead, with highlights that widen with
// roughness. This keeps silver and polished gold legible during rotation.
const panels = `
  vec3 toEye=normalize(vViewPosition);
  vec3 R=reflect(-toEye,normal);
  float f=clamp(dot(toEye,normal),0.,1.);
  float width=material.roughness*.58;
  float a=1.-smoothstep(.085,.169+width,abs(R.x+.547+.169*R.y));
  a*=smoothstep(-.44,.116,R.y)*smoothstep(-.481,.31,R.z);
  float b=1.-smoothstep(.037,.086+width,abs(R.x-.624+.093*R.y));
  b*=smoothstep(-.474,.414,R.y);
  float strip=smoothstep(.67,.88,R.y);
  vec3 above=vec3(.761,.814,.928)*(.162+strip*.746);
  vec3 below=vec3(.451,.237,.081)*(.264-.221*R.y);
  vec3 sweep=mix(below,above,smoothstep(-.361,.473,R.y));
  sweep+=vec3(1.,.845,.611)*a*2.394+vec3(.675,.79,1.)*b*1.783;
  vec3 tint=mix(vec3(.043),diffuseColor.rgb,metalnessFactor);
  tint=mix(tint,vec3(1.),pow(1.-f,5.));
  outgoingLight+=sweep*tint*(1.-.881*material.roughness);
`

function illumination(scene: T.Scene) {
  const key = new T.DirectionalLight(0xffdfa7, 2.547)
  key.position.set(-2, 3, 3)
  const rim = new T.DirectionalLight(0xafdcff, 3.387)
  rim.position.set(1, 1, -2)
  const fill = new T.DirectionalLight(0xeaffff, 1.49)
  fill.position.set(3, -0.5, 2)
  scene.add(new T.HemisphereLight(0xfff2dc, 0x745954, 1.254), key, rim, fill)
  scene.traverse((o: any) => {
    const m = o.material
    if (!(m instanceof T.MeshStandardMaterial)) return
    const nr = packed(m.map?.name || '') && !!m.normalMap
    m.customProgramCacheKey = () => (nr ? 'studio-nr' : 'studio')
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <normal_fragment_maps>', surfaceNormals(nr))
        .replace('#include <opaque_fragment>', panels + '\n#include <opaque_fragment>')
    }
  })
}

export function rotateItem(renderer: T.WebGLRenderer, scene: T.Scene, model: T.Object3D, id: number) {
  const screen = renderer.domElement
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.083
  const pivot = new T.Group()
  scene.add(pivot)
  pivot.add(model)
  const bounds = new T.Box3().setFromObject(pivot, true)
  if (bounds.isEmpty()) return
  model.position.sub(bounds.getCenter(new T.Vector3()))
  const page = [24, 17, 215, 76, 180].includes(id)
  const upright = [41, 92, 195].includes(id)
  const long = [23, 36, 132, 114, 165, 227, 232, 246].includes(id)
  if (long) pivot.rotation.set(0.138, -0.51, id === 114 ? -0.36 : -1.261, 'ZXY')
  else if (id === 208) pivot.rotation.set(0.61, 1.077, 0)
  else if (id === 201) pivot.rotation.set(1.049, -0.182, 0.154)
  else if (page) pivot.rotation.set(1.496, 0.018, 0)
  else if (upright) pivot.rotation.set(0.046, 0.086, 0)
  else
    pivot.rotation.set(
      [126, 196, 236, 214, 135, 58, 68, 219, 96, 181].includes(id) ? 0.812 : 0.256,
      id === 36 ? 0.763 : -0.342,
      0,
    )
  const eye = new T.PerspectiveCamera(29, screen.width / screen.height, 0.013, 20)
  eye.position.z = 5
  const slope = Math.tan((eye.fov * Math.PI) / 360)
  const extents = new T.Vector3(),
    center = new T.Vector3()
  illumination(scene)
  // Fit the rotated silhouette including the depth of the nearest corner.
  // Broad objects like swords use the width of the panel.
  const draw = () => {
    pivot.position.setScalar(0)
    pivot.scale.setScalar(1)
    bounds.setFromObject(pivot, true)
    bounds.getSize(extents)
    bounds.getCenter(center)
    const h = Math.max(extents.y, extents.x / eye.aspect)
    const scale = (2 * eye.position.z * slope * 0.924) / Math.max(0.00001, h + extents.z * slope)
    pivot.scale.setScalar(scale)
    pivot.position.copy(center).multiplyScalar(-scale)
    renderer.render(scene, eye)
  }
  let x = 0,
    y = 0
  screen.onpointerdown = (e) => {
    if (!e.isPrimary) return
    x = e.clientX
    y = e.clientY
    screen.setPointerCapture(e.pointerId)
  }
  screen.onpointermove = (e) => {
    if (!e.isPrimary || !screen.hasPointerCapture(e.pointerId)) return
    pivot.rotateOnWorldAxis(new T.Vector3(0, 1, 0), 0.014 * (e.clientX - x))
    pivot.rotateOnWorldAxis(new T.Vector3(1, 0, 0), 0.014 * (e.clientY - y))
    x = e.clientX
    y = e.clientY
    draw()
  }
  draw()
}
