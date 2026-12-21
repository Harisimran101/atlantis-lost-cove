// Bake the supplied animated glTF assets into compact, indexed poses shared
// by the WebGL2 and WASM depth renderers. Original uploads remain untouched.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import vm from 'node:vm'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
await opt.ready
const root=process.argv[2]||'../../upload'
const rigOnly=process.argv.includes('--armor-rig')
const models=[
 ['armor','halo_mk_v_model-compressed (1)',9500,12,'person'],
 ['shark','tiger_shark_galeocerdo_cuvier',2700,10,'swim'],
 ['bass','model_67a_-_largemouth_bass',1550,10,'swim'],
 ['alienfish','alien_fish_animated',3600,10,'swim'],
 ['whale','mythic_whale_-_stylized_animated_model',4200,12,'swim'],
 ['crab','cc0____japanese_freshwater_crab',1800,10,'floor'],
 ['crow','crow_crow',280,12,'swim'],
 ['robot','vintage_robot_animated',3400,12,'person']
]
const script=fs.readFileSync('node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js','utf8')
const js=new Function('require','__dirname','module','exports',script+'\nreturn DracoDecoderModule;')
const decoderModule=await js(createRequire(import.meta.url),process.cwd(),{},{} )({})
const dracoLoader={preload(){},decodeDracoFile(buf,done,ids,types,space,onError){
 try {
   const d=decoderModule,decoder=new d.Decoder(),array=new Int8Array(buf),mesh=new d.Mesh()
   const status=decoder.DecodeArrayToMesh(array,array.byteLength,mesh)
   if(!status.ok())throw Error(status.error_msg())
   const geometry=new T.BufferGeometry()
   for(const [name,id] of Object.entries(ids)){
     const a=decoder.GetAttributeByUniqueId(mesh,id),size=a.num_components(),n=mesh.num_points()*size
     const type=typeof types[name]==='string'?globalThis[types[name]]:types[name]
     const ptr=d._malloc(n*4)
     decoder.GetAttributeDataArrayForAllPoints(mesh,a,d.DT_FLOAT32,n*4,ptr)
     const f=new Float32Array(d.HEAPF32.buffer,ptr,n).slice()
     d._free(ptr)
     geometry.setAttribute(name,new T.BufferAttribute(type.from(f),size))
   }
   const len=mesh.num_faces()*3,p=d._malloc(len*4)
   decoder.GetTrianglesUInt32Array(mesh,len*4,p)
   geometry.setIndex(new T.BufferAttribute(new Uint32Array(d.HEAPF32.buffer,p,len).slice(),1))
   d._free(p);d.destroy(mesh);d.destroy(decoder)
   done(geometry)
 }catch(e){onError(e)}
}}
fs.mkdirSync('public/models-v21',{recursive:true})
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'expedition-')),atlas=['-size','2048x2048','xc:transparent'],credits=[]
let slot=0
try{
 for(const [key,name,limit,count,kind] of (rigOnly?models.slice(0,1):models)){
   const b=fs.readFileSync(path.join(root,name+'.glb')),len=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+len)),bin=b.subarray(28+len)
   const materials=g.materials,images=g.images,textures=g.textures
   credits.push(g.asset.extras?Object.values(g.asset.extras).join('\n'):'Armor model supplied by the owner (Halo MK V; no license metadata embedded).')
   const slots=materials.map((mat,i)=>{
     const x=slot%4*512,y=Math.floor(slot/4)*512
     const image=images[textures[mat.pbrMetallicRoughness.baseColorTexture.index].source],v=g.bufferViews[image.bufferView]
     const file=path.join(tmp,slot+'.png');slot++
     execFileSync('convert',['-','-resize','512x512!',file],{input:bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)})
     atlas.push(file,'-geometry','+'+x+'+'+y,'-composite')
     return [x,y]
   })
   delete g.textures;delete g.images
   g.materials=materials.map((m,i)=>({name:'material'+i}))
   g.extensionsUsed=g.extensionsUsed?.filter(x=>x==='KHR_draco_mesh_compression')
   g.extensionsRequired=g.extensionsRequired?.filter(x=>x==='KHR_draco_mesh_compression')
   let js=Buffer.from(JSON.stringify(g)),pad=(4-js.length%4)%4
   const header=Buffer.from(b.subarray(0,20));header.writeUInt32LE(js.length+pad+28+bin.length,8);header.writeUInt32LE(js.length+pad,12)
   const file=Buffer.concat([header,js,Buffer.alloc(pad,32),b.subarray(20+len)])
   const {scene,animations}=await new GLTFLoader().setDRACOLoader(dracoLoader).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
   const clip=animations[0],mixer=new T.AnimationMixer(scene),meshes=[]
   if(clip)mixer.clipAction(clip).play()
   scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
   mixer.setTime(0);scene.updateMatrixWorld(true)
   const pt=new T.Vector3(),box=new T.Box3()
   let total=0
   const parts=meshes.map(m=>{
     const a=m.geometry.attributes.position,n=a.count,pos=new Float32Array(3*n)
     for(let i=0;i<n;i++){
       m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld)
       pt.toArray(pos,i*3);box.expandByPoint(pt)
     }
     const ind=m.geometry.index?.array||Uint32Array.from({length:n},(_,i)=>i)
     total+=ind.length/3
     return {m,pos,ind:Uint32Array.from(ind)}
   })
   const size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3())
   console.log(key,'axis',size.toArray().map(x=>x.toFixed(3)),'center',mid.toArray().map(x=>x.toFixed(3)),'duration',clip?.duration)
   const scale=kind==='person'?size.y:Math.max(size.x,size.z)
   // Use the imported model's long axis for marine life. Local -Z is forward
   // for the pilot and crow; model fish orientation is explicit below.
   const axis=key==='crow'?'z':size.x>size.z?'x':'z'
   const yaw=kind==='person'?0:kind==='floor'?0:axis==='x'?-Math.PI/2:0
   const rotate=new T.Matrix4().makeRotationY(yaw)
   const origin=kind==='person'||kind==='floor'?new T.Vector3(mid.x,box.min.y,mid.z):mid
   const uv=[],indices=[],reduced=[],verts=[]
   for(const {m,pos,ind} of parts){
     const target=Math.max(12,Math.min(ind.length,Math.floor(ind.length/3*limit/total)*3))
     let [list]=opt.simplify(ind,pos,3,target,.055,['Sparse','Permissive'])
     if(list.length>target*1.3){const [rough]=opt.simplifySloppy(ind,pos,3,null,target,.075);if(rough.length&&rough.length<list.length)list=rough}
     let [low]=opt.simplify(list,pos,3,Math.max(12,Math.floor(list.length*.28/3)*3),.11,['Sparse','Permissive'])
     if(low.length>list.length*.55){const [rough]=opt.simplifySloppy(list,pos,3,null,Math.floor(list.length*.31/3)*3,.13);if(rough.length&&rough.length<low.length)low=rough}
     const ids=new Map(),a=m.geometry.attributes.uv,[x,y]=slots[Number(m.material.name.slice(8))]
     function mapped(i){
       if(!ids.has(i)){
         ids.set(i,verts.length);verts.push([m,i])
         uv.push((x+2+Math.min(1,Math.max(0,a?.getX(i)??.5))*508)/2048,(y+2+Math.min(1,Math.max(0,a?.getY(i)??.5))*508)/2048)
       }
       return ids.get(i)
     }
     for(const i of list)indices.push(mapped(i))
     for(const i of low)reduced.push(mapped(i))
   }
   // Retain the original skeleton's joint locations and skin weights for the
   // player. This compact rig is evaluated in both rendering paths at runtime.
   if(rigOnly){
     const names=['spine_64','spine003_49','spine005_1','upper_armL_24','forearmL_23','handL_22','upper_armR_47','forearmR_46','handR_45','thighL_58','shinL_57','footL_56','thighR_63','shinR_62','footR_61']
     const nodes=names.map(n=>scene.getObjectByName(n))
     if(nodes.some(n=>!n))throw Error('Missing armor skeleton joint')
     const joints=new Float32Array(names.length*3)
     nodes.forEach((n,i)=>n.getWorldPosition(pt).sub(origin).divideScalar(scale).toArray(joints,i*3))
     const n=verts.length,base=new Int16Array(n*3),weights=new Uint8Array(n*8)
     let minY=Infinity
     for(const [m,i] of verts){m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld).sub(origin).divideScalar(scale);minY=Math.min(minY,pt.y)}
     for(let k=0;k<names.length;k++)joints[k*3+1]-=minY
     for(let k=0;k<n;k++){
       const [m,i]=verts[k]
       m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld).sub(origin).divideScalar(scale);pt.y-=minY
       pt.toArray().forEach((v,j)=>base[k*3+j]=Math.round(v*26000))
       const si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight
       const ids=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],ws=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)]
       for(let j=0;j<4;j++){
         let bone=m.skeleton.bones[ids[j]],id=-1
         while(bone&&id<0){id=nodes.indexOf(bone);bone=bone.parent}
         weights[8*k+j]=Math.max(0,id);weights[8*k+4+j]=Math.round(Math.max(0,Math.min(1,ws[j]))*255)
       }
     }
     const data=[new Uint32Array([n,indices.length,1,reduced.length]),new Float32Array(uv),new Uint32Array(indices),new Uint32Array(reduced),base,new Uint32Array([0x52494731,names.length]),joints,weights]
     fs.mkdirSync('public/models-v23',{recursive:true})
     fs.writeFileSync('public/models-v23/armor.bin',Buffer.concat(data.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))))
     console.log('Articulated armor',n,'vertices,',indices.length/3,'triangles,',names.length,'joints')
     break
   }
   const frames=[]
   const n=verts.length
   for(let frame=0;frame<count;frame++){
     mixer.setTime(frame/count*(clip?.duration??1));scene.updateMatrixWorld(true)
     const f=new Int16Array(n*3)
     let j=0,rootY=Infinity
     for(const [m,i] of verts){
       m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld).sub(origin).applyMatrix4(rotate).multiplyScalar(1/scale)
       if(kind==='person'||kind==='floor')rootY=Math.min(rootY,pt.y)
       pt.toArray(f,j);j+=3
     }
     j=0
     for(const [m,i] of verts){
       m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld).sub(origin).applyMatrix4(rotate).multiplyScalar(1/scale)
       if(Number.isFinite(rootY))pt.y-=rootY
       for(const v of pt.toArray())f[j++]=Math.round(Math.max(-1.24,Math.min(1.24,v))*26000)
     }
     frames.push(f)
   }
   const out=[new Uint32Array([n,indices.length,count,reduced.length]),new Float32Array(uv),new Uint32Array(indices),new Uint32Array(reduced),...frames]
   fs.writeFileSync('public/models-v21/'+key+'.bin',Buffer.concat(out.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))))
   console.log(key,'triangles',indices.length/3,reduced.length/3,'vertices',n)
 }
 if(!rigOnly){
 execFileSync('convert',[...atlas,'-quality','90','public/models-v21/expedition-skins.webp'])
 const old=fs.readFileSync('public/credits.txt','utf8').split('\n\nExpedition wildlife and squad models')[0]
 fs.writeFileSync('public/credits.txt',old.trim()+'\n\nExpedition wildlife and squad models\n\n'+credits.join('\n\n')+'\n\nAdaptations: distance meshes, texture atlas, animation sampling, size and placement. The duplicate tiger shark upload shares one mesh.\n')
 }
}finally{fs.rmSync(tmp,{recursive:true,force:true})}

