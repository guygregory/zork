import * as T from 'three'
import { displayTransfer } from './display'
import { releaseBindings } from './reset'

// These are interface elements in world space. Composite after exposure,
// bloom and fog so that ink stays legible against a backlit window.
// In the direct path use the canvas depth buffer. In the HDR path read the
// resolved scene depth, including the hand and water, to test visibility.
// Keep thin strokes intact at both ends of the distance range. Cache
// a small distance field for each word, and draw the emblem analytically.
// Field units are two texels per reference pixel on the sprite.
const words = new Map<string, { ink: Uint8Array; radius: number }>()
function glyph(dir: string) {
  const key = dir.toUpperCase()
  const w = 448,
    h = 84
  if (!words.has(key)) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')!
    ctx.font = '600 44px Cinzel, Georgia, serif'
    ctx.textAlign = 'center'
    ctx.letterSpacing = '4.4px'
    ctx.fillText(key, w * 0.5 + 2, h * 0.5 + 15)
    const radius = ctx.measureText(key).width * 0.25 + 9
    const raw = ctx.getImageData(0, 0, w, h).data
    // At this resolution only a few pixels either side of the outline
    // are needed. Two opposing chamfer sweeps propagate the edge.
    function distance(inside: boolean) {
      const field = new Float32Array(w * h)
      for (let i = 0; i < field.length; i++) {
        const a = raw[i * 4 + 3] / 255
        const t = inside ? a : 1 - a
        field[i] = t === 0 ? 20 : 0.5 - t
      }
      for (const d of [1, -1]) {
        for (let y = d > 0 ? 1 : h - 2; y > 0 && y < h - 1; y += d) {
          for (let x = d > 0 ? 1 : w - 2; x > 0 && x < w - 1; x += d) {
            const i = y * w + x
            const above = i - w * d
            field[i] = Math.min(
              field[i],
              field[i - d] + 1,
              field[above] + 1,
              field[above - 1] + Math.SQRT2,
              field[above + 1] + Math.SQRT2,
            )
          }
        }
      }
      return field
    }
    const fore = distance(true),
      back = distance(false)
    const ink = new Uint8Array(w * h)
    for (let i = 0; i < ink.length; i++) {
      const d = Math.max(0, back[i]) - Math.max(0, fore[i])
      ink[i] = T.MathUtils.clamp(128 + Math.round(7 * d), 0, 255)
    }
    words.set(key, { ink, radius })
  }
  const { ink, radius } = words.get(key)!
  const tx = new T.DataTexture(ink, w, h, T.RedFormat)
  tx.minFilter = tx.magFilter = T.LinearFilter
  tx.needsUpdate = true
  return { tx, radius }
}

const ink = `
  vec2 p=(vMapUv-.5)*vec2(256.,96.);
  float pixel=fwidth(p.y);
  float aa=max(.47,.51*pixel);
  // Hollow lozenge with a small gilt centre.
  vec2 q=abs(p-vec2(0.,11.));
  float edge=dot(q,vec2(.795,.607));
  float lozenge=max(1.59-abs(edge-10.54),3.7-edge);
  vec2 word=vec2(p.x,-p.y-27.);
  vec2 uv=word/vec2(224.,42.)+.5;
  float distance=(texture2D(map,clamp(uv,.0,1.)).r*255.-128.)/14.;
  float sdf=max(lozenge,distance+min(.39*pixel,.723));
  float coverage=smoothstep(-aa,aa,sdf);
  float halo=smoothstep(-aa-1.33*pixel,-.36*pixel,sdf);
  vec2 line=vec2(word.x*27./radius,word.y*1.72);
  float bed=max(exp(-dot(q,q)*.00186),exp(-dot(line,line)*.00125));
  float black=1.-(1.-.639*bed)*(1.-.729*halo);
  float opacity=coverage+black*(1.-coverage);
  // Premultiply locally so bright letters keep their edge on white sky.
  vec3 paint=mix(vec3(1.,.762,.347),vec3(1.,.919,.718),smoothstep(6.,10.,edge));
  vec3 mixed=mix(vec3(.002,.0018,.0016),paint,coverage/max(.0001,opacity));
  float inset=min(128.-abs(p.x),48.-abs(p.y));
  diffuseColor*=vec4(mixed,opacity*smoothstep(.5,10.,inset));
`

export function wayfinding(renderer: T.WebGLRenderer) {
  const signs = new T.Scene()
  const depth = { value: null as T.Texture | null }
  const resolved = { value: 0 }
  const extended = { value: false }
  function add(g: T.Group, dir: string) {
    const { tx, radius } = glyph(dir)
    const m = new T.SpriteMaterial({
      map: tx,
      transparent: true,
      opacity: 0.94,
      fog: false,
      toneMapped: false,
      depthWrite: false,
    })
    m.customProgramCacheKey = () => 'wayfinding'
    m.onBeforeCompile = (shader) => {
      shader.uniforms.radius = { value: radius }
      shader.uniforms.extended = extended
      shader.uniforms.sceneDepth = depth
      shader.uniforms.resolved = resolved
      shader.fragmentShader =
        `
        ${displayTransfer}
        uniform sampler2D sceneDepth;
        uniform float resolved;
        uniform float radius;
      ` +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        if(resolved>.5){
          float d=texelFetch(sceneDepth,ivec2(gl_FragCoord.xy),0).r;
          if(gl_FragCoord.z>d+.000001)discard;
        }
        ${ink}
      `,
          )
          .replace(
            '#include <colorspace_fragment>',
            `
        #include <colorspace_fragment>
        if(extended)gl_FragColor.rgb=encodeLight(outgoingLight);
      `,
          )
    }
    const sprite = new T.Sprite(m)
    sprite.userData.captionWidth = dir.length
    sprite.scale.set(1.48, 0.555, 1)
    g.add(sprite)
    signs.add(g)
    return sprite
  }
  function draw(camera: T.PerspectiveCamera, texture: T.Texture | null, high = false) {
    if (!signs.children.length) return
    const clear = renderer.autoClear
    try {
      renderer.autoClear = false
      extended.value = high
      depth.value = texture
      resolved.value = texture ? 1 : 0
      renderer.render(signs, camera)
    } finally {
      renderer.autoClear = clear
      depth.value = null
    }
  }
  function clear() {
    signs.traverse((node) => {
      if (node instanceof T.Sprite) {
        node.material.map?.dispose()
        node.material.dispose()
      }
    })
    signs.clear()
  }
  return { add, draw, clear, release: () => releaseBindings(signs) }
}
