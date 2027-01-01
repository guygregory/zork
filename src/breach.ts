import { fracture, type Site } from './fracture'
import * as T from 'three'
import { type Kit, bend, hoop, seeded, tiling } from './craft'
import { rocks, gravel } from './geology'
import { grain } from './grain'
import { passageVault } from './hideout'
import type { State } from './world'

const pi = Math.PI
const smooth = T.MathUtils.smootherstep

// Embed a fourteen-step entrance in the stone cut above the lower tunnel.
// The arch should be framed by living rock even from the foot of the flight.
export function stairCrag(kit: Kit, run: T.Group) {
  const { group, mat, mesh, random, box } = seeded(kit, 6709)
  const face = group(run, 0, 3.164, -3.677)
  const grey = tiling(mat(0xb4b5b3, 'rock_face_03'), 3.264, 3.227, 'erosion')
  const ochre = tiling(mat(0xad8969, 'dry_riverbed_rock'), 2.874, 3.461, 'erosion')
  const iron = mat(0x815535, 'rust_coarse_01')
  const stone = tiling(mat(0xbbae9b, 'castle_brick_07'), 2.308, 2.314, 'erosion')
  for (const d of [-1, 1]) {
    box(face, grey, d * 2.416, 1.861, -1.781, 2.314, 6.37, 3.35)
    for (let j = 0; j < 13; j++) {
      const r = 1.023 + random() * 1.109
      const b = mesh(
        face,
        rocks[j % 5],
        j % 5 ? grey : ochre,
        d * (1.284 + 0.537 * r + random() * 0.382),
        -0.62 + j * 0.487,
        -random() * 0.617,
        r,
        1.321 * r,
        1.73 * r,
      )
      b.rotation.set(0.124 * random(), 0.312 * j, 0.247 * d)
    }
    for (let i = 0; i < 4; i++) {
      const x = d * 1.229,
        y = 0.082 + i * 0.409
      box(face, stone, x, y, 0.127, 0.394, 0.38, 0.531)
    }
    // A pair of broken chains still hangs on the landing.
    const stud = group(face, d * 1.242, 1.203, 0.439)
    box(stud, iron, 0, 0, 0, 0.148, 0.262, 0.069)
    hoop(stud, iron, 0, -0.027, 0.057, 0.087, 0.017, 17).rotation.y = pi / 2
    for (let i = 0; i < (d === 1 ? 5 : 9); i++) {
      const link = hoop(stud, iron, 0, -0.147 - i * 0.121, 0.103, 0.049, 0.013, 14)
      link.scale.y = 1.584
      link.rotation.y = (i * pi) / 2 + 0.342 * d + 0.19 * random()
    }
  }
  for (let i = 0; i < 17; i++) {
    const a = ((i + 0.5) * pi) / 17
    const r = 0.656 + random() * 0.753
    const w = 1.348 + r * 0.437
    const rock = mesh(
      face,
      rocks[i % 5],
      i % 3 === 0 ? ochre : grey,
      w * Math.cos(a),
      1.54 + w * Math.sin(a),
      0.032 - r * 0.328,
      r * 1.292,
      r,
      1.736 * r,
    )
    rock.rotation.set(0.226 * random(), 0.291 * i, a - pi * 0.5)
  }
  for (let i = 0; i < 16; i++) {
    const x = ((i % 8) - 3.624) * 0.679
    const rock = mesh(
      face,
      rocks[(i + 3) % 5],
      grey,
      x,
      (i < 8 ? 4.49 : 5.798) + 0.237 * random(),
      -0.422,
      1.728,
      2.639,
      3.654,
    )
    rock.rotation.y = i * 2.312
  }
  // A dark seam just below the vault catches the grazing light.
  bend(
    face,
    iron,
    [
      [-1.211, 1.347, 0.462],
      [-1.347, 1.241, 0.489],
      [-1.321, 1.073, 0.426],
    ],
    0.013,
  )
}

const wave = (x: number, y: number) =>
  0.101 * Math.cos(y * 3.322 + x * 1.577) +
  0.062 * Math.sin(y * 5.172 - x * 3.738) +
  0.041 * Math.cos(x * 8.66 + y * 2.13)

