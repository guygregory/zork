// A face on a quantized glTF model can have one shared UV for all three
// vertices. At zero footprint some anisotropic filters return NaN even
// for RGBA8 data. For that failed lookup only, interpolate the four base
// texels at the same UV without asking the driver for a footprint again.
export const modelSample = `
  vec4 sampledDiffuseColor=texture2D(map,vMapUv);
  if(any(isnan(sampledDiffuseColor))||any(isinf(sampledDiffuseColor))){
    ivec2 size=textureSize(map,0);
    vec2 p=fract(vMapUv)*vec2(size)-.5;
    ivec2 a=(ivec2(floor(p))+size)%size,b=(a+1)%size;
    vec2 w=fract(p);
    sampledDiffuseColor=mix(
      mix(texelFetch(map,a,0),texelFetch(map,ivec2(b.x,a.y),0),w.x),
      mix(texelFetch(map,ivec2(a.x,b.y),0),texelFetch(map,b,0),w.x),
      w.y
    );
  }
`

// Texture coordinates for irregular surfaces. Brick courses, boarded floors,
// tiles, signage and the UVs of scanned objects must keep their alignment.
const varied = new Set([
  'rock_face_03',
  'marble_cliff_02',
  'marble_cliff_04',
  'rock_boulder_cracked',
  'dry_riverbed_rock',
  'mossy_rock',
  'lichen_rock',
  'mossy_sandstone',
  'low_tide_rocks',
  'dark_rock_02',
  'worn_rock_natural_01',
  'dry_river_pebbles',
  'rocky_terrain_03',
  'sand_02',
  'snow_02',
  'worn_plaster_wall',
  'blue_plaster_weathered',
  'worn_cracked_plaster',
  'wet_mossy_concrete_wall',
  'damaged_plaster',
  'concrete_wall_005',
  'cracked_concrete_wall',
  'concrete_floor_damaged_01',
])
export const irregularSurface = (material: string) => varied.has(material)

// Project onto an equilateral triangular lattice. The corners specify
// integer seeds for three translations of a seamless map. Compute mip
// gradients BEFORE splitting the cell, so no blurry lines appear where
// the integral part changes. A shared blend keeps the height, colour and
// normal of every pit together. Flattening is avoided by narrowing the
// crossfade to the overlap and restoring variance in the surface slopes.
export const variedMaps = `
vec2 patchOrigin(vec2 cell){
  vec3 h=fract(cell.xyx*vec3(.15271,.16359,.11369));
  h+=dot(h,h.yzx+19.179);
  // Keep the sample phase aligned across neighbouring patches. Integral
  // texel translations remain integral through the first few mip levels.
  return floor(fract((h.xx+h.yz)*h.zy)*128.)*(1./128.);
}
void scatterMaps(vec2 uv0,vec2 dx,vec2 dy,out vec3 pigment,out vec3 nr){
  vec2 lattice=vec2(uv0.x-.57735027*uv0.y,1.15470054*uv0.y)*1.742;
  vec2 base=floor(lattice);
  vec2 f=fract(lattice);
  float upper=step(1.,f.x+f.y);
  float side=1.-2.*upper;
  base+=upper;
  f=mix(f,1.-f,upper);
  vec3 w=max(vec3(0.),vec3(1.-f.x-f.y,f));
  w*=w*w;
  w*=w;
  w/=max(.00001,dot(w,vec3(1.)));
  vec2 a=uv0+patchOrigin(base);
  vec2 b=uv0+patchOrigin(base+vec2(side,0.));
  vec2 c=uv0+patchOrigin(base+vec2(0.,side));
  pigment=vec3(0.);
  nr=vec3(0.);
  if(w.x>.001){
    pigment+=textureGrad(map,a,dx,dy).rgb*w.x;
    nr+=textureGrad(normalMap,a,dx,dy).rgb*w.x;
  }
  if(w.y>.001){
    pigment+=textureGrad(map,b,dx,dy).rgb*w.y;
    nr+=textureGrad(normalMap,b,dx,dy).rgb*w.y;
  }
  if(w.z>.001){
    pigment+=textureGrad(map,c,dx,dy).rgb*w.z;
    nr+=textureGrad(normalMap,c,dx,dy).rgb*w.z;
  }
  float contrast=mix(1.,inversesqrt(dot(w,w)),.746);
  nr.xy=clamp((nr.xy-.5)*contrast+.5,0.,1.);
}
`

export const groundCover = `
vec3 unbroken,poreTexture;
scatterMaps(vMapUv,dFdx(vMapUv),dFdy(vMapUv),unbroken,poreTexture);
vec4 sampledDiffuseColor=vec4(unbroken,1.);
diffuseColor*=sampledDiffuseColor;
`
