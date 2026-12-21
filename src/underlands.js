import {iceShelf} from './iceShelf.js'
import * as T from 'three'
import {innerFloor,underlands,reaches,lift,shaft,coldness} from './meridian.js'
const {abs,sin,cos,PI,hypot,max,min}=Math,tau=2*PI
const mul=(c,k)=>c.map(x=>x*k)
const gold=[1.62,1.11,.43],jade=[.23,.62,.56],salt=[1.12,1.26,1.36],basalt=[.4,.46,.51],aqua=[.27,1.26,1.36],amber=[1.54,.89,.28],ice=[.68,1.12,1.62]
const variants=[[.17,.79,.56],[.53,.88,.43],[.29,.71,.66],[.54,.42,.65]]
// Stitch the dense original shelf to four graded strips. The inner edge
// of each strip reuses every boundary vertex, including the short corners.
export function outskirts(xs,zs,vert,put){
 const xmin=xs[0],xmax=xs.at(-1),zmin=zs[0],zmax=zs.at(-1)
 const line=(lo,hi,n)=>Array.from({length:n+1},(_,i)=>lo+(hi-lo)*i/n)
 const left=line(-314,xmin,51),right=line(xmax,314,51)
 const cross=[...left.slice(0,-1),...line(xmin,xmax,80),...right.slice(1)]
 function strip(edges,inner,outer,side){
   const coord=(u,d)=>side?vert(d,u):vert(u,d)
   let row=inner.map(x=>coord(x,edges[0]))
   for(const d of edges.slice(1)){
     const next=outer.map(x=>coord(x,d))
     // Walk the two sorted edges in lockstep, including the first band
     // where the old fine coastline meets the new coarse sea floor.
     for(let i=0,j=0;i<row.length-1||j<next.length-1;){
       const a=row[i],b=next[j],k=side?2:0
       const c=j===next.length-1||i<row.length-1&&row[i+1][0][k]<next[j+1][0][k]?row[++i]:next[++j]
       for(const p of [a,b,c])put(...p,0)
     }
     row=next
   }
 }
 const across=line(zmin,zmax,67)
 strip([...left].reverse(),zs,across,true)
 strip(right,zs,across,true)
 const full=[...left.slice(0,-1),...xs,...right.slice(1)]
 strip(line(zmin,-304,45),full,cross,false)
 strip([...line(zmax,171,15),...line(171,227,28).slice(1),...line(227,306,19).slice(1)],full,cross,false)
}

