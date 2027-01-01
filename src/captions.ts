// Reading time belongs to the player. A menu, another browser tab or
// looking at the scenery should not use up the text of the current turn.
export function captions(story: HTMLElement, touch = false) {
  let left = 0,
    pageTime = 0,
    started = 0,
    fade = 0,
    settled = 0
  const held = new Set<string>()
  function resume() {
    if (!left || fade || held.size) return
    started = performance.now()
    fade = window.setTimeout(advance, left)
  }
  function advance() {
    fade = 0
    // Touch drags belong to the camera. Show the rest of the description
    // one screen at a time, leaving the complete text in the live region.
    if (touch && story.clientHeight && story.scrollTop + story.clientHeight < story.scrollHeight - 1) {
      const top = story.scrollTop + story.clientHeight
      story.classList.toggle('continued', top + story.clientHeight < story.scrollHeight - 1)
      story.scrollTo({
        top,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
      left = pageTime
      resume()
    } else {
      left = 0
      story.style.opacity = '0'
    }
  }
  const pause = (reason: string, active: boolean) => {
    if (active) {
      if (fade) left = Math.max(1, left - performance.now() + started)
      window.clearTimeout(fade)
      fade = 0
      held.add(reason)
    } else {
      held.delete(reason)
      resume()
    }
  }
  function restore() {
    window.clearTimeout(settled)
    story.classList.remove('aside')
    pause('look', false)
  }
  function restart() {
    window.clearTimeout(fade)
    fade = 0
    story.scrollTop = 0
    const pages = touch && story.clientHeight ? Math.ceil((story.scrollHeight - 1) / story.clientHeight) : 1
    story.classList.toggle('continued', pages > 1)
    const duration = Math.min(22000, 4700 + (story.textContent?.length || 0) * 42)
    left = pageTime = Math.max(3200, duration / pages)
    resume()
  }
  // Rotating the phone or changing the caption size reflows every line.
  if (touch)
    new ResizeObserver(() => {
      if (left && story.clientHeight) restart()
    }).observe(story)
  function show(text: string) {
    window.clearTimeout(fade)
    left = fade = 0
    restore()
    story.textContent = text
    story.style.opacity = '1'
    held.delete('menu')
    restart()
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
