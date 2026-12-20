import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {execFileSync} from 'node:child_process'
import {MeshoptSimplifier} from 'meshoptimizer'
await MeshoptSimplifier.ready
const root=process.argv[2]||'../../upload'
const credits=[],atlas=['-size','2048x2048','xc:black']
const tiles=[[0,0,1024],[1024,0,1024],[0,1024,1024],[1024,1024,512],[1536,1024,512],[1024,1536,1024,512]]
for(const [id,name] of ['centurion_heavy_assault_mech','alien_creature_take_3'].entries()){
 const buf=fs.readFileSync(root+'/'+name+'.glb'),length=buf.readUInt32LE(12)
 const data=JSON.parse(buf.toString('utf8',20,20+length)),bin=buf.subarray(28+length)
 const mats=data.materials,images=data.images,textures=data.textures
 credits.push(Object.values(data.asset.extras).join('\n'))
 delete data.textures;delete data.images
 data.materials=mats.map((m,i)=>({name:'material'+i}))
 // Parse the original rig, avoiding DOM-dependent image decoders.
 let json=Buffer.from(JSON.stringify(data)),pad=(4-json.length%4)%4
 const header=Buffer.from(buf.subarray(0,20))
 header.writeUInt32LE(json.length+pad+28+bin.length,8);header.writeUInt32LE(json.length+pad,12)
 const file=Buffer.concat([header,json,Buffer.alloc(pad,32),buf.subarray(20+length)])
 const {scene,animations}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
 const mixer=new T.AnimationMixer(scene),clip=animations[0],meshes=[]
 mixer.clipAction(clip).play()
 scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
 const tmp=fs.mkdtempSync('/tmp/skin-')
 for(const [i,mat] of mats.entries()){
   const [x,y,w,h=w]=tiles[2*id+i]
   const texture=mat.pbrMetallicRoughness.baseColorTexture.index
   const view=data.bufferViews[images[textures[texture].source].bufferView]
   const path=tmp+'/'+i+'.png'
   execFileSync('convert',['-','-alpha','off','-resize',w+'x'+h+'!',path],{input:bin.subarray(view.byteOffset,view.byteOffset+view.byteLength)})
   atlas.push(path,'-geometry','+'+x+'+'+y,'-composite')
 }
 const indices=[],uv=[],n=meshes.reduce((s,m)=>s+m.geometry.attributes.position.count,0)
 for(const m of meshes){
   const start=uv.length/2,a=m.geometry.attributes.uv
   const [x,y,w,h=w]=tiles[2*id+Number(m.material.name.slice(8))]
   for(let j=0;j<a.count;j++)uv.push((x+1+a.getX(j)*(w-2))/2048,(y+1+a.getY(j)*(h-2))/2048)
   for(const i of m.geometry.index.array)indices.push(start+i)
   console.log(m.material.name,a.count,Math.min(...a.array),Math.max(...a.array))
 }
 const pt=new T.Vector3(),frames=[],count=id?32:18
 let height
 for(let i=0;i<count;i++){
   mixer.setTime(i*(id?clip.duration:4.16666)/count);scene.updateMatrixWorld(true)
   const box=new T.Box3(),pos=new Float32Array(3*n)
   let j=0
   for(const m of meshes)for(let k=0;k<m.geometry.attributes.position.count;k++){
     m.getVertexPosition(k,pt).applyMatrix4(m.matrixWorld)
     box.expandByPoint(pt)
     pt.toArray(pos,j);j+=3
   }
   height??=box.max.y-box.min.y
   for(let j=1;j<pos.length;j+=3)pos[j]-=box.min.y
   frames.push(Int16Array.from(pos,a=>Math.round(a*26000/height)))
 }
 const ind=new Uint32Array(indices)
 const [lod]=MeshoptSimplifier.simplify(ind,Float32Array.from(frames[0],x=>x/26000),3,Math.floor(ind.length*.35/3)*3,.023,['Sparse'])
 const out=[new Uint32Array([n,ind.length,count,lod.length]),new Float32Array(uv),ind,lod,...frames]
 console.log(name,n,ind.length/3,lod.length/3,height)
 fs.writeFileSync('public/'+(id?'queen':'mech')+'.bin',Buffer.concat(out.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))))
}
execFileSync('convert',[...atlas,'-quality','91','public/skins.webp'])
for(const file of atlas.filter(a=>a.endsWith('.png')))fs.rmSync(file)
fs.writeFileSync('public/credits.txt',credits.join('\n\n')+'\n\nAdaptations for Atlantis include texture atlasing, animation sampling, rescaling and distance meshes.\n')