export function landmarks(tri,solids,footprints,floor,inner){
 let state=inner?272881:14391
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const between=(a,b)=>a+rand()*(b-a)
 function face(a,b,c,d,tint,mat=2,u=1,v=1){
   tri(a,b,c,mat,tint,[0,0],[u,0],[u,v])
   tri(c,d,a,mat,tint,[u,v],[0,v],[0,0])
 }
 function stop(x,z,r,base,y){solids.push({x,z,r,base,y});footprints.push([x,z,r*1.33,r*1.28])}
 function block(x,y,z,w,h,d,c,m=1){
   const row=k=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w*.5,y+k*h*.5,z+j*d*.5])
   const a=row(-1),b=row(1)
   face(...a,c,m);face(...b,c,m)
   for(let i=0;i<4;i++){const j=(i+1)%4;face(a[i],a[j],b[j],b[i],c,m,(i%2?d:w)/3,h/3)}
 }
 // Geological columns, tapering tree trunks, tabular ice and broken spires.
 function taper(x,y,z,r,h,end,c,m=2,n=7,tilt=0,rough=.1){
   const phase=rand()*tau
   const ring=(rad,b)=>Array.from({length:n},(_,i)=>{
     const a=i*tau/n+phase,k=rad*(1+rough*(rand()-.5))
     return [x+cos(a)*k+b*tilt,y+h*(b+rough*(rand()-.5)*.42),z+sin(a)*k]
   })
   const a=ring(r,0),b=ring(end,1)
   for(let i=0;i<n;i++){
     const j=(i+1)%n
     face(a[i],a[j],b[j],b[i],mul(c,.78+.28*rand()),m,.24+.36*r,.36+.25*abs(h))
     if(end>.01)tri(b[i],b[j],[x+tilt,y+h,z],m,c)
   }
 }
 function hoop(x,y,z,r,w,c,m,flat=false,n=36){
   const pt=(j,radius,dy=0)=>{
     const a=tau*j/n
     return [x+radius*cos(a),y+(flat?dy:radius*sin(a)),z+(flat?radius*sin(a):dy)]
   }
   for(let j=0;j<n;j++){
     const a=pt(j,r),b=pt(j+1,r),u=pt(j,r+w),v=pt(j+1,r+w)
     face(a,b,v,u,c,m)
     face(a,b,pt(j+1,r,-w),pt(j,r,-w),c,m)
   }
 }
 function tree(x,z,h,luminous){
   const y=floor(x,z)-.38,r=.034*h
   if(y<.2)return
   const lean=between(-1.6,1.6)
   taper(x,y,z,r*1.8,h,r*.49,[.56,.46,.35],2,7,lean)
   stop(x,z,r,y,y+h)
   const crown=x+lean
   if(luminous){
     for(let k=0;k<5;k++){
       const a=k*2.4
       taper(x+r*cos(a),y,z+r*sin(a),r*.79,h*.27,r*.22,jade,2,4,lean*.22)
       taper(crown+cos(a)*h*.16,y+h*.816,z+sin(a)*h*.16,.032,h*.18,.012,jade,2,3)
       taper(crown+cos(a)*h*.16,y+h*.80,z+sin(a)*h*.16,.125,h*.036,.021,k%2?amber:aqua,18,5)
     }
   }
   const tint=luminous?variants[Math.floor(rand()*variants.length)]:[.58,1.09,.55]
   for(let i=0;i<(luminous?16:11);i++){
     const a=i*2.4,L=h*between(.19,.38),w=L*between(.18,.27)
     const p=(d,side,b)=>[crown+cos(a)*L*d+sin(a)*w*side,y+h+b*L,z+sin(a)*L*d-cos(a)*w*side]
     const A=p(.02,0,0),B=p(.53,-1,.14),C=p(.53,1,.17),D=p(1,0,i%4===0?.39:-.23),E=p(.48,0,.25)
     if(luminous){
       for(const [u,v] of [[A,B],[B,D],[D,C],[C,A]])tri(u,v,E,3,mul(tint,between(.76,1.24)))
       if(i%3===0)tri(E,p(.51,.09,.246),D,18,mul(aqua,.67))
     }else{
       face(A,B,C,p(.02,.05,0),tint,4)
       face(B,D,p(1,.04,i%4===0?.39:-.23),C,tint,4)
     }
   }
 }
 function tower(x,z,h,r,c=salt){
   const y=floor(x,z)
   block(x,y-.18,z,2.94*r,.97,2.94*r,c)
   for(let j=0;j<6;j++){
     block(x,y+h*(j+.5)/6,z,r*(2.11-.07*j),h/6-.024,r*1.95,mul(c,.76+rand()*.24))
     if(j===0||j===4)block(x,y+h*(j+1)/6,z,2.32*r,.145,2.22*r,gold,9)
   }
   block(x,y+h,z,2.48*r,.58,2.48*r,c)
   for(let j=0;j<5;j++)block(x,y+h*.37+j*.269,z+r,.44*r,.064,.053,j===4?amber:aqua,18)
   stop(x,z,r*1.2,y-1,y+h+.4)
 }
 function gate(x,z,r){
   const y=floor(x,z)+r*.48
   hoop(x,y,z,r,r*.19,salt,1)
   hoop(x,y,z+.054,r+.12,.052,aqua,18)
   hoop(x,y,z+.028,r*1.16,.11,gold,9)
   for(let j=0;j<13;j++){
     const a=PI*j/12
     block(x+cos(a)*r*1.092,y+sin(a)*r*1.092,z+.076,.23,.19,.15,amber,18)
   }
   for(const s of [-1,1])tower(x+s*r*1.21,z,r*.87,.59)
 }
 if(!inner){
   // The ice shelf splits at the polar chimney. Layers of blue ice, broken
   // faces, a ribbed arch and suspended teeth rise above an open dive lane.
   iceShelf(tri,stop,floor)
   const [x,z]=shaft
   for(let i=0;i<135;i++){
     const u=between(-262,262),v=between(154,252)
     if(hypot(u-x,v-z)<22||hypot(u-115,v-231)<11)continue
     const y=floor(u,v),r=between(1,6.7),h=y>0?r*1.37:r*.53
     taper(u,y>0?y-1:-1.2,v,r,h+1.2,r*.76,ice,2,7,.6,.47)
     taper(u,y>0?y+h-.24:h-.24,v,r*.77,.48,r*.61,salt,1,7,.16,.43)
     stop(u,v,r*.82,y>0?y-1:-1.2,max(0,y)+h+.31)
   }
   for(const s of [-1,1])for(let k=0;k<11;k++){
     const u=x+s*between(8,12),v=z-10+2*k,h=between(5,15)
     taper(u,-14,v,3.38,13,3.1,[.28,.76,1.38],2,7,0,.48)
     taper(u,-1,v,3.55,h,2.4,ice,2,8,between(-1,1),.6)
     taper(u,h-2,v,2.65,2.25,1.68,salt,1,7,.5,.61)
     stop(u,v,2.88,-14,h)
   }
   for(let k=-8;k<=8;k++){
     const y=10-.082*k*k
     taper(x+k,y,z-3,1.68,between(2.4,4.6),1.36,salt,2,8,.1,.56)
     for(let i=0;i<3;i++)taper(x+k+rand(),y+.46,z-2+rand(),.42,-between(1.1,3.9),.012,ice,2,5)
   }
   for(let i=0;i<8;i++){
     const y=-2-i*5.32,r=5.7-.26*i
     hoop(x,y,z,r,.57,basalt,1,true)
     hoop(x,y+.041,z,r,.074,aqua,18,true)
     for(let j=0;j<10;j++){
       const a=j*tau/10
       block(x+(r+.27)*cos(a),y+.09,z+(r+.27)*sin(a),.19,.12,.19,j%2?aqua:amber,18)
     }
   }
   hoop(x,-43,z,2.65,.47,amber,18,true)
   for(const site of reaches.slice(1,7)){
     const [u,,v]=site.pos,x=u,z=v-15,y=floor(x,z)
     for(let i=0;i<46;i++){
       const a=i*2.4,r=between(13,33),X=u+cos(a)*r,Z=z+sin(a)*r
       if(abs(X-u)<4&&Z>=z||floor(X,Z)<.4)continue
       if(coldness(X,Z)>.67||site.key==='veil-crater')taper(X,floor(X,Z)-1,Z,1.32,between(2,6),.8,coldness(X,Z)>.67?ice:basalt,2,6,.38,.56)
       else tree(X,Z,between(4.2,10.2),false)
     }
     if(site.key==='oracle'){
       block(x,y+4,z,6.1,11.8,3,basalt,2)
       block(x,y+4,z+1.6,1.21,3.71,1.9,salt)
       block(x,y+2,z+1.57,3,.17,.18,gold,9)
       for(const s of [-1,1]){
         block(x+s*1.55,y+6.32,z+1.8,2.53,.66,1.22,salt)
         block(x+s*1.55,y+5.72,z+1.56,1.56,.13,.17,aqua,18)
         for(let j=0;j<3;j++)block(x+s*1.55,y+5.2-j*.63,z+1.54,.12,.24,.12,aqua,18)
         tower(x+s*4.46,z,8,.97)
       }
       stop(x,z,3.02,y-1,y+11)
     }else if(site.key==='orrery'){
       for(let i=0;i<5;i++)hoop(x,y+4.5,z-i*.48,2+i*.94,.17,i===2?aqua:gold,i===2?18:9)
       taper(x,y+3.4,z,1.12,1.99,.76,amber,18,14)
       for(const s of [-1,1])tower(x+s*5.1,z,5.4,.68)
     }else if(site.key==='steps-east'){
       for(let j=0;j<10;j++)block(x,y-.84+j*.37,z-j*1.08+6,7,.44,1.13,salt)
       gate(x,z-3,5)
     }else if(site.key==='ice-court'){
       gate(x,z,4)
       for(let k=0;k<4;k++)for(const s of [-1,1])tower(x+6*s,z+k*3.3,5+k,.68,ice)
     }else{
       for(let j=1;j<21;j++){
         const a=j*tau/21,r=8.7,X=x+r*sin(a),Z=z+r*cos(a),h=between(3,11)
         if(site.key==='choir')tower(X,Z,h,.64,basalt)
         else{taper(X,floor(X,Z)-1,Z,1.58,h,1.06,basalt,2,6,cos(a),.37);stop(X,Z,1,floor(X,Z)-1,floor(X,Z)+h)}
       }
       hoop(x,y+3,z,2.66,.09,site.key==='choir'?aqua:amber,18)
     }
   }
   return
 }
 // The inverted rock mantle climbs all the way to the ceiling in the distance.
 for(let i=0;i<114;i++){
   const a=i*2.4,r=between(302,367),x=800+r*sin(a),z=r*cos(a)
   taper(x,-5,z,between(17,38),between(76,174),between(8,24),[.4,.72,.78],2,12,between(-14,14),.77)
 }
 for(let i=0;i<49;i++){
   const a=i*2.4,r=between(65,252),x=800+r*sin(a),z=r*cos(a),h=between(48,91),w=between(4,16)
   if(z<155&&abs(x-800)<26)continue
   taper(x,h,z,w,-w*1.87,.41,[.32,.57,.63],2,10,2.6,.44)
   taper(x,h-.31,z,w*1.03,2,w*.93,jade,3,10,.41,.39)
   for(let j=0;j<4;j++)taper(x+w*cos(j*1.5)*.83,h,z+w*sin(j*1.5)*.83,.19,-w*between(.4,1.66),.021,aqua,18,4)
 }
 const clear=(x,z)=>underlands.some(p=>hypot(x-p.pos[0],z-p.pos[2])<7)||abs(x-800)<6&&z>85&&z<177
 for(let i=0;i<1320;i++){
   const a=i*2.4,d=between(68,301),x=i<150?688+between(-33,33):800+sin(a)*d,z=i<150?47+between(-35,33):cos(a)*d
   if(clear(x,z)||floor(x,z)<.34)continue
   if(i<150||sin(x*.057)*cos(z*.071)>.02)tree(x,z,between(4,16),true)
   else{
     const y=floor(x,z),r=between(.36,2.55),h=between(1.1,5)
     taper(x,y-.58,z,r,h,r*.36,basalt,2,7,.5,.52)
     if(r>.6)stop(x,z,.8*r,y-1,y+h)
   }
 }
 for(let i=0;i<530;i++){
   const a=i*2.4,d=between(52,99),x=800+sin(a)*d,z=cos(a)*d,y=floor(x,z)
   if(y<-2||clear(x,z))continue
   const h=between(.44,4.63)
   taper(x,y-.53,z,.44,h,.03,i%3?jade:ice,2,6,.36,.36)
   taper(x+.36,y-.53+h,z,.096,.58,.002,i%5?aqua:amber,18,4)
 }
 gate(...lift,3.31)
 for(let i=0;i<7;i++)for(const s of [-1,1])tower(800+s*6,147-i*7,7+cos(i)*2,.79)
 for(const [x,z] of [[922,-101],[971,106]]){
   gate(x,z,6)
   for(const s of [-1,1])for(let j=0;j<7;j++){
     const u=x+s*(9+3*cos(j)),v=z+4*j-11
     tower(u,v,between(7,20),1.45,j%2?jade:salt)
   }
   if(x===971)for(let i=0;i<44;i++){
     const u=x+between(-40,40),v=z+between(-38,38)
     if(abs(u-x)>12&&!clear(u,v))tower(u,v,between(3,21),between(1.4,2.4),jade)
   }
 }
 for(let j=0;j<42;j++){
   const x=813+between(-16,16),z=-120+between(-6,6),h=between(3,18)
   taper(x,floor(x,z)-1,z,1.33,h,.15,ice,2,6,1.35,.26)
   taper(x+1.35,floor(x,z)+h-1,z,.14,.89,.01,aqua,18)
 }
}

