import assert from 'node:assert/strict'
import {getWorld,stations} from '../src/world.js'
import {rainDepth,N,rainSpan} from '../src/shadow.js'
import {capacity,spray} from '../src/particles.js'
import {advanceFlight,ascent,surveyView,passageFrame} from '../src/transit.js'
import {reaches,beginDive,polarStation,diveStep} from '../src/meridian.js'

const roof=rainDepth(getWorld(),new Uint8Array(1024*1024*4).fill(255))
const particles=new Float32Array(capacity*8)
const at=({pos,yaw,pitch})=>[...pos,yaw,pitch,1.08]
const ice=at(reaches[0]),rain=at(stations[0])
assert(roof[Math.round((196/rainSpan+.5)*N)*N+Math.round((12/rainSpan+.5)*N)]>7)
function sample(pose,settings,aspect=1.7,time=2.68,under=false){
 const n=spray(particles,roof,pose,time,{quality:1,water:1,day:0,weather:2,rain:1,...settings},under,aspect)
 assert(n<capacity)
 assert(particles.subarray(0,n*8).every(Number.isFinite))
 const tally=Array(7).fill(0)
 for(let i=0;i<n;i++){
   const k=i*8
   assert(particles[k+4]>0&&particles[k+5]>0&&particles[k+6]>0)
   tally[particles[k+7]]++
 }
 return tally
}
for(const aspect of [.54,1.61]){
 for(const view of [rain,at(stations[1]),at(reaches[1]),[180,1.5,-32,0,-.23,1.18]]){
   const light=sample(view,{rain:.3},aspect),heavy=sample(view,{rain:1.5},aspect)
   assert(heavy[0]>light[0]&&light[0]>10,JSON.stringify({view,light,heavy}))
   assert(heavy[1]>0||heavy[4]>0)
 }
 const cold={polar:true,weather:1,snow:1}
 const flakes=sample(ice,cold,aspect)
 assert(flakes[6]>40&&!flakes[0])
 const steady=particles.slice(0,flakes[6]*8)
 assert(sample(ice,{...cold,snow:1.6},aspect)[6]>flakes[6])
 assert.deepEqual(particles.subarray(0,steady.length),steady)
 assert.equal(spray(particles,roof,ice,2.68,cold,false,aspect,.18),0)
 assert.equal(sample(ice,{...cold,snow:0},aspect)[6],0)
 const deep=sample([12,-3,199,0,0,1.08],cold,aspect,2.2,true)
 assert(!deep[0]&&!deep[6])
}
console.log('Rain coverage across Earth, occlusion, splashes, snow intensity, underwater and aspect ratios passed')
for(const [pos,mode] of [[[12,.48,211],{}],[[0,-3789,350],{deep:true}],[[800,9,158],{inner:true}],[[0,514,8],{mars:true}]]){
 for(const h of [390,915]){
   const f={out:true,u:0,duration:1280,view:{x:pos[0]+44,z:pos[2]-27,s:1.244}}
   const rig={...mode,pos,flight:f},eye=[...pos,5.92,-.17,1.15]
   assert.deepEqual(ascent(rig,eye,h),eye)
   for(let i=0;i<30;i++)advanceFlight(f,400,false)
   assert.equal(f.u,.21)
   for(let i=0;i<60;i++){
     const last=f.u
     advanceFlight(f,46,true)
     assert(f.u>=last&&f.u-last<.034)
     assert(ascent(rig,eye,h).every(Number.isFinite))
   }
   const v=surveyView(rig,h,1)
   assert(Math.abs(v.s-f.view.s)<1e-6&&v.x===f.view.x&&v.z===f.view.z)
   assert(f.still&&f.u===1)
   f.out=false
   for(let i=0;i<60;i++)advanceFlight(f,40,true)
   assert.equal(f.u,.73)
   f.ready=true
   for(let i=0;i<60;i++)advanceFlight(f,40,true)
   assert.deepEqual(ascent(rig,eye,h),eye)
 }
}
for(const ready of [730,6300]){
 let prev=0
 for(let i=0;i<8000;i+=17){
   const p=passageFrame(i,i<ready?null:ready)
   assert(p.travel>=prev&&p.travel-prev<.019)
   if(i<ready)assert.equal(p.leave,0)
   prev=p.travel
 }
 assert.equal(passageFrame(8000,ready).leave,1)
}
const pilot={pos:ice.slice(0,3),yaw:0,pitch:ice[4],keys:new Set()}
assert.equal(polarStation(pilot),'descend')
assert(beginDive(pilot))
while(pilot.diveRoute)diveStep(pilot,1/60)
assert.equal(polarStation(pilot),'breach')
console.log('Four map projections, slow decodes, delayed wormholes and the ice shaft passed')
