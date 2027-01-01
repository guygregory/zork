import { forestEdge } from './spruceline'
import { wrapSurface } from './wrapped'
import * as T from 'three'
import type { Kit } from './craft'
import { tex } from './library'
import { bough, canopy } from './foliage'
import { highRange } from './heightfield'
import { reuse } from './visit'

const pi = Math.PI,
  tau = pi * 2

// Keep the sky aligned with the directional light. Reproject only the top
// hemisphere of the panorama. Everything below is local terrain.
// In a cave, restrict the panorama to the plane just above the shaft.
// A bent passage or a closed doorway should never show a line of sky.
export function sky(k: Kit, evening = 0, aperture?: T.Vector4) {
  const { scene, lightField } = k
  const { sun } = lightField
  const dir = sun.position.clone().sub(sun.target.position).normalize()
  const env = tex(evening ? 'table_mountain_2_puresky' : 'kloofendal_48d_partly_cloudy_puresky')
  // An anisotropic fetch can derive its own footprint across the atan
  // branch cut even when given explicit gradients. Use the corrected
  // gradients below and clamp elevation at the zenith.
  env.anisotropy = 1
  env.wrapT = T.ClampToEdgeWrapping
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      evening: { value: evening },
      env: { value: env },
      toward: { value: dir },
      tint: { value: scene.fog?.color },
    },
    vertexShader: aperture
      ? `
      varying vec3 ray;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        ray=p.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`
      : `
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 toward,tint;
      uniform float evening;
      uniform sampler2D env;
      void main(){
        vec3 d=normalize(ray);
        vec2 east=normalize(vec2(-toward.z,toward.x));
        float azimuth=atan(dot(d.xz,east),dot(d.xz,normalize(toward.xz)));
        float elevation=asin(clamp(d.y,-1.,1.));
        float sunHeight=asin(toward.y);
        float pitch=elevation<sunHeight?.83776*elevation/sunHeight:
          .83776+(elevation-sunHeight)*.7330363/(1.5707963-sunHeight);
        if(evening>0.){
          // Table Mountain's sun is 7.4 degrees up in the original panorama.
          // Fit the cloud bank to the lower sun without moving the zenith.
          float u=max(0.,elevation);
          float align=mix(.11,.129,smoothstep(0.,.6,max(0.,dot(d,toward))));
          float bend=(u<sunHeight)?u*align/sunHeight:align+(u-sunHeight)*(1.570796-align)/(1.570796-sunHeight);
          pitch=mix(u,bend,smoothstep(.29,.923,dot(d,toward)));
        }
        vec2 uv=vec2((evening>0.?.6377:.601)+azimuth/6.2831853,.5+max(evening>0.?.001:.175,pitch)/3.14159265);
        // A quad crossing the atan seam spans just a few texels, even
        // when the raw longitude jumps by a complete turn. Keep its mip
        // footprint local on both sides of the meridian.
        vec2 du=dFdx(uv),dv=dFdy(uv);
        du.x-=round(du.x);
        dv.x-=round(dv.x);
        vec3 cloud=textureGrad(env,uv,du,dv).rgb;
        vec3 sky=mix(vec3(.678,.817,1.04),cloud*1.584,smoothstep(.132,.331,pitch));
        float v=clamp(dot(d,toward),0.,1.);
        sky+=vec3(1.6,1.26,.81)*(.578*pow(v,31.)+4.814*pow(v,268.)+37.*pow(v,2362.));
        sky=mix(tint*1.069,sky,smoothstep(-.133,.431,d.y));
        if(evening>0.){
          vec3 dusk=mix(vec3(2.713,1.673,.923),vec3(.85,.791,.804),smoothstep(.043,.319,d.y));
          float rim=smoothstep(.312,.822,cloud.r)*(1.-smoothstep(.741,1.,cloud.g));
          vec3 lit=cloud*mix(vec3(1.423,1.753,2.147),vec3(2.247,1.862,1.59),rim);
          dusk=mix(dusk,lit,smoothstep(.063,.457,d.y));
          dusk+=vec3(1.,.452,.121)*pow(v,7.)*.44;
          dusk+=vec3(2.41,1.66,.82)*(1.433*pow(v,61.)+5.424*pow(v,371.)+45.*pow(v,4244.));
          sky=mix(sky,dusk,evening);
        }
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const dome = new T.Mesh(
    aperture ? new T.PlaneGeometry(aperture.w * 2, aperture.w * 2) : new T.SphereGeometry(20, 49, 24),
    material,
  )
  if (aperture) {
    dome.rotation.x = -pi * 0.5
    dome.position.set(aperture.x, aperture.y, aperture.z)
  }
  dome.renderOrder = -100
  dome.frustumCulled = false
  dome.userData.noBake = true
  scene.add(dome)
}

// The valley holds much denser mist than the sunlit ridges. Integrate
// exponential air density over elevation. Ordinary ground fog reaches one
// at this distance, making the snow and the lee face the same flat colour.
function highAir(k: Kit, tint: T.Color, radius: number) {
  const sun = k.lightField.sun
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      scale: { value: 1 / radius },
      toward: { value: sun.position.clone().sub(sun.target.position).normalize() },
      mist: { value: k.scene.fog?.color },
      stone: { value: tex('marble_cliff_04') },
      tint: { value: tint },
    },
    vertexShader: `
      uniform float scale;
      attribute vec3 shape;
      varying vec3 point,face;
      varying vec3 landform;
      varying vec3 cliff,axis;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        face=mat3(modelMatrix)*normal;
        point=p.xyz;
        landform=shape;
        cliff=position*scale;
        axis=normal;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 point,face;
      varying vec3 landform;
      varying vec3 cliff,axis;
      uniform sampler2D stone;
      uniform vec3 toward,mist,tint;
      void main(){
        vec3 ray=point-cameraPosition;
        float d=max(.01,length(ray));
        ray/=d;
        vec3 n=normalize(face);
        if(dot(ray,n)>0.)n=-n;
        // Texture in units of the mountain itself. A cliff can have the
        // same height as its length on the map. Blend on the three planes
        // so a fault doesn't smear where the ridge turns to face the eye.
        vec3 p=cliff*16.7;
        p.y+=dot(p.xz,vec2(.192,-.218));
        vec3 w=normalize(axis);
        w=w*w;
        w=w*w;
        w/=max(.00001,w.x+w.y+w.z);
        vec3 grit=texture2D(stone,p.zy).rgb*w.x+texture2D(stone,p.xz).rgb*w.y+texture2D(stone,p.xy).rgb*w.z;
        vec3 q=p*3.81;
        float chip=dot(w,vec3(texture2D(stone,q.zy).r,texture2D(stone,q.xz).r,texture2D(stone,q.xy).r));
        float vein=dot(grit,vec3(.34,.41,.25));
        // Exposed beds are almost bare. Snow collects on shelves and
        // in gullies before settling on the face of the summit.
        float bank=smoothstep(.027,.71,n.y);
        float drift=landform.x+bank*.459+.156*(1.-landform.y)+.216*(chip+vein)-.139;
        float snow=smoothstep(.794,.962,drift);
        float sunlit=smoothstep(-.05,.79,dot(n,toward))*landform.z;
        vec3 slate=mix(vec3(.068,.074,.099),vec3(.433,.352,.298),clamp(vein*1.61,0.,1.));
        vec3 palette=mix(slate,vec3(.588,.731,.912)+chip*.376,snow);
        vec3 skylight=vec3(.334,.453,.745)*(.714+.286*n.y);
        vec3 light=skylight+vec3(1.692,1.443,1.218)*sunlit;
        vec3 rock=palette*tint*light*landform.y*(.756+.934*chip);
        float climb=max(.001,ray.y*d/31.);
        float optical=(1.-exp(-climb))/climb;
        float trans=exp(-min(6.,d*(.00063+.0086*optical)));
        float rim=pow(max(0.,dot(toward,ray)),12.);
        vec3 air=mist*mix(vec3(.866,.907,.971),vec3(.337,.461,.68),smoothstep(.061,.5,ray.y));
        air+=vec3(.543,.413,.272)*rim;
        gl_FragColor=vec4(mix(air,rock,trans),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

// Ridges form a full circle around the player. Preserve the long slopes
// in the distance and break the silhouette with narrower rock needles.
export function peaks(
  k: Kit,
  p: T.Object3D,
  radius: number,
  foot: number,
  height: number,
  seed = 3,
  tint = new T.Color(1, 1, 1),
) {
  const m = highAir(k, tint, radius)
  p.updateWorldMatrix(true, false)
  const sun = m.uniforms.toward.value.clone().transformDirection(p.matrixWorld.clone().invert())
  const key = ['peaks', radius, foot, height, seed, !!k.scene.userData.economy, sun.x, sun.y, sun.z]
  const geo = reuse(k, key.join('/'), () => {
    const mesh = highRange(radius, foot, height, seed, sun, !!k.scene.userData.economy)
    wrapSurface(mesh)
    return mesh
  })
  const range = k.mesh(p, geo, m, 0, 0, 0, 1, 1, 1)
  range.renderOrder = 100
  range.castShadow = false
  range.userData.noBake = true
  // Never part of a nearby click, even when a platform owns this view.
  range.userData.distant = true
  return range
}

// Dense spruce silhouette at a distance, individual boughs up close.
let standMap: T.CanvasTexture | undefined
function treeAtlas() {
  if (standMap) return standMap
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 768
  const brush = c.getContext('2d')!
  let seed = 15236
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Dense spruce, ragged fir, high-crowned pine and weather-beaten
  // larch. Vary bottom clearance, gaps and branch curvature, keeping
  // the crown's youngest needles brighter on the side facing the sun.
  const kinds = [
    [651, 114, 0.789, 0.564, 1],
    [623, 94, 0.971, 0.391, 0.93],
    [529, 103, 0.92, 0.079, 1.1],
    [518, 91, 0.743, 0.13, 1.18],
    [458, 91, 0.486, -0.147, 1.22],
    [453, 82, 0.64, -0.04, 1.286],
    [654, 87, 1.04, 0.426, 0.79],
    [663, 71, 0.815, 0.449, 1.061],
  ]
  for (let i = 0; i < kinds.length; i++) {
    const [clearance, whorls, shape, droop, tint] = kinds[i]
    const cx = 128 + i * 256
    brush.fillStyle = '#3a2f24'
    brush.beginPath()
    brush.moveTo(cx - 4.6, 762)
    brush.lineTo(cx, 9)
    brush.lineTo(cx + 4.6, 762)
    brush.closePath()
    brush.fill()
    for (let j = 0; j < whorls; j++) {
      if (random() < 0.06 + 0.074 * (i % 2)) continue
      const t = 1 - (j + 0.5) / whorls
      const y = 19 + t * clearance + random() * 9
      const d = j % 2 ? 1 : -1
      const w = (0.061 + 0.913 * t ** shape) * (0.32 + 0.68 * random()) * (93 + i * 3)
      const fall = w * (droop - 0.181 + 0.46 * random())
      brush.beginPath()
      brush.moveTo(cx, y)
      brush.lineTo(cx + d * w, y + fall)
      brush.lineWidth = 2.2
      brush.strokeStyle = '#272e23'
      brush.stroke()
      for (let s = 0; s < 27; s++) {
        const q = random(),
          fx = cx + d * q * w,
          fy = y + q * fall + random() * 3
        const green = (21 + random() * 29 + 29 * (1 - t) + q * (d > 0 ? 13 : 29)) * tint
        brush.strokeStyle =
          'rgb(' +
          green * (0.61 + 0.053 * d + 0.037 * i) +
          ',' +
          green +
          ',' +
          green * (0.729 - 0.019 * i) +
          ')'
        brush.lineWidth = 1.074 + 3.776 * random()
        brush.beginPath()
        brush.moveTo(fx, fy)
        brush.quadraticCurveTo(fx + d * 7, fy + 3, fx + d * (7 + 12 * t), fy + random() * 32 - 9 + droop * 4)
        brush.stroke()
      }
    }
  }
  standMap = new T.CanvasTexture(c)
  standMap.colorSpace = T.SRGBColorSpace
  standMap.anisotropy = 4
  return standMap
}
export function woods(k: Kit, p: T.Object3D) {
  const { random, mat } = k
  const needles = canopy(k, p, true)
  const edge = forestEdge(k, p)
  const bark = mat(0xd4bda4, 'jolcham_oak_bark_01').clone()
  bark.vertexColors = true
  const pos: number[] = [],
    uv: number[] = [],
    tints: number[] = [],
    index: number[] = []
  function silhouette(x: number, y: number, z: number, h: number) {
    const a = tau * random(),
      w = h * (0.132 + random() * 0.101)
    const q = Math.floor(random() * 8),
      j = 0.412 + random() * 0.934
    edge?.add(x, y, z, h, w, a, j)
    for (let i = 0; i < 2; i++) {
      const angle = a + i * pi * 0.5
      const dx = Math.sin(angle) * w,
        dz = Math.cos(angle) * w
      const n = pos.length / 3
      pos.push(x - dx, y, z - dz, x + dx, y, z + dz, x - dx, y + h, z - dz, x + dx, y + h, z + dz)
      const u = q * 0.125 + 0.003,
        v = u + 0.119
      uv.push(u, 0.011, v, 0.011, u, 0.996, v, 0.996)
      for (const f of [0.517, 0.421, 1.18, 1.59])
        tints.push((0.916 + 0.11 * Math.sin(a)) * f * j, f * j, (0.871 + 0.125 * Math.cos(a)) * f * j)
      index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
    }
  }
  function spruce(x: number, y: number, z: number, h: number, full = true) {
    const r = h * (0.015 + random() * 0.0091)
    const offset = (random() - 0.5) * h * 0.04
    bough(
      p,
      bark,
      [
        [x, y - 0.614, z],
        [x, y + 0.42, z],
        [x + 0.17 * offset, y + 0.35 * h, z],
        [x + 0.67 * offset, y + 0.691 * h, z],
        [x + offset, y + h, z],
      ],
      [r * 1.488, r * 1.092, r * 0.891, r * 0.514, r * 0.071],
      9,
    )
    const layers = full ? 18 : 11
    for (let j = 0; j < layers; j++) {
      const t = 0.176 + (0.804 * j) / layers
      const width = h * (1 - t) * (0.187 + 0.077 * random()) + 0.29
      for (let n = 0; n < (full ? 9 : 6); n++) {
        const a = (full ? 0.69813 : 1.0472) * n + 2.2779 * j + 0.311 * random()
        const r = width * (0.727 + random() * 0.273)
        const dx = Math.sin(a) * r,
          dz = Math.cos(a) * r
        const sy = y + h * t,
          ey = sy - r * (0.176 + 0.354 * random())
        const px = x + offset * t
        if (full && j < 9)
          bough(
            p,
            bark,
            [
              [px, sy, z],
              [px + dx * 0.69, 0.331 * sy + 0.669 * ey, z + dz * 0.69],
              [px + dx, ey, z + dz],
            ],
            [h * 0.0032, h * 0.0021, h * 0.00053],
            5,
          )
        const scale = 0.52 + 0.63 * t + 0.319 * random()
        needles.spray(
          [px, sy, z],
          [px + dx, ey, z + dz],
          (full ? 0.961 : 1.413) * r,
          random() * 1.96 - 0.98,
          scale,
        )
        if (full)
          for (const d of [-1, 1]) {
            const q = ey - (0.077 + 0.211 * random()) * r
            needles.spray(
              [px + dx * 0.271, sy * 0.761 + ey * 0.239, z + dz * 0.271],
              [px + 0.839 * dx - d * 0.31 * dz, q, z + 0.839 * dz + d * 0.31 * dx],
              r * 0.544,
              d * 0.967,
              scale,
            )
          }
      }
    }
  }
  function finish() {
    if (pos.length) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
      geo.setIndex(index)
      const m = new T.MeshBasicMaterial({
        map: treeAtlas(),
        alphaTest: 0.264,
        side: T.DoubleSide,
        vertexColors: true,
      })
      const grove = new T.Mesh(geo, m)
      grove.castShadow = false
      p.add(grove)
    }
    needles.finish()
    edge?.finish()
  }
  return { spruce, silhouette, finish }
}
