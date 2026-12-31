import * as T from 'three'
const maps = new Map<number, T.Texture>()
// The offline baker orders the atlas floor, ceiling, north, south, west, east.
export function indirect(scene: T.Scene, template: number, refresh: () => void) {
  if (!maps.has(template)) {
    const tex = new T.TextureLoader().load('./lighting/' + template + '.png', refresh)
    tex.flipY = false
    tex.generateMipmaps = false
    tex.minFilter = T.LinearFilter
    maps.set(template, tex)
  }
  const atlas = maps.get(template)!
  const used = new Set<T.Material>()
  scene.traverse((obj) => {
    if (
      !(obj instanceof T.Mesh) ||
      !(obj.material instanceof T.MeshStandardMaterial) ||
      used.has(obj.material)
    )
      return
    used.add(obj.material)
    obj.material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.bakedIndirect = { value: atlas }
      shader.vertexShader =
        'varying vec3 roomPoint;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
    #include <project_vertex>
    vec4 surfacePoint = vec4(transformed,1.0);
    #ifdef USE_INSTANCING
      surfacePoint = instanceMatrix * surfacePoint;
    #endif
    roomPoint=(modelMatrix*surfacePoint).xyz;
   `,
        )
      shader.fragmentShader =
        'uniform sampler2D bakedIndirect; varying vec3 roomPoint;\n' +
        shader.fragmentShader.replace(
          '#include <lights_fragment_maps>',
          `
   #include <lights_fragment_maps>
   vec3 wn=inverseTransformDirection(normal,viewMatrix);
   vec3 an=abs(wn);
   vec3 uv=roomPoint/vec3(11.5,4.4,11.5)+vec3(0.5,0.,0.5);
   vec2 coord;
   float face;
   if(an.y>max(an.x,an.z)){face=wn.y>0.?0.:1.;coord=uv.xz;}
   else if(an.z>an.x){face=wn.z>0.?2.:3.;coord=uv.xy;}
   else{face=wn.x>0.?4.:5.;coord=uv.zy;}
   coord=clamp(coord,vec2(.013),vec2(.987));
   coord.y=(face+coord.y)/6.;
   vec3 energy=texture2D(bakedIndirect,coord).rgb;
   irradiance+=energy*energy*8.0;
   `,
        )
    }
  })
}
