import { ember } from './craft'
import { grain } from './grain'

// Above the door the eye line is steep. Project the ray through old glass
// onto two layers of folded fabric, then a sunlit roof and rafters at the
// back. Keep the original average emission for offline light transport.
// Each opening owns one material. Its local axes follow the gable.
export function atticGlass() {
  const m = ember(0xc37b36, 1.228)
  m.customProgramCacheKey = () => 'atticGlass'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.waves = { value: grain }
    const varyings = 'varying vec3 atticRay;\nvarying vec2 sash;\n'
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      sash=position.xy;
      vec3 ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
      atticRay=vec3(dot(ray,normalize(modelMatrix[0].xyz)),
                    dot(ray,normalize(modelMatrix[1].xyz)),
                    dot(ray,normalize(modelMatrix[2].xyz)));
    `,
      )
    shader.fragmentShader =
      varyings +
      'uniform sampler2D waves;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 r=normalize(atticRay);
        vec4 dirt=texture2D(waves,sash*vec2(.83,.49));
        // Different edges, thickness and streaks on each hand-cut pane.
        vec2 cells=(sash+.5)*vec2(3.,4.);
        vec2 edge=abs(fract(cells)-.5);
        float rebate=smoothstep(.31,.51,max(edge.x,edge.y));
        vec2 bend=(texture2D(waves,floor(cells)*.176).gb-.5)*.052
          + (dirt.ba-.5)*.073;
        vec2 slope=clamp(r.xy/max(.2,-r.z),-2.5,2.5)+bend;
        vec2 roof=sash+slope*.84;
        vec2 light=roof-vec2(.149,.411);
        float glow=dot(light,light);
        float sun=.31+1.41/(1.+glow*4.) + 1.76*exp(-18.*glow);
        float beam=abs(roof.y+.57*abs(roof.x+.192)-.74);
        sun*=mix(.134,1.,smoothstep(.046,.083,beam));
        sun*=mix(.302,1.,smoothstep(.041,.071,abs(roof.x+.218)));
        // The two sides gather against the trim at different depths.
        vec2 veil=sash+slope*mix(.061,.168,step(0.,sash.x));
        float pleat=veil.x+.067*veil.y*veil.y*sign(veil.x)+.046*veil.y;
        float cloth=smoothstep(.21,.292,abs(pleat)+.035*sin(10.5*veil.y));
        float wave=sin(pleat*87.)*.18+sin(pleat*34.)*.24;
        sun=mix(sun,sun*.21+.164+wave*.26,cloth);
        float ash=mix(.71,1.147,dirt.g)-.316*rebate;
        vec3 transmitted=outgoingLight*sun*ash;
        vec4 canopy=texture2D(waves,vec2(.34,.52)+slope*.293+.041*sash);
        float leaf=smoothstep(.439,.642,canopy.b*.68+canopy.g*.32);
        float sheen=.039+.572*pow(clamp(1.+r.z,0.,1.),3.);
        vec3 sky=vec3(.43,.61,.93)*(.17+.814*leaf+.082*rebate);
        outgoingLight=mix(transmitted,sky,sheen)+vec3(.018,.019,.021)*dirt.a;
        #include <opaque_fragment>
      `,
      )
  }
  return m
}
