import {Matrix4} from 'three'
// Model-local coordinates are quantized relative to bind height. Interpolate
// indexed poses once per unique vertex, then stream into the shared batch.
const models=[]
let pending
export const queenHeight=110*.3048
export function loadSkins(read=async name=>{
 const response=await fetch('/'+name)
 if(!response.ok)throw Error('Missing '+name)
 return response.arrayBuffer()
}){
 return pending??=Promise.all(['mech','queen'].map(async(key,id)=>{
   let b=await read(key+'.bin')
   if(ArrayBuffer.isView(b))b=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
   const [n,size,count,low]=new Uint32Array(b,0,4)
   const offset=16+n*8
   const uv=new Float32Array(b,16,2*n),indices=new Uint32Array(b,offset,size)
   const reduced=new Uint32Array(b,offset+size*4,low)
   const frames=new Int16Array(b,offset+(low+size)*4,n*3*count)
   models[id]={uv,indices,reduced,count,frames,xyz:new Float32Array(n*3)}
 }))
}
function emit(out,start,id,x,y,z,yaw,lean,height,cycle,flash=0,lod=false){
 const {uv,indices,reduced,count,frames,xyz}=models[id]
 const tick=(cycle-Math.floor(cycle))*count,frame=Math.floor(tick),t=tick-frame
 const a=xyz.length*frame,b=xyz.length*((frame+1)%count),k=height/26000
 const p=(1-t)*k,q=t*k,c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(lean),S=Math.sin(lean)
 for(let i=0;i<xyz.length;i+=3){
   const u=frames[a+i]*p+frames[b+i]*q
   const v=frames[a+i+1]*p+frames[b+i+1]*q
   const w=frames[a+i+2]*p+frames[b+i+2]*q
   const h=v*S+w*C
   xyz[i]=x+c*u+s*h;xyz[i+1]=y+v*C-w*S;xyz[i+2]=z-s*u+c*h
 }
 const order=lod?reduced:indices
 let j=start*9
 for(let i=0;i<order.length;i++){
   const v=order[i],f=v*3
   out[j++]=xyz[f];out[j++]=xyz[f+1];out[j++]=xyz[f+2]
   out[j++]=uv[2*v];out[j++]=uv[2*v+1]
   out[j++]=1+flash*1.8;out[j++]=1-flash*.44;out[j++]=1-flash*.55
   out[j++]=29+id
 }
 return order.length
}
export function mech(out,a){
 if(!a||!models[0])return 0
 const {pos:[x,y,z],heading,phase,stride,swim,time,armed}=a
 const tilt=-swim*(1.1+.17*stride)-.055*stride
 const h=1.62*Math.cos(tilt),offset=-1.28*Math.sin(tilt)
 if(armed){
   const mount=new Matrix4().makeRotationY(-heading).setPosition(x,y,z)
   a.rifleFrame=mount.multiply(new Matrix4().makeTranslation(.59,-.24,-.24)).multiply(new Matrix4().makeRotationX(a.aim+.06*a.recoil))
 }
 return emit(out,0,0,x-offset*Math.sin(heading),y-h+.008*Math.sin(time*2.2),z+offset*Math.cos(heading),-heading,tilt,2.19,stride>.04?phase/(4*Math.PI):0)
}
export function queen(out,start,x,y,z,turn,t,age,flash,alarm,dist){
 if(!models[1])return 0
 const fall=Math.min(1,age*.78)
 return emit(out,start,1,x,y-Math.max(0,age-.86)*14,z,turn,
   -1.51*fall*fall+.064*flash-.04*alarm,queenHeight,t/15.541667,flash,dist>62)
}
