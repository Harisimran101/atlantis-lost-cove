// Sample completed frames, ignoring tab switches and map transitions.
export function report(rig,width,height,stats,mode){
 const now=performance.now()
 const m=rig.meterState??={start:now,last:now,frames:0}
 if(m.cached||now-m.last>1500||rig.flight){m.cached=false;m.start=now;m.frames=0}
 m.last=now
 if(!rig.flight&&m.start!==now)m.frames++
 const elapsed=now-m.start
 if(elapsed>=700){
   const fps=m.frames*1000/elapsed
   m.label=mode+'  ·  '+fps.toFixed(fps<10?1:0)+' FPS  ·  '+width+' × '+height
   m.start=now;m.frames=0
 }
 if(rig.monitor){
   const label=rig.settings.paused?'Motion paused':(m.label||'Measuring frame rate…')
   if(rig.monitor.textContent!==label)rig.monitor.textContent=label
 }
 if(rig.info){
   const label=stats.triangles===0?'Cached geometry':Math.round(stats.triangles/1000)+'k triangles'+(stats.mirror?'  ·  '+Math.round(stats.mirror/1000)+'k reflected':'')
   if(rig.info.textContent!==label)rig.info.textContent=label
 }
}

// Quantized scales and a longer recovery window prevent repeated FBO reallocations.
export function governor(){
 let quality=-1,tier=0,sum=0,n=0,headroom=0
 return (q,automatic,dt,freeze)=>{
   const reset=()=>{n=0;sum=0;headroom=0}
   if(!automatic||quality!==q){tier=0;quality=q;reset()}
   if(freeze||!automatic||dt>1.5){reset();return tier}
   sum+=Math.min(.14,dt);n++
   if(sum>.65&&n>=8){
     const mean=sum/n
     if(mean>.028){tier=Math.min(3,tier+(mean>.06?2:1));headroom=0}
     else if(mean<.0195&&++headroom>=4){tier=Math.max(0,tier-1);headroom=0}
     else if(mean>=.0195)headroom=0
     n=0;sum=0
   }
   return tier
 }
}
export function pixelRatio(w,h,q,tier,device){
 const limit=Math.sqrt([880000,1690000,3660000][q]/(w*h))
 const cap=Math.min(device,[.84,1.25,1.85][q],limit)
 return Math.max(.22,cap*[1,.83,.68,.54][tier])
}

// Static frames have a higher detail floor and a separate timing history.
// Ignore the first frame after a resize, a scene change or a long interruption.
export function softwareScale(){
 let key='',wasMoving,levels=[0,0],sum=0,n=0
 return {
   scale({quality,adaptive},moving){
     const preset=quality+':'+adaptive
     if(key!==preset){key=preset;levels=[0,0];wasMoving=undefined}
     return moving?(quality===0?[1,.92,.84,.78]:[1,.84,.74,.67])[levels[1]]:[1,.89,.78,.73][levels[0]]
   },
   sample({adaptive,paused,moving},ms){
     if(!adaptive||paused||ms>900||wasMoving!==moving){
       wasMoving=moving;n=sum=0;return
     }
     const i=+moving
     sum+=ms
     if(++n<(moving?4:6))return
     const mean=sum/n,target=moving?45:95
     if(mean>target*1.15)levels[i]=Math.min(3,levels[i]+(mean>2.1*target?2:1))
     else if(mean<target*.58)levels[i]=Math.max(0,levels[i]-1)
     n=sum=0
   }
 }
}
