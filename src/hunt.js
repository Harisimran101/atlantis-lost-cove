import {spawnQueen,denFor,advanceOf,pursue,battleNear} from './queenAI.js'
import {Vector3,Ray} from 'three'
import {brood,dens,cache,nearest} from './habitats.js'
import {sentinel,giantFloats} from './hollowOne.js'
import {hunter} from './fieldMeshes.js'
import {marsFloor} from './mars.js'
const {hypot,sin,cos,max,min,abs}=Math
export function newHunt(){
 return {boss:spawnQueen(),armor:100,knocked:false,hurt:-10,heat:0,hot:false,barrel:1,rocketAt:0,mech:false,
   giants:dens.map((_,i)=>({hp:i===4?12:3,flash:-10,death:-10,stride:0})),pack:brood(),
   armed:false,stowed:false,scoped:false,rounds:5,reload:0,fired:-10,hit:null,
   message:'',expires:-1,shield:-10,index:0,step:0,range:999,alarm:0,shake:0,roared:false}
}
function say(r,txt,span=1.3){
 r.hunt.message=txt;r.hunt.expires=r.time+span
 r.hudChange?.()
}
export const atCache=r=>hypot(r.pos[0]-cache[0],r.pos[2]-cache[1])<6.2
export const onFoot=r=>r.mars&&!r.cave&&!r.driving&&!r.reading&&!r.flight&&!r.crossing
export function pickup(r){
 const h=r.hunt
 if(!onFoot(r)||h.armed||h.knocked||!atCache(r))return false
 h.armed=true;h.mech=false;h.stowed=false
 r.noise?.('click')
 say(r,'Vesper equipped  ·  G for giant territories',3)
 return true
}
export function aim(r){
 if(!onFoot(r)||!r.hunt.armed||r.hunt.knocked)return
 r.hunt.mech=false
 r.hunt.scoped=!r.hunt.scoped
 r.boom=null
 r.hudChange?.()
}
export function reload(r){
 const h=r.hunt
 if(!onFoot(r)||h.knocked||!h.armed||h.rounds===5||h.reload||r.settings.paused)return
 h.reload=r.time+1.48
 r.noise?.('click')
 r.hudChange?.()
}
let scratch
// A single ray against exactly the triangles used for this pose. Only run on
// trigger pull. Both the WASM renderer and WebGL use the same geometry.
export function castShot(r){
 const [x,y,z,yaw,pitch]=r.eye,h=r.hunt
 const ray=new Ray(new Vector3(x,y,z),new Vector3(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)))
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),point=new Vector3()
 const v=scratch??=new Float32Array(giantFloats)
 let range=104,result
 function test(n,target,id){
   for(let i=0;i<n*9;i+=27){
     if(ray.intersectTriangle(a.fromArray(v,i),b.fromArray(v,i+9),c.fromArray(v,i+18),false,point)){
       const d=point.distanceTo(ray.origin)
       if(d<range){
         range=d
         result={target,id,point:point.toArray()}
       }
     }
   }
 }
 h.giants.forEach((g,i)=>{if(g.hp)test(sentinel(v,0,r.eye,r.time,h,i),g,i)})
 for(const p of h.pack)if(p.hp)test(hunter(v,0,r.eye,r.time,p),p,-1)
 // Stop at ridges, standing rocks or the rover.
 for(let d=.22;d<range;d+=.29){
   ray.at(d,point)
   if(point.y<marsFloor(point.x,point.z)){return {point:point.toArray()}}
 }
 for(const rock of [...(r.marsSolids||[]),{x:r.car.x,z:r.car.z,r:1.29,y:marsFloor(r.car.x,r.car.z)+1.78}]){
   const dx=rock.x-x,dz=rock.z-z
   const d=(dx*ray.direction.x+dz*ray.direction.z)/max(.001,cos(pitch)**2)
   if(d<.01||d>=range)continue
   ray.at(d,point)
   if(point.y<rock.y&&hypot(point.x-rock.x,point.z-rock.z)<rock.r*.84)return {point:point.toArray()}
 }
 return result
}
export const cannon=h=>!h.armed||h.mech
export function switchGun(r){
 const h=r.hunt
 if(!onFoot(r)||!h.armed||h.knocked)return
 h.mech=!h.mech;h.scoped=false;h.trigger=false
 r.noise?.('click');r.hudChange?.()
}
function damage(r,target,id,amount,critical){
 const h=r.hunt,giant=id>=0,boss=id===4
 if(!target.hp)return
 target.hp=max(0,Math.round((target.hp-amount)*100)/100)
 if(boss&&target.hp&&target.hp<=6&&!target.rage){
    target.rage=true;h.shake=.73;r.noise?.('roar')
 }
 if(giant){target.flash=r.time;h.alarm=.99}
 if(!target.hp){
   target.death=r.time;target.stride=h.step
   if(giant){h.shake=.65;r.noise?.('roar')}
   if(boss){h.boss.attack=null;h.boss.active=false}
 }
 const all=h.giants.every(g=>!g.hp)
 if(!target.hp)say(r,all?'Hunt complete':boss?'Alien Queen defeated':giant?'Giant down':'Hunter down',2.2)
 else if(critical||!cannon(h))say(r,critical?'Critical hit':'Direct hit',.69)
 return target
}
function muzzle(r,side,height=1.36){
 const [x,y,z]=r.pos,a=r.yaw
 return [x+side*cos(a)+.81*sin(a),y-1.62+height,z+side*sin(a)-.81*cos(a)]
}
function aimPoint(r,dist){
 const [x,y,z,yaw,pitch]=r.eye
 return [x+dist*sin(yaw)*cos(pitch),y+dist*sin(pitch),z-dist*cos(yaw)*cos(pitch)]
}
export function fire(r){
 const h=r.hunt,auto=cannon(h)
 if(!onFoot(r)||h.knocked||!r.eye||!auto&&h.reload||r.time-h.fired<(auto?.119:.62))return
 if(r.settings.paused){say(r,'Resume with P to fire');return}
 if(!auto&&!h.rounds){reload(r);return}
 if(auto&&h.hot)return
 const shot=castShot(r)
 h.fired=r.time;h.hit=shot?.point||null
 h.shake=max(h.shake,auto?.067:.205)
 if(auto){
   h.heat=min(1,h.heat+.074)
   if(h.heat>=1)h.hot=true
   h.barrel=-h.barrel
   const end=shot?.point||aimPoint(r,91)
   h.tracer={at:r.time,from:muzzle(r,h.barrel*.71),end}
 }else h.rounds--
 r.noise?.(auto?'cannon':'shot')
 if(!shot?.target)return
 const {target,id,point}=shot,boss=id===4
 const den=denFor(h,id)
 const critical=id>=0&&point[1]>marsFloor(den[0],den[1]+advanceOf(h,id))+(boss?26.5:12.65)
 const amount=auto?(critical?.53:.26):critical?(boss?2:3):1
 return damage(r,target,id,amount,critical)
}
// A locked round steers toward its tracked opponent. An unlocked round
// flies to the first obstruction or aim point and detonates there.
export function launch(r){
 const h=r.hunt
 if(!onFoot(r)||h.knocked||!r.eye||r.settings.paused||h.rocketAt>r.time||h.missile)return
 const shot=castShot(r)
 let lock=shot?.target&&shot.id>=0?shot.id:-1
 if(!shot&&h.boss.active&&h.giants[4].hp){
    const dx=h.boss.x-r.eye[0],dz=h.boss.z-r.eye[2]
    if(dx*sin(r.eye[3])-dz*cos(r.eye[3])>.91*hypot(dx,dz))lock=4
 }
 const pos=muzzle(r,.64,2)
 h.missile={pos,origin:pos,end:shot?.point||aimPoint(r,93),lock,born:r.time}
 h.rocketAt=r.time+3.4;h.shake=.24
 r.noise?.('shot');r.hudChange?.()
}
function fly(r,dt){
 const h=r.hunt,m=h.missile
 if(!m)return
 const t=r.time-m.born
 if(m.lock>=0&&h.giants[m.lock].hp){
   const [x,z]=denFor(h,m.lock)
   m.end=[x,marsFloor(x,z)+(m.lock===4?22:10),z+(m.lock===h.index?advanceOf(h):0)]
 }
 const delta=m.end.map((v,i)=>v-m.pos[i]),len=hypot(...delta)
 const step=min(len,dt*67)
 const next=m.pos.map((v,i)=>v+delta[i]*step/max(len,.001))
 let blocked=false
 for(let j=1;j<=4;j++){
   const [x,y,z]=m.pos.map((v,i)=>v+(next[i]-v)*j*.25)
   if(y<marsFloor(x,z)||r.marsSolids?.some(o=>abs(x-o.x)<o.r&&y<o.y&&y>o.base&&hypot(x-o.x,z-o.z)<o.r*.91)){
     next.splice(0,3,x,y,z);blocked=true;break
   }
 }
 m.pos=next
 if(!blocked&&step<len&&t<3)return
 h.missile=null;h.blast={at:r.time,pos:next};h.shake=.37
 r.noise?.('step')
 const [x,y,z]=next
 for(const [i,g] of h.giants.entries()){
   const [u,v]=denFor(h,i)
   if(g.hp&&hypot(x-u,z-v-(i===h.index?advanceOf(h,i):0))<(i===4?9:6)&&y<marsFloor(u,v)+(i===4?39:24))damage(r,g,i,3,false)
 }
 for(const p of h.pack)if(p.hp&&hypot(x-p.x,z-p.z,y-marsFloor(p.x,p.z)-1)<7)damage(r,p,-1,1,false)
}

