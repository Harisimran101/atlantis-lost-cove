import {marsFloor} from './mars.js'
const {hypot,min,max,abs,sqrt}=Math
// Swept against finite cylindrical cover, including caps. Compare entry
// times, not object order. The worker only needs to send the collision list.
export function sweep(r,start,end,pad=0){
 const [x,y,z]=start,dx=end[0]-x,dy=end[1]-y,dz=end[2]-z
 const A=dx*dx+dz*dz
 let first=1,result
 function cover(o,material){
   const R=o.r+pad,u=x-o.x,v=z-o.z
   if(abs(u)>R+abs(dx)||abs(v)>R+abs(dz))return
   const b=u*dx+v*dz,c=u*u+v*v-R*R,det=b*b-A*c
   if(det<0||A<1e-10&&c>0)return
   const s=sqrt(det),enter=A<1e-10?-Infinity:(-b-s)/A,exit=A<1e-10?Infinity:(-b+s)/A
   const top=o.y+pad,base=(o.base??-Infinity)-pad
   if(!dy&&(y>top||y<base))return
   const roof=dy?(top-y)/dy:Infinity,floor=dy?(base-y)/dy:-Infinity
   const h=min(roof,floor),k=max(0,h,enter)
   if(k>min(first,exit,max(roof,floor)))return
   first=k
   const point=[x+k*dx,y+k*dy,z+k*dz]
   const nx=point[0]-o.x,nz=point[2]-o.z,l=hypot(nx,nz)||1
   result={material,point,normal:k===h?[0,dy<0?1:-1,0]:[nx/l,0,nz/l]}
 }
 for(const o of r.marsSolids||[])cover(o,o.material||'rock')
 const car=r.car
 if(car&&abs(car.x-x)<3+abs(dx)&&abs(car.z-z)<3+abs(dz)){
   const base=marsFloor(car.x,car.z)
   cover({x:car.x,z:car.z,r:1.44,y:base+1.83,base:base-.1},'metal')
 }
 const steps=max(1,Math.ceil(hypot(dx,dz)*first/.34))
 const gap=f=>y+dy*f-pad-marsFloor(x+dx*f,z+dz*f)
 for(let i=1;i<=steps;i++){
   let hi=first*i/steps
   if(gap(hi)>0)continue
   let lo=first*(i-1)/steps
   for(let j=0;j<8;j++){const mid=(lo+hi)/2;if(gap(mid)>0)lo=mid;else hi=mid}
   const a=x+hi*dx,b=z+hi*dz
   const u=marsFloor(a-.15,b)-marsFloor(a+.15,b),v=marsFloor(a,b-.15)-marsFloor(a,b+.15),l=hypot(u,.3,v)
   return {point:[a,marsFloor(a,b),b],normal:[u/l,.3/l,v/l],material:l>.39?'rock':'sand'}
 }
 return result
}
export function impact(r,hit,heavy=false){
 const h=r.hunt,point=hit.point,material=hit.material||'shell'
 const distance=hypot(...point.map((x,i)=>x-r.pos[i]))
 const at=r.time+(heavy?0:min(.105,distance/810))
 h.impacts.push({point,normal:hit.normal||[0,1,0],material,at,heavy})
 if(h.impacts.length>20)h.impacts.shift()
 h.fxUntil=max(h.fxUntil,at+(heavy?3.42:1.32))
 const bearing=r.eye?.[3]??r.yaw??0
 const pan=((point[0]-r.pos[0])*Math.cos(bearing)+(point[2]-r.pos[2])*Math.sin(bearing))/max(1,distance)
 r.noise?.(heavy?'detonation':material,distance,pan,at-r.time)
}
export function burn(r,m,dt){
 const t=r.time-m.born
 const along=m.end.map((v,i)=>v-m.pos[i]),len=hypot(...along)
 // Soft launch, short boost then proportional terminal guidance.
 const speed=min(92,16+155*t)
 const step=min(len,speed*dt),f=step/max(len,.0001)
 const loft=min(1,len/18)*max(0,1-t/.34)
 const next=m.pos.map((v,i)=>v+along[i]*f+(i===1?loft*dt*12*(1-f):0))
 const delta=next.map((v,i)=>v-m.pos[i]),length=hypot(...delta)
 if(length>.0001)m.dir=delta.map(v=>v/length)
 const hit=sweep(r,m.pos,next,.095)
 const tip=hit?.point||next
 // Sample the path by distance so a slow frame cannot leave gaps.
 const count=Math.max(1,Math.ceil(length/.91))
 for(let j=1;j<=count;j++){
   r.hunt.wake.push({at:r.time-dt*(1-j/count),p:tip.map((v,i)=>m.pos[i]+(v-m.pos[i])*j/count)})
 }
 m.pos=tip
 if(hit)return hit
 if(step>=len||t>=3)return {point:tip,material:m.lock>=0?'shell':m.material||'air'}
}
