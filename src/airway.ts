import * as T from 'three'
import { type Kit, bend, eased, hoop, localLight, seeded, shaft, turn } from './craft'
import { metals, pipe, flange, spillage } from './foundry'

const pi = Math.PI

// A draught runs from the shaft, through the tight drift, into the timber
// room. These remnants of a burlap wind curtain follow that direction at
// both ends. Integrate segment directions along the cut strips to preserve
// the length of the cloth even as the pressure changes.
export function windCurtain(kit: Kit, door: T.Group, bottom: boolean) {
  const k = seeded(kit, bottom ? 716 : 741)
  const { scene, group, mat, box, mesh, cyl, random } = k
  const { rust, steel, copper } = metals(k)
  const rail = group(door, 0, 1.966, 0.32)
  box(rail, rust, 0, 0.014, 0, 1.546, 0.059, 0.047)
  for (const d of [-1, 1]) {
    box(rail, rust, d * 0.668, 0.067, -0.163, 0.129, 0.113, 0.419)
    mesh(rail, cyl, copper, d * 0.663, 0.082, 0.054, 0.051, 0.049, 0.051).rotation.x = pi * 0.5
    mesh(rail, cyl, steel, d * 0.721, 0.019, 0, 0.114, 0.076, 0.114).rotation.z = pi * 0.5
  }
  const rows = 23,
    cols = 6
  const strips = Array.from({ length: 16 }, (_, i) => {
    const x = (i - 7.5) * 0.087
    const length = 0.044 + random() * 0.063 + 0.519 * Math.pow(Math.abs(x) / 0.684, 4) + 0.132 * random() ** 6
    const fray = Array.from({ length: cols + 1 }, () => 0.063 * random())
    hoop(rail, rust, x, 0, 0, 0.054, 0.007, 12).rotation.y = pi * 0.5
    return { x, length, fray, drift: random() - 0.5 }
  })
  const geo = new T.BufferGeometry()
  const total = (cols + 1) * (rows + 1) * strips.length
  const position = new T.BufferAttribute(new Float32Array(total * 3), 3)
  position.setUsage(T.DynamicDrawUsage)
  const uv = [],
    indices = [],
    color = []
  for (let i = 0; i < strips.length; i++) {
    const { x, length } = strips[i]
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      for (let l = 0; l <= cols; l++) {
        const q = uv.length / 2
        uv.push((x + (l / cols) * 0.084) * 3, length * t * 3)
        const w = (0.86 + random() * 0.14) * (0.66 + 0.33 * t)
        color.push(w, w, w)
        if (j && l) indices.push(q - cols - 2, q - 1, q, q - cols - 2, q, q - cols - 1)
      }
    }
  }
  geo.setAttribute('position', position)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setIndex(indices)
  const burlap = mat(0xd7bc86, 'hessian_380').clone()
  burlap.vertexColors = true
  burlap.side = T.DoubleSide
  const cloth = mesh(rail, geo, burlap, 0, -0.043, 0, 1, 1, 1)
  cloth.userData.keepSeparate = cloth.userData.noBake = true
  cloth.castShadow = false
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 1.526)
  const before = scene.userData.clock
  scene.userData.clock = (now: number) => {
    before?.(now)
    const sec = now * 0.001
    let index = 0
    for (const { x, length, fray, drift } of strips) {
      const gust = Math.sin(sec * 2.376 + x * 2.7) + 0.43 * Math.cos(sec * 4.97 + drift)
      let y = 0,
        z = 0
      for (let j = 0; j <= rows; j++) {
        const t = j / rows
        const wave = Math.sin(sec * 7.6 - 6.318 * length * t + x * 7)
        const angle =
          (bottom ? -1 : 1) * (0.297 + 0.412 * t + 0.162 * gust + 0.184 * t * wave + 0.203 * drift)
        const dy = -Math.cos(angle),
          dz = Math.sin(angle)
        if (j) {
          y += (dy * length) / rows
          z += (dz * length) / rows
        }
        for (let l = 0; l <= cols; l++) {
          const u = l / cols - 0.5
          const fringe = t ** 4 * fray[l]
          const fold = 0.017 * Math.cos(6.7 * u + x * 11 + 1.83 * t) * (0.16 + 0.84 * t)
          position.setXYZ(
            index++,
            x + 0.082 * u + 0.032 * t * (drift + 0.414 * wave),
            y + dy * fringe - dz * fold,
            z + dz * fringe + dy * fold,
          )
        }
      }
    }
    position.needsUpdate = true
    geo.computeVertexNormals()
  }
  scene.userData.clock(0)
  // Keep a narrow band of cold light on the inside edge. It locates the
  // passage behind the dark ring of coal when the player has no lantern.
  localLight(door, 0.162, 1.31, -0.398, 0xa8e1ff, bottom ? 5.92 : 3.611, 4.82)
}

