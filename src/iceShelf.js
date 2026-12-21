// A scalloped tidewater front, wind-packed snow lips and drift ice.
// Separate seed so the coastline and all other discoveries stay fixed.
export function iceShelf(tri,stop,floor){
 const {cos,sin,PI,max,abs,hypot}=Math
 let seed=43097
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const ice=[.62,1.08,1.52],firn=[1.19,1.31,1.38],blue=[.31,.91,1.61]
 const quad=(a,b,c,d,t)=>{tri(a,b,c,2,t);tri(a,c,d,2,t)}
 function berg(x,z,r,h,aspect,n,tilt,low=false){
   const foot=low?-.42:-2.7,offset=rand()*6.28
   const edges=Array.from({length:n},(_,i)=>{
     const a=2*PI*(i+.22*(rand()-.5))/n+offset
     const radius=r*(.8+.29*rand())
     return [radius*cos(a),radius*sin(a)*aspect,h*(.74+.29*rand()),rand()]
   })
   const loop=(level,width,lip=0)=>edges.map(([dx,dz,top,q])=>{
     const w=width+.09*(q-.5)
     return [x+dx*w+tilt*level,level<0?foot:top*level+lip,z+dz*w]
   })
   let prev=loop(-1,1.06)
   for(const [points,c] of [...(low?[]:[[loop(.14,1),blue]]),[loop(.94,.93),ice],[loop(1,.97),firn],[loop(1.03,.78,.033),firn]]){
     for(let i=0;i<n;i++){
       const j=(i+1)%n
       quad(prev[i],prev[j],points[j],points[i],c)
     }
     prev=points
   }
   for(let i=0;i<n;i++)tri(prev[i],prev[(i+1)%n],[x+tilt,h*1.08+.043,z],1,firn)
   if(!low)stop(x,z,r*.86,foot,h+.12)
 }
 // Ridge visible through the arch. Each cross-section is cut into terraces.
 for(let i=0;i<53;i++){
   const x=-67+3.1*i,z=157+6*cos(i*.29)+rand()*4
   const r=2.6+rand()*2,h=4+rand()*6+9*(.5+.5*cos(i*.51))**3+6*(.5+.5*sin(i*.22))
   berg(x,z,r,h,1.06,8,rand()*2-1)
 }
 for(const s of [-1,1]){
   for(let i=0;i<22;i++){
     const x=12+s*(6.1+rand()*1.94),z=187+i*.89
     berg(x,z,.66+rand(),1.4+rand()*4.65,1.1,6,s*(rand()*.92))
   }
   for(let i=0;i<9;i++){
     const x=12+s*(23+i*6.6),z=222+8*sin(i*.72)
     if(floor(x,z)<-.4)berg(x,z,3+rand()*3,4+rand()*11,.92,8,rand()-1)
   }
 }
 for(let i=0;i<306;i++){
   const x=i<91?12+(rand()-.5)*23:(rand()-.5)*368,z=i<91?182+rand()*36:165+rand()*87
   const r=i<91?.095+rand()**2*.71:.29+rand()**3*2.63
   if(abs(x-12)<3.3+r&&z>189&&z<215||hypot(x-12,z-199)<5.6||floor(x,z)>-.42)continue
   berg(x,z,r,.037+.133*r,.46+rand()*.49,5,0,true)
 }
}
