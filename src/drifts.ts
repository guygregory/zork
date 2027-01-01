// Sand ripples form transverse to the draft. Offset their phase across
// the floor so ridges split and die away instead of running wall to wall.
// The analytic slope accounts for the short lee face of each ridge.
export const windRipples = `
  vec2 bank = roomPoint.xz + vec2(.136,.68);
  vec2 windward = vec2(.83205,-.55470);
  vec2 along = vec2(-windward.y,windward.x);
  float alongCrest = dot(bank,along);
  float intoWind = dot(bank,windward);
  float crossing = 2.17*alongCrest + 2.93*intoWind;
  float p = intoWind*39.38 + 3.12*sin(crossing) +
    2.64*sin(1.34*alongCrest-2.17*intoWind) + 8.9*irregular.b;
  float bury = smoothstep(1.619,2.327,length(bank)) * sandCut + (1.-sandCut);
  // Average away features finer than the pixel footprint at grazing angles.
  float fade = 1.-smoothstep(.82,3.82,fwidth(p));
  float slope = (cos(p)+.452*cos(2.*p+.817)+.187*cos(3.*p+1.41));
  vec2 axis = windward + along*(.159*cos(crossing)+.131*detail.b);
  float ridges = bury * fade * smoothstep(.246,.683,irregular.b+.214*detail.g)
    * smoothstep(.716,.981,architecturalNormal.y);
  vec2 lean = -.192*axis*(slope+.19*(detail.a-.5))*ridges;
  normal=normalize(normal+mat3(viewMatrix)*vec3(lean.x,0.,lean.y));
  float iron = smoothstep(.509,.817,.68*irregular.b+.574*detail.g-.083);
  float sediment = smoothstep(.42,.625,irregular.a*.71 + detail.b*.27);
  // Pale quartz along the ridge caps, ochre streaks in the troughs.
  float crest=.5+.5*sin(p);
  diffuseColor.rgb *= mix(vec3(.741,.771,.801),vec3(1.16,1.167,1.094),sediment)
    * mix(vec3(1.),vec3(.875,.64,.419),iron)
    * (1.+.241*(crest-.5)*ridges);
  roughnessFactor = clamp(.791-.097*crest*ridges+.161*(detail.g-.5),.629,.961);
`
