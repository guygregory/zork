import * as T from 'three'
import type { State } from './world'

export function trackX(z: number, room: number) {
  return 0.3 * Math.sin(z * 0.81) - (room === 64 ? Math.min(3.69, Math.max(0, (z + 5.8) * 0.272)) : 0)
}

// Massed leaves and petals share one buffer. Each crown is shaded vertically
// so foliage close to the ground stays darker even under a bright open sky.
export function garden(k: any, s: State, software: boolean) {
  const { scene, random, mat, mesh, rock, box, cyl, group, block } = k
  const treeRoom = [238, 5].includes(s.here)
  const forest = /Forest|Tree|Clearing/.test(s.name)
  const house = s.name.includes('House')
  const pi = Math.PI
  const bark = mat(0x62432c, 'weathered_planks', 1.5)
  const positions: number[] = [],
    colors: number[] = []
  const c = new T.Color()
  const tri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    shade = 1,
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    colors.push(
      c.r * 0.49 * shade,
      c.g * 0.49 * shade,
      c.b * 0.49 * shade,
      c.r * 0.92 * shade,
      c.g * 0.92 * shade,
      c.b * 0.92 * shade,
      c.r * shade,
      c.g * shade,
      c.b * shade,
    )
  }
  function bush(x: number, y: number, z: number, w: number, h: number, flowers = false, amount = 1) {
    const count = Math.floor((software ? 142 : 252) * amount)
    const hue = 0.189 + random() * 0.104
    for (let i = 0; i < count; i++) {
      const a = random() * pi * 2
      const level = random() * 0.9 + 0.1
      const thickness = Math.sqrt(1 - level * level) * (0.4 + 0.6 * random())
      const dx = Math.cos(a),
        dz = Math.sin(a)
      const px = x + dx * thickness * w,
        pz = z + dz * thickness * w
      const py = y + h * (level * 0.91 + random() * 0.09)
      const r = (0.11 + 0.17 * random()) * w
      c.setHSL(
        hue + 0.06 * (random() - 0.5),
        0.27 + random() * 0.38,
        (0.14 + random() * 0.22) * (0.46 + level * 0.78),
      )
      const lean = r * (0.5 + 0.69 * random())
      tri(
        px - r * dx,
        py - r * 0.88,
        pz - r * dz,
        px + r * 0.49 * dz,
        py,
        pz - r * 0.49 * dx,
        px + lean * dx,
        py + r * 0.39,
        pz + lean * dz,
      )
      tri(
        px - r * dx,
        py - r * 0.88,
        pz - r * dz,
        px + lean * dx,
        py + r * 0.39,
        pz + lean * dz,
        px - r * 0.49 * dz,
        py + 0.018,
        pz + r * 0.49 * dx,
        0.88,
      )
      if (flowers && level > 0.38 && i % 8 === 0) {
        const ox = px + dx * 0.17,
          oz = pz + dz * 0.17
        for (let j = 0; j < 5; j++) {
          const b = (j * 2 * pi) / 5,
            d = 0.047 + random() * 0.026
          c.setHSL(0.126, 0.3 + 0.5 * random(), 0.62 + 0.31 * random())
          tri(
            ox,
            py,
            oz,
            ox + d * Math.cos(b),
            py + d * Math.sin(b),
            oz + 0.03,
            ox + d * Math.cos(b + 0.93),
            py + d * Math.sin(b + 0.93),
            oz - 0.005,
          )
        }
      }
    }
  }
  // Irregular banks below the canopy hide the horizon under the trees.
  for (let i = 0; i < 96; i++) {
    const a = (i * pi) / 48
    const r = 10 + random() * 4.69
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    const wide = 1.6 + random() * 1.35
    const high = 1.76 + random() * 1.94
    const m = mesh(scene, rock, mat(0x596036, 'leafy_grass', 2.5), x, -0.58, z, wide * 2, high, wide * 2)
    m.rotation.y = a
    if (i % 2 === 0) bush(x, 0, z, wide, high * 0.71, false, 0.83)
  }
  if (house) {
    for (const d of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const x = d * (1.95 + i * 0.46),
          z = -5.63 + random() * 0.64
        bush(x, -0.04, z, 0.6 + random() * 0.52, 0.49 + random() * 0.75, i % 2 === 0, 1.78)
      }
      bush(d * 4.79, -0.09, -6.32, 1.22, 2.045, true, 3.4)
      for (let i = 0; i < 12; i++) {
        const z = -3.74 + i * 0.8
        const x = trackX(z, s.here) + d * (1.83 + random() * 2.71)
        if (Math.abs(x) < 0.54 || Math.hypot(x - 0.98, z - 0.32) < 1.5) continue
        bush(x, 0, z, 0.266 + random() * 0.41, 0.24 + random() * 0.46, i % 3 === 0, 0.72)
      }
    }
  }
  const limb = (g: T.Object3D, a: number[], b: number[], r: number, end: number) => {
    const start = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const part = new T.Mesh(new T.CylinderGeometry(end, r, start.distanceTo(to) * 1.12, 10), bark)
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(start).normalize())
    part.position.copy(start.lerp(to, 0.5))
    part.castShadow = part.receiveShadow = true
    g.add(part)
    return part
  }
  function tree(x: number, z: number, height: number, wide: number, feature = false) {
    const g = group(scene, x, 0, z, feature ? 107 : 0)
    limb(g, [0, -0.3, 0], [0.19, height * 0.53, 0.18], wide, wide * 0.73)
    limb(g, [0.19, height * 0.53, 0.18], [-0.27, height, 0], wide * 0.79, wide * 0.16)
    block(x, z, wide * 1.83, wide * 1.83)
    for (let j = 0; j < 8; j++) {
      const a = j * pi * 0.25 + random() * 0.33
      const vx = Math.sin(a),
        vz = Math.cos(a)
      limb(g, [0, 0.67, 0], [wide * vx * 2.43, 0, wide * vz * 2.43], wide * 0.49, 0.045)
      if (j % 2 && !feature) continue
      const y = height * (0.35 + random() * 0.49)
      const length = 1.37 + random() * 1.97
      limb(g, [0, y, 0], [length * vx, y + 1.07, length * vz], wide * 0.45, 0.09)
      bush(x + vx * length, y + 0.68, z + vz * length, 1.79, 2.82, false, 2.52)
    }
    if (feature) {
      for (let i = 0; i < 3; i++) {
        const y = 1.63 + 0.86 * i
        limb(g, [0.04, y, 0], [2.9 - i * 0.194, y + 0.46, 0.21 + i * 0.58], 0.219, 0.072)
      }
    }
  }
  if (forest) {
    for (let j = 0; j < 14; j++) {
      const a = ((j + random() * 0.33) * pi) / 7,
        r = 6.38 + random() * 3.89
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r
      if (Math.abs(x) < 1.42 || Math.abs(z) < 1.32) continue
      tree(x, z, 7 + random() * 4, 0.25 + random() * 0.16)
      bush(x, 0, z, 1.69, 1 + random(), false, 1.44)
    }
    if (treeRoom) tree(-1.89, -2.45, 9.36, 0.64, true)
    if (s.here === 5) {
      limb(scene, [-1.89, 0.04, -2.45], [0.46, 0.145, 4.95], 0.56, 0.29)
      limb(scene, [-1.89, 0.3, -2.45], [1.34, 0.761, -1.53], 0.29, 0.13)
      for (let j = 0; j < 10; j++) {
        bush((j % 2 ? 1 : -1) * (2.16 + random() * 2.43), -1.45, random() * 10 - 5, 2.4, 2.51, false, 2.71)
      }
    }
    if (s.here === 167) {
      for (let j = 0; j < 12; j++) {
        const x = -17 + random() * 34,
          z = -28 + random() * 9
        mesh(
          scene,
          rock,
          mat(0x918879, 'rock_face_03', 3),
          x,
          2,
          z,
          11 + random() * 12,
          22 + random() * 18,
          11,
        ).rotation.z = 0.41
      }
    }
  } else if (house) {
    tree(-7.66, -2.62, 11.93, 0.46)
    tree(7.45, -4.62, 10.73, 0.35)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const leaves = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  leaves.receiveShadow = true
  scene.add(leaves)
}
