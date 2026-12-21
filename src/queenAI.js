import {dens,giantHealth} from './habitats.js'
import {marsFloor,marsBounds} from './mars.js'
const {sin,cos,hypot,min,max,abs,atan2}=Math
export const nest=dens[4]
export function spawnQueen(){
 return {x:nest[0],z:nest[1],yaw:0,mode:'watch',clock:0,pace:0,speed:0,
   active:false,attack:null,impact:null,recovery:0,wind:0,slam:0}
}
// Steering samples the height field and the same hard obstacles as the rover.
// Re-evaluate a short fan at 5 Hz. Keep the queen moving between decisions.
function steer(r,b,bearing){
 let score=-Infinity,yaw=bearing
 const base=marsFloor(b.x,b.z)
 for(const a of [0,.46,-.46,.92,-.92,1.48,-1.48,2.1,-2.1]){
   const theta=bearing+a,x=b.x+sin(theta)*5,z=b.z+cos(theta)*5
   if(abs(x)>marsBounds.east-1||abs(z)>marsBounds.south-1)continue
   let quality=7*cos(a)+cos(theta-b.yaw)-abs(marsFloor(x,z)-base)*.91
   for(const o of r.marsSolids||[]){
     if(o.y<base+2||abs(o.x-x)>o.r+4||abs(o.z-z)>o.r+4)continue
     quality-=max(0,o.r+3-hypot(x-o.x,z-o.z))*6
   }
   if(quality>score){score=quality;yaw=theta}
 }
 b.bearing=yaw;b.next=b.clock+.19
}
function strike(r,b,a){
 const h=r.hunt
 b.impact={target:a.target,kind:a.kind,at:r.time}
 b.attack=null;b.recovery=h.giants[4].rage?1.13:1.92
 const d=hypot(r.pos[0]-a.target[0],r.pos[2]-a.target[2])
 const dodge=a.kind==='slam'&&r.pos[1]>marsFloor(r.pos[0],r.pos[2])+2.3
 const hit=!dodge&&d<a.radius&&h.armor>0
 h.shake=max(h.shake,hit?.61:d<14?.27:.08)
 r.noise?.('step')
 if(hit){
    h.armor=max(0,h.armor-(a.kind==='slam'?40:28));h.hurt=r.time
    h.shake=.67;h.scoped=false
    if(!h.armor){
      h.knocked=true;h.trigger=false;r.onKnockout?.();r.keys.clear();r.stick=[0,0]
      r.vel.fill(0);r.car.speed=0
    }
 }
}
export function pursue(r,dt){
 const h=r.hunt,b=h.boss,q=h.giants[4]
 if(!q.hp){b.active=false;b.attack=null;b.speed=0;return}
 if(!dt||h.knocked)return
 const [x,,z]=r.pos,dist=hypot(x-b.x,z-b.z),bearing=atan2(x-b.x,z-b.z)
 b.clock+=dt
 if(!b.active){
   if(dist>55&&r.time-q.flash>.7)return
   b.active=true;b.mode='stalk';b.recovery=2.4;b.clock=0;b.next=0
   r.noise?.('roar');h.shake=.34
 }
 if(dist>112){
   b.mode='return';b.attack=null
   if(hypot(b.x-nest[0],b.z-nest[1])<2||dist>150){h.boss=spawnQueen();return}
 }else if(b.mode==='return'){b.mode='stalk';b.next=0}
 const home=b.mode==='return'
 const a=b.attack
 if(a){
   a.elapsed+=dt
   b.wind=min(1,a.elapsed/a.windup)
   if(a.elapsed>a.windup){
     const p=min(1,(a.elapsed-a.windup)/a.flight)
     b.wind=1-p;b.slam=sin(p*Math.PI)
     if(p>=1)strike(r,b,a)
   }
 }else{
   b.wind=0;b.slam=0;b.recovery-=dt
   if(!home&&b.recovery<=0&&dist<68){
     const close=dist<18
     b.attack={kind:close?'slam':'acid',elapsed:0,windup:close?.95:1.06,
       flight:close?.31:max(.57,dist/39),target:[x,marsFloor(x,z)+.12,z],radius:close?5.4:4.1,
       source:[b.x+sin(b.yaw)*3,marsFloor(b.x,b.z)+25,b.z+cos(b.yaw)*3]}
     r.noise?.(close?'step':'roar')
   }
 }
 const direction=home?atan2(nest[0]-b.x,nest[1]-b.z):bearing
 const move=home||dist>12.5&&!b.attack&&b.clock>.88
 if(move&&b.clock>=b.next)steer(r,b,direction)
 const turn=(move?b.bearing??direction:direction)-b.yaw
 b.yaw+=atan2(sin(turn),cos(turn))*min(1,dt*5.4)
 b.speed+=((move?(q.rage?9.5:6.6):0)-b.speed)*min(1,dt*6)
 const stride=b.speed*dt
 b.x=max(marsBounds.west+1,min(marsBounds.east-1,b.x+sin(b.yaw)*stride))
 b.z=max(marsBounds.north+1,min(marsBounds.south-1,b.z+cos(b.yaw)*stride))
 const old=b.pace;b.pace+=stride
 if(Math.floor(old/5.8)!==Math.floor(b.pace/5.8)&&dist<50){
   r.noise?.('step');h.shake=max(h.shake,.17)
 }
}
export const denFor=(h,i=h.index)=>i===4?[h.boss.x,h.boss.z]:dens[i]
export const advanceOf=(h,i=h.index)=>i===4?0:5.4*h.step
export const battleNear=h=>h.boss.active&&h.boss.mode!=='return'

