import type * as T from 'three'

// Bare edges, old brush strokes and the thin ridge where the paint lifts.
// The joinery shares a base material with the GI exporter. An extra varying
// preserves each box face's own unit square after merging or instancing.
export function enamel(m: T.MeshStandardMaterial, edge = true) {
  m.userData.enamel = edge ? 1 : 2
  return m
}

export const finish = `
  {
    // Resolve the two gradients in view space before perturbing the face.
    // Their reciprocals give metres per side even on non-uniform instances.
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    vec3 tx=cross(sy,normal),ty=cross(normal,sx);
    float area=dot(sx,tx);
    vec3 du=tx*dFdx(joinery.x)+ty*dFdy(joinery.x);
    vec3 dv=tx*dFdx(joinery.y)+ty*dFdy(joinery.y);
    vec2 scale=max(vec2(length(du),length(dv)),vec2(1.e-11));
    vec2 size=abs(area)/scale;
    vec2 distanceFromEdge=min(joinery,1.-joinery)*size;
    float width=.0046+.003*detail.a;
    vec2 reach=clamp(fwidth(joinery)*size,vec2(.0003),vec2(.076));
    vec2 roll=1.-smoothstep(-.53*reach,vec2(width)+.53*reach,distanceFromEdge);
    roll*=roundEdges*min(vec2(1.),width/reach);
    vec2 direction=sign(area)*roll*sign(joinery-.5);
    vec3 bevel=du*(direction.x/scale.x)+dv*(direction.y/scale.y);

    vec2 brush=vec2(.87*layerUV.x+.06*layerUV.y,.097*layerUV.y);
    vec4 lines=texture2D(scaleNoise,brush);
    vec4 grain=texture2D(scaleNoise,layerUV*1.326+vec2(.19,.624));
    float curl=grain.r*.17+grain.g*.263+detail.g*.294+lines.g*.273;
    float wet=1.-smoothstep(.16,1.53,roomPoint.y);
    curl+=max(roll.x,roll.y)*.142+.06*(irregular.a-.5)+.071*wet;
    float peel=smoothstep(.645,.692,curl);
    float lip=smoothstep(.611,.655,curl)*(1.-peel);
    float stains=smoothstep(.49,.704,lines.g*.54+run*.46);
    float bare=.65+.37*lines.g+.12*grain.g;
    diffuseColor.rgb*=clamp(.791+.26*lines.g+.124*grain.g-.163*stains+.206*lip,.52,1.17);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.238,.129,.059)*bare,peel*.947);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.591,.722,.51),stains*wet);
    roughnessFactor=clamp(.445+.21*lines.b+.193*peel+.121*wet,.32,.926);
    // The remaining finish catches a glint next to the raw wood. Limit
    // the fine relief to the size of a pixel when seen from the path.
    float h=(lip*.225+lines.g*.116+grain.g*.063)*.00142;
    vec3 gradient=(tx*dFdx(h)+ty*dFdy(h))*sign(area)/max(1.e-10,abs(area));
    normal=normalize(normal+.914*bevel-gradient/max(1.,length(gradient)*2.));
  }
`
