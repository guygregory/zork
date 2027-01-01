import * as T from 'three'
import { type Kit, bend, eased, hoop, seeded, shaft, tiling, turn } from './craft'
import { postPose, deliveryTime } from './mail'
import { manuscript } from './parchment'
import type { State } from './world'
import { enamel } from './enamel'
import { surfaceFinish } from './lighting'
const pi = Math.PI

function paper(k: Kit, tray: T.Group, active: boolean) {
  const page = k.group(tray, -0.003, 0.009, 0.003, active ? 76 : 0)
  page.rotation.y = 0.031
  if (!active) page.userData.transient = true
  manuscript(seeded(k, 23842), page, 76)
}

// Closing an occupied box takes the leaflet out of the interpreter's
// visible list immediately. Keep a non-interactive copy just long enough
// to return it to the housing. Never put back a leaflet taken by the player.
export function delivery(k: Kit, previous: State, current: State, start: number) {
  const was = previous.visible.find((i) => i.id === 230)
  const now = current.visible.find((i) => i.id === 230)
  const box = k.scene.userData.post
  if (!box || !was || !now || was.open === now.open) return
  const putBack = !now.open && previous.visible.some((i) => i.id === 76 && i.parent === 230)
  if (putBack) paper(k, box.tray, false)
  box.position(now.open ? 0 : 1)
  return (ms: number) => {
    const t = T.MathUtils.clamp((ms - start) / deliveryTime, 0, 1)
    box.position(now.open ? t : 1 - t)
    return t < 1
  }
}

