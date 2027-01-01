import * as T from 'three'
import type { Kit } from './craft'

const tau = Math.PI * 2
type Brush = CanvasRenderingContext2D

// An ink view of the three clearings on the parchment found at the end of
// the original story. The house is in the largest glade, with three paths.
function chart(c: Brush, random: () => number) {
  const clearings = [
    [356, 224, 145, 104],
    [131, 94, 83, 51],
    [666, 432, 92, 64],
  ]
  c.lineWidth = 1.4
  c.strokeStyle = '#413522'
  c.fillStyle = '#816834'
  for (let j = 0; j < 13; j++) {
    for (let i = 0; i < 22; i++) {
      const x = 42 + 34 * i + random() * 27,
        y = 87 + j * 35 + 28 * random()
      if (clearings.some(([u, v, r, s]) => ((x - u) / r) ** 2 + ((y - v) / s) ** 2 < 1)) continue
      if ((x > 637 && y < 194) || (x < 345 && y > 461) || (Math.abs(x + y - 544) < 43 && y > 233)) continue
      const size = 0.67 + 0.68 * random()
      c.save()
      c.translate(x, y)
      c.scale(size, size)
      c.beginPath()
      c.moveTo(-15, 0)
      c.lineTo(-9, 0)
      c.lineTo(-14, 4)
      c.lineTo(14, 4)
      c.lineTo(9, -1)
      c.lineTo(14, -1)
      c.lineTo(6, -10)
      c.lineTo(10, -10)
      c.lineTo(0, -33)
      c.lineTo(-9, -10)
      c.lineTo(-6, -10)
      c.closePath()
      c.fillStyle = ['#807846', '#a58e57', '#87825c'][j % 3]
      c.fill()
      c.stroke()
      c.fillStyle = '#513e27'
      c.fillRect(-1, 5, 3, 8)
      c.restore()
    }
  }
  c.lineWidth = 6
  c.strokeStyle = '#673f23'
  c.lineCap = 'round'
  c.setLineDash([9, 12])
  c.beginPath()
  c.moveTo(306, 222)
  c.bezierCurveTo(184, 219, 260, 93, 154, 111)
  c.moveTo(393, 244)
  c.bezierCurveTo(477, 284, 569, 122, 641, 14)
  c.moveTo(339, 260)
  c.bezierCurveTo(238, 277, 262, 384, 194, 377)
  c.bezierCurveTo(118, 363, 97, 411, 69, 468)
  c.stroke()
  c.setLineDash([])
  c.font = 'italic bold 39px Georgia'
  c.fillStyle = '#752512'
  c.fillText('To Stone Barrow', 198, 504, 297)
  c.beginPath()
  c.moveTo(88, 451)
  c.lineTo(64, 471)
  c.lineTo(66, 440)
  c.fill()
  c.fillStyle = '#eee1bf'
  c.fillRect(303, 190, 106, 61)
  c.lineWidth = 2
  c.strokeRect(303, 190, 106, 61)
  c.fillStyle = '#653119'
  c.beginPath()
  c.moveTo(284, 192)
  c.lineTo(356, 150)
  c.lineTo(426, 192)
  c.closePath()
  c.fill()
  c.fillRect(341, 209, 28, 42)
  for (const x of [311, 378]) {
    c.lineWidth = 3
    c.strokeRect(x, 205, 21, 23)
    c.fillRect(x + 9, 205, 2, 23)
    c.fillRect(x, 215, 21, 3)
  }
  c.save()
  c.translate(704, 108)
  c.font = 'bold 24px Georgia'
  c.fillText('N', 0, -59)
  for (let i = 0; i < 8; i++) {
    c.rotate(tau / 8)
    c.fillStyle = i % 2 ? '#7e2416' : '#4d331e'
    c.beginPath()
    c.moveTo(0, i % 2 ? -54 : -35)
    c.lineTo(-9, -3)
    c.lineTo(0, 0)
    c.closePath()
    c.fill()
    c.stroke()
  }
  c.restore()
}

