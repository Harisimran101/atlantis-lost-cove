import {spawnQueen,denFor,advanceOf} from './queenAI.js'
import {marsFloor,marsBounds} from './mars.js'
import {dens,cache,territories,giantHealth} from './habitats.js'
import {newHunt,animateHunt} from './hunt.js'
import {parking} from './expeditionActors.js'
const {sin,cos,hypot,abs,min,max}=Math
const clamp=(n,a,b)=>min(b,max(a,n))
export function resetMars(r,recall){
 if(!r.car||recall)r.car=parking()
 r.driving=false;r.car.speed=0;r.hunt??=newHunt()
 Object.assign(r.hunt,{boss:spawnQueen(),trigger:false,missile:null,impacts:[],wake:[],fxUntil:0,launched:-10,tracer:null,tip:null,rifleTip:null,pressure:null,alarm:0,step:0,shake:0,range:999,roared:false,scoped:false,stowed:false,message:'',hit:null,fired:-10})
 r.nearCar=false
 for(const a of r.hunt.allies||[])a.ready=false
}
export function board(r){
 if(r.hunt?.knocked||!r.mars||r.cave||r.flight||r.crossing||r.reading)return false
 const a=r.car
 if(!a||(!r.driving&&hypot(a.x-r.pos[0],a.z-r.pos[2])>7.7))return false
 if(!r.driving){
    r.yaw=r.wantYaw=a.heading
    r.pitch=r.wantPitch=-.24
    r.pos=[a.x,marsFloor(a.x,a.z)+1.62,a.z]
 }else{
    let safe
    for(let j=0;j<24;j++){
      const d=2.29+Math.floor(j/8),angle=j*Math.PI/4+a.heading
      const x=a.x+cos(angle)*d,z=a.z+sin(angle)*d
      if(abs(x)>marsBounds.east||abs(z)>marsBounds.south||(r.marsSolids||[]).some(b=>hypot(b.x-x,b.z-z)<(b.r||1)+.4))continue
      safe=[x,marsFloor(x,z)+1.62,z];break
    }
    if(!safe)return false
    r.pos=safe;r.pitch=r.wantPitch=0
 }
 r.hunt.scoped=false;r.driving=!r.driving;r.vel=[0,0,0];a.speed=0;r.extra=0;r.boom=null;r.actor=null
 r.keys.clear();r.stick=[0,0];r.started=true
 return true
}
export function drive(r,dt,throttle,steer,near){
 const car=r.car,brake=r.keys.has(' ')||r.lift>0
 const target=brake?0:clamp(throttle,-1,1)*(throttle>0?14:6.3)
 const a=brake?24:throttle?8.4:4.5
 car.speed+=clamp(target-car.speed,-a*dt,a*dt)
 const turn=clamp(steer,-1,1)*dt*(car.speed<-.15?-1:1)*(1.88-.064*abs(car.speed))
 car.heading+=turn
 r.wantYaw+=turn
 if(abs(car.speed)>.1)r.wantYaw+=(car.heading-r.wantYaw)*(1-Math.exp(-dt*2.3))
 const u=sin(car.heading),w=-cos(car.heading),step=car.speed*dt
 let x=car.x+u*step,z=car.z+w*step
 const y=marsFloor(x,z),prev=marsFloor(car.x,car.z)
 let stop=abs(x)>marsBounds.east-2||abs(z)>marsBounds.south-2||y-prev>abs(step)*1.18+.002
 for(const b of near(r.marsSolids||[],x,z)){
   const width=(b.r||1)+1.18
   const d=hypot(b.x-x,b.z-z)
   if(d<width&&b.y>y+.46&&d<hypot(b.x-car.x,b.z-car.z)){stop=true;break}
 }
 const den=denFor(r.hunt)
 if(r.hunt.giants[r.hunt.index].hp&&hypot(x-den[0],z-den[1]-advanceOf(r.hunt))<5.1)stop=true
 if(hypot(x-cache[0],z-cache[1])<2.22)stop=true
 if(stop)car.speed=0
 else {car.travel+=step;car.x=x;car.z=z}
 r.pos[0]=car.x;r.pos[2]=car.z;r.pos[1]=marsFloor(car.x,car.z)+1.62
 r.vel[0]=car.speed*u;r.vel[2]=car.speed*w
}
export function followCar(r){
 const c=r.car,yaw=r.yaw,pitch=clamp(r.pitch,-.82,.41)
 const back=7.75*cos(pitch)
 const x=c.x-back*sin(yaw),z=c.z+back*cos(yaw)
 const pivot=r.pos[1]-.18
 const y=max(marsFloor(x,z)+1.44,pivot+1.34-7.75*sin(pitch))
 return [x,y,z,yaw,Math.atan2(pivot-y,back)+.123]
}
export function checkTerritory(r,dt){
 const h=r.hunt
 if(!h)return
 const [x,y,z]=r.pos
 const near=hypot(x-r.car.x,z-r.car.z)<7.7
 if(near!==r.nearCar){r.nearCar=near;r.setNear?.(near)}
 if(r.settings.paused||r.menu||r.flight||r.crossing||r.reading)dt=0
 animateHunt(r,dt)
 const den=denFor(h),alive=h.giants[h.index].hp
 const range=alive?hypot(x-den[0],z-den[1]-advanceOf(h)):999
 h.range=range
 if(r.speedLabel){
    const speed=Math.round(3.6*abs(r.car.speed))+' km/h'
    if(r.speedLabel.textContent!==speed)r.speedLabel.textContent=speed
 }
 if(r.dot){
   r.dot.hidden=range>61
   if(!r.dot.hidden){
     const distance=r.dot.parentElement.clientWidth*min(.402,range/52)/max(.001,range)
     r.dot.style.transform='translate('+((den[0]-x)*distance)+'px,'+((den[1]+advanceOf(h)-z)*distance)+'px)'
   }
 }
 if(r.truckDot){
    r.truckDot.hidden=r.driving||near
    if(!r.truckDot.hidden){
      const d=r.truckDot.parentElement.clientWidth*.408/max(21,hypot(r.car.x-x,r.car.z-z))
      r.truckDot.style.transform='translate('+((r.car.x-x)*d)+'px,'+((r.car.z-z)*d)+'px)'
    }
 }
 const speed=hypot(r.vel[0],r.vel[2])
 const noisy=speed>4.25||r.driving&&speed>.4
 const target=range<16||range<50&&r.time-h.fired<4?1:range<(noisy?44:32)?(noisy?1:speed>.5?.68:.18):0
 const last=h.step
 h.alarm+=clamp(target-h.alarm,-dt*.26,dt*(noisy?.75:.4))
 const limit=h.index===4?0:clamp((h.alarm-.31)*1.46,0,1)
 h.step+=clamp(limit-h.step,-dt*.28,dt*.43)
 h.shake=max(0,h.shake-dt)
 if(last<.48&&h.step>=.48||last<.97&&h.step>=.97){
   h.shake=.36;r.noise?.('step')
 }
 if(h.index!==4&&h.alarm>.91&&!h.roared){h.roared=true;h.shake=.77;r.noise?.('roar')}
 else if(h.alarm<.41)h.roared=false
 if(r.alert){
   r.alert.hidden=range>61
   if(!r.alert.hidden){
     const level=h.alarm>.74?'danger':h.alarm>.31?'warn':'low'
     if(r.alert.dataset.level!==level)r.alert.dataset.level=level
     const label=h.index===4?'Alien Queen · 110 ft':h.alarm>.74?'Spotted':h.alarm>.31?'Listening':territories[h.index]
     if(r.sense.textContent!==label)r.sense.textContent=label
     const metres=Math.round(range)+' m'
     if(r.range.textContent!==metres)r.range.textContent=metres
     r.alertBar.style.transform='scaleX('+(h.index===4?alive/giantHealth(4):max(.035,h.alarm))+')'
     const task=h.index===4?((h.boss.attack?h.boss.attack.kind==='slam'?'Ground slam':'Acid spit':alive>giantHealth(4)*.5?'Hunting':'Enraged')+'  ·  '+Math.ceil(alive/giantHealth(4)*100)+'%'):h.armed&&r.proof!==1?'Giant  ·  '+Math.ceil(alive*10)/10+' / 5   ·   '+h.pack.filter(b=>b.den===h.index&&b.hp).length+' hunters':r.proof===2?'Survey complete':r.proof===1?'Retreat beyond 45 m':h.alarm>.74?'Back away slowly':'Photograph the giant · K'
     if(r.objective.textContent!==task)r.objective.textContent=task
   }
 }
 if(r.proof===1&&hypot(x-den[0],z-den[1])>45&&hypot(x-den[0],z-den[1])<62&&!r.flight&&!r.crossing&&!r.reading)r.onProof?.(2)
}
// Verify that the head and chest are in frame and the skyline is unobstructed.
export function framedGiant(r){
 if(r.hunt?.knocked||!r.mars||r.cave||!r.eye||!r.hunt||r.hunt.range>(r.hunt.index===4?52:45)||r.hunt.range<7)return false
 const den=denFor(r.hunt)
 const [x,y,z,a,b]=r.eye,dx=den[0]-x,dz=den[1]+advanceOf(r.hunt)-z
 const dy=marsFloor(x+dx,z+dz)+(r.hunt.index===4?28.4:12.47)-y
 const front=dx*sin(a)-dz*cos(a),depth=front*cos(b)+dy*sin(b)
 const scale=Math.tan(r.fov*.5)*depth
 if(depth<=0||abs(dx*cos(a)+dz*sin(a))>scale*.8*(r.aspect||1)||abs(dy*cos(b)-front*sin(b))>scale*.8)return false
 for(let i=1;i<16;i++){
   const f=i/16
   if(marsFloor(x+dx*f,z+dz*f)>y+dy*f)return false
 }
 return true
}
