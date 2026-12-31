import type { State } from './world'
import type { Route } from './map'

type Point = [number, number]
type Chart = { name: string; layout: Record<number, Point> }
// Hand-drawn schematic coordinates, never used as travel connections.
// Refuse to draw a link unless the player has actually followed that route.
export const regions: Chart[] = [
  {
    name: 'The white house',
    layout: {
      160: [38, 12],
      5: [55, 12],
      238: [38, 30],
      87: [13, 33],
      32: [77, 25],
      167: [91, 12],
      137: [38, 48],
      64: [16, 62],
      209: [38, 78],
      85: [62, 62],
      128: [83, 53],
      221: [72, 87],
      244: [9, 87],
      75: [33, 63],
      27: [47, 63],
      187: [59, 36],
      216: [15, 12],
    },
  },
  {
    name: 'Underground',
    layout: {
      82: [10, 16],
      78: [10, 37],
      117: [27, 37],
      75: [27, 57],
      33: [27, 77],
      127: [43, 63],
      247: [43, 86],
      122: [61, 86],
      220: [61, 68],
      130: [60, 48],
      15: [76, 48],
      175: [76, 28],
      106: [60, 15],
      162: [85, 11],
      205: [91, 34],
      25: [91, 54],
      69: [81, 75],
    },
  },
  {
    name: 'The temple',
    layout: {
      15: [16, 13],
      228: [16, 31],
      52: [16, 50],
      145: [10, 71],
      176: [32, 71],
      38: [32, 89],
      13: [54, 89],
      69: [39, 18],
      11: [59, 18],
      18: [59, 37],
      2: [59, 56],
      241: [82, 55],
      129: [59, 73],
    },
  },
  {
    name: 'The reservoir',
    layout: {
      31: [10, 11],
      139: [34, 11],
      110: [34, 32],
      102: [14, 48],
      62: [50, 32],
      4: [50, 49],
      191: [50, 65],
      95: [50, 78],
      123: [50, 91],
      86: [27, 75],
      67: [27, 91],
      178: [70, 79],
      120: [70, 56],
      224: [86, 39],
      111: [87, 85],
      162: [68, 93],
    },
  },
  {
    name: 'Frigid River',
    layout: {
      178: [13, 10],
      111: [27, 20],
      37: [45, 20],
      174: [45, 34],
      45: [45, 49],
      184: [27, 49],
      166: [27, 64],
      182: [45, 64],
      53: [45, 78],
      30: [70, 64],
      155: [86, 46],
      40: [70, 78],
      47: [70, 91],
      202: [50, 91],
      125: [30, 91],
      74: [11, 91],
      21: [11, 73],
      22: [11, 57],
      25: [11, 37],
    },
  },
  {
    name: 'The mines',
    layout: {
      31: [12, 79],
      188: [12, 60],
      171: [12, 40],
      235: [12, 22],
      245: [33, 22],
      93: [33, 9],
      46: [51, 9],
      173: [67, 9],
      90: [87, 21],
      112: [87, 40],
      3: [68, 40],
      16: [68, 59],
      72: [68, 78],
      8: [50, 78],
      249: [32, 78],
      89: [32, 92],
      156: [68, 92],
    },
  },
]
const ids = (chart: Chart) => Object.keys(chart.layout).map(Number)
export function drawAtlas(
  panel: HTMLElement,
  state: State,
  visited: Record<number, string>,
  travelled: Route[],
  go: (dir: string) => void,
) {
  panel.classList.add('atlas')
  const tabs = document.createElement('nav'),
    sheet = document.createElement('div'),
    info = document.createElement('div')
  tabs.className = 'atlas-tabs'
  sheet.className = 'atlas-sheet'
  info.className = 'atlas-info'
  panel.append(tabs, sheet, info)
  const makeButton = (parent: HTMLElement, text: string, choose: () => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = text
    b.onclick = choose
    parent.append(b)
    return b
  }
  const available = regions.filter((section) =>
    ids(section).some((id) => visited[id] && !/Maze|Dead End/.test(visited[id])),
  )
  const current = available.find((c) => c.layout[state.here]) || available[0]
  if (!current) return
  const buttons = new Map<Chart, HTMLElement>()
  const draw = (chart: Chart) => {
    for (const [c, button] of buttons) button.setAttribute('aria-pressed', String(c === chart))
    sheet.replaceChildren()
    const canvas = document.createElement('canvas')
    canvas.width = 1920
    canvas.height = 1056
    const ctx = canvas.getContext('2d')!
    ctx.scale(2, 2)
    sheet.append(canvas)
    const scale = (p: Point): Point => [p[0] * 9.6, p[1] * 5.28]
    const here = ids(chart).filter((id) => visited[id] && !/Maze|Dead End/.test(visited[id]))
    const paths = travelled.filter((e) => here.includes(e.from) && here.includes(e.to))
    const done = new Set<string>()
    // Rhumb lines around a compass rose in the unlabelled margin.
    ctx.strokeStyle = 'rgba(218,186,120,.15)'
    ctx.translate(919, 39)
    for (const r of [12, 24, 29]) {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4)
      ctx.fillStyle = i % 2 ? 'rgba(237,205,145,.32)' : 'rgba(237,205,145,.19)'
      ctx.beginPath()
      ctx.moveTo(-3, 0)
      ctx.lineTo(0, i % 2 ? 29 : 14)
      ctx.lineTo(3, 0)
      ctx.closePath()
      ctx.fill()
    }
    ctx.translate(-919, -39)
    for (const route of paths) {
      const key = [route.from, route.to].sort().join(':')
      if (done.has(key)) continue
      done.add(key)
      const [x, y] = scale(chart.layout[route.from]),
        [x2, y2] = scale(chart.layout[route.to])
      const reversible = paths.some((r) => r.from === route.to && r.to === route.from)
      ctx.lineWidth = 1.6
      ctx.setLineDash(route.dir === 'passage' ? [4, 5] : [])
      ctx.strokeStyle = '#b8a174'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      if (!reversible) {
        ctx.save()
        ctx.translate((x + x2) / 2, (y + y2) / 2)
        ctx.rotate(Math.atan2(y2 - y, x2 - x))
        ctx.fillStyle = '#e8c78b'
        ctx.beginPath()
        ctx.moveTo(6, 0)
        ctx.lineTo(-5, -4.5)
        ctx.lineTo(-5, 4.5)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }
    }
    function choose(id: number) {
      info.replaceChildren()
      sheet
        .querySelectorAll('button')
        .forEach((button) => button.classList.toggle('chosen', button.dataset.room === String(id)))
      const title = document.createElement('b')
      title.textContent = visited[id] + (id === state.here ? ' · You are here' : '')
      info.append(title)
      const text = document.createElement('span')
      const known = travelled.filter((e) => e.from === id && visited[e.to])
      text.textContent = known.length
        ? known.map((r) => r.dir + ' → ' + visited[r.to]).join('   ·   ')
        : 'No departures recorded.'
      info.append(text)
      const move =
        known.length && id === state.here
          ? undefined
          : travelled.find(
              (e) => e.from === state.here && e.to === id && state.exits.some((exit) => exit.dir === e.dir),
            )
      if (move && id !== state.here) makeButton(info, 'Go ' + move.dir, () => go(move.dir))
      const out = available.filter((edge) => edge !== chart && edge.layout[id])
      for (const edge of out) makeButton(info, 'View ' + edge.name, () => draw(edge))
    }
    for (const id of here) {
      const pos = chart.layout[id]
      const b = makeButton(sheet, visited[id], () => choose(id))
      b.style.left = pos[0] + '%'
      b.style.top = pos[1] + '%'
      b.dataset.room = String(id)
      if (id === state.here) b.setAttribute('aria-current', 'location')
    }
    choose(here.includes(state.here) ? state.here : here[0])
  }
  for (const chart of available)
    buttons.set(
      chart,
      makeButton(tabs, chart.name, () => draw(chart)),
    )
  draw(current)
}