let cache
export function getInner(){
 if(cache)return cache
 const data=new Float32Array(27*425000),solids=[],footprints=[]
 let index=0
 function put(p,c,m,uv){
   data[index++]=p[0];data[index++]=p[1];data[index++]=p[2]
   data[index++]=uv?uv[0]:p[0]/5.8;data[index++]=uv?uv[1]:p[2]/5.8
   data[index++]=c[0];data[index++]=c[1];data[index++]=c[2];data[index++]=m
 }
 function tri(a,b,c,m,t,uv,U,V){put(a,t,m,uv);put(b,t,m,U);put(c,t,m,V)}
 let row
 for(let k=-145;k<=145;k++){
   const z=k*2.23,next=[]
   for(let i=-145;i<=145;i++){
     const x=800+i*2.23,h=innerFloor(x,z)
     const c=h<.85?[.84,1.07,1.27]:h>25?[.48,.54,.64]:[.23+.13*cos(.16*z),.71+.11*sin(.067*x+.1*z),.49+.17*cos(.15*x)]
     next.push([[x,h,z],c])
   }
   if(row)for(let i=1;i<next.length;i++)for(const [p,c] of [row[i-1],next[i-1],next[i],row[i-1],next[i],row[i]])put(p,c,0)
   row=next
 }
 const terrainEnd=index/9
 landmarks(tri,solids,footprints,innerFloor,true)
 if(index>data.length)throw Error('Inner mesh capacity exceeded '+index/27)
 const vertices=data.slice(0,index),geometry=new T.BufferGeometry(),buf=new T.InterleavedBuffer(vertices,9)
 for(const [name,length,offset] of [['position',3,0],['uv',2,3],['albedo',3,5],['surface',1,8]])geometry.setAttribute(name,new T.InterleavedBufferAttribute(buf,length,offset))
 geometry.computeBoundingSphere()
 return cache={geometry,vertices,solids,footprints,shadowStart:terrainEnd,terrainEnd,inner:true}
}
