import type { State } from './world'
import type { Route } from './map'

import { regions, type Point, type Chart } from './regions'
import { cartography } from './cartography'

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
    viewport = document.createElement('div'),
    sheet = document.createElement('div'),
    info = document.createElement('div')
  tabs.className = 'atlas-tabs'
  sheet.className = 'atlas-sheet'
  info.className = 'atlas-info'
  panel.append(tabs)
  if (document.documentElement.classList.contains('touch')) {
    // Keep the labels large enough to tap without zooming the whole page.
    const tip = document.createElement('small')
    tip.className = 'atlas-tip'
    tip.textContent = 'Swipe the map to explore. Tap a room for routes.'
    viewport.className = 'atlas-viewport'
    viewport.append(sheet)
    panel.append(tip, viewport)
  } else panel.append(sheet)
  panel.append(info)
  const makeButton = (parent: HTMLElement, text: string, choose: () => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = text
    b.onclick = choose
    parent.append(b)
    return b
  }
  const available = regions.filter((section) => ids(section).some((id) => visited[id]))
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
    const here = ids(chart).filter((id) => visited[id])
    const paths = travelled.filter((e) => here.includes(e.from) && here.includes(e.to))
    // The engraving stays still when a location is selected. Redraw only
    // the route ink, drawing the selected paths last at junctions.
    const plate = document.createElement('canvas')
    plate.width = canvas.width
    plate.height = canvas.height
    const paper = plate.getContext('2d')!
    paper.scale(2, 2)
    cartography(paper, chart, here)
    function connections(id: number) {
      ctx.clearRect(0, 0, 960, 528)
      ctx.drawImage(plate, 0, 0, 960, 528)
      const done = new Set<string>()
      const near = (route: Route) => route.from === id || route.to === id
      for (const route of [...paths].sort((a, b) => Number(near(a)) - Number(near(b)))) {
        const key = [route.from, route.to].sort().join(':')
        if (done.has(key)) continue
        done.add(key)
        const [x, y] = scale(chart.layout[route.from]),
          [x2, y2] = scale(chart.layout[route.to])
        const reversible = paths.some((r) => r.from === route.to && r.to === route.from)
        const selected = near(route)
        ctx.lineWidth = selected ? 2.47 : 1.49
        ctx.setLineDash(route.dir === 'passage' ? [4, 5] : [])
        ctx.strokeStyle = selected ? '#f4d38e' : '#b8a174'
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x2, y2)
        ctx.stroke()
        if (!reversible) {
          ctx.save()
          ctx.translate((x + x2) / 2, (y + y2) / 2)
          ctx.rotate(Math.atan2(y2 - y, x2 - x))
          ctx.fillStyle = selected ? '#ffde9b' : '#e8c78b'
          ctx.beginPath()
          ctx.moveTo(6, 0)
          ctx.lineTo(-5, -4.5)
          ctx.lineTo(-5, 4.5)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
      }
    }
    function choose(id: number) {
      connections(id)
      info.replaceChildren()
      sheet.querySelectorAll('button').forEach((button) => {
        const selected = button.dataset.room === String(id)
        button.classList.toggle('chosen', selected)
        button.setAttribute('aria-pressed', String(selected))
      })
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
    const selected = here.includes(state.here) ? state.here : here[0]
    choose(selected)
    if (viewport.isConnected) {
      const [x, y] = chart.layout[selected]
      viewport.scrollLeft = (sheet.offsetWidth * x) / 100 - viewport.clientWidth / 2
      viewport.scrollTop = (sheet.offsetHeight * y) / 100 - viewport.clientHeight / 2
    }
  }
  for (const chart of available)
    buttons.set(
      chart,
      makeButton(tabs, chart.name, () => draw(chart)),
    )
  draw(current)
}
