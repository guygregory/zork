// Main lighting and reflections remain in WebGL half-float targets. A
// 16-bit WebGL *canvas* isn't a portable external WebGPU image. Use the
// hybrid log-gamma transfer curve for the short trip between APIs. The
// image stays on the GPU. Only the final pass expands it to display light.
// One unit is paper white, and the display can use up to four times that.
// The renderer supplies the same dither as on a standard display.
export const displayTransfer = `
  uniform bool extended;
  vec3 encodeLight(vec3 light){
    vec3 l=clamp(light,0.,4.);
    vec3 upper=.17883277*log(max(vec3(.0001),3.*l-.28466892))+.55991073;
    return mix(sqrt(.75*l),upper,greaterThan(l,vec3(1./3.)));
  }
`

const decode = `
  @group(0) @binding(0) var encoded: texture_2d<f32>;
  @vertex
  fn corner(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
    let points=array(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.));
    return vec4f(points[i],0.,1.);
  }
  @fragment
  fn light(@builtin(position) p:vec4f)->@location(0) vec4f{
    let c=textureLoad(encoded,vec2i(p.xy),0).rgb;
    let high=(exp((c-vec3f(.55991073))/.17883277)+vec3f(.28466892))/3.;
    return vec4f(select(c*c/.75,high,c>vec3f(.5)),1.);
  }
`

// The final surface is opaque, one-to-one with the drawing buffer, with
// no interpolation, readback or extra tone mapping. The original WebGL
// canvas remains the input surface for mouse look and object picking.
export async function presenter(device: GPUDevice, canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgpu')
  if (!context?.getConfiguration) throw Error('WebGPU presentation unavailable')
  const format = 'rgba16float'
  context.configure({
    device,
    format,
    colorSpace: 'srgb',
    alphaMode: 'opaque',
    toneMapping: { mode: 'extended' },
  })
  if (context.getConfiguration()?.toneMapping?.mode !== 'extended') throw Error('Extended output unavailable')
  const module = device.createShaderModule({ code: decode })
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module, entryPoint: 'corner' },
    fragment: { module, entryPoint: 'light', targets: [{ format }] },
  })
  let input: GPUTexture | undefined, binding: GPUBindGroup
  function draw(source: HTMLCanvasElement) {
    const { width, height } = source
    if (!width || !height || Math.max(width, height) > device.limits.maxTextureDimension2D)
      throw Error('Unsupported drawing buffer')
    if (!input || input.width !== width || input.height !== height) {
      input?.destroy()
      canvas.width = width
      canvas.height = height
      input = device.createTexture({
        size: [width, height],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
      })
      binding = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: input.createView() }],
      })
    }
    device.queue.copyExternalImageToTexture({ source }, { texture: input }, [width, height])
    const target = context!.getCurrentTexture()
    const commands = device.createCommandEncoder()
    const pass = commands.beginRenderPass({
      colorAttachments: [
        { view: target.createView(), loadOp: 'clear', clearValue: [0, 0, 0, 1], storeOp: 'store' },
      ],
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, binding)
    pass.draw(3)
    pass.end()
    device.queue.submit([commands.finish()])
  }
  return {
    draw,
    close: () => {
      input?.destroy()
      context.unconfigure()
    },
  }
}

export function output(source: HTMLCanvasElement, redraw: () => void) {
  const screen = matchMedia('(dynamic-range: high)')
  let wanted = false,
    generation = 0,
    failed = false
  let pipeline: Awaited<ReturnType<typeof presenter>> | undefined
  let device: GPUDevice | undefined
  let overlay: HTMLCanvasElement | undefined
  const capable = () => !!navigator.gpu && screen.matches

  function close() {
    generation++
    // Device loss and screen changes can happen under a menu. No
    // animation frame is guaranteed to arrive to remove a dead surface.
    overlay?.remove()
    overlay = undefined
    pipeline?.close()
    pipeline = undefined
    device?.destroy()
    device = undefined
    redraw()
  }
  function fail() {
    failed = true
    close()
  }
  async function choose() {
    close()
    failed = false
    if (!wanted || !capable()) return
    const request = generation
    const current = () => request === generation
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
      if (!current()) return
      if (!adapter || adapter.info?.isFallbackAdapter) throw Error('No hardware WebGPU adapter')
      const next = await adapter.requestDevice()
      if (!current()) {
        next.destroy()
        return
      }
      device = next
      const lost = () => {
        if (current()) fail()
      }
      next.lost.then(lost)
      next.addEventListener('uncapturederror', (e) => {
        console.warn('HDR presentation unavailable', e.error.message)
        lost()
      })
      const canvas = document.createElement('canvas')
      canvas.className = 'display'
      canvas.setAttribute('aria-hidden', 'true')
      const result = await presenter(next, canvas)
      if (!current()) {
        result.close()
        return
      }
      overlay?.remove()
      overlay = canvas
      pipeline = result
      redraw()
    } catch {
      if (current()) fail()
    }
  }
  screen.addEventListener('change', choose)
  return {
    get supported() {
      return capable()
    },
    get active() {
      return !!pipeline
    },
    get failed() {
      return failed
    },
    configure(value: boolean) {
      if (value === wanted && !failed) return
      wanted = value
      void choose()
    },
    present(extended: boolean) {
      if (extended && pipeline && overlay) {
        try {
          pipeline.draw(source)
          if (!overlay.isConnected) source.after(overlay)
          return true
        } catch {
          fail()
          return false
        }
      }
      overlay?.remove()
      return !extended
    },
  }
}
