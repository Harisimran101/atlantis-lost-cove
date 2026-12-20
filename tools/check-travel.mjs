// Run with node tools/check-travel.mjs. Integrate the actual input/collision
// and camera paths at 60 Hz, including the underwater and outer landing sites.
import {dives,fieldBounds} from '../src/expedition.js'
import {getWreck} from '../src/wreck.js'
import assert from 'node:assert/strict'
import {makeRig,perspective,step,remaining} from '../src/navigation.js'
import {suit,suitFloats} from '../src/diver.js'
import {getWorld,outerSites,stations,bounds} from '../src/world.js'
const world=getWorld()
const buffer=new Float32Array(suitFloats)
assert(world.vertices.every(Number.isFinite))
assert(world.vertices.length+buffer.length<=9*3400000)
const wreck=getWreck()
assert(wreck.vertices.every(Number.isFinite))
assert(wreck.vertices.length+buffer.length<=9*3400000)
console.log('Wreck triangles',wreck.vertices.length/27)
function start(site){
 const r=makeRig()
 r.deep=!!site.deep;r.solids=world.solids
 r.settings={water:1,day:0,weather:1}
 r.pos=[...site.pos];r.pitch=r.wantPitch=site.pitch;r.yaw=r.wantYaw=site.yaw
 r.under=r.swimming=site.pos[1]<0
 perspective(r,true)
 return r
}
function play(r,input,n){
 r.keys=new Set(input)
 let pose
 for(let i=0;i<n;i++){
   pose=step(r,1/60,1300,800)
   assert(pose.every(Number.isFinite))
   const limits=r.deep?fieldBounds:bounds
   assert(r.pos[0]>=limits.west-.01&&r.pos[0]<=limits.east+.01)
   assert(r.pos[2]>=limits.north-.01&&r.pos[2]<=limits.south+.01)
 }
 return pose
}
for(const site of [...stations,...outerSites,...dives]){
 const r=start(site)
 const pose=play(r,[],65)
 assert(remaining(r.pos,site.pos)[0]<1,site.title+' arrival')
 assert(r.actor&&Math.hypot(...pose.slice(0,3).map((t,i)=>t-r.pos[i]))>1)
 const n=suit(buffer,r.actor)
 assert(n>0&&buffer.subarray(0,n*9).every(Number.isFinite))
 play(r,['w'],35)
 assert(r.walk>.65,site.title+' forward motion')
 play(r,['s','a','shift'],39)
 assert(r.trail.length>=3)
 const pos=[...r.pos]
 r.flight={duration:1400,out:true,start:performance.now()-670}
 r.survey={x:4,z:-12,s:11}
 play(r,['w'],5)
 assert.deepEqual(pos,r.pos)
 r.flight=null
 perspective(r,false)
 assert.deepEqual(play(r,[],1).slice(0,3),r.pos)
 assert.equal(r.actor,null)
}
const sea=start(stations[0])
play(sea,['q'],69);assert(sea.under,'dives')
play(sea,['e'],100);assert(!sea.under,'surfaces')
const beach=start(outerSites[1])
play(beach,[],70)
const y=beach.pos[1]
play(beach,['e'],16);assert(beach.pos[1]>y+.3,'jumps')
play(beach,[],100);assert(Math.abs(beach.pos[1]-y)<.08)
const crossing=start(stations[0])
crossing.wantYaw=crossing.yaw=Math.PI/2
play(crossing,['shift','w'],790)
assert(crossing.pos[0]>28,'crosses previous east limit')
console.log('Navigation passed. Triangles',world.vertices.length/27,'Colliders',world.solids.length)
