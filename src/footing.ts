import * as T from 'three'

// The sole in wardrobe.ts is a rounded rectangle .263 wide and .511
// long. Its plane stays level as it walks, unlike either leg bone.
// Project the heel and toe in the boot's own coordinates so the close
// shadow stays put under a planted foot. The broad lobe softens on lift.
export function footing(parent: T.Object3D) {
  const sole = new T.Mesh(
    new T.PlaneGeometry(0.536, 0.703),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
      varying vec2 footprint;
      varying float rise;
      void main(){
        footprint=position.xy;
        vec4 shoe=modelMatrix*vec4(position.x,0.,position.y+.087,1.);
        rise=max(0.,shoe.y)/max(.001,length(modelMatrix[1].xyz));
        gl_Position=projectionMatrix*viewMatrix*vec4(shoe.x,.001,shoe.z,1.);
      }`,
      fragmentShader: `
      varying vec2 footprint;
      varying float rise;
      void main(){
        vec2 d=abs(footprint)-vec2(.075,.191);
        float rim=length(max(d,0.))+min(max(d.x,d.y),0.)-.058;
        float spread=.032+.39*rise;
        float close=1.-smoothstep(-.043,spread,rim);
        vec2 v=footprint/vec2(.32,.456);
        float shade=.597*close+.392*pow(max(0.,1.-dot(v,v)),2.);
        shade*=1.-smoothstep(.052,.096,rim);
        gl_FragColor=vec4(0.,0.,0.,shade/(1.+23.*rise));
        #include <colorspace_fragment>
      }`,
    }),
  )
  sole.name = 'Boot contact'
  sole.userData.noBake = true
  sole.frustumCulled = false
  sole.renderOrder = -19
  sole.raycast = () => {}
  parent.add(sole)
}
