import assert from 'node:assert/strict'
import fs from 'node:fs'
import {initArmorRig,armorJoints,armorHeight} from '../src/armorMotion.js'
import {loadSkins,modelPath,mech} from '../src/imported.js'
const raw=fs.readFileSync('public/'+modelPath('armor.bin')),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)
const [n,size,count,low]=new Uint32Array(buf,0,4)
const end=16+n*8+(size+low)*4+n*3*count*2
const points=new Float32Array(buf.slice(end+8,end+188)),weights=new Uint8Array(buf,end+188)
assert.equal(count,1)
assert(weights.some((v,i)=>i%8<4&&v===14),'original right ankle weights retained')
const rig=initArmorRig(points,weights),p=rig.points
const base={pos:[0,1.62,0],heading:0,phase:0,armorPhase:0,stride:0,speed:0,swim:0,time:1,air:0,land:0,aim:0,recoil:0}
for(const speed of [0,1.8,3.64,6.4])for(let i=0;i<=32;i++){
 const pose=armorJoints(rig,{...base,speed,armorPhase:i/32*Math.PI*2})
 for(let j=0;j<2;j++){
   const k=9+j*3,{hip,knee,ankle,desired,stance}=pose[j]
   assert(Math.abs(hip.distanceTo(knee)-p[k].distanceTo(p[k+1]))<1e-6)
   assert(Math.abs(knee.distanceTo(ankle)-p[k+1].distanceTo(p[k+2]))<1e-6)
   if(speed>1&&stance)assert(Math.abs(desired.y-p[k+2].y)<1e-7,'stance sole must remain level')
   assert(ankle.distanceTo(desired)<.06,'foot IK must remain in reach')
 }
}
const pose=(a)=>armorJoints(rig,{...base,...a}).map(o=>Object.values(o).filter(v=>v?.isVector3).map(v=>v.toArray()))
assert.notDeepEqual(pose({speed:3.64,armorPhase:0}),pose({speed:3.64,armorPhase:Math.PI/2}))
assert.notDeepEqual(pose({speed:6.4,armorPhase:Math.PI/2}),pose({speed:3.64,armorPhase:Math.PI/2}))
assert.notDeepEqual(pose({air:1}),pose({land:1}))
assert.notDeepEqual(pose({swim:1,time:3}),pose({swim:1,time:4}))
await loadSkins(name=>fs.readFileSync('public/'+name))
const mesh=new Float32Array(size*9),actor={...base,mars:true,armor:true,weapon:'machine',weaponMix:1}
for(const a of [actor,{...actor,speed:6.4,armorPhase:3.1,aim:.4,recoil:.9},{...actor,air:1},{...actor,land:1},{...actor,swim:1}]){
 const count=mech(mesh,a);assert.equal(count,size);assert(mesh.every(Number.isFinite))
 assert(a.machineFrame?.isMatrix4)
 let min=Infinity,max=-Infinity
 for(let j=1;j<mesh.length;j+=9){min=Math.min(min,mesh[j]);max=Math.max(max,mesh[j])}
 console.log('pose vertical range',min.toFixed(3),max.toFixed(3))
 assert(max-min<armorHeight*1.2)
}
const idle=mech(mesh,{...base,mars:true,armor:true}),rest=mesh.slice()
assert.equal(mech(mesh,{...base,mars:true,armor:true,speed:4,armorPhase:2.2}),idle)
assert(mesh.some((v,i)=>i%9<3&&Math.abs(v-rest[i])>.06))
console.log('Original joint weights, limb lengths, stance contacts, walk/run/air/landing/swim and weapon frames passed')
