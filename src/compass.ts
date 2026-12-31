import type { State } from './world'
export const bearings = ['north', 'ne', 'east', 'se', 'south', 'sw', 'west', 'nw']
// The house views face inward. The kitchen faces the east window.
export const facing = (room: number) =>
  (({ 27: 2, 64: 2, 137: 4, 209: 0, 85: 6 }) as Record<number, number>)[room] || 0
export function compass() {
  const canvas = document.querySelector<HTMLCanvasElement>('#compass')
  if (!canvas) return () => {}
  const ctx = canvas.getContext('2d')!
  canvas.width = 600
  canvas.height = 100
  ctx.scale(2, 2)
  ctx.translate(150, 14)
  let last = NaN,
    prev: State
  return (s: State, yaw: number) => {
    const heading = Math.round((facing(s.here) - (yaw * 4) / Math.PI) * 72)
    if (heading === last && s === prev) return
    last = heading
    prev = s
    canvas.hidden = s.dark
    if (s.dark) return
    ctx.clearRect(-150, -14, 300, 50)
    ctx.fillStyle = '#eec981'
    ctx.beginPath()
    ctx.moveTo(-4, -12)
    ctx.lineTo(0, -6)
    ctx.lineTo(4, -12)
    ctx.fill()
    ctx.lineWidth = 0.8
    ctx.textAlign = 'center'
    for (let n = Math.floor(heading / 18) - 8; n <= Math.ceil(heading / 18) + 8; n++) {
      const x = n * 18 - heading
      const dir = (((n / 4) % 8) + 8) % 8
      const main = Number.isInteger(dir)
      ctx.strokeStyle = main ? '#f0d89aaf' : '#e9dcb47c'
      ctx.beginPath()
      ctx.moveTo(x - 9, 18)
      ctx.lineTo(x + 9, 18)
      ctx.moveTo(x, 18)
      ctx.lineTo(x, main ? 23 : 20)
      ctx.stroke()
      if (!main) continue
      ctx.fillStyle = dir === 0 ? '#ffcc83' : '#fff2ce'
      ctx.font = dir % 2 ? '500 12px Cinzel' : '600 15px Cinzel'
      ctx.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][dir], x, 12)
      if (s.exits.some((e) => e.dir === bearings[dir])) {
        ctx.fillStyle = '#ffcf7b'
        ctx.beginPath()
        ctx.moveTo(x, 22)
        ctx.lineTo(x + 3, 26)
        ctx.lineTo(x, 30)
        ctx.lineTo(x - 3, 26)
        ctx.fill()
      }
    }
  }
}
