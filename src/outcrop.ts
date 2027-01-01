// A cliff and a chip of scree can share the same fractured form. Keep
// broad variations from the baked albedo, but restore a common real-world
// grain close to the eye where a big mesh might stretch a UV over 20 metres.
const mineral = new Set([
  'low_tide_rocks',
  'rock_boulder_cracked',
  'dark_rock_02',
  'rock_face_03',
  'dry_riverbed_rock',
  'marble_cliff_02',
  'marble_cliff_04',
])

export const exposedRock = (name: string) => mineral.has(name)

// A broad seam with fine bands of lustrous anthracite separated by dull
// shale and rusty mineral staining. Depth below the seam is shared across
// separate meshes. Break up its edge with fine cracks from the local rock.
export const bedding = `
  {
    vec2 point=roomPoint.xz;
    vec4 broken=texture2D(scaleNoise,point*.041);
    float level=dot(bedDip,roomPoint)-1.392;
    level+=.726*(broken.b-.5)+.119*(broken.g-.5)+.121*(detail.b-.5)+.083*(run-.5);
    vec4 bands=texture2D(scaleNoise,vec2(dot(point,vec2(.083,-.069)),level*.846));
    float face=level+.164*(bands.b-.5)+.026*(bands.r-.5);
    float lip=.184+.402*broken.b;
    float bed=1.-smoothstep(lip-.073,lip+.043,abs(face));
    bed=max(bed,.69*(1.-smoothstep(.0,.119,abs(face-.573-broken.b*.127))));
    float ochre=1.-smoothstep(.0,.176,abs(face+lip+.051));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.26,.712,.264),ochre*.81);
    float lustre=smoothstep(.32,.724,bands.g*.72+bands.b*.43);
    float shade=dot(diffuseColor.rgb,vec3(.26,.63,.11));
    vec3 coal=vec3(.772,.85,.944)*(.007+shade*(.113+.29*lustre));
    diffuseColor.rgb=mix(diffuseColor.rgb,coal,bed);
    roughnessFactor=mix(roughnessFactor,.46-.254*lustre,bed);
    metalnessFactor=mix(metalnessFactor,.162,bed);
    vec3 ridge=vec3(0.,(bands.g-.5)*.276,0.);
    normal=normalize(normal+mat3(viewMatrix)*ridge*bed);
  }
`

// Each projection contributes a surface gradient in world space. Projecting
// the combined gradient onto the tangent plane avoids normal seams across
// adjacent facets and doesn't require derivatives of the original rock UV.
export const reliefNormals = `
  #ifndef ROCK_TILE
    #include <normal_fragment_maps>
  #else
    vec4 sampledDiffuseColor=vec4(1.);
  #endif
  {
    #ifdef ROCK_TILE
      // A curved stone may cross all three cardinal planes within a
      // triangle. Never interpolate texture coordinates between planes.
      float relief=1.;
      vec3 u=roomPoint/meters.xyx;
    #else
      float range=length(roomPoint-cameraPosition);
      float relief=.829*(1.-smoothstep(3.2,10.6,range));
      vec3 u=roomPoint*vec3(.381,.443,.397);
    #endif
    vec3 dx=dFdx(u),dy=dFdy(u);
    if(relief>.001){
      vec3 n=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      vec3 w=n*n;
      w=w*w*w;
      w/=max(.0001,dot(w,vec3(1.)));
      vec3 pigment=vec3(0.),slope=vec3(0.);
      float finish=0.;
      if(w.x>.003){
        vec3 tint,pore;
        scatterMaps(u.zy,dx.zy,dy.zy,tint,pore);
        pigment+=w.x*tint;
        slope.zy+=w.x*(2.*pore.xy-1.)*normalScale;
        finish+=w.x*pore.z;
      }
      if(w.y>.003){
        vec3 tint,pore;
        scatterMaps(u.xz,dx.xz,dy.xz,tint,pore);
        pigment+=w.y*tint;
        slope.xz+=w.y*(2.*pore.xy-1.)*normalScale;
        finish+=w.y*pore.z;
      }
      if(w.z>.003){
        vec3 tint,pore;
        scatterMaps(u.xy,dx.xy,dy.xy,tint,pore);
        pigment+=w.z*tint;
        slope.xy+=w.z*(2.*pore.xy-1.)*normalScale;
        finish+=w.z*pore.z;
      }
      #ifdef ROCK_TILE
        sampledDiffuseColor.rgb=pigment;
        diffuseColor.rgb*=pigment;
        roughnessFactor=clamp(roughnessFactor*(.37+.93*finish),.11,.98);
      #else
        // Retain the vertex tint, pooled water and mineral streaks applied by
        // the material. Only replace the old stretched fine colour variation.
        vec3 base=sampledDiffuseColor.rgb;
        vec3 tint=clamp((pigment+.021)/(base+.021),vec3(.15),vec3(4.56));
        diffuseColor.rgb*=mix(vec3(1.),tint,relief);
        roughnessFactor=clamp(roughnessFactor*(1.+relief*(finish-.56)*.693),.145,.994);
      #endif
      vec3 mineralNormal=normalize(n+slope-n*dot(slope,n));
      normal=normalize(mix(normal,mat3(viewMatrix)*mineralNormal,relief));
    }
  }
`

