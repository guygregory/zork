import * as T from 'three'
import { fracture, type Site } from './fracture'

// All the reflected views share one virtual camera. Project each tilted
// fragment back onto that camera's picture of the wall opposite the mirror.
// A ray that escapes the captured view sees hazy stone or the skylight.
export const tumblingGlass = `
  uniform float elapsed;
  uniform mat4 textureMatrix;
  attribute vec4 pivot;
  attribute vec4 flight;
  attribute float edge;
  varying vec2 pane;
  varying vec4 vUv;
  varying vec4 shard;
  varying vec3 ray, location, outgoing;

  vec2 rotate2(vec2 p,float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c)*p;
  }
  vec3 spin(vec3 p,vec3 a){
    p.xy=rotate2(p.xy,a.z);
    p.yz=rotate2(p.yz,a.x);
    p.xz=rotate2(p.xz,a.y);
    return p;
  }
  void main(){
    pane=uv;
    float t=elapsed-pivot.z;
    float cracked=smoothstep(-.034,0.,t);
    float seconds=max(0.,t);
    vec3 center=vec3(pivot.xy,0.);
    vec3 angles=vec3(0.);
    float free=0.;
    if(pivot.w>0.){
      float hit=pivot.w;
      float dt=min(seconds,hit);
      float after=max(0.,seconds-hit);
      float k=min(1.,seconds/hit);
      float settled=smoothstep(.74,1.,k);
      float cant=.061*settled*sin(31.89*pivot.x+47.96*pivot.y);
      float bounce=sin(min(1.,after/.202)*3.14159265);
      free=smoothstep(.01,.136,seconds);
      center+=flight.xyz*dt;
      center.y-=4.905*dt*dt;
      center.y+=.097*bounce;
      center.z+=.142*smoothstep(.0,.25,after);
      angles=vec3(-1.57079633*k+flight.w*sin(3.14159265*k)*.434-.253*bounce+cant,
        flight.w*k,flight.w*k*(1.-settled));
    }else{
      angles=vec3(.027*flight.x,.043*flight.y,.013*flight.w)*cracked;
      center.z=.024*cracked;
    }
    vec3 p=center+spin(vec3((position.xy-pivot.xy)*(1.-.021*cracked-.135*free),0.),angles);
    vec3 normalLocal=spin(vec3(0.,0.,1.),angles);
    vec3 eye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
    vec3 view=normalize(eye-p);
    ray=reflect(-view,normalLocal);
    location=(modelMatrix*vec4(p,1.)).xyz;
    outgoing=mat3(modelMatrix)*ray;
    float reach=(6.4-p.z)/max(.105,ray.z);
    vUv=textureMatrix*vec4(p+ray*reach,1.);
    shard=vec4(edge,cracked,abs(dot(view,normalLocal)),free);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`

export const silveredEdges = `
  vec3 r=normalize(ray);
  float available=smoothstep(.04,.32,r.z)*smoothstep(0.,.07,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
  // Tilted faces see the room around the real point on the fragment.
  // Only directions that meet the opposite wall can use the planar view.
  available*=1.-shard.w*smoothstep(.37,.86,abs(r.y));
  vec3 sky=mix(vec3(.016,.025,.031),vec3(.104,.154,.191),clamp(r.y,0.,1.));
  vec3 env=nearbyReflection(location,normalize(outgoing),.073,sky)+sky*.118;
  float roof=max(0.,dot(r,normalize(vec3(-.41,.749,.51))));
  float east=max(0.,dot(r,normalize(vec3(.82,.37,.48))));
  env+=vec3(.55,.874,1.)*(pow(roof,32.)*.721+pow(east,57.)*.406);
  vec3 c=mix(env,texture2D(tDiffuse,clamp(q,vec2(0.),vec2(1.))).rgb,available);
  // A few millimetres of fractured silver catch the sky. Use fractional
  // coverage on distant pieces, so a sliver never becomes a bright outline.
  vec2 slope=vec2(dFdx(shard.x),dFdy(shard.x));
  float pixel=max(length(slope),.0001);
  float line=1.-smoothstep(.006,.019+pixel*.573,shard.x);
  line*=min(1.,.119/pixel);
  float facet=abs(dot(slope/pixel,vec2(.502,.865)));
  c*=vec3(.653,.775,.852);
  c+=vec3(.044,.065,.083)*pow(max(0.,1.-shard.z),3.)*shard.y;
  c+=vec3(.67,.892,1.)*(pow(roof,347.)*7.7+pow(east,199.)*4.7)*shard.y;
  vec3 glint=vec3(.43,.676,.751)*(.057+.49*patina.a+.92*pow(facet,17.));
  c=mix(c,glint,line*shard.y);
  oxide*=1.-.95*shard.w;
`

