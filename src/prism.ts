import * as T from 'three'
import type { Kit } from './craft'
import { flight, banister } from './banister'
import { grain } from './grain'
import { smooth } from './terrain'

export const drop = 450 * 0.3048
export const crest = 12
export const start = -45,
  end = 47
export const pathZ = (x: number) => 19 - (x - start) * 0.11 - 17 * smooth(x, 7, 47)
export function pathY(x: number) {
  if (x > crest) return 152.33 - (152.33 - drop - 0.25) * ((x - crest) / (end - crest)) ** 2
  // A shallow landing over the shingle before the bow turns upward.
  // Integrate smoothstep to keep the tangent continuous at both joins.
  const u = x - start
  const s = 0.109,
    flat = 4.7,
    turn = 8.26
  const t = T.MathUtils.clamp((u - flat) / turn, 0, 1)
  const run = s * u + (1 - s) * (turn * (t * t * t - 0.5 * t ** 4) + Math.max(0, u - flat - turn))
  const span = crest - start - (1 - s) * (flat + 0.5 * turn)
  return 1.1 + 151.23 * Math.sin((Math.PI * 0.5 * run) / span)
}

// A wide, faint band of refracted light which condenses into a two-sided
// walkable ribbon. The surface and the camera use the same curved baseline.
export function rainbow(k: Kit, p: T.Object3D, solid: boolean) {
  const group = k.group(p, 0, 0, 0, 59)
  const fog = k.scene.fog
  const progress = (k.scene.userData.spectrum = { value: solid ? 1 : 0 })
  // Only the three close approaches need a snapshot for refraction.
  const close = [125, 47, 202].includes(k.lightField.room)
  k.scene.userData.crystal = close && solid
  const stairs = solid ? flight(start, crest, end, pathY, pathZ) : null
  const view = { image: { value: null as T.Texture | null }, screen: { value: new T.Vector2() } }
  if (stairs && close) {
    group.add(banister(stairs, progress, k.lightField.room === 47, k.lightField.sun, view))
  }
  const dx = new T.Vector3(),
    cross = new T.Vector3(),
    pt = new T.Vector3()
  for (const pass of [0, 1, 2]) {
    const surface = pass === 0
    const treads = surface ? stairs : null
    const steps = treads ? treads.length - 1 : 278,
      n = treads ? 10 : 24
    const geo = new T.PlaneGeometry(1, 1, steps, n)
    const { position: a, uv } = geo.attributes
    const runs = new T.BufferAttribute(new Float32Array(a.count), 1)
    for (let j = 0; j <= steps; j++) {
      const x = treads ? treads[j].x : T.MathUtils.lerp(start, end, j / steps)
      const y = treads ? treads[j].y : pathY(x),
        z = pathZ(x)
      dx.set(0.02, pathY(x + 0.01) - pathY(x - 0.01), pathZ(x + 0.01) - pathZ(x - 0.01)).normalize()
      cross.crossVectors(new T.Vector3(0, 0, 1), dx).normalize()
      for (let i = 0; i <= n; i++) {
        const r = i / n - 0.5
        pt.set(x, y, z)
        if (surface) {
          pt.z += r * 3.376
          pt.y -= 0.37 * r * r
        } else {
          pt.addScaledVector(cross, r * (pass === 1 ? 5.71 : 11.214))
          pt.z += (pass === 1 ? 0.029 : 1.13) + 0.119 * Math.cos(r * 5.8)
        }
        const index = j + i * (steps + 1)
        a.setXYZ(index, pt.x, pt.y, pt.z)
        if (treads) {
          uv.setX(index, (x - start) / (end - start))
          runs.setX(index, j * 0.5)
        }
      }
    }
    geo.setAttribute('runNumber', runs)
    geo.computeVertexNormals()
    const m = new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        noiseMap: { value: grain },
        surface: { value: surface ? 1 : 0 },
        progress,
        fromEast: { value: k.lightField.room === 47 ? 1 : 0 },
        ...view,
        halo: { value: pass === 2 ? 1 : 0 },
        fade: { value: fog instanceof T.FogExp2 ? fog.density : 0 },
      },
      vertexShader: `attribute float runNumber;
        varying vec2 st;varying float range,incidence,riser;
        void main(){
          st=uv;
          riser=runNumber;
          vec4 eye=modelViewMatrix*vec4(position,1.);
          range=length(eye.xyz);
          incidence=abs(dot(normalMatrix*normal,normalize(eye.xyz)));
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader: `
        uniform sampler2D noiseMap;
        uniform sampler2D image;
        uniform vec2 screen;
        uniform float time,surface,progress,fromEast,halo,fade;
        varying vec2 st; varying float range,incidence,riser;
        vec3 spectrum(float x){
          vec3 red=vec3(1.36,.045,.014),orange=vec3(1.24,.314,.015);
          vec3 gold=vec3(1.54,1.137,.025),green=vec3(.061,.773,.189);
          vec3 cyan=vec3(.026,.693,1.01),blue=vec3(.049,.139,1.12),violet=vec3(.464,.042,.934);
          vec3 c=mix(red,orange,smoothstep(.046,.202,x));
          c=mix(c,gold,smoothstep(.163,.318,x));
          c=mix(c,green,smoothstep(.311,.482,x));
          c=mix(c,cyan,smoothstep(.457,.641,x));
          c=mix(c,blue,smoothstep(.639,.782,x));
          return mix(c,violet,smoothstep(.739,.946,x));
        }
        void main(){
          vec2 uv=vec2(st.x*7.,st.y);
          vec4 a=texture2D(noiseMap,uv*vec2(.627,.364)-vec2(.048*time,0.));
          vec4 b=texture2D(noiseMap,uv*vec2(3.76,.573)+vec2(.068*time,.071*a.b));
          float travel=mix(st.x,1.-st.x,fromEast);
          float wave=.03+.53*travel+.036*(a.b-.5)+.026*(b.g-.5);
          float solid=smoothstep(wave,wave+.39,progress);
          float front=4.*solid*(1.-solid);
          float t=st.y+.027*(a.b-.5)+.016*(b.a-.5);
          float width=min(t,1.-t);
          float border=smoothstep(.001,mix(.283,.099,solid*surface),width);
          float air=exp(-fade*fade*range*range*.874);
          float field=.427+.512*a.g+.376*b.b;
          float amount=mix(.228,.234,solid);
          if(surface>.5)amount=mix(.026,.739,solid);
          if(halo>.5)amount=.044;
          vec3 c=spectrum(t);
          float thread=pow(abs(cos(t*119.+a.a*1.43)),12.)*(1.-smoothstep(.009,.022,fwidth(t)));
          float sparkles=smoothstep(.76,.84,.51*b.g+.49*b.r);
          vec4 glints=texture2D(noiseMap,uv*vec2(17.1,3.771)-vec2(.46*time,0.));
          float fleck=smoothstep(.681,.776,.46*glints.b+.54*glints.a);
          sparkles+=fleck*1.67*surface*solid*(1.-smoothstep(6.,18.,range));
          float edge=exp(-43.*abs(width-.037));
          c*=.686+.387*field+surface*solid*(thread*.203+.061);
          float fraction=fract(riser);
          float face=step(.5,fraction);
          float coverage=1.-smoothstep(.04,.47,fwidth(riser));
          float nosing=exp(-52.*abs(fraction-.49))*coverage;
          float nearEye=1.-smoothstep(9.,48.,range);
          float strength=solid*surface*nearEye;
          // The solid bow carries a thin, wavy glass skin. Split the
          // distant view into three refracted rays, adding more separation
          // at glancing angles. Use the same river the player can see
          // through the bridge. Reflections and the LDR tier skip this tap.
          if(screen.x>0.&&strength>.001){
            vec2 uv0=gl_FragCoord.xy*screen;
            vec2 striae=vec2(b.a-.51,a.g-.5)+.37*(glints.ab-.5);
            vec2 deflection=(.234+.746*(1.-incidence))*vec2(.026,.043)*striae;
            vec2 fray=vec2(.0029,.0047)*(striae+.21*vec2(t-.5,1.));
            vec2 v=clamp(uv0+deflection,.001,.999);
            vec3 under=vec3(texture2D(image,v-fray).r,texture2D(image,v).g,texture2D(image,v+fray).b);
            c=mix(c,under*(.727+.373*c)+c*.541,.584*strength);
          }
          // Each riser is a real vertical plane. Filter the bevel when
          // successive treads converge to less than one screen pixel.
          c*=1.-.418*face*coverage*strength;
          c+=vec3(.934,.864,.691)*nosing*strength*.878;
          // A luminous seam catches the light as the sceptre is waved.
          float ridge=exp(-118.*abs(width-.059));
          float glint=pow(abs(sin(81.*t+21.*a.a+8.*b.g+time*1.6)),28.);
          c+=vec3(.69,.819,1.)*strength*(.558*ridge+.317*glint*fleck);
          c+=(vec3(.91,.96,1.11)+.4*c)*front*(1.511+sparkles*2.2+fleck*2.1);
          amount+=front*surface*.249;
          c+=vec3(.764,.879,.926)*(.166*halo+sparkles*.871+.088+edge*1.236*surface*solid);
          float alpha=clamp(amount*air*border*field,0.,.963);
          // Let the airborne spectrum meet the spray gradually. Only
          // the solid stair has a hard edge at either end of the valley.
          float falloff=smoothstep(.0,.029,st.x)*(1.-smoothstep(.98,1.,st.x));
          alpha*=mix(falloff,1.,solid*surface);
          if(surface<.5){
            float across=smoothstep(.133,.611,incidence);
            alpha*=mix(smoothstep(.58,5.43,range),smoothstep(4.6,17.9,range),solid);
            alpha*=mix(.166+.834*across,(.027+.75*across)*(1.-smoothstep(.412,.821,st.x)),solid);
          }
          else alpha*=(.707+.293*smoothstep(.0,.338,st.x))*(1.-.631*solid*smoothstep(16.,83.,range));
          gl_FragColor=vec4(c,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
      blending: surface ? T.NormalBlending : T.AdditiveBlending,
    })
    const band = new T.Mesh(geo, m)
    band.renderOrder = pass === 0 ? 15 : 14
    band.onBeforeRender = (_r, scene) => {
      const u = m.uniforms
      u.time.value = scene.userData.time ?? 0
      if (!surface) return
      const picture = close && solid ? scene.userData.snapshot?.() : null
      u.image.value = picture || null
      if (picture) u.screen.value.set(1 / picture.image.width, 1 / picture.image.height)
      else u.screen.value.set(0, 0)
    }
    group.add(band)
  }
  return group
}