export function manuscript(k: Kit, g: T.Group, id: number) {
  const map = id === 24,
    leaflet = id === 76
  const canvas = document.createElement('canvas')
  const W = (canvas.width = 812),
    H = (canvas.height = map ? 542 : leaflet ? 881 : 966)
  const c = canvas.getContext('2d')!
  const { mesh, random } = k
  const shade = c.createRadialGradient(W * 0.4, H * 0.5, 43, W * 0.429, H * 0.453, H * 0.811)
  shade.addColorStop(0, leaflet ? '#fff5d9' : '#f3dfae')
  shade.addColorStop(0.66, map ? '#d3b372' : '#e6cb98')
  shade.addColorStop(1, leaflet ? '#a67848' : '#794721')
  c.fillStyle = shade
  c.fillRect(0, 0, W, H)
  for (let i = 0; i < (map ? 3747 : 1400); i++) {
    c.fillStyle = i % 3 ? 'rgba(71,37,5,.069)' : 'rgba(255,243,198,.128)'
    c.beginPath()
    c.ellipse(
      random() * W,
      random() * H,
      0.3 + 1.9 * random(),
      0.4 + 11 * random() ** 8,
      0.721 * random(),
      0,
      tau,
    )
    c.fill()
  }
  c.strokeStyle = leaflet ? '#183331' : '#773c16'
  for (const r of [22, 28, 37]) {
    c.lineWidth = r === 28 ? 5 : 2
    c.strokeRect(r, r, W - 2 * r, H - 2 * r)
  }
  const ink = '#35230d',
    red = '#823521'
  c.textAlign = 'center'
  const label = (line: string, y: number, size: number, color = ink, bold = false) => {
    c.font = (bold ? 'bold ' : '') + size + 'px Georgia'
    c.fillStyle = color
    c.fillText(line, W / 2, y, W - 144)
  }
  if (map) chart(c, random)
  else if (leaflet) {
    label('WELCOME TO', 124, 57, red, true)
    label('ZORK!', 296, 169, '#163936', true)
    c.lineWidth = 4
    for (const y of [344, 730]) {
      c.beginPath()
      c.moveTo(106, y)
      c.lineTo(W - 106, y)
      c.stroke()
    }
    for (const [i, line] of [
      'ZORK is a game of adventure,',
      'danger, and low cunning.',
      'In it you will explore some',
      'of the most amazing territory',
      'ever seen by mortals.',
    ].entries())
      label(line, 427 + i * 58, 49, ink, i === 0)
    label('No computer should be without one!', 802, 39, red, true)
  } else {
    label('FROBOZZ MAGIC', 113, 51, red, true)
    label('BOAT COMPANY', 177, 65, red, true)
    label('Hello, Sailor!', 254, 46, ink, true)
    label('Instructions for use', 329, 33, red, true)
    const lines = [
      'To get into a body of water, say “Launch”.',
      'To get to shore, say “Land” or the direction',
      'in which you want to maneuver the boat.',
    ]
    lines.forEach((line, i) => label(line, 379 + i * 39, 33))
    label('Warranty', 523, 36, red, true)
    const terms = [
      'This boat is guaranteed against all defects',
      'for a period of 76 milliseconds from date of',
      'purchase or until first used, whichever',
      'comes first.',
    ]
    terms.forEach((line, i) => label(line, 566 + i * 38, 33))
    label('Warning', 760, 41, red, true)
    label('This boat is made of thin plastic.', 817, 37, ink, true)
    label('Good Luck!', 894, 41, red, true)
  }
  // A rolled margin and shallow valley along each fold. Model both sides so
  // the pages have a silhouette under raking light and when turned over.
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  const material = new T.MeshStandardMaterial({ map: tex, roughness: 0.771 })
  const width = map ? 0.568 : leaflet ? 0.276 : 0.19
  const height = (width * H) / W
  const sheet = new T.PlaneGeometry(width, height, 64, 42)
  const pos = sheet.attributes.position
  let lowest = 0
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / width,
      v = pos.getY(i) / height
    const fold = map ? Math.abs(((Math.abs(u) * 4) % 2) - 1) * 0.048 - 0.024 : 0.017 * Math.abs(u)
    const curl = 0.013 * Math.sin(v * 4.6 + u * 0.61) + 0.092 * (2 * Math.abs(u)) ** 9 * (0.54 + v * 0.421)
    const z = (fold + curl + 0.002 * Math.cos(v * 26 + u * 19)) * width
    const ragged = map ? 0.003 : 0
    const a = random() * ragged
    pos.setXYZ(i, u * width + (Math.abs(u) > 0.49 ? a : 0), v * height + (Math.abs(v) > 0.49 ? a : 0), z)
    lowest = Math.min(z, lowest)
  }
  sheet.computeVertexNormals()
  const face = mesh(g, sheet, material, 0, 0.004 - lowest, 0, 1, 1, 1)
  face.rotation.x = -Math.PI * 0.5
  face.userData.localMap = true
  const verso = k.mat(0xe3c395, 'worn_plaster_wall').clone()
  verso.side = T.BackSide
  mesh(g, sheet, verso, 0, 0.002 - lowest, 0, 1, 1, 1).rotation.x = -Math.PI * 0.5
}