export function mailbox(k: Kit, open: boolean, loaded: boolean) {
  const { group, mat, mesh, cyl, orb, scene, box, block } = k
  const mount = group(scene, 0.98, 0, 0.32, 230)
  mount.rotation.y = -0.42
  const oak = mat(0xe4c296, 'bark_brown_02')
  const cut = tiling(mat(0xffdeb5, 'weathered_planks'), 1.34, 1.87)
  const tin = surfaceFinish(mat(0xb4c3c9, 'green_metal_rust', 0.93), 'wear')
  tin.roughness = 0.312
  tin.metalness = 0.41
  tin.normalScale.setScalar(0.438)
  tin.side = T.DoubleSide
  const red = enamel(mat(0xd92c19))
  red.metalness = 0.218
  const steel = mat(0x88847a)
  steel.roughness = 0.341
  steel.metalness = 0.737
  const iron = mat(0x968075, 'rust_coarse_01')
  const brass = mat(0xbf8739)
  const back = mat(0x383930, 'rust_coarse_01')
  const mail = mat(0xb38747, 'weathered_planks')
  const screw = (p: T.Group, x: number, y: number, z: number, r = 0.009) => {
    mesh(p, cyl, brass, x, y, z, r * 2, 0.004, r * 2).rotation.x = pi * 0.5
    box(p, back, x, y, z + 0.0021, r * 1.59, 0.0017, 0.0007).rotation.z = 14.8 * x + 17.181 * y
  }
  eased(mount, cut, 0, 0.578, 0, 0.184, 1.174, 0.193, 0.008)
  box(mount, cut, 0, 1.103, -0.047, 0.227, 0.107, 0.973)
  box(mount, cut, 0, 0.877, -0.207, 0.127, 0.114, 0.533).rotation.x = 0.872
  box(mount, cut, 0, 1.163, 0, 0.476, 0.036, 0.851)
  for (const d of [-1, 1]) {
    mesh(mount, cyl, steel, 0.098 * d, 1.059, 0.078, 0.032, 0.041, 0.034).rotation.z = pi * 0.5
    box(mount, tin, 0.221 * d, 1.323, 0, 0.022, 0.298, 0.765)
    box(mount, steel, 0.232 * d, 1.199, 0, 0.016, 0.032, 0.794)
    for (let i = 0; i < 5; i++) {
      const z = i * 0.165 - 0.33
      mesh(mount, orb, iron, d * 0.24, 1.199, z, 0.016, 0.026, 0.026)
    }
    for (const y of [0.28, 0.843]) {
      const clamp = group(mount, 0, y, 0)
      box(clamp, iron, 0, 0, d * 0.098, 0.191, 0.045, 0.009)
      box(clamp, iron, d * 0.093, 0, 0, 0.009, 0.045, 0.201)
      if (d > 0) screw(clamp, 0, 0, 0.104, 0.013)
    }
  }
  // Half-round roof, folded seams and a rolled edge on each end.
  const roof = mesh(
    mount,
    new T.CylinderGeometry(0.231, 0.231, 0.769, 48, 1, true, -pi * 0.5, pi),
    tin,
    0,
    1.463,
    0,
    1,
    1,
    1,
  )
  roof.rotation.x = -pi * 0.5
  function cap(p: T.Group, m: T.Material) {
    const shape = new T.Shape()
    shape.moveTo(-0.228, 0)
    shape.lineTo(0.228, 0)
    shape.lineTo(0.228, 0.282)
    shape.absarc(0, 0.282, 0.228, 0, pi, false)
    shape.lineTo(-0.228, 0)
    const plate = new T.ExtrudeGeometry(shape, {
      depth: 0.015,
      bevelSegments: 3,
      bevelSize: 0.004,
      bevelThickness: 0.003,
      curveSegments: 29,
    })
    mesh(p, plate, m, 0, 0, 0, 1, 1, 1)
  }
  cap(group(mount, 0, 1.181, -0.391), tin)
  box(mount, back, 0, 1.189, 0, 0.424, 0.011, 0.738)
  for (const z of [-0.361, 0.353]) {
    const seam = new T.TorusGeometry(0.233, 0.008, 7, 48, pi)
    mesh(mount, seam, steel, 0, 1.463, z, 1, 1, 1)
    for (const d of [-1, 1]) box(mount, steel, 0.229 * d, 1.324, z, 0.013, 0.275, 0.013)
  }
  const lid = group(mount, 0, 1.182, 0.395)
  lid.name = 'Mailbox door'
  lid.userData.transient = true
  cap(lid, tin)
  const bead = new T.TorusGeometry(0.211, 0.007, 7, 43, pi)
  mesh(lid, bead, steel, 0, 0.28, 0.018, 1, 1, 1)
  for (const d of [-1, 1]) {
    box(lid, steel, d * 0.211, 0.151, 0.019, 0.012, 0.284, 0.009)
    screw(lid, d * 0.18, 0.035, 0.022, 0.012)
    for (let j = 0; j < 3; j++) screw(lid, d * 0.177, 0.14 + j * 0.084, 0.021, 0.006)
    box(lid, iron, d * 0.156, 0.047, 0.023, 0.038, 0.085, 0.008)
    screw(lid, d * 0.156, 0.066, 0.029)
    screw(lid, d * 0.156, 0.044, 0.029)
  }
  box(lid, steel, 0, 0.026, 0.019, 0.428, 0.011, 0.009)
  // Raised envelope badge, with the lower folds meeting the flap.
  for (const d of [-1, 1]) {
    box(lid, brass, d * 0.104, 0.237, 0.022, 0.013, 0.151, 0.009)
    box(lid, brass, 0, 0.237 + 0.071 * d, 0.022, 0.216, 0.012, 0.009)
    box(lid, brass, d * 0.051, 0.265, 0.023, 0.131, 0.012, 0.011).rotation.z = d * 0.65
    box(lid, brass, d * 0.074, 0.195, 0.021, 0.073, 0.007, 0.007).rotation.z = -d * 0.696
  }
  // Brass thumb pull bent around its two fixing points.
  eased(lid, brass, 0, 0.446, 0.026, 0.146, 0.073, 0.013, 0.006)
  bend(
    lid,
    brass,
    [
      [-0.048, 0.452, 0.03],
      [-0.053, 0.439, 0.065],
      [0, 0.431, 0.074],
      [0.053, 0.439, 0.065],
      [0.048, 0.452, 0.03],
    ],
    0.009,
    26,
    9,
  )
  for (const d of [-1, 1]) screw(lid, d * 0.059, 0.462, 0.034, 0.007)
  mesh(mount, cyl, steel, 0, 1.182, 0.395, 0.031, 0.492, 0.031).rotation.z = pi * 0.5
  for (let j = 0; j < 7; j++) {
    mesh(mount, cyl, j % 2 ? brass : iron, (j - 3) * 0.061, 1.182, 0.395, 0.043, 0.059, 0.043).rotation.z =
      pi * 0.5
  }

  // The raised signal is latched on a separate pivot. Its stop sits
  // on the flank of the box so it misses the swinging door.
  const flag = group(mount, -0.267, 1.363, 0.086)
  flag.userData.transient = true
  flag.name = 'Mailbox flag'
  box(flag, red, 0, 0.244, 0, 0.021, 0.535, 0.051)
  eased(flag, red, 0, 0.452, -0.108, 0.022, 0.164, 0.248, 0.011)
  for (const z of [-0.222, 0.016]) box(flag, red, -0.01, 0.454, z, 0.01, 0.149, 0.009)
  turn(
    mount,
    steel,
    -0.231,
    1.363,
    0.086,
    [
      [0.038, 0],
      [0.048, 0.005],
      [0.047, 0.011],
      [0.024, 0.017],
      [0.024, 0.039],
    ],
    24,
  ).rotation.z = pi * 0.5
  mesh(mount, cyl, brass, -0.279, 1.363, 0.086, 0.065, 0.009, 0.065).rotation.z = pi * 0.5
  hoop(mount, iron, -0.284, 1.363, 0.086, 0.022, 0.003).rotation.y = -pi * 0.5
  const nut = new T.CylinderGeometry(0.019, 0.019, 0.018, 6)
  mesh(mount, nut, steel, -0.288, 1.363, 0.086, 1, 1, 1).rotation.z = pi * 0.5
  for (let i = 0; i < 2; i++) mesh(flag, orb, brass, -0.01, 0.361 + 0.136 * i, 0, 0.012, 0.014, 0.014)

  // A shallow sliding carrier on two rails. Leave the centre clear for
  // the leaflet, even as its curled edges lift off the wood.
  const tray = group(mount, 0, 1.222, 0)
  tray.userData.transient = true
  tray.name = 'Letter tray'
  eased(tray, cut, 0, 0, 0, 0.349, 0.016, 0.388, 0.004)
  for (const d of [-1, 1]) {
    box(mount, steel, d * 0.178, 1.211, 0, 0.032, 0.024, 0.739)
    box(tray, steel, d * 0.181, 0, -0.099, 0.016, 0.018, 0.587)
    box(tray, mail, d * 0.166, 0.014, 0, 0.011, 0.013, 0.383)
    screw(tray, d * 0.153, 0, 0.194, 0.006)
    shaft(k, tray, iron, [d * 0.141, -0.011, -0.349], [d * 0.141, -0.011, 0.131], 0.014)
  }
  box(tray, steel, 0, 0.012, -0.181, 0.344, 0.015, 0.014)
  if (loaded) paper(k, tray, true)
  const position = (t: number) => {
    const state = postPose(t)
    lid.rotation.x = state.door
    flag.rotation.x = state.flag
    tray.position.z = state.tray
  }
  scene.userData.post = { tray, position }
  position(open ? 1 : 0)
  for (let j = 0; j < 4; j++)
    mesh(
      mount,
      k.rock,
      oak,
      0.094 * Math.cos(j * 1.57),
      0.04,
      0.112 * Math.sin(j * 1.57),
      0.129,
      0.147,
      0.149,
    )
  block(0.98, 0.32, 0.43, 0.75)
}