// Large boulders and whole scarps share one geological frame across the
// river, beaches and their reflections. Use a second, coarser grain scale
// beyond walking distance. Blend surface gradients in the tangent plane
// so even a nearly vertical face has the right density and catches the sun.
export const strata = `
  {
    vec3 point=roomPoint+surveyOrigin;
    float range=length(roomPoint-cameraPosition);
    float farRelief=smoothstep(3.2,10.6,range)*(1.-smoothstep(145.,291.,range));
    vec3 n=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
    vec3 w=n*n;
    w=w*w;
    w/=max(.0001,dot(w,vec3(1.)));
    vec2 crossbed=point.xz*mat2(.043,.026,-.023,.037);
    vec4 fault=texture2D(scaleNoise,crossbed+point.y*vec2(.0031,-.0073));
    float height=dot(point,vec3(.127,1.,.064));
    height+=1.884*(fault.b-.5)+.264*(fault.g-.5);
    // Thin iron-rich layers are worn back into a shallow groove. Vary
    // both the spacing and the lateral extent of each coloured deposit.
    vec4 bands=texture2D(scaleNoise,vec2(dot(point.xz,vec2(.011,-.027)),height*.278));
    float edge=smoothstep(.572,.736,bands.b+.127*(bands.g-.5));
    float oxide=smoothstep(.451,.643,bands.b)*(1.-edge)*smoothstep(.421,.674,fault.b);
    vec3 q=point*vec3(.123,.138,.117)+vec3(fault.b,height-point.y,fault.a)*vec3(.063,.116,.014);
    vec3 dx=dFdx(q),dy=dFdy(q);
    if(farRelief>.001){
      vec3 tint=vec3(0.),ridge=vec3(0.);
      if(w.x>.002){
        tint+=textureGrad(map,q.zy,dx.zy,dy.zy).rgb*w.x;
        ridge.zy+=(2.*textureGrad(normalMap,q.zy,dx.zy,dy.zy).xy-1.)*w.x;
      }
      if(w.y>.002){
        tint+=textureGrad(map,q.xz,dx.xz,dy.xz).rgb*w.y;
        ridge.xz+=(2.*textureGrad(normalMap,q.xz,dx.xz,dy.xz).xy-1.)*w.y;
      }
      if(w.z>.002){
        tint+=textureGrad(map,q.xy,dx.xy,dy.xy).rgb*w.z;
        ridge.xy+=(2.*textureGrad(normalMap,q.xy,dx.xy,dy.xy).xy-1.)*w.z;
      }
      vec3 slope=ridge*.873;
      slope.y+=(bands.g-.5)*.292;
      normal=normalize(normal+mat3(viewMatrix)*(slope-n*dot(slope,n))*farRelief);
      vec3 grain=clamp((tint+.033)/(sampledDiffuseColor.rgb+.033),vec3(.214),vec3(3.16));
      diffuseColor.rgb*=mix(vec3(1.),grain,farRelief*.537);
    }
    diffuseColor.rgb*=1.012+(.41*(bands.b-.5)-.272*edge)*(1.-.744*w.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.038,.789,.584),oxide*.679);
  }
`
