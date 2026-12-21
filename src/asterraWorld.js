import * as T from 'three'
import {ground,clamp,unit,cross,sub,dot,sun,mix} from './world.js'
import {coldness,asterraSites} from './meridian.js'
const {sin,cos,hypot,min,max,PI}=Math
let saved
export const getAsterra=()=>saved??=build()
function build(){
 const vertices=[],solids=[],footprints=[],cells=new Map()
 let seed=976225
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const range=(a,b)=>a+(b-a)*random()
 const stone=[.76,.83,.76],gold=[1.23,.86,.36],dark=[.36,.43,.48],ice=[.82,1.16,1.46],green=[.39,.75,.43],glow=[.34,1.33,1.39]
 const light=(c,n)=>c.map(v=>v*(.52+.53*max(0,dot(n,sun))+.13*n[1]))
 function tri(a,b,c,mat,tint,uv=[[0,0],[1,0],[1,1]]){
   const idx=vertices.length/9
   let n=unit(cross(sub(b,a),sub(c,a)));if(mat===0&&n[1]<0)n=n.map(v=>-v)
   const color=typeof tint[0]==='number'?[light(tint,n),light(tint,n),light(tint,n)]:tint
   for(let i=0;i<3;i++)vertices.push(...[a,b,c][i],...uv[i],...color[i],mat)
   const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3
   const size=mat===0?22:12,key=[Math.floor(x/size),Math.floor(y/size),Math.floor(z/size),mat].join(',')
   let cell=cells.get(key)
   if(!cell)cells.set(key,cell={indices:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],layer:mat})
   cell.indices.push(idx,idx+1,idx+2)
   ;[a,b,c].forEach(p=>p.forEach((v,k)=>{cell.lo[k]=min(cell.lo[k],v);cell.hi[k]=max(cell.hi[k],v)}))
 }
 function quad(a,b,c,d,mat,tint,u=1,v=1){
   tri(a,b,c,mat,tint,[[0,0],[u,0],[u,v]]);tri(a,c,d,mat,tint,[[0,0],[u,v],[0,v]])
 }
 const block=(x,y,z,w,h,d,tint=stone,mat=1,solid=true)=>{
   const row=yy=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2,y+yy*h/2,z+b*d/2]),a=row(-1),b=row(1)
   quad(...b,mat,tint,w/2,d/2);quad(...a,mat,tint,w/2,d/2)
   for(let k=0;k<4;k++){const j=(k+1)%4;quad(a[k],a[j],b[j],b[k],mat,tint,(k%2?d:w)/2,h/2)}
   if(solid)solids.push({x,z,y:y+h/2,base:y-h/2,w:w/2,d:d/2,c:1,s:0})
 }
 function tube(x,y,z,r,h,R,tint,mat=2,n=9,lean=0){
   const rings=[0,.22,.61,1].map((v,k)=>Array.from({length:n},(_,i)=>{
     const a=i*2*PI/n,rad=(r+(R-r)*v)*(1+.11*sin(i*3.3+k*1.4))
     return [x+cos(a)*rad+lean*v,y+h*v,z+sin(a)*rad]
   }))
   for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++)quad(rings[k-1][i],rings[k-1][(i+1)%n],rings[k][(i+1)%n],rings[k][i],mat,tint,1/n,h/3)
   for(let i=0;i<n;i++)tri(rings[3][i],rings[3][(i+1)%n],[x+lean,y+h,z],mat,tint)
 }
 function terrain(x,z){
   const y=ground(x,z),cold=coldness(x,z)
   const dx=(ground(x+.2,z)-ground(x-.2,z))/.4,dz=(ground(x,z+.2)-ground(x,z-.2))/.4
   const slope=hypot(dx,dz),grass=clamp(y/5)*clamp(1.1-slope*.7)
   const color=mix(mix([.97,.91,.73],[.45,.66,.37],grass),ice,cold*clamp(y+1))
   const n=unit([-dx,1,-dz]),shade=light(color,n).map(v=>v*(.94+.06*cos(.43*x+.65*z)))
   return {p:[x,y,z],uv:[x/5.8,z/5.8],c:shade}
 }
 const xs=Array.from({length:211},(_,i)=>-315+i*3),zs=Array.from({length:191},(_,i)=>190+i*3)
 let prev
 for(const z of zs){
   const row=xs.map(x=>terrain(x,z))
   if(prev)for(let i=1;i<row.length;i++){
     const a=prev[i-1],b=prev[i],c=row[i],d=row[i-1]
     for(const v of [[a,d,c],[a,c,b]])tri(...v.map(q=>q.p),0,v.map(q=>q.c),v.map(q=>q.uv))
   }
   prev=row
 }
 const terrainEnd=vertices.length/9,shadowStart=terrainEnd
 function pillar(x,z,h,r=.65,tint=stone){
   const y=ground(x,z)
   block(x,y+.16,z,r*2.9,.62,r*2.9,tint)
   tube(x,y+.42,z,r,h,r*.76,tint,1,10)
   block(x,y+h+.49,z,r*2.3,.43,r*2.3,tint);block(x,y+h+.77,z,r*2.7,.16,r*2.7,gold,9,false)
   solids.push({x,z,r:r*1.1,y:y+h+.8,base:y});footprints.push([x,z,r*1.7,r*1.7])
 }
 function ring(x,y,z,R,r,tint,flat=false,n=56){
   const point=(a,s,k)=>[x+cos(a)*s,y+(flat?k:sin(a)*s),z+(flat?sin(a)*s:k)]
   for(let i=0;i<n;i++){
     const a=i*2*PI/n,b=(i+1)*2*PI/n
     quad(point(a,R,0),point(b,R,0),point(b,R+r,0),point(a,R+r,0),8,tint)
     quad(point(a,R+r,0),point(b,R+r,0),point(b,R+r,.34),point(a,R+r,.34),1,tint)
   }
 }
 function tablet(x,z,idx){
   const y=ground(x,z),g=[.21,1.16,1.20]
   block(x,y+.25,z,2.9,.5,1.8,dark);block(x,y+1.63,z,2.22,2.7,.43,stone,1)
   for(let i=0;i<8;i++)for(let j=0;j<5;j++)if((i*11+j*7+idx)%6!==1)
     block(x+(j-2)*.31,y+.76+i*.21,z-.24,.18,.062,.035,i===6?gold:g,18,false)
   ring(x,y+2.48,z-.255,.25,.045,glow,false,28)
 }
 // A descent marked by weather-battered cairns.
 for(let i=0;i<13;i++)for(const s of [-1,1]){const z=313+i*5,x=12+9*sin((z-306)*.028)+s*4.5;const y=ground(x,z);tube(x,y,z,.8,1.5,.22,ice,2,7)}
 // Landmarks are on individually levelled terraces, not floating props.
 for(let i=1;i<asterraSites.length;i++){
   const {pos:[x,,z]}=asterraSites[i],y=ground(x,z+5)
   tablet(x,z+5,i)
   if(i===1){
     for(const s of [-1,1])pillar(x+s*5.2,z+13,9.4,1.3)
     block(x,y+10.2,z+13,13,1.25,2.2,stone);block(x,y+11.4,z+13,15,.55,2.7,gold,9,false)
     for(let j=0;j<5;j++)for(const s of [-1,1])pillar(x+s*7.6,z+22+j*5,range(3,5),.46)
   }else if(i===2){
     for(let j=0;j<7;j++){
       const a=j*2*PI/7,px=x+21*cos(a),pz=z+21*sin(a),h=range(9,16),b=ground(px,pz)
       for(let k=0;k<5;k++){const w=8-k*1.12;block(px,b+(k+.5)*h/5,pz,w,h/5,w,stone);if(k%2===0)block(px,b+(k+1)*h/5,pz,w+.5,.18,w+.5,gold,9,false)}
       tube(px,b+h,pz,2.1,4,.34,dark,2,8);footprints.push([px,pz,5,5])
     }
     for(const s of [-1,1])for(let k=0;k<6;k++)pillar(x+s*6,z+8+k*3.4,range(4,7),.48)
     block(x,y+7.6,z+26,15,1.2,4,stone)
   }else if(i===3){
     for(let j=0;j<16;j++){const a=j*PI/8,px=x+17*cos(a),pz=z+17*sin(a);pillar(px,pz,range(8,14),1,dark)}
     ring(x,y+7.8,z+19,6.1,.67,dark);ring(x,y+7.8,z+18.94,5.9,.12,glow);ring(x,y+.22,z+18,9,.4,gold,true)
   }else if(i===4){
     for(let k=0;k<12;k++){const a=k*PI/6;pillar(x+12*cos(a),z+12*sin(a),range(2,5),.43)}
   }else if(i===5){
     // A huge articulated fossil spine and paired curved rib cages.
     for(let j=0;j<10;j++){const pz=z+12+j*3.6,b=ground(x,pz);tube(x,b+.1,pz,1.7,1.6,.93,[.92,.82,.65],8,10)
       for(const s of [-1,1])for(let k=0;k<12;k++){
         const a=k*PI/12,beta=(k+1)*PI/12,r=5.7-j*.17
         const u=[x+s*r*sin(a),b+.62+r*(1-cos(a))*.87,pz],v=[x+s*r*sin(beta),b+.62+r*(1-cos(beta))*.87,pz]
         quad([u[0]-.23,u[1],u[2]-.25],[v[0]-.23,v[1],v[2]-.25],[v[0]+.23,v[1],v[2]+.25],[u[0]+.23,u[1],u[2]+.25],8,[.95,.85,.67])
       }
     }
   }else{
     for(let j=0;j<12;j++){const a=j*PI/6;pillar(x+14*cos(a),z+13+14*sin(a),range(6,10),.64)}
     ring(x,y+9,z+17,7,.56,gold);ring(x,y+9,z+16.9,5,.17,glow);ring(x,y+.1,z+17,11,.44,gold,true)
   }
 }
 // Temperate ancient forest and scattered natural basalt columns.
 for(let i=0;i<420;i++){
   const x=range(-206,205),z=range(400,680),y=ground(x,z)
   if(y<2||asterraSites.some(s=>hypot(x-s.pos[0],z-s.pos[2]-8)<25))continue
   const h=range(4,12)*(x>70&&z<520?1.7:1),r=h*.045
   tube(x,y-.2,z,r,h,r*.23,[.48,.37,.26],2,8,range(-.5,.5))
   for(let j=0;j<7;j++){
     const a=j*2.4,rad=h*range(.13,.28),b=y+h*(.7+j*.034)
     tube(x+rad*cos(a),b,z+rad*sin(a),rad*.72,h*.26,0,j%2?green:[.34,.57,.29],3,8)
   }
   solids.push({x,z,r,y:y+h,base:y-.2});footprints.push([x,z,r*3,r*3])
 }
 for(let i=0;i<260;i++){const x=range(-230,230),z=range(365,702),y=ground(x,z),r=range(.3,2.5);if(y<.5||asterraSites.some(s=>hypot(x-s.pos[0],z-s.pos[2]-7)<14))continue
   tube(x,y-.22,z,r,range(.6,3.2)*r,r*.55,dark,2,7);solids.push({x,z,r:r*.82,base:y-.3,y:y+r*.8})
 }
 const raw=new Float32Array(vertices),geometry=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(raw,9)
 for(const [name,n,k] of [['position',3,0],['uv',2,3],['albedo',3,5],['surface',1,8]])geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,k))
 geometry.computeBoundingSphere()
 const tree={count:raw.length/9,terrainEnd,cells:[...cells.values()].map(c=>{
   const sets=new Uint32Array(c.indices),mid=c.lo.map((v,i)=>(v+c.hi[i])*.5),half=c.lo.map((v,i)=>(c.hi[i]-v)*.5+.1)
   return {x:mid[0],y:mid[1],z:mid[2],hx:half[0],hy:half[1],hz:half[2],top:c.hi[1],base:c.lo[1],layer:c.layer,sets:[sets,sets,sets,sets]}
 })}
 return {outer:true,geometry,vertices:raw,solids,footprints,terrainEnd,shadowStart,tree}
}