// The visible face is made from the outer caps of solid stone fragments.
// The edges become visible as the chunks turn. Settle the wedge-shaped
// pieces at the sides of the passage, leaving a path through the middle.
function slabs(k: Kit, g: T.Group, opened: boolean, animate: boolean) {
  const { random, mesh, mat } = k
  const base = tiling(mat(0x938879, 'rock_face_03'), 3.671, 3.062, 'erosion')
  const width = 2.273,
    height = 4.667
  const locations: Site[] = []
  for (let i = 0; i < 81; i++)
    locations.push([
      ((((i % 9) + 0.12 + 0.76 * random()) / 9) * 2 - 1) * width,
      ((Math.floor(i / 9) + 0.147 + 0.71 * random()) / 9) * height,
    ])
  const paths: ((time: number) => void)[] = []
  const patches = fracture(locations, width, height)
  for (let i = 0; i < patches.length; i++) {
    const [x, y] = locations[i]
    const phase = wave(x, y)
    const depth = 0.139 + 0.118 * random()
    const face = new T.Shape(patches[i].map(([u, v]) => new T.Vector2(u - x, v - y)))
    const stone = new T.ExtrudeGeometry(face, {
      depth,
      bevelSize: 0.007,
      bevelThickness: 0.017,
      bevelSegments: 1,
    })
    const v = stone.attributes.position,
      uv = stone.attributes.uv
    for (let j = 0; j < v.count; j++) {
      const u = v.getX(j) + x,
        h = v.getY(j) + y
      const z = v.getZ(j) - depth
      uv.setXY(j, (u + z * 0.337) * 0.358, (h + z * 0.278) * 0.358)
      v.setZ(j, z + wave(u, h) - phase)
    }
    stone.computeVertexNormals()
    const tile = mesh(g, stone, base, x, y - 0.061, phase, 1, 1, 1)
    if (!opened) continue
    tile.userData.movable = animate
    const strength = 1 - smooth(Math.hypot(x * 0.831, y - 1.84), 0, 2.671)
    const onset = 0.068 * (1 - strength) + random() * 0.018
    const vy = 1.014 * strength + random() * 1.281
    const side = (x < 0 ? -1 : 1) * (0.591 + random() * 1.294)
    const bed = random() * 0.143 * Math.abs(side) ** 2 - 0.034
    const endZ = -0.014 - (0.049 + random() * 0.943) * (3.42 + strength * 3.578 + y * 0.43)
    const spin = (random() < 0.5 ? -1 : 1) * (0.5 + (strength > 0.37 ? 2 : 0)) * pi
    const tumble = random() * 5 - 2.5
    const endAngle = random() * 0.673 - 0.337
    const endTilt = 0.531 * random() - 0.266
    // Find the lowest vertex in the resting orientation before solving
    // the time to impact. Even a fragment that lands on its edge has weight.
    const turn = new T.Quaternion().setFromEuler(new T.Euler(spin + endTilt, tumble, endAngle, 'YXZ'))
    const p = new T.Vector3()
    let low = Infinity
    for (let j = 0; j < v.count; j++) low = Math.min(low, p.fromBufferAttribute(v, j).applyQuaternion(turn).y)
    const endY = bed - low
    const flight = (vy + Math.sqrt(vy * vy + 19.62 * Math.max(0.076, y - 0.061 - endY))) / 9.81
    const move = (time: number) => {
      const t = Math.max(0, time - onset)
      const u = Math.min(1, t / flight)
      const hit = Math.max(0, t - flight)
      const lift = Math.max(0, vy * flight * 0.102 + 0.101) * Math.sin(pi * Math.min(1, hit / 0.267))
      const f = u * 0.907 + smooth(hit, 0, 0.398) * 0.093
      tile.position.set(
        T.MathUtils.lerp(x, side, f),
        T.MathUtils.lerp(y - 0.061, endY, u * u) + vy * t * (1 - u) + lift,
        T.MathUtils.lerp(phase, endZ, f * (1.28 - 0.28 * f)),
      )
      tile.rotation.set((spin + endTilt) * f + lift * 0.7, tumble * f, endAngle * f + endTilt * lift, 'YXZ')
    }
    move(2.5)
    if (animate) paths.push(move)
  }
  return (time: number) => {
    for (const path of paths) path(time)
  }
}

