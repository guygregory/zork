// Approximate a thin wedge of translucent calcite. The taper belongs to
// the crystal's coordinates. The surrounding rock supplies the image seen
// through it and the lighting already computed at this face lights the
// cloudy inclusions. Fine cleavage lines stay fixed as the player moves.
export const cleavage = `
  {
    vec2 axis=vec2(dot(crystal.xz,vec2(.52,.39)),crystal.y-.083*crystal.x);
    vec4 faults=texture2D(scaleNoise,axis*vec2(.776,1.43));
    vec4 layers=texture2D(scaleNoise,axis*vec2(.847,7.83));
    float cleft=smoothstep(.516,.647,layers.g+.124*(faults.a-.5));
    float cloud=clamp(.179+.67*faults.b+.24*cleft,.0,1.);
    float wedge=smoothstep(.33,1.,crystal.y);
    float thickness=max(.073,1.-.93*wedge+.064*(layers.b-.5))*(.462+.538*ndv);
    vec3 absorb=exp(-thickness*vec3(1.377,1.452,1.647));
    vec3 through=refract(-lineOfSight,worldN,1./1.63);
    vec3 light=incidentReflection(through,.193+.214*cloud,-worldN)*bounce;
    vec3 trapped=(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)*(.366+cloud)*(.381+.68*wedge);
    // A small amount of light scatters from behind the exposed tip.
    vec3 fog=bounced(-worldN,-worldN).rgb*bounce*.16;
    vec3 internal=light*(1.-.628*cloud)+trapped+fog*cloud;
    outgoingLight+=absorb*internal*(.61+.39*ndv);
  }
`
