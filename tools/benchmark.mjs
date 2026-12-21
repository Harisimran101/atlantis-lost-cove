// Fixed-size, CPU-only frame timings. Requires ImageMagick's convert.
// Run from the project root. Excludes asset loading, worker messaging,
// display scaling, canvas overlays and GPU rendering.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setCloudShape} from '../src/cumulus.js'
import {requestLevels} from '../src/lod.js'
import {prepare} from '../src/raster.js'
import {stations} from '../src/world.js'
import {marsSites,fossils} from '../src/mars.js'
import {interiors} from '../src/depths.js'
import {frontier} from '../src/routes.js'
import {dives} from '../src/expedition.js'
const read=name=>fs.readFileSync('public/'+name)
import {loadSkins,modelPath} from '../src/imported.js'
await loadSkins(read)
const load=async url=>({ok:true,arrayBuffer:()=>read(url.slice(1))})
await Promise.all([requestLevels(false,load),requestLevels(true,load),requestLevels('mars',load)])
setCloudShape(read('cloud-shape.bin'))
const textures=['materials','leaves','karst','temple','detail','orbits','pigment','skins','expedition-skins'].map(name=>
 execFileSync('convert',['public/'+modelPath(name+'.webp'),'-resize',name.endsWith('skins')?'2048x2048!':'1024x1024!','-depth','8','rgba:-'],{maxBuffer:20000000}))
const renderer=await prepare(read('cove.wasm'),textures,read('irradiance.bin'))
const rows=[]
for(const site of [stations[0],dives[0],stations[2],stations[1],frontier[2],interiors[0],interiors[4],dives[0],marsSites[0],marsSites.find(s=>s.key==='queen'),interiors[5],interiors[9],fossils[0],dives[0]]){
 for(const moving of [true,false]){
   const [w,h]=moving?[548,353]:[1100,709]
   const settings={water:1,day:0,weather:1,quality:1,dof:.24,flare:1,moving}
   const times=[]
   for(let i=0;i<10;i++){
     const pose=[...site.pos,site.yaw+(moving?i*.008:0),site.pitch,61*Math.PI/180]
     const start=performance.now()
     const frame=renderer.draw(w,h,pose,2.4+i*.07,settings,[0,0,-9])
     const elapsed=performance.now()-start
     if(frame.length!==w*h*4)throw Error('Frame size mismatch')
     if(i>=3)times.push(elapsed)
   }
   const median=times.sort((a,b)=>a-b)[times.length>>1]
   rows.push({site:site.key,moving,w,h,medianMs:median.toFixed(1),...renderer.stats})
 }
}
console.table(rows)
