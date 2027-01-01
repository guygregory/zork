import * as T from 'three'
import { type Kit, bend, shaft } from './craft'
import { bauble } from './clockwork'
import { perches, songTiming } from './effects'

const { smoothstep, lerp, clamp } = T.MathUtils
const pi = Math.PI
const up = new T.Vector3(0, 1, 0)

// Paint the fine darker undersides and fine parallel barbs into the
// plumage. Stagger the rows and let the texture filter them together
// at normal playing distance. The breast and head share this little map.
function barbs() {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 384
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#e1e1e1'
  ctx.fillRect(0, 0, c.width, c.height)
  let seed = 3951
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let row = 22; row >= -1; row--) {
    for (let n = 0; n < 32; n++) {
      const x = (n + 0.5 * (row % 2) + random() * 0.42) * 24
      const y = 18 * row + random() * 9
      const shade = 178 + Math.floor(random() * 43)
      const size = 0.81 + random() * 0.53
      const angle = (random() - 0.5) * 0.293
      for (const origin of [x, x < c.width / 2 ? x + c.width : x - c.width]) {
        ctx.save()
        ctx.translate(origin, y)
        ctx.rotate(angle)
        ctx.scale(size, size)
        ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.bezierCurveTo(29, 5, 6, 35, 0, 36)
        ctx.bezierCurveTo(-6, 35, -29, 5, 0, 0)
        ctx.fill()
        let style = 8587 * n + 17 * row
        for (let j = 0; j < 27; j++) {
          style = Math.imul(style, 16807) >>> 0
          const tilt = (style % 79) * 0.022
          const h = 13.4 + j * 0.812
          const w = Math.sqrt(Math.max(0, 1 - (h - 12) ** 2 / 652))
          ctx.lineWidth = 1.28
          ctx.strokeStyle = style % 3 ? '#ffffff99' : '#4a4a4a79'
          ctx.beginPath()
          ctx.moveTo(0, h)
          ctx.quadraticCurveTo((j % 2 ? 6 : -6) * w, h - 3 + tilt, (j % 2 ? 12 : -12) * w, h - 11 + tilt)
          ctx.stroke()
        }
        ctx.restore()
      }
    }
  }
  const texture = new T.CanvasTexture(c)
  texture.wrapS = T.RepeatWrapping
  return texture
}

// The breast, mantle and nape change colour with the lay of the
// feathers. Keep the colour on the surface as the bird turns its head.
function down(head: boolean) {
  const body = new T.SphereGeometry(0.5, 64, 46).rotateX(head ? 0.576 : 0.946)
  const position = body.attributes.position
  const colors = new Float32Array(position.count * 3)
  const ink = new T.Color(0x112438)
  const blue = new T.Color(0x17669b)
  const sky = new T.Color(0x459ed1)
  const breast = new T.Color(0xe05c1b)
  const throat = new T.Color(0xff9c2f)
  const cream = new T.Color(0xffe9b5)
  const color = new T.Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * 2,
      y = position.getY(i) * 2,
      z = position.getZ(i) * 2
    const a = Math.atan2(x, z)
    const fleck = Math.sin(a * 14 + y * 5) * Math.sin(y * 20 + z * 31) * 0.047
    const axis = y - 0.47 * z + fleck
    if (head) {
      color
        .copy(ink)
        .lerp(blue, smoothstep(y, -0.03, 0.27))
        .lerp(sky, smoothstep(y, 0.42, 0.98))
      color.lerp(
        cream,
        smoothstep(z, -0.46, 0.13) * (1 - smoothstep(Math.abs(y - 0.228 + z * 0.047 + fleck), 0.046, 0.137)),
      )
      color.lerp(throat, smoothstep(-axis, 0.507, 0.686)).lerp(breast, smoothstep(-axis, 0.743, 1.12))
      position.setXYZ(i, x * 0.491, y * 0.48, z * 0.5 - 0.037 * y)
    } else {
      color
        .copy(cream)
        .lerp(throat, smoothstep(z + fleck, -0.341, 0.409))
        .lerp(breast, smoothstep(z, 0.18, 0.66))
      color.lerp(ink, smoothstep(axis, 0.018, 0.161)).lerp(blue, smoothstep(axis, 0.137, 0.548))
      color.lerp(sky, 0.57 * smoothstep(axis, 0.643, 1.029))
      // A narrow rump and a full chest, under the head.
      const scale = 0.867 + 0.266 * z
      position.setXYZ(i, x * 0.5 * scale, y * 0.5 * scale + 0.08 * z * z, z * 0.5)
    }
    color.multiplyScalar(1 + 0.063 * Math.sin(a * 81 + 5 * z - 2 * y) + fleck)
    color.toArray(colors, 3 * i)
  }
  body.setAttribute('color', new T.BufferAttribute(colors, 3))
  body.computeVertexNormals()
  return body
}

