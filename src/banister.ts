import { localGloss } from './gloss'
import * as T from 'three'

// Samples on the same curve as the crossing at Aragain Falls. Keep both
// ends of each tread so its vertical face shares vertices with its neighbour.
export function flight(
  start: number,
  crest: number,
  end: number,
  pathY: (x: number) => number,
  pathZ: (x: number) => number,
) {
  const points: T.Vector3[] = []
  let x = start
  for (const stop of [crest, end]) {
    while (x < stop) {
      const slope = Math.hypot(pathY(x + 0.01) - pathY(x), pathZ(x + 0.01) - pathZ(x)) / 0.01
      const nx = Math.min(stop, x + Math.min(0.598, 0.193 / Math.max(0.01, slope)))
      const tread = 0.5 * (pathY(x) + pathY(nx))
      points.push(new T.Vector3(x, tread, pathZ(x)), new T.Vector3(nx, tread, pathZ(nx)))
      x = nx
    }
  }
  return points
}

// Gold collars and blown glass at the head of each baluster. All rails
// share one draw and the same reveal front as the steps. Keep the rail
// very thin at long range so it doesn't outline the entire distant bow.
export function banister(
  path: T.Vector3[],
  progress: { value: number },
  east: boolean,
  sun: T.DirectionalLight,
  view: { image: { value: T.Texture | null }; screen: { value: T.Vector2 } },
) {
  const position: number[] = [],
    normal: number[] = [],
    detail: number[] = [],
    index: number[] = []
  const start = path[0].x,
    span = path.at(-1)!.x - start
  const v = new T.Vector3(),
    axis = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3()
  const n = 14
  const sample = (center: T.Vector3, r: number, tint: number, join: boolean, slope = 0) => {
    const base = position.length / 3
    for (let i = 0; i < n; i++) {
      const angle = (i * Math.PI * 2) / n
      v.copy(across).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle))
      normal.push(v.x, v.y - slope, v.z)
      position.push(center.x + r * v.x, center.y + r * v.y, center.z + r * v.z)
      detail.push((center.x - start) / span, tint)
      if (join) {
        const a = base + i,
          b = base + ((i + 1) % n)
        index.push(a - n, a, b - n, b - n, a, b)
      }
    }
  }
  // A rounded rail should follow the smooth rise of the stairs.
  const route: T.Vector3[] = []
  for (let j = 0; j < path.length; j += 2) {
    const a = path[j],
      b = path[j + 1]
    if (!route.length || a.distanceTo(route.at(-1)!) > 0.293) route.push(a.clone().lerp(b, 0.5))
  }
  route.push(path.at(-1)!.clone())
  const spindle = [
    [-0.13, 0.003, 0.849],
    [-0.102, 0.038, 0.985],
    [-0.077, 0.064, 0.953],
    [-0.051, 0.062, 0.981],
    [-0.027, 0.047, 0.846],
    [0.01, 0.027, 0.815],
    [0.041, 0.022, 0.213],
    [0.056, 0.021, 0.232],
    [0.084, 0.044, 0.892],
    [0.109, 0.049, 0.997],
    [0.141, 0.047, 0.941],
    [0.159, 0.042, 0.845],
    [0.178, 0.035, 0.305],
    [0.528, 0.021, 0.167],
    [0.737, 0.03, 0.169],
    [0.776, 0.036, 0.312],
    [0.793, 0.047, 0.948],
    [0.81, 0.047, 0.978],
    [0.826, 0.036, 0.879],
    [0.861, 0.025, 0.957],
    [0.897, 0.054, 0.921],
    [0.921, 0.059, 0.993],
    [0.96, 0.043, 0.972],
    [0.977, 0.028, 0.86],
    [0.991, 0.035, 0.81],
    [1.003, 0.035, 0.284],
    [1.039, 0.059, 0.157],
    [1.074, 0.05, 0.213],
    [1.112, 0.021, 0.306],
    [1.147, 0.001, 0.926],
  ]
  for (const side of [-1, 1]) {
    const z = side * 1.552
    for (const [y, r, tint] of [
      [0.922, 0.038, 0.932],
      [0.805, 0.009, 0.135],
      [0.093, 0.014, 0.377],
    ]) {
      for (let j = 0; j < route.length; j++) {
        const a = route[Math.max(0, j - 1)],
          b = route[Math.min(j + 1, route.length - 1)]
        axis.subVectors(b, a).normalize()
        across.set(0, 0, 1)
        up.crossVectors(across, axis).normalize()
        across.crossVectors(axis, up)
        const c = route[j].clone()
        c.y += y
        c.z += z
        sample(c, r, tint, !!j)
      }
    }
    up.set(-1, 0, 0)
    across.set(0, 0, 1)
    const count = Math.ceil(span / 1.817)
    let j = 0
    for (let i = 0; i <= count; i++) {
      const x = start + (span * i) / count
      while (j + 1 < route.length && route[j].x < x) j++
      const point = route[j].clone()
      for (const [q, [y, r, hue]] of spindle.entries()) {
        point.y = route[j].y + y
        point.z = route[j].z + z
        const lo = spindle[Math.max(0, q - 1)],
          hi = spindle[Math.min(spindle.length - 1, q + 1)]
        const size = i % 4 === 0 ? 1.231 : 1
        sample(point, r * size, hue, !!q, (size * (hi[1] - lo[1])) / (hi[0] - lo[0]))
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('filigree', new T.Float32BufferAttribute(detail, 2))
  g.setIndex(index)
  const m = new T.ShaderMaterial({
    uniforms: {
      progress,
      fromEast: { value: east ? 1 : 0 },
      ...view,
      highlights: { value: null },
      sunDirection: { value: sun.position.clone().sub(sun.target.position).normalize() },
    },
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    vertexShader: `
      attribute vec2 filigree;
      varying vec2 ornament;
      varying vec3 N,V;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        ornament=filigree;
        V=-p.xyz;
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:
      localGloss +
      `
      uniform sampler2D image;
      uniform vec2 screen;
      uniform vec3 sunDirection;
      uniform float progress,fromEast;
      varying vec2 ornament;
      varying vec3 N,V;
      void main(){
        float travel=mix(ornament.x,1.-ornament.x,fromEast);
        float front=.036+.53*travel;
        float solid=smoothstep(front+.094,front+.404,progress);
        if(solid<.001)discard;
        vec3 n=normalize(N);
        vec3 eye=normalize(V);
        vec3 r=reflect(-eye,n)*mat3(viewMatrix);
        float edge=pow(1.-clamp(dot(eye,n),0.,1.),3.);
        float metal=smoothstep(.478,.877,ornament.y);
        vec3 gold=vec3(1.036,.573,.184);
        vec3 water=vec3(.041,.124,.16);
        vec3 stone=mix(vec3(.163,.106,.092),vec3(.438,.398,.354),smoothstep(-.774,.182,r.x));
        vec3 sky=vec3(1.236,1.613,2.131);
        vec3 distant=mix(water,stone,smoothstep(-.74,-.22,r.y));
        distant=mix(distant,sky,smoothstep(.117,.493,r.y));
        vec3 point=cameraPosition-V*mat3(viewMatrix);
        vec3 reflected=nearbyReflection(point,r,.071+.142*metal,distant);
        reflected=mix(distant,reflected,.837);
        // The tracer stores the walls and the sky. Add the small image
        // of the sun analytically, using the same direction as the falls.
        float lobe=pow(clamp(dot(r,sunDirection),0.,1.),403.);
        reflected+=vec3(14.21,12.463,7.714)*lobe;
        float brass=dot(n,sunDirection*transpose(mat3(viewMatrix)));
        vec3 gilded=gold*(.07+.119*max(0.,brass)+reflected*.589);
        vec3 c=mix(gilded,reflected,edge*.47);
        if(metal<.999){
          vec3 through=vec3(.189,.579,.684);
          // Read the same copy of the water and spray as the glass
          // steps. This avoids both a second copy and a feedback loop.
          if(screen.x>0.){
            vec2 s=gl_FragCoord.xy*screen;
            vec2 shift=n.xy*vec2(.028,.041)*min(1.,3./length(V));
            vec2 v=clamp(s-shift,.002,.998);
            through=vec3(texture2D(image,v-shift*.093).r,texture2D(image,v).g,texture2D(image,v+shift*.093).b);
          }
          vec3 crystal=through*vec3(.719,.949,.991)+vec3(.039,.137,.192);
          crystal=mix(crystal,reflected,.151+.786*edge);
          c=mix(crystal,c,metal);
        }
        c+=vec3(1.676,1.467,.964)*(1.-solid);
        float alpha=solid*(.82+.177*metal)*exp(-.000537*dot(V,V));

        gl_FragColor=vec4(c,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const rail = new T.Mesh(g, m)
  rail.renderOrder = 16
  return rail
}
