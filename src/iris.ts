import * as T from 'three'
import type { Kit } from './craft'

// Once the player passes behind the shoulders, return towards the
// resting pose. A clamped atan2 alone jumps from one shoulder to the
// other at the seam, even on a slow walk around the character.
export function glance(yaw: number) {
  const bearing = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  const attention = 1 - T.MathUtils.smootherstep(Math.abs(bearing), 1.922, Math.PI)
  return attention * T.MathUtils.clamp(bearing, -1.52, 1.52)
}

export function blinkAt(time: number, giant: boolean) {
  const cycle = (time + 2.79) % 8.783
  const blink = Math.min(Math.abs(cycle - 1.52), Math.abs(cycle - 5.19), Math.abs(cycle - 5.576))
  return T.MathUtils.smootherstep(blink, 0.011, giant ? 0.176 : 0.111)
}

const eyeColour = `
  // Trace through the curved front surface to the iris. The dark pupil
  // and iris lie behind the specular catch light on the cornea.
  vec3 dome=normalize(onGlobe);
  vec3 throughLens=refract(normalize(onGlobe-inGlobe),dome,1./1.376);
  vec2 disk=onGlobe.xy+throughLens.xy*max(0.,(dome.z-.779)/max(.297,-throughLens.z));
  float rho=length(disk);
  float footprint=clamp(length(fwidth(disk)),.001,.194);
  float theta=atan(disk.y,disk.x+1.e-6);
  float spoke=theta+.047*sin(theta*13.+rho*4.)+.021*sin(theta*31.-rho*6.);
  float focus=1.-smoothstep(.021,.17,footprint);
  float fibres=.57+.12*sin(17.*spoke+9.*rho);
  fibres+=focus*(.191*sin(49.*spoke+rho*14.)+.123*sin(91.*spoke)+.081*sin(166.*spoke));
  float ring=.327+.014*sin(7.*theta)+.011*cos(19.*theta);
  float rim=1.-smoothstep(.439,.562,rho-.011*fibres);
  float rift=smoothstep(.0,.064+footprint,abs(rho-ring));
  float band=.3+.7*rift;
  // The pupil responds to the portable light as the player approaches.
  float stopRadius=.208+.108*smoothstep(.813,6.,length(vViewPosition));
  float opening=smoothstep(stopRadius-.5*footprint,stopRadius+.5*footprint,
    length(disk*vec2(1.052,.926)));
  float veins=abs(sin(16.*theta+1.8*sin(21.*rho+theta*4.)+.495*sin(49.*rho-theta*7.)));
  vec3 sclera=mix(vec3(.428,.268,.151),vec3(.162,.038,.023),
    smoothstep(.59,.947,rho)+.29*focus*(1.-smoothstep(.017,.133,veins)));
  #ifdef HUMAN_EYE
    sclera=mix(vec3(.596,.538,.447),vec3(.21,.079,.056),
      smoothstep(.515,.966,rho)+.16*focus*(1.-smoothstep(.017,.091,veins)));
  #endif
  float iris=1.-smoothstep(.543-footprint,.579+footprint,rho);
  float pigment=fibres*band*rim*opening;
  vec3 amber=diffuseColor.rgb*mix(vec3(1.24,1.5,1.26),vec3(.67,.498,.411),rho);
  #ifdef HUMAN_EYE
    amber=diffuseColor.rgb*(.923+.37*fibres)+vec3(.087,.049,.012)*(1.-smoothstep(.179,.435,rho));
  #else
    amber+=vec3(.164,.079,.016)*(1.-smoothstep(.181,.398,rho));
  #endif
  vec3 colour=mix(sclera,vec3(.006,.004,.003)+amber*pigment,iris);
  float shade=1.-.833*smoothstep(.143,.878,dome.y);
  diffuseColor.rgb=colour*shade;
  #ifndef HUMAN_EYE
    totalEmissiveRadiance+=amber*(.193*pigment*shade);
  #endif
  roughnessFactor=.218+.105*smoothstep(.37,.79,rho);
`

