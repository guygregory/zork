import { ShaderChunk } from 'three'

// Only the carried light has two lobes. Preserve the calibrated falloff
// of stationary lamps, braziers and the sword. The point component uses
// its own decay exponent, distinct from Three's default exponent of 2.
export const fillDecay = 1.7
export const beamDecay = 1.78

// A finite source avoids a hot white disk when the player leans over an
// object. Meet the unmodified curve with matching slope at 1.45 metres.
// The source radius sets the peak. Soften the focused part of the
// beam at arm's length too, before joining the far curve. Keep this
// monotone for both lobes and for the secondary lighting passes.
export const finiteSource = `
  float lanternRange(float d){
    float spread=(.424+.66*d*d)*(1.-smoothstep(.65,1.45,d));
    return sqrt(d*d+spread);
  }
`

export const punctual =
  finiteSource +
  ShaderChunk.lights_pars_begin
    .replaceAll('normalize( lVector )', 'lVector/max(length(lVector),1.e-6)')
    .replace(
      'getDistanceAttenuation( lightDistance, pointLight.distance',
      `getDistanceAttenuation( pointLight.decay==${fillDecay}?lanternRange(lightDistance):lightDistance, pointLight.distance`,
    )
    .replace(
      'getDistanceAttenuation( lightDistance, spotLight.distance',
      `getDistanceAttenuation( spotLight.decay==${beamDecay}?lanternRange(lightDistance):lightDistance, spotLight.distance`,
    )
