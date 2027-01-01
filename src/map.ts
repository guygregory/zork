import type { State } from './world'
const bearing = ['north', 'ne', 'east', 'se', 'south', 'sw', 'west', 'nw']
export type Route = { from: number; to: number; dir: string }
// DEAD-END-5 has the same display name as four passages in the maze.
export function inMaze(s: Pick<State, 'here' | 'name'>) {
  return s.name === 'Maze' || (s.name === 'Dead End' && s.here !== 156)
}
export function record(routes: Route[], prev: State, state: State, action: string) {
  if (state.here === prev.here || prev.dark || state.dark || inMaze(prev) || inMaze(state)) return
  const dir = prev.exits.find((e) => e.dir === action)?.dir || 'passage'
  if (!routes.some((r) => r.from === prev.here && r.to === state.here && r.dir === dir)) {
    routes.push({ from: prev.here, to: state.here, dir })
  }
}
// Draw the current location and its discovered connections. One-way paths
// are recorded separately to avoid suggesting a return route that may not exist.
export function sketch(
  parent: HTMLElement,
  state: State,
  visited: Record<number, string>,
  routes: Route[],
  go: (d: string) => void,
) {
  if (state.dark || inMaze(state)) return
  const local = routes.filter((r) => r.from === state.here || r.to === state.here)
  const map = document.createElement('div')
  map.className = 'sketch'
  const canvas = document.createElement('canvas')
  canvas.width = 1060
  canvas.height = 550
  const ctx = canvas.getContext('2d')!
  map.append(canvas)
  parent.append(map)
  ctx.scale(2, 2)
  ctx.translate(265, 137)
  ctx.strokeStyle = '#b09a626b'
  ctx.lineWidth = 1
  ctx.setLineDash([2, 5])
  for (const r of [38, 109]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  const used = new Set<number>()
  const tag = (x: number, y: number, name: string, dir: string) => {
    const node = document.createElement('button')
    node.style.left = 50 + x / 5.3 + '%'
    node.style.top = 50 + y / 2.75 + '%'
    node.textContent = name
    node.type = 'button'
    if (dir) {
      node.title = 'Go ' + dir
      node.onclick = () => go(dir)
    } else node.disabled = true
    if (!x && !y) node.className = 'here'
    map.append(node)
  }
  for (const e of state.exits) {
    const i = bearing.indexOf(e.dir)
    if (i < 0) continue
    const a = (i * Math.PI) / 4,
      x = Math.sin(a) * 185,
      y = -Math.cos(a) * 102
    const known = local.find((r) => r.from === state.here && r.dir === e.dir)
    ctx.setLineDash(known ? [] : [5, 6])
    ctx.lineWidth = 1.7
    ctx.strokeStyle = known ? '#ddbe75' : '#867354'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(x, y)
    ctx.stroke()
    const text = known && visited[known.to] && !used.has(known.to) ? visited[known.to] : e.dir.toUpperCase()
    if (known) used.add(known.to)
    tag(x, y, text, e.dir)
  }
  tag(0, 0, state.name, '')
}
