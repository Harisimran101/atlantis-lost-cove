// A physical, articulated animal, in metres. Positive Z faces the observer.
// The swept sections below share one interleaved draw with the player's suit.
import {Vector3,Matrix4,Euler} from 'three'
import {marsFloor} from './mars.js'
const {sin,cos,PI,max,min,hypot,abs}=Math
import {queen} from './imported.js'
import {dens} from './habitats.js'
export const den=dens[0],stature=60*.3048
export const giantFloats=55000*27
const models=[]
const black=[.041,.031,.037],skin=[.166,.136,.145], tendon=[.322,.151,.116]
const horn=[.552,.436,.298], ivory=[.943,.803,.57],claw=[.119,.089,.079],plate=[.366,.32,.274]
const recess=[.022,.012,.014],fire=[1.82,.472,.089],hot=[1.92,1.53,.73]
function sculpt(lod,index){
 const key=2*index+lod
 if(models[key])return models[key]
 const boneTint=[[1,1,1],[.84,.72,.64],[1,.51,.39],[1.55,1.58,1.48]][index]
 const glow=[fire,[.23,1.4,1.85],[1.89,.052,.035],[1.55,1.33,.34]][index]
 let seed=1731
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const parts=[]
 let batch
 const segment=(parent,x,y,z)=>{
    batch={parent,pivot:[x,y,z],points:[],matrix:new Matrix4()}
    parts.push(batch);return batch
 }
 // Each row gives centre and two radii. Parallel transport along the
 // spine avoids flips at bends in the antlers, fingers and mandibles.
 function tube(color,path,count=9,ridges=.052){
    const n=max(4,Math.round(count*(lod?.54:1)))
    let prev,axis
    const material=color===hot||color===fire?18:28
    if(color===horn||color===plate)color=color.map((a,i)=>a*boneTint[i])
    if(color===fire)color=glow
    const v=(pt,l)=>batch.points.push(...pt,0,0,color[0]*l,color[1]*l,color[2]*l,material)
    for(let j=0;j<path.length;j++){
       const [x,y,z,r,b=r]=path[j]
       const d=new Vector3(...path[min(j+1,path.length-1)]).sub(new Vector3(...path[max(0,j-1)])).normalize()
       if(!axis)axis=new Vector3(...(abs(d.x)<.87?[1,0,0]:[0,0,1]))
       axis.addScaledVector(d,-d.dot(axis)).normalize()
       const other=new Vector3().crossVectors(axis,d)
       const row=[]
       for(let i=0;i<n;i++){
         const a=i*2*PI/n,k=1+ridges*(sin(5*a+.72*j)+rand()-.5)
         const u=cos(a)*r*k,w=sin(a)*b*k
         row.push([x+u*axis.x+w*other.x,y+u*axis.y+w*other.y,z+u*axis.z+w*other.z])
       }
       if(prev)for(let i=0;i<n;i++){
          const k=(i+1)%n,l=material===18?1:(.82+.24*rand())*(j===1?.73:1)
          if(path[j-1][3]){v(prev[i],l);v(prev[k],l);v(row[i],l)}
          if(r){v(row[k],l);v(row[i],l);v(prev[k],l)}
       }
       prev=row
    }
 }
 function bulb(c,x,y,z,w,h,r,n=10){
   const rings=[],steps=lod?4:7
   for(let j=0;j<=steps;j++){
     const a=PI*(j/steps-.5),b=j===0||j===steps?0:cos(a)
     rings.push([x,y+h*sin(a),z,w*b,r*b])
   }
   tube(c,rings,n,.031)
 }
 const base=segment(null,0,0,0)
 const chest=segment(base,0,7.2,0)
 tube(skin,[[0,6.2,0,0],[0,6.95,0,1.35,.89],[0,7.38,-.02,1.4,1.03],[0,8.4,-.16,.83,.81],[0,9.12,-.22,1.15,.96],[0,10.6,-.31,1.91,1.32],[0,11.94,-.37,2.07,1.49],[0,12.8,-.45,2.28,1.43],[0,13.7,-.65,1.4,1.07],[0,14.17,-.39,0]],23,.09)
 tube(skin,[[0,11,-.7,1.34],[0,12.8,-.53,1.59],[0,13.61,.03,1.22],[0,13.93,1,.79],[0,14.04,1.61,.62]],17)
 // Vertebral crest, collar, sternum and curved ribs, with exposed cartilage.
 for(let i=0;i<12;i++){
   const y=7.64+.56*i,w=1.31-.042*(i-8)**2
   bulb(plate,0,y,-.66-max(-.24,w),.38,.41,.32,8)
   tube(claw,[[0,y,-.68-w,.24],[0,y+.39,-1.1-w,.16],[0,y+.62,-1.45-w,0]],7)
 }
 for(let s of [-1,1]){
   const mirror=(c,a,n,q)=>tube(c,a.map(([x,...p])=>[x*s,...p]),n,q)
   mirror(plate,[[.12,10.55,1,.093],[.14,11.74,1.12,.26],[.27,12.37,1.19,.21],[1.51,12.96,.71,.39],[2.85,12.69,.12,.17]],12)
   for(let j=0;j<8;j++){
     const y=12.32-j*.493,w=2.16-.148*j-.024*max(0,j-3)**2,r=.159-.007*j
     mirror(j<6?plate:tendon,[[.087,y-.54,1.28-j*.063,.044],[.52,y-.26,1.33-j*.065,r],[.83*w,y+.23,.86-j*.066,r*1.2],[w,y+.18,-.05,r*1.44],[w*.87,y-.08,-1.11,r*1.21],[w*.45,y+.19,-1.69+j*.103,.09]],12,.102)
   }
   for(let k=0;k<5;k++)mirror(skin,[[.24+.11*k,7.26,.83,.11],[.18+.114*k,8.47,.71,.09],[.39+.18*k,9.5,.91,.052]],6)
   // Thin secondary tendons and hanging strips of worn hide.
   for(let j=0;j<5;j++){
     const x=1.32+.157*j
     mirror(j%2?black:tendon,[[x,11.62,-.86,.127],[x+.13,10.68,-.99,.116],[x-.21,9.21,-.86,.069],[x+.08,7.43+(j%3)*.79,-.73,0]],6)
   }
   bulb(skin,s*2.32,12.43,-.19,1.11,1.12,1.19,15)
   for(let j=0;j<6;j++){
     const x=1.33+.36*j,y=13.22-.102*j
     mirror(j%2?claw:plate,[[x-.42,y-.79,-.11,.18],[x,y,-.13,.45],[x+.37,y+.68,-.39,.24],[x+.38+.21*j,y+1.51-.12*j,-1.08-.05*j,0]],10,.12)
   }
 }
 // Cracked sternum, illuminated tissue and recurved hooks under the ribs.
 bulb(recess,0,10.63,1.16,.52,1.15,.187,14)
 bulb(fire,0,10.67,1.32,.236,.514,.122,12)
 for(const s of [-1,1]){
   for(let j=0;j<7;j++){
      const y=11.74-.38*j,w=.52+.126*sin(j*.91)
      tube(j%2?horn:plate,[[s*(w+.3),y+.23,1.14,.133],[s*w,y+.069,1.35,.128],[s*w*.62,y,1.5,.076],[s*.1,y-.13,1.546,0]],8)
      if(!lod)tube(tendon,[[s*.18,y,1.39,.061],[s*.44,y-.218,1.334,.056],[s*1.43,y+.07,.75,.018]],6)
   }
   for(let j=0;j<4;j++){
      const y=11.8-.54*j
      tube(plate,[[s*1.63,y,-.51,.144],[s*2.24,y-.42,-.72,.133],[s*2.59,y-1.1,-.34,.091],[s*2.2,y-1.75,.24,0]],8)
   }
 }
 const head=segment(chest,0,13.87,1.19)
 // Long asymmetric skull, two pairs of eye sockets, split nasal armour.
 bulb(black,0,14.09,1.49,1.16,1.29,1.22,19)
 bulb(recess,0,13.21,2.16,.74,.85,.46,16)
 tube(plate,[[0,13.35,2.83,0],[0,13.98,2.54,.25,.31],[0,14.56,2.35,.61,.42],[0,15.27,1.74,.72,.5],[0,15.56,1.24,0]],15)
 for(const s of [-1,1]){
   const mirror=(c,a,n,q)=>tube(c,a.map(([x,...p])=>[x*s,...p]),n,q)
   mirror(horn,[[.11,14.17,2.64,.11],[.73,14.59,2.38,.29],[1.05,14.82,1.95,.43],[1.11,15.19,1.24,.19],[1.24,15.47,.96,0]],11,.095)
   mirror(plate,[[.19,13.48,2.61,.078],[.79,13.83,2.29,.22],[1.07,14.09,1.93,.19],[1.43,14.43,1.61,0]],12)
   mirror(claw,[[.38,13.64,2.46,.2],[.83,13.4,2.31,.19],[1.14,12.67,2.22,.13],[.88,12.14,2.79,0]],10)
   for(let i=0;i<2;i++){
      const x=.47+i*.352,y=14.136+i*.187,z=2.565-.22*i
      bulb(recess,x*s,y,z-.098,.29,.222,.132,12)
      bulb(fire,x*s,y,z+.082,.135-i*.031,.093,.091,12)
      bulb(hot,x*s,y,z+.153,.048,.064,.036,10)
   }
   // Jagged face flanges and secondary jaws.
   mirror(plate,[[.86,13.9,1.94,.27],[1.31,13.27,2.26,.202],[1.51,12.73,2.79,.144],[1.28,12.57,3.26,.078],[.83,12.94,3.41,0]],12)
   for(let j=0;j<5;j++){
     const w=1.12+.083*j
     mirror(horn,[[w,13.56-.17*j,2.19+.121*j,.094],[w-.32,13.44-.16*j,2.48+.118*j,0]],7)
   }
   for(let j=0;j<index+1;j++){
      const w=1.23+j*.41
      mirror(j%2?plate:horn,[[w,15.21+.28*j,1,.22],[w+.59,16.12+j*.23,.56,.174],[w+1.29,16.57+.34*j,.1,0]],9)
   }
   if(index===1||index===2)mirror(plate,[[.42,15.14,1.47,.36],[.48,16.54,1.08,.29],[.91,17.32,1.48,.18],[1.44,18.12,1.66,0]],10)
   if(index===3)mirror(horn,[[.96,14.58,1.41,.314],[2.42,14.85,1.41,.284],[3.71,15.68,.94,.21],[4.81,16.72,.42,0]],11)
   // Keratin horns, broken secondary tines and surface grooves.
   mirror(horn,[[.63,14.52,1.48,.49],[1.04,15.09,1.29,.55],[1.64,15.33,1.16,.426],[2.22,15.66,.88,.35],[2.61,16.31,.49,.26],[2.71,17.07,.34,.17],[2.54,17.79,.25,.088],[2.73,stature,.38,0]],13,.13)
   mirror(plate,[[1.28,15.23,1.26,.34],[1.49,15.97,1.34,.27],[1.38,16.51,1.54,.14],[1.01,17.04,1.88,0]],10,.11)
   mirror(horn,[[2.52,16.28,.54,.27],[3.19,16.73,.21,.195],[3.57,17.55,-.28,0]],9)
   mirror(claw,[[1.09,14.15,1.75,.31],[1.68,14.36,1.24,.24],[2.28,14.28,.53,.11],[2.71,14.61,.08,0]],9)
   for(let j=0;j<5;j++){
      const x=.085+.137*j,z=2.73-.072*j
      mirror(ivory,[[x,13.645,z,.097],[x,13.46,z+.064,.065],[x*.91,13.239-.087*(j%3),z+.02,0]],7)
   }
 }
 const jaw=segment(head,0,13.75,1.78)
 for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const x=.21+j*.137
      tube(j%2?tendon:black,[[s*x,12.61+.11*j,2.65-j*.104,.074],[s*(x+.031),12.09,2.72-j*.092,.056],[s*(x-.13),11.14+j*.151,2.91-j*.11,.033],[s*x,10.4+sin(j*2),2.68,0]],6)
    }
    tube(plate,[[s*.82,13.58,1.92,.24],[s*.659,12.87,2.27,.166],[s*.284,12.54,2.66,.22],[0,12.57,2.79,.115]],10)
    for(let j=0;j<5;j++){
      let x=(.078+.117*j)*s,z=2.733-.06*j
      tube(ivory,[[x,12.58+.074*j,z,.084],[x*.9,12.95+.073*j,z+.111,0]],7)
    }
 }
 const limbs=[]
 for(const s of [-1,1]){
   const mirror=(c,a,n,q)=>tube(c,a.map(([x,...p])=>[x*s,...p]),n,q)
   // The hip armour bridges the pelvis and upper leg as the foot plants.
   const leg=segment(base,s*1.01,7.21,0)
   bulb(skin,s*1.14,6.86,-.073,1.037,.968,.927,13)
   mirror(plate,[[.29,6.99,.85,.133],[1.13,7.45,.67,.259],[1.82,7.57,.03,.24],[2.19,7.95,-.52,0]],11)
   for(let k=0;k<4;k++){
     const a=.78+k*.21
     mirror(k%2?black:tendon,[[a,7.39,.72,.097],[a+.38,6.75,.84,.134],[a+.5,5.93,.84,.085],[a+.42,5.49,.85,0]],7)
   }
   mirror(claw,[[.98,7.25,-.61,.31],[1.64,7.49,-.91,.19],[2.11,7.64,-1.63,0]],10)
   mirror(skin,[[1.39,2.36,-.44,.39],[1.48,1.56,-.26,.49],[1.61,.83,.08,.38],[1.61,.46,.13,.49]],12)
   mirror(skin,[[.48,7.08,0,.64],[1.11,6.83,0,.99],[1.45,5.69,.39,.79],[1.81,4.88,.69,.56],[1.93,4.34,.96,.48],[1.86,3.42,.38,.53],[1.46,2.39,-.56,.31],[1.63,.65,.11,.32],[1.61,.19,.24,.4]],15,.107)
   mirror(plate,[[1.02,6.27,.74,.33],[1.46,5.45,.97,.34],[1.9,4.39,1.32,.35],[1.96,4.06,1.49,0]],11)
   mirror(claw,[[1.63,4.5,.998,.35],[1.28,3.04,-.21,.24],[1.12,2.27,-1.38,0]],10)
   mirror(plate,[[1.97,4.09,1.12,.18],[1.83,2.54,-.35,.124],[1.78,.64,.25,.07]],8)
   bulb(black,1.62*s,.41,.12,.62,.443,.84)
   for(let i=-1;i<=1;i++){
     const x=1.63+i*.36
     mirror(skin,[[1.62,.45,.04,.31],[x,.28,.91,.262],[x+i*.1,.13,1.32,.112]],8)
     mirror(horn,[[x,.29,1,.15],[x+i*.1,.13,1.44,0]],7)
   }
   const arm=segment(chest,s*2.62,12.37,.12)
   mirror(skin,[[2.28,12.51,-.12,.81],[2.83,12.12,0,1],[3.52,10.94,-.25,.72],[4.28,9.26,-.86,.49],[4.74,8.37,-.98,.47]],15,.085)
   mirror(plate,[[2.39,12.8,.66,.12],[3.2,11.91,.69,.28],[3.83,10.48,.18,.23],[4.34,9.19,-.53,.122]],10)
   for(let j=0;j<4;j++)mirror(tendon,[[2.68+.133*j,12.18,.79,.119],[3.42+.17*j,10.71,.28,.094],[4.56,8.65,-.61,.068]],7)
   const wrist=segment(arm,s*4.61,8.64,-.92)
   mirror(skin,[[4.47,8.79,-.89,.427],[4.76,8.15,-.83,.62],[5.12,7.04,-.43,.68],[5.42,5.6,.35,.39],[5.52,4.35,1.1,.276],[5.47,3.82,1.4,.52],[5.56,3.31,1.62,.474]],14,.084)
   for(let j=0;j<4;j++){
      mirror(plate,[[5.21-.16*j,8.33,-.26,.165],[5.6-.19*j,7.34,.14,.174],[5.81-.14*j,5.76,.56,.088],[5.71-.087*j,4.19,1.34,.042]],8)
      mirror(claw,[[5.42,7.91-j*.52,-.89+j*.32,.227],[6.1,8.12-j*.57,-1.04+j*.31,.16],[6.68-j*.16,8.86-j*.59,-1.19+j*.32,0]],8)
   }
   const hand=segment(wrist,s*5.46,4.01,1.28)
   for(let j=0;j<5;j++){
      const k=j-2,x=5.52+.49*k,y=1.29+.18*k*k
      mirror(skin,[[5.52+.17*k,3.77,1.53,.18],[5.55+.33*k,3.23,1.84,.162],[x,2.59+.12*k*k,2.06,.13],[x+.12*k,y+.4,2.31,.11]],8)
      mirror(horn,[[x+.12*k,y+.42,2.3,.124],[x+.15*k,y-.21,2.42,.072],[x+.12*k,y-.74,2.19,0]],8)
   }
   limbs.push({s,leg,arm,wrist,hand})
 }
 let count=0
 for(const p of parts){p.points=new Float32Array(p.points);count+=p.points.length}
 if(count>giantFloats)throw Error('Creature capacity '+count/27)
 return models[key]={parts,base,chest,head,jaw,limbs,count}
}
const euler=new Euler(),shift=new Matrix4()
function pose(p,x=0,y=0,z=0){
 const [a,b,c]=p.pivot
 p.matrix.makeRotationFromEuler(euler.set(x,y,z,'YXZ')).setPosition(a,b,c).multiply(shift.makeTranslation(-a,-b,-c)).premultiply(p.parent.matrix)
}
export function sentinel(out,start,eye,time,state,index=0){
 const stats=state?.giants?.[index],age=stats?.hp===0?time-stats.death:0
 if(age>1.86)return 0
 const active=state?.index===index||state?.index===undefined
 const t=time+index*2.31,alarm=active?state?.alarm||0:0,stride=stats?.hp===0?stats.stride:active?state?.step||0:0
 const flash=max(0,1-(time-(stats?.flash??-9))/.21)
 const b=index===4?state?.boss:null
 const [x,origin]=b?[b.x,b.z]:dens[index],z=origin+(b?0:stride*5.4)
 const dx=eye[0]-x,dz=eye[2]-z,dist=hypot(dx,dz)
 if(dist>96||-dx*sin(eye[3])+dz*cos(eye[3])< -10)return 0
 if(index===4)return queen(out,start,x,marsFloor(x,z),z,b?.yaw??Math.atan2(dx,dz),time,age,flash,alarm,dist,b,stats?.rage)
 const lod=+(dist>46),model=sculpt(lod,index)
 const {base,chest,head,jaw,limbs}=model
 const cycle=sin(t*1.38),exhale=sin(.71*t),turn=Math.atan2(dx,dz)
 const lean=alarm*.136
 const y=marsFloor(x,z)-.073
 const fall=min(1,age*.83)
 base.matrix.makeRotationX(-fall*fall*1.55).setPosition(x,y-max(0,age-1.1)*8,z)
 const pulse=.58+.35*sin(t*3.7)+.26*alarm
 pose(chest,.017*cycle+lean-flash*.142,.048*exhale,.024*sin(.6*t))
 pose(head,.14*alarm+.061*exhale,min(.98,max(-.98,turn))*(.45+.55*alarm)+.077*sin(t*.83),.067*cycle+.13*alarm)
 pose(jaw,.082+.065*exhale+.532*alarm**3*(.76+.24*sin(t*7.8)))
 for(const {s,leg,arm,wrist,hand} of limbs){
   const k=max(0,min(1,2*stride-(s>0?1:0))),swing=sin(k*PI)
   const shiftZ=5.4*(k*k*(3-2*k)-stride)+s*.37
   const floor=marsFloor(x+s*1.62,z+shiftZ+.45)
   leg.matrix.copy(base.matrix)
   leg.dy=floor-y-.13+swing*1.28
   leg.dz=shiftZ
   pose(arm,-.049*exhale-.075*s*cycle-.82*alarm+.25*s*sin(stride*PI*2),.042*cycle,s*(.058*sin(t*.7+s)-.22*alarm))
   pose(wrist,.104*sin(t*.79+s)-.39*alarm,.047*s*cycle,-s*.07)
   pose(hand,.12*sin(1.9*t+s)+.32*alarm,.08*sin(t),s*.126*cycle)
 }
 let at=start*9
 for(const part of model.parts){
   const a=part.points,b=part.matrix.elements
   out.set(a,at)
   for(let j=0;j<a.length;j+=9){
     const u=a[j],v=a[j+1],w=a[j+2],leg=part.dz!==undefined?min(1,max(0,1-v/7.25)):0
     if(a[j+8]===18){
       out[at+j+5]*=pulse;out[at+j+6]*=pulse;out[at+j+7]*=pulse
     }
     if(flash){out[at+j+5]+=flash*.83;out[at+j+6]+=flash*.16}
     out[at+j]=u*b[0]+v*b[4]+w*b[8]+b[12]
     out[at+j+1]=u*b[1]+v*b[5]+w*b[9]+b[13]+(leg?leg*part.dy:0)
     out[at+j+2]=u*b[2]+v*b[6]+w*b[10]+b[14]+(leg?leg*part.dz:0)
   }
   at+=a.length
 }
 return model.count/9
}
