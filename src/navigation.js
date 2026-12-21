import {farSide,outerChart} from './asterra.js'
import {coldness} from './meridian.js'
import {innerBounds,diveStep} from './meridian.js'
import {shutter} from './cameraFX.js'
import {denFor,advanceOf} from './queenAI.js'
import {dens,cache} from './habitats.js'
import {resetMars,drive,followCar,checkTerritory} from './patrol.js'
import {forks,floorAt,widthAt,course,inHall,fixtures,station,levels,depthAt} from './depths.js'
import {ascent} from './transit.js'
import {marsBounds,marsFloor,datum} from './mars.js'
import {portalDistance} from './portal.js'
import {bed,fieldBounds,wreckSolids,seabed} from './expedition.js'
import {waveScale} from './atmosphere.js'
import {bounds,stations,ground,wave,clamp,cos,sin,max,min,abs,hypot} from './world.js'
// Surface destinations are reached by horizontal position. Diving sites
// additionally require depth, independent of the first-person lens height.
export function remaining([x,y,z],[a,b,c]){
 const dy=b>=0?max(0,-y):b-y
 return [hypot(x-a,z-c,dy),dy]
}
export function makeRig(){
 const r={id:0,settings:{},time:0,keys:new Set(),stick:[0,0],lift:0,
   trail:[],follow:3.67,swimMix:0,third:false,impact:[0,0,-9],under:false,walk:0}
 recenter(r);return r
}
export function recenter(r){
 r.diveRoute=null
 r.viewMix=+r.third;r.previousLens=null;r.gait=0;r.legSwing=0;r.strideDistance=0;r.armorPhase=0;r.armorAir=0;r.landing=0;r.weaponMix=0;r.grounded=true;r.viewChange=false
 resetMars(r,false);r.echo=null;r.beat=0
 let s=stations[r.id]
 r.trail=[];r.pos=[...s.pos];r.yaw=r.wantYaw=s.yaw;r.pitch=r.wantPitch=s.pitch
 r.framed=false;r.vel=[0,0,0];r.walk=0;r.extra=0;r.started=false;r.impact=[0,0,-10];r.keys.clear();r.lift=0
 r.stick=[0,0];r.under=r.id===2;r.swimming=r.under;r.jump=false;r.heading=null;r.boom=null;r.actor=null;r.swimMix=+r.under
 if(r.third)r.started=true
}
// Broad phase for collision and chase-camera probes. Reuse the immutable
// world's index across visits. Every bucket includes a margin for the player.
const blocks=new WeakMap()
const empty=[]
function nearby(objects,x,z){
 if(objects.length<75)return objects
 let grid=blocks.get(objects)
 if(!grid){
   grid=new Map()
   for(const s of objects){
     const r=(s.r||s.w+s.d)+.61
     for(let i=Math.floor((s.x-r)/8);i<=Math.floor((s.x+r)/8);i++)
       for(let k=Math.floor((s.z-r)/8);k<=Math.floor((s.z+r)/8);k++){
         const key=i*4096+k
         if(!grid.has(key))grid.set(key,[])
         grid.get(key).push(s)
       }
   }
   blocks.set(objects,grid)
 }
 return grid.get(Math.floor(x/8)*4096+Math.floor(z/8))||empty
}
function wallWidth(d,m){
 let width=widthAt(d,m)-1.23
 if(d>95)width=Math.min(width,d<99?2.12:4.42)
 for(const a of [25,59,92])if(d>a-3.1&&d<a+1.74)width=Math.min(width,.98)
 return width
}
function walkBelow(r,dt,lift){
 const v=r.vel,m=r.mars,p=r.pos
 let d=clamp(-p[2]-v[2]*dt,0,121),x=p[0]+v[0]*dt
 // Side galleries have narrow doorways. Slide along their jambs instead
 // of snapping back to the main passage when crossing the wall obliquely.
 if(m)for(const k of forks){
   const offset=Math.abs(x-course(k,m))
   if(Math.abs(-p[2]-k)<3&&offset>3.15)d=clamp(d,k-1.05,k+1.05)
 }
 const w=wallWidth(d,m),cx=course(d,m)
 if(m)for(const k of forks)if(Math.abs(d-k)<6){
   const u=course(k,m),limit=Math.abs(d-k)>1.06?3.12:13.51
   x=clamp(x,u-limit,u+limit)
 }
 x=clamp(x,cx-w,cx+w)
 if(d>=101)for(const [u,k,radius] of fixtures){
   const a=x-u,b=d-k,len=hypot(a,b),bound=radius+.26
   if(len<bound&&len>.0001){x=u+a/len*bound;d=k+b/len*bound}
 }
 x=clamp(x,cx-w,cx+w)
 const floor=floorAt(d,m)+1.62+(d>96?.069:0)
 let air=Math.max(0,p[1]-floorAt(-p[2],m)-1.62-(-p[2]>96?.069:0))
 if(lift>0&&!r.jump&&air<.01)v[1]=m?3.13:4.21
 v[1]-=(m?3.71:11.8)*dt
 air=Math.max(0,air+v[1]*dt)
 r.grounded=air<.005
 if(!air)v[1]=0
 r.jump=lift>0
 r.walk+=hypot(x-p[0],-d-p[2])
 p[0]=x;p[1]=floor+air;p[2]=-d
}
function advance(r,dt){
 const keys=r.keys,down=(...names)=>+names.some(k=>keys.has(k))
 const f=down('w','arrowup')-down('s','arrowdown')-r.stick[1]
 const side=down('d','arrowright')-down('a','arrowleft')+r.stick[0]
 const lift=down('e',' ')-(r.mars&&!r.cave?0:down('q','c'))+r.lift
 if(f||side||lift||abs(r.extra)>.08)r.started=true
 r.yaw+=(r.wantYaw-r.yaw)*(1-Math.exp(-dt*21))
 r.pitch+=(r.wantPitch-r.pitch)*(1-Math.exp(-dt*21))
 if(!r.started||r.mars&&r.hunt.knocked)return
 if(r.driving){drive(r,dt,f,side,nearby);return}
 const pos=r.pos,v=r.vel
 const wasWater=r.swimming
 const speed=(down('shift')?(r.deep?13:6.4):3.64)*(wasWater?.88:1)/max(1,hypot(side,f))
 const acc=1-Math.exp(-(wasWater?5.3:10)*dt)
 const target=f*speed+r.extra
 v[0]+=((target*sin(r.yaw)+side*speed*cos(r.yaw))-v[0])*acc
 v[2]+=((-target*cos(r.yaw)+side*speed*sin(r.yaw))-v[2])*acc
 r.extra*=Math.exp(-dt*6)
 if(r.cave){walkBelow(r,dt,lift);return}
 const box=r.inner?innerBounds:r.mars?marsBounds:r.deep?fieldBounds:bounds
 let x=clamp(pos[0]+v[0]*dt,box.west,box.east),z=clamp(pos[2]+v[2]*dt,box.north,box.south)
 let floor=r.mars?marsFloor(x,z):r.deep?bed(x,z):ground(x,z),roof=r.mars?datum+72:r.deep?seabed+64:r.inner?88:z>180?100:50
 const radius=.243,body=wasWater?.56:1.58
 for(let s of nearby(r.mars?(r.marsSolids||empty):r.deep?wreckSolids:r.inner?(r.innerSolids||empty):r.solids,x,z)){
   const dx=x-s.x,dz=z-s.z
   if(abs(dx)>(s.r||s.w+s.d)+radius||abs(dz)>(s.r||s.w+s.d)+radius)continue
   let nx,nz,dist
   if(s.r){
     const l=hypot(dx,dz)
     dist=l-s.r
     nx=dx/max(.0001,l);nz=dz/max(.0001,l)
   }else{
     const u=dx*s.c-dz*s.s,w=dz*s.c+dx*s.s
     const du=abs(u)-s.w,dw=abs(w)-s.d
     dist=max(du,dw)
     if(du>dw){nx=Math.sign(u||1)*s.c;nz=-Math.sign(u||1)*s.s}
     else{nx=Math.sign(w||1)*s.s;nz=Math.sign(w||1)*s.c}
   }
   if(dist>=radius)continue
   if(s.y<=pos[1]-body+.39){floor=max(floor,s.y);continue}
   if(s.base>=pos[1]+.09){roof=min(roof,s.base-.17);continue}
   x+=nx*(radius-dist);z+=nz*(radius-dist)
   const closing=min(0,nx*v[0]+nz*v[2])
   v[0]-=nx*closing;v[2]-=nz*closing
 }
 if(r.mars){
   const car=r.car
   const keepOut=(u,w,radius)=>{
     const a=x-u,b=z-w,d=hypot(a,b)
     if(d<radius&&d>.001){x=u+radius*a/d;z=w+radius*b/d}
   }
   keepOut(car.x,car.z,1.68)
   const den=denFor(r.hunt)
   if(r.hunt.giants[r.hunt.index].hp)keepOut(den[0],den[1]+advanceOf(r.hunt),3.66)
   keepOut(...cache,1.03)
 }
 const line=r.mars?-500:wave(x,z,r.time)*waveScale(r.settings)
 const afloat=floor<-.99
 let y=pos[1]
 if(afloat){
   r.grounded=false
   if(lift<0)r.swimming=true
   if(y<line+.64&&floor<-1.32)r.swimming=true
   if(y>line+.64||floor>-.99)r.swimming=false
   const rise=lift*2.56+(r.swimming&&y<-.09?target*sin(r.pitch)*.78:0)
   if(lift!==0||r.swimming&&y<-.21){
     v[1]+=(rise-v[1])*(1-Math.exp(-dt*7))
     if(y>line+.34&&lift>0)v[1]=min(0,v[1])
   }else{
     const equilibrium=max(line+.43,floor+1.54)
     v[1]+=((equilibrium-y)*23-v[1]*8.3)*dt
   }
   y+=v[1]*dt
   const low=floor+(r.swimming?.54:1.44)
   if(y<low){y=low;v[1]=max(0,v[1])}
 }else{
   r.swimming=false
   let base=floor+1.62
   if(lift>0&&!r.jump&&y<base+.12)v[1]=r.mars?3.46:4.45
   v[1]-=(r.mars?3.71:11.8)*dt
   y+=v[1]*dt
   r.grounded=y<=base+.015&&v[1]<=0
   if(y<=base){v[1]=0;y+=(base-y)*(1-Math.exp(-dt*23))}
 }
 r.jump=lift>0
 if(y>roof){y=roof;v[1]=min(v[1],0)}
 if((y<line)!==r.under&&abs(y-line)>.025){
   r.under=y<line
   r.impact=[x,z,r.time]
   r.onDepth?.(r.under)
 }
 r.walk+=hypot(x-pos[0],z-pos[2])
 pos[0]=x;pos[1]=y;pos[2]=z
}
// The player's position is always at eye height. Back up from the focus point
// only as far as the ground and nearby buildings allow.
function chase(r,dt,fov){
 const [x,y,z]=r.pos,[vx,vy,vz]=r.vel
 const speed=hypot(vx,vz),run=clamp(speed/3.45)
 if(r.heading==null)r.heading=r.yaw
 if(speed>.18){
   const delta=Math.atan2(vx,-vz)-r.heading
   r.heading+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*13))
 }
 const water=r.under||r.swimming||y<.4
 r.swimMix+=(+water-r.swimMix)*(1-Math.exp(-dt*7))
 const swim=r.swimMix
 r.gait=(r.gait||0)+(clamp(run+.28*abs(vy)*swim)-(r.gait||0))*(1-Math.exp(-dt*13))
 const moving=r.gait
 const armed=r.mars&&!r.cave&&!r.hunt.stowed&&(r.hunt.machine||r.hunt.armed&&!r.hunt.mech||r.hunt.boss.active||r.time-r.hunt.fired<2)
 // Turn the lower body into strafes while keeping the gun mounts on target.
 const forward=vx*sin(r.yaw)-vz*cos(r.yaw)
 const side=vx*cos(r.yaw)+vz*sin(r.yaw)
 const reverse=armed&&forward<-.18
 const twist=armed?Math.atan2(side*(reverse?-1:1),Math.abs(forward)+.03):0
 r.legSwing+=(clamp(twist,-1.06,1.06)-r.legSwing)*(1-Math.exp(-dt*12))
 r.strideDistance+=(reverse?-1:1)*speed*dt
 const runMix=clamp((speed-3.5)/2.9)
 const movingPhase=(reverse?-1:1)*speed*dt*Math.PI*2/(1.65+1.05*runMix)
 r.armorPhase=(r.armorPhase||0)+movingPhase
 const airTarget=+(!r.grounded&&!water)
 if(r.armorAir>.6&&!airTarget)r.landing=Math.max(r.landing||0,.9)
 r.armorAir+=(airTarget-r.armorAir)*(1-Math.exp(-dt*16))
 r.landing*=Math.exp(-dt*9)
 const weapon=r.mars&&!r.cave&&!r.hunt.stowed?(r.hunt.machine?'machine':r.hunt.armed&&!r.hunt.mech?'rifle':null):null
 r.weaponMix+=(+!!weapon-r.weaponMix)*(1-Math.exp(-dt*10))
 const actor={armorPhase:r.armorPhase,speed,air:r.armorAir,land:r.landing,weapon,weaponMix:r.weaponMix,reload:r.hunt.reload?Math.sin(Math.PI*clamp((r.hunt.reload-r.time)/1.48)):0,twist:r.legSwing,armed:armed&&r.hunt.armed&&!r.hunt.mech,aim:r.pitch,recoil:Math.max(0,1-(r.time-r.hunt.fired)/.22),mars:!!r.mars,armor:!r.mars||r.hunt.machine||r.hunt.armed&&!r.hunt.mech,pos:[x,y-.233*clamp((y+.15)/.50)*swim,z],heading:armed?r.yaw:r.heading,phase:r.strideDistance*Math.PI/1.16,stride:moving,swim,
    kick:r.time*3.2+r.walk*1.2,jump:clamp(abs(vy)*.39)*(1-swim),time:r.time}
 const bossView=r.mars&&!r.cave&&r.hunt.index===4&&r.hunt.range<65
 const pitch=clamp(r.pitch-(armed||bossView?0:.193),-1.21,1.05)
 const shoulder=bossView?1.68:armed?1.22:0,raise=armed?.035:.132
 const dx=-sin(r.yaw)*cos(pitch),dz=cos(r.yaw)*cos(pitch)
 const pivot=armed||bossView?y:y-.45+.1*swim
 const distance=clamp(r.follow*(bossView?1.47:1.13)/Math.tan(fov*.5)*.585,1.82,7.2)
 let length=distance
 for(let i=1;i<=22;i++){
   const t=i/22*distance,X=x+t*dx+shoulder*cos(r.yaw)*i/22,Z=z+t*dz+shoulder*sin(r.yaw)*i/22
   let Y=pivot+t*(raise-sin(pitch))
   if(r.under)Y=min(-.21,Y)
   else if(swim>.1)Y=max(.26,Y)
   if(r.cave){
     if(!inHall(X,Y,Z,r.mars,.29)||abs(X-course(-Z,r.mars))>wallWidth(-Z,r.mars)+.2||(-Z>100&&fixtures.some(([u,k,radius])=>hypot(u-X,k+Z)<radius+.08))){length=t-.18;break}
     continue
   }
   if(r.mars)Y=max(Y,marsFloor(X,Z)+.44)
   else if((r.deep?bed(X,Z):ground(X,Z))>Y-.19){length=t-.19;break}
   let hit=false
   for(const s of nearby(r.mars?(r.marsSolids||empty):r.deep?wreckSolids:r.inner?(r.innerSolids||empty):r.solids,X,Z)){
     if(Y>s.y+.14||Y<s.base-.16)continue
     const a=X-s.x,b=Z-s.z
     if(s.r?a*a+b*b<(s.r+.13)**2:abs(a*s.c-b*s.s)<s.w+.13&&abs(a*s.s+b*s.c)<s.d+.13){hit=true;break}
   }
   if(hit){length=t-.21;break}
 }
 r.boom=min(length,r.boom==null?length:r.boom+(length-r.boom)*(1-Math.exp(-dt*6)))
 if(r.boom<1.66){r.actor=null;return [x,y,z,r.yaw,r.pitch]}
 r.actor=actor
 const d=r.boom
 let Y=pivot+d*(raise-sin(pitch))
 if(r.under)Y=min(-.21,Y)
 else Y=max(.27,Y)
 if(armed||bossView){
   const side=shoulder*d/distance
   // Leave room below the shoulder even when the boom points down a slope.
   for(let j=1;j<=5;j++){
     const f=j/5
     const floor=marsFloor(x+(d*dx+cos(r.yaw)*side)*f,z+(d*dz+sin(r.yaw)*side)*f)
     Y=max(Y,y+(floor+.72-y)/f)
   }
   Y=max(Y,marsFloor(x+d*dx+cos(r.yaw)*side,z+d*dz+sin(r.yaw)*side)+1.17)
   const range=Math.max(5,Math.min(38,r.hunt.range))
   const aim=Math.atan2(y+range*Math.tan(r.pitch)-Y,range+d*cos(pitch))-(bossView&&!armed?.12:0)
   return [x+d*dx+cos(r.yaw)*side,Y,z+d*dz+sin(r.yaw)*side,r.yaw-Math.atan2(side,range+d*cos(pitch)),aim]
 }
 if(r.mars)Y=max(Y,marsFloor(x+d*dx,z+d*dz)+.88)
 const aim= Math.atan2(pivot-Y,d*cos(pitch))+.053-swim*.028
 return [x+d*dx,Y,z+d*dz,r.yaw,aim]
}
export function perspective(r,on,animate=false){
 r.viewChange=animate&&!r.reduced&&!!r.eye
 if(!r.viewChange)r.viewMix=+on
 r.hunt.scoped=false
 r.third=on;r.heading=r.yaw;r.boom=null;r.actor=null
 if(on){
   r.started=true
   if(!r.viewChange&&!r.cave&&!r.mars&&r.pos[1]>.5&&ground(r.pos[0],r.pos[2])< -1.01){
     r.pos[1]=.36;r.swimming=true
   }
   r.swimMix=+(r.under||r.swimming)
 }
}
export function step(r,dt,w,h){
 if(!r.framed){
   if(h>w&&r.id===0)r.yaw=r.wantYaw=.233
   if(h>w&&r.id===1)r.yaw=r.wantYaw=.135
   r.framed=true
 }
 if(r.holdStart!=null&&!r.menu&&performance.now()-r.holdStart>170)r.hunt.trigger=true
 dt=min(.12,dt)
 if(!r.settings.paused)r.time+=dt
 const it=max(1,Math.ceil(dt/.014))
 if(r.diveRoute)diveStep(r,dt)
 else if(!r.flight&&!r.crossing&&!r.reading)for(let i=0;i<it;i++)advance(r,dt/it)
 let fov=2*Math.atan(Math.tan((h>w?78:61)*Math.PI/360)*100/(r.settings.zoom||100)/(r.hunt.scoped?3.5:1))
 let [x,y,z]=r.pos
 r.settings.cold=!r.inner&&!r.mars&&!r.deep&&!r.cave?coldness(x,z):0
 const polar=!r.inner&&!r.mars&&!r.deep&&!r.cave&&coldness(x,z)>.48
 const beyond=!r.inner&&!r.mars&&!r.deep&&!r.cave&&farSide(z)
 if(polar!==r.polar||beyond!==r.beyond){r.polar=polar;r.beyond=beyond;r.onZone?.(polar+2*beyond)}
 if(r.mars&&!r.cave)checkTerritory(r,dt)
 if(!r.cave&&!r.driving&&r.started&&!r.swimming&&!r.settings.paused&&r.time>(r.lastTread||0)&&!r.jump){
   const tread=Math.floor(r.walk/1.16)
   if(tread!==r.tread&&tread>0){r.noise?.('tread');r.lastTread=r.time+.15}
   r.tread=tread
 }
 if(r.cave&&!r.flight&&!r.crossing&&!r.reading&&!r.settings.paused){
   const beat=Math.floor(r.walk/1.66)
   if(beat!==r.beat&&beat>0)r.noise?.('tread')
   r.beat=beat
   const echo=Math.floor(r.time/10.6)
   if(r.echo!==echo&&r.echo!=null)r.noise?.('cavern')
   r.echo=echo
 }
 if(!r.diveRoute&&!r.flight&&!r.crossing&&!r.reading&&r.onStation){
   const code=r.driving?'':station(r)
   if(r.station!==code){r.station=code;r.onStation(code)}
   if(r.cave){
     const d=-z,level=code.startsWith('record')?Number(code.at(-1))+1:levels.reduce((n,v,i)=>d>=v-2?i:n,0)
     if(r.depthLabel){
       const label=Math.round(depthAt(d,r.mars))+' m below entry'
       if(r.depthLabel.textContent!==label)r.depthLabel.textContent=label
     }
     if(level>r.reached)r.onLevel(level)
   }
 }
 if(!r.inner&&!r.diveRoute&&!r.flight&&!r.crossing&&!r.deep&&!r.cave&&!r.driving&&r.onGate){
   const [radial,dz]=portalDistance(r.pos,r.mars)
   const dist=hypot(radial,dz)
   const visible=(r.mars||r.under)&&radial<4&&dist<10.2&&(abs(dz)<1.2||cos(r.yaw)*dz>0)
   const proximity=visible?Math.ceil(dist):0
   if(proximity!==r.gateDistance){r.gateDistance=proximity;r.onGate(proximity)}
   if(abs(dz)<.49&&radial<2.42)r.crossGate?.()
 }
 if(r.settings.drift&&!r.under&&!r.cave)y+=.017*sin(r.time*1.2)+.021*sin(r.walk*3.7)*clamp(hypot(r.vel[0],r.vel[2])*.33)
 const prev=r.trail.at(-1)
 if(!prev||hypot(prev[0]-x,prev[1]-z)>.54){
   r.trail.push([x,z])
   if(r.trail.length>850)r.trail.shift()
 }
 if(r.radar){
   const unit=r.radar.parentElement.clientWidth/(r.mars?52:r.deep?87:27)
   r.radar.style.backgroundSize=((r.mars?1088:r.deep?1024:r.inner?640:outerChart.side)*unit)+'px'
   r.radar.style.backgroundPosition='calc(50% - '+(r.inner?x-800:x)*unit+'px) calc(50% - '+(z-(r.mars||r.deep||r.inner?0:outerChart.side/2-outerChart.baseZ))*unit+'px)'
   r.arrow.style.transform='rotate('+r.yaw+'rad)'
   r.blip.hidden=!r.goal
   if(r.goal){
     const dx=r.goal[0]-x,dz=r.goal[2]-z,ratio=unit*min(1,(r.mars?21:r.deep?35:11)/max(.01,hypot(dx,dz)))
     r.blip.style.transform='translate('+dx*ratio+'px,'+dz*ratio+'px)'
   }
 }
 if(r.compass)r.compass.style.transform='rotate('+(-r.yaw*180/Math.PI)+'deg)'
 if(r.meter){
   const label=y<-.12?(abs(y).toFixed(1)+' m'):''
   if(r.meter.textContent!==label)r.meter.textContent=label
 }
 if(r.bearing){
   const deg=(Math.round(r.yaw*180/Math.PI)%360+360)%360
   const label=String(deg).padStart(3,'0')+'° '+['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]
   if(r.bearing.textContent!==label)r.bearing.textContent=label
 }
 if(r.goal&&r.guide&&r.remaining){
   const [gx,,gz]=r.goal,heading=Math.atan2(gx-x,z-gz)-r.yaw
   r.guide.style.transform='rotate('+heading+'rad)'
   const [d,dy]=remaining(r.pos,r.goal)
   const label=d<1?'Arrived':Math.round(d)+' m'+(dy< -1.4?' ↓':dy>1.4?' ↑':'')
   if(r.remaining.textContent!==label)r.remaining.textContent=label
 }
 r.fov=fov
 let yaw0=r.yaw,pitch0=r.pitch
 const oldPitch=r.pitch
 if(r.cave){
   const d=-z
   const slope=Math.atan((floorAt(d+4,r.mars)-floorAt(d-4,r.mars))/8)
   // Match the slope when walking in either direction. Drag still aims freely.
   const offset=[.14,.39,r.mars?.89:.76,.23,0][r.arrival||0]
   r.pitch=clamp(oldPitch+offset+slope*cos(r.yaw),-1.36,1.24)
   pitch0=r.pitch
   // Bias a forward view toward the paintings. Manual aiming and
   // movement remain independent, with the same framing for saved stops.
   if(!r.third){
     const mural=[25,59,92].findIndex(a=>d>a-12&&d<a-1.2)
     if(mural>=0){
       const dist=[25,59,92][mural]-d
       const turn=Math.sin(Math.PI*(dist-1.2)/10.8)**2*Math.max(0,Math.cos(r.yaw))**3
       yaw0+=.34*turn*(mural===1?-1:1)*(r.mars?1:-1)
       pitch0+=.091*turn
     }
   }
 }
 if(r.driving){r.actor=null;[x,y,z,yaw0,pitch0]=followCar(r)}
 else if(!r.diveRoute&&(r.third||r.viewChange)&&!r.hunt.scoped){
   const dest=chase(r,dt,fov)
   if(r.viewChange){
     r.viewMix=clamp(r.viewMix+dt*(r.third?1:-1)/.72)
     const p=r.viewMix,q=p*p*p*(p*(6*p-15)+10)
     const pulse=sin(3.141593*q)
     x+=(dest[0]-x)*q;y+=(dest[1]-y)*q;z+=(dest[2]-z)*q
     yaw0+=(dest[3]-yaw0)*q;pitch0+=(dest[4]-pitch0)*q
     fov*=1-.168*pulse
     if(q<.28||r.boom*q<.93)r.actor=null
     if(p===+r.third)r.viewChange=false
   }else [x,y,z,yaw0,pitch0]=dest
 }
 else r.actor=null
 r.pitch=oldPitch
 r.aspect=w/h
 if(r.mars)r.hunt.aspect=r.aspect
 if(r.mars&&!r.cave&&r.hunt.shake>0&&!r.reduced&&!r.settings.paused){
   const elapsed=r.time-r.hunt.fired,launchAge=r.time-(r.hunt.launched??-10)
   const kick=(a,k)=>a<0?0:a*k*Math.exp(1-a*k)
   const rifle=r.hunt.tracer?.rifle
   pitch0+=(rifle?(r.hunt.scoped?.012:.023):.012)*(kick(elapsed,38)-.24*kick(elapsed-.056,22))+.021*kick(launchAge,18)
   const jolt=(rifle?.056:.039)*kick(elapsed,42)+.074*kick(launchAge,16)
   x-=sin(yaw0)*jolt;z+=cos(yaw0)*jolt
   yaw0-=r.hunt.barrel*.003*kick(elapsed,34)
   pitch0+=.013*r.hunt.shake*sin(r.time*39)
   yaw0+=.009*r.hunt.shake*sin(r.time*53)
 }
 r.fov=fov
 r.motion=shutter(r,[x,y,z,yaw0,pitch0,fov],dt,w,h)
 r.eye=[x,y,z,yaw0,pitch0]
 if(r.flight)return ascent(r,[x,y,z,yaw0,pitch0,fov],h)
 return [x,y,z,yaw0,pitch0,fov]
}
export function attachControls(el,r,onActivity){
 let pointer=null
 function down(e){
   if(e.button!==0)return
   el.setPointerCapture(e.pointerId)
   pointer=[e.clientX,e.clientY,0,e.pointerId]
   el.classList.add('dragging')
   if(r.mars&&!r.cave&&!r.driving&&(!r.hunt.armed||r.hunt.mech||r.hunt.machine))r.holdStart=performance.now()
 }
 function move(e){
   if(!pointer||pointer[3]!==e.pointerId)return
   const [x,y]=pointer,k=(r.fov||1.1)/el.clientHeight
   const dx=e.clientX-x,dy=e.clientY-y
   r.wantYaw-=dx*k*1.21;r.wantPitch=clamp(r.wantPitch+dy*k*1.21,-1.48,1.47)
   pointer=[e.clientX,e.clientY,pointer[2]+hypot(dx,dy),e.pointerId]
   if(pointer[2]>2){r.holdStart=null;r.hunt.trigger=false;onActivity()}
 }
 function up(e){
   r.holdStart=null;r.hunt.trigger=false
   if(!pointer||pointer[3]!==e.pointerId)return
   if(pointer[2]<5&&e.type==='pointerup'){
     if(r.mars&&!r.cave)r.shoot?.()
     let [x,y,z,,angle]=r.eye||[...r.pos,r.yaw,r.pitch]
     const k=2*Math.tan(r.fov/2)/el.clientHeight
     const sx=(e.clientX-el.clientWidth/2)*k,sy=(el.clientHeight/2-e.clientY)*k
     const l=-y/(sin(angle)+sy*cos(angle)),v=cos(angle)-sy*sin(angle)
     if(l>0&&l<80)r.impact=[x+l*(cos(r.yaw)*sx+sin(r.yaw)*v),z+l*(sin(r.yaw)*sx-cos(r.yaw)*v),r.time]
   }
   pointer=null
   el.classList.remove('dragging')
 }
 function wheel(e){e.preventDefault();if(r.third){r.follow=clamp(r.follow+e.deltaY*.004,2.21,6.61);return}r.extra=clamp(r.extra-e.deltaY*.052,-9,9);onActivity()}
 function keys(e){
   const key=e.key.toLowerCase()
   if(r.flight||r.diveRoute||r.crossing||r.reading||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return
   if(['arrowleft','arrowright','arrowup','arrowdown','w','s','d','a','q','e','c','shift',' '].includes(key)){
     if(e.target.tagName==='BUTTON'&&key===' '&&e.target.matches(':focus-visible'))return
     r.keys.add(key);e.preventDefault();onActivity()
   }
 }
 function release(e){r.keys.delete(e.key.toLowerCase())}
 function blur(){r.holdStart=null;r.hunt.trigger=false;r.keys.clear();r.extra=0;r.stick=[0,0];r.lift=0;pointer=null}
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,wheel}
 Object.entries(events).forEach(([k,fn])=>el.addEventListener(k,fn,{passive:false}))
 window.addEventListener('keydown',keys);window.addEventListener('keyup',release);window.addEventListener('blur',blur)
 return ()=>{Object.entries(events).forEach(([k,fn])=>el.removeEventListener(k,fn));window.removeEventListener('keydown',keys);window.removeEventListener('keyup',release);window.removeEventListener('blur',blur)}
}
