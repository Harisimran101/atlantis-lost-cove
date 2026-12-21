import assert from 'node:assert/strict'
import fs from 'node:fs'
import {coldness,polarRadius,coast,reaches} from '../src/meridian.js'
import {wildlife,animalVisible} from '../src/ecology.js'
import {ground} from '../src/world.js'
import {loadSkins,expeditionKeys,expeditionModel} from '../src/imported.js'
import {makeRig,step,perspective} from '../src/navigation.js'
import {marsSites,getMars} from '../src/mars.js'
import {newHunt,fire,switchGun,cannon} from '../src/hunt.js'
import {commandSquad,rally,updateSquad} from '../src/squad.js'
import {actors,dynamicSize,earthDynamicSize} from '../src/expeditionActors.js'
import {dens} from '../src/habitats.js'
import {spray,capacity} from '../src/particles.js'
await loadSkins(name=>fs.readFileSync('public/'+name))
for(let i=0;i<72;i++){
 const a=i*Math.PI/36,x=Math.cos(a),z=Math.sin(a)
 assert(coldness(x*106,20+94*z)<.08)
 assert(coldness(x*251,20+223*z)>.99)
 const wall=coast(x*263,20+233*z,-12)
 assert(wall>19||Math.hypot(x*263-12,20+233*z-199)<27,wall)
 for(let q=.45;q<.94;q+=.003)assert(Math.abs(coldness(x*265*q,20+235*z*q)-coldness(x*265*(q+.003),20+235*z*(q+.003)))<.03)
}
assert(reaches.filter(s=>s.key.endsWith('-rim')).length===3)
const models=new Set(),out=new Float32Array(dynamicSize),renderer=actors()
for(let t=0;t<100;t+=5)for(const a of wildlife(t)){
 models.add(a.model)
 assert(a.model==='crow'||a.model==='crab'||a.y<0)
 assert(a.y>ground(a.x,a.z))
 const eye=[a.x,a.y,a.z+5,0,0,1.05]
 assert(animalVisible(a,eye))
 const high=expeditionModel(out,0,a.model,a.x,a.y,a.z,a.face,0,a.size,a.cycle)
 const low=expeditionModel(out,0,a.model,a.x,a.y,a.z,a.face,0,a.size,a.cycle,true)
 assert(high>0&&low>0&&low<=high&&out.subarray(0,high*9).every(Number.isFinite))
}
for(const model of expeditionKeys.filter(k=>k!=='robot'&&k!=='armor'))assert(models.has(model),model)
const pose=[0,-3,-12,0,-.1,1.05]
const n=renderer.pose(out,null,pose,2,0,null,undefined,{aspect:1.65})
assert(n>0&&n*9<=earthDynamicSize)
const h=newHunt()
assert.equal(h.pack.length,105)
for(let i=0;i<5;i++){
 assert.equal(h.pack.filter(p=>p.den===i).length,21)
 assert(h.giants[i].hp===(i===4?18:5))
}
assert(h.pack.every(p=>p.hp===2.4))
assert.equal(h.allies.length,12)
const r=makeRig(),site=marsSites.find(s=>s.key==='pass')
Object.assign(r,{hunt:h,mars:true,pos:[...site.pos],yaw:site.yaw,wantYaw:site.yaw,pitch:site.pitch,wantPitch:site.pitch,framed:true,started:true,settings:{water:1,weather:0,day:0},solids:[],marsSolids:[]})
rally(r)
assert(h.allies.every(a=>a.ready&&a.hp===100))
commandSquad(r);assert(h.hold)
commandSquad(r);assert(!h.hold)
let hits=0
// The actual default squad selects enemies, checks cover, and applies damage.
for(let i=0;i<300;i++){
 r.time+=1/60
 updateSquad(r,1/60,(p,id,damage)=>{p.hp=Math.max(0,p.hp-damage);hits++})
}
assert(hits>0)
assert(h.allies.some(a=>a.shot))
r.marsSolids=getMars().solids
for(const third of [false,true]){
 perspective(r,third)
 for(let i=0;i<20;i++)assert(step(r,1/60,1280,800).every(Number.isFinite))
 assert(cannon(h)&&h.machine)
 fire(r);assert(h.tracer&&h.heat>0)
 const count=renderer.pose(out,r.actor,[...r.eye,r.fov],r.time,0,h,r.car)
 assert(count>0&&count*9<=dynamicSize&&out.subarray(0,count*9).every(Number.isFinite))
}
switchGun(r);assert(!h.machine&&cannon(h))
switchGun(r);assert(h.machine&&cannon(h))
console.log('Polar ring continuity, all six aquatic/avian models, LOD, 105 strengthened enemies, 12 armed allies, machine gun and both cameras passed')
