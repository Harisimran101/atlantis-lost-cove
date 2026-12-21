import {getInner} from '../src/underlands.js'
import {reaches,underlands} from '../src/meridian.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {getWorld,stations,outerSites,farSites} from '../src/world.js'
import {dives} from '../src/expedition.js'
import {getMars,marsSites} from '../src/mars.js'
import {frontier} from '../src/routes.js'
import {getWreck} from '../src/wreck.js'
import {readLevels,visibility} from '../src/lod.js'
import {governor,pixelRatio,softwareScale} from '../src/performance.js'

for(const [name,world,views] of [['cove',getWorld(),[...stations,...outerSites,...frontier,...farSites,...reaches.filter(s=>s.pos[2]<=282)]],['inner',getInner(),underlands],['wreck',getWreck(),dives],['mars',getMars(),marsSites]]){
 const file=fs.readFileSync('public/'+name+'.lod')
 const tree=readLevels(file)
 assert.throws(()=>readLevels(file.subarray(0,file.length-30)))
 assert.equal(tree.count,world.vertices.length/9)
 assert.equal(tree.terrainEnd,world.terrainEnd)
 const used=new Uint8Array(tree.count)
 for(const {sets,layer} of tree.cells){
   for(const i of sets[0])assert.equal(used[i]++,0)
   let n=tree.count
   for(const list of sets){
     assert(list.length<=n&&list.length%3===0)
     n=list.length
     for(const i of list)assert.equal(world.vertices[9*i+8],layer)
   }
 }
 assert(used.every(x=>x===1))
 const out=new Uint32Array(tree.count)
 for(const view of views){
   const pose=[...view.pos,view.yaw,view.pitch,61*Math.PI/180]
   const counts=[]
   for(const q of [0,1,2,3]){
     const select=visibility(tree,out)
     const stats=select(pose,1.55,q,false,1.18)
     assert(stats.dirty&&stats.count>0&&stats.count<=tree.count)
     assert.equal(stats.levels.reduce((a,b)=>a+b)*3,stats.count)
     if(q===3)assert.equal(stats.count,stats.levels[0]*3)
     counts.push(stats.count)
     assert(!select(pose,1.55,q,false,1.18).dirty)
     // Test a zoomed lens against the same set of cells by adjusting overscan.
     const zoom=[...pose];zoom[5]*=.6
     const border=1.18*Math.tan(pose[5]*.5)/Math.tan(zoom[5]*.5)
     assert(visibility(tree,out)(zoom,1.55,q,false,border).count>=stats.count)
   }
   assert(counts.every((n,i)=>!i||n>=counts[i-1]))
   if(view===views[0]){
     assert(counts[1]<tree.count*.5)
     console.log(name,'triangles, original and balanced',tree.count/3,counts[1]/3)
   }
   if(view.pos[1]>0&&name!=='mars'){
     const stats=visibility(tree,out)(pose,1.55,1,true)
     // A camera above the inland glacial shelf may reflect empty sky.
     assert(stats.count>=0&&stats.count<tree.count)
   }
 }
}
// Sustained slow frames lower resolution. A single long frame, opening a
// map, and taking a photo should never trigger a reallocation on their own.
const control=governor()
assert.equal(control(1,true,.54,false),0)
for(let i=0;i<60;i++)control(1,true,.09,true)
assert.equal(control(1,true,.016,false),0)
for(let i=0;i<32;i++)control(1,true,.09,false)
assert.equal(control(1,true,.016,false),3)
assert(pixelRatio(1920,1080,1,3,2)<pixelRatio(1920,1080,1,0,2))
for(let i=0;i<580;i++)control(1,true,.016,false)
assert.equal(control(1,true,.016,false),0)
const adapt=softwareScale()
const prefs={quality:1,adaptive:true,moving:true}
adapt.scale(prefs,true)
for(let i=0;i<12;i++)adapt.sample(prefs,120)
assert(adapt.scale(prefs,true)<.75)
assert.equal(adapt.scale(prefs,false),1)
assert.equal(adapt.scale({...prefs,adaptive:false},true),1)
console.log('LOD, visibility, cache and resolution checks passed')
