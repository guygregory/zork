import{$n as re,A as tn,B as nn,Bt as sn,C as i,Ct as a,Dt as o,E as s,G as c,Gn as l,Gt as u,H as d,Ht as f,I as p,In as m,It as h,J as g,K as _,Kn as v,M as y,Mn as b,Nn as x,Pn as S,Qn as C,R as w,Rt as T,Sr as E,St as D,T as O,Tr as k,Un as A,V,Vt as M,X,Z,ar as F,br as I,bt as L,c as R,d as z,er as ee,f as B,fr as te,ft as j,g as H,gr as ne,ir as e,it,jt as ae,k as oe,kt as U,l as W,m as se,nr,o as le,p as ue,pt as de,qn as et,rr,sr,st,tr,ur,wt as ot,xr as G,xt as rt,zt as ct}from"./three-core-D4OFrilJ.js";import{t as lt}from"./webgl-djesRvsQ.js";import{i as ut,l as dt,n as en,o as t,s as n,u as rn}from"./geometry-Bd2IzyZL.js";var an=new WeakMap,on={slate:[6840411,9012344,3747369,9928548,7627608,5721674],coal:[3485225,2829097,4998977,3813679,8811616,2039330],plaster:[0xb6ac8d,4796716,0xc8c4b0,9267270,8166796,3750197],limestone:[7561544,5523254,0xbdb29d,6771273,6972500,0xa58c6a],brick:[5520174,9454897,0xb0784d,5916482,5654592,9930863]};function r(e,t,n,r=[],i){e.stock&&an.set(e.scene,{floor:n,finish:t,clear:(e,t)=>{if(i&&!i(e,t))return!1;for(let n of r){let r=e-n.x,i=t-n.z;if(`r`in n){if(r*r+i*i<(n.r+.058)**2)return!1}else{let e=Math.cos(n.angle??0),t=Math.sin(n.angle??0);if(Math.abs(e*r-t*i)<n.width*.5+.058&&Math.abs(t*r+e*i)<n.length*.5+.058)return!1}}return!0},anchors:[]})}function cn(e,t,n,r){r>.054&&an.get(e.scene)?.anchors.push({x:t,z:n,w:r})}var ln=14,K=1024,un=new WeakMap;function dn(e,t,n,r,i){let a=K/ln,o=a*t+K*.5-.5,s=a*n+K*.5-.5,c=Math.max(1.11,r*a),l=1/(c*c);for(let t=Math.max(0,Math.ceil(s-c));t<=Math.min(1023,s+c);t++){let n=(t-s)**2;for(let r=Math.max(0,Math.ceil(o-c));r<=Math.min(1023,o+c);r++){let a=1-((r-o)**2+n)*l;if(a<=0)continue;let s=t*K+r;e[s]+=(255-e[s])*i*a*a}}}function er(e){let t=an.get(e.scene);if(!t||!t.anchors.length||!e.stock)return;an.delete(e.scene);let n=e.stock.keep(`stone-chip`,()=>{let n=function(){let e=[[-.5,.19,-.084],[-.294,.452,.391],[.316,.385,.438],[.487,.12,-.173],[-.046,.256,-.473]],t=[.193,.974,.164],n=[-.12,-.511,0],r=[],i=[];for(let a=0;a<e.length;a++){let o=e[a],s=e[(a+1)%e.length];for(let e of[o,s,t,o,n,s]){r.push(...e);let t=L.clamp(.37+e[1]*.926,.101,1.06);i.push(t,t,t)}}let a=new W;return a.setAttribute(`position`,new w(r,3)),a.setAttribute(`color`,new w(i,3)),a.computeVertexNormals(),a}();return un.set(n,function(e,t){let n=()=>(t=Math.imul(1664525,t)+0x3c6ef35f>>>0)/4294967296,r=on[e.finish].map(e=>new H(e)),i=new Uint8Array(K*K),a=new Map,o=0;for(let{x:t,z:s,w:c}of e.anchors){let l=n()*Math.PI*2,u=Math.floor(n()*r.length);dn(i,t,s,Math.min(.319,.819*c),.621);let d=6+Math.floor((.61+n())*c*182);for(let f=0;f<d;f++){let d=c*(.338+1.654*n()**2+.57*n()),f=l+(n()<.63?n()*6.283:(n()-.5)*.47),p=t+d*Math.cos(f),m=s+d*Math.sin(f);if(Math.abs(p)>6.787||Math.abs(m)>6.787||!e.clear(p,m))continue;let h=.0042+(.013+.144*c)*n()**3.114*(1.18-.269*d/c),g=h*(.26+.76*n()),_=g*(.117+.546*n()),v=n()*6.283,y=n()<.67?u:Math.floor(n()*r.length),b=Math.floor(p*1.41)+Math.floor(m*1.41)*32,x=a.get(b)??[];x.push([p,m,h,g,_,v,y]),a.set(b,x),o++,dn(i,p,m,h*.879+.005,.29+.42*Math.min(1,h*32))}}let s=new Float32Array(o*16),c=new Float32Array(o*3),l=new Float32Array(o),u=[],d=new H,f=new G,p=0;for(let t of a.values()){t.sort((e,t)=>t[2]-e[2]);let i=new le,a=p;for(let[a,o,u,m,h,g,_]of t){let t=Math.cos(g),v=Math.sin(g),y=16*p;s[y]=u*t,s[y+2]=-u*v,s[y+5]=h,s[y+8]=m*v,s[y+10]=m*t,s[y+12]=a,s[y+13]=e.floor,s[y+14]=o,s[y+15]=1,d.copy(r[_]).multiplyScalar(.46+.841*n()).toArray(c,3*p),l[p++]=u,i.expandByPoint(f.set(a,e.floor,o))}u.push({box:i.expandByScalar(l[a]*.94),start:a,end:p})}return{tiles:u,matrix:s,tints:c,width:l,contact:i}}(t,e.lightField.room*1103+8741)),n}),{width:r,tiles:i,matrix:a,tints:o,contact:s}=un.get(n);if(!r.length)return;let c=e.stock.keep(`stone-chip-contact`,()=>{let e=new O(s,K,K,S);return e.minFilter=de,e.magFilter=j,e.generateMipmaps=e.needsUpdate=!0,e});e.scene.userData.contact=c;let l=new U({vertexColors:!0,roughness:t.finish===`coal`?.464:.741}),u=new Z(n,l,r.length);u.name=`Stone chips`,u.userData.noBake=u.userData.skipMirror=!0,u.instanceColor=new X(new Float32Array(r.length*3),3);let f=u.instanceMatrix.setUsage(y),p=u.instanceColor.setUsage(y);u.count=0,u.frustumCulled=!1,u.receiveShadow=!0,u.raycast=()=>{},e.scene.add(u);let m=new d,h=new D,g=new Int32Array(i.length).fill(-1),_=new G;return e.scene.userData.flakes=r.length,(e,t)=>{e.updateMatrixWorld(),m.setFromProjectionMatrix(h.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse));let n=e.matrixWorldInverse.elements,s=2.15/Math.max(1,t*e.projectionMatrix.elements[5]),c=!1;for(let t=0;t<i.length;t++){let{box:a,start:o,end:l}=i[t],u=o;if(m.intersectsBox(a)){_.set(n[2]>0?a.max.x:a.min.x,n[6]>0?a.max.y:a.min.y,n[10]>0?a.max.z:a.min.z);let t=-_.applyMatrix4(e.matrixWorldInverse).z*s;for(;u<l&&r[u]>=t;)u++}g[t]!==u&&(g[t]=u,c=!0)}if(!c)return;let l=0;for(let e=0;e<i.length;e++){let{start:t}=i[e],n=g[e];t!==n&&(f.array.set(a.subarray(t*16,n*16),l*16),p.array.set(o.subarray(t*3,n*3),l*3),l+=n-t)}u.count=l;for(let e of[f,p])e.clearUpdateRanges(),l>0&&(e.addUpdateRange(0,l*e.itemSize),e.needsUpdate=!0)}}var ie=`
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
`,ce=[`IRON,BRIDGES,OF|STONE,THE|WOOD|TURNER,PIERS,ON|ARCHES,LOADS,THE|OLD DAM,GRANITE,MILLS,THE|MASON,SAWS|& ADZES,TIMBER,MINES,NEW|ALLOYS,BY|STEAM,MAKING|GLASS,COMBS|& GEARS`,`ATLAS,THE|WHITE|CLIFFS,ARAGAIN,TRAVELS,IN|CANYONS,LOST|ROADS,THE|NORTH|WOODS,FLATHEAD|LAKE,THE|GREAT|SEA,FORDS,SURVEY,CHARTS,EAST|OF HERE,THE|LOW|PASSES,MAPS,VALLEYS,PORTS,THE|DARK|CONTINENT,ISLES`,`OF|FLASH|FLOODS,DIKES,WATER,CURRENTS,EDDY|& FLOW,LOCKS,THE|DEEP|CHANNEL,FOG,TIDES,SOUNDINGS,BUOYS,ESTUARIES,ON|RAIN,GLACIERS,RIVERS,WELLS,SALT,THE|HIDDEN|STREAM`,`DAWN,THE|NIGHT|SKY,ECLIPSES,PLANETS,SKY|CHARTS,THE|SUN,REVOLU-|TIONS,NORTH|STAR,ORBIT,COMETS,WINTER,SUMMER,MORNING|STARS,ZENITH,THE|MOON,AZURE,HOURS,SHADOW,HEAT,OF|LIGHT,THE|SPHERE`,`FLORA,OAK|& ASH,MOSS,THE|BEECH,ALPINE|BLOOMS,FERNS,APPLE|TREES,HERBS|& ROOTS,HEDGES,INDOOR|PLANTS,THE|MEADOW,WILD|ROSES,SEEDS,A|GARDEN|YEAR,VINES,IN|SPRING,LEAVES,WOODLAND|FUNGI`,`THE|STAG,BATS,HOUNDS,OF|BIRDS,CROWS,WINGS,PLUMAGE,THE|CANARY,BEES,THE|NEST,INSECTS,SONG,OWLS,THE|HUNT,HAWKS,OF|HORSES,GAME,FOREST|KIND,DEEP|FISH`,`THE|OLD|EMPIRE,THE|NEW|EMPIRE,THE|LAST|KING,FLATHEAD|DYNASTY,SEALS,ACTS,RECORDS,THE|HALLS,TREASURY,LOST|CITIES,LIFE|AT|COURT,LAW,G.U.E.,DECREES,HERALDS,ARMOUR`,`BALLADS,SONNETS,SONGS|OF|DUSK,LYRICS,FOUR|CANTOS,SONGS|OF|DAWN,THE|TOWER,ODES,RIDDLES,POEMS,TALES,THE|THIEF,VERSE,EPICS,PLAYS,THE|STAGE,MASQUES,THE|BARD,HYMNS,MUSIC`,`LETTERS,THE|POST,ON|INK,PAPER,TYPE,THE|PRINTER,ON|BINDING,SPINES,THE|PEN,WORDS,NAMES,SPEECH,SCRIPTS,SIGNS`,`RECIPES,THE|GOOD|TABLE,DRIED|FRUIT,CAKES,THE|ETIQUETTE|OF TEA,GRAINS,SPRING|SALADS,THE|KITCHEN,STEWS,SOUP,THE|LARDER,PIES,OF|SUGAR,TEA,THE|BAKER,BREAD,OLIVES,HONEY,THE|CELLAR,WINES,AT|DINNER,SPICES`,`THE|CLOCK,WHISTLES,THE|CABINET,LAMPS,THE|GOBLET,DIAMONDS,THE|JADE|SEAL,CRYSTAL,RARE|METALS,GEMS,PEARLS,WOOD|& IVORY,STONE|FIGURES,SWORDS,THE|RUG,LEATHER,THE|KEY,RELICS`,`LEGENDS,OF|TROLLS,THE|CYCLOPS,ODYSSEUS,TALL|TALES,THE|WOODEN|HOUSE,UNSEEN|THINGS,BENEATH|THE|BARROW,WHISPERS,THE|OLD|MIRROR,A|LITTLE|MAGIC,MAZES,THE|WISH,THE|FATES,DREAMS,THE|SILENT|GROVE,SECRETS,MYTHS,THE|END`].map(e=>e.split(`,`)),tt=[0xb77949,0xac5641,0xbd4432,5399929,0xebaa62,5404003,0xc58545];function ir(e){let t=e<0?75:269,n=()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0)/4294967296,r=e<0?0:ce.slice(0,6).flat().length,i=[];for(let e=0;e<6;e++){let t=-.991;for(;t<.889;){let a=Math.min(1.002-t,n()*.083+.045),o=.232+n()*.144,s=n()<.074,c=t+a*.5,l=.018+n()*.051,u=s&&t+a+.099<1?-.24:0,d=.187+e*.445+Math.abs(Math.sin(u))*a*.5,f=tt[Math.floor(n()*tt.length)],p=Math.floor(n()*32),m=r+i.length,h=.147-Math.min(.032,a*.366);i.push({x:c,y:d,z:l,width:a,height:o,roll:u,die:p,tint:f,end:h,tier:e,label:m}),t+=a+.007+(s?.134:0)}}return i}var ar=ce.flat(),or=128,nt=448,cr=12,lr=16,at=96,dr=112,ei=nt+Math.ceil(ar.length/lr)*dr,ti=[[.12,.48,.756,.873],[.089,.217,.743,.896],[.157,.386,.786],[.11,.464,.806,.903]];function ni(){let e=document.createElement(`canvas`);e.width=1536,e.height=ei;let t=e.getContext(`2d`),n=`#ff0000`,r=`#0000ff`;t.fillStyle=`black`,t.fillRect(0,0,e.width,e.height);for(let e=0;e<cr;e++){t.save(),t.translate(or*(e%cr+.5),nt*Math.floor(e/cr)+14);let i=e%4,a=(e,n,r)=>{t.fillStyle=r,t.fillRect(-53,e-n*.5,106,n)};for(let e of ti[i]){let t=(1-e)*420;if(a(t,17,r),a(t,12,`black`),i===1&&a(t,6,n),i!==2)for(let e of[-1,1])a(t+4*e,1.9,n)}if(!(e&4)){t.fillStyle=`#00ff00`,t.fillRect(-54,117,108,86);for(let e of[-1,1])a(160+e*40,2,n)}if(t.fillStyle=n,t.lineWidth=2,t.strokeStyle=i===1?r:n,t.save(),t.translate(0,i===2?296:282),e===2||e===5||e===8){let n=e===2?5:e===5?8:4;for(let e=0;e<n;e++)t.rotate(2*Math.PI/n),t.beginPath(),t.ellipse(0,-17,7,15,0,0,Math.PI*2),t.stroke()}else if(e===0||e===7)t.rotate(Math.PI/4),t.strokeRect(-18,-18,36,36),t.fillRect(-8,-8,16,16);else if(e===4||e===11)for(let e of[-1,1])for(let n=0;n<3;n++)t.beginPath(),t.moveTo(0,n*11),t.lineTo(e*24,n*11-22),t.stroke();else if(e&1)for(let e of[-1,1]){t.save(),t.scale(e,1),t.beginPath(),t.moveTo(-6,32),t.quadraticCurveTo(28,9,17,-17),t.stroke();for(let e=0;e<5;e++)t.beginPath(),t.ellipse(15-e*e*.72,18-7*e,3.6,9,-.69,0,Math.PI*2),t.fill();t.restore()}else{for(let e=0;e<8;e++)t.rotate(Math.PI/4),t.beginPath(),t.moveTo(-4,0),t.lineTo(0,e%2?31:22),t.lineTo(4,0),t.stroke();t.beginPath(),t.arc(0,0,14,0,Math.PI*2),t.stroke()}if(t.restore(),e&8)for(let e of[26,389])for(let n=-3;n<=3;n++)t.beginPath(),t.arc(n*12,e,2.45,0,2*Math.PI),t.fill();t.restore()}t.fillStyle=n,t.textAlign=`center`,t.textBaseline=`middle`,ar.forEach((e,n)=>{let r=e.split(`|`),i=(n%lr+.5)*at,a=nt+(Math.floor(n/lr)+.5)*dr;t.font=`bold `+(r.length===1?28:23)+`px Georgia, serif`,r.forEach((e,n)=>t.fillText(e,i,a+(n-(r.length-1)*.5)*23,70))});let i=new B(e);return i.anisotropy=4,i}function ri(e){let t=[],n=[],r=[],i=[],a=[],o=[];for(let s of e){let e=s.die,c=Math.cos(s.roll),l=Math.sin(s.roll),u=e*.477%1,d=e*.243%1,f=ti[e%ti.length],p=new H(s.tint),m=s.width*.5,h=.147-s.end,g=s.end;function _(o,f,m,h,g,_,v,y){t.push(s.x+c*o-l*f,s.y+l*o+c*f,s.z+m);let b=Math.hypot(h,g,_);return n.push((c*h-l*g)/b,(l*h+c*g)/b,_/b),r.push(u+v*(s.width+.049)*1.88,d+f*1.88),i.push((e%cr+(8+112*v)/or)/cr,1-(14+420*(1-f/s.height))/ei,(s.label%lr+.5+.94*(v-.5))/lr,1-(nt+(Math.floor(s.label/lr)+.5)*dr)/ei),a.push(p.r*y,p.g*y,p.b*y),t.length/3-1}let v=[[0,-.0023,1.1,.63],[.002,.001,.37,1.2],[.006,0,-.12,1]];for(let e of f){let t=s.height*e;v.push([t-.007,0,0,.71],[t-.003,.0029,.72,1],[t+.003,.0029,-.72,1],[t+.007,0,0,.71])}v.push([s.height-.006,0,.12,1],[s.height-.002,.001,-.37,1.2],[s.height,-.0023,-1.1,.63]);for(let[e,t,n,r]of v){let i=e===0||e===s.height,a=i?_(0,e,g,0,e===0?-1:1,0,.5,1):-1;for(let a=0;a<=8;a++){let s=a/8,c=Math.PI*(s-.5),l=Math.sin(c),u=Math.cos(c),d=l*h,f=u*m,p=_(m*l,e,g+(h+t)*u,d,-f*n,f,s,r);if(a>0&&e>0){let e=p-9-!!i;o.push(e-1,e,p,p,p-1,e-1)}}if(i)for(let t=1;t<=8;t++){let n=a+t;o.push(a,e===0?n+1:n,e===0?n:n+1)}}}let s=new W;return s.setAttribute(`position`,new w(t,3)),s.setAttribute(`normal`,new w(n,3)),s.setAttribute(`uv`,new w(r,2)),s.setAttribute(`tooling`,new w(i,4)),s.setAttribute(`color`,new w(a,3)),s.setIndex(o),s}var ii=`
  #include <metalnessmap_fragment>
  vec3 printMask=texture2D(goldLeaf,pressUV.xy).rgb;
  float offset=clamp((1.-pressUV.y)*${ei}.0-174.,-46.,46.);
  vec2 lettering=vec2(pressUV.z,pressUV.w-offset/${ei}.0);
  printMask.r=max(printMask.r,texture2D(goldLeaf,lettering).r);
  // Small breaks in the leaf follow the pores in the actual leather.
  float intact=smoothstep(.066,.212,texture2D(map,vMapUv).g);
  float gilt=printMask.r*(.42+.54*intact);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.104,.019,.009),.76*printMask.g);
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.52*printMask.b),vec3(.963,.575,.211),gilt);
  metalnessFactor=mix(.018,.59,gilt);
  roughnessFactor=mix(roughnessFactor,.367,gilt);
`;function ai(e){let t=Math.atan2(Math.sin(e),Math.cos(e));return(1-L.smootherstep(Math.abs(t),1.922,Math.PI))*L.clamp(t,-1.52,1.52)}function oi(e,t){let n=(e+2.79)%8.783,r=Math.min(Math.abs(n-1.52),Math.abs(n-5.19),Math.abs(n-5.576));return L.smootherstep(r,.011,t?.176:.111)}var si=`
  // Trace through the curved front surface to the iris. The dark pupil
  // and iris lie behind the specular catch light on the cornea.
  vec3 dome=normalize(onGlobe);
  vec3 throughLens=refract(normalize(onGlobe-inGlobe),dome,1./1.376);
  vec2 disk=onGlobe.xy+throughLens.xy*max(0.,(dome.z-.779)/max(.297,-throughLens.z));
  float rho=length(disk);
  float footprint=clamp(length(fwidth(disk)),.001,.194);
  float theta=atan(disk.y,disk.x+1.e-6);
  float spoke=theta+.047*sin(theta*13.+rho*4.)+.021*sin(theta*31.-rho*6.);
  float focus=1.-smoothstep(.021,.17,footprint);
  float fibres=.57+.12*sin(17.*spoke+9.*rho);
  fibres+=focus*(.191*sin(49.*spoke+rho*14.)+.123*sin(91.*spoke)+.081*sin(166.*spoke));
  float ring=.327+.014*sin(7.*theta)+.011*cos(19.*theta);
  float rim=1.-smoothstep(.439,.562,rho-.011*fibres);
  float rift=smoothstep(.0,.064+footprint,abs(rho-ring));
  float band=.3+.7*rift;
  // The pupil responds to the portable light as the player approaches.
  float stopRadius=.208+.108*smoothstep(.813,6.,length(vViewPosition));
  float opening=smoothstep(stopRadius-.5*footprint,stopRadius+.5*footprint,
    length(disk*vec2(1.052,.926)));
  float veins=abs(sin(16.*theta+1.8*sin(21.*rho+theta*4.)+.495*sin(49.*rho-theta*7.)));
  vec3 sclera=mix(vec3(.428,.268,.151),vec3(.162,.038,.023),
    smoothstep(.59,.947,rho)+.29*focus*(1.-smoothstep(.017,.133,veins)));
  #ifdef HUMAN_EYE
    sclera=mix(vec3(.596,.538,.447),vec3(.21,.079,.056),
      smoothstep(.515,.966,rho)+.16*focus*(1.-smoothstep(.017,.091,veins)));
  #endif
  float iris=1.-smoothstep(.543-footprint,.579+footprint,rho);
  float pigment=fibres*band*rim*opening;
  vec3 amber=diffuseColor.rgb*mix(vec3(1.24,1.5,1.26),vec3(.67,.498,.411),rho);
  #ifdef HUMAN_EYE
    amber=diffuseColor.rgb*(.923+.37*fibres)+vec3(.087,.049,.012)*(1.-smoothstep(.179,.435,rho));
  #else
    amber+=vec3(.164,.079,.016)*(1.-smoothstep(.181,.398,rho));
  #endif
  vec3 colour=mix(sclera,vec3(.006,.004,.003)+amber*pigment,iris);
  float shade=1.-.833*smoothstep(.143,.878,dome.y);
  diffuseColor.rgb=colour*shade;
  #ifndef HUMAN_EYE
    totalEmissiveRadiance+=amber*(.193*pigment*shade);
  #endif
  roughnessFactor=.218+.105*smoothstep(.37,.79,rho);
`;function ci(e){let t=e.customProgramCacheKey(),n=e.onBeforeCompile,r=e.userData.cornea===`human`;e.customProgramCacheKey=()=>t+(r?`:corneaHuman`:`:cornea`),e.onBeforeCompile=function(e,t){n.call(this,e,t),r&&(e.fragmentShader=`#define HUMAN_EYE
`+e.fragmentShader);let i=`varying vec3 onGlobe,inGlobe;
`;e.vertexShader=i+e.vertexShader.replace(`#include <begin_vertex>`,`
      #include <begin_vertex>
      onGlobe=position;
      inGlobe=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    `),e.fragmentShader=i+e.fragmentShader.replace(`#include <normal_fragment_begin>`,si+`
#include <normal_fragment_begin>`)}}function li(e,t,n,r,i,a,o,s=!1,c=!1){let l=e.group(t,n,r,i);l.scale.set(a,a*(c?.854:.91),a),c&&(l.rotation.z=Math.sign(n)*.144),l.userData.movable=!0;let u=e.mat(o).clone();u.userData.cornea=c?`human`:`beast`,u.roughness=.24,ci(u);let d=e.mesh(l,new re(1,32,24),u,0,0,0,1,1,1);d.userData.movable=!0;let f=e.mat(t.userData.tone).clone();f.vertexColors=!0;let p=[1,-1].map(t=>{let n=e.mesh(l,function(e){let t=[],n=[],r=[],i=[[-.017,1.011,.116],[.019,1.048,.161],[.065,1.069,.756],[.111,1.076,1.006],[.183,1.068,.824],[.211,1.049,.369],[.242,1.066,.628],[.346,1.093,.893],[.481,1.096,1.07],[.671,1.082,.912],[.831,1.062,.664],[1.071,1.039,.729],[1.294,1.029,.682],[1.521,1.026,.513],[1.813,1.01,.445]];for(let a=0;a<i.length;a++){let[o,s,c]=i[a];for(let i=0;i<=28;i++){let l=(i/28-.5)*3.122,u=Math.cos(l),d=Math.sin(l),f=e*o-.134*u,p=s*u;if(t.push(1.024*d,p*Math.sin(f),p*Math.cos(f)),n.push(c,c*.914,c*.867),!i||!a)continue;let m=a*29+i,h=m-28-1;e>0?r.push(h-1,h,m,m,m-1,h-1):r.push(h-1,m,h,m,h-1,m-1)}}let a=new W;return a.setAttribute(`position`,new w(t,3)),a.setAttribute(`color`,new w(n,3)),a.setIndex(r),a.computeVertexNormals(),a}(t),f,0,0,0,1,1,1);return n.userData.movable=!0,n}),m=(e,n,r)=>{s&&(e*=t.userData.awake??0),d.rotation.set(r,n,0,`YXZ`),p[0].rotation.x=-e*((c?.519:.855)-.244*r),p[1].rotation.x=e*((c?.314:.523)+.133*r)};(t.userData.eyes??=[]).push(m),m(1,0,0)}var ui=`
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
`,di=1.7,ea=1.78,ta=`
  float lanternRange(float d){
    float spread=(.424+.66*d*d)*(1.-smoothstep(.65,1.45,d));
    return sqrt(d*d+spread);
  }
`,na=ta+lt.lights_pars_begin.replaceAll(`normalize( lVector )`,`lVector/max(length(lVector),1.e-6)`).replace(`getDistanceAttenuation( lightDistance, pointLight.distance`,`getDistanceAttenuation( pointLight.decay==${di}?lanternRange(lightDistance):lightDistance, pointLight.distance`).replace(`getDistanceAttenuation( lightDistance, spotLight.distance`,`getDistanceAttenuation( spotLight.decay==${ea}?lanternRange(lightDistance):lightDistance, spotLight.distance`),ra=4;function ia(e,t,n,r){let i=e*.123;return{u:t+i*Math.cos(r)-.226*Math.sin(r),v:n-i*Math.sin(r)-.226*Math.cos(r)}}var aa=class{waves;schedule;cursor=0;previous;constructor(e=[],t=Math.random){this.waves=new Float32Array((ra+e.length)*4),this.previous=new Float64Array(e.length).fill(NaN),this.schedule=e.map(([e,n,r],i)=>{let a=Math.sqrt(n/4.905);return this.waves.set([e,r,-a,1],(ra+i)*4),{height:n,fall:a,cycle:a+1.23+t()*3.106,offset:t()*4}})}rain(e,t){let{height:n,fall:r,cycle:i,offset:a}=this.schedule[e],o=(t+a)%i,s=t-this.previous[e];this.previous[e]=t;let c=o-r,l=s>0&&s<=.14&&c>=0&&c<s;this.waves[4*(e+ra)+2]=c;let u=Math.max(0,1-(i-o)/.784);return{y:Math.max(0,n-4.905*o*o),speed:9.81*o,growth:u,age:c,hit:l}}walk(e,t,n,r,i,a,o){let s=this.waves;for(let t=0;t<16;t+=4)s[t+2]+=e,(o||s[t+2]>1.23)&&(s[t+3]=0);if(t===0)return;let{u:c,v:l}=ia(t,n,r,i);o||(s.set([c,l,0,a?-1.35:-1],this.cursor),this.cursor=(this.cursor+4)%16);let u=1/0;for(let e=16;e<s.length;e+=4)u=Math.min(u,Math.hypot(c-s[e],l-s[e+1]));return{u:c,v:l,nearest:u}}},oa=`
  uniform vec4 impacts[IMPACTS];
  vec2 capillarySlope(vec2 p,float noise,out float pool){
    vec2 pixel=fwidth(p);
    vec2 slope=vec2(0.);
    pool=0.;
    for(int j=0;j<IMPACTS;j++){
      vec4 site=impacts[j];
      if(site.w==0.)continue;
      vec2 delta=p-site.xy;
      float d2=dot(delta,delta);
      if(d2>.57)continue;
      float r=sqrt(max(d2,.000001));
      bool drip=site.w>0.;
      if(drip)pool=max(pool,1.-smoothstep(.23,.425,r+.213*noise));
      float age=site.z;
      if(age<0.||age>1.23)continue;
      vec2 dir=delta/r;
      float scale=drip?1.:1.73;
      float front=r/scale-(.023+.331*sqrt(age));
      float band=smoothstep(-.184,-.024,front)*(1.-smoothstep(.0,.037,front));
      float pixelSize=dot(abs(dir),pixel)/scale;
      float filterWeight=1.-smoothstep(.015,.052,pixelSize);
      float impulse=.165*abs(site.w)*exp(-1.72*age)*band;
      impulse*=smoothstep(.0,.037,r)*(1.-smoothstep(.743,1.23,age));
      float train=cos(front*(101.+142.*front));
      slope+=dir*(impulse*train*filterWeight);
    }
    return slope;
  }
`,sa=`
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
`;function ca(e,t=!0){return e.userData.enamel=t?1:2,e}var la=`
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
`;function ua(e,t,n,r,i=!1){let a=e===`outside`,o=new U({color:a?8493479:0xc1dbdf,roughness:a?.174:.211,metalness:a?.245:.091,transparent:!0,opacity:a?.136:.069,depthWrite:!1,side:a?2:0,forceSinglePass:!0});o.userData.pane=new E(t-(a?.161:.09),n*.5-(a?.084:.065),t*.25,r);let s=a?.0155:n*.01-.005;return o.userData.reveal=new G(a?.0445:.06,s,i?.075:s),o}var da=`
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
`;function eo(e,t,n,r,i=!1){let a=r|0,o=()=>(a=Math.imul(a,1664525)+0x3c6ef35f>>>0)/4294967296,s=[],c=[],l=[],u=[],d=(e,t,n,r,i,a)=>(s.push(e,t,n),c.push(r,i),l.push(a,a**1.08,a**1.16),s.length/3-1),f=Math.max(6,Math.ceil(t/.224)),p=Array.from({length:4},()=>({u:.28+o(),v:o(),grain:1.35+.53*o(),fissure:.317+o()*.366,half:o()<.5,tip:.29+.412*o(),knot:o(),tone:.83+o()*.33})),m=Array.from({length:4},()=>.0076+.008*o()),h=.93+o()*.21,g=Array.from({length:36},()=>i?.016+o()*.107:4e-4+o()*.004);for(let a=0;a<=f;a++){let c=a/f,l=.987+.023*Math.sin(.37*r+c*3.1),_=.5*e*l,v=.5*n*(.994+o()*.008);for(let e=0;e<4;e++){let n=p[e],r=e%2==0?_:v,l=e%2==0?v:_,u=(2*(n.fissure+.011*Math.sin(7.6*c+e*.47)+.007*o())-1)*r,y=Math.max(0,1-(n.half?1-c:c)/n.tip),b=.0016+.0047*y,x=Math.min(r+u-b-.013,m[e]+.009*o()+(o()<.093?.014:0)),S=Math.min(r-u-b-.013,m[(e+1)%4]+.009*o()),C=[x-r,x+.006-r,u-b-.005,u-b,u,u+b,u+b+.005,r-S-.006,r-S];for(let u=0;u<9;u++){let p=u===0||u===8,m=u===4,_=Math.min(g[e*9+u],.677*t/f),v=(c-.5)*t-(a===f?_:0),b=m?y*.017:0,x=l-(p?.0034:6e-4)*o()-b,S=C[u]*x/l,w=s.length-108,T=a===f?s[w]:[S,x,-S,-x][e],E=a===f?s[w+2]:[-x,S,x,-S][e],D=n.tone*h*(.913+.139*o());p&&(D*=1.167),m&&(D*=1-.863*y),a&&a!==f||(D*=.832),i&&(D*=.863+.32*c**6);let O=Math.exp(-((c-n.knot)**2)*156)*.013;d(T,v,E,n.u+(r+S)/.788+O,n.v+v/n.grain,D)}}if(a)for(let e=0;e<36;e++){let t=(a-1)*36+e,n=(a-1)*36+(e+1)%36;u.push(t,t+36,n+36,t,n+36,n)}}for(let e of[-1,1]){let n=e===1?f*36:0,r=-3+(o()-.5)*.158,a=.5+(o()-.5)*.158,c=d(0,e*.5*t-(e===1?i?.057:.002:0),0,r,a,.89*h);for(let e=0;e<36;e++){let t=3*(n+e),i=s[t],c=s[t+2];d(i,s[t+1],c,r+i,a+c,.71+o()*.29)}for(let t=0;t<36;t++){let n=c+1+t,r=c+1+(t+1)%36;e===1?u.push(c,r,n):u.push(c,n,r)}}let _=new W;return _.setAttribute(`position`,new w(s,3)),_.setAttribute(`color`,new w(l,3)),_.setAttribute(`uv`,new w(c,2)),_.setIndex(u),_.computeVertexNormals(),_}function to(e,t,n,r,i,a,o,s,c,l=!1){let u=e.mat(0xeab987,`rough_wood`);return u.userData.wear=!0,u.userData.sawn=!0,u.vertexColors=!0,u.normalScale.setScalar(.911),e.mesh(t,eo(a,o,s,c,l),u,n,r,i,1,1,1)}function no(e,t,n,r){let i=n-e,a=r-t;return{x:(e+n)*.5,y:(t+r)*.5,length:Math.hypot(i,a),angle:Math.atan2(-i,a),pinX:e+i*.674,pinY:t+a*.674}}var ro=`
  if(vMapUv.x<.0){
    vec2 cut=vMapUv+vec2(3.,-.5);
    vec4 scan=texture2D(scaleNoise,cut*1.246);
    float radius=length(cut*vec2(1.12,.848))+.011*(scan.b-.5)+.001*(scan.g-.5);
    float phase=154.3*radius+.41*sin(46.*radius)+scan.b;
    float contrast=1.-smoothstep(.13,.627,fwidth(phase));
    float year=fract(phase);
    float stripe=1.-smoothstep(.017,.195,abs(year-.239));
    diffuseColor.rgb*=vec3(1.27,1.173,1.068)*(1.-contrast*(.428*stripe-.058));
    roughnessFactor=clamp(roughnessFactor+contrast*stripe*.14,.44,1.);
  }
`,io=`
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
`,ao=`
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
`,q=512,oo=1024,so=128,co=8,lo=so/16,uo=(e,t)=>(q*t+e)*4,J=e=>Math.round(255*Math.min(1,Math.max(0,e)));function Y(e,t,n){let r=Math.min(1,Math.max(0,(e-t)/(n-t)));return r*r*(3-2*r)}var es,ts=class{texture;data;marks=new Map;cursor=0;constructor(){this.data=(es??=function(){let e=new Float32Array(256*q),t=new Uint8Array(q*q*4),n=278,r=()=>((n=Math.imul(n,1664525)+0x3c6ef35f|0)>>>0)/4294967296-.5;for(let t=1;t<511;t++)for(let n=1;n<255;n++){let i=(t+.5-256)/oo,a=(n+.5-128)/oo;if(Math.abs(a)>.112||Math.abs(i)>.197)continue;let o=Y(i,.012,.109),s=Y(-a,-.011,.036),c=Y(i,-.089,-.018)*(1-Y(i,-.018,.048)),l=a+.01*o-.003*c,u=.049+.012*Y(i,-.041,.069)-c*(.005+.013*s),d=i>.077?(i-.077)/.079:i<-.104?(i+.104)/.048:0,f=(Math.hypot(l/u,d)-1)*u,p=.00163*Math.sin(i*234+a*65)+.00121*Math.cos(i*96-a*241)+.0017*r(),m=f+p,h=1-Y(m,-.008,.008),g=1-Y(i,-.054,-.044),_=1-.61*c+.137*g,v=.0054*(1-Y(Math.abs(m-.009),0,.016)),y=1-Y(Math.abs(m+.008),0,.006),b=i>.077?.077+.069*Math.atan2((i-.077)*.78,Math.abs(l)):i<-.104?-.104-.041*Math.atan2(-i-.104,Math.abs(l)):i,x=(1-Y(Math.abs(m+.013),.001,.005))*Y(Math.cos(327*b),.32,.912),S=Y(Math.cos(216*i+83*Math.abs(l)+p*204),-.471,.854)*Y(-m,.011,.019),C=Y(i,.127,.157)*Y(-m,.003,.017),w=.00376*S-.0047*y-.0051*x;e[t*256+n]=v+h*(_*(-.0123+w-.002*C)+.00148*r())}for(let n=0;n<q;n++)for(let r=0;r<256;r++){let i=uo(r,n),a=n*256+r,o=e[a],s=((e[a+2]||0)-(e[a-2]||0))*.25*oo,c=((e[a+512]||0)-(e[a-512]||0))*.25*oo;t[i]=J(.5-s*.34),t[i+1]=J(.5-c*.34),t[i+2]=J(.5-o*20),t[i+3]=J(Y(Math.abs(o),0,.0038))}return t}()).slice();let e=this.texture=new O(this.data,q,q);e.generateMipmaps=!0,e.magFilter=j,e.minFilter=de,e.needsUpdate=!0}press(e,t,n,r,i){if(!r||Math.max(Math.abs(e),Math.abs(t))>=co)return;let a=this.cursor=this.cursor%255+1,o=n-r*(.089+.036*Math.sin(a*31)),s=(i?.992:.814)+.047*Math.sin(a*83.52);this.marks.delete(a),this.marks.set(a,{x:e,z:t});let c=e=>Math.round((.5+e/16)*65535),l=c(e),u=c(t);this.data.set([l>>8,l&255,u>>8,u&255],uo(256+a,0)),this.data.set([J(.5+.5*Math.cos(o)),J(.5+.5*Math.sin(o)),r>0?255:0,J(s)],uo(256+a,1)),this.index()}dig(){for(let[e,{x:t,z:n}]of this.marks)Math.hypot(t+.136,n+.68)<2.204&&this.marks.delete(e);this.index()}index(){let e=this.data;for(let t=0;t<so;t++)e.fill(0,uo(256,t+8),uo(384,t+8));let t=e=>Math.max(0,Math.min(so,Math.floor((e+co)*lo)));for(let[n,{x:r,z:i}]of this.marks)for(let a=t(i-.224);a<=Math.min(127,t(i+.224));a++)for(let i=t(r-.224);i<=Math.min(127,t(r+.224));i++){let t=uo(256+i,8+a);e[t+3]=e[t+2],e[t+2]=e[t+1],e[t+1]=e[t],e[t]=n}this.texture.needsUpdate=!0}},ns=`
  vec2 trackPosition=roomPoint.xz;
  float span=max(length(dFdx(trackPosition)),length(dFdy(trackPosition)));
  float lod=clamp(log2(max(1.,span*1024.)),0.,5.);
  vec2 cellPos=floor((trackPosition+8.)*8.);
  if(max(abs(cellPos.x-63.5),abs(cellPos.y-63.5))<64. && span<.097){
    ivec4 ids=ivec4(texelFetch(trackMap,ivec2(cellPos)+ivec2(256,8),0)*255.+.5);
    vec3 eye=normalize(cameraPosition-roomPoint);
    vec2 runout=eye.xz/max(.38,eye.y);
    float remaining=1.-smoothstep(.032,.097,span);
    for(int j=0;j<4;j++){
      int id=ids[j];
      if(id==0||remaining<.01)break;
      vec4 digits=texelFetch(trackMap,ivec2(256+id,0),0);
      vec2 centre=(digits.xz*256.+digits.yw)*(16./257.)-8.;
      vec2 offset=trackPosition-centre;
      if(dot(offset,offset)>.224*.224)continue;
      vec4 pose=texelFetch(trackMap,ivec2(256+id,1),0);
      vec2 a=normalize(pose.xy*2.-1.);
      mat2 axes=mat2((pose.z*2.-1.)*vec2(a.x,-a.y),-a.yx);
      vec2 q=offset*axes;
      if(abs(q.x)>.111||abs(q.y)>.204)continue;
      vec2 uv=vec2(.25,.5)+q*2.;
      vec4 stamp=textureLod(trackMap,uv,lod);
      float depth=(stamp.b-128./255.)*.05*pose.w;
      vec2 shift=2.*depth*(runout*axes);
      vec2 otherUV=clamp(uv-shift,vec2(.032),vec2(.468,.968));
      stamp=textureLod(trackMap,otherUV,lod);
      float amount=stamp.a*remaining;
      float pressed=clamp(2.15*(stamp.b-128./255.),-.29,1.);
      float hollow=max(0.,pressed)*pose.w;
      vec2 push=axes*(stamp.rg-128./255.)*(1.91*pose.w);
      vec3 macro=mat3(viewMatrix)*architecturalNormal;
      normal=normalize(mix(normal,macro,.47*amount)+mat3(viewMatrix)*vec3(push.x,0.,push.y)*amount);
      diffuseColor.rgb*=1.-amount*(.427*hollow+.21*length(push)+.228*min(pressed,0.));
      roughnessFactor=mix(roughnessFactor,.43+.067*irregular.g,amount*hollow);
      remaining-=amount;
    }
  }
`,rs=`
uniform sampler2D highlights;
vec2 octahedron(vec3 direction){
  vec3 n=direction/max(.00001,dot(abs(direction),vec3(1.)));
  return n.z<0.?(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xy)):n.xy;
}
float firstHit(vec2 center,vec3 direction){
  float d=textureLod(highlights,center+.08*octahedron(direction),0.).a;
  d=max(0.,(255.*d-24.)/231.);
  return 16.*d*d;
}
vec4 reflectedSample(vec2 tile,vec3 point,vec3 ray,float lod){
  vec2 center=(tile+.5)*.2;
  vec2 xz=(tile-2.)*2.28;
  vec3 delta=point-vec3(xz.x,1.714,xz.y);
  float dist2=dot(delta,delta);
  float dist=sqrt(dist2);
  float reach=firstHit(center,delta);
  float margin=.091+.063*dist;
  float visible=1.-smoothstep(.0,margin*1.56,dist-reach);
  // First estimate the direction using a fixed travel distance. Intersect
  // the ray with a sphere whose radius is the recorded depth at that angle.
  float radius=firstHit(center,delta+ray*4.);
  float b=dot(delta,ray);
  float travel=sqrt(max(0.,radius*radius+b*b-dist2))-b;
  float parallax=smoothstep(.05,.59,travel)*(1.-smoothstep(12.,16.,radius));
  vec3 incident=ray+parallax*delta/max(.59,travel);
  vec3 c=textureLod(highlights,center+.08*octahedron(incident),lod).rgb;
  return vec4(c*c*12.,1.)*visible;
}
vec3 nearbyReflection(vec3 point,vec3 ray,float rough,vec3 fallback){
  if(rough>=.69||textureSize(highlights,0).x!=400)return fallback;
  vec2 p=point.xz/2.28+2.;
  float outside=max(abs(p.x-2.),abs(p.y-2.));
  if(outside>=2.92)return fallback;
  vec2 tile=clamp(floor(p),0.,3.);
  vec2 t=smoothstep(vec2(0.),vec2(1.),p-tile);
  float lod=clamp(rough*4.2-.26,0.,3.);
  vec4 lo=mix(reflectedSample(tile,point,ray,lod),
              reflectedSample(tile+vec2(1.,0.),point,ray,lod),t.x);
  vec4 hi=mix(reflectedSample(tile+vec2(0.,1.),point,ray,lod),
              reflectedSample(tile+vec2(1.),point,ray,lod),t.x);
  vec4 light=mix(lo,hi,t.y);
  float blend=smoothstep(.02,.43,light.w)*(1.-smoothstep(.44,.69,rough))*(1.-smoothstep(2.,2.92,outside));
  return mix(fallback,light.rgb/max(.001,light.w),blend);
}
`,N=function(){let e=40812,t=()=>(e=1664525*e+0x3c6ef35f>>>0)/4294967296,n=new Uint8Array(262144),r=e=>e*e*(3-2*e),i=L.lerp,a=[4,8,16,32,64,128].map(e=>{let n=Array.from({length:e*e},t),a=(t,r)=>n[t%e+r%e*e];return(t,n)=>{let o=t*e/256,s=n*e/256,c=Math.floor(o),l=Math.floor(s),u=r(o-c),d=r(s-l);return i(i(a(c,l),a(c+1,l),u),i(a(c,l+1),a(c+1,l+1),u),d)}});for(let e=0;e<256;e++)for(let r=0;r<256;r++){let[i,o,s,c,l,u]=a.map(t=>t(r,e)),d=(e*256+r)*4;n[d]=t()*255,n[d+1]=(u*.19+l*.31+c*.5)*255,n[d+2]=(i*.43+o*.27+s*.14+c*.09+l*.05+u*.02)*255,n[d+3]=(s*.73+u*.27)*255}let o=new O(n,256,256);return o.wrapS=o.wrapT=m,o.minFilter=de,o.magFilter=j,o.generateMipmaps=!0,o.needsUpdate=!0,o}();function is(e){return new I(Math.sin(e*4.7129)*5.436,Math.sin(e*1.26)*5.128)}function as(e,t){let{width:n,data:r}=N.image,i=e*n-.5,a=t*n-.5,o=Math.floor(i),s=Math.floor(a),c=L.lerp,l=(e,t,i)=>r[((t&n-1)*n+(e&n-1))*4+i]/255,u=e=>c(c(l(o,s,e),l(o+1,s,e),i-o),c(l(o,s+1,e),l(o+1,s+1,e),i-o),a-s);return{g:u(1),b:u(2)}}function os(e,t,n){let r=t+e.x,i=n+e.y,a=as(r*.156+.331,i*.156+.676),o=as(r*.633,i*.633),s=a.b*.63+o.b*.27+o.g*.1,c=a.b*.746+o.b*.171+.041*o.g+.042*a.g;return{edge:.3275-.213*(s-.51),pools:c}}function ss(e,t,n){let{edge:r,pools:i}=os(is(e),n.u,n.v);return n.nearest<r||t>.32&&i>.716-.37*t}var cs=`
#define SURFACE_RELIEF
uniform vec2 reliefScale;
struct Facet {
  vec2 uv;
  float depth, level, range;
  vec3 face, gradU, gradV;
};

float recess(vec2 q,float mip){
  return clamp((1.-textureLod(normalMap,q,mip).a)*(255./128.),0.,1.);
}

vec2 reliefRay(Facet tile,vec3 ray,float angle){
  vec2 plane=vec2(dot(ray,tile.gradU),dot(ray,tile.gradV));
  vec2 shift=plane*(tile.range/max(angle,.185));
  // A few tessellated mouldings cross the boundary of a box projection.
  // Suppress the long UV discontinuity there and at grazing angles.
  return shift*min(1.,.021/max(.00001,length(shift)));
}

Facet reliefAt(vec2 q,vec2 u,vec2 v,vec3 eye){
  vec3 x=dFdx(-eye),y=dFdy(-eye);
  vec3 face=cross(x,y);
  float area=length(face);
  face/=max(1.e-12,area);
  float distanceToEye=length(eye);
  vec3 toward=eye/max(.0001,distanceToEye);
  float angle=dot(face,toward);
  float width=max(length(u),length(v));
  float ramp=(1.-smoothstep(3.57,7.55,distanceToEye))*smoothstep(.085,.265,angle);
  ramp*=1.-smoothstep(.007,.017,width);
  Facet tile=Facet(q,reliefScale.y,0.,reliefScale.x*ramp,face,vec3(0.),vec3(0.));
  if(tile.range<.00001||area<1.e-11)return tile;
  // Reciprocal basis of the actual triangle, including non-uniform scale,
  // UV rotation and reflected cameras. No tangent buffer is necessary.
  vec3 i=cross(y,face)/area;
  vec3 j=cross(face,x)/area;
  tile.gradU=i*u.x+j*v.x;
  tile.gradV=i*u.y+j*v.y;
  vec2 dim=vec2(textureSize(normalMap,0));
  tile.level=log2(max(1.,.817*width*max(dim.x,dim.y)));
  vec2 march=-reliefRay(tile,toward,angle);
  vec2 origin=q-march*reliefScale.y;
  // Find the first change of sign. Keep the coarse step count constant so
  // a moving eye cannot toggle between two different sampling patterns.
  float above=0.,air=recess(origin,tile.level);
  float below=1.,rock=0.;
  for(int k=1;k<=9;k++){
    float t=float(k)*(1./9.);
    float gap=recess(origin+t*march,tile.level)-t;
    if(gap<=0.){below=t;rock=-gap;break;}
    above=t;
    air=gap;
  }
  // Interpolate the bracketing slopes. A near-flat floor typically has a
  // near-zero residual on the first trial.
  float depth=mix(above,below,air/max(.000001,air+rock));
  float gap=recess(origin+depth*march,tile.level)-depth;
  float next=gap>0.?mix(depth,below,gap/max(.000001,gap+rock)):
    mix(above,depth,air/max(.000001,air-gap));
  tile.uv=origin+next*march;
  tile.depth=next;
  return tile;
}

// Only the direct sun can be hidden by the lip of a joint here. Skylight,
// lamplight and local reflections keep their own visibility estimates.
float sunOnFacet(Facet tile,vec3 light){
  float angle=dot(tile.face,light);
  if(angle<=.055||tile.range<.00001||tile.depth<.053)return 1.;
  vec2 march=reliefRay(tile,light,angle);
  float shade=0.;
  for(int k=1;k<=5;k++){
    float t=float(k)*.2;
    float stepUp=tile.depth*t*t;
    float hit=recess(tile.uv+march*stepUp,tile.level);
    shade=max(shade,tile.depth-stepUp-hit);
  }
  float grazing=smoothstep(.055,.161,angle);
  return 1.-.754*grazing*smoothstep(.046,.198,shade)*smoothstep(.0001,.002,tile.range);
}
`,ls=`
  vec2 courseX=dFdx(vMapUv),courseY=dFdy(vMapUv);
  Facet joint=reliefAt(vMapUv,courseX,courseY,vViewPosition);
  // Match pigment, tangent slope and roughness at the very same hit.
  // Use the derivatives before tracing, never the discontinuous new UV.
  vec4 sampledDiffuseColor=textureGrad(map,joint.uv,courseX,courseY);
  vec3 surfaceData=textureGrad(normalMap,joint.uv,courseX,courseY).rgb;
  diffuseColor*=sampledDiffuseColor;
`,us={blue_floor_tiles_01:[39,128,186,8],brick_moss_001:[101,192,211,24],brick_wall_005:[25,125,211,20],brown_mud_rocks_01:[34,128,188,36],castle_brick_01:[79,192,222,31],castle_brick_07:[151,221,243,29],castle_wall_slates:[63,196,235,34],dirty_tiles:[140,150,158,6],forest_ground_06:[43,93,146,26],granite_tile_03:[154,219,229,8],gravel_floor_03:[77,127,167,16],large_sandstone_blocks_01:[30,138,230,27],marble_mosaic_tiles:[106,190,210,8],marble_tiles:[85,177,204,9],metal_plate_02:[68,155,202,6],seaworn_stone_tiles:[89,158,215,20],slate_floor_03:[93,136,163,18],stone_floor:[69,145,192,23],stone_tiles_03:[86,155,210,16],volcanic_rock_tiles:[86,185,232,22],weathered_planks:[105,220,242,8],wood_floor_worn:[94,133,140,6],wooden_floor_02:[86,134,144,5],worn_tile_floor:[117,138,150,7]},ds=new WeakMap;function ec(e){ds.get(e)?.forEach(t=>{t!==e&&t.dispose()}),e.dispose()}async function tc(e,t){if(!dt.supported)return;await dt.ready,e.updateMatrixWorld();let n=new G,r=e.userData.field.sun.shadow.camera.right;e.traverse(e=>{if(!(e instanceof a)||!e.userData.asset||!e.geometry.index)return;let i=e.geometry;i.boundingSphere||i.computeBoundingSphere();let o=i.boundingSphere.radius*e.matrixWorld.getMaxScaleOnAxis();n.copy(i.boundingSphere.center).applyMatrix4(e.matrixWorld);let s=Math.hypot(n.x,n.y-1.62,n.z),c=s-o;if((c>r*2.61||o<.071&&c>7.4)&&(e.castShadow=!1),i.index.count<1353||e.material.transparent)return;let l=/cliff|rock|stone|boulder/.test(e.userData.asset),u=t&&o>=.22&&(l||/^(?:fern_|shrub_|dead_tree_|tree_small_)/.test(e.userData.asset));if(!l&&c<9.6&&!u)return;let d=2*o/Math.max(1.32,s-7.8)*(t?.529:1),f=d>.991?0:d>.413?1:d>.218?2:d>.124?3:d>.055?4:5;l&&(s>42&&(f=Math.max(3,f)),s>91&&(f=Math.max(4,f)),s>173&&(f=Math.max(5,f)),i.index.count>9e4&&o<2.69&&(f=Math.max(2,f))),u&&(f=Math.max(f,e.material.alphaTest>0?1:2)),e.material.alphaTest>0&&(f=Math.min(2,f)),f&&(e.geometry=function(e,t){let n=ds.get(e)??new Map;if(n.has(t))return n.get(t);ds.set(e,n);let r=e.attributes.position,i=e.attributes.uv,a=new Float32Array(r.count*3),o=new Float32Array(r.count*2);for(let e=0;e<r.count;e++)a[3*e]=r.getX(e),a[3*e+1]=r.getY(e),a[3*e+2]=r.getZ(e),i&&(o[e*2]=i.getX(e),o[e*2+1]=i.getY(e));let s=new Uint32Array(e.index.array),c=[0,.005,.012,.024,.045,.085][t],l=[1/0,11932,5592,2248,887,323][t],u=Math.min(l,Math.floor(s.length*[1,.63,.342,.178,.084,.041][t]/3))*3,[d]=dt.simplifyWithAttributes(s,a,3,o,2,[.152,.152],null,u,c,t>=3?[`Prune`,`Permissive`]:[`Prune`]);if(d.length>s.length*.939||d.length<3)return n.set(t,e),e;let f=new W;f.setIndex(new R(r.count<65536?new Uint16Array(d):d,1));for(let[t,n]of Object.entries(e.attributes))f.setAttribute(t,n);return f.boundingSphere=e.boundingSphere,f.boundingBox=e.boundingBox,f.userData.library=!0,n.set(t,f),f}(i,f))})}var nc=new URL(`relic-BquLiBOC.bin`,import.meta.url).href,rc={models:{ArmChair_01:[6400,768],Chandelier_02:[12500,768],Rockingchair_01:[6400,768],antique_ceramic_vase_01:[6400,512],brass_pot_02:[6400,512],coastal_cliff_01:[16500,1024],coastal_cliff_02:[16500,1024],dead_tree_trunk_02:[12500,768],dry_branches_medium_01:[6400,512],fern_02:[6400,768],gothic_statue:[12500,1024],grass_medium_02:[6400,512],hanging_industrial_lamp:[6400,512],industrial_caged_sconce:[6400,512],lantern_chandelier_01:[12500,768],lion_head:[12500,768],marble_bust_01:[12500,768],metal_tool_chest:[6400,768],metal_toolbox:[6400,512],moss_01:[7400,512],namaqualand_boulder_03:[7800,1024],namaqualand_cliff_02:[16500,1024],oil_tin:[6400,512],old_military_compressor:[12500,1024],painted_wooden_cabinet_02:[6400,768],painted_wooden_chair_02:[6400,768],pine_roots:[12500,768],rock_face_01:[16500,1024],rock_moss_set_01:[12500,1024],root_cluster_01:[7400,512],shrub_02:[12500,768],spinning_wheel_01:[12500,768],tree_stump_01:[7800,768],vintage_grandfather_clock_01:[6400,1024],vintage_suitcase:[6400,512],weed_plant_02:[6400,512],wine_barrel_01:[6400,512],wine_bottles_01:[6400,512],wooden_broom:[6400,512],wooden_bucket_01:[6400,512],wooden_crate_02:[6400,512],tree_small_02:[46e3,768],steel_frame_shelves_01:[7400,512],flathead_screwdriver:[7400,512],adjustable_wrench:[7400,512],overhead_crane:[13600,768],cross_pein_hammer:[7400,512],tool_cart:[7400,512],bronze_ray_statue:[13600,768],vintage_oil_lamp:[7400,512],painted_wooden_bench:[7400,768],painted_wooden_stool:[7400,768],caged_hanging_light:[7400,512],coast_rocks_01:[7400,512],sand_rocks_small_01:[7400,512],brass_vase_03:[7400,512],book_encyclopedia_set_01:[7400,768],jug_01:[7400,512],concrete_cat_statue:[13600,768],horse_statue_01:[13600,768],brass_vase_02:[7400,512],ceramic_vase_01:[7400,512],painted_wooden_table:[7400,768],spray_paint_bottles:[7400,768],fancy_picture_frame_01:[7400,512],rock_face_02:[7400,512],coastal_cliff_04:[13600,768],namaqualand_cliff_01:[13600,768],lambis_shell:[7400,512],namaqualand_stones_01:[7400,512],boulder_01:[7400,512]},materials:{bark_brown_02:1024,blue_plaster_weathered:1024,brick_moss_001:1024,brick_wall_005:768,brown_leather:768,castle_brick_01:1024,castle_brick_07:1024,castle_wall_slates:1024,concrete_floor_damaged_01:1024,concrete_wall_005:768,cracked_concrete_wall:1024,damaged_plaster:1024,dark_paneled_wood:1024,dark_rock_02:1024,dark_wood:768,decrepit_wallpaper:1024,dirty_tiles:1024,dry_riverbed_rock:1024,forest_ground_06:1024,forest_leaves_02:1024,granite_tile_03:768,grey_roof_tiles_02:768,jolcham_oak_bark_01:1024,large_sandstone_blocks_01:1024,lichen_rock:1024,marble_01:1024,marble_cliff_02:1024,marble_tiles:1024,medieval_wood:1024,mossy_rock:1024,rock_face_03:1024,rocky_terrain_02:1024,rust_coarse_01:1024,rusty_painted_metal:1024,slate_floor_03:1024,stone_floor:1024,stone_tiles_03:1024,weathered_planks:1024,wet_mossy_concrete_wall:1024,wood_floor_worn:1024,wood_peeling_paint_weathered:768,wooden_floor_02:1024,worn_cracked_plaster:1024,worn_mossy_plasterwall:1024,worn_plaster_wall:1024,worn_rock_natural_01:1024,distressed_painted_planks:1024,marble_mosaic_tiles:1024,metal_plate_02:768,blue_floor_tiles_01:1024,green_metal_rust:768,leather_white:768,quatrefoil_jacquard_fabric:768,seaworn_stone_tiles:1024,brown_mud_rocks_01:1024,worn_tile_floor:1024,volcanic_rock_tiles:1024,hessian_380:1024,velour_velvet:1024,red_plaster_weathered:1024,gravel_floor_03:1024,sand_02:1024,damp_beach_sand_02:1024,dry_river_pebbles:1024,rock_boulder_cracked:1024,low_tide_rocks:1024,sandstone_cracks:1024,marble_cliff_04:1024,rocky_terrain_03:1024,snow_02:1024,rough_linen:1024,wool_boucle:1024,poly_wool_herringbone:1024,knitted_fleece:1024,mossy_sandstone:1024,red_sandstone_pavement:1024,rough_wood:1024},collection:{10497:[1536,1152],10784:[1032,1272],10830:[1032,1272],446642:[1620,1620],544502:[1536,1136],544596:[1536,1136],544598:[1536,1136],544601:[1536,1136],544602:[1536,1136]},panoramas:{forest_slope:[`skylight`,86],sunset_forest:[`skylight`,86],kloofendal_48d_partly_cloudy_puresky:[`peaks`,91],table_mountain_2_puresky:[`dusk`,91]}},ic=e=>Object.hasOwn(rc.materials,e),ac=new e,oc=new n().setMeshoptDecoder(t),sc=new Map,cc=new Map,lc=new Map,P=new Set,uc=new WeakMap,dc=new Map,el=0,tl=e=>{let t=e.image;return Math.ceil((t?.width||0)*(t?.height||0)*4*(e.generateMipmaps?4/3:1))},nl;function rl(e){let t=new Set,n=nl;nl=t;try{e()}finally{nl=n}return()=>{for(let e of t)il(e)}}function il(e){nl?.add(e);let t=dc.get(e);t&&(t.stamp=el)}function al(){el++}function ol(e,t=!1){if(`geos`in e){for(let t of e.geos)ec(t);for(let t of e.images)t.dispose();t&&sc.delete(e.name)}else{for(let[n,r]of lc)r.source===e.map.source&&(r.dispose(),t&&lc.delete(n));e.map.dispose(),t&&cc.delete(e.name)}}function sl(e){let t=0,n=0;for(let e of dc.values())t+=e.bytes,e.stamp===el&&(n+=e.bytes);let r=e*1048576;if(t>r){let e=Array.from(dc.entries()).sort((e,t)=>e[1].stamp-t[1].stamp);for(let[n,i]of e){if(i.stamp===el||t<=r)break;ol(i,!0),dc.delete(n),t-=i.bytes}}return{cachedMiB:Math.round(t/1048576),activeMiB:Math.round(n/1048576)}}function cl(e,t=1,n=0){let r=[e,t,n].join(`/`),i=lc.get(r);if(i)return il(e),P.add(cc.get(e).ready),i;if(!cc.has(e)){let t,n=new Promise(e=>t=e),r=ac.load(`./materials/`+e+`.webp`,t,void 0,()=>{console.warn(`Missing material`,e),t()});r.wrapS=r.wrapT=m,r.colorSpace=/\.(n|nr|mask)$/.test(e)||e===`noise`?``:A,r.anisotropy=8,r.name=e;let i=n.then(()=>{dc.set(e,{name:e,stamp:el,bytes:tl(r),map:r})});cc.set(e,{image:r,ready:i})}il(e);let a=cc.get(e),o=a.image.clone();return o.repeat.setScalar(t),o.rotation=n,lc.set(r,o),P.add(a.ready),o}async function ll(e){let t=Array.from(P);if(P.clear(),!e){await Promise.all(t);return}let n=0;e(0,t.length),await Promise.all(t.map(r=>r.then(()=>e(++n,t.length))))}function ul(){let e=new Map;return function(t,n,r,i,o,s,l=0,u=`y`,d=-1,f){let p=new c;return t.add(p),p.name=n,p.position.set(r,i,o),p.rotation.y=l,il(`model:`+n),sc.has(n)||sc.set(n,oc.loadAsync(`./models/`+n+`.glb`).then(e=>function(e,t){let n=new Set,r=new Set;t.traverse(e=>{if(e instanceof a){r.add(e.geometry);for(let t of Object.values(e.material))t instanceof rr&&n.add(t)}});let i=0;for(let e of n)i+=tl(e);for(let e of r){i+=e.index?.array.byteLength||0;for(let t of Object.values(e.attributes))i+=t.count*t.itemSize*t.array.BYTES_PER_ELEMENT}return dc.set(`model:`+e,{name:e,bytes:i,stamp:el,images:n,geos:r}),t}(n,e.scene)).catch(e=>{console.warn(`Could not load scenery`,n,e),sc.delete(n)})),P.add(sc.get(n).then(t=>{if(!t)return;let r=d<0?t:t.children[d%t.children.length],i=r.clone(),o=uc.get(r);o||(o=new le().setFromObject(i,!0),uc.set(r,o));let l=o.getSize(new G),m=s/(u===`max`?Math.max(l.x,l.y,l.z):l[u]);if(!Number.isFinite(m))return;let h=o.getCenter(new G);h.y=o.min.y,i.position.sub(h);let g=new c;g.add(i),g.scale.setScalar(m),p.add(g),i.traverse(t=>{if(!(t instanceof a))return;if(t.userData.asset=n,t.geometry.userData.library=!0,t.receiveShadow=!0,t.castShadow=!t.material.transparent&&s>.24,f){t.material=f;return}let r=t.material;if(!e.has(r)){let t=r.clone();t.map&&(t.map.anisotropy=4,t.userData.modelMap=!0),t.transparent&&(t.depthWrite=!1),t.alphaTest>0&&(t.shadowSide=2),e.set(r,t)}t.material=e.get(r)})})),p}}var dl=new Map,eu=new Map,tu,nu;function ru(){if(!tu){let e=tu=new i(new Uint16Array([15360]),1,1,1);e.format=S,e.type=_,e.unpackAlignment=1,e.minFilter=e.magFilter=j,e.needsUpdate=!0,nu=fetch(nc).then(async t=>{if(!t.ok||!t.body)throw Error(`Missing crystal volume`);let n=new Uint8Array(await new Response(t.body.pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer());if(n.length!==534267)throw Error(`Invalid crystal volume`);let r=Uint16Array.from({length:256},(e,t)=>s.toHalfFloat(.17*(t/255-.5))),i=new Uint16Array(n.length);for(let e=0;e<n.length;e++)i[e]=r[n[e]];e.image={data:i,width:69,height:89,depth:87},e.needsUpdate=!0}).catch(e=>{console.warn(`Could not load crystal volume`,e)})}return P.add(nu),tu}function iu(){tu?.dispose();for(let e of dc.values())ol(e);for(let e of dl.values())e.traverse(e=>{e instanceof a&&e.geometry.dispose()})}function au(e,t,n,r=0,i=0,o=0){let s=new c;e.add(s),s.position.set(r,i,o);let l=e=>{let t=e.clone();t.traverse(e=>{e instanceof a&&(e.geometry.userData.library=!0,e.material=n,e.castShadow=!n.transparent,e.receiveShadow=!0)}),s.add(t)};return dl.has(t)?l(dl.get(t)):(eu.has(t)||eu.set(t,oc.loadAsync(`./models/`+t+`.glb`).then(e=>(dl.set(t,e.scene),e.scene)).finally(()=>eu.delete(t))),P.add(eu.get(t).then(l).catch(()=>{console.warn(`Could not load scenery`,t)}))),s}var ou=new Set([`rock_face_03`,`marble_cliff_02`,`marble_cliff_04`,`rock_boulder_cracked`,`dry_riverbed_rock`,`mossy_rock`,`lichen_rock`,`mossy_sandstone`,`low_tide_rocks`,`dark_rock_02`,`worn_rock_natural_01`,`dry_river_pebbles`,`rocky_terrain_03`,`sand_02`,`snow_02`,`worn_plaster_wall`,`blue_plaster_weathered`,`worn_cracked_plaster`,`wet_mossy_concrete_wall`,`damaged_plaster`,`concrete_wall_005`,`cracked_concrete_wall`,`concrete_floor_damaged_01`]),su=e=>ou.has(e),cu=`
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
`,lu=`
vec3 unbroken,poreTexture;
scatterMaps(vMapUv,dFdx(vMapUv),dFdy(vMapUv),unbroken,poreTexture);
vec4 sampledDiffuseColor=vec4(unbroken,1.);
diffuseColor*=sampledDiffuseColor;
`,uu=new Set([`low_tide_rocks`,`rock_boulder_cracked`,`dark_rock_02`,`rock_face_03`,`dry_riverbed_rock`,`marble_cliff_02`,`marble_cliff_04`]),du=e=>uu.has(e),ed=`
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
`,td=`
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
`,nd=`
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
`,rd={0:[[.78,2.934,-7.315,5.54],[-5.278,3.875,-2.347,5.843],[-.93,1.306,-5.315,2.741],[-.93,1.306,1.953,2.741],[.93,1.306,-5.315,2.741],[.93,1.306,1.953,2.741],[-1.352,1.827,7.789,3.268],[-1.369,.276,7.92,2.103],[2.845,3.457,5.698,6.437]],2:[[.216,1.83,-7.139,5.34],[4.418,4.117,-.174,5.648],[.814,3.824,17.379,7.976],[-1.121,3.117,12.083,7.491],[4.6757,-.654,.103,3.712],[4.2615,1.016,-.503,4.363],[.231,2.362,-6.634,4.7],[4.639,1.5277,-2.267,8.41],[4.639,1.5277,2.267,8.41],[-1.911,1.964,-.773,2.713]],3:[[-10.6038,1.5565,.592,6.342],[-.592,1.5565,-11.5201,6.342],[2.82,-.654,1.1869,3.712],[3.426,1.016,.7555,4.363],[-2.7101,2.223,-2.6018,8.27],[2.896,.41,-1.841,4.77]],4:[[0,1.372,7.358,6.54],[-.13,3.836,-6.802,5.42],[-1.815,1.469,-1.484,3.642],[1.472,3.537,-2.172,10.834]],5:[[.08,1.512,-1.244,2.216]],8:[[-12.4604,1.1086,-.3264,6.342],[-6.515,1.31,-.162,4.82],[-7.213,1.664,-.18,4.911],[12.168,1.5565,.592,6.342],[6.648,1.868,-.7163,5.966],[-3.3156,2.2285,.359,8.27]],11:[[-7.187,1.414,.071,4.034],[-3.787,1.59,-2.74,4.921],[3.787,1.59,-2.74,4.921],[0,-5.529,13.395,9.416],[0,-5.903,6.747,5.213],[-3.212,-3.162,-3.486,6.016],[3.212,-3.162,-3.486,6.016]],13:[[0,1.372,-7.358,6.54],[0,1.343,-5.723,7.912],[-.12,1.612,-8.874,5.73],[.182,3.494,-14.475,7.52],[2.147,1.5802,-9.756,8.41],[-2.147,1.5802,-9.756,8.41],[-2.147,1.5802,-.938,8.41],[-2.211,.397,-3.16,5.702],[2.147,1.5802,-.938,8.41],[2.211,.397,-3.16,5.702],[1.6291,1.2613,4.213,.81],[5e-4,1.8857,4.213,.81],[-1.1049,1.9021,4.213,.81],[-.415,3.438,3.757,4.891],[1.661,1.397,-2.177,3.48]],15:[[5.2029,1.372,5.2029,6.54],[0,1.372,7.358,6.54],[2.89,1.703,-2.902,7.61],[-1.02,2.184,8.64,5.47],[.94,1.976,13.948,6.2],[-.591,3.217,36.851,7.753],[1.673,1.394,37.894,4.52],[1.16,4.817,27.52,8.764],[-1.731,3.271,19.36,6.846]],16:[[2.34,-2.92,-1.17,5.061],[2.127,.616,-1.345,3.72],[-1.584,3.464,-4.114,5.42],[2.696,2.474,-3.205,8.27]],18:[[-7.187,7.51,.071,4.034],[-3.787,7.686,-2.74,4.921],[3.787,7.686,-2.74,4.921],[0,.567,13.395,9.416],[0,.193,6.747,5.213],[-3.212,2.934,-3.486,6.016],[3.212,2.934,-3.486,6.016]],19:[[-4.7511,.741,-4.7511,6.39],[0,1.372,7.358,6.54],[7.358,1.372,0,6.54],[-5.2029,1.372,-5.2029,6.54],[3.7206,2.879,-.5361,7.8]],21:[],22:[],25:[[7.926,1.744,-.546,6.314],[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[.052,2.279,5.36,5.326],[.18,1.876,3.852,4.165]],27:[[.574,3.03,10.491,6.684],[-.707,1.725,16.808,4.219],[.707,1.725,21.062,4.219],[.736,2.719,22.462,5.03],[-4.084,6.367,6.109,4.789],[2.197,2.427,4.89,3.724],[-.08,2.648,-1.64,8]],30:[[6.3966,2.0231,-6.2565,5.891]],31:[[10.9123,1.5565,-.592,6.342],[-.4404,1.5565,-11.9491,6.342],[-.481,1.868,-5.99,5.966],[.359,2.883,3.889,4.381],[-1.7,.761,.161,3.624],[-.73,-1.136,.233,4.181],[-1.768,-4.199,1.604,3.239],[.216,2.719,3.337,8.27]],32:[],33:[[.166,1.766,-9.472,3.65],[-.31,.863,-11.413,4.231],[.413,.908,-7.327,5.124],[.31,.863,11.413,4.231],[-.413,.908,7.327,5.124],[4.615,2.109,-4.913,6.54],[-5.137,2.795,.238,5.81]],34:[[0,2.741,-6.719,6.39],[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[-1.5376,2.879,-3.4301,7.8]],37:[[17.7176,19.495,-34.434,8],[17.7176,19.495,-30.02,8]],38:[[0,1.372,7.358,6.54],[-4.0884,3.836,-5.731,5.42],[0,4.542,2.174,3.248],[0,1.343,4.971,7.912],[-.12,1.612,1.82,5.73],[2.147,1.5802,.938,8.41],[-2.147,1.5802,.938,8.41],[-2.147,1.5802,9.756,8.41],[-2.211,.397,7.534,5.702],[2.147,1.5802,9.756,8.41],[2.211,.397,7.534,5.702],[-.415,3.438,14.451,4.891],[1.661,1.397,8.517,3.48]],40:[],42:[[4.7511,.741,-4.7511,6.39],[0,2.741,6.719,6.39],[-5.2029,1.372,5.2029,6.54],[7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[-.5653,2.879,-3.7162,7.8]],45:[[-18.9681,2.2351,.6749,5.891],[-17.0331,2.1255,.46,5.079]],46:[[10.6943,1.5565,.592,6.342],[-.13,3.284,-4.717,5.42],[-2.9156,2.871,-1.8683,4.19],[-1.391,1.066,-1.096,2.483],[-1.626,1.914,-3.671,6.383]],47:[],50:[[5.2029,1.372,5.2029,6.54],[5.2029,1.372,-5.2029,6.54],[-7.358,1.372,0,6.54],[.4481,2.879,-3.7322,7.8]],51:[[-5.2029,1.372,-5.2029,6.54],[5.2029,1.372,-5.2029,6.54],[0,1.372,7.358,6.54],[2.221,2.879,3.0327,7.8]],52:[[.216,1.83,-7.139,5.34],[-.319,1.781,-10.4,6.714],[-3.637,3.351,-4.636,3.46],[3.637,3.351,-4.636,3.46],[7.139,1.83,.216,5.34],[12.658,-.434,.18,6.312],[9.783,1.781,-.319,6.714],[4.636,3.351,-3.637,3.46],[4.636,3.351,3.637,3.46],[-7.139,1.83,-.216,5.34],[-12.735,1.515,-1.332,5.33],[-9.783,1.781,-.319,6.714],[-4.636,3.351,3.637,3.46],[-4.636,3.351,-3.637,3.46],[1.162,4.819,4.62,6.23]],53:[],54:[[4.7511,2.741,4.7511,6.39],[-7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[5.2029,1.372,5.2029,6.54],[-.9471,2.879,3.6377,7.8]],62:[[4.2574,-.654,-.189,5.639],[3.836,1.016,-.795,4.363],[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54]],64:[[-1.184,2.048,-6.105,2.482],[1.184,2.048,-6.105,2.482]],67:[[8.2164,1.738,-4.4766,7.34],[-7.899,.233,-3.6547,3.711],[10.162,1.966,1.875,4.233],[-6.552,3.059,3.122,4.872],[-6.423,2.641,2.355,8.27],[6.231,2.641,2.355,8.27],[-5.048,.247,-3.938,4.606]],69:[[-5.2029,1.372,-5.2029,6.54],[7.358,1.372,0,6.54],[-.7925,.966,-2.6367,4.967]],72:[[.592,1.5565,10.2053,6.342],[.7163,1.868,4.873,5.966],[-11.8826,1.5565,.592,6.342],[1.847,5.217,-1.012,6.549],[2.127,7.713,-1.345,3.72],[3.792,2.515,-1.989,8.27]],74:[],75:[[10.491,2.591,-.32,6.684],[13.293,2.116,.098,5.61],[-9.524,1.725,-.707,4.219],[-13.778,1.725,.707,4.219],[-15.178,2.719,.736,5.03],[-3.458,2.765,-4.253,3.673],[3.458,2.765,-4.253,3.673],[-.412,2.676,-.57,8],[-.83,2.713,-3.012,8],[.678,3.146,-3.932,3.13],[-3.843,3.212,.381,3.297],[0,1.817,-4.772,2.5]],78:[[-5.2029,1.372,-5.2029,6.54],[-.759,4.288,-6.5946,5.42],[18.088,1.966,1.4446,4.936],[15.028,1.966,-1.4446,4.936],[8.908,1.966,1.4446,4.936],[5.848,1.966,-1.4446,4.936],[22.477,2.214,-1.673,7.692],[7.161,2.51,0,5.93],[1.374,2.131,-3.281,5.84]],81:[[4.7511,.741,-4.7511,6.39],[-5.2029,1.372,-5.2029,6.54],[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54],[-3.488,2.879,-1.4014,7.8]],82:[[-1.591,2.798,-4.614,4.818],[1.591,2.798,-4.614,4.818],[5.057,3.074,-3.42,5.258],[5.057,3.074,3.42,5.258],[-4.147,-.654,3.4413,3.712],[-3.541,1.016,3.022,4.363],[1.269,2.32,-2.081,2.989],[-2.045,2.98,-3.89,5.664],[4.382,3.714,-.68,5.825],[-2.803,3.134,1.992,5.42],[.073,3.134,1.712,5.42],[2.949,3.134,1.432,5.42]],85:[[4.5459,1.8609,-9.244,4.066],[2.8287,1.8442,-10.6932,1.79],[3.2923,1.9909,-9.0678,4.361]],86:[[8.2164,1.937,-1.1276,7.34],[-7.899,.432,-.3057,3.711],[10.162,2.165,5.224,4.233],[-6.552,3.258,6.471,4.872],[-6.423,2.84,5.704,8.27],[6.231,2.84,5.704,8.27],[-5.048,.446,-.589,4.606]],87:[],89:[[-.592,1.5565,-12.19,6.342],[-.7163,1.868,-6.332,5.966],[-.538,2.479,4.656,3.816],[-1.1608,1.764,-1.7126,2.816],[-.453,3.419,-.537,7.963],[-4.18,2.29,-.819,5.433],[4.312,2.731,-3.616,6.321],[2.549,3.23,3.618,8.27]],90:[[8.8364,1.5565,7.9991,6.342],[.592,1.5565,11.2579,6.342],[.7163,1.868,5.818,5.966],[-.592,1.5565,-11.7715,6.342],[-.331,2.765,-1.6363,8.27],[-2.417,2.005,2.548,8.27],[2.79,2.166,3.154,6.883]],93:[[.592,1.5565,10.9325,6.342],[-.18,1.664,5.771,4.911],[.319,-.654,-2.6798,3.712],[-.287,1.016,-2.1575,4.363],[-2.9156,2.871,-1.8683,4.19],[.357,1.914,-3.671,6.383]],95:[[17.509,4.844,.15,14.27],[-17.76,4.017,0,8.646],[-4.8,3.0309,7.3538,5.13],[2.2908,4.612,11.9267,5.13],[-7.8408,3.681,19.9512,6.726],[-11.101,3.928,14.2669,6.726],[-6.631,4.128,15.166,5.13],[7.8408,3.681,19.9512,6.726],[11.101,3.928,14.2669,6.726],[6.631,4.128,11.234,5.13],[-2.2908,4.612,-11.9267,5.13],[-.13,5.958,-20.603,5.42]],102:[[7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[1.344,1.712,-1.115,4.516],[4.798,1.541,.371,4.748]],104:[[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[-1.374,2.879,3.4989,7.8]],106:[[-5.4669,.017,-3.5606,12.31],[-.4479,4.074,-10.0235,10.138],[-9.6912,-3.786,1.9365,9.613],[5.7462,1.63,-5.8065,5.915],[.0447,1.63,6.182,5.915],[-4.5014,4.062,6.2023,5.42]],110:[[.216,1.83,-7.139,5.34],[-1.332,1.515,-13.207,5.33],[-.319,1.781,-9.783,6.714],[-3.637,3.351,-4.636,3.46],[3.637,3.351,-4.636,3.46],[7.139,1.83,.216,5.34],[12.658,-.434,.18,6.312],[9.783,1.781,-.319,6.714],[4.636,3.351,-3.637,3.46],[4.636,3.351,3.637,3.46],[-7.139,1.83,-.216,5.34],[-12.735,1.515,-1.332,5.33],[-9.783,1.781,-.319,6.714],[-4.636,3.351,3.637,3.46],[-4.636,3.351,-3.637,3.46],[1.162,4.819,4.62,6.23]],111:[[32.4411,18.8908,-24.014,8],[32.4411,18.8908,-19.6,8],[.038,2.044,-4.466,8.27]],112:[[-8.7162,1.5565,7.8789,6.342],[-.592,1.5565,11.7477,6.342],[.7163,1.868,5.818,5.966],[11.0525,1.5565,.592,6.342],[-2.597,2.08,.687,8.27],[3.251,2.279,2.177,5.62]],117:[[4.547,1.966,1.4446,4.936],[1.487,1.966,-1.4446,4.936],[-4.633,1.966,1.4446,4.936],[-7.693,1.966,-1.4446,4.936],[-11.417,3.742,-.944,9.531],[-11.348,1.412,.921,5.715],[8.936,2.214,-1.673,7.692],[-6.38,2.51,0,5.93],[-15.1284,4.288,-3.386,5.42]],120:[[2.136,2.719,-12.543,6.51],[-.42,2.246,-8.533,6.971],[12.543,2.719,2.136,6.51],[8.533,2.246,-.42,6.971],[1.336,2.748,26.64,8.27],[-1.336,3.116,26.64,8.27],[-1.328,3.166,23.092,8.37],[.42,2.246,8.533,6.971],[-.374,3.973,-2.743,8.27],[-2.96,2.29,-2.318,4.036]],122:[[-.223,2.381,-7.901,5.066],[4.813,3.666,0,6.695],[-7.901,2.381,.223,5.066],[-3.413,3.693,0,6.834]],123:[[17.509,2.806,-13.05,14.27],[-17.76,1.979,-13.2,8.646],[-4.8,.9929,-5.8462,5.13],[2.2908,2.574,-1.2733,5.13],[-7.8408,1.643,6.7512,6.726],[-11.101,1.89,1.0669,6.726],[-6.631,2.09,1.966,5.13],[7.8408,1.643,6.7512,6.726],[11.101,1.89,1.0669,6.726],[6.631,2.09,-1.966,5.13],[-2.2908,2.574,-25.1267,5.13],[-.13,3.92,-33.803,5.42]],125:[],127:[[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54]],128:[],129:[[.216,1.83,-7.139,5.34],[.337,3.687,-18.479,7.627],[1.121,3.117,-12.083,7.491],[.131,4.685,3.857,6.693],[-4.172,1.8009,.462,8.41],[4.172,1.8009,.462,8.41],[-4.136,-1.213,4.092,2]],130:[[.15,-.654,-4.4186,3.712],[-.456,1.016,-4.0625,4.363],[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[-.873,3.011,-4.059,4.57]],134:[[0,.741,-6.719,6.39],[0,2.741,6.719,6.39],[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[-.682,2.879,-3.6966,7.8]],137:[[-4.495,2.048,-12.322,2.482],[-4.495,2.048,-9.954,2.482]],139:[[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54],[-1.573,.843,-.918,5.464],[-4.436,2.361,.752,4.996]],141:[[-7.358,1.372,0,6.54],[-2.7981,2.879,2.5102,7.8]],143:[[0,1.372,-7.358,6.54],[2.3154,2.879,2.9613,7.8]],145:[[7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[1.344,1.712,-1.115,4.516],[4.798,1.541,.371,4.748]],147:[[0,1.372,7.358,6.54],[-1.895,2.879,-3.2464,7.8]],152:[[4.7511,.741,4.7511,6.39],[-5.2029,1.372,5.2029,6.54],[-5.2029,1.372,-5.2029,6.54],[5.2029,1.372,-5.2029,6.54],[-3.423,2.879,-1.5535,7.8]],153:[[0,1.372,7.358,6.54],[3.5616,2.879,-1.2022,7.8]],155:[[-2.413,2.867,-2.631,7.892],[2.413,2.867,-2.631,7.892],[.602,1.621,.015,3.111],[-5.2184,1.744,5.9906,6.314],[-5.2029,1.372,5.2029,6.54]],156:[[.592,1.5565,-10.3077,6.342],[.661,1.737,1.791,8.27],[-2.389,2.659,3.044,6.24],[.13,2.86,2.569,6.271]],158:[[0,.741,-6.719,6.39],[4.7511,2.741,4.7511,6.39],[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[2.2112,2.879,-3.0399,7.8]],160:[],161:[[0,.741,-6.719,6.39],[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[3.7533,2.879,-.207,7.8]],162:[[7.596,1.63,.1503,5.915],[-6.4191,1.63,-6.5489,5.915],[-5.9861,1.63,5.0553,5.915],[-2.833,.685,-18.215,7.624],[3.702,-2.686,-4.292,3.872],[2.655,-5.833,1.205,3.872],[.623,1.335,.973,3.872],[2.575,1.335,.973,3.872],[-4.394,-7.483,-14.641,15.353]],166:[],167:[],170:[[5.2029,1.372,5.2029,6.54],[0,1.372,7.358,6.54],[-7.358,1.372,0,6.54],[-3.2314,2.879,1.9205,7.8]],171:[[10.5459,1.5565,-.592,6.342],[4.768,1.868,-.7163,5.966],[-.592,1.5565,-10.8377,6.342],[-.331,3.299,-1.4323,8.27],[1.9022,2.302,-2.6457,3.691],[-1.846,1.928,-2.667,3.182]],173:[[9.2105,1.5565,-8.3732,6.342],[11.238,1.5565,.592,6.342],[5.269,1.868,-.7163,5.966],[.592,1.5565,-11.6408,6.342],[-.7163,1.868,-5.818,5.966],[-1.8264,1.98,-2.5238,4.313],[2.254,2.209,.991,8.27]],174:[],175:[[5.2029,1.372,-5.2029,6.54],[0,1.372,7.358,6.54],[0,1.127,-6.242,4.362],[4.4138,1.127,-4.4138,4.362],[0,1.127,6.242,4.362],[.131,4.361,-2.997,6.563]],176:[[4.2574,-.654,-.189,5.639],[3.836,1.016,-.795,4.363],[-7.358,1.372,0,6.54],[0,1.372,-7.358,6.54]],178:[[.915,2.748,12.005,8.27],[-1.757,3.116,12.005,8.27],[.025,2.616,-14.962,8.27],[-1.06,2.069,-11.716,5.43],[-2.628,1.811,-10.686,8],[1.786,1.811,-10.686,8],[-4.385,1.794,8.327,8],[5.019,1.794,8.327,8],[-4.385,1.794,-8.327,8],[5.019,1.794,-8.327,8],[-3.74,2.336,-3.845,8.27],[-3.74,2.336,3.845,8.27],[-9.619,2.317,6.823,8.27],[3.492,1.92,12.545,8.27]],182:[[24.5626,2.7002,-5.7965,5.891]],184:[[-6.31,1.6315,.1449,5.891],[-4.375,1.522,-.07,5.079]],187:[[-.357,2.021,4.276,3.517],[-1.216,3.193,-1.874,5.38],[-3.249,2.087,3.715,4.789],[.755,-1.632,-4.034,8],[-4.044,-1.913,-2.876,5.646]],188:[[-.592,1.5565,11.8132,6.342],[-11.5904,1.5565,-.6763,6.342],[-6.314,1.868,.8469,5.966],[-1.656,3.326,.331,8.27],[-3.0194,2.045,3.4872,4.87],[-3.193,2.28,-2.896,8.27],[-4.212,2.447,.121,6.247]],191:[[17.509,2.806,13.35,14.27],[-17.76,1.979,13.2,8.646],[-4.8,.9929,20.5538,5.13],[2.2908,2.574,25.1267,5.13],[-7.8408,1.643,33.1512,6.726],[-11.101,1.89,27.4669,6.726],[-6.631,2.09,28.366,5.13],[7.8408,1.643,33.1512,6.726],[11.101,1.89,27.4669,6.726],[6.631,2.09,24.434,5.13],[-2.2908,2.574,1.2733,5.13],[-.13,3.92,-7.403,5.42]],193:[[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[1.9459,2.879,3.2161,7.8]],202:[],205:[[-7.358,1.372,0,6.54],[7.358,1.372,0,6.54],[-.13,4.484,-6.652,5.42],[-2.77,2.912,-.414,7.764],[3.61,4.612,3.185,9.083],[-2.362,.936,-2.817,5.45],[2.362,.936,-2.817,5.45]],209:[[4.495,2.048,-9.954,2.482],[4.495,2.048,-12.322,2.482]],216:[[-5.2029,1.372,5.2029,6.54],[.156,2.871,-.001,5.436],[-2.745,1.665,-3.444,6.872]],218:[[-5.2029,1.372,5.2029,6.54],[7.358,1.372,0,6.54],[0,1.372,-7.358,6.54],[-.836,1.487,-.927,4.281],[-1.7504,2.879,-3.3266,7.8]],220:[[.223,2.381,7.901,5.066],[1.274,2.584,-3.116,5.71],[-.556,2.565,-3.987,5.842]],221:[],224:[[2.136,2.719,12.543,6.51],[-.483,2.484,12.107,8.27],[.42,2.246,8.533,6.971],[-12.543,2.719,2.136,6.51],[-12.107,2.484,-.483,8.27],[-8.533,2.246,.42,6.971],[.011,2.119,-3.604,4.814]],228:[[0,1.372,7.358,6.54],[0,1.372,-7.358,6.54],[-1.43,2.29,-2.347,4.6],[.238,3.156,-5.891,5.671],[-.793,1.983,-8.132,4.937],[-.74,3.791,-16.414,8.63],[2.893,1.723,-18.807,5.97],[.793,1.983,8.132,4.937],[-.591,3.217,29.858,7.753],[1.673,1.394,30.901,4.52],[1.16,4.817,20.527,8.764],[-1.731,3.271,12.367,6.846]],235:[[-.592,1.5565,10.4023,6.342],[.7163,1.868,4.812,5.966],[10.1811,1.5565,.592,6.342],[-.2768,1.743,-3.4498,8.27],[-1.663,1.903,-1.1865,4.781],[-2.0703,2.889,-2.8404,4.184]],238:[],241:[[-1.991,1.2851,-2.136,8.41],[1.991,1.2851,-2.136,8.41],[-6.481,3.692,.13,5.42],[.439,2.927,-3.241,6.719]],244:[],245:[[-12.3628,1.5565,-.592,6.342],[-6.477,1.868,.7163,5.966],[.592,1.5565,-11.9392,6.342],[-.7163,1.868,-6.492,5.966],[-.115,-2.367,.271,4.329],[-1.416,2.584,-2.816,8.27],[-3.347,2.818,-3.119,8.27],[3.729,2.196,-2.829,6.263]],247:[[-9.9068,.017,-3.177,12.31],[-10.9278,4.074,-11.296,10.138],[-9.0068,-3.786,3.697,9.613],[6.866,1.63,-.4397,5.915],[.1743,1.63,-8.373,5.915]],249:[[-.592,1.5565,9.4727,6.342],[.7163,1.868,4.157,5.966],[10.0875,1.1086,.3264,6.342],[3.979,1.31,.162,4.82],[4.677,1.664,.18,4.911],[.115,7.122,.271,4.329],[.584,3.412,.105,6.61],[1.446,2.519,-2.046,4.212],[-1.826,1.349,-1.892,4.632]]},id=16,ad=`
uniform int lightCount;
uniform vec4 fixedSource[${id}];
uniform vec4 radianceAtSource[${id}];
uniform highp sampler2D lampDepth;

float penumbra(vec3 delta,vec3 wall, float reach,int slot){
  // Move the receiver away from the surface before folding it onto the
  // octahedron. The offset also covers quantization and a pixel footprint.
  float d=length(delta);
  vec3 v=delta+wall*(.005+.012*d);
  v/=max(dot(abs(v),vec3(1.)),.00001);
  if(v.z<0.)v.xy=(1.-abs(v.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),v.xy));
  vec2 uv=clamp((.5*v.xy+.5)*192.-.5,vec2(0.),vec2(190.999));
  ivec2 texel=ivec2(uv)+ivec2(0,192*(slot/4));
  int k=slot%4;
  vec4 blocker=vec4(texelFetch(lampDepth,texel,0)[k],
                    texelFetch(lampDepth,texel+ivec2(1,0),0)[k],
                    texelFetch(lampDepth,texel+ivec2(0,1),0)[k],
                    texelFetch(lampDepth,texel+ivec2(1,1),0)[k]);
  float margin=.012+d*.019;
  vec4 view=smoothstep(vec4(d-2.28*margin),vec4(d-.68*margin),reach*blocker*blocker);
  vec2 frac=fract(uv);
  vec2 rows=mix(view.xz,view.yw,frac.x);
  return mix(.18,1.,mix(rows.x,rows.y,frac.y));
}
`,od=`
#if defined(RE_Direct)
  {
  // Back-transform once, not once per light. The view matrix here can also
  // belong to a planar water reflection or a virtual camera behind glass.
  mat3 toWorld=transpose(mat3(viewMatrix));
  vec3 surfaceWorld=cameraPosition+toWorld*geometryPosition;
  vec3 wallNormal=toWorld*nonPerturbedNormal;
  vec3 worldN=toWorld*geometryNormal;
  for(int s=0;s<lightCount;s++){
    vec4 lamp=fixedSource[s];
    vec3 delta=lamp.xyz-surfaceWorld;
    float squared=dot(delta,delta);
    if(squared>=lamp.w*lamp.w||dot(delta,worldN)<=0.)continue;
    float dist=sqrt(squared);
    vec4 source=radianceAtSource[s];
    float visibility=penumbra(-delta,wallNormal,lamp.w,int(source.w));
    directLight.color=source.rgb*(visibility*getDistanceAttenuation(dist,lamp.w,2.));
    directLight.direction=mat3(viewMatrix)*delta/max(dist,.00001);
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  }
#endif
`;function sd(e){return!!rd[e]?.length}function cd(e,t,n){if(!n||!sd(t))return;let r=[],i=new Float32Array(64),s=new Float32Array(64),c=new G,l=new Set;if(e.traverse(e=>{e instanceof a&&(e.material instanceof U||e.material instanceof o)&&l.add(e.material)}),e.traverseVisible(e=>{if(!(e instanceof M)||e.userData.portable||e.castShadow||e.decay!==2||e.distance===0||r.length>=id)return;e.getWorldPosition(c);let n=rd[t].findIndex(([t,n,r,i])=>Math.abs(t-c.x)+Math.abs(n-c.y)+Math.abs(r-c.z)+Math.abs(i-e.distance)<.003);if(n<0)return;let a=4*r.length;c.toArray(i,a),i[a+3]=e.distance,s[a+3]=n,r.push(e)}),!r.length)return;for(let e of r)e.visible=!1;let u=()=>{for(let e=0;e<r.length;e++){let t=r[e];s[4*e]=t.color.r*t.intensity,s[4*e+1]=t.color.g*t.intensity,s[4*e+2]=t.color.b*t.intensity}};u(),e.userData.updateLamps=u,e.userData.mappedLights=r.length;let d={lightCount:{value:r.length},fixedSource:{value:i},radianceAtSource:{value:s},lampDepth:{value:n}};for(let t of e.userData.surfaces??[])Object.assign(t.uniforms,d);for(let e of l){let t=e.customProgramCacheKey()+`:fixedLights`,n=e.onBeforeCompile;e.customProgramCacheKey=()=>t,e.onBeforeCompile=(t,r)=>{n.call(e,t,r),Object.assign(t.uniforms,d);let i=`#include <lights_fragment_begin>`;t.fragmentShader=ad+t.fragmentShader.replace(i,i+od)}}}var ld=[0,2,3,4,5,8,11,13,15,16,18,19,21,22,25,27,30,31,32,33,34,37,38,40,42,45,46,47,50,51,52,53,54,62,64,67,69,72,74,75,78,81,82,85,86,87,89,90,93,95,102,104,106,110,111,112,117,120,122,123,125,127,128,129,130,134,137,139,141,143,145,147,152,153,155,156,158,160,161,162,166,167,170,171,173,174,175,176,178,182,184,187,188,191,193,202,205,209,216,218,220,221,224,228,235,238,241,244,245,247,249],ud=lt.map_fragment.replace(`vec4 sampledDiffuseColor = texture2D( map, vMapUv );`,`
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
`),Q=new Map,dd=new e;function ef(){N.dispose();for(let e of Q.values())e.then(e=>e?.dispose())}function tf(e,t=`light`){let n=t===`depth`;if(n?!sd(e):!ld.includes(e))return Promise.resolve(null);let r=(n?`./shadows/l`:t===`gloss`?`./gloss/g`:t===`sky`?`./skylight/s`:`./lighting/r`)+e+`.webp`;Q.has(r)||Q.set(r,dd.loadAsync(r).then(e=>(e.flipY=!1,e.colorSpace=``,e.generateMipmaps=!n&&t!==`sky`,e.minFilter=n?ae:t===`sky`?j:de,n&&(e.magFilter=ae),e)).catch(()=>(console.warn(`Lighting unavailable for room`,r),Q.delete(r),null)));let i=Q.get(r);if(Q.delete(r),Q.set(r,i),Q.size>18){let e=Q.keys().next().value,t=Q.get(e);Q.delete(e),t.then(e=>e?.dispose())}return i}var nf=`
uniform sampler2D transport,skyVisibility;
uniform float hasSkylight;
uniform vec3 extent;
uniform float bounce,exterior,gridBase,diffuseGain;
varying vec3 roomPoint;
vec2 atlasSize(){
  return vec2(textureSize(transport,0));
}
// Both maps see the same geometry. Subtract the first ray's clear view
// of the sky before adjusting the indirect exposure. Keep the sky colour,
// including light through stained glass, when the player holds G.
vec4 receiveLight(vec3 encoded,vec4 cover){
  vec3 total=6.*encoded*encoded;
  vec3 sky=min(total,6.*cover.rgb*cover.rgb)*hasSkylight;
  vec3 reflected=total-sky;
  float level=dot(reflected,vec3(.2126,.7152,.0722));
  // Recover low-level transfer on dark stone. Roll off the gain where
  // the return is already bright, particularly on pale sunlit plaster.
  float lift=mix(2.94,.24,exterior)/(1.+11.*level);
  float access=clamp((cover.a-.125)/.875,0.,1.);
  return vec4(sky+reflected*(1.+lift)*diffuseGain,access);
}
vec4 faceLight(vec3 p,float face){
  vec2 uv=vec2(p.x+face*28.,p.z+28.*floor(p.y));
  vec2 a=uv/atlasSize(),b=(uv+vec2(0.,28.))/atlasSize();
  float w=fract(p.y);
  vec3 t=mix(textureLod(transport,a,0.).rgb,textureLod(transport,b,0.).rgb,w);
  vec4 cover=mix(textureLod(skyVisibility,a,0.),textureLod(skyVisibility,b,0.),w);
  return receiveLight(t,cover);
}
// The closest static surface on each of the six projections has its
// own indirect light and a distance in A. Validate depth and orientation
// before replacing the general volume lookup. This preserves lighting on
// free-standing and moving props that pass in front of a baked surface.
vec4 surfaceLight(vec4 current,vec3 geometric){
  if(atlasSize().y<1484.)return current;
  vec3 q=abs(geometric);
  float incidence=max(q.x,max(q.y,q.z));
  if(incidence<=.63)return current;
  float side,limit,depth;
  vec2 uv;
  if(q.y>=max(q.x,q.z)){
    side=geometric.y>0.?5.:4.;
    limit=side<5.?extent.y+gridBase-1.71:1.71-gridBase;
    depth=(side<5.?1.:-1.)*(roomPoint.y-1.71);
    uv=.5+.5*roomPoint.xz/extent.xz;
  }else{
    bool onX=q.x>q.z;
    side=onX?step(geometric.x,0.):2.+step(geometric.z,0.);
    limit=onX?extent.x:extent.z;
    depth=onX?-sign(geometric.x)*roomPoint.x:-sign(geometric.z)*roomPoint.z;
    uv=vec2(.5+.5*(onX?roomPoint.z/extent.z:roomPoint.x/extent.x),(roomPoint.y-gridBase)/extent.y);
  }
  if(depth<.002||depth>limit||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return current;
  vec2 region=vec2(168.,side<4.?112.:168.);
  vec2 at=clamp(uv*region,vec2(.5),region-.5);
  at.y+=(side<4.?700.+side*112.:1148.+(side-4.)*168.);
  vec4 s=textureLod(transport,at/atlasSize(),0.);
  float error=abs((s.a-.22)*limit/.78-depth);
  float w=smoothstep(.63,.919,incidence)*(1.-smoothstep(.014+.002*limit,.045+.006*limit,error));
  if(w<=0.)return current;
  vec4 cover=textureLod(skyVisibility,at/atlasSize(),0.);
  return mix(current,receiveLight(s.rgb,cover),w*.946);
}
vec4 bounced(vec3 wn,vec3 geometric) {
  vec3 samplePoint=(roomPoint+wn*.21-vec3(0.,gridBase,0.))/extent;
  float radius=max(abs(samplePoint.x),abs(samplePoint.z));
  vec4 farLight=vec4(vec3(.53,.59,.69)*exterior,1.);
  // A floor texel has its own irradiance. Distant forest and ridges
  // fall entirely outside the volume. Neither needs twelve probe reads.
  if(radius>=1.38)return farLight;
  float floorMix=(1.-smoothstep(.032,.176,abs(roomPoint.y)))*smoothstep(.55,.93,geometric.y);
  vec4 value=vec4(0.);
  if(floorMix<1.){
    vec3 p=clamp(samplePoint*vec3(14.,16.,14.)+vec3(14.,-.5,14.),vec3(.5,0.,.5),vec3(27.5,14.999,27.5));
    value=faceLight(p,step(wn.x,0.))*wn.x*wn.x+
      faceLight(p,2.+step(wn.y,0.))*wn.y*wn.y+faceLight(p,4.+step(wn.z,0.))*wn.z*wn.z;
  }
  if(floorMix>.0){
    vec2 uv=roomPoint.xz/extent.xz*.5+.5;
    vec2 at=(clamp(uv*168.,.5,167.5)+vec2(0.,448.))/atlasSize();
    vec3 ground=textureLod(transport,at,0.).rgb;
    value=mix(value,receiveLight(ground,textureLod(skyVisibility,at,0.)),floorMix);
  }
  if(floorMix<.995)value=surfaceLight(value,geometric);
  return mix(farLight,value,1.-smoothstep(1.,1.38,radius));
}

vec3 incidentReflection(vec3 r,float rough,vec3 normalWorld) {
  vec3 upper=vec3(extent.x,extent.y+gridBase,extent.z);
  vec3 lower=vec3(-extent.x,gridBase-.12,-extent.z);
  vec3 d=(mix(lower,upper,step(vec3(0.),r))-roomPoint)/(sign(r)*max(abs(r),vec3(.00001))+vec3(.000001));
  float travel=max(0.,min(min(d.x,d.y),d.z));
  vec3 probeRay=normalize(roomPoint+travel*r-vec3(0.,1.81,.97));
  probeRay=normalize(mix(probeRay,r,exterior*.8));
  vec2 uv=vec2(atan(probeRay.x,-probeRay.z)/6.2831853,asin(clamp(probeRay.y,-1.,1.))/3.141593)+.5;
  float lod=rough*4.2;
  vec2 edge=vec2(.5*exp2(lod))/vec2(168.,84.);
  uv=clamp(uv,edge,1.-edge);
  vec3 c=textureLod(transport,vec2(uv.x,(616.+uv.y*84.)/atlasSize().y),lod).rgb;
  #ifdef COARSE_GLOSS
    return c*c*8.;
  #else
    return nearbyReflection(roomPoint+normalWorld*.034,r,rough,c*c*8.);
  #endif
}
`,rf=`
  float topStep=smoothstep(3.12,4.56,roomPoint.y)
    *(1.-smoothstep(.81,1.03,abs(roomPoint.x+4.035)))*smoothstep(3.3,4.8,roomPoint.z);
  // Do not shade the garden seen through the kitchen windows.
  float bay=step(abs(roomPoint.x+3.7),3.04)*step(abs(roomPoint.z-2.4),6.1);
  float loftShade=bay*max(topStep,smoothstep(4.04,4.64,roomPoint.y));
  outgoingLight*=mix(vec3(1.),vec3(.022,.031,.049),loftShade);
`,af=`
uniform sampler2D wetView;
uniform mat4 wetMatrix;
uniform float hasView,moisture;
uniform vec2 catchment;
`,of=`
#define VARNISH
vec3 boardTap(vec2 uv,float lod){
  vec3 value=textureLod(wetView,clamp(uv,.002,.998),lod).rgb;
  float luminance=dot(value,vec3(.2126,.7152,.0722));
  return value/(1.+.68*max(luminance-.54,0.));
}
vec3 boardLobe(vec2 uv,float roughness,float ndv){
  float radius=clamp((roughness-.1)*.052,.003,.022);
  vec2 spread=vec2(0.,radius*(1.-ndv*.395));
  float footprint=float(textureSize(wetView,0).y)*radius*1.42;
  float lod=clamp(log2(max(1.,footprint)),0.,4.);
  return .32*boardTap(uv,lod)
    +.239*(boardTap(uv-spread,lod)+boardTap(uv+spread,lod))
    +.101*(boardTap(uv-spread*2.,lod)+boardTap(uv+spread*2.,lod));
}
`,sf=`
  vec3 architecturalNormal=inverseTransformDirection(normal,viewMatrix);
  vec3 an=abs(architecturalNormal);
  vec2 layerUV = an.y>max(an.x,an.z)?roomPoint.xz:vec2(an.x>an.z?roomPoint.z:roomPoint.x,roomPoint.y);
  #ifdef POLISH
    layerUV+=catchment;
  #endif
  vec4 irregular=texture2D(scaleNoise,layerUV*.156+vec2(.331,.676));
  vec4 detail=texture2D(scaleNoise,layerUV*.633);
  float dirt=irregular.b*.63+detail.b*.27+detail.g*.1;
  // Dirt around a skirting board, mineral tracks under masonry and run-off.
  float skirt=(1.-smoothstep(.0,.22+irregular.a*.52,roomPoint.y))*(1.-smoothstep(.0,.64,an.y));
  float run=texture2D(scaleNoise,layerUV*vec2(.41,.036)).g;
  diffuseColor.rgb*=clamp(.62+.71*dirt+.08*irregular.a,.53,1.18);
  diffuseColor.rgb*=1.-skirt*(.24+.48*run);
  roughnessFactor=clamp(roughnessFactor+(detail.g-.5)*.125,.12,.99);
  #ifdef ERODED
    float flow=smoothstep(.44,.74,run*.7+irregular.b*.47-.07);
    float moss=smoothstep(.49,.71,dirt+.19*skirt+.085*flow);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.52,.37),.72*moss);
    diffuseColor.rgb*=1.-flow*.28;
    roughnessFactor=clamp(roughnessFactor-flow*.28,.16,.96);
  #endif
  #ifdef POLISH
    float pools=irregular.b*.746+detail.b*.171+.041*detail.g+.042*irregular.g;
    #ifdef TREADS
      vec2 scuffUV=roomPoint.xz*vec2(windowSide,-1.)*(1./12.)+.5;
      vec3 scars=texture2D(treads,scuffUV).rgb;
      float breakage=smoothstep(.02,.8,scars.r*(1.04+.33*detail.r));
      float traffic=smoothstep(.013,.726,scars.g)*(.47+.63*detail.g);
      float damp=smoothstep(.264,.811,scars.b+detail.a*.419-.258);
      pools+=damp*.127;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.414,.283,.163),traffic);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.43,.58,.416),damp*.47);
      diffuseColor.rgb*=1.-.811*breakage;
      roughnessFactor=mix(roughnessFactor,.749,clamp(traffic+breakage,.0,1.));
    #endif
    #ifdef DEBRIS
      float contact=texture2D(stoneDust,roomPoint.xz/14.+.5).r;
      contact*=smoothstep(.41,.83,architecturalNormal.y)*(1.-smoothstep(.02,.121,abs(roomPoint.y)));
      diffuseColor.rgb*=1.-.793*contact;
      pools-=.135*contact;
      roughnessFactor=mix(roughnessFactor,.823,contact);
    #endif
    float puddle=smoothstep(.695-.37*moisture,.737-.37*moisture,pools)*smoothstep(.18,.46,moisture)*smoothstep(.75,.99,architecturalNormal.y);
    #ifdef IMPACTS
      float pool;
      vec2 disturbed=capillarySlope(roomPoint.xz,dirt-.51,pool);
      float levelFloor=smoothstep(.92,.995,architecturalNormal.y)*(1.-smoothstep(.014,.13,abs(roomPoint.y)));
      puddle=max(puddle,levelFloor*pool);
      disturbed*=levelFloor*puddle;
    #endif
    diffuseColor.rgb*=1.-puddle*.4;
    roughnessFactor=mix(roughnessFactor,.074+.052*detail.g,puddle);
  #endif
`,cf=`
  vec3 w=pow(abs(dermisNormal),vec3(3.));
  w/=max(.001,w.x+w.y+w.z);
  vec4 pigmentation=texture2D(scaleNoise,dermis.yz*.84)*w.x
    +texture2D(scaleNoise,dermis.zx*.84)*w.y
    +texture2D(scaleNoise,dermis.xy*.84)*w.z;
  vec4 fine=texture2D(scaleNoise,dermis.xy*1.82+dermis.zz*vec2(.69,-.75));
  float spot=smoothstep(.57,.76,pigmentation.g*.8+fine.g*.25);
  float flushed=smoothstep(.39,.77,.6*pigmentation.b+.44*fine.a);
  diffuseColor.rgb*=mix(vec3(.79,.82,.86),vec3(1.17,.922,.76),flushed);
  diffuseColor.rgb*=clamp(1.+.63*(pigmentation.a-.5)+.47*(fine.g-.5)-.492*spot,.28,1.16);
  roughnessFactor=clamp(.49+.25*pigmentation.b-.103*flushed+.13*(fine.g-.5),.28,.81);
  // Resolve a height-field perturbation in the tangent plane. The
  // hardware mip chain flattens this detail before it can sparkle.
  float relief=(fine.r*.37+fine.g*.48+pigmentation.g*.32)*.252;
  vec3 dx=normalize(dFdx(-vViewPosition)),dy=normalize(dFdy(-vViewPosition));
  vec3 r1=cross(dy,normal),r2=cross(normal,dx);
  float orientation=dot(dx,r1);
  vec3 change=dFdx(relief)*r1+dFdy(relief)*r2;
  normal=normalize(max(.21,abs(orientation))*normal-sign(orientation)*change);
`,lf=`
  vec3 worldN=inverseTransformDirection(normal,viewMatrix);
  vec3 lineOfSight=normalize(cameraPosition-roomPoint);
  // Interpolated unit vectors can produce 1 + one ulp at normal incidence.
  // GLSL pow(x,5.) is undefined even for a microscopically negative x.
  float ndv=clamp(dot(worldN,lineOfSight),0.,1.);
  vec3 reflected=reflect(-lineOfSight,worldN);
  vec3 coat=incidentReflection(reflected,material.roughness,worldN)*bounce;
  vec3 specTint=mix(vec3(.038),diffuseColor.rgb,metalnessFactor);
  specTint=mix(specTint,vec3(1.),pow(1.-ndv,5.));
  #ifdef POLISH
    vec4 planarProjection=wetMatrix*vec4(roomPoint,1.);
    vec2 st=planarProjection.xy/max(.001,planarProjection.w)*.5+.5;
    #ifdef VARNISH
      // Maximum scanline offset .044 + .00175 + 2*.022 < .091.
      vec2 warp=worldN.xz*.044+.0035*(detail.ga-.5);
      vec3 film=boardLobe(st+warp,roughnessFactor,ndv);
    #else
      vec2 warp=worldN.xz*mix(.089,.017,puddle)+.0035*(detail.ga-.5);
      vec3 film=textureLod(wetView,clamp(st+warp,.002,.998),clamp((roughnessFactor-.1)*5.,0.,4.)).rgb;
    #endif
    float border=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
    float coverage=hasView*smoothstep(.0,.035,border)*smoothstep(.78,.97,architecturalNormal.y)*(1.-smoothstep(.1,.33,abs(roomPoint.y)));
    coat=mix(coat,film,coverage);
    specTint*=1.+puddle*1.1;
  #endif
  outgoingLight+=coat*specTint*(1.-smoothstep(.19,.93,material.roughness)*.96);
`;function uf(e,t){let n=e.clone();return n.userData[t]=!0,n}function df(e){return e?lt.normal_fragment_maps.replace(`mapN.xy *= normalScale;`,`
        roughnessFactor=clamp(roughnessFactor*(.37+.93*(mapN.z*.5+.5)),.11,.98);
        mapN.z=sqrt(max(.002,1.-dot(mapN.xy,mapN.xy)));
        mapN.xy *= normalScale;`):`#include <normal_fragment_maps>`}function ep(e,t,n,r,i,o,s){let c=t.room,l=e.userData.economy?`#define COARSE_GLOSS
`:rs,u=is(c),d={value:0};e.userData.resonance&&(e.userData.waft=e=>{d.value=e*.001});let f=new Set;e.traverse(p=>{if(!(p instanceof a)||(p.material instanceof v&&p.material.uniforms.highlights&&(p.material.uniforms.highlights.value=i),p.material instanceof v&&p.material.userData.panorama&&(p.material.uniforms.transport.value=n,p.material.uniforms.hasTransport.value=+!!n),!(p.material instanceof U)||f.has(p.material)))return;let m=p.material;f.add(m);let h=ic(m.map?.name||``)&&!!m.normalMap,g=!!m.userData.polish,_=g&&m.map?.name===`wood_floor_worn`,y=!!m.userData.erosion,b=!!m.userData.print,x=m.userData.sandCut,S=!!m.userData.skin,C=m.userData.spar,w=g?e.userData.impacts?.waves:void 0,T=g&&!!e.userData.contact,E=!!m.userData.windowSide&&!!e.userData.treads,D=!!m.userData.vinyl,O=!!m.userData.sawn,k=m.userData.gilding,A=m.userData.pane,V=!!m.userData.enamel,M=g||y||m.userData.wear||b||V,X=m.userData.tile,Z=!!e.userData.resonance&&g,F=!!m.userData.outcrop&&h,L=h&&(y||F||X&&M&&!g)&&du(m.map.name),R=h&&M&&!b&&!S&&su(m.map.name)&&m.normalMap.name===m.map.name+`.nr`,z=M&&e.userData.tide,ee=M&&(x||m.map?.name===`damp_beach_sand_02`)&&e.userData.tracks,B=m.userData.bedding,te=X&&h&&!L&&!b&&!R&&!e.userData.economy&&m.normalMap.name===m.map.name+`.nr`?us[m.map.name]:void 0,j=[`transport`,c===27,!!m.userData.modelMap,!!k,O,!!A,!!ee,!!e.userData.economy,!!te,C,D,!!z,V,!!x,w?.length,T,E,L,F,!!R,!!B,S,Z,b,h,g,_,y,!!M,!!X,!!m.userData.quarterTurn].join(`.`);m.customProgramCacheKey=()=>j,m.onBeforeCompile=a=>{if(Object.assign(a.uniforms,{skyVisibility:{value:s||N},hasSkylight:{value:s&&n?1:0},transport:{value:n||N},highlights:{value:i||N},extent:{value:t.bound},gridBase:{value:t.bottom},bounce:{value:+!!n},exterior:{value:+!!t.outdoors},scaleNoise:{value:N},moisture:{value:t.wet},pulse:d,diffuseGain:o,catchment:{value:u},...r.uniforms}),a.fragmentShader=a.fragmentShader.replace(`#include <lights_pars_begin>`,na),a.vertexShader=`varying vec3 roomPoint;
`+a.vertexShader.replace(`#include <project_vertex>`,`
        #include <project_vertex>
        vec4 surfacePoint = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          surfacePoint=instanceMatrix*surfacePoint;
        #endif
        roomPoint=(modelMatrix*surfacePoint).xyz;
      `),ee&&(a.uniforms.trackMap={value:ee},a.fragmentShader=`uniform highp sampler2D trackMap;
`+a.fragmentShader),x&&(a.uniforms.sandCut=x,a.fragmentShader=`uniform float sandCut;
`+a.fragmentShader),B&&(a.uniforms.bedDip={value:B},a.fragmentShader=`uniform vec3 bedDip;
`+a.fragmentShader),X&&(a.uniforms.meters={value:X},L?a.fragmentShader=`#define ROCK_TILE
uniform vec2 meters;
`+a.fragmentShader.replace(`#include <map_fragment>`,``):a.vertexShader=`uniform vec2 meters;
`+a.vertexShader.replace(`#include <logdepthbuf_vertex>`,`
          vec3 planeNormal=abs(inverseTransformDirection(normalize(transformedNormal),viewMatrix));
          vec2 masonryUV=planeNormal.y>max(planeNormal.x,planeNormal.z)?roomPoint.xz:
            vec2(planeNormal.x>planeNormal.z?roomPoint.z:roomPoint.x,roomPoint.y);
          ${m.userData.quarterTurn?`masonryUV=masonryUV.yx;`:``}
          #ifdef USE_MAP
          vMapUv=masonryUV/meters;
          #endif
          #ifdef USE_NORMALMAP
          vNormalMapUv=masonryUV/meters;
          #endif
          #include <logdepthbuf_vertex>
        `)),z&&(a.uniforms.tide={value:z},a.fragmentShader=`uniform vec2 tide;
`+a.fragmentShader),w&&(a.uniforms.impacts={value:w},a.fragmentShader=`#define IMPACTS `+w.length/4+`
`+oa+a.fragmentShader),T&&(a.uniforms.stoneDust={value:e.userData.contact},a.fragmentShader=`#define DEBRIS
uniform sampler2D stoneDust;
`+a.fragmentShader),E&&(a.uniforms.treads={value:e.userData.treads},a.uniforms.windowSide={value:m.userData.windowSide},a.fragmentShader=`#define TREADS
uniform sampler2D treads;
uniform float windowSide;
`+a.fragmentShader),V||A){A?(a.uniforms.paneSize={value:A},a.uniforms.reveal={value:m.userData.reveal}):a.uniforms.roundEdges={value:+(m.userData.enamel===1)};let e=`varying vec2 joinery;
`;a.vertexShader=e+a.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
joinery=uv;`),a.fragmentShader=e+(A?`uniform vec4 paneSize;
uniform vec3 reveal;
`:`uniform float roundEdges;
`)+a.fragmentShader}if(C){let e=`varying vec3 crystal;
`,t=C===`needle`?`position+vec3(0.,.5,0.)`:`position`;a.vertexShader=e+a.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
crystal=`+t+`;`),a.fragmentShader=e+a.fragmentShader}if(S){let e=`varying vec3 dermis,dermisNormal;
`;a.vertexShader=e+a.vertexShader.replace(`#include <begin_vertex>`,`
          #include <begin_vertex>
          dermis=position;
          dermisNormal=normal;
        `),a.fragmentShader=e+a.fragmentShader}if(k){let e=`varying vec4 pressUV;
`;a.uniforms.goldLeaf={value:k},a.vertexShader=e+`attribute vec4 tooling;
`+a.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
pressUV=tooling;`),a.fragmentShader=e+`uniform sampler2D goldLeaf;
`+a.fragmentShader.replace(`#include <metalnessmap_fragment>`,ii)}b&&(a.uniforms.faded={value:m.userData.print},a.fragmentShader=`uniform float faded;
`+a.fragmentShader.replace(`#include <map_fragment>`,`
          #include <map_fragment>
          vec4 speck=texture2D(scaleNoise,roomPoint.xy*.51+roomPoint.zy*.43+roomPoint.xz*.231);
          diffuseColor.a*=1.-faded*smoothstep(.51,.756,speck.r*.369+speck.g*.57+speck.a*.18);
          diffuseColor.rgb*=.69+.47*speck.b;
        `));let f=L?td.replace(`#include <normal_fragment_maps>`,df(!0)):df(h);if(te){let[e,t,n,r]=te,i=Math.min(.001*r,Math.min(X.x,X.y)*.014);a.uniforms.reliefScale={value:new I(i,(n-t)/(n-e))},a.fragmentShader=a.fragmentShader.replace(`#include <normalmap_pars_fragment>`,`#include <normalmap_pars_fragment>
`+cs).replace(`#include <map_fragment>`,ls),f=f.replaceAll(`texture2D( normalMap, vNormalMapUv ).xyz`,`surfaceData`)}F&&(a.uniforms.surveyOrigin={value:e.userData.surveyOrigin||new G},a.fragmentShader=`uniform vec3 surveyOrigin;
`+a.fragmentShader,f+=nd),(R||L)&&(a.fragmentShader=a.fragmentShader.replace(`#include <normalmap_pars_fragment>`,`#include <normalmap_pars_fragment>
`+cu),L||(a.fragmentShader=a.fragmentShader.replace(`#include <map_fragment>`,lu),f=f.replaceAll(`texture2D( normalMap, vNormalMapUv ).xyz`,`poreTexture`))),m.userData.modelMap&&(a.fragmentShader=a.fragmentShader.replace(`#include <map_fragment>`,ud));let p=Z?`
        vec2 d=roomPoint.xz-vec2(-1.723,-.93);
        float r=length(d);
        float front=fract(r*.204-pulse*.697);
        float ripple=sin(front*64.)*smoothstep(.0,.24,front)*(1.-smoothstep(.25,.96,front));
        vec2 offset=ripple*normalize(d+vec2(.000001))*.067*puddle;
        normal=normalize(normal+mat3(viewMatrix)*vec3(offset.x,0.,offset.y));
      `:``;a.fragmentShader=l+nf+(Z?`uniform float pulse;
`:``)+(M||S||D||C||A?`uniform sampler2D scaleNoise;
`:``)+(g?`#define POLISH
`+af+(_?of:``):``)+(y?`#define ERODED
`:``)+a.fragmentShader.replace(`#include <normal_fragment_maps>`,(M?sf:``)+f+(D?io:``)+(V?la:``)+(A?da:``)+(O?ro:``)+(x?ao:``)+(B?ed:``)+(S?cf:``)+(z?sa:``)+(ee?ns:``)+(g?`
        #ifdef TREADS
          // Tilt each broken lip into its fissure. Floodwater smooths
          // the underlying relief and reflects through the same normal.
          vec2 pixelStep=vec2(1./1536.,0.);
          float edgeX=texture2D(treads,scuffUV+pixelStep.xy).r-texture2D(treads,scuffUV-pixelStep.xy).r;
          float edgeZ=texture2D(treads,scuffUV+pixelStep.yx).r-texture2D(treads,scuffUV-pixelStep.yx).r;
          normal=normalize(normal+.391*mat3(viewMatrix)*vec3(windowSide*edgeX,0.,-edgeZ));
        #endif
        normal=normalize(mix(normal,normalize(mat3(viewMatrix)*vec3(0.,1.,0.)),.91*puddle));
        #ifdef IMPACTS
          normal=normalize(normal+mat3(viewMatrix)*vec3(disturbed.x,0.,disturbed.y));
        #endif
      `+p:``)).replace(`#include <lights_fragment_begin>`,`
        // The environment and planar reflection lookups are prefiltered.
        // Account for the footprint once, only on direct light sources.
        #if defined(USE_NORMALMAP_TANGENTSPACE) && !defined(ROCK_TILE)
          float surfaceWidth=material.roughness;
          ${ie.replaceAll(`roughnessFactor`,`material.roughness`)}
          material.roughness=min(1.,material.roughness);
        #endif
        #include <lights_fragment_begin>
        #if defined(USE_NORMALMAP_TANGENTSPACE) && !defined(ROCK_TILE)
          material.roughness=surfaceWidth;
        #endif
      `).replace(`#include <lights_fragment_maps>`,`
        #include <lights_fragment_maps>
        vec3 indirectDirection=inverseTransformDirection(normal,viewMatrix);
        vec4 energy=bounced(indirectDirection,inverseTransformDirection(nonPerturbedNormal,viewMatrix));
        // Reduce only the hemisphere fill in contact with nearby walls.
        // Baked transfer already includes visibility along each ray.
        float openWeight=mix(.148+.661*energy.a,.352+.648*energy.a,exterior);
        irradiance*=mix(1.,openWeight,hasSkylight);
        irradiance+=mix(mix(vec3(.32,.38,.47),vec3(.69,.75,.83),exterior),energy.rgb,bounce);
      `).replace(`#include <opaque_fragment>`,lf+(C?ui:``)+(c===27?rf:``)+`
#include <opaque_fragment>`),c===27&&(a.fragmentShader=a.fragmentShader.replace(`#include <fog_fragment>`,lt.fog_fragment.replace(`fogColor`,`(fogColor*(1.-.91*loftShade))`)))},m.userData.cornea&&ci(m)})}function tp(e,t){return{...e,random:()=>(t=Math.imul(1664525,t)+0x3c6ef35f>>>0)/4294967296}}function np(e,t,n=t,r=`wear`){let i=uf(e,r);return i.userData.tile=new I(t,n),i}function rp(e,t,n,r,i,o){let s=new a(t,n);return s.position.set(r,i,o),s.castShadow=s.receiveShadow=!0,e.add(s),s}function ip(e,t,n,r,i,a,o,s,c=.015){return rp(e,new rn(a,o,s,1,c),t,n,r,i)}function ap(e,t,n,r,i,a,o=24){return rp(e,new it(a.map(([e,t])=>new I(e,t)),o),t,n,r,i)}function $(e,t,n,r,i=16,a=7){let o=new ue(n.map(([e,t,n])=>new G(e,t,n)));return rp(e,new sr(o,i,r,a,!1),t,0,0,0)}function op(e,t,n,r,i,a,o,s=28){return rp(e,new F(a,o,7,s),t,n,r,i)}function sp(e,t,n,r,i,a){let o=new G(...r),s=new G(...i),c=o.clone().lerp(s,.5),l=e.mesh(t,e.cyl,n,c.x,c.y,c.z,a,o.distanceTo(s),a);return l.quaternion.setFromUnitVectors(new G(0,1,0),s.sub(o).normalize()),l}function cp(e,t,n,r,i,a,o=8){let s=new M(i,a,o);return s.position.set(t,n,r),e.add(s),s}function lp(e,t=4){let n=new ot({color:e});return n.color.multiplyScalar(t),n}function up(e,t,n,r,i,a,o,s){let{box:c,mat:l,mesh:u,group:d}=e,f=d(t,n,r,i),p=l(3155228),m=l(0xbf8739);c(f,p,0,0,0,a+.21,o+.21,.046);let h=new U({map:cl(`art-`+s),roughness:.56,color:0xfff5e1});u(f,new sn,h,0,0,.031,a,o,1);for(let e of[-1,1]){for(let[t,n,r]of[[.005,.027,.071],[.05,.08,.035],[.091,.034,.057],[.118,.018,.078]])c(f,t===.05?p:m,0,e*(o*.5+t),r,a+2*t+n,n,.04),c(f,t===.05?p:m,e*(a*.5+t),0,r,n,o+2*t,.04);for(let t=0;t<4;t++){let n=c(f,m,e*(a*.5+.066),o*.5+.06,.068,.022,.17,.042);n.rotation.z=t*Math.PI*.25}}return f}function dp(e,t,n,r,i,a,o,s,c,l=17){let u=e.group(t,r,i,a);for(let t=0;t<l;t++){let r=(t+.018)*Math.PI/l,i=(t+.982)*Math.PI/l,a=o+s*(t===(l-1)/2?1.27:1),d=new et;d.moveTo(o*Math.cos(r),o*Math.sin(r)),d.lineTo(a*Math.cos(r),a*Math.sin(r)),d.lineTo(a*Math.cos(i),a*Math.sin(i)),d.lineTo(o*Math.cos(i),o*Math.sin(i)),d.closePath();let f=rp(u,new p(d,{depth:c,bevelSegments:1,bevelThickness:.012,bevelSize:.007}),n,0,0,-c*.5+(e.random()-.5)*.025);f.scale.z=t===(l-1)/2?1.13:1}return u}function em(e,t,n,r,i=.3,a=0,o=0){let{scene:s,mesh:c,random:l,rock:u}=e;for(let d=0;d<t;d++){let t=l()*Math.PI*2,f=n*(1-l()**2*i),p=.016+l()**4*.26,m=p*(.19+.41*l()),h=a+Math.sin(t)*f,g=o+Math.cos(t)*f;cn(e,h,g,p);let _=c(s,u,r[d%r.length],h,m*.19,g,p,m,p*(.38+.79*l()));_.rotation.set((l()-.5)*.54,t*3,l()*.33),_.castShadow=p>.15,_.userData.noBake=!0}}function tm(e){let t=new Set,n=new Set,r=new Set,i=e=>{e instanceof rr&&!e.isRenderTargetTexture&&n.add(e)};e.traverse(e=>{if(e instanceof a||e instanceof f||e instanceof st||e instanceof tr){r.add(e.geometry);for(let n of Array.isArray(e.material)?e.material:[e.material])t.add(n);e.customDepthMaterial&&t.add(e.customDepthMaterial),e instanceof Z&&e.dispose(),`getRenderTarget`in e&&typeof e.getRenderTarget==`function`&&e.getRenderTarget().dispose()}else(e instanceof tn||e instanceof ee||e instanceof M)&&(e.shadow.dispose(),e.shadow.map=null)});for(let e of t){for(let t of Object.values(e))i(t);if(e instanceof v)for(let t of Object.values(e.uniforms))i(t.value);e.dispose()}r.forEach(e=>e.dispose()),n.forEach(e=>e.dispose())}function nm(e){e.debug.checkShaderErrors=!1;let t=new WeakSet;return()=>{let n=e.info.programs;if(!n)return;let r=e.getContext();for(let e of n){let n=e.program;if(n&&!t.has(n)){if(r.isContextLost())return;t.add(n),r.getProgramParameter(n,r.LINK_STATUS)===!1&&console.error(`Shader failed to link`,e.name,r.getProgramInfoLog(n))}}}}function rm(e){let t=e.extensions.has(`KHR_parallel_shader_compile`),n=new k(1,1,{type:_,depthBuffer:!1}),r=new WeakMap,i=()=>new Promise(e=>setTimeout(e,0));return async(o,s,c)=>{if(!t)return;let l=e.getRenderTarget(),u;try{c&&e.setRenderTarget(n),u=e.compileAsync(o,s)}finally{e.setRenderTarget(l)}let d=new Set;o.traverseVisible(e=>{if(!(e instanceof a))return;let t=e.material;for(let e of[t.map,t.normalMap,t.roughnessMap,t.emissiveMap,t.alphaMap])e?.image&&!e.isRenderTargetTexture&&r.get(e)!==e.version&&d.add(e)});let f=performance.now();for(let t of d)e.initTexture(t),r.set(t,t.version),performance.now()-f>7&&(await i(),f=performance.now());await u}}var im=`
  uniform bool extended;
  vec3 encodeLight(vec3 light){
    vec3 l=clamp(light,0.,4.);
    vec3 upper=.17883277*log(max(vec3(.0001),3.*l-.28466892))+.55991073;
    return mix(sqrt(.75*l),upper,greaterThan(l,vec3(1./3.)));
  }
`,am=`
  @group(0) @binding(0) var encoded: texture_2d<f32>;
  @vertex
  fn corner(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
    let points=array(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.));
    return vec4f(points[i],0.,1.);
  }
  @fragment
  fn light(@builtin(position) p:vec4f)->@location(0) vec4f{
    let c=textureLoad(encoded,vec2i(p.xy),0).rgb;
    let high=(exp((c-vec3f(.55991073))/.17883277)+vec3f(.28466892))/3.;
    return vec4f(select(c*c/.75,high,c>vec3f(.5)),1.);
  }
`;async function om(e,t){let n=t.getContext(`webgpu`);if(!n?.getConfiguration)throw Error(`WebGPU presentation unavailable`);let r=`rgba16float`;if(n.configure({device:e,format:r,colorSpace:`srgb`,alphaMode:`opaque`,toneMapping:{mode:`extended`}}),n.getConfiguration()?.toneMapping?.mode!==`extended`)throw Error(`Extended output unavailable`);let i=e.createShaderModule({code:am}),a=await e.createRenderPipelineAsync({layout:`auto`,vertex:{module:i,entryPoint:`corner`},fragment:{module:i,entryPoint:`light`,targets:[{format:r}]}}),o,s;return{draw:function(r){let{width:i,height:c}=r;if(!i||!c||Math.max(i,c)>e.limits.maxTextureDimension2D)throw Error(`Unsupported drawing buffer`);o&&o.width===i&&o.height===c||(o?.destroy(),t.width=i,t.height=c,o=e.createTexture({size:[i,c],format:`rgba8unorm`,usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),s=e.createBindGroup({layout:a.getBindGroupLayout(0),entries:[{binding:0,resource:o.createView()}]})),e.queue.copyExternalImageToTexture({source:r},{texture:o},[i,c]);let l=n.getCurrentTexture(),u=e.createCommandEncoder(),d=u.beginRenderPass({colorAttachments:[{view:l.createView(),loadOp:`clear`,clearValue:[0,0,0,1],storeOp:`store`}]});d.setPipeline(a),d.setBindGroup(0,s),d.draw(3),d.end(),e.queue.submit([u.finish()])},close:()=>{o?.destroy(),n.unconfigure()}}}function sm(e,t){let n=matchMedia(`(dynamic-range: high)`),r=!1,i=0,a=!1,o,s,c,l=()=>!!navigator.gpu&&n.matches;function u(){i++,c?.remove(),c=void 0,o?.close(),o=void 0,s?.destroy(),s=void 0,t()}function d(){a=!0,u()}async function f(){if(u(),a=!1,!r||!l())return;let e=i,n=()=>e===i;try{let e=await navigator.gpu.requestAdapter({powerPreference:`high-performance`});if(!n())return;if(!e||e.info?.isFallbackAdapter)throw Error(`No hardware WebGPU adapter`);let r=await e.requestDevice();if(!n()){r.destroy();return}s=r;let i=()=>{n()&&d()};r.lost.then(i),r.addEventListener(`uncapturederror`,e=>{console.warn(`HDR presentation unavailable`,e.error.message),i()});let a=document.createElement(`canvas`);a.className=`display`,a.setAttribute(`aria-hidden`,`true`);let l=await om(r,a);if(!n()){l.close();return}c?.remove(),c=a,o=l,t()}catch{n()&&d()}}return n.addEventListener(`change`,f),{get supported(){return l()},get active(){return!!o},get failed(){return a},configure(e){(e!==r||a)&&(r=e,f())},present(t){if(t&&o&&c)try{return o.draw(e),c.isConnected||e.after(c),!0}catch{return d(),!1}return c?.remove(),!t}}}var cm=new Map,lm=`
  vec2 p=(vMapUv-.5)*vec2(256.,96.);
  float pixel=fwidth(p.y);
  float aa=max(.47,.51*pixel);
  // Hollow lozenge with a small gilt centre.
  vec2 q=abs(p-vec2(0.,11.));
  float edge=dot(q,vec2(.795,.607));
  float lozenge=max(1.59-abs(edge-10.54),3.7-edge);
  vec2 word=vec2(p.x,-p.y-27.);
  vec2 uv=word/vec2(224.,42.)+.5;
  float distance=(texture2D(map,clamp(uv,.0,1.)).r*255.-128.)/14.;
  float sdf=max(lozenge,distance+min(.39*pixel,.723));
  float coverage=smoothstep(-aa,aa,sdf);
  float halo=smoothstep(-aa-1.33*pixel,-.36*pixel,sdf);
  vec2 line=vec2(word.x*27./radius,word.y*1.72);
  float bed=max(exp(-dot(q,q)*.00186),exp(-dot(line,line)*.00125));
  float black=1.-(1.-.639*bed)*(1.-.729*halo);
  float opacity=coverage+black*(1.-coverage);
  // Premultiply locally so bright letters keep their edge on white sky.
  vec3 paint=mix(vec3(1.,.762,.347),vec3(1.,.919,.718),smoothstep(6.,10.,edge));
  vec3 mixed=mix(vec3(.002,.0018,.0016),paint,coverage/max(.0001,opacity));
  float inset=min(128.-abs(p.x),48.-abs(p.y));
  diffuseColor*=vec4(mixed,opacity*smoothstep(.5,10.,inset));
`;function um(e){let t=new l,n={value:null},r={value:0},i={value:!1};return{add:function(e,a){let{tx:o,radius:s}=function(e){let t=e.toUpperCase();if(!cm.has(t)){let e=document.createElement(`canvas`);e.width=448,e.height=84;let n=e.getContext(`2d`);n.font=`600 44px Cinzel, Georgia, serif`,n.textAlign=`center`,n.letterSpacing=`4.4px`,n.fillText(t,226,57);let r=n.measureText(t).width*.25+9,i=n.getImageData(0,0,448,84).data;function a(e){let t=new Float32Array(37632);for(let n=0;n<t.length;n++){let r=i[n*4+3]/255,a=e?r:1-r;t[n]=a===0?20:.5-a}for(let e of[1,-1])for(let n=e>0?1:82;n>0&&n<83;n+=e)for(let r=e>0?1:446;r>0&&r<447;r+=e){let i=n*448+r,a=i-448*e;t[i]=Math.min(t[i],t[i-e]+1,t[a]+1,t[a-1]+Math.SQRT2,t[a+1]+Math.SQRT2)}return t}let o=a(!0),s=a(!1),c=new Uint8Array(37632);for(let e=0;e<c.length;e++){let t=Math.max(0,s[e])-Math.max(0,o[e]);c[e]=L.clamp(128+Math.round(7*t),0,255)}cm.set(t,{ink:c,radius:r})}let{ink:n,radius:r}=cm.get(t),i=new O(n,448,84,S);return i.minFilter=i.magFilter=j,i.needsUpdate=!0,{tx:i,radius:r}}(a),c=new nr({map:o,transparent:!0,opacity:.94,fog:!1,toneMapped:!1,depthWrite:!1});c.customProgramCacheKey=()=>`wayfinding`,c.onBeforeCompile=e=>{e.uniforms.radius={value:s},e.uniforms.extended=i,e.uniforms.sceneDepth=n,e.uniforms.resolved=r,e.fragmentShader=`
        ${im}
        uniform sampler2D sceneDepth;
        uniform float resolved;
        uniform float radius;
      `+e.fragmentShader.replace(`#include <map_fragment>`,`
        if(resolved>.5){
          float d=texelFetch(sceneDepth,ivec2(gl_FragCoord.xy),0).r;
          if(gl_FragCoord.z>d+.000001)discard;
        }
        ${lm}
      `).replace(`#include <colorspace_fragment>`,`
        #include <colorspace_fragment>
        if(extended)gl_FragColor.rgb=encodeLight(outgoingLight);
      `)};let l=new tr(c);return l.userData.captionWidth=a.length,l.scale.set(1.48,.555,1),e.add(l),t.add(e),l},draw:function(a,o,s=!1){if(!t.children.length)return;let c=e.autoClear;try{e.autoClear=!1,i.value=s,n.value=o,r.value=+!!o,e.render(t,a)}finally{e.autoClear=c,n.value=null}},clear:function(){t.traverse(e=>{e instanceof tr&&(e.material.map?.dispose(),e.material.dispose())}),t.clear()},release:()=>tm(t)}}var dm=new WeakMap;function eh(e){let t=new le;for(let n of e)t.union(n.box);if(e.length<=8)return{box:t,parts:e};let n=t.getSize(new G),r=n.x>n.y&&n.x>n.z?`x`:n.y>n.z?`y`:`z`;e.sort((e,t)=>e.box.min[r]+e.box.max[r]-(t.box.min[r]+t.box.max[r]));let i=e.length>>1;return{box:t,children:[eh(e.slice(0,i)),eh(e.slice(i))]}}function th(e){let t=dm.get(e);if(t?.count===e.count)return t.branch;let n=[],r=new D;for(let t=0;t<e.count;t++){e.getMatrixAt(t,r);let i=e.geometry.boundingBox.clone().applyMatrix4(r);i.expandByScalar(1e-6),n.push({slot:t,box:i})}let i=eh(n);return dm.set(e,{branch:i,count:e.count}),i}function nh(){let e=new x,t=new I,n=new C,r=new a,i=new D,o=new b,s=new D,c=new G,l=0,u=[],d=[];e.layers.enable(1),e.firstHitOnly=!0;function f(t){let n=t.geometry.boundsTree,r=t.geometry.drawRange.count<(t.geometry.index?.count??t.geometry.attributes.position.count);n&&!r?n.raycastObject3D(t,e,u):t.raycast(e,u)}function p(t,r){return n.copy(t).applyMatrix4(r),n.distanceToPoint(e.ray.origin)<=e.far&&e.ray.intersectsSphere(n)}function m(e,t){e.getMatrixAt(t,i),r.matrixWorld.multiplyMatrices(e.matrixWorld,i),p(e.geometry.boundingSphere,r.matrixWorld)&&f(r)}function h(e){return e.containsPoint(o.origin)||!!o.intersectBox(e,c)&&c.distanceToSquared(o.origin)<=l}function g(e,t){if(h(t.box)){if(t.children)g(e,t.children[0]),g(e,t.children[1]);else for(let n of t.parts)h(n.box)&&m(e,n.slot)}}return{prepare:function(e,t){let n=t?new Set([...t.visible.map(e=>e.id),...t.exits.map(e=>e.dir)]):void 0,r=t?.exits.filter(e=>e.dir===`up`||e.dir===`down`);function i(e){if(!n||n.has(e))return e;if(e===177&&r?.length===1)return r[0].dir}d.length=0;let o=new Set;for(let t of e)t.traverse(e=>{if(o.has(e)||e.userData.distant||!(e instanceof a||e instanceof tr||e instanceof st))return;o.add(e);let t=e,n;for(;t&&!(n=t.userData.id&&i(t.userData.id));)t=t.parent;if(t&&n){if(e instanceof a){let t=e.geometry;t.boundingSphere||t.computeBoundingSphere(),t.boundingBox||t.computeBoundingBox(),e instanceof Z&&(e.boundingSphere||e.computeBoundingSphere(),e.userData.fixedInstances&&e.count>=12&&th(e)),!t.boundsTree&&!t.morphAttributes.position&&(t.index?.count??t.attributes.position.count)>1620&&(t.boundsTree=new ut(t,{indirect:!0,targetLeafSize:16}))}d.push({object:e,owner:t,id:n})}})},pick:function(n,i,h){e.far=14,e.setFromCamera(t.set(i,h),n);let _=0;for(let{object:t,owner:n,id:i}of d)if(n.visible&&t.layers.test(e.layers)){if(t instanceof Z){if(!p(t.boundingSphere,t.matrixWorld))continue;if(r.geometry=t.geometry,r.material=t.material,t.userData.fixedInstances&&t.count>=12)s.copy(t.matrixWorld).invert(),o.copy(e.ray).applyMatrix4(s),e.ray.at(e.far,c).applyMatrix4(s),l=o.origin.distanceToSquared(c)+1e-6,g(t,th(t));else for(let e=0;e<t.count;e++)m(t,e)}else t instanceof a?p(t.geometry.boundingSphere,t.matrixWorld)&&f(t):t.visible&&t.raycast(e,u);for(let n of u){if(t.userData.captionWidth&&n.uv){let e=n.uv.y<.413?.121+.033*Number(t.userData.captionWidth):.157;if(Math.abs(n.uv.x-.5)>e)continue}n.distance<e.far&&(_=i,e.far=n.distance)}u.length=0}return _}}}function rh(){let e=new Map,t=new Set;function n(){t.forEach(e=>e.dispose())}return{keep:function(n,r){if(!e.has(n)){let i=r();e.set(n,i),t.add(i)}return e.get(n)},has:e=>t.has(e),clear:function(){n(),e.clear(),t.clear()},release:n}}function ih(e,t,n){return e.stock?e.stock.keep(t,n):n()}var ah=Math.PI,oh=2*ah;function sh(){let e=document.createElement(`canvas`);e.width=e.height=768;let t=e.getContext(`2d`);t.translate(384,384),t.scale(.768,.768);let n=`#130f19`;function r(e,n=5){t.fillStyle=e,t.fill(),t.lineWidth=n,t.stroke()}function i(e,n,i,a,o=5){t.beginPath(),t.arc(e,n,i,0,oh),r(a,o)}function a(e,n,i=5){t.beginPath(),t.moveTo(e[0],e[1]);for(let n=2;n<e.length;n+=2)t.lineTo(e[n],e[n+1]);t.closePath(),r(n,i)}t.lineJoin=`round`,t.lineCap=`round`,t.strokeStyle=n,i(0,0,504,n),i(0,0,489,`#ffd475`,9),i(0,0,473,`#2d629b`);for(let e=0;e<32;e++)t.rotate(oh/32),a([0,469,38,435,0,404,-38,435],e%2?`#f9b342`:`#409fa7`),i(0,436,15,e%2?`#b5224b`:`#f8efc1`,4);i(0,0,407,`#fcba56`,7),i(0,0,393,`#17488d`);for(let e=0;e<16;e++){t.rotate(ah/8);let n=e%2==0,r=t.createLinearGradient(0,121,0,378);r.addColorStop(0,n?`#8083e6`:`#dc4232`),r.addColorStop(.58,n?`#2066ae`:`#9d1642`),r.addColorStop(1,n?`#58d9ef`:`#fa7544`),t.beginPath(),t.moveTo(0,86),t.bezierCurveTo(37,186,121,309,0,392),t.bezierCurveTo(-121,309,-37,186,0,86),t.fillStyle=r,t.fill(),t.lineWidth=7,t.stroke(),a([0,134,34,236,0,341,-34,236],n?`#e9c970`:`#75b7cc`),a([0,182,20,236,0,296,-20,236],n?`#b32840`:`#205d81`,4),i(0,350,18,n?`#f3df94`:`#fff1ce`),t.rotate(ah/16),a([0,289,42,362,0,387,-42,362],`#1fa29b`),i(0,349,14,`#fad274`,3),t.rotate(-ah/16)}i(0,0,159,`#e28827`,6),i(0,0,142,`#8c143b`);for(let e=0;e<8;e++)t.rotate(ah/4),a([0,193,36,61,0,21,-36,61],`#fff1ce`),a([0,193,36,61,0,21],`#eb9c35`,3);i(0,0,73,`#ffce63`,7),i(0,0,58,`#61e2eb`),t.beginPath();for(let e=0;e<=148;e++){let n=e*.091,r=5+e*.317;t.lineTo(r*Math.cos(n),r*Math.sin(n))}t.lineWidth=8,t.stroke();let{data:o}=t.getImageData(0,0,768,768),s=713,c=()=>(s=Math.imul(1664525,s)+0x3c6ef35f>>>0)/4294967296;for(let e=0;e<768;e++)for(let t=0;t<768;t++){let n=(e*768+t)*4,r=.926+.119*c()+.063*Math.sin(.057*t+.12*e+Math.cos(.047*e)*3.42)+.051*Math.sin(.013*t-.088*e);for(let e=0;e<3;e++)o[n+e]*=r;o[n+3]=255}let l=new O(new Uint8Array(o.buffer),768,768);return l.colorSpace=A,l.generateMipmaps=!0,l.minFilter=de,l.magFilter=j,l.anisotropy=4,l.needsUpdate=!0,l}function ch(e,t,n,r,i){let a=ih(e,`rose`,sh),{sun:o}=e.lightField,s=o.position.clone().sub(o.target.position);e.lightField.glazing={image:a,aperture:new E(t,n,r,i),slope:new I(s.x/s.y,s.z/s.y)};let c=new ot({map:a,side:2});c.color.setScalar(3.62);let l=e.mesh(e.scene,new se(i,128),c,t,n,r,1,1,1);l.rotation.x=ah/2,l.userData.noBake=!0,l.userData.localMap=!0,l.castShadow=!1;let u=e.mat(6705986,`rust_coarse_01`);for(let a of[.316,.814,.974,1.013]){let o=new F(i*a,a>1?.079:.013,8,96);e.mesh(e.scene,o,u,t,n-.006,r,1,1,1).rotation.x=ah/2}}var lh=`
uniform sampler2D windowFilm;
uniform vec4 aperture;
uniform vec2 slope;
vec2 windowPlane(vec3 point){
  return (point.xz-aperture.xz+slope*(aperture.y-point.y))/aperture.w;
}
vec3 filterSun(vec2 q,float level){
  if(dot(q,q)>1.)return vec3(1.);
  return textureLod(windowFilm,.5+.5*q,level).rgb;
}
`;function uh(e){let t=e.glazing;return{windowFilm:{value:t.image},aperture:{value:t.aperture},slope:{value:t.slope}}}function dh(e,t){if(!t.glazing)return;let n=uh(t),r=`getDirectionalLightInfo( directionalLight, directLight );`,i=lt.lights_fragment_begin.replace(r,r+`
    vec3 worldSample=cameraPosition+transpose(mat3(viewMatrix))*geometryPosition;
    float gap=aperture.y-worldSample.y;
    if(gap>0.)directLight.color*=filterSun(windowPlane(worldSample),clamp(.41*gap,.21,3.21));
  `),s=new Set;e.traverse(e=>{if(!(e instanceof a))return;let t=e.material;if(!(t instanceof U||t instanceof o)||s.has(t))return;s.add(t);let r=t.customProgramCacheKey()+`:rose`,c=t.onBeforeCompile;t.customProgramCacheKey=()=>r,t.onBeforeCompile=(e,r)=>{c.call(t,e,r),Object.assign(e.uniforms,n),e.fragmentShader=lh+e.fragmentShader.replace(`#include <lights_fragment_begin>`,i)}})}function eg(e,t,n){let{sun:r,beam:i}=n,a=new W,o=[],s=[];for(let n=0;n<(t?690:1145);n++)o.push((e()-.5)*17,e()*6.42,(e()-.5)*17),s.push(e(),e());a.setAttribute(`position`,new w(o,3)),a.setAttribute(`seeds`,new w(s,2));let c=new v({transparent:!0,depthWrite:!1,blending:2,uniforms:{...n.glazing?uh(n):{},clock:{value:0},scale:{value:1},lightView:{value:r.shadow.matrix},occlusion:{value:null},brightness:{value:0},sunlight:{value:r.color},carried:{value:n.carrying?.47:.208},beamMap:{value:null},beamView:{value:i.shadow.matrix},beamColor:{value:i.color},beamPower:{value:0},beamFocal:{value:0},cone:{value:new I(Math.cos(i.angle),Math.cos(i.angle*(1-i.penumbra)))}},vertexShader:(n.glazing?lh:``)+`
      attribute vec2 seeds;
      uniform float clock,scale,brightness,carried;
      uniform highp sampler2DShadow occlusion,beamMap;
      uniform mat4 beamView;
      uniform float beamPower,beamFocal;
      uniform vec2 cone;
      uniform vec3 beamColor;
      uniform mat4 lightView;
      uniform vec3 sunlight;
      varying vec3 hue;
      varying float power;
      void main(){
        vec3 p=position;
        float phase=seeds.x*6.283+clock*(.16+.18*seeds.y);
        p+=vec3(.21*sin(phase),.16*sin(phase+seeds.y),.34*cos(.751*phase));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float distance=-eye.z;
        // Use the same shadow field as the ray marcher. Dust only
        // lights up as it crosses an actual patch of sun or lantern light.
        vec4 world=modelMatrix*vec4(p,1.);
        vec3 sl=(lightView*world).xyz;
        float lit=0.;
        if(brightness>0. && all(greaterThan(sl,vec3(.001))) && all(lessThan(sl,vec3(.999))))
          lit=texture(occlusion,sl)*brightness;
        float nearLight=carried/(.78+.32*dot(eye.xyz,eye.xyz));
        float glint=0.;
        if(beamPower>0.){
          vec4 conePoint=beamView*world;
          vec3 uvz=conePoint.xyz/max(.12,conePoint.w);
          if(conePoint.w>.12&&all(greaterThan(uvz,vec3(0.)))&&all(lessThan(uvz,vec3(1.)))){
            vec2 slope=(uvz.xy*2.-1.)*beamFocal;
            float ca=inversesqrt(1.+dot(slope,slope));
            float r=conePoint.w/ca;
            float spot=smoothstep(cone.x,cone.y,ca);
            glint=beamPower*spot*texture(beamMap,uvz)/(.73+.184*r*r);
          }
        }
        vec3 warm=mix(vec3(1.058,.852,.63),beamColor*1.746,min(1.,glint));
        vec3 beamTint=sunlight;
        ${n.glazing?`if(world.y<aperture.y)beamTint*=filterSun(windowPlane(world.xyz),2.64);`:``}
        hue=mix(warm,beamTint*1.33,clamp(lit,0.,1.));
        power=(.059+.56*pow(seeds.y,3.))*(.66+.34*cos(phase*2.))*(.079+nearLight+lit+glint);
        power*=smoothstep(.29,1.04,distance)*(1.-smoothstep(6.,10.,distance));
        gl_Position=projectionMatrix*eye;
        gl_PointSize=scale*clamp((.48+.6*seeds.x)*11./(max(distance,.0)+1.),1.25,4.1);
      }`,fragmentShader:`
      varying float power;
      varying vec3 hue;
      void main(){
        vec2 xy=gl_PointCoord-.5;
        float a=power*(1.-smoothstep(.007,.248,dot(xy,xy)));
        gl_FragColor=vec4(hue,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}),l=new f(a,c);return l.userData.skipMirror=!0,l.onBeforeRender=()=>{let e=r.shadow.map?.depthTexture,n=i.shadow.map?.depthTexture;c.uniforms.beamMap.value=n||null,c.uniforms.beamPower.value=n&&i.castShadow?i.intensity*.056:0,c.uniforms.beamFocal.value=1/i.shadow.camera.projectionMatrix.elements[5],c.uniforms.occlusion.value=e||null,c.uniforms.brightness.value=e?Math.min(1.81,r.intensity*(t?.12:.167)):0},l}var tg=`
  uniform highp sampler2DShadow lampDepth;
  uniform mat4 viewToLamp;
  uniform vec3 origin;
  float unobstructed(vec3 p,float bias){
    vec3 path=p-origin;
    vec4 beam=viewToLamp*vec4(p-path*min(.42,bias/max(.01,length(path))),1.);
    if(beam.w<=.12)return 1.;
    vec3 ndc=beam.xyz/beam.w;
    if(any(lessThan(ndc,vec3(0.)))||any(greaterThan(ndc,vec3(1.))))return 1.;
    return texture(lampDepth,ndc);
  }
`,ng=tg+ta+`
  uniform mat4 lampToView;
  uniform sampler2D image,depth;
  uniform vec4 lens;
  uniform vec2 focal,limits,cone;
  uniform vec3 power;
  layout(location=1) out highp vec4 orientation;
  layout(location=2) out highp vec4 flux;

  vec3 hit(vec2 uv){
    float lo=limits.x,hi=min(limits.y,8.);
    for(int i=0;i<12;i++){
      float z=.5*(lo+hi);
      float level=(limits.y/(limits.y-limits.x))*(1.-limits.x/z);
      if(texture(lampDepth,vec3(uv,level))>.5)lo=z;
      else hi=z;
    }
    return vec3((2.*uv-1.)/focal,-1.)*(.5*(lo+hi));
  }
  vec3 closer(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
  void main(){
    float i=floor(gl_FragCoord.y)*16.+floor(gl_FragCoord.x);
    float angle=2.39996323*i;
    const float cap=.47;
    const float solidAngle=6.2831853*cap/160.;
    float cosine=1.-(i+.5)*(cap/160.);
    vec2 slope=vec2(cos(angle),sin(angle))*sqrt(1.-cosine*cosine)/cosine;
    vec2 uv=.5+.5*slope*focal;
    vec3 center=hit(uv);
    float r=length(center);
    gl_FragColor=vec4(0.);
    orientation=vec4(0.);
    flux=vec4(0.);
    if(r>7.88||r<.22)return;

    vec2 stepSize=vec2(2.)/vec2(textureSize(lampDepth,0));
    vec2 h=vec2(stepSize.x,0.),v=vec2(0.,stepSize.y);
    vec3 east=closer(hit(uv+h)-center,center-hit(uv-h));
    vec3 up=closer(hit(uv+v)-center,center-hit(uv-v));
    vec3 normal=cross(east,up);
    float area=length(normal);
    if(area<1.e-9)return;
    normal/=area;
    float incidence=dot(normal,-center/r);
    if(incidence<.045)return;
    vec3 p=(lampToView*vec4(center,1.)).xyz;
    vec2 st=.5-.5*p.xy/(lens.xy*p.z);
    // Estimate diffuse radiance only on the lit face. Cap glare from brass
    // trim, water, bare filaments or daylight. A face behind an occluder
    // must never inherit the colour of that occluder.
    float coneWeight=smoothstep(cone.x,cone.y,cosine);
    float limit=coneWeight*incidence*pow(lanternRange(r),-${ea})*.31831;
    vec3 irradiance=power*limit;
    vec3 outgoing=irradiance*.083;
    if(p.z<-.02&&all(greaterThan(st,vec2(0.)))&&all(lessThan(st,vec2(1.)))){
      float dz=texture2D(depth,st).r;
      float z=lens.z*lens.w/(lens.w-dz*(lens.w-lens.z));
      float confidence=1.-smoothstep(.023,.094,abs(z+p.z)/max(1.,z));
      confidence*=smoothstep(0.,.063,min(.5-abs(st.x-.5),.5-abs(st.y-.5)));
      vec3 visible=clamp(texture2D(image,st).rgb,vec3(0.),irradiance*.69);
      outgoing=mix(outgoing,visible,confidence);
    }
    float areaOnSurface=solidAngle*r*r/max(.17,incidence);
    gl_FragColor=vec4(p,areaOnSurface);
    orientation=vec4(mat3(lampToView)*normal,1.);
    flux=vec4(outgoing*areaOnSurface*(1.-smoothstep(6.,7.88,r)),1.);
  }
`,rg=`
  const vec3 cells=vec3(18.,14.,14.);
  const vec3 corner=vec3(-4.25,-3.25,-.25);
  const vec3 stride=vec3(.5,.5,-.5);
`,ig=tg+rg+`
  uniform sampler2D positions,normals,radiance;
  layout(location=1) out highp vec4 moment;

  void main(){
    vec2 ij=floor(gl_FragCoord.xy);
    vec3 p=corner+stride*vec3(mod(ij.x,cells.x),ij.y,floor(ij.x/cells.x));
    vec3 color=vec3(0.);
    vec3 direction=vec3(0.);
    float total=0.;
    for(int i=0;i<160;i++){
      ivec2 addr=ivec2(i%16,i/16);
      vec4 source=texelFetch(positions,addr,0);
      if(source.w==0.)continue;
      vec3 ray=source.xyz-p;
      float r2=dot(ray,ray);
      if(r2>21.)continue;
      vec3 axis=ray*inversesqrt(.0001+r2);
      float facing=-dot(texelFetch(normals,addr,0).xyz,axis);
      if(facing<=.013)continue;
      // Block energy coming through a return wall or a thin partition.
      // Sample towards both ends; the emitter itself is known to be lit.
      float visible=unobstructed(p+ray*.163,.111);
      visible*=unobstructed(p+ray*.409,.079);
      if(visible<=.01)continue;
      visible*=unobstructed(p+ray*.612,.067);
      visible*=unobstructed(p+ray*.834,.053);
      float w=visible*facing*(1.-smoothstep(8.,21.,r2))/(r2+.087+.31831*source.w);
      vec3 light=texelFetch(radiance,addr,0).rgb*w;
      float l=dot(light,vec3(.26,.63,.11));
      color+=light;
      direction+=axis*l;
      total+=l;
    }
    gl_FragColor=vec4(color,1.);
    moment=vec4(direction,total);
  }
`,ag=rg+`
  uniform sampler2D lampColor,lampDirection;
  uniform bool hasBounce;

  vec4 blendCell(sampler2D grid,vec3 q){
    float k=floor(q.z);
    vec2 coord=(q.xy+.5+vec2(k*cells.x,0.))/(cells.xy*vec2(cells.z,1.));
    return mix(texture2D(grid,coord),texture2D(grid,coord+vec2(1./cells.z,0.)),q.z-k);
  }
  vec3 reflected(vec3 p,vec3 n,vec3 base){
    vec3 q=(p+.123*n-corner)/stride;
    vec3 margin=min(q,cells-1.-q);
    float fade=smoothstep(0.,1.417,min(min(margin.x,margin.y),margin.z));
    if(fade==0.)return vec3(0.);
    vec4 direction=blendCell(lampDirection,q);
    float mu=clamp(dot(n,direction.xyz)/max(direction.w,.0001),-1.,1.);
    float irradiance=max(0.,.217+.5*mu+.267*mu*mu);
    vec3 incoming=blendCell(lampColor,q).rgb;
    // A diffuse receiver. Retain the local pattern in areas barely
    // reached by the direct light, and roll off high-intensity hot spots.
    vec3 reflectance=.074+.405*sqrt(base/(.34+base));
    return fade*irradiance*reflectance*.229*incoming/(1.+.293*incoming);
  }
`,og=ta+`
  uniform highp sampler2DShadow mistDepth;
  uniform sampler2D suspended;
  uniform mat4 toBeam;
  uniform vec3 mistOrigin,mistColour;
  uniform vec2 mistCone,airFlow;
  uniform float density;

  vec3 backscatter(vec3 hit,float seed){
    float reach=min(8.2,length(hit));
    if(density<=0.||reach<=.24)return vec3(0.);
    vec3 ray=normalize(hit);
    vec4 beam=toBeam*vec4(ray,0.);
    vec3 stepWorld=mat3(fromEye)*ray;
    float sum=0.;
    // Henyey-Greenstein phase function for a mildly forward-scattering
    // medium. At the edge of the beam the angle varies at arm's length.
    const float g=.31;
    const float phaseScale=(1.-g*g)*.07957747;
    const int taps=14;
    for(int i=0;i<taps;i++){
      float u=(float(i)+.5)/float(taps);
      float ds=(reach-.24)*2.*u/float(taps);
      float t=.24+(reach-.24)*u*u+.47*ds*(seed-.5);
      seed=fract(seed+.61803399);
      vec4 q=toBeam[3]+t*beam;
      if(q.w<=.12)continue;
      vec3 path=t*ray-mistOrigin;
      float r=max(length(path),.12);
      float cone=smoothstep(mistCone.x,mistCone.y,q.w/r);
      if(cone<=0.)continue;
      vec3 shadowPoint=q.xyz/q.w;
      float visible=texture(mistDepth,shadowPoint);
      if(visible<=0.)continue;
      vec3 world=fromEye[3].xyz+stepWorld*t;
      vec2 uv=world.xz*.157+world.y*vec2(.134,-.209)+airFlow;
      vec4 vapour=textureLod(suspended,uv,1.5);
      float wisp=.35+1.24*smoothstep(.275,.732,.31*vapour.g+.69*vapour.b);
      float low=1.-smoothstep(.061,1.49,world.y);
      float cosine=clamp(dot(path,-ray)/r,-1.,1.);
      float phase=phaseScale*pow(1.+g*g-2.*g*cosine,-1.5);
      float energy=cone*visible*pow(lanternRange(r),-${ea});
      sum+=ds*phase*wisp*(.73+low)*energy*exp(-.058*(r+t));
    }
    return sum*density*mistColour;
  }
`;function sg(e,t){let n=function(e){let t,n;function r(){let{width:r,height:i}=t;return n||(n=new V(r,i),n.type=_,n.minFilter=n.magFilter=j),e.copyFramebufferToTexture(n),n}let i=new l,o=new h(-1,1,1,-1,0,2),s=new v({uniforms:{image:{value:null},depth:{value:null}},vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 st;
      uniform sampler2D image,depth;
      void main(){gl_FragColor=texture2D(image,st);gl_FragDepth=texture2D(depth,st).r;}`,depthFunc:1,depthWrite:!0,blending:0}),c=new a(new sn(2,2),s);c.frustumCulled=!1,i.add(c);function u(){n?.dispose(),n=void 0,t?.dispose(),t=void 0,s.uniforms.image.value=s.uniforms.depth.value=null}return{render:function(a,c,l){let d=a.userData.surfaces;if(!d?.length||!l){if(t&&u(),d)for(let e of d)e.uniforms.hasBed.value=0;return e.setRenderTarget(l),e.render(a,c),l}let{width:f,height:p}=l;t&&t.width===f&&t.height===p||(u(),t=new k(f,p,{type:_,depthTexture:new oe(f,p,ne)})),n&&!a.userData.crystal&&(n.dispose(),n=void 0),a.userData.layersReady||(a.traverse(e=>{e.isLight?e.layers.enable(1):e.material?.transparent&&!e.layers.isEnabled(2)&&e.layers.set(1)}),a.userData.layersReady=!0);let m=c.layers.mask,h=a.background,g=e.autoClear,v=e.shadowMap.autoUpdate;try{c.layers.set(0),e.setRenderTarget(l),e.render(a,c);for(let e of d){let t=e.uniforms;t.hasBed.value=1,t.bed.value=l.texture,t.bedZ.value=l.depthTexture,t.lens.value.set(c.near,c.far,1/f,1/p)}return s.uniforms.image.value=l.texture,s.uniforms.depth.value=l.depthTexture,e.setRenderTarget(t),e.render(i,o),c.layers.set(1),a.background=null,e.autoClear=!1,e.shadowMap.autoUpdate=!1,a.userData.crystal&&(a.userData.snapshot=r),e.render(a,c),t}finally{delete a.userData.snapshot,c.layers.mask=m,e.autoClear=g,e.shadowMap.autoUpdate=v,a.background=h}},release:u}}(e),r=e.getContext(),i=!!r.getExtension(`EXT_color_buffer_float`),o=e=>r.getInternalformatParameter(r.RENDERBUFFER,e,r.SAMPLES)||new Int32Array,s=o(r.DEPTH_COMPONENT24),c=i?Math.max(0,...Array.from(o(r.RGBA16F)).filter(e=>e<=4&&s.includes(e))):0,u=t?0:c,d=!1,f=i&&!t,p=new h(-1,1,1,-1,0,2),m=new l,g=new a(new sn(2,2),new v);g.frustumCulled=!1,m.add(g);let y=new I,b,x,S=[],C=`
    varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,w=new ur(1),T=function(e,t,n,r,i){let a,o,s={vertexShader:i,depthTest:!1,depthWrite:!1,toneMapped:!1},c={lampDepth:{value:null},viewToLamp:{value:new D},origin:{value:new G}},l=new v({...s,fragmentShader:ng,uniforms:{...c,lampToView:{value:new D},image:{value:null},depth:{value:null},lens:{value:new E},focal:{value:new I},limits:{value:new I},cone:{value:new I},power:{value:new H}}}),u=new v({...s,fragmentShader:ig,uniforms:{...c,positions:{value:null},normals:{value:null},radiance:{value:null}}}),d=null,f=-1,p=new H,m=new D,h=new D;return{trace:function(i,s,g,v=!0){let y=i?.shadow,b=y?.map?.depthTexture;if(!i?.castShadow||i.intensity<=0||!b||!g.depthTexture||b.compareFunction!==515)return null;if(!v&&o&&d===b&&f===i.intensity&&p.equals(i.color)&&m.equals(s.matrixWorld)&&h.equals(s.projectionMatrix))return o;d=b,f=i.intensity,p.copy(i.color),m.copy(s.matrixWorld),h.copy(s.projectionMatrix),a??=new k(16,10,{type:_,count:3,depthBuffer:!1,magFilter:ae,minFilter:ae}),o??=new k(252,14,{type:_,count:2,depthBuffer:!1});let x=l.uniforms,S=y.camera;c.lampDepth.value=b,c.viewToLamp.value.multiplyMatrices(y.matrix,s.matrixWorld),x.lampToView.value.multiplyMatrices(s.matrixWorldInverse,S.matrixWorld),c.origin.value.setFromMatrixPosition(x.lampToView.value),x.lens.value.set(1/s.projectionMatrix.elements[0],1/s.projectionMatrix.elements[5],s.near,s.far),x.focal.value.set(S.projectionMatrix.elements[0],S.projectionMatrix.elements[5]),x.limits.value.set(S.near,S.far),x.cone.value.set(Math.cos(i.angle),Math.cos(i.angle*(1-i.penumbra))),x.power.value.copy(i.color).multiplyScalar(i.intensity),x.image.value=g.texture,x.depth.value=g.depthTexture,t.material=l,e.setRenderTarget(a),e.render(n,r);let C=u.uniforms;return C.positions.value=a.textures[0],C.normals.value=a.textures[1],C.radiance.value=a.textures[2],t.material=u,e.setRenderTarget(o),e.render(n,r),e.setRenderTarget(g),o},release:function(){d=null,a?.dispose(),o?.dispose(),a=o=void 0;let e=l.uniforms,t=u.uniforms;c.lampDepth.value=null,e.depth.value=e.image.value=null,t.positions.value=t.normals.value=t.radiance.value=null}}}(e,g,m,p,C),O=function(e,t,n,r,i){let a=[],o=new v({vertexShader:i,depthTest:!1,depthWrite:!1,toneMapped:!1,uniforms:{image:{value:null},previous:{value:null},seconds:{value:0},cut:{value:!0}},fragmentShader:`
      uniform sampler2D image,previous;
      uniform float seconds;
      uniform bool cut;
      void main(){
        float sum=0.,weight=0.;
        // Center weighting, with some peripheral vision. Measure stops,
        // so a flame in one corner cannot black out a whole chamber.
        for(int y=0;y<9;y++)for(int x=0;x<13;x++){
          vec2 st=(vec2(float(x),float(y))+.5)/vec2(13.,9.);
          vec2 q=st-vec2(.5,.532);
          float w=1./(1.+14.*dot(q,q));
          float light=texture2D(image,st).a;
          sum+=log2(clamp(light,.006,1.42))*w;
          weight+=w;
        }
        float meter=sum/weight;
        vec3 old=cut?vec3(1.,meter,0.):texelFetch(previous,ivec2(0),0).rgb;
        // The arrival shot establishes the art-directed midtone for this
        // room. Open the iris slowly in shade, close it faster in sunlight.
        float difference=old.g-meter;
        float goal=clamp(sign(difference)*max(0.,abs(difference)-.062)*.294,-.47,.61);
        float response=1.-exp(-seconds*(goal<old.b?4.86:1.216));
        float stops=mix(old.b,goal,response);
        gl_FragColor=vec4(exp2(stops),old.g,stops,1.);
      }`}),s=-1,c=0,l=0;return{release:function(){a.splice(0).forEach(e=>e.dispose()),o.uniforms.image.value=null,o.uniforms.previous.value=null,s=-1},read:function(i,u,d,f=!1){if(f&&a.length&&u===s)return c=d,a[l].texture;if(!a.length)for(let e=0;e<2;e++)a.push(new k(1,1,{type:_,depthBuffer:!1,minFilter:ae,magFilter:ae}));let p=o.uniforms;return p.image.value=i,p.cut.value=u!==s,p.seconds.value=u===s?L.clamp(d-c,0,.145):0,p.previous.value=p.cut.value?null:a[l].texture,s=u,c=d,l=1-l,t.material=o,e.setRenderTarget(a[l]),e.render(n,r),a[l].texture}}}(e,g,m,p,C),A=!t,M=new v({vertexShader:C,depthTest:!1,depthWrite:!1,toneMapped:!1,uniforms:{src:{value:null},pitch:{value:new I},extract:{value:0}},fragmentShader:`
      varying vec2 st;
      uniform sampler2D src;
      uniform vec2 pitch;
      uniform float extract;
      vec4 sampleLight(vec2 uv) {
        vec4 source=texture2D(src,uv);
        if (extract < .5) return source;
        vec3 c=clamp(source.rgb,0.,12.);
        float luminance=dot(c,vec3(.2126,.7152,.0722));
        vec3 halo=c*(smoothstep(.72,1.84,luminance)*max(0.,luminance-.65)/max(.001,luminance));
        return vec4(halo,min(luminance,1.42));
      }
      void main(){
        vec4 c=sampleLight(st)*.25;
        c+=(sampleLight(st+pitch*vec2(1.,1.))+sampleLight(st+pitch*vec2(-1.,1.))+
            sampleLight(st+pitch*vec2(-1.,-1.))+sampleLight(st+pitch*vec2(1.,-1.)))*.125;
        c+=(sampleLight(st+pitch*vec2(2.,0.))+sampleLight(st+pitch*vec2(-2.,0.))+
            sampleLight(st+pitch*vec2(0.,2.))+sampleLight(st+pitch*vec2(0.,-2.)))*.0625;
        gl_FragColor=c;
      }`}),X=function(){let e={suspended:{value:N},mistDepth:{value:null},toBeam:{value:new D},mistOrigin:{value:new G},mistColour:{value:new H},mistCone:{value:new I},density:{value:0},airFlow:{value:new I}};return{uniforms:e,update:function(t,n,r,i){let a=e;a.density.value=0;let o=t?.shadow.map?.depthTexture;a.mistDepth.value=o??null,!t?.castShadow||t.intensity<=0||!o||o.compareFunction!==515||(a.density.value=.035*r,a.toBeam.value.multiplyMatrices(t.shadow.matrix,n.matrixWorld),a.mistOrigin.value.setFromMatrixPosition(t.matrixWorld).applyMatrix4(n.matrixWorldInverse),a.mistColour.value.copy(t.color).multiplyScalar(t.intensity),a.mistCone.value.set(Math.cos(t.angle),Math.cos(t.angle*(1-t.penumbra))),a.airFlow.value.set(.00341*i,-.0057*i))}}}(),Z=new v({vertexShader:C,depthTest:!1,depthWrite:!1,toneMapped:!1,uniforms:{...X.uniforms,image:{value:null},depth:{value:null},pixel:{value:new I},lens:{value:new E},shadowView:{value:new D},solarDisk:{value:new I},toSource:{value:new G},scatterTint:{value:new H},lampColor:{value:null},lampDirection:{value:null},hasBounce:{value:!1},diffuseGain:w,fromEye:{value:new D},windowFilm:{value:null},aperture:{value:new E(0,0,0,0)},slope:{value:new I},sunDepth:{value:null},air:{value:0},falloff:{value:0}},fragmentShader:`
      varying vec2 st;
      uniform sampler2D image,depth;
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 fromEye;
      ${lh}
      ${ag}
      ${og}
      uniform mat4 shadowView;
      uniform vec4 lens;
      uniform vec2 pixel;
      uniform vec3 scatterTint,toSource;
      uniform vec2 solarDisk;
      uniform float air,falloff,diffuseGain;
      // The atmosphere runs at half resolution. Its texel centres land
      // on full-resolution texel edges. Fetch positions at exact integer
      // addresses so one rounded sample cannot flip the floor normal.
      ivec2 texel(ivec2 p){
        return clamp(p,ivec2(0),textureSize(depth,0)-1);
      }
      vec3 eyePosition(ivec2 p) {
        float d=texelFetch(depth,p,0).r;
        vec2 uv=(vec2(p)+.5)*pixel;
        float z=lens.z*lens.w/(lens.w-d*(lens.w-lens.z));
        return vec3((uv*2.-1.)*lens.xy,-1.)*z;
      }
      vec3 shorter(vec3 a,vec3 b){
        if(dot(b,b)==0.)return a;
        return dot(a,a)>0.&&abs(a.z)<abs(b.z)?a:b;
      }
      void main(){
        ivec2 center=ivec2(gl_FragCoord.xy)*2;
        const ivec2 dx=ivec2(1,0),dy=ivec2(0,1);
        vec3 p=eyePosition(center);
        vec3 n=cross(
          shorter(eyePosition(texel(center+dx))-p,p-eyePosition(texel(center-dx))),
          shorter(eyePosition(texel(center+dy))-p,p-eyePosition(texel(center-dy))));
        n*=inversesqrt(max(1.e-26,dot(n,n)));
        float angle=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 v=vec2(cos(6.283*angle),sin(6.283*angle));
        float ao=0.;
        vec3 bounce=vec3(0.);
        if(p.z> -22.&&p.z<-.58){
          float extent=clamp(.115-p.z*.073,.16,.76);
          for(int i=0;i<12;i++){
            float r=(float(i)+.52)/12.;
            vec2 span=v*extent*(.043+r*r)/(-2.*lens.xy*p.z*pixel);
            ivec2 tap=texel(center+ivec2(round(span)));
            vec3 offset=eyePosition(tap)-p;
            float reach=length(offset);
            float a=max(0.,dot(n,offset)-.002)/(reach+.002);
            float w=a*(1.-smoothstep(.0,extent,reach));
            ao+=w;
            bounce+=min(vec3(2.7),texelFetch(image,tap,0).rgb)*w;
            v=mat2(-.73737,.67549,-.67549,-.73737)*v;
          }
        }
        vec3 color=bounce*.0105*diffuseGain;
        if(hasBounce&&p.z<-.545&&p.z> -6.9)
          color+=reflected(p,n,max(vec3(0.),texelFetch(image,center,0).rgb))*clamp(exp2(-ao*.237),.37,1.);
        color+=backscatter(p,angle);
        if(air>.0001){
          vec3 d=normalize(p);
          float len=min(length(p),falloff);
          // Jitter within each stratum rather than shifting a whole column
          // of samples by one amount. This breaks up repeated lines in shafts
          // behind narrow slats and stays still when the player stops.
          const int taps=40;
          float stepLength=len/float(taps);
          vec3 origin=shadowView[3].xyz;
          vec3 stepSun=mat3(shadowView)*d*stepLength;
          vec3 integrated=vec3(0.);
          vec3 rayStep=mat3(fromEye)*d*stepLength;
          vec3 eye=fromEye[3].xyz;
          float loss=exp(-.06*stepLength);
          float transmission=1.;
          float seed=fract(dot(gl_FragCoord.xy,vec2(.75487766,.56984029)));
          // Distribute the same depth comparisons over the apparent disc of
          // the sun. One infinitesimal ray can put the entire camera path
          // inside a slat's shadow, leaving a black stripe through the air.
          vec2 dir=v;
          for(int j=0;j<taps;j++){
            seed=fract(seed+.61803399);
            vec3 sh=origin+stepSun*(float(j)+seed);
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            sh.xy+=dir*solarDisk*sqrt(seed);
            if(all(greaterThan(sh,vec3(.002)))&&all(lessThan(sh,vec3(.998)))){
              float flux=texture(sunDepth,sh)*transmission;
              vec3 tint=vec3(1.);
              if(aperture.w>0.&&flux>0.){
                vec3 samplePoint=eye+rayStep*(float(j)+seed);
                if(samplePoint.y<aperture.y)tint=filterSun(windowPlane(samplePoint),3.92);
              }
              integrated+=tint*flux;
            }
            transmission*=loss;
          }
          float g=clamp(dot(toSource,d),0.,1.);
          float phase=.27+.37*g*g+1.28*pow(g,9.);
          color+=scatterTint*(integrated*air*phase*stepLength);
        }
        gl_FragColor=vec4(color,clamp(exp2(-ao*.29),.32,1.));
      }`}),F=new v({vertexShader:C,depthTest:!1,depthWrite:!1,uniforms:{image:{value:null},nearGlow:{value:null},midGlow:{value:null},wideGlow:{value:null},iris:{value:null},automatic:{value:!1},extended:{value:!1},strength:{value:.087},coverage:{value:.872},scatter:{value:null},depth:{value:null},pixel:{value:new I},lens:{value:new I},outside:{value:0}},fragmentShader:`
      varying vec2 st;
      ${im}
      uniform sampler2D image,nearGlow,midGlow,wideGlow,iris;
      uniform bool automatic;
      uniform sampler2D scatter,depth;
      uniform vec2 pixel,lens;
      uniform float strength,outside,coverage;
      float distanceAt(vec2 uv) {
        float d=texture2D(depth,uv).r;
        return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
      }
      float weight(vec3 c) {
        float y=max(0.,dot(c,vec3(.25,.6,.15)));
        return sqrt(y/(1.+y));
      }
      // Resolve along edges using perceptual luminance for the search
      // and the original linear HDR samples for the result. Constrain the
      // long taps to the neighborhood range to retain thin rails and wires.
      vec3 antialias(vec3 base){
        vec2 p=pixel*.792;
        vec3 a=texture2D(image,st-p).rgb;
        vec3 b=texture2D(image,st+p).rgb;
        vec3 c=texture2D(image,st+vec2(p.x,-p.y)).rgb;
        vec3 d=texture2D(image,st+vec2(-p.x,p.y)).rgb;
        float lm=weight(base),la=weight(a),lb=weight(b),lc=weight(c),ld=weight(d);
        float low=min(lm,min(min(la,lb),min(lc,ld)));
        float high=max(lm,max(max(la,lb),max(lc,ld)));
        float contrast=high-low;
        if(contrast<max(.041,high*.124))return base;
        float mean=.25*(la+lb+lc+ld);
        vec2 gradient=vec2(ld+lb-la-lc,la+ld-lc-lb);
        float scale=min(abs(gradient.x),abs(gradient.y))+max(.033,mean*.168);
        vec2 axis=pixel*clamp(gradient/scale,-3.83,3.83);
        vec3 nearPair=.5*(texture2D(image,st+axis*.1667).rgb+texture2D(image,st-axis*.1667).rgb);
        vec3 wide=nearPair*.5+.25*(texture2D(image,st+axis*.5).rgb+texture2D(image,st-axis*.5).rgb);
        float y=weight(wide);
        vec3 resolved=(y<low||y>high)?nearPair:wide;
        float single=smoothstep(.231,.984,abs(lm-mean)/contrast);
        vec3 neighborhood=(a+b+c+d)*.25;
        resolved=mix(resolved,neighborhood,.453*single);
        return mix(base,resolved,coverage);
      }

      void main(){
        float z=distanceAt(st);
        vec4 fog=texture2D(scatter,st);
        float total=1.;
        // Joint bilateral reconstruction prevents light from the far wall
        // bleeding across the lantern, window frame or a nearby leaf.
        for(int i=0;i<4;i++){
          vec2 delta=vec2((i%2==0)?1.:-1.,i<2?1.:-1.)*pixel*1.72;
          float w=.78/(1.+abs(distanceAt(st+delta)-z)*14.);
          fog+=texture2D(scatter,st+delta)*w;
          total+=w;
        }
        fog/=total;
        vec3 linearColor=max(vec3(0.),antialias(texture2D(image,st).rgb))*fog.a+fog.rgb;
        vec3 diffusion=.27*texture2D(nearGlow,st).rgb+.37*texture2D(midGlow,st).rgb+.36*texture2D(wideGlow,st).rgb;
        linearColor+=diffusion*strength;
        vec2 q=2.*st-1.;
        float rolloff=1.-.195*smoothstep(.38,1.86,dot(q,q));
        vec3 shadows=vec3(.89,.978,1.057);
        float l=dot(linearColor,vec3(.2126,.7152,.0722));
        linearColor*=mix(shadows,vec3(1.02,1.,.982),smoothstep(.015,.52,l));
        if(automatic)linearColor*=texelFetch(iris,ivec2(0),0).r;
        gl_FragColor=vec4(linearColor*rolloff,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 filmColor=gl_FragColor.rgb;
        float value=dot(filmColor,vec3(.23,.68,.09));
        filmColor=mix(vec3(value),filmColor,.936-.044*outside);
        float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        gl_FragColor.rgb=filmColor+.009*dither;
        #ifdef TONE_MAPPING
          if(extended){
            // Preserve paper white and shadow detail. Use the exposed
            // light *before* ACES clipping to restore bright highlights.
            vec3 radiance=linearColor*rolloff*toneMappingExposure;
            vec3 hot=max(vec3(0.),radiance-1.);
            vec3 headroom=3.*(1.-exp(-hot*.183))*smoothstep(vec3(0.),vec3(1.05),hot);
            vec3 base=sRGBTransferEOTF(vec4(filmColor,1.)).rgb;
            gl_FragColor.rgb=encodeLight(base+headroom)+dither/255.;
          }
        #endif
      }`});function R(){O.release(),F.uniforms.iris.value=null,z()}function z(){T.release(),Z.uniforms.lampColor.value=Z.uniforms.lampDirection.value=null,n.release(),b?.dispose(),x?.dispose(),x=void 0,b=void 0,S.splice(0).forEach(e=>e.dispose())}function ee(t,n){if(!t.userData.firstPerson)return;let{lamp:i,beam:a}=t.userData.field,o=i.intensity,s=a.intensity,c=n.layers.mask,l=t.background,u=n.fov,d=e.autoClear,f=e.shadowMap.autoUpdate;try{a.intensity=0,i.intensity=o*.174,u!==65&&(n.fov=65,n.updateProjectionMatrix()),n.layers.set(2),t.background=null,e.autoClear=!1,e.shadowMap.autoUpdate=!1,r.depthRange(0,.615),e.render(t,n)}finally{i.intensity=o,a.intensity=s,r.depthRange(0,1),u!==65&&(n.fov=u,n.updateProjectionMatrix()),n.layers.mask=c,t.background=l,e.autoClear=d,e.shadowMap.autoUpdate=f}}function B(t){F.uniforms.extended.value=t,e.setRenderTarget(null),e.render(m,p)}return{diffuseGain:w,get supported(){return i},metering(e){(A=e&&!t)||O.release()},release:R,restore(){(i=!!r.getExtension(`EXT_color_buffer_float`))||(f=!1)},limitSamples(e){d=e},get samples(){return b?.samples||0},render:function(t,r,i=!1,a=!1){let o=t.userData.field;if(!f||!o)return n.render(t,r,null),ee(t,r),null;e.getDrawingBufferSize(y);let s=Math.max(1,y.x),c=Math.max(1,y.y),l=d||s*c>25e5?0:u;if(!b||b.width!==s||b.height!==c||b.samples!==l){z(),b=new k(s,c,{type:_,depthBuffer:!0,depthTexture:new oe(s,c,ne),samples:l}),x=new k(Math.ceil(s/2),Math.ceil(c/2),{type:_,depthBuffer:!1});for(let e of[4,8,16])S.push(new k(Math.ceil(s/e),Math.ceil(c/e),{type:_,depthBuffer:!1}))}let h=o.beam?.shadow.needsUpdate||o.beam?.shadow.autoUpdate,v=n.render(t,r,b);F.uniforms.coverage.value=b.samples>1?.421:.872;let C=w.value?T.trace(o.beam,r,v,h):null;ee(t,r);let E=Z.uniforms;E.fromEye.value.copy(r.matrixWorld),X.update(o.beam,r,t.fog instanceof nn?t.fog.density:0,t.userData.waveTime??0),E.hasBounce.value=!!C,E.lampColor.value=C?.textures[0]||null,E.lampDirection.value=C?.textures[1]||null;let D=o.sun;E.image.value=v.texture,E.depth.value=v.depthTexture,E.pixel.value.set(1/s,1/c),E.lens.value.set(1/r.projectionMatrix.elements[0],1/r.projectionMatrix.elements[5],r.near,r.far),E.toSource.value.copy(D.position).sub(D.target.position).transformDirection(r.matrixWorldInverse),E.shadowView.value.multiplyMatrices(D.shadow.matrix,r.matrixWorld);let V=D.shadow.camera,I=o.room===52||o.room===110?.146:.00465*(o.outdoors?11.9:8.13);E.solarDisk.value.set(I/(V.right-V.left),I/(V.top-V.bottom)),E.windowFilm.value=o.glazing?.image||null,E.aperture.value.w=0,o.glazing&&(E.aperture.value.copy(o.glazing.aperture),E.slope.value.copy(o.glazing.slope)),E.sunDepth.value=D.shadow.map?.depthTexture||null,E.scatterTint.value.copy(o.haze),E.air.value=D.castShadow&&E.sunDepth.value?o.scatter:0,E.falloff.value=o.airRange??(o.outdoors?24:10),g.material=Z,e.setRenderTarget(x),e.render(m,p);let L=M.uniforms;g.material=M;for(let t=0;t<S.length;t++){let n=t?S[t-1]:v;L.src.value=n.texture,L.pitch.value.set(1.51/n.width,1.51/n.height),L.extract.value=+!t,e.setRenderTarget(S[t]),e.render(m,p)}return F.uniforms.automatic.value=A&&!i,F.uniforms.iris.value=A&&!i?O.read(S[2].texture,o.room,t.userData.time??0,!w.value):null,g.material=F,F.uniforms.image.value=v.texture,F.uniforms.scatter.value=x.texture,F.uniforms.depth.value=v.depthTexture,F.uniforms.pixel.value.copy(E.pixel.value),F.uniforms.lens.value.set(r.near,r.far),F.uniforms.outside.value=+!!o.outdoors,F.uniforms.nearGlow.value=S[0].texture,F.uniforms.midGlow.value=S[1].texture,F.uniforms.wideGlow.value=S[2].texture,B(a),v.depthTexture},present:B,configure:function(e,n=!t){let r=n?c:0;u!==r&&z(),u=r,(f=i&&e)||R()},get active(){return f}}}function cg(e,t){let n=new Map,r=new Map,i=(e,t,n,r)=>{e.has(t)||e.set(t,{root:n,items:[]}),e.get(t).items.push(r)},o=(e,t)=>[t.id,e.material.id,e.castShadow,e.receiveShadow,e.renderOrder,!!e.userData.noBake,!!e.userData.skipMirror].join(`/`);function s(e,r){if(!(e instanceof z||e.userData.keepSeparate)){(!e.visible||e.userData.transient||e.userData.id||e.userData.movable||e.userData.hinge||e.userData.arm||e.userData.look||t.includes(e))&&(r=e),e!==r&&e instanceof a&&!(e instanceof Z)&&!e.material.transparent&&!e.userData.localMap&&e.visible&&!e.children.length&&(e.material instanceof ot||e.material instanceof U)&&e.matrixWorld.determinant()>0&&i(n,o(e,r)+`/`+e.geometry.id,r,e);for(let t of e.children)s(t,r)}}e.updateMatrixWorld(),s(e,e);function c(e,t,n){let r=n[0];e.castShadow=r.castShadow,e.receiveShadow=r.receiveShadow,e.renderOrder=r.renderOrder,e.userData.noBake=r.userData.noBake,e.userData.skipMirror=r.userData.skipMirror,n.forEach(e=>e.removeFromParent()),t.add(e)}let l=new D;for(let{root:e,items:t}of n.values()){let n=t[0],a=n.geometry;if(t.length<4){if(a.attributes.position.count<5400&&!a.userData.library){let n=Object.entries(a.attributes).map(([e,t])=>e+t.itemSize).join(`.`);for(let s of t)i(r,[o(s,e),!!a.index,n].join(`/`),e,s)}continue}let s=new Z(a,n.material,t.length),u=e.matrixWorld.clone().invert();t.forEach((e,t)=>s.setMatrixAt(t,l.multiplyMatrices(u,e.matrixWorld))),s.userData.fixedInstances=!0,s.instanceMatrix.needsUpdate=!0,s.computeBoundingSphere(),c(s,e,t)}for(let{root:e,items:t}of r.values()){if(t.length<3)continue;let n=lg(e,t);n&&c(new a(n,t[0].material),e,t)}}function lg(e,t){let n=t[0].geometry.attributes;if(n.position.itemSize!==3||n.normal&&n.normal.itemSize!==3||n.tangent)return;let r=Object.keys(n),i=0,a=0;for(let e of t){let t=e.geometry;if(t.morphAttributes&&Object.keys(t.morphAttributes).length)return;let o=t.attributes.position.count;for(let e of r){let r=t.attributes[e];if(!r||`isInterleavedBufferAttribute`in r||r.normalized||r.itemSize!==n[e].itemSize||!(r.array instanceof Float32Array)||r.count!==o)return}i+=o,t.index&&(a+=t.index.count)}let o=new W,s={};for(let e of r){let t=n[e].itemSize,r=s[e]=new Float32Array(t*i);o.setAttribute(e,new R(r,t))}let c=a?i>=65535?new Uint32Array(a):new Uint16Array(a):null,l=e.matrixWorld.clone().invert(),u=new D,d=new rt,f=new G,p=0,m=0;for(let e of t){u.multiplyMatrices(l,e.matrixWorld);let t=e.geometry,n=t.attributes;if(t.index&&c){let e=t.index.array;for(let t=0;t<e.length;t++)c[m++]=e[t]+p}for(let e of r){let t=n[e].array,r=s[e];if(e===`position`)for(let e=0;e<t.length;e+=3)f.fromArray(t,e).applyMatrix4(u).toArray(r,3*p+e);else if(e===`normal`){d.getNormalMatrix(u);for(let e=0;e<t.length;e+=3)f.fromArray(t,e).applyNormalMatrix(d).toArray(r,3*p+e)}else r.set(t,p*n[e].itemSize)}p+=n.position.count}return c&&o.setIndex(new R(c,1)),o}function ug(e,t){let n=new T,r=new G,i=new I,a=new ct,o=new E,s=new E,c=new d,l=new D,f=new le;function p(){return{uniforms:{wetView:{value:null},wetMatrix:{value:new D},hasView:{value:0}},height:0,last:-1/0,projection:new D,origin:new G,rotation:new u,buffer:void 0,surface:void 0,enabled:!1}}let m=p(),h=[m],g=[],v=[];function y(e){e.buffer?.dispose(),e.buffer=void 0,e.uniforms.wetView.value=null,e.uniforms.hasView.value=0,e.last=-1/0}function b(l,u,d,p,m){if(!l.enabled)return;let{surface:h,uniforms:b}=l;if(h){h.updateWorldMatrix(!0,!1);let e=h.matrixWorld.elements[13];if(l.height!==e&&(l.height=e,l.last=-1/0),f.copy(h.geometry.boundingBox).applyMatrix4(h.matrixWorld).expandByScalar(.214),!c.intersectsBox(f)){b.hasView.value=0;return}}let{height:x}=l;if(d.position.y<x+.045||!p&&t){b.hasView.value=0;return}let S=h?.userData.secondary,C=(t?.37:p?.62:.44)*(S?.753:1),w=Math.max(4,Math.min(1536,Math.ceil(i.x*C))),T=Math.max(4,Math.ceil(w*i.y/i.x));if(l.buffer&&l.buffer.width===w&&l.buffer.height===T||(y(l),l.buffer=new k(w,T,{type:e.extensions.has(`EXT_color_buffer_float`)?_:te,generateMipmaps:!0,minFilter:de}),b.wetView.value=l.buffer.texture),m>=l.last&&m-l.last<80&&b.hasView.value&&l.projection.equals(d.projectionMatrix)&&l.rotation.equals(d.quaternion)){let e=d.projectionMatrix.elements,t=1+1/(e[0]*e[0])+1/(e[5]*e[5]),n=.37*Math.max(.005,d.position.y-x-.43)/(t*T*e[5]);if(l.origin.distanceToSquared(d.position)<=n*n)return}let E=l.buffer,D=b.wetMatrix.value;l.last=m,l.projection.copy(d.projectionMatrix),l.origin.copy(d.position),l.rotation.copy(d.quaternion),n.position.copy(d.position),n.position.y=x*2-n.position.y,d.getWorldDirection(r),r.y*=-1,r.add(n.position),n.up.set(0,1,0).applyQuaternion(d.quaternion),n.up.y*=-1,n.lookAt(r),n.near=d.near,n.far=d.far,n.updateMatrixWorld(),n.projectionMatrix.copy(d.projectionMatrix),a.normal.set(0,1,0),a.constant=-x+.012,a.applyMatrix4(n.matrixWorldInverse),o.set(a.normal.x,a.normal.y,a.normal.z,a.constant);let O=n.projectionMatrix.elements;s.set((Math.sign(o.x)+O[8])/O[0],(Math.sign(o.y)+O[9])/O[5],-1,(1+O[10])/O[14]),o.multiplyScalar(2/o.dot(s)),O[2]=o.x,O[6]=o.y,O[10]=o.z+1,O[14]=o.w,n.projectionMatrixInverse.copy(n.projectionMatrix).invert(),D.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse);let A=function(e,t,n,r){let i=e.projectionMatrix.elements,a=e.matrixWorld.elements;if(t-a[13]<.472||a[5]>=-.001||i[0]<=0||i[5]<=0)return n;let o=((Math.abs(a[1])+a[1]*i[8])/i[0]-a[9])*i[5]/-a[5]-i[9],s=r?.197*Math.SQRT2:.091,c=r?16:32;return L.clamp(Math.ceil(n*(.5+.5*o+s))+c,1,n)}(n,x,T,!!h);E.scissor.set(0,0,w,A),E.scissorTest=A<T;let V=e.getRenderTarget();for(let e of g)e.visible&&=(v.push(e),!1);try{b.hasView.value=0,e.setRenderTarget(E),e.render(u,n)}finally{e.setRenderTarget(V),v.forEach(e=>e.visible=!0),v.length=0}b.hasView.value=1}return{prepare:function(e){g.length=0,m.enabled=!1;let t=1;e.updateMatrixWorld(!0);let r=!1;for(n.layers.enable(1),e.traverse(e=>{if(e.isReflector&&(r=!0),(e.isSprite||e.isCamera||e.isReflector||e.userData.skipMirror)&&g.push(e),e.userData.waterPlane){g.push(e);let n=h[t++]??=p();n.enabled=!0,n.surface=e,e.geometry.boundingBox||e.geometry.computeBoundingBox(),Object.assign(e.material.uniforms,n.uniforms)}else e.material?.userData.polish&&(g.push(e),m.enabled=!0)});h.length>t;)y(h.pop());for(let e of h)e.last=-1/0,e.uniforms.hasView.value=0,r&&(e.enabled=!1),!e.enabled&&e.buffer&&y(e)},render:function(t,n,r,a){if(m.enabled||h.length!==1){n.updateMatrixWorld(),e.getDrawingBufferSize(i),l.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),c.setFromProjectionMatrix(l);for(let e of h)b(e,t,n,r,a)}},uniforms:m.uniforms,release:function(){for(let e of h)y(e)},invalidate:function(){for(let e of h)e.last=-1/0}}}var dg=Math.PI,e_=2*dg,t_=`
  varying vec3 place,facet,ray;
  void main(){
    vec3 origin=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    ray=position-origin;
    place=position;
    facet=normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`,n_=rs+`
  uniform mat4 modelMatrix;
  uniform vec4 cuts[N];
  uniform vec3 absorption;
  uniform float ior,dispersion,hasTransport;
  uniform sampler2D transport;
  varying vec3 place,facet,ray;
  vec3 illumination(vec3 dir){
    vec3 v=normalize(mat3(modelMatrix)*dir);
    vec2 uv=vec2(atan(v.x,-v.z)/6.2831853,asin(clamp(v.y,-1.,1.))/3.141593)+.5;
    uv=clamp(uv,.006,.994);
    vec3 room=textureLod(transport,vec2(uv.x,(616.+uv.y*84.)/float(textureSize(transport,0).y)),0.).rgb;
    vec3 l=room*room*8.*hasTransport;
    if(hasTransport>.5)l=nearbyReflection((modelMatrix*vec4(place,1.)).xyz,v,.0,l);
    // A warm key, cold rim and small white catchlights. Also supplies
    // reflected highlights when inventory is lit by its own studio lights.
    float a=clamp(dot(v,vec3(-.409,.751,.518)),0.,1.);
    float b=clamp(dot(v,vec3(.601,.572,-.558)),0.,1.);
    float c=clamp(dot(v,vec3(-.85,-.426,-.311)),0.,1.);
    vec3 tint=vec3(1.,.799,.556)*pow(a,25.)*6.316+
       vec3(.412,.691,1.)*pow(b,14.)*5.59+vec3(.799,.938,1.)*pow(c,19.)*1.937;
    tint+=vec3(.62,.823,.971)*smoothstep(.241,.63,v.y)*.567;
    tint+=vec3(.934,.951,.998)*smoothstep(.951,.987,abs(sin(13.*v.x+3.131*v.z)))*.477;
    return l*1.237+tint*(1.-.263*hasTransport)+vec3(.036,.048,.065);
  }
  vec3 through(vec3 d,vec3 n,float index){
    vec3 stepDir=refract(d,n,1./index);
    vec3 p=place;
    float distanceInStone=0.;
    vec3 result=vec3(0.);
    float weight=1.;
    for(int i=0;i<5;i++){
      float nearest=100.;
      vec3 outward=vec3(0.,1.,0.);
      for(int j=0;j<N;j++){
        vec4 plane=cuts[j];
        float facing=dot(stepDir,plane.xyz);
        if(facing<.0001)continue;
        float lengthToPlane=(plane.w-dot(p,plane.xyz))/facing;
        if(lengthToPlane>0.00005&&lengthToPlane<nearest){
          nearest=lengthToPlane;
          outward=plane.xyz;
        }
      }
      if(nearest>20.)break;
      p+=stepDir*nearest;
      distanceInStone+=nearest;
      vec3 escape=refract(stepDir,-outward,index);
      if(dot(escape,escape)>.01){
        float f=pow((index-1.)/(index+1.),2.);
        float reflected=mix(f,1.,pow(1.-clamp(dot(escape,outward),0.,1.),5.));
        result+=weight*(1.-reflected)*illumination(escape)*exp(-distanceInStone*absorption);
        weight*=reflected;
        if(weight<.085)break;
      }
      stepDir=reflect(stepDir,outward);
    }
    return result+weight*illumination(stepDir)*exp(-distanceInStone*absorption)*.28;
  }
  void main(){
    vec3 n=normalize(facet),d=normalize(ray);
    float f0=pow((ior-1.)/(ior+1.),2.);
    float f=mix(f0,1.,pow(1.-clamp(dot(-d,n),0.,1.),5.));
    vec3 outside=illumination(reflect(d,n));
    vec3 inside=through(d,n,ior);
    if(dispersion>.001){
      inside.r=through(d,n,ior-dispersion*.51).r;
      inside.b=through(d,n,ior+dispersion*.49).b;
    }
    gl_FragColor=vec4(mix(inside,outside,f),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function r_(e){let t=new en(e),n=t.getAttribute(`normal`),r=t.getAttribute(`position`),i=[];for(let e=0;e<r.count;e+=3){let t=new G().fromBufferAttribute(n,e),a=new G().fromBufferAttribute(r,e),o=new E(...t.toArray(),t.dot(a));i.every(e=>e.dot(o)-e.w*o.w<.999999)&&i.push(o)}return{geo:t,cuts:i}}function i_(e,t,n){let{geo:r,cuts:i}=function(e){let t=[],n=(e,n,r,i=0)=>{for(let a=0;a<e;a++){let o=(a+i)*e_/e;t.push(new G(Math.cos(o)*n,r,Math.sin(o)*n))}};if(e)for(let[e,n]of[[.326,-.57],[.709,-.341],[.921,-.132],[1,.017],[1,.058],[.918,.157],[.76,.243],[.619,.288]])for(let r of[-1,1])for(let i of[-1,1])t.push(new G(r*e,n,.388*i*e),new G(.799*r*e,n,.589*i*e));else t.push(new G(0,-.858,0)),n(8,.797,-.186,.5),n(16,1,0),n(16,1,.027),n(8,.818,.211,.5),n(8,.573,.342);return r_(t)}(n),a=new v({defines:{N:i.length},vertexShader:t_,fragmentShader:n_,uniforms:{cuts:{value:i},ior:{value:n?1.59:2.417},dispersion:{value:n?.009:.044},absorption:{value:n?new G(2.91,.29,1.242):new G(.112,.068,.029)},transport:{value:null},highlights:{value:null},hasTransport:{value:0}}});a.userData.panorama=!0;let o=n?.174:.234,s=e.mesh(t,r,a,0,0,0,o,o,o);s.rotation.set(n?.28:.681,-.427,n?.044:.13),s.updateMatrix();let c=new G,l=0;for(let e=0;e<r.attributes.position.count;e++)l=Math.min(l,c.fromBufferAttribute(r.attributes.position,e).applyMatrix4(s.matrix).y);s.position.y=-l}function a_(e,t){let{mat:n,mesh:r,orb:i,group:a}=e,o=n(0xbf8739),s=n(0xd0b389);s.metalness=.641,s.roughness=.26;let c=n(2248169).clone();c.roughness=.131,c.metalness=.419,c.flatShading=!0,c.emissive.setHex(399986);let l=new g(1,0),u=a(t,0,.071,0);for(let e of[-.039,.039])op(u,o,0,e,0,.169,.009,43).rotation.x=dg*.5;ap(u,o,0,0,0,[[.146,-.036],[.165,-.036],[.173,-.019],[.178,.014],[.167,.041],[.144,.041],[.143,.034],[.146,-.036]],41);let d=a(u,0,0,0);for(let e=0;e<13;e++){let t=e_*e/13,n=a(d,Math.sin(t)*.178,0,Math.cos(t)*.178);n.rotation.y=t,r(n,l,c,0,.004,.014,.033,.038,.027).rotation.z=.198*e,op(n,s,0,.003,.014,.033,.0051,12);for(let e of[-1,1]){let t=r(n,l,c,0,.047*e,0,.023,.026,.023);t.rotation.x=.593*e;for(let t of[-1,1])r(n,i,o,e*.029,.026*t,.019,.009,.019,.013);$(n,o,[[e*.034,.031,.011],[e*.043,.01,.007],[e*.037,-.01,.011],[e*.043,-.036,.002]],.0039,9,5)}}}function o_(e,t){let{mesh:n,orb:r,group:i,mat:a}=e,o=a(0xbf8739),s=e=>{let t=a(e,`marble_01`).clone();return t.normalScale.setScalar(.154),t.metalness=.238,t.roughness=.192,t},c=s(955003),l=s(1066646),u=s(0x9b2207),d=i(t);d.rotation.y=-.366,n(d,r,o,0,.056,-.009,.249,.092,.354),n(d,r,o,0,.08,.153,.157,.113,.127),n(d,r,l,0,.088,.165,.14,.106,.113),n(d,r,o,0,.111,.071,.246,.127,.1),n(d,r,c,0,.119,.07,.226,.113,.089);for(let e of[-1,1]){let t=i(d,e*.049,.09,-.054);t.rotation.y=-e*.138,n(t,r,o,0,0,0,.143,.143,.266),n(t,r,c,e*.004,.011,0,.138,.142,.247);for(let n=0;n<4;n++){let r=e*(.012+.013*n),i=.08-r*r*9.33;$(t,o,[[r*.462,.029,-.113],[r*.763,i-.011,-.078],[r,i,.002],[r*.696,.041,.092]],.0023,11,5)}for(let t=-1;t<=1;t++)$(d,o,[[e*.087,.061,t*.092],[e*.152,.079,t*.123],[e*.171,.016,t*.162],[e*.124,.01,t*.193]],.009,11),n(d,r,l,e*.146,.078,t*.124,.037,.034,.046);n(d,r,o,e*.052,.113,.173,.052,.039,.043),n(d,r,u,e*.054,.122,.179,.038,.034,.033),$(d,o,[[.029*e,.086,.185],[.073*e,.081,.23],[.033*e,.099,.234]],.005);for(let t=0;t<6;t++){let i=dg*t/6;n(d,r,t%2?l:u,.112*e*Math.sin(i),.094,.154*Math.cos(i),.031,.038,.029)}}$(d,o,[[0,.089,-.185],[0,.129,-.147],[0,.167,-.046],[0,.169,.064]],.005);let f=op(d,o,0,.178,.072,.029,.006);f.rotation.x=dg*.5,n(d,new g(.027,0),l,0,.18,.073,1,.67,1)}function s_(e,t,n,r,i){let a=[];for(let[e,t]of i)if(!e)a.push(new G(0,t,0));else for(let n=0;n<8;n++){let r=(n+.5)*e_/8;a.push(new G(e*Math.cos(r),t,e*Math.sin(r)))}let{geo:o,cuts:s}=r_(a),c=new v({defines:{N:s.length},vertexShader:t_,fragmentShader:n_,uniforms:{cuts:{value:s},ior:{value:1.578},dispersion:{value:.018},absorption:{value:new G(21.473,3.187,4.718)},transport:{value:null},highlights:{value:null},hasTransport:{value:0}}});c.userData.panorama=!0,e.mesh(t,o,c,n,r,0,1,1,1)}function c_(e,t){let{mat:n,mesh:r,orb:i}=e,a=n(0xbf8739),o=n(2647651,`metal_plate_02`,.419).clone();o.roughness=.27,o.normalScale.setScalar(.113),o.metalness=.42;let s=n(0xc1ffef).clone();s.roughness=.176,s.metalness=.253,s.emissive.setHex(1064519);let c=(e,n,s,c)=>{ap(t,o,e,n,0,[[s*.67,-c],[s*.87,-c],[s,-c*.71],[s,c*.65],[s*.9,c],[s*.77,c]],24);for(let r of[-1,1])op(t,a,e,n+c*.725*r,0,s,.0048,25).rotation.x=dg*.5;for(let o=0;o<10;o++){let c=e_*o/10;r(t,i,a,e+s*Math.cos(c),n,s*Math.sin(c),.012,.016,.012)}};s_(e,t,0,0,[[0,0],[.046,.057],[.043,.099],[.026,.137]]),s_(e,t,0,.1,[[.029,0],[.029,.963]]),c(0,.124,.039,.031),c(0,.374,.033,.018),c(0,.967,.036,.021);for(let n of[-1,1]){$(t,a,(e=>Array.from({length:39},(t,n)=>{let r=e+e_*1.33*n/38;return[.029*Math.cos(r),.15+.219*n/38,.029*Math.sin(r)]}))(n*dg*.5),.0037,48,6),$(t,a,[[.009*n,1.033,0],[.127*n,1.082,0],[.203*n,1.17,0],[.206*n,1.328,0]],.022,22,10),$(t,o,[[.036*n,1.027,0],[.151*n,1.077,0],[.211*n,1.17,0],[.214*n,1.324,0]],.017,22,9),$(t,a,[[.196*n,1.173,0],[.16*n,1.129,0],[.113*n,1.137,0],[.108*n,1.181,0],[.139*n,1.193,0],[.149*n,1.173,0]],.0083,28,8),r(t,i,s,.143*n,1.164,0,.029,.027,.026),c(.207*n,1.32,.032,.03),s_(e,t,.207*n,1.327,[[.025,0],[.043,.053],[.044,.085],[0,.24]]);for(let e=0;e<4;e++){let r=(e+.35)/4;$(t,a,[[.026*n,1.036,0],[.04*n,1.049,.052*r],[.052*n,1.107,.037*r]],.0049,11,6)}}c(0,1.063,.061,.055),s_(e,t,0,1.101,[[.046,0],[.058,.07],[.048,.181],[0,.516]]);for(let e of[-1,1]){op(t,a,0,1.066,.061*e,.04,.009),r(t,i,s,0,1.066,.061*e,.068,.068,.044);for(let n=-3;n<=3;n++){let o=n*.298,s=r(t,i,a,.071*Math.sin(o),1.067+.066*Math.cos(o),.049*e,.015,.063,.013);s.rotation.z=-o}}}export{rs as $,ap as A,ru as B,op as C,tp as D,em as E,df as F,au as G,ic as H,cd as I,tc as J,cl as K,ad as L,tf as M,ef as N,sp as O,uf as P,os as Q,al as R,lp as S,up as T,iu as U,ll as V,ul as W,N as X,is as Y,ss as Z,rm as _,r as _t,ug as a,aa as at,$ as b,eg as c,ea as ct,ih as d,oi as dt,ts as et,rh as f,li as ft,nm as g,ir as gt,sm as h,ni as ht,c_ as i,ca as it,ep as j,np as k,ch as l,di as lt,um as m,ri as mt,o_ as n,no as nt,cg as o,oa as ot,nh as p,ai as pt,sl as q,i_ as r,ua as rt,sg as s,ia as st,a_ as t,to as tt,dh as u,ta as ut,tm as v,cn as vt,cp as w,ip as x,dp as y,er as yt,rl as z};