// Coal dust settles under an abandoned air receiver. Two compression
// fittings couple it to a pipe running high over the far end of the shaft.
export function airReceiver(kit: Kit) {
  const k = seeded(kit, 14837)
  const { group, box, mesh, scene, cyl, mat, block } = k
  const { rust, steel, verdigris, copper, rubber } = metals(k)
  const old = mat(0xa39789, 'green_metal_rust')
  const g = group(scene, 0.644, 0, -3.328)
  g.rotation.y = -0.38
  block(0.644, -3.328, 1.677, 1.153)
  const tank = group(g, -0.21, 0, 0)
  box(tank, rust, 0, 0.071, 0, 1.034, 0.133, 1.037)
  turn(
    tank,
    old,
    0,
    0,
    0,
    [
      [0, 0.103],
      [0.208, 0.124],
      [0.31, 0.162],
      [0.389, 0.264],
      [0.43, 0.379],
      [0.43, 2.016],
      [0.394, 2.163],
      [0.311, 2.23],
      [0.207, 2.287],
      [0.061, 2.334],
      [0, 2.334],
    ],
    42,
  )
  for (const y of [0.363, 0.52, 1.817, 2.016]) {
    hoop(tank, rust, 0, y, 0, 0.428, 0.021, 39).rotation.x = pi * 0.5
    for (let j = 0; j < 16; j++) {
      const a = (j * pi) / 8
      const rivet = mesh(tank, cyl, steel, 0.45 * Math.sin(a), y, 0.45 * Math.cos(a), 0.029, 0.031, 0.029)
      rivet.rotation.set(pi * 0.5, a, 0, 'YXZ')
    }
  }
  for (const d of [-1, 1]) {
    box(tank, rust, d * 0.278, 0.223, 0.11, 0.091, 0.209, 0.611).rotation.z = -d * 0.262
    box(tank, steel, d * 0.312, 0.142, 0.422, 0.139, 0.089, 0.097)
    mesh(tank, cyl, copper, d * 0.319, 0.198, 0.413, 0.041, 0.049, 0.041)
  }
  // The tensioned cable terminates at a ceramic cleat on the upper truss.
  const hardware = group(scene, 1.964, 3.743, -1.831)
  eased(hardware, verdigris, 0, 0, 0, 0.271, 0.296, 0.341, 0.016)
  turn(
    hardware,
    steel,
    0,
    0,
    0,
    [
      [0, -0.14],
      [0.072, -0.132],
      [0.052, -0.166],
      [0.114, -0.211],
      [0.114, -0.245],
      [0.049, -0.268],
      [0.052, -0.31],
      [0.082, -0.322],
      [0, -0.36],
    ],
    14,
  )
  pipe(k, g, verdigris, [0.416, 0, 0.093], [0.416, 3.847, 0.093], 0.128, 3)
  pipe(k, tank, rust, [0, 2.261, 0], [0, 2.892, 0], 0.088, 1)
  bend(
    tank,
    rust,
    [
      [0, 2.854, 0],
      [0, 2.914, 0],
      [0.093, 3.038, 0.014],
      [0.623, 3.051, 0.093],
    ],
    0.088,
  )
  flange(k, tank, 0.421, 3.049, 0.072, 0.088, [1, 0, 0.12])
  // Broken coupling and spill on the floor, away from the basket.
  const hose = group(g, 1.026, 0.216, 0.672)
  hose.rotation.y = -0.61
  mesh(hose, cyl, verdigris, 0, 0, 0, 0.287, 0.894, 0.287).rotation.x = pi * 0.5
  for (const d of [-1, 1]) flange(k, hose, 0, 0, d * 0.417, 0.148, [0, 0, 1])
  shaft(k, hose, rubber, [0, 0, 0.433], [0, 0, 0.488], 0.187)
  spillage(k, g, 0.621, 0.844, 0.721, 46, 0.327)
  localLight(scene, 1.446, 2.519, -2.046, 0x88bce8, 5.873, 4.212)
}
