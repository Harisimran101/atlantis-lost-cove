import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadSkins,queenHeight} from '../src/imported.js'
await loadSkins(name=>fs.readFileSync('public/'+name))
import {getMars,marsFloor,marsSites,marsBounds} from '../src/mars.js'
import {getWorld,outerSites,farSites} from '../src/world.js'
import {step,makeRig,perspective} from '../src/navigation.js'
import {frontier} from '../src/routes.js'
import {suitFloats} from '../src/diver.js'
import {portalDistance} from '../src/portal.js'
const mars=getMars(),cove=getWorld()
assert(mars.vertices.every(Number.isFinite))
assert(mars.vertices.length+suitFloats<9*3400000)
function start(site,third){
 const r=makeRig()
 Object.assign(r,{settings:{water:1,weather:1,day:0},mars:!!site.mars,solids:cove.solids,marsSolids:mars.solids,
 pos:[...site.pos],yaw:site.yaw,wantYaw:site.yaw,pitch:site.pitch,wantPitch:site.pitch,swimming:site.pos[1]<0,under:site.pos[1]<0,framed:true})
 // Isolated solo combat fixtures preserve the original precision and traversal checks.
 r.hunt.squadEnabled=false
 r.hunt.machine=false
 r.hunt.pack=r.hunt.pack.filter((_,i)=>i%21<3)
 r.hunt.pack.forEach(p=>p.hp=1)
 r.hunt.giants.forEach((g,i)=>g.hp=i===4?12:3)
 r.onGate=v=>{if(v)r.detected=true}
 r.crossGate=()=>{r.crossing=true}
 if(third)perspective(r,true)
 return r
}
for(const site of [...frontier,...farSites,...marsSites]){
 const r=start(site,true)
 for(let j=0;j<30;j++)assert(step(r,1/60,1280,800).every(Number.isFinite))
 if(site.mars){
   const [x,y,z]=r.pos
   assert(!r.under&&!r.swimming&&y>marsFloor(x,z)+1.47)
   assert(Math.hypot(x-site.pos[0],z-site.pos[2])<.1,site.key+' is blocked')
 }
}
for(const site of [outerSites[2],frontier[2],marsSites[5]])for(const third of [false,true]){
 const r=start(site,third)
 r.keys.add('w')
 for(let j=0;j<650&&!r.crossing;j++)step(r,1/60,1280,768)
 assert(r.detected,site.title+' missing prompt at '+r.pos)
 assert(r.crossing,site.title+' blocked at '+r.pos+' distance '+portalDistance(r.pos,r.mars))
}
const r=start(marsSites[0],false)
r.keys.add('e')
for(let j=0;j<44;j++)step(r,1/60,1300,770)
assert(r.pos[1]>marsSites[0].pos[1]+1.25)
r.keys.clear()
for(let j=0;j<92;j++)step(r,1/60,1300,770)
assert(Math.abs(r.pos[1]-marsSites[0].pos[1])<.1)
console.log('Two-way crossings, three camera approaches, gravity and landings passed')

import {tunnels,interiors,station,floorAt,depthAt,levels} from '../src/depths.js'
import {getHollow} from '../src/hollow.js'
import {visibility} from '../src/lod.js'
for(const m of [0,1]){
 const opening=start(tunnels[m],false)
 assert.equal(station(opening),'enter')
 const hall=getHollow(!!m),out=new Uint32Array(hall.tree.count)
 assert(hall.vertices.every(Number.isFinite))
 const draw=visibility(hall.tree,out)
 for(const third of [false,true]){
   const r=start(interiors[5*m],false)
   const found=new Set()
   Object.assign(r,{cave:true,reached:0,arrival:0,onLevel:n=>r.reached=n,onStation:code=>found.add(code)})
   if(third)perspective(r,true)
   r.keys.add('w');r.keys.add('shift')
   let tri
   for(let i=0;i<1210;i++){
     const pose=step(r,1/60,1100,710)
     assert(pose.every(Number.isFinite))
     if(i===0)tri=draw(pose,1.55,1).count/3
     assert(r.pos[1]>floorAt(-r.pos[2],m)+1.55)
   }
   assert.equal(r.reached,4)
   assert.equal(r.station,'record3')
   for(let n=0;n<4;n++)assert(found.has('record'+n))
   assert(tri<hall.tree.count/6)
   console.log(tunnels[m].key,{third,total:hall.tree.count/3,entrance:tri})
   r.keys.delete('w');r.keys.add('s')
   for(let i=0;i<1250;i++)step(r,1/60,1100,710)
   assert.equal(r.station,'leave')
 }
}
import {fossils} from '../src/mars.js'
for(const [i,site] of fossils.entries()){
 const r=start(site,true)
 for(let j=0;j<15;j++)assert(step(r,1/60,1280,800).every(Number.isFinite))
 assert.equal(station(r),'skull'+i)
 assert(Math.abs(r.pos[0])<=marsBounds.east&&Math.abs(r.pos[2])<=marsBounds.south)
}
console.log('All three fossil interactions are available')

