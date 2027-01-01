import * as T from 'three'

// Feedback stays on the GPU. The bloom reductions already visit the whole
// image, so the only extra draw is a single pixel. Keep two independent
// targets: a WebGL texture may not be attached while it is being sampled.
export function photometer(
  renderer: T.WebGLRenderer,
  screen: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>,
  scene: T.Scene,
  camera: T.Camera,
  vertexShader: string,
) {
  const history: T.WebGLRenderTarget[] = []
  const chart = new T.ShaderMaterial({
    vertexShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      image: { value: null as T.Texture | null },
      previous: { value: null as T.Texture | null },
      seconds: { value: 0 },
      cut: { value: true },
    },
    fragmentShader: `
      uniform sampler2D image,previous;
      uniform float seconds;
      uniform bool cut;
      void main(){
        float sum=0.,weight=0.;
        // Center weighting, with some peripheral vision. Measure stops,
        // so a flame in one corner cannot black out a whole chamber.
        for(int y=0;y<9;y++)for(int x=0;x<13;x++){
          vec2 st=(vec2(float(x),float(y))+.5)/vec2(13.,9.);
          vec2 q=st-vec2(.5,.532);
          float w=1./(1.+14.*dot(q,q));
          float light=texture2D(image,st).a;
          sum+=log2(clamp(light,.006,1.42))*w;
          weight+=w;
        }
        float meter=sum/weight;
        vec3 old=cut?vec3(1.,meter,0.):texelFetch(previous,ivec2(0),0).rgb;
        // The arrival shot establishes the art-directed midtone for this
        // room. Open the iris slowly in shade, close it faster in sunlight.
        float difference=old.g-meter;
        float goal=clamp(sign(difference)*max(0.,abs(difference)-.062)*.294,-.47,.61);
        float response=1.-exp(-seconds*(goal<old.b?4.86:1.216));
        float stops=mix(old.b,goal,response);
        gl_FragColor=vec4(exp2(stops),old.g,stops,1.);
      }`,
  })
  let place = -1,
    stamp = 0,
    index = 0
  function release() {
    history.splice(0).forEach((buffer) => buffer.dispose())
    chart.uniforms.image.value = null
    chart.uniforms.previous.value = null
    place = -1
  }
  function read(input: T.Texture, room: number, now: number, hold = false) {
    // A lighting comparison needs the same exposure in both directions.
    if (hold && history.length && room === place) {
      stamp = now
      return history[index].texture
    }
    if (!history.length)
      for (let i = 0; i < 2; i++)
        history.push(
          new T.WebGLRenderTarget(1, 1, {
            type: T.HalfFloatType,
            depthBuffer: false,
            minFilter: T.NearestFilter,
            magFilter: T.NearestFilter,
          }),
        )
    const u = chart.uniforms
    u.image.value = input
    u.cut.value = room !== place
    u.seconds.value = room === place ? T.MathUtils.clamp(now - stamp, 0, 0.145) : 0
    u.previous.value = u.cut.value ? null : history[index].texture
    place = room
    stamp = now
    index = 1 - index
    screen.material = chart
    renderer.setRenderTarget(history[index])
    renderer.render(scene, camera)
    return history[index].texture
  }
  return { release, read }
}
