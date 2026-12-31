import type {Item,State} from './world'
// Coordinates are relative to each room. IDs are the Release 119 object numbers.
export function model(k:any,o:Item,s:State,loose:number){
 const {scene,mat,mesh,box,group,block,orb,cyl,rock,orbiting}=k
 const id=o.id,has=(n:number)=>s.visible.some(o=>o.id===n)
 if([65,77,121,1,213,177,43,56,6,226,103,98].includes(id)||id===243&&s.here===85)return false
 const wood=mat(0x73452b,'worn_planks'),iron=mat(0x282c2c,'rust_coarse_01'),gold=mat(0xbf8739),paper=mat(0xf2d9a5),black=mat(0x141b1a),steel=mat(0xb4b9b8),red=mat(0xad3023)
 const obj=(x:number,y:number,z:number)=>group(scene,x,y,z,id)
 const pole=(g:any,m:any,x:number,y:number,z:number,w:number,h:number)=>mesh(g,cyl,m,x,y,z,w,h,w)
 const ball=(g:any,m:any,x:number,y:number,z:number,w:number,h=w,d=w)=>mesh(g,orb,m,x,y,z,w,h,d)
 if(id===230){
  const g=obj(.98,0,.32);g.rotation.y=-.42
  box(g,wood,0,.62,0,.16,1.24,.18);box(g,wood,0,1.13,0,.28,.1,.83)
  const roof=pole(g,iron,0,1.46,0,.48,.78);roof.rotation.x=Math.PI/2
  box(g,iron,0,1.32,0,.48,.29,.78)
  box(g,black,0,1.32,.397,.42,.26,.015);ball(g,black,0,1.45,.395,.42,.42,.02)
  const lid=group(g,0,1.18,.42);lid.rotation.x=o.open?1.65:0
  box(lid,iron,0,.135,0,.455,.29,.026);ball(lid,iron,0,.28,0,.454,.454,.04)
  box(lid,gold,0,.41,.036,.1,.03,.06)
  box(g,red,.265,1.63,.12,.035,.5,.045);box(g,red,.265,1.86,.02,.04,.14,.24)
  block(.98,.32,.43,.75);return false
 }
 if(id===76&&o.parent===230){box(obj(.72,1.26,.83),paper,0,0,0,.29,.03,.36).rotation.y=-.41;return false}
 if(id===243){
  const g=obj(0,1.9,-5.48)
  box(g,mat(0xffda92,'',1,true),0,0,0,2.2,2,.1)
  for(const i of [-1,0,1]){box(g,wood,i*1.1,0,.1,.08,2.2,.17);box(g,wood,0,i,.1,2.3,.08,.17)}
  return false
 }
 if(id===169||id===250){
  const g=obj(0,0,-1.8)
  box(g,wood,0,.97,0,3.4,.12,1.5)
  for(const x of [-1.46,1.46])for(const z of [-.6,.6])box(g,wood,x,.45,z,.14,.92,.14)
  block(0,-1.8,3.4,1.5);return false
 }
 if(id===197){
  const g=obj(0,0,-4.75)
  box(g,wood,0,1,-.45,3,2,.08)
  for(const x of [-1.5,1.5])box(g,wood,x,1,0,.14,2,1)
  for(let i=0;i<=4;i++)box(g,wood,0,.16+i*.48,0,3.15,.09,1.05)
  for(const x of [-1,1]){
   const door=group(g,x*1.5,1.1,.55);door.rotation.y=o.open?x*1.4:0
   box(door,wood,-x*1.43,0,0,.08,1.9,.06);ball(door,gold,-x*1.4,0,.07,.1)
  }
  block(0,-4.75,3,1);return false
 }
 if(id===55){
  const g=obj(has(240)?-3.1:0,.025,-.12)
  box(g,red,0,0,0,3.7,.03,4.5)
  for(let j=0;j<3;j++)for(let i of [-1,1]){
   box(g,gold,i*(1.76-j*.055),.02,0,.024,.01,4.35);box(g,gold,0,.02,i*(2.18-j*.055),3.55,.01,.024)
  }
  for(let i=0;i<4;i++)box(g,i%2?red:gold,0,.022+i*.003,0,2-i*.45,.012,2-i*.45).rotation.y=.785
  return false
 }
 if(id===240){
  const g=obj(0,s.here===33?3.86:.05,0)
  box(g,black,0,0,0,1.6,.06,1.95);const lid=group(g,0,.07,-.94)
  lid.rotation.x=o.open?-1.57:0
  box(lid,wood,0,0,.94,1.64,.08,1.9)
  for(const i of [-1,1])box(lid,iron,i*.57,.05,.94,.11,.025,1.9)
  box(lid,gold,0,.08,1.57,.27,.07,.08)
  return false
 }
 if(id===100||id===190){
  const g=obj(-5.42,1.5,0);g.rotation.y=Math.PI/2
  box(g,wood,0,0,0,2,3,.16);for(let i of [-1,1])box(g,iron,0,.86*i,.12,2,.12,.07)
  ball(g,gold,.71,0,.17,.14);return false
 }
 if([150,199,164,211].includes(id)){
  const g=obj(0,0,-1.7);orbiting.push(g);block(0,-1.7,1,1)
  g.scale.setScalar(id===199?1.55:id===164?.94:1.18)
  const skin=mat(id===150?0x827948:id===211?0xb9bbc4:0x926448),coat=id===164?black:mat(0x5d4127,'worn_planks')
  ball(g,coat,0,1.14,0,.96,1.18,.63);ball(g,skin,0,1.88,.1,.65,.69,.6)
  ball(g,skin,0,1.8,.41,.18,.24,.16)
  for(const sign of [-1,1]){
   ball(g,coat,.27*sign,.46,0,.34,1,.37);ball(g,black,.28*sign,.12,.12,.4,.25,.55)
   ball(g,skin,sign*.55,1.12,.08,.33,1.02,.38).rotation.z=sign*.28
   ball(g,skin,sign*.7,.7,.18,.27,.33,.31)
   ball(g,mat(0xffc560,'',1,true),id===199?0:.14*sign,1.97,.376,id===199?.17:.08)
   ball(g,black,id===199?0:.14*sign,1.97,id===199?.45:.41,.044)
  }
  if(id===164||id===211)ball(g,coat,0,2.14,-.04,.76,.49,.74)
  if(id===150){pole(g,wood,.72,1.1,.33,.075,1.55);box(g,iron,.82,1.66,.33,.58,.44,.1)}
  return false
 }
 const places:Record<number,number[]>={99:[-.65,1.05,-1.6],138:[.65,1.05,-1.6],146:[.95,2.15,-4.6],227:[0,2.9,-5.34],58:[.74,1.07,-1.7],165:[-.73,1.07,-1.56],29:[0,.05,-1],157:[0,.05,-1],183:[0,1.65,-4],234:[0,1.65,-4]}
 let fixed=places[id]
 if(o.parent===197){
  const n=s.visible.filter(t=>t.parent===197).indexOf(o)
  fixed=[-1.15+n%5*.55,.22+Math.floor(n/5)*.48,-4.49]
 }else if(o.parent===99)fixed=[id===217?-.35:-1,1.08,-1.14]
 const a=(loose%5-2)*.58,r=2.9+Math.floor(loose/5)
 const [x,y,z]=fixed||[Math.sin(a)*r,.09,-Math.cos(a)*r]
 const g=obj(x,y,z)
 if(o.parent===197)g.scale.setScalar(.57)
 if(id===146){
  pole(g,gold,0,.07,0,.3,.13);pole(g,mat(o.lit?0xffd678:0xcab88b,'',1,o.lit),0,.27,0,.22,.31);pole(g,gold,0,.46,0,.3,.085)
  for(let i of [-1,1]){pole(g,gold,.13*i,.34,0,.025,.55)}
  box(g,gold,0,.61,0,.27,.024,.025)
 }else if([227,165,232,246].includes(id)){
  if(id===227&&s.here===75)g.rotation.z=-1.57
  else{g.rotation.x=-1.53;g.scale.setScalar(.61)}
  box(g,steel,0,.21,0,.1,1.28,.05);box(g,gold,0,-.44,0,.45,.07,.08);pole(g,wood,0,-.63,0,.075,.35);ball(g,gold,0,-.82,0,.13)
 }else if(id===99){
  box(g,mat(0xb08b53),0,.22,0,.45,.44,.28);box(g,wood,0,.46,0,.5,.07,.29)
 }else if(id===138){
  const glass=mat(0x406049);pole(g,glass,0,.17,0,.19,.34);ball(g,glass,0,.33,0,.19);pole(g,glass,0,.44,0,.08,.25)
 }else if([29,157].includes(id)){
  for(let i=-5;i<=5;i++)box(g,id===29?iron:mat(0x71622e),i*.15,.04,0,id===29?.065:.16,.1,1.58)
 }else if([183,234].includes(id)){
  box(g,gold,0,0,0,2.65,3,.15);box(g,steel,0,0,.1,2.4,2.8,.1)
 }else if(id===58){
  for(let i=0;i<12;i++)pole(g,mat(0xb99669),Math.sin(i*.524)*.22,.04,Math.cos(i*.524)*.22,.13,.08)
 }else if(o.read||id===92)box(g,paper,0,.02,0,.42,.04,.53)
 else if(o.container)box(g,wood,0,.25,0,.58,.5,.55)
 else if([105,115].includes(id))ball(g,gold,0,.2,0,.29,.4,.29)
 else mesh(g,rock,mat(id===119?0x32b481:id===192?0xaee1ed:0xbf8739),0,.21,0,.38,.46,.38)
 return !fixed
}
