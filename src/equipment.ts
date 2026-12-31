import * as T from 'three'

/** Dynamic brass lamp with turned fittings and a suspension bail. Its glass
 * and reflector use local-space highlights, keeping the light in the housing
 * instead of blowing out the entire lamp when it sits beside the camera. */
export function brassLamp(held: T.Group, on: boolean) {
  const lathe = (profile: number[][], material: T.Material, n = 32) => {
    const m = new T.Mesh(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        n,
      ),
      material,
    )
    held.add(m)
    return m
  }
  const brass = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 n,p;
      void main(){
        n=normalize(normalMatrix*normal);
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p;
      void main(){
        vec3 norm=normalize(n);
        float l=max(0.,dot(norm,normalize(vec3(-.8,.72,.64))));
        float gloss=pow(max(0.,dot(norm,normalize(vec3(-.68,.08,1.)))),22.);
        float film=.065*sin(p.y*2600.+9.*cos(200.*p.z))+ .04*cos(800.*p.z+1100.*p.x);
        vec3 c=vec3(.105,.051,.016)+vec3(.79,.42,.12)*(l+film)+vec3(1.,.87,.45)*gloss;
        c+=vec3(.35,.16,.05)*max(0.,dot(norm,vec3(.86,-.3,.16)));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const dark = new T.MeshBasicMaterial({ color: 0x4e311c })
  const glowing = new T.ShaderMaterial({
    vertexShader: `varying vec3 p,n;
      void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p,n;
      void main(){
        float edge=pow(abs(normalize(n).z),2.);
        float center=smoothstep(.02,.05,p.y)*(1.-smoothstep(.12,.16,p.y));
        vec3 c=mix(vec3(.8,.3,.031),vec3(4.,2.6,.71),center*(.44+.56*edge));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  lathe(
    [
      [0, -0.018],
      [0.066, -0.018],
      [0.072, -0.014],
      [0.072, -0.009],
      [0.063, -0.006],
      [0.06, 0.014],
      [0.065, 0.017],
      [0.064, 0.021],
      [0.052, 0.025],
      [0, 0.025],
    ],
    brass,
  )
  lathe(
    [
      [0, 0.139],
      [0.061, 0.139],
      [0.071, 0.142],
      [0.071, 0.146],
      [0.05, 0.15],
      [0.046, 0.163],
      [0.038, 0.167],
      [0.037, 0.184],
      [0.045, 0.185],
      [0.042, 0.191],
      [0.027, 0.195],
      [0.021, 0.2],
      [0, 0.2],
    ],
    brass,
  )
  lathe(
    [
      [0.057, 0.023],
      [0.055, 0.029],
      [0.049, 0.04],
      [0.049, 0.125],
      [0.054, 0.139],
    ],
    on ? glowing : new T.MeshBasicMaterial({ color: 0xc1b399 }),
  )
  for (const [y, r, t] of [
    [0.005, 0.063, 0.0014],
    [0.024, 0.055, 0.0018],
    [0.138, 0.056, 0.0019],
    [0.171, 0.038, 0.0028],
    [0.18, 0.038, 0.0016],
  ]) {
    const band = new T.Mesh(new T.TorusGeometry(r, t, 6, 32), dark)
    band.position.y = y
    band.rotation.x = Math.PI / 2
    held.add(band)
  }
  const wire = (points: number[][], r: number, m: T.Material) => {
    const spline = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const model = new T.Mesh(new T.TubeGeometry(spline, 24, r, 7, false), m)
    held.add(model)
  }
  wire(
    [
      [-0.063, 0.15, 0],
      [-0.07, 0.215, 0],
      [-0.043, 0.251, 0],
      [0, 0.26, 0],
      [0.043, 0.251, 0],
      [0.07, 0.215, 0],
      [0.063, 0.15, 0],
    ],
    0.0039,
    brass,
  )
  for (let i = 0; i < 6; i++) {
    const x = Math.sin((i * Math.PI) / 3),
      z = Math.cos((i * Math.PI) / 3)
    wire(
      [
        [0.06 * x, 0.022, 0.06 * z],
        [0.055 * x, 0.079, 0.055 * z],
        [0.06 * x, 0.142, 0.06 * z],
      ],
      0.0023,
      brass,
    )
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    const vent = new T.Mesh(new T.BoxGeometry(0.009, 0.011, 0.003), dark)
    vent.position.set(Math.sin(angle) * 0.037, 0.176, Math.cos(angle) * 0.037)
    vent.rotation.y = angle
    held.add(vent)
  }
  for (const side of [-1, 1]) {
    const rivet = new T.Mesh(new T.SphereGeometry(0.009, 10, 6), brass)
    rivet.position.set(0.063 * side, 0.15, 0)
    held.add(rivet)
  }
}

export function handLight(held: T.Group, torch: boolean) {
  const staff = new T.Mesh(
    new T.CylinderGeometry(torch ? 0.026 : 0.014, torch ? 0.018 : 0.015, 0.31, 14),
    new T.MeshBasicMaterial({ color: torch ? 0x6f401d : 0xedc879 }),
  )
  staff.position.y = -0.093
  held.add(staff)
  if (torch)
    for (let i = 0; i < 10; i++) {
      const band = new T.Mesh(
        new T.TorusGeometry(0.031 + 0.005 * Math.sin(i / 3), 0.007, 8, 16),
        new T.MeshBasicMaterial({ color: i % 2 ? 0x80360e : 0xb15925 }),
      )
      band.rotation.x = Math.PI * 0.5 + Math.sin(i) * 0.14
      band.position.y = 0.005 + i * 0.009
      held.add(band)
    }
  const flame = new T.Group()
  held.add(flame)
  flame.position.y = torch ? 0.074 : 0.06
  flame.scale.setScalar(torch ? 1 : 0.4)
  for (let i = 0; i < 4; i++) {
    const fire = new T.Mesh(
      new T.SphereGeometry(1, 14, 12),
      new T.MeshBasicMaterial({
        color: [0xff5521, 0xff9408, 0xffc149, 0xffedab][i],
        transparent: true,
        opacity: 0.45 + i * 0.15,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    fire.scale.set(0.046 - 0.008 * i, 0.083 - i * 0.009, 0.043 - 0.007 * i)
    fire.position.set(0.007 * Math.sin(i), 0.055 - i * 0.007, 0)
    fire.userData.phase = i
    fire.onBeforeRender = () => {
      const t = performance.now() * 0.006
      fire.rotation.z = 0.14 * Math.sin(t + i * 0.4) + 0.09 * Math.cos(2.2 * t)
      fire.scale.y = (0.083 - i * 0.009) * (0.92 + 0.08 * Math.sin(t * 2.47 + i))
    }
    flame.add(fire)
  }
}