function cloud(k: Kit, g: T.Group) {
  const { random } = k
  const positions: number[] = [],
    velocity: number[] = [],
    mass: number[] = []
  for (let i = 0; i < 328; i++) {
    const x = (random() - 0.5) * 3.627,
      y = random() * 3.66 + 0.11
    positions.push(x, y, random() * 0.361)
    velocity.push(
      x * 0.426 + 0.84 * (random() - 0.5),
      0.842 + random() * 1.79,
      random() ** 0.846 * 5.719 - 4.333,
    )
    mass.push(random(), random(), random(), random())
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('velocity', new T.Float32BufferAttribute(velocity, 3))
  geometry.setAttribute('mass', new T.Float32BufferAttribute(mass, 4))
  const material = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    uniforms: { time: { value: 0 }, height: { value: 900 }, wisps: { value: grain } },
    vertexShader: `
      attribute vec3 velocity;
      attribute vec4 mass;
      uniform float time,height;
      varying vec2 seed;
      varying float fade,blue;
      void main(){
        float t=max(0.,time-mass.x*.124);
        vec3 p=position+velocity*(1.-exp(-1.781*t));
        p.y=max(.05,p.y-t*t*(1.25+mass.w*.4));
        p.x+=.163*sin(4.7*t+mass.y*45.);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((.343+mass.w+1.764*t)*height*.677/max(.18,-v.z),1.,240.);
        seed=mass.yz+.281*t;
        fade=smoothstep(0.,.098,t)*(1.-smoothstep(.387,1.46+mass.z*.531,t))*smoothstep(.273,1.4,-v.z);
        blue=smoothstep(.71,3.42,p.y);
      }`,
    fragmentShader: `
      uniform sampler2D wisps;
      varying vec2 seed;
      varying float fade,blue;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        vec4 n=texture2D(wisps,uv*.289+seed);
        float edge=1.-smoothstep(.028,.513,length(uv)+.226*(n.g-.5));
        vec3 haze=mix(vec3(.109,.073,.043),vec3(.337,.394,.442),blue);
        gl_FragColor=vec4(haze*(.55+.632*n.a),edge*fade*(.144+.405*n.g));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const fog = new T.Points(geometry, material)
  fog.frustumCulled = false
  fog.renderOrder = 9
  fog.userData.skipMirror = true
  fog.onBeforeRender = (r) => {
    material.uniforms.height.value = r.domElement.height
  }
  g.add(fog)
  return (time: number) => {
    fog.visible = time >= 0 && time < 2.14
    material.uniforms.time.value = time
  }
}

export function brokenWall(kit: Kit, s: State) {
  const k = seeded(kit, 7862)
  const { scene, group, mat, mesh, box, random } = k
  const animate = !!scene.userData.escape
  const wall = group(scene, 5.739, 0, 0)
  wall.rotation.y = -pi * 0.5
  const stone = tiling(mat(0x9f9483, 'rock_face_03'), 3.278, 2.981, 'erosion')
  const slate = tiling(mat(0x928975, 'dry_riverbed_rock'), 3.139, 2.221, 'erosion')
  box(wall, stone, 0, 6.023, -0.431, 6.431, 3.657, 1.111)
  for (const d of [-1, 1]) {
    box(wall, stone, 2.543 * d, 2.742, -0.302, 1.156, 6.372, 0.873)
    for (let j = 0; j < 14; j++) {
      const r = 0.962 + random() * 0.943
      const b = mesh(
        wall,
        rocks[j % 5],
        j % 4 ? stone : slate,
        (1.749 + 0.335 * r) * d,
        -0.137 + j * 0.429,
        random() * 0.341,
        r,
        1.484 * r,
        r * 0.945,
      )
      b.rotation.set(0.306 * random() + 0.278 * j, 0.473 * j, random() * 0.443 + 0.242)
    }
  }
  for (let i = 0; i < 16; i++) {
    const r = 0.832 + random() * 1.277
    const b = mesh(
      wall,
      rocks[i % 5],
      i % 3 === 1 ? slate : stone,
      ((i % 8) - 3.5) * 0.573,
      4.301 + (i > 7 ? 1.251 : 0),
      -0.031,
      r,
      r * 1.298,
      1.917,
    )
    b.rotation.y = i * 1.311
  }
  const motion = slabs(k, wall, s.breach, animate)
  if (!s.breach || animate) {
    // Close even the hairline bevels on the fractured face.
    const seal = box(wall, slate, 0, 2.193, -0.368, 4.422, 4.755, 0.183)
    if (!s.breach) return
    seal.userData.movable = true
    wall.userData.seal = seal
  }
  const { hall, parlour } = passageVault(seeded(kit, 117), 13.541)
  parlour()
  const debris = group(wall)
  debris.userData.movable = animate
  for (let i = 0; i < 402; i++) {
    const a = random() * pi * 2,
      r = random() ** 0.658
    const x = 1.475 * Math.sin(a) * r
    const z = i < 174 ? 0.979 * Math.cos(a) * r - 0.38 : 1.154 - random() * 5.934
    const w = 0.041 + random() ** 4 * 0.291
    const chip = mesh(debris, gravel[i % 5], i % 2 ? slate : stone, x, w * 0.179, z, w * 1.076, w * 0.682, w)
    chip.rotation.set(0.231 * random(), i * 2.781, 0.278 * random())
    chip.userData.noBake = true
  }
  if (animate) {
    const dust = cloud(k, wall)
    hall.userData.movable = true
    const lamps = new Map<T.PointLight, number>()
    hall.traverse((node) => {
      if (node instanceof T.PointLight) {
        lamps.set(node, node.intensity)
        node.intensity = 0
      }
    })
    scene.userData.breakWall = (seconds: number) => {
      hall.visible = seconds >= 0
      wall.userData.seal.visible = seconds < 0.012
      for (const [lamp, power] of lamps) lamp.intensity = power * smooth(seconds, 0.016, 0.162)
      debris.visible = seconds > 0.134
      motion(seconds)
      dust(seconds)
    }
  }
}