import {board,framedGiant} from '../src/patrol.js'
import {actors,dynamicSize} from '../src/expeditionActors.js'
import {sentinel,stature} from '../src/hollowOne.js'
const tick=(r,n)=>{
 let pose
 for(let i=0;i<n;i++)pose=step(r,1/60,1280,800)
 assert(pose.every(Number.isFinite))
 return pose
}
const driver=start(marsSites[0],false)
tick(driver,3)
assert(board(driver)&&driver.driving)
driver.keys.add('w')
const drivePose=tick(driver,58)
assert(driver.car.speed>5&&driver.car.travel>2)
driver.keys.add('d');tick(driver,10)
assert(driver.car.heading>.08)
driver.keys.clear();driver.keys.add(' ');tick(driver,60)
assert.equal(driver.car.speed,0)
const motion=actors(),buffer=new Float32Array(dynamicSize)
assert(motion.pose(buffer,null,drivePose,1,0,driver.hunt,driver.car)>0)
assert(motion.pixels.some(v=>v>0)&&buffer.every(Number.isFinite))
assert(board(driver)&&!driver.driving)
assert(Math.hypot(driver.car.x-driver.pos[0],driver.car.z-driver.pos[2])>1.68)
const pass=marsSites.find(m=>m.key==='pass'),explorer=start(pass,false)
const view=tick(explorer,40)
assert(framedGiant(explorer))
assert(!framedGiant({...explorer,eye:[...view.slice(0,3),Math.PI,0]}))
assert(!board(explorer))
assert(Math.abs(stature-18.288)<.001)
const near=sentinel(buffer,0,view,1)
const far=sentinel(buffer,0,[96,514,-50,0],1)
assert(near>far&&far>0)
assert.equal(sentinel(buffer,0,[0,514,0,0],1),0)
explorer.keys.add('shift');explorer.keys.add('w');tick(explorer,140)
assert(explorer.hunt.roared&&explorer.hunt.step>.6)
assert(motion.pose(buffer,null,view,4,2,explorer.hunt,explorer.car)>0)
assert(buffer.every(Number.isFinite))
explorer.keys.delete('w');explorer.keys.add('s')
explorer.proof=1;explorer.onProof=v=>explorer.proof=v
tick(explorer,540);assert.equal(explorer.proof,2)
for(const m of [false,true]){
 const {vertices}=getHollow(m)
 const paintings=new Set()
 for(let i=0;i<vertices.length;i+=9)if(vertices[i+8]===27){
   const u=vertices[i+3],v=vertices[i+4]
   assert(u>0&&u<1&&v>0&&v<1)
   paintings.add(Math.floor(u*2)+2*Math.floor(v*3))
 }
 assert.deepEqual([...paintings].sort(),m?[3,4,5]:[0,1,2])
}
console.log('Rover, animated creature detail levels, threat response, photo mission and all six painted walls passed')