// Compose with the room's PBR shading, including lamp shadows and the
// local reflection field. A mesh has its own eye-space optical axis.
export function cornea(material: T.MeshStandardMaterial) {
  const key = material.customProgramCacheKey()
  const decorate = material.onBeforeCompile
  const human = material.userData.cornea === 'human'
  material.customProgramCacheKey = () => key + (human ? ':corneaHuman' : ':cornea')
  material.onBeforeCompile = function (shader, renderer) {
    decorate.call(this, shader, renderer)
    if (human) shader.fragmentShader = '#define HUMAN_EYE\n' + shader.fragmentShader
    const link = 'varying vec3 onGlobe,inGlobe;\n'
    shader.vertexShader =
      link +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      onGlobe=position;
      inGlobe=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      link +
      shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        eyeColour + '\n#include <normal_fragment_begin>',
      )
  }
}

// Each lid sweeps an arc around the same centre as the globe. The free
// edge has a dark lash line, a rolled rim and a crease just behind it.
function eyelid(side: number) {
  const points = [],
    colours = [],
    faces = []
  const profile = [
    [-0.017, 1.011, 0.116],
    [0.019, 1.048, 0.161],
    [0.065, 1.069, 0.756],
    [0.111, 1.076, 1.006],
    [0.183, 1.068, 0.824],
    [0.211, 1.049, 0.369],
    [0.242, 1.066, 0.628],
    [0.346, 1.093, 0.893],
    [0.481, 1.096, 1.07],
    [0.671, 1.082, 0.912],
    [0.831, 1.062, 0.664],
    [1.071, 1.039, 0.729],
    [1.294, 1.029, 0.682],
    [1.521, 1.026, 0.513],
    [1.813, 1.01, 0.445],
  ]
  const columns = 28
  for (let j = 0; j < profile.length; j++) {
    const [angle, rad, shade] = profile[j]
    for (let i = 0; i <= columns; i++) {
      const u = (i / columns - 0.5) * 3.122
      const m = Math.cos(u),
        x = Math.sin(u)
      const tilt = side * angle - 0.134 * m
      const r = rad * m
      points.push(1.024 * x, r * Math.sin(tilt), r * Math.cos(tilt))
      colours.push(shade, shade * 0.914, shade * 0.867)
      if (!i || !j) continue
      const a = j * (columns + 1) + i,
        b = a - columns - 1
      if (side > 0) faces.push(b - 1, b, a, a, a - 1, b - 1)
      else faces.push(b - 1, a, b, a, b - 1, a - 1)
    }
  }
  const shell = new T.BufferGeometry()
  shell.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shell.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  shell.setIndex(faces)
  shell.computeVertexNormals()
  return shell
}

export function eye(
  k: Kit,
  head: T.Group,
  x: number,
  y: number,
  z: number,
  r: number,
  tint: number,
  closed = false,
  human = false,
) {
  const socket = k.group(head, x, y, z)
  socket.scale.set(r, r * (human ? 0.854 : 0.91), r)
  if (human) socket.rotation.z = Math.sign(x) * 0.144
  socket.userData.movable = true
  const iris = k.mat(tint).clone()
  iris.userData.cornea = human ? 'human' : 'beast'
  iris.roughness = 0.24
  cornea(iris)
  const globe = k.mesh(socket, new T.SphereGeometry(1, 32, 24), iris, 0, 0, 0, 1, 1, 1)
  globe.userData.movable = true
  const skin = k.mat(head.userData.tone).clone()
  skin.vertexColors = true
  const lids = [1, -1].map((side) => {
    const lid = k.mesh(socket, eyelid(side), skin, 0, 0, 0, 1, 1, 1)
    lid.userData.movable = true
    return lid
  })
  const wink = (open: number, yaw: number, pitch: number) => {
    if (closed) open *= head.userData.awake ?? 0
    globe.rotation.set(pitch, yaw, 0, 'YXZ')
    lids[0].rotation.x = -open * ((human ? 0.519 : 0.855) - 0.244 * pitch)
    lids[1].rotation.x = open * ((human ? 0.314 : 0.523) + 0.133 * pitch)
  }
  const eyes = (head.userData.eyes ??= [])
  eyes.push(wink)
  wink(1, 0, 0)
}
