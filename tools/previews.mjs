// Generate the travel cards using the interactive software renderer.
// Run from the project root with ImageMagick, DAY=0, 1 or 2.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setCloudShape} from '../src/cumulus.js'
import {requestLevels} from '../src/lod.js'
import {prepare} from '../src/raster.js'
const read=name=>fs.readFileSync('public/'+name)
import {loadSkins,modelPath} from '../src/imported.js'
await loadSkins(read)
const load=async url=>({ok:true,arrayBuffer:()=>read(url.slice(1))})
await Promise.all([requestLevels(false,load),requestLevels(true,load)])
setCloudShape(read('cloud-shape.bin'))
const textures=['materials','leaves','karst','temple','detail','orbits','pigment','skins','expedition-skins'].map(name=>
 execFileSync('convert',['public/'+modelPath(name+'.webp'),'-resize',name.endsWith('skins')?'2048x2048!':'1024x1024!','-depth','8','rgba:-'],{maxBuffer:20000000}))
const renderer=await prepare(read('cove.wasm'),textures,read('irradiance.bin'))
import {marsSites,fossils} from '../src/mars.js'
import {interiors,tunnels} from '../src/depths.js'
import {farSites} from '../src/world.js'
import {reaches,underlands} from '../src/meridian.js'
await requestLevels('inner',load)
import {frontier} from '../src/routes.js'
await requestLevels('mars',load)
const night=+process.env.DAY||0
const w=960,h=602
for(const site of [...reaches,...underlands,...frontier,...farSites,...marsSites,...fossils,...tunnels,...interiors].filter(s=>!process.env.ONLY||new RegExp(process.env.ONLY).test(s.key))){
 const pose=[...site.pos,site.yaw,site.pitch,61*Math.PI/180]
 if(site.cave){const i=+site.key.at(-1);if(i>0&&i<4){pose[3]+=.33*(i===2?-1:1)*(site.mars?1:-1);pose[4]+=.09}}
 const frame=renderer.draw(w,h,pose,2.4,{water:1,dust:1,day:night,weather:1,quality:2,dof:.18,flare:.72},[0,0,-9])
 console.log(site.key,renderer.stats)
 execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-quality','93','../'+site.key+'-'+night+'.png'],{input:frame})
 if(!night||site.key==='mars')execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-resize','560x','-quality','92','public/view-'+site.key+'-'+night+'.webp'],{input:frame})
}
