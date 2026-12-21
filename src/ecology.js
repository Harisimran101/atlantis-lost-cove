import {ground} from './world.js'
const {sin,cos,hypot,atan2,min,max}=Math
// Fixed migration routes continue when the player leaves the area.
const water=[
 // Clear-water reserve: all marine species pass within viewing distance.
 ['whale',-17,-46,6,3.5,-4.9,10,.078,.4],
 ['shark',-12,-41,3.2,3.6,-4.6,3.7,.135,1.8],
 ['alienfish',-18,-39,2.2,1.8,-4.9,1.5,.28,1.2],
 ...Array.from({length:7},(_,i)=>['bass',-20,-40,2.5,2.4,-5.2,.62,.23,i*.68]),
 ...Array.from({length:4},(_,i)=>['crab',-18+i*1.05,-40.5-i*.34,.5,.45,0,.54,.25,i*.68]),
 ['shark',-1,-23,7,4,-5,3.7,.116,1],
 ['shark',21,-49,8,9,-6.3,4.5,.082,2],
 ['shark',-48,8,12,10,-5.2,3.1,.08,3],
 ['whale',-14,-61,17,21,-4.8,11,.065,.4],
 ['whale',64,125,23,18,-5.4,16,.035,2],
 ['whale',-130,-44,25,18,-7.2,14,.044,4],
 ['alienfish',7,-29,4,3,-7.2,1.1,.27,1.8],
 ['alienfish',26,-54,5,4,-6.3,1.45,.21,3],
 ['alienfish',-29,-15,6,5,-5.7,.9,.21,5],
 ...Array.from({length:18},(_,i)=>['bass',[-3,4,7][i%3],[-17,-24,-9][i%3],4.3,2.1,-3.7,.48+(i%4)*.09,.20+(i%3)*.02,i*.43]),
 ...Array.from({length:9},(_,i)=>['crab',-6+i*.95,-13+i*.36,.67,.56,0,.41+(i%3)*.08,.31,i*1.1])
]
export function wildlife(t){
 const result=[]
 for(const [model,u,v,a,b,alt,size,rate,phase] of water){
   const k=t*rate+phase,x=u+a*sin(k),z=v+b*cos(k),floor=ground(x,z),y=model==='crab'?floor+.025:max(floor+size*.23,min(-size*.17-.25,alt+.25*sin(k*2)))
   if(model!=='crab'&&(floor>-size*.5-.4||y>-.2))continue
   if(model==='crab'&&floor>2)continue
   result.push({model,x,y,z,size,face:atan2(-a*cos(k),-b*sin(k)),cycle:t*(model==='whale'?.16:model==='shark'?.58:model==='crab'?.7:.6)+phase,bound:model==='whale'?size*.55:size*.6})
 }
 // The nearer flock flies above the lagoon rather than behind distant cliffs.
 for(let i=0;i<5;i++){
   const a=t*.17+i*.61,x=5+8*sin(a),z=-1+7*cos(a)
   result.push({model:'crow',x,y:max(ground(x,z)+2.6,4.0)+.45*sin(a*2),z,face:atan2(-8*cos(a),-7*sin(a)),size:.81,cycle:t*3.7+i*.31,bound:1})
 }
 for(let i=0;i<12;i++){
   const g=i%3,a=t*(.102+g*.014)+i*.24,x=-9+19*sin(a)+g*14,z=-9-17*cos(a)-g*5
   result.push({model:'crow',x,y:7.3+g*1.8+1.2*sin(a*2+i*.4),z,face:atan2(-19*cos(a),17*sin(a)),size:.79+i%4*.08,cycle:t*3.65+i*.31,bound:1})
 }
 for(let i=0;i<5;i++){
   const a=t*.079+i*.49,x=-183+15*sin(a),z=-70+13*cos(a)
   result.push({model:'crow',x,y:max(ground(x,z)+6,21)+sin(a*7),z,face:atan2(-cos(a),sin(a)),size:.88,cycle:t*3.4+i*.31,bound:1})
 }
 return result
}
// Conservative sphere test in camera coordinates before any skinning work.
export function animalVisible(a,p,aspect=1.65){
 const [x,y,z,h,pitch,fov]=p,dx=a.x-x,dy=a.y-y,dz=a.z-z,r=a.bound
 const d=dx*sin(h)-dz*cos(h),front=d*cos(pitch)+dy*sin(pitch)
 const dist=hypot(dx,dy,dz)
 const horizon=a.model==='whale'?108:a.model==='crow'?76:a.model==='shark'?49:24
 if(dist-r>horizon||front+r<.1)return false
 const s=Math.tan(fov*.5),v=front*s+r*1.4
 return Math.abs(dx*cos(h)+dz*sin(h))<v*aspect+r&&Math.abs(dy*cos(pitch)-d*sin(pitch))<v+r
}

