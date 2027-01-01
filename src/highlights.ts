// Estimate the area swept out in normal space by one screen pixel.
// The determinant is the geometric mean of the two principal variances
// (up to a scale factor). It vanishes for a single straight crease.
// Suppress discontinuities before they can turn into broad halos.
export const highlightFootprint = `
  vec2 reliefDx=dFdx(mapN.xy), reliefDy=dFdy(mapN.xy);
  #ifdef POLISH
    // Water flattens the surface. Scaling both axes here also scales
    // the area by the square of the exposed relief.
    float exposedRelief=1.-.91*puddle;
    reliefDx*=exposedRelief;
    reliefDy*=exposedRelief;
  #endif
  float slopeSpread=dot(reliefDx,reliefDx)+dot(reliefDy,reliefDy);
  float slopeArea=abs(dot(reliefDx,vec2(reliefDy.y,-reliefDy.x)));
  float variance=.11*slopeArea*(1.-smoothstep(.05,.10,slopeSpread));
  // The GGX distribution uses the fourth power of perceptual roughness.
  float ggxAlpha=roughnessFactor*roughnessFactor;
  roughnessFactor=sqrt(sqrt(ggxAlpha*ggxAlpha+variance));
`