// Overlapping vanes with a raised shaft, fine bars and a pale terminal
// band. The same geometry fans from the folded and extended wrist.
function vane() {
  const points = [],
    colors = [],
    index = []
  const line = new T.Color()
  for (let i = 0; i <= 16; i++) {
    const u = i / 16,
      r = 0.514 * Math.pow(Math.max(0.002, Math.sin(pi * u)), 0.388) * (1.171 - 0.422 * u)
    for (let j = 0; j <= 6; j++) {
      const v = (j - 3) / 3
      const arc = 0.011 * (1 - Math.abs(v)) + 0.034 * Math.sin(u * 2.127)
      points.push(v * r, arc, -u)
      const shade = (j === 3 ? 1.452 : 0.741 + 0.201 * Math.abs(v)) * (i > 13 ? 1.437 : i === 12 ? 0.56 : 1)
      line.setRGB(shade * 0.912, shade * 0.98, shade)
      colors.push(line.r, line.g, line.b)
      if (i && j) {
        const n = i * 7 + j
        index.push(n - 8, n - 7, n, n - 8, n, n - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// Flight feathers overlap like shingles when folded. One indexed wing
// has a folded rest pose and three extended poses, with the flexible
// outer primaries trailing the shoulder on each half of the stroke.
function wing(k: Kit, arm: T.Group, m: T.Material, d: number) {
  const positions: number[][] = [[], [], [], []],
    colors: number[] = [],
    indices: number[] = []
  const pigment = new T.Color()
  type Point = [number, number, number]
  function quill(
    base: Point,
    tip: Point,
    lift: Point,
    reach: Point,
    w: number,
    width: number,
    color: number,
  ) {
    const dx = reach[0] - lift[0],
      dz = reach[2] - lift[2]
    const inverse = 1 / Math.hypot(dx, dz)
    pigment.setHex(color)
    for (let i = 0; i <= 16; i++) {
      const u = i / 16
      const bend = Math.sin(pi * u)
      const r = 0.496 * Math.pow(Math.max(0.001, bend), 0.389) * (1.06 - 0.197 * u)
      for (let j = 0; j <= 6; j++) {
        const v = (j - 3) / 3
        const t = u - 0.043 * (1 - v * v) * bend
        const x = lerp(base[0], tip[0], t) + 0.017 * bend + 0.003 * (1 - v * v)
        const y = lerp(base[1], tip[1], t) - r * v * w
        const z = lerp(base[2], tip[2], t)
        positions[0].push(d * x, y, z)
        const span = lerp(lift[0], reach[0], t) - r * v * dz * width * inverse
        const height = lerp(lift[1], reach[1], t) + 0.009 * bend + 0.004 * (1 - v * v)
        const sweep = lerp(lift[2], reach[2], t) + r * v * dx * width * inverse
        for (let pose = 1; pose <= 3; pose++) {
          const angle = (pose === 2 ? 0.726 : pose === 3 ? -0.726 : 0) * smoothstep(span, 0.112, 0.392)
          const reach = Math.max(0, span - 0.112)
          positions[pose].push(
            d * (span + (Math.cos(angle) - 1) * reach),
            height + Math.sin(angle) * reach,
            sweep,
          )
        }
        const tint =
          (j === 3 ? 1.387 : j === 0 || j === 6 ? 0.537 : 0.961) * (i > 14 ? 1.611 : i === 13 ? 0.66 : 1)
        colors.push(pigment.r * tint, pigment.g * tint, pigment.b * tint)
        const n = colors.length / 3 - 1
        if (i && j) {
          if (d > 0) indices.push(n - 8, n - 7, n, n - 8, n, n - 1)
          else indices.push(n - 8, n, n - 7, n - 8, n - 1, n)
        }
      }
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = i * 0.1
    const f = Math.sin(pi * a)
    quill(
      [0.017, 0.003, -0.058],
      [-0.027 + 0.009 * f, -0.088 + a * 0.092, -0.199 - 0.073 * f - 0.081 * a],
      [0.093 + 0.061 * a, 0.001, -0.017],
      [0.164 + 0.221 * a + 0.056 * f, -0.019, -0.259 + 0.244 * a],
      0.041,
      0.069,
      i < 3 ? 0x1b3950 : i % 3 ? 0x1f4867 : 0x264d72,
    )
    quill(
      [0.018, 0.012, 0.007],
      [0.004, -0.093 + 0.101 * a, -0.119 - 0.075 * a - 0.018 * f],
      [a * 0.1, 0.009, 0.01],
      [0.008 + 0.145 * a, 0.005, -0.192 - 0.077 * a],
      0.039,
      0.041,
      i < 2 ? 0xf6e4c0 : i % 2 ? 0x214766 : 0x305980,
    )
    for (let j = 0; j < 3; j++) {
      const v = j * 0.5
      quill(
        [0.019, 0.013, 0.007 - 0.036 * v],
        [0.024 - 0.012 * v, -0.068 + 0.083 * a + 0.027 * v, -0.056 - 0.073 * a - 0.045 * v],
        [-0.018 + 0.137 * a, 0.022 - 0.005 * v, 0.041 - 0.066 * v],
        [0.016 + 0.181 * a, 0.024 - 0.017 * v, -0.057 - 0.042 * a - 0.092 * v],
        0.038,
        0.049,
        j === 2 ? 0xefdbb8 : j === 1 ? 0x246a93 : i % 3 ? 0x3887b7 : 0x4c9eca,
      )
    }
  }
  const forms = positions.map((p) => {
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    shape.setIndex(indices)
    shape.computeVertexNormals()
    return shape
  })
  const folded = forms[0]
  folded.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  folded.morphAttributes.position = forms.slice(1).map((t) => t.attributes.position)
  folded.morphAttributes.normal = forms.slice(1).map((t) => t.attributes.normal)
  const feathers = k.mesh(arm, folded, m, 0, 0, 0, 1, 1, 1)
  feathers.userData.keepSeparate = true
  const weights = feathers.morphTargetInfluences!
  return (open: number, flex: number) => {
    weights[0] = open * (1 - Math.abs(flex))
    weights[1] = open * Math.max(0, flex)
    weights[2] = open * Math.max(0, -flex)
  }
}

function passerine(k: Kit) {
  const { mesh, mat, group, orb } = k
  const bird = group(k.scene)
  bird.name = 'Songbird'
  bird.userData.transient = true
  function joint(parent: T.Group, x = 0, y = 0, z = 0) {
    const bone = group(parent, x, y, z)
    bone.userData.movable = true
    return bone
  }
  function plumage(color: number) {
    const m = mat(color).clone()
    m.vertexColors = true
    m.side = T.DoubleSide
    return m
  }
  const base = plumage(0xffffff),
    navy = plumage(0x1b314a),
    blue = plumage(0x226493)
  const white = plumage(0xffedcb)
  const dark = mat(0x14131c),
    bill = mat(0x4b3941),
    toes = mat(0xaf6634)
  const eye = mat(0x0d0911).clone()
  eye.roughness = 0.107
  const vaneShape = vane()
  const body = joint(bird, 0, 0.15, 0)
  const soft = plumage(0xffffff)
  soft.map = barbs()
  soft.roughness = 0.942
  soft.color.multiplyScalar(1.247)
  mesh(body, down(false), soft, 0, 0, 0, 0.211, 0.226, 0.329).userData.localMap = true
  const head = joint(body, 0, 0.079, 0.103)
  mesh(head, down(true), soft, 0, 0.019, 0, 0.166, 0.172, 0.167)
  for (const d of [-1, 1]) {
    mesh(head, orb, mat(0xcc8236), d * 0.066, 0.031, 0.043, 0.027, 0.033, 0.034)
    mesh(head, orb, eye, d * 0.069, 0.032, 0.044, 0.026, 0.029, 0.029)
    const dot = mesh(head, orb, mat(0xe5f4fc, '', 1, true), d * 0.078, 0.039, 0.052, 0.008, 0.008, 0.008)
    dot.castShadow = false
  }
  const jaw = joint(head, 0, 0.013, 0.066)
  for (const d of [-1, 1]) {
    const beak = mesh(
      d === 1 ? head : jaw,
      new T.ConeGeometry(1, 1, 12),
      d === 1 ? dark : bill,
      0,
      d === 1 ? 0.019 : -0.007,
      d === 1 ? 0.099 : 0.03,
      0.024,
      0.081,
      0.013,
    )
    beak.rotation.x = pi * 0.5 + 0.113 * d
  }
  const tail = joint(body, 0, 0.023, -0.126)
  for (let j = -4; j <= 4; j++) {
    const tip = mesh(
      tail,
      vaneShape,
      Math.abs(j) === 4 ? white : j % 2 ? navy : blue,
      0.009 * j,
      -0.003 * Math.abs(j),
      0,
      0.047,
      0.186,
      0.204 - Math.abs(j) * 0.008,
    )
    tip.rotation.set(-0.096, -0.071 * j, -0.054 * j, 'YXZ')
  }
  const arms: { arm: T.Group; flex: ReturnType<typeof wing>; leg: T.Group; d: number }[] = []
  for (const d of [-1, 1]) {
    const leg = joint(bird, d * 0.034, 0.094, 0)
    shaft(k, leg, toes, [0, 0, 0], [d * 0.007, -0.036, -0.029], 0.012)
    shaft(k, leg, toes, [d * 0.007, -0.036, -0.029], [0, -0.089, 0], 0.009)
    for (let i = -1; i <= 2; i++) {
      const z = i === 2 ? -0.862 : 1
      const x = i === 2 ? 0 : i * 0.013
      bend(
        leg,
        toes,
        [
          [0, -0.086, 0],
          [x, -0.096, 0.022 * z],
          [x * 1.14, -0.112, 0.031 * z],
        ],
        0.0034,
        7,
      )
      bend(
        leg,
        bill,
        [
          [x * 1.14, -0.11, 0.031 * z],
          [x * 1.17, -0.123, 0.031 * z],
          [x * 1.16, -0.13, 0.026 * z],
        ],
        0.0023,
        6,
      )
    }
    const arm = joint(body, d * 0.069, 0.024, 0.053)
    mesh(arm, orb, mat(0x1b5488), d * 0.009, 0.003, -0.032, 0.039, 0.071, 0.119)
    const flex = wing(k, arm, base, d)
    arms.push({ arm, flex, leg, d })
  }
  const grip = new T.Vector3()
  function pose(t: number, flying: number, flap: number, opening: number, glance: number) {
    const rest = 1 - flying
    body.position.y = 0.143 + 0.019 * flying + 0.005 * Math.sin(11 * t)
    body.rotation.x = -0.219 * rest + 0.078 * Math.sin(23 * t) * flying
    tail.rotation.x = -0.36 + 0.319 * flying + 0.154 * Math.cos(t * 13)
    tail.scale.x = 1 + 0.494 * flying
    head.rotation.set(
      0.151 + 0.38 * glance,
      -0.49 * rest + 0.12 * Math.sin(t * 7),
      0.13 * Math.sin(t * 11) * rest,
      'YXZ',
    )
    jaw.rotation.x = 0.07 + 0.626 * opening
    for (const { arm, flex, leg, d } of arms) {
      const stroke = Math.sin(flap)
      arm.rotation.set(
        0.187 * Math.cos(flap) * flying,
        d * 0.093 * flying,
        d * flying * (0.203 + 0.988 * stroke),
        'ZYX',
      )
      flex(flying, -0.756 * Math.cos(flap - 0.241))
      leg.rotation.x = flying * 1.036
    }
    return head.localToWorld(grip.set(0, 0.013, 0.131))
  }
  return { bird, pose }
}

// Up the tree, the treasure belongs to the path below and cannot be
// picked up until the player climbs down. Show it through the branches
// even when the player climbs back up without taking it.
export function belowNest(k: Kit) {
  const model = k.group(k.scene, ...perches[5]!.grass)
  model.name = 'Bauble below the nest'
  model.userData.transient = model.userData.contactCaster = true
  bauble(k, model)
  return model
}

function sparkle(k: Kit) {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { gain: { value: 0 } },
    vertexShader: `
      varying vec2 lens;
      void main(){
        lens=position.xy;
        vec4 at=modelViewMatrix*vec4(0.,0.,0.,1.);
        at.xy+=lens*.246;
        gl_Position=projectionMatrix*at;
      }
    `,
    fragmentShader: `
      varying vec2 lens;
      uniform float gain;
      void main(){
        vec2 p=mat2(.857,.515,-.515,.857)*lens;
        float r=length(p);
        float star=exp(-79.*min(abs(p.x),abs(p.y)))*max(.0,1.-r);
        float glow=exp(-4.53*r)+star*.76+1.73*exp(-17.*r);
        gl_FragColor=vec4(vec3(1.,.68,.247),gain*glow*(1.-smoothstep(.73,.983,r)));
      }
    `,
  })
  const ray = new T.Mesh(new T.PlaneGeometry(2, 2), m)
  k.scene.add(ray)
  ray.userData.transient = true
  return (center: T.Vector3, ms: number) => {
    ray.position.copy(center)
    m.uniforms.gain.value = 1.896 * Math.sin(pi * clamp(ms / 483, 0, 1)) ** 3
    ray.visible = m.uniforms.gain.value > 0.001
  }
}

export function visit(
  k: Kit,
  room: number,
  ornament: T.Object3D,
  eye: T.Vector3,
  start: number,
  shadow?: T.Material,
) {
  const { branch, yaw } = perches[room]!
  const { arrive, perch, release, knock, depart, away } = songTiming
  const { bird, pose } = passerine(k)
  const glint = sparkle(k)
  const rest = new T.Vector3(...branch)
  const goal = ornament.position.clone()
  const forward = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
  const across = new T.Vector3(forward.z, 0, -forward.x)
  const at = (x: number, y: number, z: number) =>
    rest.clone().addScaledVector(across, x).addScaledVector(up, y).addScaledVector(forward, z)
  const side = room === 87 ? -1 : 1
  const incoming = new T.CatmullRomCurve3([
    at(side * 6.361, 1.71, -3.873),
    at(side * 2.462, 0.443, -1.539),
    at(side * 0.491, 0.309, -0.172),
    rest,
  ])
  const outgoing = new T.CatmullRomCurve3([
    rest,
    at(-0.264 * side, 0.461, 0.362),
    at(-1.873 * side, 0.624, 0.934),
    at(-5.786 * side, 1.669, -0.836),
    at(-8.521 * side, 2.692, -3.16),
  ])
  const seconds = (t: number) => t * 0.001
  const perchedYaw = yaw - 0.439 * side
  function flight(ms: number) {
    const t = seconds(ms)
    const arriving = clamp((ms - arrive) / (perch - arrive), 0, 1)
    const departing = clamp((ms - depart) / (away - depart), 0, 1)
    const travelling =
      1 - smoothstep(ms, perch - 117, perch + 143) + smoothstep(ms, depart - 104, depart + 82)
    const look =
      smoothstep(ms, release + 111, release + 364) * (1 - smoothstep(ms, depart - 438, depart - 90))
    const tuck = ms < perch ? Math.sin(arriving * pi) : Math.sin(departing * pi)
    if (ms < perch) incoming.getPoint(1 - (1 - arriving) ** 1.23, bird.position)
    else outgoing.getPoint(departing ** 0.83, bird.position)
    bird.position.y += tuck * 0.046 * Math.sin(47 * t)
    bird.rotation.set(
      -0.271 * travelling + 0.073 * tuck * Math.sin(t * 39),
      perchedYaw + side * (-0.601 * (1 - arriving) - 1.943 * smoothstep(ms, depart - 293, depart + 638)),
      0.251 * side * tuck * Math.sin(5 * t),
      'YXZ',
    )
    bird.visible = ms >= arrive && ms < away
    // The bill opens as the canary reaches the end of its call.
    const open =
      smoothstep(ms, release - 48, release + 64) * (1 - smoothstep(ms, release + 176, release + 338))
    return pose(t, travelling, t * 51.77, open, look)
  }

  // Sample the exact point of release once. The trajectory then stays
  // independent of frame rate, even on a frame that skips the release.
  const held = 0.324
  const origin = flight(release)
    .clone()
    .addScaledVector(up, -0.187 * held)
  const crown = eye.clone()
  const near = origin.clone().sub(crown).setY(0)
  if (near.length() > 4.713 || near.length() < 0.81) crown.copy(at(-0.215, 0, 2.33))
  crown.y = eye.y + 0.214
  crown.addScaledVector(forward, -0.46).addScaledVector(across, -0.136 * side)
  const center = new T.Vector3(),
    pivot = new T.Vector3()
  const finish = goal.clone().addScaledVector(up, 0.161)
  const fall = (1000 * (Math.sqrt(2.093 ** 2 + 19.62 * (crown.y - finish.y)) + 2.093)) / 9.81
  const landed = knock + fall
  const contact = finish.clone().lerp(crown, 0.067)
  contact.y = finish.y
  const show = (now: number) => {
    const ms = now - start
    k.scene.userData.song = Math.min(ms, away)
    const grip = flight(ms)
    ornament.visible = ms >= arrive
    let scale = held
    let roll = 0.153 * Math.sin(ms * 0.017)
    if (ms <= release) {
      center.copy(grip).addScaledVector(up, -0.187 * held)
    } else if (ms <= knock) {
      const t = clamp((ms - release) / (knock - release), 0, 1)
      center.lerpVectors(origin, crown, t)
      center.y += (t - t * t) * 4.905 * seconds(knock - release) ** 2
      roll = lerp(0.153 * Math.sin(release * 0.017), -1.472, t)
    } else {
      const t = clamp((ms - knock) / fall, 0, 1)
      scale = lerp(held, 1, smoothstep(t, 0.131, 0.967))
      const bounce = clamp((ms - landed) / 342, 0, 1)
      center.lerpVectors(crown, contact, t).lerp(finish, bounce)
      center.y += (t - t * t) * 4.905 * seconds(fall) ** 2 + 0.535 * bounce * (1 - bounce)
      roll = lerp(-1.472, pi * 2 - 0.747, t) + 0.747 * bounce
    }
    ornament.scale.setScalar(scale)
    ornament.rotation.set(0, 0, side * roll)
    pivot.set(0, 0.161 * scale, 0).applyQuaternion(ornament.quaternion)
    ornament.position.copy(center).sub(pivot)
    if (ms > landed + 342) {
      ornament.position.copy(goal)
      ornament.rotation.set(0, 0, 0)
      ornament.scale.setScalar(1)
    }
    pivot.copy(center).addScaledVector(up, 0.086).addScaledVector(forward, 0.12)
    glint(pivot, ms - landed - 89)
    if (shadow) shadow.opacity = 1 - smoothstep(center.y - finish.y, 0.004, 0.154)
    return ms < away
  }
  show(start)
  return show
}
