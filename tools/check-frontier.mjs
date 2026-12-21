import assert from 'node:assert/strict'
import {getMars,marsBounds,marsSites,marsFloor} from '../src/mars.js'
import {ruins,chartSpan} from '../src/redFrontier.js'
import {station} from '../src/depths.js'
import {makeRig,perspective,step} from '../src/navigation.js'
import {plumeFrame,curlNoise,stride,plumeCap} from '../src/plumes.js'

const {west,east,north,south}=marsBounds
assert.equal((east-west)*(south-north),3*520**2)
assert(Math.max(-west,east,-north,south)<chartSpan/2)
assert.equal(new Set(ruins.map(q=>q.key)).size,7)
const {solids}=getMars()
for(const third of [false,true])for(const {key,index} of ruins){
 const {pos,yaw,pitch}=marsSites.find(q=>q.key===key)
 assert(pos[0]>west&&pos[0]<east&&pos[2]>north&&pos[2]<south)
 assert.equal(pos[1],marsFloor(pos[0],pos[2])+1.62)
 const r=makeRig()
 Object.assign(r,{pos:[...pos],settings:{water:1,weather:0,day:0},yaw,wantYaw:yaw,pitch,wantPitch:pitch,
   framed:true,started:true,mars:true,solids:[],marsSolids:solids})
 perspective(r,third)
 assert.equal(station(r),'')
 r.keys.add('w')
 for(let i=0;i<110;i++)assert(step(r,1/60,1024,720).every(Number.isFinite))
 assert.equal(station(r),'relay'+index,key+' approach, third person '+third)
}
console.log('Triple Mars area, chart coverage and all 14 on-foot relay approaches passed')
const out=new Float32Array(plumeCap*stride),lights=new Float32Array(8)
const eye=[0,513.62,0,0,0,1.05]
const impact={at:1,point:[0,512,-15],material:'sand',normal:[0,1,0],heavy:true}
const h={impacts:[impact],wake:[],fxUntil:4.42}
assert.equal(curlNoise().length,256*256)
for(const aspect of [.55,1.78]){
 function render(time,low=false,reduce=false,pose=eye,timing){
   const n=plumeFrame(out,lights,h,pose,time,aspect,low,reduce,timing)
   assert(n>=0&&n<=plumeCap)
   assert(out.subarray(0,n*stride).every(Number.isFinite))
   assert(lights.every(Number.isFinite))
   return Array.from({length:n},(_,i)=>out[stride*i+8])
 }
 const burst=render(1.12)
 assert.deepEqual([...new Set(burst)].sort(),[0,1,2,3,4])
 const peak=lights[7]
 assert(peak>0)
 assert(render(1.12,true).length<burst.length)
 assert(!render(1.12,false,true).includes(4))
 assert(lights[7]<peak)
 assert(!render(1.12,false,false,[0,513.62,0,Math.PI,0,1.05]).length)
 assert(render(2.1).includes(2))
 assert(!render(4.5).length&&lights.every(x=>x===0))
 h.tracer={from:[-.2,513.4,-1],end:[0,513,-101],at:5}
 h.fxUntil=5.51
 const timing={}
 assert(render(5.14,false,false,eye,timing).includes(1))
 assert(!render(5.16,false,false,eye,timing).includes(1))
 h.tracer=null;h.fxUntil=4.42
}
console.log('Portrait and landscape blast layers, culling, low FPS, reduced motion and expiry passed')