import {aim,pickup,fire,reload,castShot,launch} from '../src/hunt.js'
import {signs,dens} from '../src/habitats.js'
import {resetMars} from '../src/patrol.js'
const rifleman=start(marsSites[0],false)
tick(rifleman,3)
assert(pickup(rifleman)&&!pickup(rifleman))
assert.equal(rifleman.hunt.pack.length,15)
assert(board(rifleman))
aim(rifleman);fire(rifleman)
assert(!rifleman.hunt.scoped&&rifleman.hunt.rounds===5)
assert(board(rifleman))
const visit=(key,third=false)=>{
 const site=marsSites.find(s=>s.key===key)
 resetMars(rifleman,false)
 Object.assign(rifleman,{pos:[...site.pos],yaw:site.yaw,wantYaw:site.yaw,pitch:site.pitch,wantPitch:site.pitch})
 perspective(rifleman,third)
 return tick(rifleman,30)
}
for(const [i,key] of signs.slice(0,4).entries()){
 const pose=visit(key,true),h=rifleman.hunt
 assert(h.armed&&h.index===i)
 const vertices=motion.pose(buffer,rifleman.actor,pose,rifleman.time,0,h,rifleman.car)
 assert(vertices*9<dynamicSize&&buffer.subarray(0,vertices*9).every(Number.isFinite))
 assert.equal(castShot(rifleman)?.id,i)
 aim(rifleman)
 assert(tick(rifleman,2)[5]<pose[5]*.36&&!rifleman.actor)
 assert.equal(castShot(rifleman)?.id,i)
 const solids=rifleman.marsSolids
 rifleman.marsSolids=[{x:dens[i][0],z:dens[i][1]+21,y:552,r:2}]
 assert.equal(castShot(rifleman)?.target,undefined)
 rifleman.marsSolids=solids
 for(let j=2;j>=0;j--){
    assert.equal(fire(rifleman)?.hp,j)
    const previous=h.rounds
    fire(rifleman)
    assert.equal(h.rounds,previous)
    tick(rifleman,47)
 }
 reload(rifleman);tick(rifleman,101)
 assert.equal(h.rounds,5)
 assert.equal(sentinel(buffer,0,pose,rifleman.time,h,i),0)
 assert(!framedGiant(rifleman))
}
visit('pass')
const bossPose=visit('queen',true)
const queen=rifleman.hunt.giants[4]
// Keep this precision test independent of the stronger enemy retaliation.
rifleman.hunt.armor=500
assert.equal(queen.hp,12)
const verts=sentinel(buffer,0,bossPose,0,undefined,4)
let bottom=Infinity,top=-Infinity
for(let j=1;j<verts*9;j+=9){bottom=Math.min(bottom,buffer[j]);top=Math.max(top,buffer[j])}
assert(Math.abs(top-bottom-queenHeight)<.005)
assert.equal(castShot(rifleman)?.id,4)
aim(rifleman)
function trackQueen(r){
 const b=r.hunt.boss
 const [x,y,z]=r.eye,dx=b.x-x,dz=b.z-z
 const height=marsFloor(b.x,b.z)
 r.eye[3]=Math.atan2(dx,-dz)
 for(const h of [27.8,29.4,25,22.5,19]){
    r.eye[4]=Math.atan2(height+h-y,Math.hypot(dx,dz))
    if(castShot(r)?.id===4)return
 }
}
for(let j=0;j<24&&queen.hp;j++){
 if(!rifleman.hunt.rounds){reload(rifleman);tick(rifleman,101)}
 trackQueen(rifleman)
 fire(rifleman)
 tick(rifleman,46)
}
assert(queen.rage&&queen.hp===0,JSON.stringify({hp:queen.hp,rage:queen.rage,armor:rifleman.hunt.armor,knocked:rifleman.hunt.knocked}))
tick(rifleman,120)
assert.equal(sentinel(buffer,0,bossPose,rifleman.time,rifleman.hunt,4),0)
assert(rifleman.hunt.giants.every(g=>!g.hp))
visit('pass')
const testHunter=rifleman.hunt.pack[1]
const [ex,ey,ez]=rifleman.eye
const dd=Math.hypot(testHunter.x-ex,testHunter.z-ez)
rifleman.eye=[ex,ey,ez,Math.atan2(testHunter.x-ex,ez-testHunter.z),Math.atan2(marsFloor(testHunter.x,testHunter.z)+testHunter.lift+.91-ey,dd)]
assert.equal(fire(rifleman),testHunter)
assert.equal(testHunter.hp,0)
const crit=start(pass,false)
tick(crit,1);crit.hunt.armed=true
crit.eye[4]=Math.atan2(marsFloor(...dens[0])+14-crit.eye[1],24)
assert.equal(fire(crit)?.hp,0)
console.log('Rifle pickup, rover lock, four encounters and the Alien Queen, scope, cover, cooldown, reload, kills and headshot passed')

