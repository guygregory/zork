// Run inside a render-test page. A workstation may let a shader bind 32
// fragment samplers. WebGL 2 guarantees only 16. Count the linked textures,
// including the elements of shadow arrays, once on first use. A conservative
// total also covers any samplers shared with the vertex shader.
export function monitorSamplers() {
  const C = WebGL2RenderingContext
  const types = new Set(
    Object.getOwnPropertyNames(C)
      .filter((k) => /^(?:(?:UNSIGNED_)?INT_)?SAMPLER_(?:2D|3D|CUBE)/.test(k))
      .map((k) => C[k]),
  )
  if (!types.has(C.SAMPLER_2D) || !types.has(C.SAMPLER_2D_SHADOW))
    throw Error('WebGL sampler types unavailable')
  const programs = new WeakMap()
  window.peakSamplers = 0
  window.recordSamplers = function (gl, program) {
    if (program) {
      let count = programs.get(program)
      if (count === undefined) {
        const length = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
        const names = []
        count = 0
        for (let i = 0; i < length; i++) {
          const field = gl.getActiveUniform(program, i)
          if (field && types.has(field.type)) {
            count += field.size
            names.push(field.name + (field.size > 1 ? ' × ' + field.size : ''))
          }
        }
        if (count > 16) throw Error('WebGL sampler budget exceeded (' + count + ') ' + names.join(', '))
        programs.set(program, count)
      }
      window.peakSamplers = Math.max(window.peakSamplers, count)
    }
  }
  const use = C.prototype.useProgram
  C.prototype.useProgram = function (program) {
    window.recordSamplers(this, program)
    return use.call(this, program)
  }
}