export function animateHunt(r,dt){
 const [x,,z]=r.pos,h=r.hunt,t=r.time
 if(dt>0&&!h.knocked){
   if(h.trigger&&cannon(h)&&!r.menu)fire(r)
   if(t-h.fired>.19)h.heat=max(0,h.heat-dt*.43)
   if(h.heat<.23)h.hot=false
   fly(r,dt)
 }
 pursue(r,dt)
 const i=battleNear(h)?4:nearest(x,z)
 if(i!==h.index)Object.assign(h,{index:i,step:0,alarm:0,roared:false})
 h.stowed=!!(h.knocked||r.driving||r.flight||r.crossing||r.reading||r.takePhoto)
 if(h.stowed){h.scoped=false;h.trigger=false}
 if(h.reload&&h.reload<=t){h.rounds=5;h.reload=0;r.noise?.('click')}
 if(h.message&&t>h.expires)h.message=''
 const [u,v]=denFor(h,i)
 const range=hypot(u-x,v-z)
 let threats=0
 if(dt>0&&!h.knocked&&range<69)for(const p of h.pack){
   if(!p.hp||p.den!==i)continue
   const d=hypot(p.x-x,p.z-z),a=t*.68+p.phase
   const frenzy=i===4&&h.giants[i].rage&&h.giants[i].hp
   const attack=onFoot(r)&&d<(frenzy?50:19)&&(frenzy||d<8||h.alarm>.36||t-h.fired<7)
   const retreat=p.retreat>t
   const destX=attack?x+.27*sin(a):p.homeX+2.3*sin(a)
   const destZ=attack?z+.32*cos(a):p.homeZ+2*cos(a*.83)
   let dx=destX-p.x,dz=destZ-p.z
   if(retreat){dx=p.x-x;dz=p.z-z}
   for(const b of h.pack){
     if(b===p||!b.hp||b.den!==i)continue
     const gap=hypot(p.x-b.x,p.z-b.z)
     if(gap<2.8){dx+=(p.x-b.x)*(2.8-gap);dz+=(p.z-b.z)*(2.8-gap)}
   }
   const l=hypot(dx,dz),speed=retreat?4.9:attack?(frenzy?5.68:3.15):1.15
   const stride=min(l,dt*speed)
   if(l>.02){
     p.x+=dx/l*stride;p.z+=dz/l*stride;p.pace+=stride
     const facing=attack||d<16?Math.atan2(x-p.x,z-p.z):Math.atan2(dx,dz)
     p.face+=Math.atan2(sin(facing-p.face),cos(facing-p.face))*min(1,dt*6)
   }
   p.lift=attack&&!retreat&&d<5?.77*sin(Math.PI*min(1,max(0,(5-d)/3.1))):0
   if(d<10)threats++
   // The exploration suit pulses on close contact, scattering the pack.
   if(attack&&d<2.32&&t-h.shield>3.2){
     for(const b of h.pack)if(b.den===i)b.retreat=t+1.51
     h.shield=t;h.shake=.41;r.noise?.('step')
     say(r,'Suit pulse  ·  Hunters repelled',1.1)
   }
 }
 const key=[h.mech,h.armor,h.hot,Math.round(20*h.heat),Math.ceil(max(0,h.rocketAt-t)*10),h.boss.attack?.kind,h.boss.active,atCache(r),h.message,h.armed,h.scoped,h.rounds,h.reload,h.fired,h.shield,threats,i,h.giants[i].hp,h.stowed].join()
 h.threats=threats
 if(key!==r.hudKey){r.hudKey=key;r.hudChange?.()}
}