assert((marsBounds.east-marsBounds.west)*(marsBounds.south-marsBounds.north)>=270000)
assert(mars.vertices.length+dynamicSize<=9*3400000)
const queenSite=marsSites.find(s=>s.key==='queen')
const pilot=start(queenSite,true)
tick(pilot,10)
assert(pilot.hunt.boss.active)
const distance=pilot.hunt.range
trackQueen(pilot)
assert.equal(castShot(pilot)?.id,4)
launch(pilot)
assert(pilot.hunt.missile)
const missile=pilot.hunt.missile
launch(pilot)
assert.equal(missile,pilot.hunt.missile)
tick(pilot,75)
assert(!pilot.hunt.missile&&pilot.hunt.giants[4].hp===9)
trackQueen(pilot)
assert(fire(pilot)?.hp<9)
assert(pilot.hunt.heat>0&&pilot.hunt.tracer)
tick(pilot,100)
assert(pilot.hunt.range<distance-5&&pilot.hunt.boss.attack?.kind==='acid')
const frozen=pilot.hunt.boss.clock
pilot.settings.paused=true;tick(pilot,15);assert.equal(pilot.hunt.boss.clock,frozen)
pilot.settings.paused=false
tick(pilot,110)
assert(pilot.hunt.armor<=72&&pilot.hunt.armor>0)
const evade=start(queenSite,false)
tick(evade,155)
evade.keys.add('d');evade.keys.add('shift');tick(evade,135)
assert.equal(evade.hunt.armor,100)
tick(pilot,510)
assert(pilot.hunt.range<18&&pilot.hunt.armor<72)
tick(pilot,620)
assert(pilot.hunt.knocked)
const cam=start(marsSites[0],false)
cam.settings.post=true;cam.settings.motion=.66
const fp=tick(cam,2)
perspective(cam,true,true)
const mid=tick(cam,21)
assert(mid[5]<fp[5]&&cam.motion.some(v=>Math.abs(v)>.0001))
assert(cam.viewChange&&cam.viewMix>0&&cam.viewMix<1)
tick(cam,28);assert(cam.actor&&!cam.viewChange)
perspective(cam,false,true);tick(cam,50)
assert(!cam.actor&&!cam.viewChange)
console.log('Mars expansion, pursuit, direct fire, missile tracking, damage, dodge, defeat, zoom and shutter passed')
import {solarSweep} from '../src/cameraFX.js'
const sweep=solarSweep()
assert.equal(sweep(0,'queen',false,0).phase,1)
assert.deepEqual(sweep(1,'queen',false,10),{capture:true,phase:0})
const early=sweep(1,'queen',false,94).phase
assert(early>0&&early<.2)
for(let i=1;i<=20;i++)sweep(1,'queen',false,95+90*i)
assert.equal(sweep(1,'queen',false,2200).phase,1)
assert.equal(sweep(2,'queen',true,2400).phase,1)
const strafe=start(queenSite,true)
strafe.keys.add('a')
const moved=tick(strafe,21)
assert(strafe.actor.twist<-.7&&strafe.actor.stride>.3)
const count=motion.pose(buffer,strafe.actor,moved,strafe.time,0,strafe.hunt,strafe.car)
assert(count>0&&buffer.subarray(0,count*9).every(Number.isFinite))
console.log('Solar sweep timing, reduced motion and animated combat strafing passed')
