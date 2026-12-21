import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadSkins,modelStatus,modelPath,modelURL,modelBuffers,expeditionReady,expeditionKeys,expeditionModel,mech} from '../src/imported.js'
import {wildlife,animalVisible} from '../src/ecology.js'
import {farSites} from '../src/world.js'
const read=name=>fs.readFileSync('public/'+name)
const attempts=new Map()
const reader=async(name)=>{
 const n=(attempts.get(name)||0)+1;attempts.set(name,n)
 if(name.endsWith('/armor.bin'))throw Error('simulated network interruption')
 if(name.endsWith('/robot.bin')&&n===1)return new Uint8Array([1,2,3])
 if(name.endsWith('/shark.bin')&&n===1)throw Error('simulated timeout')
 return read(name)
}
const [initial,concurrent]=await Promise.all([loadSkins(reader),loadSkins(reader)])
assert.deepEqual(initial.missing,['armor'])
assert.deepEqual(initial,concurrent)
assert.equal(initial.loaded.length,9)
assert(expeditionReady(),'one missing character asset must not disable wildlife')
assert.equal(attempts.get(modelPath('robot.bin')),2)
assert.equal(attempts.get(modelPath('shark.bin')),2)
assert.equal(attempts.get(modelPath('armor.bin')),3)
assert(!modelBuffers()[modelPath('armor.bin')])
const fixed=await loadSkins(read)
assert.deepEqual(fixed.missing,[])
assert.equal(modelStatus().loaded.length,10)
assert.equal(Object.keys(modelBuffers()).length,10)
for(const key of expeditionKeys){
 const name=key+'.bin',path=modelPath(name)
 assert(path.startsWith(key==='armor'?'models-v23/':'models-v21/'));assert(modelURL(name).includes(path))
 assert.equal(modelBuffers()[path].byteLength,read(path).length)
}
assert(fs.statSync('public/'+modelPath('expedition-skins.webp')).size>0)
const site=farSites.find(s=>s.key==='marine-reserve')
assert(site)
const encountered=new Set(),mesh=new Float32Array(9*96000)
for(let t=0;t<18;t+=.5)for(const animal of wildlife(t)){
 if(!animalVisible(animal,[...site.pos,site.yaw,site.pitch,1.05]))continue
 if(Math.hypot(animal.x-site.pos[0],animal.y-site.pos[1],animal.z-site.pos[2])>24)continue
 const n=expeditionModel(mesh,0,animal.model,animal.x,animal.y,animal.z,animal.face,0,animal.size,animal.cycle)
 assert(n>0&&mesh.subarray(0,n*9).every(Number.isFinite))
 encountered.add(animal.model)
}
for(const k of ['whale','shark','alienfish','bass','crab'])assert(encountered.has(k),k)
console.log('Independent retries, corrupt response recovery, all 10 model buffers, versioned skin paths and reserve wildlife passed')
