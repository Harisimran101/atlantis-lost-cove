import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadSkins} from '../src/imported.js'
import {station,course,depthAt,floorAt,forks,archives} from '../src/depths.js'
import {makeRig,perspective,step} from '../src/navigation.js'
import {marsSites,getMars} from '../src/mars.js'
import {sweep,impact} from '../src/ballistics.js'
import {launch,fire} from '../src/hunt.js'
import {actors,dynamicSize} from '../src/expeditionActors.js'
await loadSkins(name=>fs.readFileSync('public/'+name))
function pilot(third,pos,yaw,pitch=0){
 const r=makeRig()
 Object.assign(r,{pos,settings:{water:1,weather:1,day:0},yaw,wantYaw:yaw,pitch,wantPitch:pitch,framed:true,started:true,mars:true,solids:[],marsSolids:[]})
 r.hunt.squadEnabled=false; r.hunt.machine=false; r.hunt.pack=[]
 perspective(r,third)
 return r
}
function walk(r,n,key){
 r.keys.clear()
 if(key)r.keys.add(key)
 for(let i=0;i<n;i++)assert(step(r,1/60,980,630).every(Number.isFinite))
}
assert.equal(archives.length,4)
for(const third of [false,true])for(const [i,d] of forks.entries())for(const s of [-1,1]){
 const x=course(d,true)
 const r=pilot(third,[x,floorAt(d,true)+1.62,-d],s*Math.PI/2)
 Object.assign(r,{cave:true,arrival:0,reached:4,onStation:()=>{}})
 assert.equal(station(r),'fork'+i)
 walk(r,245,'w')
 assert.equal(station(r),'vault'+(2*i+Number(s>0)))
 assert(Math.abs(r.pos[0]-x)>9)
 walk(r,245,'s')
 assert.equal(station(r),'fork'+i)
}
console.log('All four side galleries accessible in both views at depths',forks.map(d=>Math.round(depthAt(d,true))))
const near={x:0,z:-4,r:.35,base:516,y:530},far={...near,z:-12}
const ray={marsSolids:[far,near]}
const contact=sweep(ray,[0,521,0],[0,521,-80])
assert.equal(contact.material,'rock')
assert(Math.abs(contact.point[2]+3.65)<1e-5)
assert.deepEqual(sweep(ray,[0,536,-4],[0,515,-4]).normal,[0,1,0])
assert.equal(sweep(ray,[0,531,0],[0,531,-40]),undefined)
assert.equal(sweep({car:{x:0,z:12}},[0,513,8],[0,513,16]).material,'metal')
assert.equal(sweep({},[0,522,12],[0,505,12]).material,'sand')
const output=new Float32Array(dynamicSize),cast=actors(),queen=marsSites.find(s=>s.key==='queen')
for(const third of [false,true]){
 const r=pilot(third,[...queen.pos],queen.yaw,queen.pitch)
 r.marsSolids=getMars().solids
 const sounds=[]
 r.noise=k=>sounds.push(k)
 walk(r,8)
 const h=r.hunt
 fire(r)
 launch(r)
 const speeds=[]
 for(let i=0;i<83;i++){
   const last=h.missile?.pos
   walk(r,1)
   if(h.missile)speeds.push(Math.hypot(...last.map((v,j)=>v-h.missile.pos[j])))
   if(i%9===0){
     const n=cast.pose(output,r.actor,[...r.eye,r.fov],r.time,0,h,r.car)
     assert(n*9<=dynamicSize&&output.subarray(0,n*9).every(Number.isFinite))
     assert(h.wake.length<115)
   }
 }
 assert(speeds[22]>speeds[0]*2)
 assert(!h.missile&&h.impacts.some(e=>e.heavy&&e.material==='shell'))
 assert(h.giants[4].hp<15)
 assert(['cannon','ignition','detonation'].every(k=>sounds.includes(k)))
 for(let i=0;i<40;i++)impact(r,contact)
 assert.equal(h.impacts.length,20)
 walk(r,65)
 assert(!h.wake.length)
}
console.log('Swept nearest cover, caps, soil, metal, ballistic effects, accelerating intercept and bounded buffers passed')