// The face has no seams before the fracture reaches a cell. On impact,
// angular velocity, mass and release time vary across the plate. Solve
// gravity against the local floor plane so the fragments can lie flat.
export function silverPlate(w: number, h: number, random: () => number) {
  const seeds: Site[] = []
  const x = 0,
    y = h * 0.5 - 1.541
  const radius = Math.min(w, h) * 0.411
  for (let i = 0; i < 403; i++) seeds.push([(random() - 0.5) * w, random() * h])
  // Smaller fragments fan out from the waist-height impact point.
  for (let j = 0; j < 187; j++) {
    const t = j * 2.399963
    const r = (0.034 + random() ** 1.453) * radius
    seeds.push([x + r * Math.cos(t), y + 0.56 * r * Math.sin(t)])
  }
  const cells = fracture(seeds, w * 0.5, h)
  const points: number[] = [],
    pivots: number[] = [],
    edges: number[] = [],
    flight: number[] = [],
    uv: number[] = []
  let count = 0
  for (let j = 0; j < seeds.length; j++) {
    const [u, v] = seeds[j]
    const depth = Math.min(0.5 * w - Math.abs(u), v, h - v)
    const border = 0.136 + 0.551 * (0.47 + 0.31 * Math.sin(3 * u + v) + 0.214 * Math.sin(2 * u - 3 * v))
    const stay = depth <= border && (depth < 0.105 || random() > 0.23)
    const dx = u - x,
      dy = v - y,
      d = Math.hypot(dx, dy)
    const delay = 0.035 + d * 0.027 + (stay ? 0 : random() * 0.081)
    const vx = (0.489 * dx) / (d + 0.07) + (random() - 0.5) * 1.36
    const vy = (0.472 * dy) / (d + 0.07) + random() * 0.821
    const vz = 0.504 + random() * 2.34
    const spin = random() * 7.431 - 3.715
    const aboveFloor = v + 0.285 - 0.022 - random() * 0.033
    const hit = stay ? -1 : (vy + Math.sqrt(vy * vy + 19.62 * aboveFloor)) / 9.81
    const velocity = stay
      ? [random() * 2 - 1, random() * 2 - 1, 0, spin]
      : [T.MathUtils.clamp(vx, (-4.871 - u) / hit, (4.871 - u) / hit), vy, vz, spin]
    function add([a, b]: Site, edge: number) {
      points.push(a, b - h * 0.5, 0)
      pivots.push(u, v - h * 0.5, delay, hit)
      edges.push(edge)
      flight.push(...velocity)
      uv.push(a / w + 0.5, b / h)
    }
    const polygon = cells[j]
    for (let i = 0; i < polygon.length; i++) {
      add(seeds[j], 1)
      add(polygon[i], 0)
      add(polygon[(i + 1) % polygon.length], 0)
    }
    if (stay) count++
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('pivot', new T.Float32BufferAttribute(pivots, 4))
  g.setAttribute('flight', new T.Float32BufferAttribute(flight, 4))
  g.setAttribute('edge', new T.Float32BufferAttribute(edges, 1))
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 1.82), 7.04)
  g.userData.retainedShards = count
  return g
}
