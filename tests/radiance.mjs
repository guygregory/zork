// Narrow triangles can produce undefined HDR values without a WebGL
// error. Flag the exact samples before tone mapping or bloom can turn
// them into a black square. Only the temporary render test uses this pass.
export const radiance = {
  name: 'finite-radiance',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/src/hdr.ts')) return
    const output = 'gl_FragColor.rgb=filmColor+.009*dither;'
    if (!code.includes(output)) throw Error('Cannot instrument the film pass')
    return code.replace(
      output,
      output +
        `
      vec4 sourceColor=texelFetch(image,ivec2(gl_FragCoord.xy),0);
      if(any(isnan(sourceColor))||any(isinf(sourceColor))||
        any(isnan(gl_FragColor))||any(isinf(gl_FragColor))){
        gl_FragColor=vec4(1.,0.,244./255.,1.);
      }
    `,
    )
  },
}
