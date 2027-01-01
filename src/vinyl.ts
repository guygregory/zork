// The coaming is a closed surface with two complete turns of the small
// grain map around the tube and twelve along its length. The welds, scratches
// and droplets stay fixed to the material as the boat rolls on the water.
export const heatSeal = `
  {
    vec2 st=vMapUv;
    vec4 stain=texture2D(scaleNoise,st);
    vec4 streak=texture2D(scaleNoise,st*vec2(.5,4.));
    float weld=abs(fract(st.x*(20./12.)+.5)-.5);
    float px=clamp(fwidth(weld),.0001,.39);
    float tape=1.-smoothstep(.034-px,.04+px,weld);
    float edge=1.-smoothstep(.002,.006+.48*px,abs(weld-.036));
    float fold=1.-smoothstep(.002,.013+px,weld);
    float lip=1.-smoothstep(.008,.018+px,weld);
    float dirt=stain.g*.394+stain.b*.411+stain.r*.195;
    float rub=smoothstep(.51,.731,.67*streak.g+.33*stain.a);
    float scuff=smoothstep(.56,.756,.81*streak.g+.19*stain.r+.047*tape);
    float line=1.-smoothstep(.058,.074,abs(st.y-.876));
    float piping=1.-smoothstep(.004,.012,abs(st.y-.786));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.194,.134,.108),max(line,piping)*.92);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.877,.686,.453),tape);
    diffuseColor.rgb*=.62+.68*dirt+.19*edge-.264*fold;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.841,.593,.311),(.081*rub+.36*scuff)*(.674+.381*stain.a));
    // The matt chalking on exposed faces is broken by individual wet
    // beads. Filter them out completely when smaller than one pixel.
    vec2 cell=st*vec2(19.,21.);
    vec2 salt=fract(floor(cell).yx*vec2(.618,.713)+floor(cell)*vec2(.839,.154));
    salt=fract((salt.xy+salt.yx*salt)*vec2(234.73,293.47));
    vec2 drop=fract(cell)-.183-.634*salt;
    float size=.031+.119*salt.x*salt.x;
    float footprint=max(fwidth(cell.x),fwidth(cell.y));
    float inside=(1.-smoothstep(size*.763,size*1.157,length(drop)))*
      (1.-smoothstep(.414,1.761,footprint/size))*smoothstep(.244,.414,salt.y);
    roughnessFactor=clamp(roughnessFactor+.141*rub+.066*fold-.193*inside-.099*tape-.087*stain.b,.129,.694);
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    vec3 tx=cross(sy,normal),ty=cross(normal,sx);
    float area=dot(sx,tx);
    float film=.00147*tape+.00091*edge-.00134*fold+.00052*lip+.00028*stain.g;
    vec2 flow=drop*(.528*inside/size);
    vec3 slope=(tx*(dFdx(film)-dot(flow,dFdx(st)))+ty*(dFdy(film)-dot(flow,dFdy(st))))*
      sign(area)/max(abs(area),1.e-10);
    normal=normalize(normal-slope/max(1.,length(slope)));
  }
`
