import * as T from 'three'
import type { Kit } from './craft'

// A beam is cut along its own Y axis. Carry each arris through the length,
// knocking a little off the edges. Move the split a few mm over its length
// and recess the two lips towards the end of the beam. Keep the caps hard.
export function hewnGeometry(width: number, length: number, depth: number, variant: number, split = false) {
  let state = variant | 0
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const points: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const add = (x: number, y: number, z: number, u: number, v: number, shade: number) => {
    points.push(x, y, z)
    uv.push(u, v)
    colors.push(shade, shade ** 1.08, shade ** 1.16)
    return points.length / 3 - 1
  }
  const count = 9,
    ring = count * 4
  const runs = Math.max(6, Math.ceil(length / 0.224))
  const boards = Array.from({ length: 4 }, () => ({
    u: 0.28 + random(),
    v: random(),
    grain: 1.35 + 0.53 * random(),
    fissure: 0.317 + random() * 0.366,
    half: random() < 0.5,
    tip: 0.29 + 0.412 * random(),
    knot: random(),
    tone: 0.83 + random() * 0.33,
  }))
  const bevel = Array.from({ length: 4 }, () => 0.0076 + 0.008 * random())
  const shade = 0.93 + random() * 0.21
  const cut = Array.from({ length: ring }, () =>
    split ? 0.016 + random() * 0.107 : 0.0004 + random() * 0.004,
  )
  for (let j = 0; j <= runs; j++) {
    const t = j / runs
    const taper = 0.987 + 0.023 * Math.sin(0.37 * variant + t * 3.1)
    const ax = 0.5 * width * taper,
      az = 0.5 * depth * (0.994 + random() * 0.008)
    for (let f = 0; f < 4; f++) {
      const face = boards[f]
      const near = f % 2 === 0 ? ax : az
      const out = f % 2 === 0 ? az : ax
      const u = face.fissure + 0.011 * Math.sin(7.6 * t + f * 0.47) + 0.007 * random()
      const slit = (2 * u - 1) * near
      const run = Math.max(0, 1 - (face.half ? 1 - t : t) / face.tip)
      const gap = 0.0016 + 0.0047 * run
      const e = Math.min(
        near + slit - gap - 0.013,
        bevel[f] + 0.009 * random() + (random() < 0.093 ? 0.014 : 0),
      )
      const b = Math.min(near - slit - gap - 0.013, bevel[(f + 1) % 4] + 0.009 * random())
      const along = [
        e - near,
        e + 0.006 - near,
        slit - gap - 0.005,
        slit - gap,
        slit,
        slit + gap,
        slit + gap + 0.005,
        near - b - 0.006,
        near - b,
      ]
      for (let i = 0; i < count; i++) {
        const rim = i === 0 || i === count - 1
        const broken = i === 4
        const end = Math.min(cut[f * count + i], (0.677 * length) / runs)
        const y = (t - 0.5) * length - (j === runs ? end : 0)
        const loss = broken ? run * 0.017 : 0
        const s = out - (rim ? 0.0034 : 0.0006) * random() - loss
        // Retract the fissure towards the heart. A normal displacement
        // can fold the end face backwards on narrow or oblique splits.
        const q = (along[i] * s) / out
        // Keep a straight grain over the last interval. Varying both
        // the bevel and the break at once can flip a short splinter.
        const prev = points.length - 3 * ring
        const x = j === runs ? points[prev] : [q, s, -q, -s][f]
        const z = j === runs ? points[prev + 2] : [-s, q, s, -q][f]
        let tone = face.tone * shade * (0.913 + 0.139 * random())
        if (rim) tone *= 1.167
        if (broken) tone *= 1 - 0.863 * run
        if (!j || j === runs) tone *= 0.832
        if (split) tone *= 0.863 + 0.32 * t ** 6
        const bend = Math.exp(-((t - face.knot) ** 2) * 156) * 0.013
        add(x, y, z, face.u + (near + q) / 0.788 + bend, face.v + y / face.grain, tone)
      }
    }
    if (!j) continue
    for (let i = 0; i < ring; i++) {
      const a = (j - 1) * ring + i,
        b = (j - 1) * ring + ((i + 1) % ring)
      indices.push(a, a + ring, b + ring, a, b + ring, b)
    }
  }

  // The negative U range designates a cross cut in the material shader.
  // The baked irradiance pass uses the same repeating diffuse scan here.
  for (const sign of [-1, 1]) {
    const first = sign === 1 ? runs * ring : 0
    const du = -3 + (random() - 0.5) * 0.158,
      dv = 0.5 + (random() - 0.5) * 0.158
    const centre = add(
      0,
      sign * 0.5 * length - (sign === 1 ? (split ? 0.057 : 0.002) : 0),
      0,
      du,
      dv,
      0.89 * shade,
    )
    for (let i = 0; i < ring; i++) {
      const p = 3 * (first + i)
      const x = points[p],
        z = points[p + 2]
      add(x, points[p + 1], z, du + x, dv + z, 0.71 + random() * 0.29)
    }
    for (let i = 0; i < ring; i++) {
      const a = centre + 1 + i,
        b = centre + 1 + ((i + 1) % ring)
      if (sign === 1) indices.push(centre, b, a)
      else indices.push(centre, a, b)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function hewn(
  k: Kit,
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  width: number,
  length: number,
  depth: number,
  variant: number,
  split = false,
) {
  const wood = k.mat(0xeab987, 'rough_wood')
  wood.userData.wear = true
  wood.userData.sawn = true
  wood.vertexColors = true
  wood.normalScale.setScalar(0.911)
  return k.mesh(p, hewnGeometry(width, length, depth, variant, split), wood, x, y, z, 1, 1, 1)
}

// Define a brace by the two pieces of wood it joins. Starting at the
// post avoids guessing which way a rotated box will point on the far wall.
export function knee(post: number, foot: number, head: number, lintel: number) {
  const dx = head - post,
    dy = lintel - foot
  return {
    x: (post + head) * 0.5,
    y: (foot + lintel) * 0.5,
    length: Math.hypot(dx, dy),
    angle: Math.atan2(-dx, dy),
    pinX: post + dx * 0.674,
    pinY: foot + dy * 0.674,
  }
}

// Growth rings on the two cut faces. Integrate across the pixel footprint
// at oblique angles to keep the lighter bands from shimmering.
export const endgrain = `
  if(vMapUv.x<.0){
    vec2 cut=vMapUv+vec2(3.,-.5);
    vec4 scan=texture2D(scaleNoise,cut*1.246);
    float radius=length(cut*vec2(1.12,.848))+.011*(scan.b-.5)+.001*(scan.g-.5);
    float phase=154.3*radius+.41*sin(46.*radius)+scan.b;
    float contrast=1.-smoothstep(.13,.627,fwidth(phase));
    float year=fract(phase);
    float stripe=1.-smoothstep(.017,.195,abs(year-.239));
    diffuseColor.rgb*=vec3(1.27,1.173,1.068)*(1.-contrast*(.428*stripe-.058));
    roughnessFactor=clamp(roughnessFactor+contrast*stripe*.14,.44,1.);
  }
`
