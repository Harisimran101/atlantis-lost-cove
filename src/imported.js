import {initArmorRig,poseArmor} from './armorMotion.js'
import {carapace} from './fieldMeshes.js'
import {Matrix4} from 'three'
// Model-local coordinates are quantized relative to bind height. Interpolate
// indexed poses once per unique vertex, then stream into the shared batch.
const models=[]
export const expeditionKeys=['armor','shark','bass','alienfish','whale','crab','crow','robot']
const keys=['mech','queen',...expeditionKeys]
const pending=new Map()
const prefix='models-v21/'
export const modelPath=name=>name==='armor.bin'?'models-v23/armor.bin':name==='expedition-skins.webp'||expeditionKeys.includes(name.replace(/\.bin$/,''))?prefix+name:name
export const modelURL=name=>'/'+modelPath(name)+'?r=21'
export const queenHeight=110*.3048
export const modelStatus=()=>({loaded:keys.filter((_,id)=>!!models[id]),missing:keys.filter((_,id)=>!models[id])})
export const modelBuffers=()=>Object.fromEntries(keys.flatMap((key,id)=>models[id]?[[modelPath(key+'.bin'),models[id].frames.buffer]]:[]))
async function download(name,attempt){
 const controller=new AbortController()
 const deadline=setTimeout(()=>controller.abort(),25000)
 try{
   const response=await fetch('/'+name+'?r=21',{credentials:'same-origin',cache:attempt?'reload':'default',signal:controller.signal})
   if(!response.ok)throw Error('HTTP '+response.status)
   if(response.headers.get('content-type')?.includes('text/html'))throw Error('Expected model data, received a page')
   return await response.arrayBuffer()
 }finally{clearTimeout(deadline)}
}
function decode(b,name){
 if(ArrayBuffer.isView(b))b=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
 if(!(b instanceof ArrayBuffer)||b.byteLength<16)throw Error('Invalid model '+name)
 const [n,size,count,low]=new Uint32Array(b,0,4)
 const offset=16+n*8
 const end=offset+(size+low)*4+n*3*count*2
 if(!n||n>100000||!size||size%3||!low||low%3||low>size||size>1000000||!count||count>128||(name.includes('models-v23/armor.bin')?end>=b.byteLength:end!==b.byteLength))throw Error('Invalid model layout '+name)
 const uv=new Float32Array(b,16,2*n),indices=new Uint32Array(b,offset,size)
 const reduced=new Uint32Array(b,offset+size*4,low)
 if(!uv.every(Number.isFinite)||!indices.every(i=>i<n)||!reduced.every(i=>i<n))throw Error('Corrupted geometry '+name)
 const frames=new Int16Array(b,offset+(low+size)*4,n*3*count)
 let rig=null
 if(name.includes('models-v23/armor.bin')){
   const header=new DataView(b,end,8)
   if(header.getUint32(0,true)!==0x52494731||header.getUint32(4,true)!==15||b.byteLength!==end+8+15*12+n*8)throw Error('Invalid armor rig')
   const points=new Float32Array(b.slice(end+8,end+8+180)),weights=new Uint8Array(b,end+188,n*8)
   if(!points.every(Number.isFinite)||!weights.every((w,i)=>i%8>=4||w<15))throw Error('Invalid armor joint')
   rig=initArmorRig(points,weights)
 }
 return {uv,indices,reduced,count,frames,rig,xyz:new Float32Array(n*3)}
}
// A failed request must not poison the whole catalogue. Share requests only
// while in flight; retry bad responses and retain all successfully loaded meshes.
export async function loadSkins(read=download){
 await Promise.all(keys.map((key,id)=>{
   if(models[id])return
   if(pending.has(id))return pending.get(id)
   const name=modelPath(key+'.bin')
   const task=(async()=>{
     let last
     for(let attempt=0;attempt<3;attempt++)try{
       models[id]=decode(await read(name,attempt),name)
       return
     }catch(error){
       last=error
       if(read===download&&attempt<2)await new Promise(resolve=>setTimeout(resolve,180*(attempt+1)))
     }
     console.warn('Model unavailable: '+key,last)
   })().finally(()=>pending.delete(id))
   pending.set(id,task)
   return task
 }))
 return modelStatus()
}
function emit(out,start,id,x,y,z,yaw,lean,height,cycle,flash=0,lod=false,blend=1,weight=0,twist=0,material=29+id,color=[1,1,1],walk=0,actor=null){
 const {uv,indices,reduced,count,frames,xyz}=models[id]
 const tick=(cycle-Math.floor(cycle))*count,frame=Math.floor(tick),t=tick-frame
 const a=xyz.length*frame,b=xyz.length*((frame+1)%count),k=height/26000
 const p=(1-t)*k*blend,q=t*k*blend,rest=k*(1-blend),c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(lean),S=Math.sin(lean)
 const turnX=Math.cos(twist)-1,turnZ=Math.sin(twist)
 if(actor&&models[id].rig)poseArmor(models[id],actor)
 else for(let i=0;i<xyz.length;i+=3){
   const u=frames[a+i]*p+frames[b+i]*q+frames[i]*rest
   const v=frames[a+i+1]*p+frames[b+i+1]*q+frames[i+1]*rest
   const w=frames[a+i+2]*p+frames[b+i+2]*q+frames[i+2]*rest
   const low=twist?Math.max(0,Math.min(1,(1.19-v)*2.6)):0
   const gait=walk*Math.max(0,1-v/Math.max(.001,height*.53))*Math.sign(u)*Math.sin(cycle*6.283185)
   const lateral=u+low*(turnX*u-turnZ*w)
   const depth=w+low*(turnZ*u+turnX*w)+gait*.20
   const h=v*S+depth*C
   const sway=weight*Math.min(1,v*.86)
   xyz[i]=x+c*(lateral+sway)+s*h;xyz[i+1]=y+v*C-depth*S+Math.max(0,gait)*.11;xyz[i+2]=z-s*(lateral+sway)+c*h
 }
 const order=lod?reduced:indices
 let j=start*9
 for(let i=0;i<order.length;i++){
   const v=order[i],f=v*3
   out[j++]=xyz[f];out[j++]=xyz[f+1];out[j++]=xyz[f+2]
   out[j++]=uv[2*v];out[j++]=uv[2*v+1]
   out[j++]=color[0]+flash*1.8;out[j++]=color[1]-flash*.44;out[j++]=color[2]-flash*.55
   out[j++]=material
 }
 return order.length
}
export function mech(out,a){
 if(!a)return 0
 const {pos:[x,y,z],heading,phase,stride,swim,time,armed}=a
 const tilt=-swim*(1.1+.17*stride)-.055*stride
 const h=1.62*Math.cos(tilt),offset=-1.28*Math.sin(tilt)
 if(armed){
   const mount=new Matrix4().makeRotationY(-heading).setPosition(x,y,z)
   a.rifleFrame=mount.multiply(new Matrix4().makeTranslation(.59,-.24,-.24)).multiply(new Matrix4().makeRotationX(a.aim+.06*a.recoil))
 }
 // The continuous middle steps match across the loop boundary.
 const f=phase/(Math.PI*2),tick=4+7*(f-Math.floor(f))
 const power=Math.min(1,stride*1.42)*(1-.68*(a.jump||0))
 const bob=power*.024*(1-Math.cos(phase*2))
 if(models[2]&&(!a.mars||a.armor||!models[0]))return emit(out,0,2,x-offset*Math.sin(heading),y-h+bob,z+offset*Math.cos(heading),Math.PI-heading,tilt,2.03,f,0,false,0,0,0,31,[1,1,1],power,a)
 if(!models[0])return 0
 return emit(out,0,0,x-offset*Math.sin(heading),y-h+bob+.008*Math.sin(time*2.2),z+offset*Math.cos(heading),-heading,tilt,2.19,tick/18,0,false,power,.039*power*Math.cos(phase),a.twist||0)
}
export function expeditionModel(out,start,key,x,y,z,yaw,lean,size,cycle,lod=false,blend=1,tint=[1,1,1],stride=0){
 const id=expeditionKeys.indexOf(key)+2
 if(id<2||!models[id])return 0
 const material=key==='armor'?31:key==='crow'?34:key==='robot'?35:key==='whale'?33:32
 const sizeOf=(lod?models[id].reduced:models[id].indices).length
 if((start+sizeOf)*9>out.length)return 0
 return emit(out,start,id,x,y,z,yaw,lean,size,cycle,0,lod,blend,0,0,material,tint,stride)
}
export const expeditionReady=()=>models.slice(2).some(Boolean)
export function queen(out,start,x,y,z,turn,t,age,flash,alarm,dist,b,rage){
 if(!models[1])return 0
 const fall=Math.min(1,age*.78),wind=b?.wind||0,slam=b?.slam||0
 const moving=Math.min(1,(b?.speed||0)/5)
 const idle=3.1*(1-Math.cos(t*.93))
 const walk=14+2*((b?.pace||0)/12%1)
 const lean=.071*flash+wind*.14-slam*.57-1.53*fall*fall
 const n=emit(out,start,1,x,y-Math.max(0,age-.86)*14,z,turn,
    lean,queenHeight,(idle*(1-moving)+walk*moving)/32,flash,dist>62)
 return n+carapace(out,start+n,models[1].xyz,turn,t,wind,rage)
}
