import * as T from 'three'
import type { State } from './world'

// Model carried equipment as part of its owner, retaining the object IDs for
// raycasts. If the story moves a weapon to the floor the loose model takes over.
export function actor(k: any, id: number, s: State) {
  const { scene, mat, mesh, group, box, block, cyl, orb, orbiting, random } = k
  const has = (i: number) => s.visible.some((o) => o.id === i && o.parent === id)
  const root = group(scene, id === 164 ? -0.58 : 0, 0, id === 211 ? -2.55 : -1.6, id)
  const pi = Math.PI
  const oval = (
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => mesh(p, orb, m, x, y, z, w, h, d)
  const iron = mat(0x364249, 'rust_coarse_01'),
    black = mat(0x100f12),
    ring = mat(0x916326),
    leather = mat(0x67361f),
    bone = mat(0xdcc287)
  const cone = (
    g: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = 0,
  ) => {
    const obj = new T.Mesh(new T.CylinderGeometry(top, r, h, 12), m)
    obj.position.set(x, y, z)
    g.add(obj)
    return obj
  }
  function limb(p: T.Object3D, m: T.Material, a: number[], b: number[], w: number, d = w) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const mid = start.clone().lerp(end, 0.5)
    const part = oval(p, m, mid.x, mid.y, mid.z, w, 1.22 * start.distanceTo(end), d)
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize())
    return part
  }
  if (id === 211) {
    const silk = new T.MeshStandardMaterial({
      color: 0xbce7e4,
      transparent: true,
      opacity: 0.29,
      emissive: 0x305152,
      depthWrite: false,
      side: T.DoubleSide,
    })
    for (let i = -2; i <= 2; i++) {
      const g = group(root, 0.95 * i, 0.25 + random() * 0.38, -Math.abs(i) * 0.57)
      const body = cone(g, silk, 0, 0.76, 0, 0.36, 1.54, 0.21)
      const a = body.geometry.getAttribute('position')
      for (let n = 0; n < a.count; n++) {
        if (a.getY(n) < 0)
          a.setXYZ(n, a.getX(n) + 0.24 * Math.sin(n), a.getY(n) - random() * 0.35, a.getZ(n) - 0.43)
      }
      oval(g, silk, 0, 1.62, 0, 0.48, 0.62, 0.43)
      oval(g, black, 0, 1.62, 0.154, 0.314, 0.391, 0.145)
      for (let sign of [-1, 1]) {
        oval(g, mat(0xe1fff9, '', 1, true), sign * 0.068, 1.68, 0.23, 0.043, 0.023, 0.025)
        limb(g, silk, [sign * 0.17, 1.39, 0], [sign * 0.35, 1.02, 0.32], 0.18)
        limb(g, silk, [sign * 0.35, 1.02, 0.32], [sign * 0.41, 1.5, 0.57], 0.143)
      }
      g.userData.float = g.position.y
      orbiting.push(g)
    }
    return
  }
  block(root.position.x, root.position.z, 1.04, 0.85)
  const thief = id === 164,
    giant = id === 199
  root.scale.setScalar(thief ? 0.99 : giant ? 1.57 : 1.24)
  const body = group(root)
  orbiting.push(body)
  body.userData.breath = true
  const skin = mat(thief ? 0xbd8762 : giant ? 0xa26c44 : 0x72703f)
  const shadow = mat(thief ? 0x633e29 : giant ? 0x69412c : 0x49482b)
  const coat = mat(thief ? 0x1c3231 : giant ? 0x773522 : 0x4b362c)
  const cloth = mat(thief ? 0x243e3e : 0x482b23)
  const shoulder = thief ? 0.29 : 0.46
  const face = group(body, 0, thief ? 1.68 : 1.85, thief ? 0.085 : 0.19)
  face.scale.setScalar(thief ? 0.73 : 1)
  for (let sign of [-1, 1]) {
    const foot = [sign * (thief ? 0.19 : 0.33), 0.11, sign * 0.15]
    const knee = [sign * (thief ? 0.16 : 0.29), 0.46, 0.09 + sign * 0.13]
    limb(root, thief ? cloth : shadow, knee, [sign * 0.19, 0.94, -0.02], thief ? 0.24 : 0.33)
    limb(root, leather, foot, knee, thief ? 0.18 : 0.248)
    oval(root, black, foot[0], 0.103, foot[2] + 0.071, thief ? 0.213 : 0.32, 0.201, 0.467)
    oval(root, iron, knee[0], knee[1], knee[2] + 0.084, 0.219, 0.234, 0.141)
    for (let j = 0; j < 2; j++)
      mesh(
        root,
        cyl,
        leather,
        foot[0],
        0.19 + 0.132 * j,
        foot[2],
        thief ? 0.209 : 0.26,
        0.049,
        thief ? 0.23 : 0.287,
      )
  }
  const torso = cone(body, coat, 0, 1.13, 0, thief ? 0.245 : 0.35, thief ? 0.61 : 0.72, thief ? 0.31 : 0.45)
  torso.scale.z = 0.71
  oval(body, coat, 0, 1.36, 0, thief ? 0.64 : 0.98, thief ? 0.397 : 0.54, thief ? 0.38 : 0.62)
  const skirt = cone(body, cloth, 0, 0.775, 0, thief ? 0.293 : 0.418, 0.31, thief ? 0.235 : 0.33)
  skirt.scale.z = 0.8
  for (const h of [0.91, 0.985]) {
    const belt = mesh(body, cyl, leather, 0, h, 0, thief ? 0.574 : 0.76, 0.085, thief ? 0.429 : 0.565)
    belt.rotation.z = 0.059
  }
  box(body, ring, 0.015, 0.948, thief ? 0.216 : 0.289, 0.172, 0.133, 0.043)
  box(body, black, 0.015, 0.948, thief ? 0.24 : 0.314, 0.103, 0.073, 0.016)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.103
    if (thief && Math.abs(x) > 0.25) continue
    oval(
      body,
      ring,
      x,
      0.979 + x * 0.06,
      (thief ? 0.225 : 0.29) * Math.sqrt(Math.max(0.04, 1 - (x / (thief ? 0.3 : 0.399)) ** 2)),
      0.038,
      0.038,
      0.039,
    )
  }
  const strap = box(body, leather, 0, 1.268, thief ? 0.217 : 0.305, 0.115, thief ? 0.716 : 0.867, 0.041)
  strap.rotation.z = -0.79
  for (let sign of [-1, 1]) {
    const arm = group(body, sign * shoulder, thief ? 1.43 : 1.52, 0)
    const elbow = [sign * (thief ? 0.086 : 0.17), -0.392, sign > 0 ? 0.03 : 0.13]
    const wrist = [sign * (thief ? 0.036 : 0.18), sign > 0 ? -0.601 : -0.686, sign > 0 ? 0.467 : 0.262]
    const span = thief ? 0.188 : 0.298
    limb(arm, thief ? coat : skin, [0, 0, 0], elbow, span)
    limb(arm, thief ? black : skin, elbow, wrist, span * 0.85)
    oval(arm, thief ? cloth : iron, 0, 0.015, 0, span * 1.47, span * 0.99, span * 1.39)
    if (!thief) {
      for (let j = -1; j <= 1; j++) {
        const stud = cone(arm, bone, j * 0.115, 0.192, 0, 0.052, 0.19)
        stud.rotation.z = -j * 0.43
      }
    }
    const hand = group(arm, ...wrist)
    arm.userData.arm = sign
    oval(hand, thief ? black : skin, 0, 0, 0, span * 0.87, span * 0.86, span * 0.97)
    for (let j = -1; j <= 1; j++) oval(hand, thief ? black : shadow, 0, j * 0.054, 0.083, 0.146, 0.067, 0.116)
    oval(hand, thief ? leather : skin, -sign * 0.082, 0.043, 0.06, 0.082, 0.147, 0.105).rotation.z =
      sign * 0.55
    if (sign === 1 && has(36)) {
      const axe = group(hand, 0.01, 0, 0.096, 36)
      axe.rotation.z = -0.21
      mesh(axe, cyl, leather, 0, 0.237, 0, 0.075, 1.47, 0.075)
      for (let i = -4; i <= 4; i++) mesh(axe, cyl, black, 0, i * 0.044, 0, 0.084, 0.022, 0.084)
      box(axe, iron, 0, 0.85, 0, 0.26, 0.215, 0.17)
      const blade = new T.Shape()
      blade.moveTo(0.02, 0.903)
      blade.quadraticCurveTo(0.31, 0.934, 0.424, 1.133)
      blade.quadraticCurveTo(0.578, 0.829, 0.384, 0.552)
      blade.quadraticCurveTo(0.239, 0.756, 0.02, 0.771)
      blade.closePath()
      const edge = new T.Mesh(
        new T.ExtrudeGeometry(blade, {
          depth: 0.047,
          bevelSize: 0.018,
          bevelThickness: 0.02,
          bevelSegments: 2,
        }),
        mat(0x9a9b91),
      )
      edge.position.z = -0.026
      axe.add(edge)
      for (let i = 0; i < 4; i++)
        oval(axe, mat(0x6e190c), 0.411 - i * 0.034, 0.727 + random() * 0.09, 0.046, 0.054, 0.079, 0.015)
    }
    if (sign === 1 && has(246)) {
      const knife = group(hand, 0, 0, 0.116, 246)
      knife.rotation.z = -1
      mesh(knife, cyl, leather, 0, 0, 0, 0.035, 0.33, 0.035)
      box(knife, ring, 0, 0.113, 0, 0.192, 0.028, 0.032)
      cone(knife, mat(0xbaada1), 0, 0.279, 0, 0.032, 0.308)
    }
    if (sign === -1 && has(94)) {
      const bag = group(hand, 0, -0.341, 0.025, 94)
      oval(bag, leather, 0, 0, 0, 0.493, 0.615, 0.439)
      cone(bag, leather, 0, 0.325, 0, 0.095, 0.165, 0.193)
      mesh(bag, cyl, ring, 0, 0.258, 0, 0.234, 0.045, 0.215)
    }
  }
  oval(face, skin, 0, 0, 0, 0.582, 0.658, 0.539)
  oval(face, skin, 0, -0.162, 0.147, 0.502, 0.349, 0.314)
  oval(face, shadow, 0, -0.144, 0.291, 0.349, 0.073, 0.054)
  if (thief) {
    oval(face, coat, 0, 0.086, -0.066, 0.747, 0.78, 0.671)
    for (const d of [-1, 1])
      oval(face, coat, d * 0.291, -0.024, 0.059, 0.182, 0.617, 0.484).rotation.z = d * 0.29
    oval(face, cloth, 0, -0.21, 0.189, 0.589, 0.346, 0.278)
    oval(face, black, 0, -0.348, 0.083, 0.735, 0.156, 0.532)
    cone(body, cloth, 0, 1.096, -0.127, 0.445, 0.929, 0.253).scale.z = 0.676
  } else {
    for (let d of [-1, 1]) {
      const ear = cone(face, skin, d * 0.334, 0.016, -0.017, 0.099, 0.316)
      ear.rotation.z = -d * 1.03
      const tusk = cone(face, bone, d * 0.137, -0.112, 0.309, 0.039, 0.164)
      tusk.rotation.z = d * 0.15
      for (let j = 0; j < 4; j++)
        oval(
          face,
          shadow,
          d * (0.113 + j * 0.038),
          -0.247 + j * 0.009,
          0.229 - j * 0.019,
          0.075,
          0.133,
          0.083,
        )
    }
    oval(face, skin, 0, -0.047, 0.289, 0.209, 0.217, 0.159)
    for (let d of [-1, 1]) oval(face, shadow, 0.06 * d, -0.083, 0.355, 0.049, 0.033, 0.015)
  }
  for (const d of giant ? [0] : [-1, 1]) {
    const x = d * 0.107,
      sc = giant ? 1.71 : 1
    oval(face, shadow, x, 0.067, 0.259, 0.153 * sc, 0.122 * sc, 0.07)
    oval(face, mat(thief ? 0xfbd9aa : 0xffb655, '', 1, true), x, 0.066, 0.285, 0.108 * sc, 0.063 * sc, 0.053)
    oval(face, black, x, 0.066, 0.31, 0.046 * sc, 0.067 * sc, 0.029)
    oval(face, mat(0xffeaba, '', 1, true), x - 0.008, 0.078, 0.323, 0.013, 0.013, 0.006)
    oval(face, shadow, x, 0.133 * sc, 0.267, 0.223 * sc, 0.062, 0.096).rotation.z = 0.286 * d
  }
  if (!thief)
    for (let i = -3; i <= 3; i++)
      oval(face, shadow, 0.039 * i, 0.298, -0.045, 0.07, 0.135 + random() * 0.117, 0.087).rotation.x = -0.71
  // A rough contact shadow under the character anchors both feet.
  const stain = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({ color: 0x070404, transparent: true, opacity: 0.43, depthWrite: false }),
  )
  stain.position.y = 0.008
  stain.scale.set(0.72, 0.48, 1)
  stain.rotation.x = -pi / 2
  root.add(stain)
}
