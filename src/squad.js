import {marsFloor,marsBounds} from './mars.js'
import {sweep} from './ballistics.js'
import {denFor} from './queenAI.js'
const {sin,cos,hypot,min,max,atan2}=Math
export const squadSize=12
export function squad(){
 return Array.from({length:squadSize},(_,id)=>({id,x:0,z:0,hp:100,face:0,pace:0,speed:0,fired:-10,cooldown:id*.071,ready:false}))
}
export function rally(r,force=false){
 const h=r.hunt
 for(const a of h.allies||[]){
   if(a.ready&&!force&&(h.hold||hypot(a.x-r.pos[0],a.z-r.pos[2])<90))continue
   const row=Math.floor(a.id/4),slot=a.id%4-1.5,angle=r.yaw||0
   const back=(row===0?-5.2:row===1?-.3:6.6),side=slot*3.7
   a.x=r.pos[0]+side*cos(angle)-back*sin(angle);a.z=r.pos[2]+side*sin(angle)+back*cos(angle)
   a.x=max(marsBounds.west+1,min(marsBounds.east-1,a.x))
   a.z=max(marsBounds.north+1,min(marsBounds.south-1,a.z))
   a.ready=true;a.face=Math.PI-angle;a.speed=0;a.shot=null;a.fired=-10
 }
}
export function commandSquad(r){
 if(!r.hunt.allies?.some(a=>a.hp))return
 r.hunt.hold=!r.hunt.hold
 if(!r.hunt.hold)rally(r)
 r.hudChange?.()
}
// A staggered fire-control update spreads collision queries over frames.
export function updateSquad(r,dt,applyDamage){
 if(!dt||r.hunt.knocked||r.hunt.squadEnabled===false)return
 const h=r.hunt,t=r.time
 rally(r)
 for(const a of h.allies){
   if(!a.hp)continue
   const offset=(a.id%4-1.5)*3.7,row=Math.floor(a.id/4)
   const zoff=(row===0?-5.2:row===1?-.3:6.6),yaw=r.yaw||0
   const destX=r.pos[0]+offset*cos(yaw)-zoff*sin(yaw),destZ=r.pos[2]+offset*sin(yaw)+zoff*cos(yaw)
   let target=null,best=33
   for(const p of h.pack)if(p.hp){
     const d=hypot(p.x-a.x,p.z-a.z)
     if(d<best){best=d;target={p,id:-1,x:p.x,z:p.z,y:marsFloor(p.x,p.z)+1.05+p.lift}}
   }
   if(best>17)for(let i=0;i<h.giants.length;i++)if(h.giants[i].hp){
     const [x,z]=denFor(h,i),d=hypot(x-a.x,z-a.z)
     if(d<min(best+9,43)){best=d;target={p:h.giants[i],id:i,x,z,y:marsFloor(x,z)+(i===4?16:8)}}
   }
   let dx=destX-a.x,dz=destZ-a.z
   if(h.hold)dx=dz=0
   if(target&&best<5.1){dx+=(a.x-target.x)*2;dz+=(a.z-target.z)*2}
   for(const b of h.allies){
     if(a===b||!b.hp)continue
     const x=a.x-b.x,z=a.z-b.z,d=hypot(x,z)
     if(d<1.5){dx+=x*(1.5-d);dz+=z*(1.5-d)}
   }
   const d=hypot(dx,dz),speed=min(4.5,max(0,d-.32)*2)
   const move=min(d,dt*speed)
   if(d>.02&&move>0){
     let x=a.x+dx/d*move,z=a.z+dz/d*move
     // Follow the terrain but slide around solid rock and constructions.
     const level=marsFloor(a.x,a.z)
     for(const o of r.marsSolids||[]){
       if(o.y<level+.65||Math.abs(x-o.x)>3+(o.r||o.w||0)||Math.abs(z-o.z)>3+(o.r||o.d||0))continue
       const rr=(o.r||max(o.w||0,o.d||0))+.47,u=x-o.x,v=z-o.z,dist=hypot(u,v)
       if(dist<rr&&dist>.001){x=o.x+u*rr/dist;z=o.z+v*rr/dist}
     }
     a.x=max(marsBounds.west+.4,min(marsBounds.east-.4,x));a.z=max(marsBounds.north+.4,min(marsBounds.south-.4,z))
     a.pace+=move
   }
   a.speed=speed
   const desired=target?atan2(target.x-a.x,target.z-a.z):d>.35?atan2(dx,dz):a.face
   a.face+=atan2(sin(desired-a.face),cos(desired-a.face))*min(1,dt*8)
   a.cooldown=max(0,a.cooldown-dt)
   if(!target||a.cooldown>0)continue
   a.cooldown=.62+(a.id%4)*.16
   const origin=[a.x+sin(a.face)*.8,marsFloor(a.x,a.z)+1.22,a.z+cos(a.face)*.8],end=[target.x,target.y,target.z]
   if(sweep({...r,car:null},origin,end,.015))continue
   a.fired=t;a.shot={from:origin,end}
   // High-volume machine gun support, lower damage against thick shell.
   applyDamage(target.p,target.id,target.id===4?.115:target.id>=0?.15:.36)
   if(hypot(a.x-r.pos[0],a.z-r.pos[2])<15&&a.id%3===0)r.noise?.('cannon',hypot(a.x-r.pos[0],a.z-r.pos[2]),0)
 }
}

