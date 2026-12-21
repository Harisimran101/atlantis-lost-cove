import {farSide} from './asterra.js'
import {getAsterra} from './asterraWorld.js'
import {loadSkins,modelBuffers,modelURL} from './imported.js'
import {occupied} from './habitats.js'
import {getInner} from './underlands.js'
import {getMars} from './mars.js'
import {report,softwareScale} from './performance'
import {requestLevels} from './lod'
import {setCloudShape} from "./cumulus.js"
import {precipitation} from './particles'
import {maps as assets,capture} from './atmosphere'
import React,{useEffect,useRef} from 'react'
import {getWorld} from './world'
import {step} from './navigation'
import {prepare} from './raster'
import {pixels} from './shadow'
import {fishAt,gullAt} from './fauna'

async function readTexture(name,rig){
 const n=name.endsWith('skins')?2048:1024
 let error
 for(let attempt=0;attempt<3;attempt++)try{
   const img=new Image()
   const url=name.endsWith('skins')?modelURL(name+'.webp'):'/'+name+'.webp'
   img.src=url+(attempt?(url.includes('?')?'&':'?')+'retry='+attempt:'')
   await img.decode()
   return pixels(img,n,n)
 }catch(e){error=e}
 if(!name.endsWith('skins'))throw error
 // Opaque neutral texture keeps missing skin downloads from hiding models.
 rig.onModelTextureError?.(name)
 const fallback=new Uint8Array(n*n*4)
 new Uint32Array(fallback.buffer).fill(0xffa4aaa8)
 return fallback
}
function fauna(ctx,t,pose,w,h,depth,night){
 const [x,y,z,yaw,pitch,fov]=pose
 const {cos,sin,tan}=Math,cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw),L=.5*h/tan(fov/2)
 function project([px,py,pz,r,len=.87]){
   let xx=px-x,yy=py-y,zz=pz-z
   let d=xx*sy-zz*cy,dist=cp*d+sp*yy
   if(dist<.35)return
   let a=w*.5+L*(cy*xx+sy*zz)/dist,b=h*.5-L*(cp*yy-sp*d)/dist
   if(a<0||b<0||a>w||b>h||depth[(a|0)+(b|0)*w]>1/dist)return
   return [a,b,L*len/dist,r+yaw,dist]
 }
 if(y>-.1){
   for(let i=0;i<6;i++){
     const p=project(gullAt(i,t))
     if(!p)continue
     const [a,b,s]=p
     ctx.save();ctx.translate(a,b);ctx.scale(s,s)
     const f=.16*sin(t*4+i)*(.56+.43*sin(t*.69))
     ctx.fillStyle='#293339bf';ctx.beginPath();ctx.moveTo(-.56,-f)
     ctx.quadraticCurveTo(-.28,-.22-f,0,-.04);ctx.quadraticCurveTo(.28,-.22-f,.56,-f)
     ctx.quadraticCurveTo(.28,-.13-f,0,.05);ctx.quadraticCurveTo(-.28,-.13-f,-.56,-f)
     ctx.fill();ctx.restore()
   }
 }
 for(let i=0;i<48;i++){
   const p=project(fishAt(i,t));if(!p)continue
   const [a,b,s,rot,d]=p
   if(d>18)continue
   ctx.save()
   ctx.translate(a,b);ctx.scale(s*(.26+.74*Math.abs(cos(rot)))*Math.sign(cos(rot)),s)
   ctx.globalAlpha=(y<0?.81:.44)*(1-d/19)*(night?.54:1)
   const f=.48+.074*sin(t*7+i)
   ctx.fillStyle='#c5922e';ctx.beginPath();ctx.moveTo(-.2,0);ctx.lineTo(-f,-.16);ctx.lineTo(-f+.05,0);ctx.lineTo(-f,.16);ctx.fill()
   const gradient=ctx.createLinearGradient(0,-.17,0,.17)
   gradient.addColorStop(0,'#1e393f');gradient.addColorStop(.53,i%3?'#efb21a':'#16cbef');gradient.addColorStop(1,'#d3ebcc')
   ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(-.31,0);ctx.bezierCurveTo(.07,-.27,.32,-.23,.48,0);ctx.bezierCurveTo(.29,.24,.06,.22,-.31,0);ctx.fill()
   ctx.clip();ctx.fillStyle='#062831'
   if(i%3)for(let j=0;j<3;j++)ctx.fillRect(-.1+j*.164,-.19,.058,.38)
   if(s>22){
     ctx.strokeStyle=night?'#cdfcfe3b':'#fcffff57';ctx.lineWidth=.011;ctx.beginPath()
     for(let j=-2;j<=2;j++)for(let k=-4;k<=3;k++){
       const x=k*.064+.032*(j&1),y=j*.052
       ctx.moveTo(x,y-.025);ctx.quadraticCurveTo(x-.046,y,x,y+.025)
     }
     ctx.stroke()
   }
   ctx.beginPath();ctx.arc(.34,-.04,.025,0,6.28);ctx.fill()
   ctx.restore()
 }
}
export default function SoftwareScene({id,rig,ready}){
 const ref=useRef()
 useEffect(()=>{
   let raf,active=true,prev=-1,lastId=-1,worker,render,busy=false,job,display,roof
   let outerActive=false,baseSolids=null;let before='',stableSince=-Infinity,lastRain=-1,recycle,retired
   const adapt=softwareScale()
   const canvas=ref.current,ctx=canvas.getContext('2d',{alpha:false})
   const load=async()=>{
     const [light,wasm,maps,shape]=await Promise.all([fetch('/irradiance.bin').then(r=>r.arrayBuffer()),fetch('/cove.wasm').then(r=>r.arrayBuffer()),Promise.all(assets.map(name=>readTexture(name,rig))),fetch('/cloud-shape.bin').then(r=>r.arrayBuffer())])
     if(!active)return
     function paint({pixels,depth,stats,marsSolids,innerSolids}){
       if(innerSolids)rig.innerSolids=innerSolids
       if(marsSolids)rig.marsSolids=marsSolids
       busy=false
       if(!active||!job||job.id!==rig.id||job.point!==rig.point)return
       const {w,h,pose,time,settings,photo}=job
       if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
       ctx.putImageData(new ImageData(pixels,w,h),0,0)
       if(worker){recycle=pixels;retired=display?.depth}
       display={w,h,pose,depth,point:job.point}
       const now=performance.now()
       if(!photo&&!rig.flight&&!document.hidden)adapt.sample(settings,now-job.start)
       report(rig,w,h,stats,'CPU')
       lastRain=now
       if(rig.flight?.u>=.18||rig.cave||rig.inner||rig.mars){if(rig.mist)rig.mist.hidden=true}
       else precipitation(rig,pose,depth,w,h,roof)
       if(rig.flight&&!rig.flight.out&&job.sequence===rig.flight.sequence)rig.flight.ready=true
       rig.surfaceReady?.(job.point)
       if(photo)capture(canvas,rig)
       if(lastId!==rig.id){lastId=rig.id;ready(lastId)}
     }
     async function local(){
       worker?.terminate()
       worker=null
       before='';busy=false;render=null
       requestLevels(rig.inner?'inner':rig.mars?'mars':rig.deep)
       setCloudShape(shape)
       await loadSkins()
       const app=await prepare(wasm,maps,light)
       roof=app.roof;rig.solids=baseSolids=getWorld().solids
       render=({w,h,pose,time,settings,hit,actor})=>{
         if(pose[1]<800)requestLevels(pose[0]>450?'inner':pose[1]>350?'mars':pose[1]<-3000)
         if(pose[0]>450)rig.innerSolids=getInner().solids
         if(pose[1]>350&&pose[1]<800)rig.marsSolids=getMars().solids
         paint({pixels:app.draw(w,h,pose,time,settings,hit,actor),depth:app.depth,stats:app.stats})
       }
     }
     try{
       worker=new Worker(new URL('./scene.worker.js',import.meta.url),{type:'module'})
       worker.onmessage=({data})=>{
         if(data.solids){
           baseSolids=data.solids;rig.solids=outerActive?getAsterra().solids:baseSolids;roof=data.roof
           render=task=>{
             const buffers=[]
             if(recycle)buffers.push(recycle.buffer)
             if(retired)buffers.push(retired.buffer)
             worker.postMessage({...task,pixels:recycle,depth:retired},buffers)
             recycle=retired=undefined
           }
         }else paint(data)
       }
       worker.onerror=()=>{if(active)local()}
       worker.postMessage({wasm,light,maps,shape,modelBuffers:modelBuffers(),deep:rig.inner?'inner':rig.mars?"mars":rig.deep})
     }catch{await local()}
     function run(now){
       if(!active)return
       raf=requestAnimationFrame(run)
       if(!render||rig.flight?.still||rig.reading||document.hidden){prev=-1;return}
       const w=canvas.clientWidth,h=canvas.clientHeight,dt=prev<0?0:(now-prev)*.001
       if(!w||!h)return
       prev=now
       const outerNow=!rig.mars&&!rig.inner&&!rig.cave&&!rig.deep&&farSide(rig.pos[2])
       if(outerNow!==outerActive){outerActive=outerNow;rig.solids=outerNow?getAsterra().solids:baseSolids||getWorld().solids}
       const pose=step(rig,dt,w,h)
       if(!rig.flight&&!rig.third&&!rig.viewChange&&!rig.driving){
         pose[1]=rig.pos[1]
         if(!rig.under&&rig.swimming&&Math.hypot(...rig.vel)<.24)pose[1]=.43
       }
       // Use the depth of the last completed frame until the next arrives.
       if(busy||rig.deep){
         if(!rig.mars&&!rig.cave&&display?.point===rig.point&&now-lastRain>28&&!rig.flight&&!rig.settings.paused&&(rig.under||!rig.inner&&(rig.settings.weather===2||rig.settings.polar))){
           const {pose:p,depth,w:W,h:H}=display
           precipitation(rig,p,depth,W,H,roof);lastRain=now
         }
         if(busy)return
       }
       const turn=display&&display.point===rig.point&&Math.abs(display.pose[3]-pose[3])+Math.abs(display.pose[4]-pose[4])>.012
       // Promote to full detail for still views. Keep the lighter traversal
       // mesh while a pack is attacking, even when the player stands still.
       const fight=rig.mars&&!rig.cave&&rig.settings.adaptive&&!rig.settings.paused&&
         (rig.hunt.boss.active||rig.hunt.threats>0||rig.hunt.alarm>.36||rig.time-rig.hunt.fired<2)
       const moving=!!rig.flight||!!turn||Math.hypot(...rig.vel)>.14||Math.abs(rig.yaw-rig.wantYaw)+Math.abs(rig.pitch-rig.wantPitch)>.004
       if(moving)stableSince=now
       const travel=!rig.takePhoto&&(fight||moving||now-stableSince<280)
       const q=rig.takePhoto?2:rig.settings.quality
       const [rw,rh]=rig.flight?[412,275]:fight&&!moving&&!rig.takePhoto?[[556,360],[838,570],[1140,748]][q]:travel?[[410,278],[548,353],[750,480]][q]:[[860,582],[1240,868],[1496,994]][q]
       const factor=rig.takePhoto||rig.settings.paused||rig.flight?1:adapt.scale(rig.settings,travel)
       const scale=Math.min(q===2?2:1.3,rw/w,rh/h)*factor
       const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*scale))
       // A stationary wreck frame has no animated surface or wildlife.
       // Keep drawing suspended particles against its cached depth map.
       const still=(rig.cave||rig.deep||rig.mars&&!rig.hunt.boss.active&&!rig.hunt.missile&&rig.time>rig.hunt.fxUntil&&!rig.hunt.armed&&!occupied(rig.pos[0],rig.pos[2])&&rig.point!==rig.returnIndex&&Math.hypot(rig.pos[0],rig.pos[2]-12)>18)&&!rig.third&&!travel
       const key=[rig.hunt.armed,rig.hunt.scoped,rig.point,W,H,travel,rig.third,rig.actor?.phase,...pose.map(a=>a.toFixed(4)),still?0:rig.time,...Object.values(rig.settings)].join()
       if(!rig.flight&&!rig.surfaceReady&&!rig.takePhoto&&!(now<rig.lightingUntil)&&before===key&&lastId===rig.id){
         if(still&&rig.monitor&&!rig.settings.paused&&!rig.meterState?.cached){
           rig.meterState={cached:true,start:now,last:now,frames:0}
           rig.monitor.textContent='CPU  ·  Cached view  ·  '+W+' × '+H
         }
         return
       }
       before=rig.takePhoto?'':key
       const settings={...rig.settings,point:rig.point,inFlight:!!rig.flight,blur:rig.motion,reduce:rig.reduced,hunt:rig.hunt,car:rig.car,moving:travel,photo:!!rig.takePhoto}
       job={start:performance.now(),sequence:rig.flight?.sequence,actor:rig.actor,w:W,h:H,pose,settings,time:rig.time,hit:rig.impact,id:rig.id,point:rig.point,photo:!!rig.takePhoto}
       busy=true;render(job)
     }
     if(active)raf=requestAnimationFrame(run)
   }
   load()
   return ()=>{active=false;worker?.terminate();cancelAnimationFrame(raf)}
 },[rig,ready])
 return <canvas ref={ref} style={{width:'100%',height:'100%'}}/>
}
