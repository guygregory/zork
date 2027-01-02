import { shortcutIcon } from './icons'

type Target = number | string
type Hint = { key: string; verb: string; name?: string }
const holdTime = 350

// Prefer the space beside the pointer. Flip the label, rather than
// covering the selected object when the pointer reaches an edge.
export function anchor(
  x: number,
  y: number,
  w: number,
  h: number,
  width: number,
  height: number,
  bottom: number,
) {
  const padding = 8
  const beside = x + 15 + w + padding <= width ? x + 15 : x - 15 - w
  const left = Math.max(padding, Math.min(beside, width - w - padding))
  const upper = Math.min(y - 16 - h, bottom - h - padding)
  const top = y + 17 + h + padding <= bottom ? y + 17 : upper
  return [left, Math.max(padding, Math.min(top, height - padding - h))]
}

// There is a single active action even when the cursor and the reticle
// rest on different targets. The label and the binding change together.
export function prompts(
  hud: HTMLElement,
  reticle: HTMLElement,
  hover: HTMLElement,
  caption: HTMLElement,
  lookup: (id: Target, walking?: boolean) => Hint | undefined,
  touchLabel?: HTMLElement,
) {
  let centre: Target = 0
  let pointer: Target = 0
  let w = 0,
    h = 0,
    bottom = 0
  let pressed: { id: Target; time: number } | undefined
  let held = 0
  let tip: HTMLElement | undefined
  function gesture(ready: boolean) {
    if (!tip) return
    const route = typeof centre === 'string'
    if (ready) tip.textContent = route ? 'Release for routes' : 'Release for options'
    else tip.textContent = route ? 'Tap · Hold for routes' : 'Tap · Hold for more'
  }
  function current() {
    return hover.hidden ? centre : pointer
  }
  function draw(node: HTMLElement, hint?: Hint) {
    node.replaceChildren()
    if (node === reticle) {
      tip = undefined
      // Directions have their own in-world labels. A walking hint names
      // the cancellation gesture, never the object under the dot.
      if (touchLabel) touchLabel.textContent = typeof centre === 'number' && !walking ? hint?.name || '' : ''
    }
    if (!hint) return
    const add = (tag: string, text: string) => {
      const item = document.createElement(tag)
      item.textContent = text
      node.append(item)
      return item
    }
    if (touchLabel) node.append(shortcutIcon(walking ? 'Travel' : 'Action'))
    else add('kbd', hint.key)
    const verb = add('span', '')
    const text = document.createElement('b')
    text.textContent = hint.verb
    verb.append(text)
    if (hint.name) add('small', hint.name)
    if (touchLabel && node === reticle && !walking) {
      tip = add('em', '')
      gesture(hud.classList.contains('actions-ready'))
    }
  }
  function cancel() {
    if (!pressed) return
    window.clearTimeout(held)
    hud.classList.remove('holding', 'actions-ready')
    gesture(false)
    pressed = undefined
  }
  function clear() {
    if (!hover.hidden) {
      cancel()
      hover.hidden = true
      pointer = 0
    }
  }
  let walking = false
  function focus(id: Target, progress?: number) {
    const moving = progress !== undefined
    if (moving) {
      reticle.style.setProperty('--crossing', String(progress))
      if (walking && centre === id) return
      clear()
    }
    if (hover.hidden && (centre !== id || walking !== moving)) cancel()
    centre = id
    walking = moving
    reticle.classList.toggle('walking', moving)
    draw(reticle, lookup(id, moving))
  }
  function pointAt(id: Target, x: number, y: number) {
    const close = id === centre && Math.hypot(x - innerWidth * 0.5, y - innerHeight * 0.5) < 45
    if (!id || close) {
      clear()
      return !!id
    }
    const rectChanged = innerWidth !== width || innerHeight !== height
    if (hover.hidden || pointer !== id || rectChanged) {
      const hint = lookup(id)
      if (!hint) {
        clear()
        return false
      }
      if (id !== current()) cancel()
      pointer = id
      draw(hover, hint)
      hover.hidden = false
      // Measure only when the content changes. Moving inside a target
      // otherwise requires no layout readback.
      width = innerWidth
      height = innerHeight
      w = hover.offsetWidth
      h = hover.offsetHeight
      bottom =
        caption.style.opacity === '1' && !caption.classList.contains('aside')
          ? caption.getBoundingClientRect().top
          : height
    }
    const [u, v] = anchor(x, y, w, h, width, height, bottom)
    hover.style.transform = 'translate(' + u + 'px,' + v + 'px)'
    return true
  }
  let width = 0,
    height = 0
  function press() {
    cancel()
    const id = current()
    pressed = { id, time: performance.now() }
    if (id && !walking && (touchLabel || typeof id === 'number')) {
      hud.classList.add('holding')
      held = window.setTimeout(() => {
        hud.classList.add('actions-ready')
        gesture(true)
      }, holdTime)
    }
  }
  function release() {
    if (!pressed) return
    const { id, time } = pressed
    cancel()
    if (id === current()) return { id, more: !walking && performance.now() - time >= holdTime }
  }
  hud.style.setProperty('--hold-time', holdTime + 'ms')
  return { focus, clear, pointAt, press, release, cancel, current }
}
