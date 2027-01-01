// Reading time belongs to the player. A menu, another browser tab or
// looking at the scenery should not use up the text of the current turn.
export function captions(story: HTMLElement) {
  let left = 0,
    started = 0,
    fade = 0,
    settled = 0
  const held = new Set<string>()
  const pause = (reason: string, active: boolean) => {
    if (active) {
      if (fade) left = Math.max(0, left - performance.now() + started)
      window.clearTimeout(fade)
      fade = 0
      held.add(reason)
    } else {
      held.delete(reason)
      if (!left || fade || held.size) return
      started = performance.now()
      fade = window.setTimeout(() => {
        left = fade = 0
        story.style.opacity = '0'
      }, left)
    }
  }
  function restore() {
    window.clearTimeout(settled)
    story.classList.remove('aside')
    pause('look', false)
  }
  function show(text: string) {
    window.clearTimeout(fade)
    left = fade = 0
    restore()
    story.textContent = text
    story.style.opacity = '1'
    story.scrollTop = 0
    left = Math.min(22000, 4700 + text.length * 42)
    pause('menu', false)
  }
  function look() {
    if (!left) return
    pause('look', true)
    story.classList.add('aside')
    window.clearTimeout(settled)
    settled = window.setTimeout(restore, 1120)
  }
  // Leave the canvas available for dragging or clicking an item through
  // a caption, even when the description is taller than the viewport.
  function scroll(e: WheelEvent) {
    if (!left || held.size || e.ctrlKey || story.scrollHeight <= story.clientHeight) return
    const r = story.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
    e.preventDefault()
    story.scrollTop += e.deltaY * (e.deltaMode === 1 ? 22 : e.deltaMode === 2 ? r.height : 1)
    pause('wheel', true)
    left = Math.max(left, 5600)
    pause('wheel', false)
  }
  document.addEventListener('visibilitychange', () => pause('hidden', document.hidden))
  pause('hidden', document.hidden)
  return { show, scroll, look, pause }
}
