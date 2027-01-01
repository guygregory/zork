import * as T from 'three'

// Each sash slides independently. Measure the residue in metres in its UV
// frame so the putty, grit and condensation all travel with the wood.
export function glazing(
  side: 'inside' | 'outside',
  width: number,
  height: number,
  seed: number,
  lower = false,
) {
  const outside = side === 'outside'
  const glass = new T.MeshStandardMaterial({
    color: outside ? 0x8199a7 : 0xc1dbdf,
    roughness: outside ? 0.174 : 0.211,
    metalness: outside ? 0.245 : 0.091,
    transparent: true,
    opacity: outside ? 0.136 : 0.069,
    depthWrite: false,
    side: outside ? T.DoubleSide : T.FrontSide,
    forceSinglePass: true,
  })
  glass.userData.pane = new T.Vector4(
    width - (outside ? 0.161 : 0.09),
    height * 0.5 - (outside ? 0.084 : 0.065),
    width * 0.25,
    seed,
  )
  const header = outside ? 0.0155 : height * 0.01 - 0.005
  glass.userData.reveal = new T.Vector3(outside ? 0.0445 : 0.06, header, lower ? 0.075 : header)
  return glass
}

export const oldGlass = `
  vec2 sash=(joinery-.5)*paneSize.xy;
  vec2 paneUV=sash+paneSize.w*vec2(.4371,-.7933);
  vec4 coarseGlass=texture2D(scaleNoise,paneUV*.818);
  vec4 grit=texture2D(scaleNoise,paneUV*2.37);
  vec4 runs=texture2D(scaleNoise,paneUV*vec2(3.73,.145)+.041*(coarseGlass.ba-.5));

  // Four lights across, two high. A dusty seam forms against the putty.
  // The residue left by rain accumulates mainly on the lower rails.
  float muntin=min(abs(sash.x),abs(abs(sash.x)-paneSize.z));
  float edgeX=min(.5*paneSize.x-reveal.x-abs(sash.x),muntin-.0135);
  float sill=sash.y>0.?sash.y-.014:.5*paneSize.y+sash.y-reveal.z;
  float head=sash.y>0.?.5*paneSize.y-sash.y-reveal.y:-sash.y-.014;
  float edge=min(edgeX,min(sill,head));
  float scaleVariate=coarseGlass.a*.53+runs.g*.24+grit.g*.23;
  float dryEdge=1.-smoothstep(.0,.049,edge-.021*(scaleVariate-.4));
  float dirtyRail=(1.-smoothstep(.0,.137,sill))*(.18+.82*smoothstep(.31,.809,scaleVariate));
  float streak=smoothstep(.545,.831,runs.g+.201*(grit.a-.5)+.33*(coarseGlass.b-.5));
  float pepper=smoothstep(.713,.98,grit.r+grit.g*.206);
  float stain=clamp((.211+.68*grit.g+.47*pepper)*dryEdge+.5*dirtyRail+.185*streak+.115*pepper,0.,1.);
  roughnessFactor=mix(roughnessFactor,.814,stain);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.388,.303,.185),stain);
  float glancing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  diffuseColor.a+=.431*stain+.237*pow(glancing,3.);

  // Uneven thickness breaks up the reflections across hand-drawn glass.
  vec3 glassUp=mat3(viewMatrix)*vec3(.0,1.,.0);
  vec3 glassRight=cross(glassUp,normal);
  vec2 deviation=.061*(coarseGlass.ba-.5)+.016*(runs.ab-.5)+stain*.147*(grit.ga-.5);
  normal=normalize(normal+glassRight*deviation.x+glassUp*deviation.y);
`
