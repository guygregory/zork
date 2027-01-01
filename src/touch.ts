// Use the primary input device rather than the window width. A phone
// can be wider in landscape than a desktop game in a small window.
export function touchLayout(release: () => void) {
  const touch =
    matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches)
  if (!touch) return false
  document.documentElement.classList.add('touch')
  const viewport = document.querySelector<HTMLMetaElement>('meta[name=viewport]')!
  const settings = viewport.content + ', viewport-fit=cover, maximum-scale=1, user-scalable=no'
  viewport.content = settings
  window.addEventListener('resize', release)
  // WebKit can report a turn before updating the layout viewport. When
  // that happens it may also skip resize, leaving controls off screen.
  // Stop immediately, then let the rotation settle before checking.
  let check = 0
  function rotate() {
    release()
    window.clearTimeout(check)
    check = window.setTimeout(() => {
      if (
        window.visualViewport?.scale === 1 &&
        Math.abs(innerWidth - document.documentElement.clientWidth) > 2
      )
        viewport.content = settings
    }, 400)
  }
  if (screen.orientation) screen.orientation.addEventListener('change', rotate)
  else window.addEventListener('orientationchange', rotate)
  // Safari can ignore viewport scale limits. Leave single-finger scrolling
  // alone in the menus while keeping two game pointers on the page.
  const prevent = (event: Event) => {
    if (event.cancelable) event.preventDefault()
  }
  for (const kind of ['gesturestart', 'gesturechange'])
    document.addEventListener(kind, prevent, { passive: false })
  document.addEventListener(
    'touchmove',
    (event) => {
      if (event.touches.length > 1) prevent(event)
    },
    { passive: false },
  )
  return true
}

export type Axes = { x: number; z: number }
export function deflection(x: number, z: number): Axes {
  // Distances are in units of the stick's throw. Keep a dead zone at
  // the centre and ease into movement without a step in speed.
  const radius = Math.hypot(x, z)
  if (radius <= 0.16) return { x: 0, z: 0 }
  const speed = Math.min(1, (radius - 0.16) / 0.84)
  if (Math.abs(x) <= Math.abs(z) * 0.16) x = 0
  if (Math.abs(z) <= Math.abs(x) * 0.16) z = 0
  const scale = speed / Math.hypot(x, z)
  return { x: x * scale, z: z * scale }
}

// Lining up at a doorway with a small nudge must not start a crossing.
export function pushingForward(stick: Axes) {
  return stick.z <= -0.68 && Math.abs(stick.x) <= -stick.z * 0.28
}

// Each surface owns one pointer until it ends, even outside the original
// bounds. Losing capture, opening a menu or switching tabs is never a tap.
export function trackPointer(
  node: HTMLElement,
  handlers: {
    start: (e: PointerEvent) => boolean
    move: (e: PointerEvent) => void
    end: (e?: PointerEvent) => void
  },
) {
  let owner: number | undefined
  function finish(event?: PointerEvent) {
    if (owner === undefined) return
    const id = owner
    owner = undefined
    if (node.hasPointerCapture(id)) node.releasePointerCapture(id)
    handlers.end(event)
  }
  // Some mobile browsers synthesize a new click at the finger position
  // after pointerup. A newly opened panel could receive it and choose a
  // second action. Suppress the compatibility click at its source.
  node.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false })
  node.addEventListener('pointerdown', (e) => {
    if (owner !== undefined || !handlers.start(e)) return
    owner = e.pointerId
    if (!document.pointerLockElement) node.setPointerCapture(owner)
  })
  node.addEventListener('pointermove', (e) => {
    if (e.pointerId === owner) handlers.move(e)
  })
  node.addEventListener('pointerup', (e) => {
    if (e.pointerId === owner) finish(e)
  })
  const lost = (e: PointerEvent) => {
    if (e.pointerId === owner) finish()
  }
  node.addEventListener('pointercancel', lost)
  node.addEventListener('lostpointercapture', lost)
  return { cancel: () => finish(), active: () => owner !== undefined }
}

export function joystick(node: HTMLElement, enabled: () => boolean, change: (axes: Axes) => void) {
  const knob = node.querySelector<HTMLElement>('.knob')!
  const axes: Axes = { x: 0, z: 0 }
  let cx = 0,
    cy = 0,
    radius = 1
  function set(x: number, z: number) {
    const next = deflection(x, z)
    const distance = radius / Math.max(1, Math.hypot(x, z))
    knob.style.transform = 'translate(' + x * distance + 'px,' + z * distance + 'px)'
    if (axes.x === next.x && axes.z === next.z) return
    Object.assign(axes, next)
    change(axes)
  }
  const drag = trackPointer(node, {
    start(e) {
      if (!enabled() || e.button !== 0) return false
      e.preventDefault()
      const box = node.getBoundingClientRect()
      cx = box.left + box.width / 2
      cy = box.top + box.height / 2
      radius = (box.width - knob.offsetWidth) / 2
      node.classList.add('engaged')
      set((e.clientX - cx) / radius, (e.clientY - cy) / radius)
      return true
    },
    move(e) {
      set((e.clientX - cx) / radius, (e.clientY - cy) / radius)
    },
    end() {
      node.classList.remove('engaged')
      set(0, 0)
    },
  })
  return { ...drag, axes }
}

// A second thumb may not generate a browser click at all. Commit taps
// on pointerup and keep zero-detail activation for assistive technology.
export function touchButton(
  node: HTMLElement,
  command: () => void,
  hold?: {
    press: () => void
    cancel: () => void
  },
) {
  let inside = false
  const within = (e: PointerEvent) => {
    const r = node.getBoundingClientRect()
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
  }
  const press = trackPointer(node, {
    start(e) {
      if (e.button !== 0) return false
      e.preventDefault()
      inside = true
      node.classList.add('touch-down')
      hold?.press()
      return true
    },
    move(e) {
      if (inside && !within(e)) press.cancel()
    },
    end(e) {
      node.classList.remove('touch-down')
      if (inside && e && within(e)) command()
      else hold?.cancel()
      inside = false
    },
  })
  node.addEventListener(
    'click',
    (e) => {
      if (e.detail) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  return press.cancel
}
