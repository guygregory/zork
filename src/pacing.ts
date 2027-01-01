// Leave enough headroom for a move into a busier part of the room.
// An isolated slow draw (shader compilation, picking up a prop or resizing)
// must never cause a visible switch. Regain detail much more cautiously.
export function renderBudget() {
  let level = 0
  let high = 0,
    low = 0,
    stalls = 0,
    blocked = 0,
    responsive = 0
  let onDemand = false
  function clear() {
    high = low = stalls = blocked = responsive = 0
  }
  function reset() {
    clear()
    onDemand = false
    level = 0
  }
  function observe(cost: number, measured: boolean) {
    if (!Number.isFinite(cost) || cost <= 0) {
      stalls = blocked = responsive = 0
      return level
    }
    // Some browsers hide software rendering behind a generic adapter
    // name. Repeated long frames there are real, even when every single
    // one falls outside the ordinary budget's outlier limit.
    stalls = cost >= 200 ? stalls + 1 : 0
    // On a machine taking seconds to draw, redundant idle frames can
    // prevent even a menu click from getting through. Resume continuous
    // animation after a short run of responsive draws during movement.
    blocked = cost >= 750 ? blocked + 1 : 0
    responsive = cost <= 50 ? responsive + 1 : 0
    if (blocked >= 4) onDemand = true
    if (responsive >= 6) onDemand = false
    if (stalls >= 4) {
      level = 3
      clear()
      return level
    }
    if (cost > 750) {
      low = 0
      return level
    }
    const late = measured ? 24 : 39
    const early = measured ? (level === 1 ? 9.7 : 12.6) : 18.5
    high = cost > late ? high + 1 : Math.max(0, high - 2)
    low = cost < early ? low + 1 : Math.max(0, low - 4)
    if (high >= 11 && level < 3) {
      level++
      clear()
    } else if (low >= 75 && level) {
      level--
      clear()
    }
    return level
  }
  return {
    reset,
    clear,
    observe,
    get onDemand() {
      return onDemand
    },
  }
}

// Sample the drawing commands asynchronously. Browsers which do not
// expose timer queries can still detect sustained playback below 25 fps.
// The fallback never treats a steady 30 Hz desktop as an expensive frame.
export function pacing(gl: WebGL2RenderingContext, change: (level: number) => void) {
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const budget = renderBudget()
  let current = 0
  let next = 0
  let active = false
  let query: WebGLQuery | null = null
  function reset(fixed = false) {
    if (query) gl.deleteQuery(query)
    query = null
    next = 0
    budget.clear()
    if (fixed) {
      budget.reset()
      current = 0
    }
  }
  function begin(now: number, delta: number) {
    if (!next) next = now + 775
    if (now < next) return
    next = now + 125
    let level = current
    if (timer) {
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        reset()
        return
      }
      if (query) {
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return
        const nanos = gl.getQueryParameter(query, gl.QUERY_RESULT)
        gl.deleteQuery(query)
        query = null
        level = budget.observe(nanos * 1e-6, true)
      }
    } else {
      level = budget.observe(delta, false)
    }
    if (level !== current) {
      current = level
      change(level)
      next = 0
      return
    }
    if (timer) {
      query = gl.createQuery()
      if (query) {
        gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
        active = true
      }
    }
  }
  function end() {
    if (active) {
      gl.endQuery(timer.TIME_ELAPSED_EXT)
      active = false
    }
  }
  return {
    begin,
    end,
    reset,
    get onDemand() {
      return budget.onDemand
    },
  }
}

// Native is a fixed user choice. For the adaptive setting, shed MSAA first,
// then reduce pixel count. Limit the last two levels on ultrawide displays.
export function scaledRatio(requested: number, pixels: number, level: number) {
  if (level < 2) return requested
  const ceiling = level === 2 ? 2100000 : 1280000
  const scale = level === 2 ? 0.841 : 0.69
  return Math.min(requested, Math.max(0.5, Math.min(requested * scale, Math.sqrt(ceiling / pixels))))
}
