import {Vector3,Ray} from 'three'
import {brood,dens,cache,nearest} from './habitats.js'
import {sentinel,giantFloats} from './hollowOne.js'
import {hunter} from './fieldMeshes.js'
import {marsFloor} from './mars.js'
const {hypot,sin,cos,max,min,abs}=Math
export function newHunt(){
 return {giants:dens.map((_,i)=>({hp:i===4?12:3,flash:-10,death:-10,stride:0})),pack:brood(),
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
 if(!onFoot(r)||h.armed||!atCache(r))return false
 h.armed=true;h.stowed=false
 r.noise?.('click')
 say(r,'Vesper equipped  ·  G for giant territories',3)
 return true
}
export function aim(r){
 if(!onFoot(r)||!r.hunt.armed)return
 r.hunt.scoped=!r.hunt.scoped
 r.boom=null
 r.hudChange?.()
}
export function reload(r){
 const h=r.hunt
 if(!onFoot(r)||!h.armed||h.rounds===5||h.reload||r.settings.paused)return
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
export function fire(r){
 const h=r.hunt
 if(!onFoot(r)||!h.armed||!r.eye||h.reload||r.time-h.fired<.62)return
 if(r.settings.paused){say(r,'Resume with P to fire');return}
 if(!h.rounds){reload(r);return}
 const shot=castShot(r)
 h.fired=r.time;h.rounds--;h.hit=shot?.point||null;h.shake=max(h.shake,.205)
 r.noise?.('shot')
 if(!shot?.target){say(r,'',0);return}
 const {target,id,point}=shot
 const giant=id>=0
 const boss=id===4
 const critical=giant&&point[1]>marsFloor(dens[id][0],dens[id][1]+h.step*5.4)+(boss?26.5:12.65)
 target.hp=max(0,target.hp-(critical?(boss?2:3):1))
 if(boss&&target.hp&&target.hp<=6&&!target.rage){
    target.rage=true;h.shake=.91;r.noise?.('roar')
 }
 if(giant){target.flash=r.time;h.alarm=.99}
 if(!target.hp){
   target.death=r.time;target.stride=h.step
   if(giant){h.shake=.65;r.noise?.('roar')}
 }
 const all=h.giants.every(g=>!g.hp)
 say(r,!giant?'Hunter down':boss?target.hp?(critical?'Critical hit':'Queen hit')+'  ·  '+target.hp+' / 12':all?'Hunt complete  ·  Queen vanquished':'Alien Queen defeated':target.hp?'Hit  ·  '+target.hp+' / 3 remaining':all?'Hunt complete':critical?'Critical hit  ·  Giant down':'Giant down',target.hp?.74:2.3)
 return target
}
export function animateHunt(r,dt){
 const [x,,z]=r.pos,h=r.hunt,t=r.time
 const i=nearest(x,z)
 if(i!==h.index)Object.assign(h,{index:i,step:0,alarm:0,roared:false})
 h.stowed=!!(r.driving||r.flight||r.crossing||r.reading||r.takePhoto)
 if(h.stowed)h.scoped=false
 if(h.reload&&h.reload<=t){h.rounds=5;h.reload=0;r.noise?.('click')}
 if(h.message&&t>h.expires)h.message=''
 const [u,v]=dens[i]
 const range=hypot(u-x,v-z)
 let threats=0
 if(dt>0&&range<69)for(const p of h.pack){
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
 const key=[atCache(r),h.message,h.armed,h.scoped,h.rounds,h.reload,h.fired,h.shield,threats,i,h.giants[i].hp,h.stowed].join()
 h.threats=threats
 if(key!==r.hudKey){r.hudKey=key;r.hudChange?.()}
}