// The interpreter creates the treasure on this turn. Let the coins rise
// into the light, with individual glints following short ballistic arcs.
// An interrupted animation always yields to the next interpreter snapshot.
export function shimmer(scene: T.Scene, pot: T.Object3D) {
  const ground = pot.position.y
  const glow = scene.userData.goldLight as T.PointLight
  const intensity = glow.intensity
  const sparks: number[] = []
  let seed = 10671
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 122; i++) {
    const angle = rand() * Math.PI * 2,
      s = 0.244 + rand() * 0.684
    sparks.push(s * Math.cos(angle), 0.54 + rand() * 0.628, s * Math.sin(angle), rand())
  }
  const g = new T.BufferGeometry()
  const data = new T.InterleavedBuffer(new Float32Array(sparks), 4)
  g.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  g.setAttribute('delay', new T.InterleavedBufferAttribute(data, 1, 3))
  const m = new T.ShaderMaterial({
    uniforms: { age: { value: 0 }, height: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute float delay;
      uniform float age,height;
      varying float flash;
      void main(){
        float t=clamp((age-delay*.337-.116)*1.829,0.,1.);
        flash=sin(t*3.14159);
        vec3 p=vec3(position.x*(.157+t),.238+position.y*t*(1.-t)*3.43,position.z*(.157+t));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(height*(.013+.037*delay)*flash/max(.4,-eye.z),1.,37.);
      }`,
    fragmentShader: `
      varying float flash;
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float glow=exp(-dot(p,p)*6.3);
        float ray=exp(-min(p.x,p.y)*23.)*max(0.,1.-max(p.x,p.y));
        gl_FragColor=vec4(6.2,3.32,.79,flash*(.83*glow+.53*ray));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const motes = new T.Points(g, m)
  motes.position.copy(pot.position)
  motes.renderOrder = 18
  motes.frustumCulled = false
  motes.userData.skipMirror = true
  motes.onBeforeRender = (renderer) => {
    m.uniforms.height.value = renderer.domElement.height
  }
  scene.add(motes)
  const animate = (t: number) => {
    const amount = T.MathUtils.smoothstep(t, 0.14, 0.794)
    pot.position.y = ground - 0.689 * (1 - amount)
    glow.intensity = intensity * (amount + Math.sin(amount * Math.PI) * 2.391)
    m.uniforms.age.value = t
    motes.visible = t > 0 && t < 1
  }
  animate(0)
  return animate
}
