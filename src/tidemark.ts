// Shore rock and masonry keep the mineral ring left by the usual high
// water mark, even as the game drains the lake. Dampness follows the
// current level. Use the same world-space grain fields as the dry stone.
export const tidemark = `
  float chipped=(run-.48)*.062+(detail.g-.51)*.039+(irregular.b-.5)*.122;
  float highLine=roomPoint.y-tide.y+chipped;
  float waterLine=roomPoint.y-tide.x+.538*chipped;
  float slope=1.-smoothstep(.43,.977,architecturalNormal.y);
  float oldBed=1.-smoothstep(-.028,.094,highLine);
  float capillary=1.-smoothstep(-.063,.166+irregular.a*.179,waterLine);
  float mossEdge=1.-smoothstep(.016,.287,abs(highLine+.15));
  float mineralLine=1.-smoothstep(.017,.047,abs(highLine-.015));
  mineralLine+=.54*(1.-smoothstep(.012,.036,abs(highLine+.347)));
  float residue=smoothstep(.248,.682,dirt+.184*detail.b);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.716,.766,.673),oldBed);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.224,.422,.216),slope*mossEdge*residue);
  diffuseColor.rgb+=vec3(.139,.123,.085)*min(1.,mineralLine)*slope*residue;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.396,.441,.511),capillary);
  // Little pockets of standing water remain among the clods of mud.
  float trapped=oldBed*smoothstep(.783,.963,architecturalNormal.y)
    *smoothstep(.458,.571,.52*irregular.g+.266*irregular.a+.214*detail.b);
  float saturated=max(trapped,capillary);
  roughnessFactor=mix(roughnessFactor,.18+.094*detail.g,oldBed*.337);
  roughnessFactor=mix(roughnessFactor,.101+.067*detail.g,saturated);
  vec3 basinNormal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
  normal=normalize(mix(normal,basinNormal,.893*trapped));
`
