import {coast,earthBounds,innerFloor,coldness} from './meridian.js'
import {landmarks,outskirts} from './underlands.js'
import {archway} from './hollow.js'
import {addGate} from './portal.js'
import * as T from 'three'
export const {sin,cos,PI,sqrt,abs,hypot,min,max,floor}=Math
export const TAU=2*PI
export const clamp=(x,l=0,h=1)=>max(l,min(h,x))
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const stations=[
 {key:'lagoon',title:'Lagoon',pos:[.45,2.78,13.12],yaw:-.046,pitch:-.083},
 {key:'shore',title:'Shoreline',pos:[-5.91,1.86,9.27],yaw:.381,pitch:-.025},
 {key:'ruins',title:'Sunken City',pos:[1.47,-4.91,-13.95],yaw:.009,pitch:-.099},
]
export const bounds=earthBounds
export const outerSites=[
 {title:'The Pharos',key:'pharos',id:0,pos:[38.5,1.79,8.86],yaw:.058,pitch:.478},
 {title:'Star Dial',key:'dial',id:0,pos:[-39,1.92,37.8],yaw:0,pitch:.318},
 {title:'The Arcade',key:'arcade',id:2,pos:[29,-5.48,-35.7],yaw:0,pitch:-.076,note:'Swim north between the pillars. A pulse echoes from the last arch.'}
]
// Keep the original harbour intact and add an outer chain of low islands.
const keys=[[88,48,17,14,3.65],[-91,-10,13,21,4.15],[-39,83,16,9,1.63],
  [94,-73,9,13,2.88],[-73,-83,10,7,1.78],[70,70,7,6,1.14]]
export const farSites=[
 {title:'Sunspire Key',key:'sunspire',id:0,pos:[88,1.91,62],yaw:0,pitch:.184,note:'Approach the paired columns on the eastern island through a belt of palms.'},
 {title:'Needle Cay',key:'needle',id:0,pos:[-91,1.86,11],yaw:0,pitch:.24,note:'Basalt needles rise above a sheltered strand on the far western coast.'},
 {title:'Drowned Aqueduct',key:'aqueduct',id:2,pos:[12,-4.24,-82],yaw:0,pitch:-.1,note:'Dive through the stone spans on the northern escarpment.'},
 {title:'Pearl Atoll',key:'pearl',id:0,pos:[-39,1.78,92],yaw:0,pitch:.095,note:'A shallow southern sandbar surrounds the remains of a small observatory.'},
 {title:'Marine Reserve',key:'marine-reserve',id:2,pos:[-16,-4.7,-33],yaw:0,pitch:-.16,note:'Open water viewing area. Watch the whale, tiger shark, alien fish, bass and crabs on their natural routes.'}
]
function offshore(x,z){
 let h=-32
 for(const [u,v,a,b,peak] of keys){
   if(abs(x-u)>a*2.2||abs(z-v)>b*2.2)continue
   const r=hypot((x-u)/a,(z-v)/b)+.072*sin(.47*x+z*.18)*cos(.35*z)+.029*sin(.81*z+.58*x)
   h=max(h,(1-r)*(r<1?peak:9)+smooth(.75,.19,r)*(.51*cos(.67*x)+.35*sin(.91*z)))
 }
 return h
}
export function ground(x,z){
  if(x>450)return innerFloor(x,z)
  const d=hypot((x+17)/13.7,(z-.75)/21.5)+.027*sin(.42*z+.21*x)+.019*cos(.5*z-.84*x)
  const shore=(1-d)*(d<1?3.05:4.2)
  const deep=1-smooth(-20,0,z)
  const bottom=-1.45-8.1*deep-1.9*smooth(6,21,x)-.15*sin(x*.52+z*.34)-.09*cos(x-z*.8)
  const cove=max(bottom,shore-deep*6.5-smooth(11,20,x)*3)
  const hill=smooth(0.825,.32,d)*(2.25+.6*sin(x*.62)+.42*cos(z*.52))
  const east=hypot((x-39)/10.5,(z+4)/13.2)+.034*sin(x*.85+z*.45)+.028*cos(.8*z)
  const west=hypot((x+39)/10,(z-30)/8.8)+.043*cos(.78*x-.45*z)+.025*sin(1.43*z)
  const shelf=max((1-east)*(east>1?5.4:2.4),(1-west)*(west>1?5:1.7))
  const base=max(cove+hill,shelf,(abs(x)>56||abs(z)>57)?offshore(x,z):-32)+.042*sin(x*2.25-z*.8)*cos(z*.89)+.019*sin(4*z+2*x)
  return coast(x,z,base)
}
export function wave(x,z,t,bed=ground(x,z)){
 const depth=smooth(0,1.56,-bed)
 const p=-.53*x+.237*z-2.39*t
 const q=1.26*x+.94*z-3.93*t
 return (.24+.76*depth)*(.065*(sin(p)-.122*cos(2*p))+.029*sin(.29*x+.58*z-2.50*t)+.042*(sin(q)-.153*cos(2*q))+.034*sin(1.83*z-.86*x-4.45*t)+.016*cos(3.5*x+1.7*z-6.17*t))
}
export const shadowBox=[-128,-128,256],sun=[.45,.841,.29]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
export const unit=a=>mul(a,1/max(.00001,hypot(...a)))
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const rgb=n=>[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]
export const white=[1,1,1]
const v0=[0,0],v1=[1,0],v2=[1,1],v3=[0,1]
export function generate(){
 let seed=155670
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const range=(a,b)=>a+(b-a)*rand()
 const color=(n,lo=.78,hi=1.12)=>mul(rgb(n),range(lo,hi))
 let data=new Float32Array(9*3400000),index=0
 const solids=[],footprints=[]
 function put(p,uv,c,mat){
   if(index+10>data.length){let larger=new Float32Array(data.length*2);larger.set(data);data=larger}
   data[index++]=p[0];data[index++]=p[1];data[index++]=p[2]
   data[index++]=uv[0];data[index++]=uv[1]
   data[index++]=c[0];data[index++]=c[1];data[index++]=c[2];data[index++]=mat
 }
 function tri(a,b,c,tex,col,ta=v0,tb=v1,tc=v2){
   put(a,ta,col,tex);put(b,tb,col,tex);put(c,tc,col,tex)
 }
 function quad(a,b,c,d,tex,col,u=1,v=1,off=0,y=0){
   const a0=[off,y],a1=[off+u,y],a2=[off+u,y+v],a3=[off,y+v]
   tri(a,b,c,tex,col,a0,a1,a2);tri(a,c,d,tex,col,a0,a2,a3)
 }
 function light(col,n){
   const ambient=.53+.16*n[1],direct=max(0,dot(sun,n))*.52
   return [col[0]*(ambient+direct),col[1]*(ambient*1.025+direct*.97),col[2]*(ambient*1.13+direct*.86)]
 }
 function blocker(x,z,r,y,base=-30){solids.push({x,z,r,y,base})}
 function brick(x,y,z,w,h,d,rot=0,tex=1,tint=white,tilt=0,solid=false){
   const c=cos(rot),s=sin(rot),a=cos(tilt),b=sin(tilt)
   const dir=(i,j,k)=>[c*(i*a-j*b)+k*s,j*a+i*b,-s*(i*a-j*b)+k*c]
   const p=(i,j,k)=>add([x,y,z],dir(w*i/2,h*j/2,d*k/2))
   const row=k=>[p(-1,1,k),p(1,1,k),p(1,-1,k),p(-1,-1,k)]
   const A=row(1),B=row(-1),scale=tex===2?3.3:2.75
   const o=range(0,.23)
   // Cut back the faces of larger blocks and insert twelve worn bevels
   // and eight end facets. The beveled stone keeps its original bounds.
   if(tex===1&&min(w,h,d)>.102&&abs(x)<21&&z>-41){
     const size=[w,h,d],radius=min(.048,min(w,h,d)*.18)*(.84+.16*cos(x*37.15+y*6))
     const inset=size.map(n=>1-2*radius/n)
     const point=(axis,i,j,k)=>{
       const v=[i,j,k].map((v,n)=>v*(n===axis?1:inset[n]))
       return p(...v)
     }
     for(let n=0;n<3;n++){
       const u=(n+1)%3,v=(n+2)%3
       const signs=(i,j,k)=>{let t=[];t[n]=i;t[u]=j;t[v]=k;return t}
       for(const i of [-1,1]){
         const f=(j,k)=>point(n,...signs(i,j,k))
         const N=dir(...signs(i,0,0))
         quad(f(-1,1),f(1,1),f(1,-1),f(-1,-1),tex,light(tint,N),size[u]/scale,size[v]/scale,o)
         for(const j of [-1,1]){
           const g=k=>point(u,...signs(i,j,k))
           const face=unit(dir(...signs(i,j,0)))
           quad(f(j,-1),f(j,1),g(1),g(-1),tex,light(mul(tint,1.07),face),size[v]/scale,radius*.62,o)
         }
       }
     }
     for(let i of [-1,1])for(let j of [-1,1])for(let k of [-1,1])
       tri(point(0,i,j,k),point(1,i,j,k),point(2,i,j,k),tex,light(tint,unit(dir(i,j,k))),[o,0],[o+.03,0],[o,.03])
   }else{
   quad(...A,tex,light(tint,dir(0,0,1)),w/scale,h/scale,o)
   quad(...B,tex,light(tint,dir(0,0,-1)),w/scale,h/scale,o)
   for(let i=0;i<4;i++){
     let j=(i+1)%4
     quad(A[i],A[j],B[j],B[i],tex,light(tint,dir([0,1,0,-1][i],[1,0,-1,0][i],0)),(i%2?h:w)/scale,d/scale,o)
   }
   }
   if(solid)solids.push({x,z,y:y+h*.5+abs(b*w*.5),base:y-h*.5-abs(b*w*.5),w:w*.5,d:d*.5,c,s})
 }
 // Tapered section around an arbitrary axis with optional longitudinal fluting.
 function drum(p,q,r,R,n,tex,tint,cap=true,flute=0,offset=0){
   let axis=unit(sub(q,p)),u=unit(cross(axis,abs(axis[2])<.88?[0,0,1]:[1,0,0])),v=cross(axis,u)
   let height=hypot(...sub(q,p))
   let bottom,top
   for(let i=0;i<=n;i++){
     const k=i*TAU/n,rad=add(mul(u,cos(k)),mul(v,sin(k)))
     const f=1-(i%2)*flute
     let a=add(p,mul(rad,r*f)),b=add(q,mul(rad,R*f))
     if(i){
       const N=unit(cross(sub(b,top),sub(bottom,top)))
       const L=light(tint,dot(N,rad)<0?mul(N,-1):N)
       quad(top,b,a,bottom,tex,L,1/n,height/2.55,(i-1)/n,offset)
       if(cap){
         tri(q,top,b,tex,light(tint,axis),[.5,.5],[.5+.49*cos(k-TAU/n),.5+.49*sin(k-TAU/n)],[.5+.49*cos(k),.5+.49*sin(k)])
         tri(p,a,bottom,tex,light(tint,mul(axis,-1)))
       }
     }
     bottom=a;top=b
   }
 }
 // A coarse offshore grid and a detailed walkable coastal shelf.
 function terrain(){
   const xs=[],zs=[]
   for(let i=-91;i<=91;i++){xs.push(i*.38);zs.push(i*.43-9)}
   for(let i=1;i<=45;i++){xs.push(34.58+i*.56);xs.unshift(-34.58-i*.56)}
   for(let i=1;i<=30;i++){zs.push(30.13+i*.58);zs.unshift(-48.13-i*.58)}
   for(let i=1;i<=54;i++){xs.push(59.78+i*1.21);xs.unshift(-59.78-i*1.21)}
   for(let i=1;i<=48;i++){zs.push(47.53+i*1.33);zs.unshift(-65.53-i*1.19)}

   function vert(x,z){
     const y=ground(x,z),dx=(ground(x+.08,z)-ground(x-.08,z))/.16,dz=(ground(x,z+.08)-ground(x,z-.08))/.16
     const shade=light(white,unit([-dx,1,-dz]))
     const factor=.95+.04*sin(.52*x-z*.08)+.035*cos(.45*z+sin(.61*x))
     const damp=1-.24*smooth(.38,.02,abs(y-.055))
     const green=smooth(.82,1.47,y)
     const cold=coldness(x,z)*smooth(-2,4,y)
     return [[x,y,z],[x/5.8,z/5.8],mix(mul(mix(shade,[.48,.59,.23],green),factor*damp),mul([.78,1.2,1.69],factor*(.71+.46*shade[1])),cold)]
   }
   let prev
   for(const z of zs){
     const row=xs.map(x=>vert(x,z))
     if(prev)for(let i=1;i<row.length;i++){
       const a=prev[i-1],b=prev[i],c=row[i],d=row[i-1]
       for(const t of [a,d,c,a,c,b])put(t[0],t[1],t[2],0)
     }
     prev=row
   }
   outskirts(xs,zs,vert,put)
 }
 terrain()
 const terrainEnd=index/9
 function rock(x,y,z,rx,ry,rz,tex=2,tint=white,n=8,solid=false){
   if(abs(y-ground(x,z))<ry*.8&&rx<2.7)footprints.push([x,z,rx,rz])
   const phi=rand()*6.28
   const levels=[[-.85,.56],[-.12,1],[.56,.84],[.96,.41],[1.05,.01]]
   let prev
   for(let j=0;j<levels.length;j++){
     const [dy,r]=levels[j]
     const row=[]
     for(let i=0;i<n;i++){
       const a=i*TAU/n+phi+j*.107,rad=r*range(.81,1.2)
       row.push([x+rx*rad*cos(a),y+ry*(dy+range(-.13,.13)),z+rz*rad*sin(a)])
     }
     if(prev)for(let i=0;i<n;i++){
       const k=(i+1)%n,a=prev[i],b=prev[k],c=row[k],d=row[i]
       const N=unit(cross(sub(d,a),sub(b,a)))
       const L=light(tint,N)
       const u=max(rx,rz)*.32+rand()*.02,v=ry*.22
       quad(d,c,b,a,tex,L,u,v,i*u,(4-j)*v)
     }
     prev=row
   }
   if(solid)blocker(x,z,min(rx,rz)*.87,y+ry*.94,y-ry)
 }
 // Volcanic islands, using ridged radial profiles and a draping layer of canopy.
 function massif(x,z,r,h){
   const offshoreScale=min((128+r*1.32)/abs(x),(118+r*1.32)/abs(z))
   x*=offshoreScale;z*=offshoreScale;h*=1.22
   let prev
   const oldSeed=seed
   const quality=68
   let phase=range(0,6)
   for(let j=0;j<=24;j++){
     const row=[],t=j/24
     for(let i=0;i<quality;i++){
       const a=TAU*i/quality,f=1+.15*sin(5*a+phase)+.09*cos(a*8+t*3+phase)+.044*sin(17*a+t*.9)+.023*cos(31*a+sin(13*a))+.014*sin(47*a-phase)+range(-.018,.018)
       const radius=r*f*(.011+Math.pow(1-Math.pow(t,1.82),.54))
       row.push([x+cos(a)*radius+t*.15*r,y0(t,h)+h*(.041*sin(8*a+phase)+.021*sin(19*a))*sin(t*PI),z+sin(a)*radius])
     }
     function y0(t,h){return -3+h*t*.714+range(-.65,.65)}
     if(prev)for(let i=0;i<quality;i++){
       const k=(i+1)%quality,A=row[i],B=row[k],C=prev[k],D=prev[i]
       let N=unit(cross(sub(A,D),sub(C,D)))
       const veg=N[1]>.58||sin(i*.77+j*.28)>.34||t>.84
       const shade=.81+.14*sin((i+.5)*TAU/quality+2.6)+.058*cos(phase+i*.46+j*.18)
       const tint=mul([.88,1.,.91],shade*(.82+.29*t))
       quad(A,B,C,D,7,tint,6.5/quality,.061,6.5*i/quality,.061*(24-j))
     }
     prev=row
   }
   seed=oldSeed
   for(let j=0;j<1+46*19*2;j++)rand()
 }
 for(const a of [[-112,-72,43,31],[-88,-55,25,44],[-36,-115,38,27],[-32,-103,26,42],[-24,-87,13,24],[45,-99,24,23],[79,-85,21,25],[106,-60,37,38],[92,-38,28,24],[64,78,26,18],[89,67,36,39],[-61,83,29,25],[-99,6,31,34],[-84,-8,19,28]])massif(...a)
 const shadowStart=index/9
 // Curved architraves with separate wedge-shaped stones.
 const gold=[1.37,.99,.38],lapis=[.21,.77,.78],limestone=[1.07,1.08,1.06]
 function archRing(x,y,z,ri,ro,d,n,tint,gap,tex=1){
   for(let i=0;i<n;i++){
     const l=PI*i/n+gap,h=PI*(i+1)/n-gap
     const pt=(r,a,k)=>[x+r*cos(a),y+r*sin(a),z+d*k*.5]
     let colors=mul(tint,range(.91,1.06))
     if(tint===lapis){tex=10;colors=mul(white,1.27)}
     if(tint===gold){tex=9;colors=mul(white,1.37)}
     const layer=k=>[pt(ro,h,k),pt(ro,l,k),pt(ri,l,k),pt(ri,h,k)]
     const a=layer(1),b=layer(-1)
     quad(...a,tex,light(colors,[0,0,1]),tex===10?.25:.53,tex===10?.975:.41,tex===10?(n-i-1)*.25:0)
     quad(...b,tex,light(colors,[0,0,-1]),.32,.94,i*.32)
     for(let k of gap>0?[0,1,2,3]:[0,2]){
       const j=(k+1)%4
       quad(a[k],a[j],b[j],b[k],tex,mul(colors,[1,.62,.51,.59][k]),.51,.7)
     }
   }
 }
 function pillar(x,b,z,h,r,broken=false,fine=false){
   const n=fine?48:24
   const p=t=>[x,b+h*t,z]
   const cap=(a,c,r0,r1,col=limestone)=>drum(p(a),p(c),r*r0,r*r1,n,col===gold?9:1,col===gold?mul(white,1.41):col)
   const block=(t,k,m,c)=>brick(x,b+h*t,z,r*m,h*k,r*m,0,1,c)
   block(.037,.074,3.21,color(0xcac8b9))
   cap(.074,.099,1.4,1.24)
   cap(.099,.112,1.23,1.24,gold)
   cap(.112,.132,1.2,1.065)

   // Stacked masonry drums with seams, mismatched wear and a chipped rim.
   let pieces=(abs(x)<11&&z>-40)?(fine?7:5):2
   let end=broken?1:.831
   for(let j=0;j<pieces;j++){
     const f=j/pieces,g=(j+1)/pieces,v=.132+f*(end-.132),w=.132+g*(end-.132)
     const rough=sin(j*346.1+x*32+z*2.116)
     const r0=r*(1.05-.12*f),r1=r*(1.05-.12*g)
     const tex=rough>.65&&j===0?8:1
     let tint=mul(limestone,.98+.099*rough)
     drum(p(v),p(w-.0031),r0,r1,n,tex,tint,false,.152,g*.73)
     drum(p(w-.0031),p(w),r1,r1*.965,n,tex,mul(tint,.48),false,.152,g*.73)
     if(j===pieces-1&&broken){
       const top=p(w)
       const rim=i=>{
         let a=i*TAU/n
         return add(top,[r1*cos(a)*.98,r1*(.159+.16*sin(4*a+x)+.114*cos(9*a-z)),r1*sin(a)*.98])
       }
       for(let i=0;i<n;i++){
         const a=rim(i),b=rim(i+1)
         quad(a,b,[b[0],top[1]-.017,b[2]],[a[0],top[1]-.017,a[2]],8,tint,.31,.29)
         tri(a,b,top,8,mul(tint,1.22))
       }
     }
   }
   if(!broken){
     cap(.831,.846,1.01,1.09,gold)
     cap(.846,.872,1.095,1.03,lapis)
     cap(.872,.937,1.03,1.42)
     cap(.935,.952,1.46,1.48,gold)
     block(.976,.048,3.08,limestone)
     if(fine)for(let i=0;i<12;i++){
       let a=TAU*i/12
       brick(x+cos(a)*r*1.2,b+.904*h,z+sin(a)*r*1.2,r*.165,.066*h,r*.23,-a,1,gold,.48)
     }
   }
   blocker(x,z,r*1.16,b+h,b)
 }
 function gateway(x,z,base,h){
   for(const k of [-1,1]){
     const px=x+k*3.21
     for(let i=0;i<6;i++){
       brick(px,base+(i+.5)*h/6,z-.6,1.85,h/6-.034,1.55,0,1,color(0xe9e5d2,.78,1.05),0,true)
     }
     pillar(px,base,z+.43,h,.62,false,true)
     brick(px,base+h-1.26,z+.98,1.24,.044,.18,0,1,gold)
     for(let i=0;i<14;i++){
       let a=range(0,6.28),r=range(.64,1.36)
       rock(px+cos(a)*r,-.04,z+sin(a)*r,range(.27,.94),range(.22,.64),range(.28,.87),2,color(0xe1e4e3),6,true)
     }
   }
   let y=base+h
   archRing(x,y,z,2.31,4.08,1.87,19,limestone,.0049)
   archRing(x,y,z,2.55,3.58,1.95,27,lapis,.0025)
   archRing(x,y,z,2.25,2.42,2.15,22,gold,.004)
   archRing(x,y,z,2.48,2.58,2.04,28,gold,0)
   archRing(x,y,z,3.55,3.7,2.15,30,gold,0)
   archRing(x,y,z,4.03,4.29,2.17,21,limestone,.003)
   for(let i=0;i<31;i++){
     const a=PI*(i+.5)/31
     for(const k of [-1,1])
       brick(x+3.063*cos(a),y+3.063*sin(a),z+k*.998,.206,.206,.115,0,9,mul(white,1.54),a+.785)
   }
   for(let k of [-1,1]){
     const center=[x,y+3.26,z+k*1.11]
     drum(center,add(center,[0,0,k*.23]),.84,.8,26,9,mul(white,1.4))
     const face=add(center,[0,0,k*.24])
     drum(face,add(face,[0,0,k*.024]),.681,.68,28,1,[.094,.36,.41])
     // Cast metal crest with raised concentric rings, rolled edges and rivets.
     for(let j=0;j<5;j++)rand()
     const crest=(dx,dy,d)=>[x+dx,y+3.26+dy,z+k*d]
     const brass=[2.23,1.97,1.44]
     for(let j=0;j<60;j++){
       const u=TAU*j/60,v=TAU*(j+1)/60
       const edge=(a,r,d)=>crest(r*cos(a),r*sin(a),d)
       for(let r of [.61,.729]){
         quad(edge(u,r,1.39),edge(v,r,1.39),edge(v,r+.023,1.436),edge(u,r+.023,1.436),9,brass,.056,.047,j*.056)
         quad(edge(u,r+.023,1.436),edge(v,r+.023,1.436),edge(v,r+.053,1.336),edge(u,r+.053,1.336),9,alloyTone(),.074,.04,j*.074)
       }
       if(j%3===0)drum(edge(u,.692,1.33),edge(u,.692,1.423),.039,.025,6,9,brass)
     }
     function alloyTone(){return [1.31,1.25,1.11]}
     function ridge(a,b,c,d,r,R){
       const start=crest(a,b,1.454),end=crest(c,d,1.454)
       drum(start,end,r,R,10,9,brass)
     }
     ridge(0,-.45,0,.42,.046,.06)
     ridge(0,-.51,0,-.401,.003,.055)
     ridge(0,.344,0,.568,.109,.007)
     ridge(0,-.281,0,-.234,.118,.114)
     for(let side of [-1,1]){
       let last=[0,-.142]
       for(let l=1;l<=9;l++){
         const a=PI*.5*l/9
         const at=[side*.334*sin(a),-.142+.426*(1-cos(a))]
         ridge(...last,...at,.056,.055);last=at
       }
       ridge(...last,side*.353,.399,.089,.006)
     }
     drum(crest(0,-.076,1.49),crest(0,-.076,1.563),.094,.046,9,10,[2.55,2.72,2.13])
   }
   solids.push({x,z,w:4,d:1.03,s:0,c:1,base:y+1.91,y:y+4.3})
 }
 gateway(5.25,-4,-2.65,6.32)
 for(const p of [[-.12,-4.1,-6.6,6.6,.49],[-1.31,-4.7,-10.3,6.1,.48,true],[.18,-7,-13,7.92,.51,true],[10.5,-4,-7.2,6.1,.51,true],[12,-5.4,-9.8,8.38,.55],[13,-7.4,-13,7.7,.51,true],[-4.5,-5.55,-9.9,6,.43,true],[6.8,-3.9,1,2.94,.5,true]])pillar(...p)
 // A causeway of fractured flagstones leading below the surface.
 for(let j=0;j<18;j++)for(let i=-1;i<=1;i++){
   if(rand()<.23)continue
   const x=1.65+.15*j+i*1.2,z=8.8-1.33*j
   brick(x,ground(x,z)+.042,z,1.16,.24,1.24,range(-.07,.07),1,color(0xc7c8ae),range(-.092,.084),true)
 }
 function fallen(x,z,angle,r,len){
   let y=ground(x,z)+r*.56
   const pt=t=>[x+t*len*cos(angle),y+.13*t,z+t*len*sin(angle)]
   drum(pt(-.5),pt(.46),r,r,28,1,limestone,true,.13)
   drum(pt(.46),pt(.5),r*1.35,r*1.3,22,1,limestone)
   for(let i=-2;i<=2;i++){
     let p=pt(i*.21);blocker(p[0],p[2],r,y+r,y-r)
   }
 }
 fallen(3.67,4.68,-.88,.37,3.2);fallen(-1.59,2.3,.72,.35,2.38)
 fallen(8.34,1.88,.34,.54,4.09);fallen(6.3,-20,.52,.66,3.9);fallen(-3.83,-21,.46,.57,3.69)
 // Submerged sanctuary. Its open interior is accessible from all sides.
 const tx=1.5,tz=-34
 for(let i=0;i<8;i++)brick(tx,-9.62+.188*i,tz+2.3-.38*i,16.12-.31*i,.25,16.5-.21*i,0,1,limestone,0,true)
 for(let i=-3;i<=3;i++){
   for(const z of [-29.1,-38.8])pillar(tx+i*1.98,-8.22,z,5.58,.427,false,true)
 }
 for(let i=1;i<5;i++)for(let j of [-1,1])pillar(tx+j*5.94,-8.22,-29.1-i*1.94,5.58,.425,i===3&&j===1)
 for(let i=0;i<3;i++){
   brick(tx,-2.58+i*.26,tz,13.6+i*.26,.28,11.98+i*.2,0,1,i===1?gold:limestone,0,true)
 }
 for(let j of [-1,1]){
   let z=tz+6.19*j
   tri([tx-6.84,-1.91,z],[tx+6.84,-1.91,z],[tx,-.34,z],1,[.81,.93,.82],v3,v2,[.5,0])
   for(let k of [-1,1]){
     brick(tx+k*3.47,-1.07,tz,7.24,.28,12.81,0,1,limestone,-k*.228)
     brick(tx+k*3.47,-1.24,z+.09*j,7.15,.084,.2,0,1,gold,-k*.228)
   }
   drum([tx,-1.32,z],[tx,-1.32,z+j*.12],.502,.451,24,1,gold)
 }
 for(let n=0;n<7;n++)for(let k of [-1,1]){
   const z=-17.3-n*1.95
   pillar(1.5+k*4.5,ground(1.5+k*4.5,z)-.2,z,n===0?7.83:range(2.15,6.7),.49,n%3!==0)
 }
 for(let j=0;j<44;j++){
   let a=rand()*TAU,x=tx+cos(a)*range(17,31),z=tz+sin(a)*range(13,24)
   if(z>-18)continue
   pillar(x,-10.8,z,range(2,9.3),range(.45,.9),rand()<.69)
 }
 // Fragments, columns and a second ruin on the island ridge.
 for(let i=0;i<5;i++)pillar(-18+i*1.93,2,-11.7,i<3?6.95:range(3,6),.48,i>=3)
 brick(-16.08,9.31,-11.7,5.71,.75,1.24)
 for(let j=0;j<142;j++){
    const a=range(0,TAU),x=2+cos(a)*range(3,18),z=-15+sin(a)*range(6,22)
    if(abs(x-1.3)<2.85&&z<-14||x<0&&z>-8)continue
    let y=ground(x,z)
    brick(x,y+range(-.11,.18),z,range(.4,1.64),range(.22,.87),range(.3,1.27),a,1,color(0xc8cfbf),range(-.45,.44),true)
 }
 // A cove of basalt blocks. Broken stones and coral beds on the seaward side.
 for(let i=0;i<238;i++){
   const a=range(-PI,PI),d=range(.61,1.08)
   const x=-17+cos(a)*13.7*d,z=.75+sin(a)*21.5*d
   if(x>-8&&abs(z-1)<10)continue
   const r=range(.18,1.75)
   rock(x,ground(x,z),z,r,.87*r,r*range(.71,1.13),2,color(0xf0ece6),7,r>.35)
 }
 for(let i=0;i<114;i++){
   const z=range(-36,8),x=range(-7,17)
   if(x>-.6&&x<4&&z<-13||x<0&&z>-8)continue
   const r=range(.24,.88)
   rock(x,ground(x,z)-.063,z,r,r*range(.38,1.2),r*.88,2,color(0xe2f1df),6,r>.56)
 }
 for(let i=0;i<88;i++){
   let x=range(-6.6,-2),z=range(-8,12),y=ground(x,z)
   const r=range(.026,.091)
   rock(x,y+.01,z,r,r*.48,r*.64,1,color(i%2?0x776148:0xfbf2d7),4)
 }
 // Curved palm trunks, individually curved and twisted fronds.
 function leaf(start,az,len,width,rise,dip,tex,tint,N=5){
   const roll=range(-.73,.73),b=sin(az),c=cos(az)
   // The near coconut palms have individually bent, tapering pinnae.
   // Use an independent sequence so adding leaves never moves the ruins.
   if(tex===4&&N===5&&start[0]>-10.5&&abs(start[2])<13){
     const old=seed
     seed=65894341^(az*90134|0)
     const spine=t=>add(start,[len*t*c,rise*t-dip*t*t,len*t*b])
     let root=spine(0)
     for(let i=1;i<=11;i++){
       const end=spine(i/11)
       drum(root,end,.018*(12-i)/10,.018*(11.4-i)/10,4,6,[.31,.36,.091],false)
       root=end
     }
     for(let i=0;i<32;i++)for(let side of [-1,1]){
       const t=.042+.921*(i+rand()*.68)/32
       const end=spine(t),angle=roll+.39*sin(4.6*t)+range(-.136,.136)
       const span=width*.53*Math.pow(sin(PI*t),.56)*range(.76,1.11)
       const sweep=.155+.36*t+.09*rand(),sag=.152+rand()*.52
       const col=mul(tint,range(.76,1.19)*(.74+.33*t))
       let last
       for(let j=0;j<=3;j++){
         const v=j/3
         const lateral=span*v*side*cos(angle)
         const forward=span*v*sweep
         const center=add(end,[b*lateral+c*forward,
          span*v*(side*sin(angle)+.14-sag*v)+forward*(rise-2*dip*t)/len,-c*lateral+b*forward])
         const r=len*(.0135-.0126*v*v)
         const delta=[c*r,r*(rise-2*dip*t)/len,b*r]
         const next=[sub(center,delta),add(center,delta)]
         if(j)quad(...next,last[1],last[0],5,mul(col,.97+.055*j),.36,.253,.32,.91-v*.759)
         last=next
       }
     }
     seed=old
     return
   }
   if(tex===5&&len>.86&&start[0]>-10)N+=3
   let prev
   for(let i=0;i<=N;i++){
     const t=i/N,reach=len*t,tilt=roll+.35*sin(t*3)
     const center=add(start,[reach*c,rise*t-dip*t*t,reach*b])
     const side=[b*width*.5*cos(tilt),width*.5*sin(tilt),-c*width*.5*cos(tilt)]
     let row=[sub(center,side),add(center,side)]
     if(tex===5&&len>.86&&start[0]>-10){
       row.push(add(center,[0,width*(.069+.066*sin(PI*t)),0]))
       if(i){
         quad(row[0],row[2],prev[2],prev[0],tex,mul(tint,.6+.44*t),.498,.999/N,.002,1-t)
         quad(row[2],row[1],prev[1],prev[2],tex,mul(tint,.72+.46*t),.498,.999/N,.5,1-t)
       }
     }else if(i)quad(...row,prev[1],prev[0],tex,mul(tint,.66+.48*t),.996,.999/N,.002,1-t)
     prev=row
   }
 }
 function palm(x,z,h,lean,drift){
   const y=ground(x,z)-.21,r=h*.026
   const at=t=>[x+lean*(1.33*t-.33*t*t),y+t*h,z+drift*t]
   const quality=abs(x)<14?23:11
   for(let j=0;j<quality;j++){
     const t=j/quality
     drum(at(t),at(t+1/quality),r*(1.34-.74*t),r*(1.26-.74*t),7,2,color(0xffdcac,1,1.52),false)
     if(quality>11&&x>-11){
       const rad=r*(1.34-.74*t)
       const seam=at(t+.58/quality)
       drum(seam,at(t+.75/quality),rad*1.07,rad*1.025,9,2,[1.12,.96,.81],false)
       drum(at(t+.75/quality),at(t+.95/quality),rad*1.022,rad*.941,9,2,[1.82,1.44,1.18],false)
     }
     if(j%3===0)blocker(at(t)[0],at(t)[2],r,at(t)[1]+3*h/quality,at(t)[1])
   }
   for(let i=0;i<16;i++){
     let f=range(.86,1.1),d=i/16,a=i*2.4+range(-.22,.22),l=min(4.55,h*.59)*(1-d*.35)
     leaf(at(.997),a,l*f,l*.37,l*(.42+1.02*d),l*(1.27-.43*d),4,color(0xcbffab,.72+d*.33,1.22+d*.25),5)
   }
   for(let i=0;i<4;i++){
     const pos=at(.956)
     rock(pos[0]+.23*sin(i*2),pos[1],pos[2]+.23*cos(i*2),.155,.24,.155,1,[.53,.55,.18],5)
   }
 }
 for(const p of [[-7.4,-1.2,5.98,3.15,-.48],[-8.9,3.2,5.72,1.98,-.22],[-8.55,-6,6.61,1.95,-1.51],[-7.77,8,8.4,3.02,.26],[-8.89,-8.9,5.01,2.16,.7],[-9.6,12,5.9,1.86,.04],[-10.39,-12.3,6,.77,-.36]])palm(...p)
 for(let i=0;i<27;i++){
   let a=range(0,TAU),d=range(.23,.72)
   palm(-17+cos(a)*13.7*d,.75+sin(a)*21.5*d,range(4.7,8.8),range(-2,2),range(-1.9,1.9))
 }
 for(let i=0;i<159;i++){
   const a=range(0,TAU),d=range(.19,.595)
   const x=-17+cos(a)*13.7*d,z=.75+sin(a)*21.5*d
   const h=range(.79,2.63)
   rock(x,ground(x,z)+h*.52,z,h,h,h,3,color(0xadfcb4,.62,1.15),7)
 }
 for(let i=0;i<184;i++){
   const a=range(-1.71,1.67),d=range(.52,.77)
   const x=-17+cos(a)*13.7*d,z=.75+sin(a)*21.5*d,y=ground(x,z)
   let size=range(.54,1.63)
   for(let j=0;j<9;j++){
     const r=size*range(.62,1.25)
     leaf([x,y-.07,z],j*2.37,r,r*.43,r*range(1.31,2.16),r*range(.54,1.13),j%3?5:4,color(0xbaffca,.64,1.12),3)
   }
 }
 // Hanging vines follow the stone arch.
 for(let j=0;j<23;j++){
   let ang=range(.16,2.96)
   if(abs(ang-PI*.5)<.32)continue
   const r=j%3===0?2.26:4.23,x=5.25+cos(ang)*r,y=3.67+sin(ang)*r,z=-2.89
   let last=[x,y,z]
   const len=range(.35,1.83),k=range(0,4)
   for(let i=1;i<=9;i++){
     const pos=[x+.081*sin(i*.72+k),y-i*len/9,z+.043*sin(i*.67+k)]
     drum(last,pos,.014,.012,3,6,[.12,.22,.03],false)
     leaf(pos,(i%2?0:PI)+range(-.3,.3),.152,.163,.01,.21,5,color(0xbed995),2)
     last=pos
   }
 }
 // Marine grass and antler corals.
 for(let i=0;i<58;i++){
   const x=(i%2?-1:1)*range(2.28,5.47)+1.4,z=range(-23,-16)
   const y=ground(x,z)
   let r=range(.23,.77)
   rock(x,y,z,r,r*.86,r,2,color(0x8dd9c4),6)
   if(i%3===1){
     const tone=rgb([0xff4a1a,0xffaf47,0xf68674][i%5%3])
     for(let j=0;j<10;j++){
       let a=sin(j*2.4)*.43,b=cos(j*2.4)*.45
       const tip=[x+a,y+r+range(.36,.71),z+b],stem=[x,y+.54*r,z]
       drum(stem,tip,.081,.02,4,6,mul(tone,1.32),false)
       drum(mix(stem,tip,.51),add(tip,[b*.4,.053,a*.4]),.048,.014,4,6,tone,false)
     }
   }
 }
 for(let i=0;i<266;i++){
   const x=range(-8,15),z=range(-34,9),y=ground(x,z)
   if(y>-.38||abs(x-1.5)<1.65&&z<-13)continue
   if(i%4===0&&y<-1.75){
     const tint=rgb([0xea6827,0xf1916d,0xeda641,0x9d6793][i%7%4])
     for(let j=0;j<8;j++){
       const h=range(.25,.67),u=sin(j*2.4),v=cos(j*2.4)
       const base=[x,y-.08,z],end=add(base,[u*.31,h,v*.31])
       drum(base,end,.078,.019,4,6,tint,false)
       drum(mix(base,end,.53),add(end,[.19*v,.03,u*.15]),.045,.01,3,6,tint,false)
     }
   }else for(let j=0;j<14;j++){
      let a=j*2.4,r=rand()*.53,l=range(.14,.64),w=.058
      let p=[x+r*sin(a),y-.07,z+r*cos(a)]
      tri(p,add(p,[w*cos(a),0,w*sin(a)]),add(p,[.21*cos(a),l,.2*sin(a)]),6,color(0x59a631,.43,1.05))
   }
 }
 // Hanging moss, ledges, creepers and small groups of wild heliconias.
 for(let k of [-1,1]){
   const x=5.25+k*3.21
   for(let i=0;i<10;i++){
     const y=3.67+.15*i
     rock(x+k*.59,y,-3.39,.27,.33,.45,8,[1.04,.99,1.1],5)
   }
   for(let j=0;j<11;j++){
     let h=range(.42,1.74),a=range(.08,1.18),xx=5.25+k*4.17*cos(a),y=3.67+4.17*sin(a)
     let zz=range(-3.4,-2.82)
     rock(xx,y,zz,.29,.17,.31,8,[1.18,1.18,.97],5)
     for(let i=0;i<9;i++){
       const s=[xx+.07*sin(i*.7+j),y-i*h/9,zz+.144]
       leaf(s,.25+(i%2)*PI,.2,.24,.027,.26,5,color(0xc8fc8a,1,1.34),2)
     }
   }
   for(let i=0;i<14;i++){
     let a=TAU*rand(),d=range(.9,1.47)
     const p=[x+d*cos(a),range(.13,.38),-4+d*sin(a)]
     for(let j=0;j<5;j++)leaf(p,j*1.26,.46,.27,.71,.52,5,color(0xc5f986,.88,1.44),3)
   }
 }
 for(let i=0;i<15;i++){
   let x=-6.83+range(-.58,.38),z=range(-7.8,9.3),y=ground(x,z)
   rock(x,y,z,range(.39,.93),range(.33,.66),range(.41,.94),2,color(0xe9ebde),7,true)
   for(let k=0;k<5;k++){
     let t=[x+range(-.5,.4),y,z+range(-.7,.7)]
     const stem=add(t,[range(-.23,.34),range(.64,1.47),range(-.15,.15)])
     drum(t,stem,.025,.015,4,6,rgb(0x6f902d),false)
     for(let j=0;j<6;j++){
       const v=mix(t,stem,.63+.065*j)
       drum(v,add(v,[.083*(j%2?1:-1),.14,.04]),.053,.004,5,6,j<4?[1.28,.225,.017]:[1.32,.65,.036],false)
     }
     for(let j=0;j<4;j++)leaf(t,j*1.37,.66,.34,.97,.52,5,color(0xcdf699),3)
   }
 }
 for(let i=0;i<30;i++){
   const x=range(-5.25,-2.4),z=range(-6.2,3.65)
   if(z>1.5&&x<-3)continue
   const r=range(.12,.57)
   rock(x,ground(x,z)-.045,z,r,.59*r,.89*r,2,color(0xffefde),7,r>.38)
 }
 // Additional sunken relief carvings and a bronze dedication in the sanctuary.
 for(let k of [-1,1])for(let i=1;i<7;i++){
   const x=1.5+k*i*.8
   brick(x,-1.71,-27.73,.68,.11+.109*(6-i),.16,0,10,mul(white,1.43))
 }
 for(let i=0;i<11;i++){
   const y=-2.43,z=-27.91
   brick(1.5+(i-5)*1.16,y,z,1.14,.36,.15,0,9,mul(white,1.2))
 }
 // Calcified rims, jointed plate coral, staghorns and branching sea fans.
 // Give the reef its own seed so detail changes don't rearrange the coast.
 seed=64049
 function fan(origin,size,angle,tone,branches=7){
   const ca=cos(angle),sa=sin(angle)
   function fork(p,angle,step,r,depth){
     const drift=range(-.18,.18),dir=sin(angle)
     const q=add(p,mul([ca*dir-sa*drift,cos(angle),sa*dir+ca*drift],step))
     drum(p,q,r*1.06,r*.72,4,6,mul(tone,2.64-depth*.294),false)
     if(!depth)return
     let turn=range(.27,.62)
     fork(q,angle*.83+turn,step*range(.61,.87),r*.655,depth-1)
     fork(q,angle*.83-turn,step*range(.61,.87),r*.655,depth-1)
   }
   for(let j=0;j<branches;j++)fork(origin,range(-.084,.084)-1.1+2.2*j/(branches-1),size*range(.225,.37),size*.039,3)
 }
 function shelf(p,r,tint){
    const segments=21,axis=range(0,6.28)
    let prev
    for(let i=0;i<=segments;i++){
      const a=i*TAU/segments,b=a+axis,k=1+.199*sin(b*3)+.085*sin(b*8)
      const at=(dist,h)=>add(p,[r*dist*k*cos(b),r*(h+.157*dist*cos(b)+.093*dist*sin(5*b)),r*dist*k*sin(b)])
      let row=[at(.07,0),at(.44,.10),at(.86,.16),at(1,.208),at(.94,.132)]
      if(i)for(let j=0;j<4;j++){
        const c=j===2?mix(tint,[1.25,1.16,.95],.55):mul(tint,[.59,1,1,.385][j]*range(.83,1.19))
        quad(prev[j],row[j],row[j+1],prev[j+1],6,c)
      }
      prev=row
    }
 }
 function sponge(p,size,tilt){
    const q=add(p,[tilt*size,size,.17*size])
    const col=mul(rgb(0xff832b),1.68)
    drum(p,q,size*.17,size*.21,8,6,col,false)
    drum(q,add(q,[0,.021,0]),size*.22,size*.215,8,6,[1.52,1.02,.47])
    drum(add(q,[0,.022,0]),add(q,[0,.025,0]),size*.157,size*.157,8,6,[.18,.035,.01])
 }
 const reef=[[-1.97,-18.81,1.31,0],[4.49,-18.28,1.08,1],[5.77,-20.55,1.48,2],[-2.53,-21.78,1.19,3],[-.79,-19.87,.86,1],[3.94,-20.21,.69,3],[6.48,-22.62,1.15,1],[-4.3,-22.8,.89,3],[-2.17,-15.2,1.39,0],[4.68,-15.2,1.2,2],[1.89,-7.32,.77,0],[6.15,-8.86,1.4,0],[-.91,-10,.89,3],[7.8,-3.53,.66,2],[.71,4.21,.55,2],[3.95,1.93,.52,1],[-1.28,.84,.37,3],[8.59,-32.8,.97,2],[-6.72,-28,.77,1]]
 const coral=[0xff5838,0xffb650,0xff886b,0xf0547e]
 for(const [x,z,r,id] of reef){
   let y=ground(x,z)
   const tint=rgb(coral[id])
   rock(x,y,z,r*.82,r*.836,r*.61,8,[.94,1.09,.95],8,r>.65)
   fan([x,y+.675*r,z],r*1.08,range(-.42,.42),tint)
   for(let i=0;i<3;i++)shelf([x-.35*r+i*r*.29,y+r*(.24+i*.15),z+.437*r],r*range(.19,.53),mul(rgb(coral[(id+1)%4]),1.29))
   for(let i=0;i<5;i++)sponge([x+r*range(.39,.61),y+r*.49,z+r*range(.025,.378)],r*range(.21,.55),range(.1,.53))
 }
 // Broken pillars support reef colonies on their sheltered sides.
 for(const [x,y,z] of [[-3,-5.96,-17.3],[6,-6.62,-17.3],[6,-4.79,-21.2],[-3,-5.22,-19.25],[-4.44,-4.58,-29.1],[7.44,-5.47,-29.1],[.18,-1.03,-13],[2.04,-.68,-3.57],[8.46,-.57,-3.57]]){
   const side=x<1?1:-1
   for(let i=0;i<5;i++){
     const p=[x+side*range(.21,.46),y+i*.17,z+range(.08,.32)]
     shelf(p,range(.17,.49),mul(rgb(coral[i%3]),range(.83,1.23)))
   }
   fan([x+side*.33,y+.67,z+.33],.86,.33,rgb(coral[0]),5)
   fan([x+side*.54,y+.28,z+.44],.41,.16,rgb(coral[1]),4)
 }
 // Curled ribbon kelp. Each blade tapers and bends into the flow.
 for(let i=0;i<142;i++){
   const x=1.5+(i%2?-1:1)*range(1.8,6.28),z=range(-25,-15),y=ground(x,z)
   let h=range(.36,1.04)
   for(let j=0;j<7;j++){
     const a=2.4*j+z,len=h*range(.57,1.25),width=range(.022,.069),phase=range(0,TAU)
     let prev
     for(let n=0;n<=5;n++){
       const f=n*.2,r=.048+f*f*.339
       const p=[x+cos(a)*r+.087*sin(f*4+phase),y+f*len-.05,z+sin(a)*r]
       const side=[width*(1-f)*sin(a+f),0,-width*(1-f)*cos(a+f)]
       let row=[sub(p,side),add(p,side)]
       if(n)quad(prev[0],prev[1],row[1],row[0],6,mul([.255,.599,.197],.32+f*.77+.102*cos(phase+f)))
       prev=row
     }
   }
 }
 // Sun emblem on the pediment. Real concentric bronze surfaces, fluted rays
 // and an inset turquoise cabochon catch different light as the viewer moves.
 function seal(x,y,z,r){
   const pt=(a,l,h)=>[x+r*l*cos(a),y+r*l*sin(a),z+h]
   for(let j=0;j<3;j++){
     const c=[9,10,9][j]
     drum([x,y,z+.039*j],[x,y,z+.039*(j+1)],r*(1-j*.108),r*(.99-j*.108),40,c,mul(white,1.52))
   }
   for(let i=0;i<24;i++){
     let a=i*TAU/24
     const b=pt(a,.281,.123),tip=pt(a,i%2?.639:.813,.139),ridge=pt(a,.509,.239)
     for(let sign of [-1,1]){
       const u=pt(a+sign*.129,.39,.149)
       const col=sign===-1?[1.56,1.04,.386]:[.63,.366,.094]
       tri(b,ridge,u,6,col);tri(u,ridge,tip,6,col)
     }
   }
   drum([x,y,z+.139],[x,y,z+.19],.32*r,.25*r,28,6,[1.13,.702,.239])
   drum([x,y,z+.19],[x,y,z+.25],.249*r,.161*r,22,6,[.14,1.06,1.04])
 }
 seal(1.5,-1.347,-27.62,.686)
 // Jointed, worn stair noses, some missing, and bevels that catch sunlight.
 for(let j=0;j<8;j++){
   let z=-34+2.3-.38*j+(16.5-.21*j)*.5
   let y=-9.62+.188*j,x=1.5-(16.12-.31*j)*.5
   const width=(16.12-.31*j)/13
   for(let i=0;i<13;i++){
     if(rand()<.108)continue
     brick(x+(i+.5)*width,y+.045,z,width-.021,.178,range(.16,.39),0,rand()<.185?8:1,color(0xc9bfa7,.87,1.16),range(-.019,.019))
   }
 }
 // Millepora, encrusting colonies and shell fragments on the masonry.
 for(let [x,y,z,r] of [[-3,-7.7,-17.3,.49],[6,-7.7,-17.3,.49],[2.04,.12,-3.57,.62],[8.46,.12,-3.57,.62],[-.12,.15,-6.6,.49],...Array.from({length:7},(_,i)=>[-4.44+i*1.98,-6.95,-29.1,.427])]){
   for(let j=0;j<6;j++){
     const a=range(.03,PI),h=y+range(.37,2.66)
     for(let i=0;i<9;i++){
       const t=a+range(-.31,.31),w=range(.019,.074)
       const p=[x+r*.902*cos(t),h+range(-.17,.24),z+r*.902*sin(t)]
       const q=add(p,[w*1.32*cos(t),w*.58,w*1.32*sin(t)])
       drum(p,q,w,w*.57,5,6,color(i%2?0xac9365:0xd7c799,.6,1.19),true)
     }
   }
 }
 // Oyster shells on damp sand, with radial ribs and varied lip profiles.
 for(let j=0;j<64;j++){
   const z=range(-4.6,9.7),x=range(-5.54,-2.93),y=ground(x,z)
   if(y<-.16||y>.44)continue
   const phi=rand()*TAU,l=range(.026,.094),tone=color(j%2?0xffdec3:0xfff9e6)
   let prev
   for(let i=0;i<=18;i++){
     const a=phi+(i-9)*.117,edge=l*(i%2?.955:1)
     const at=(r,h)=>[x+r*edge*cos(a),y+.009+h*edge,z+r*edge*sin(a)]
     const row=[at(0,.04),at(.47,i%2?.23:.285),at(1,.038)]
     if(i)for(let n=0;n<2;n++)quad(prev[n],prev[n+1],row[n+1],row[n],6,mul(tone,i%2?.771:1.031))
     prev=row
   }
 }
 // Fresh trail of dark bladder wrack and pale driftwood at the high-tide mark.
 for(let i=0;i<41;i++){
   let x=range(-5.8,-3.56),z=range(-4.7,9),y=ground(x,z)
   if(y>.64||y<.11)continue
   let p=[x,y+.018,z]
   if(i%3===0){
     const q=add(p,[.03,.03,range(.184,.45)])
     drum(p,q,.028,.013,6,2,[1.64,1.16,.79])
     drum(mix(p,q,.37),add(q,[-.119,.049,-.122]),.015,.006,5,2,[1.39,1.08,.72])
   }else leaf(p,range(0,TAU),.29,.083,.12,.125,5,[1.04,.68,.21],3)
 }
 // Relief of two waves interlacing around the keystone. Each strip has
 // a raised spine, worn bronze on its crest and dark turquoise in the cuts.
 const alloy=[1.85,1.69,1.34]
 for(let side of [-1,1]){
   for(let sign of [-1,1]){
     let last
     for(let i=0;i<=372;i++){
       const a=i*PI/372,r=3.063+.298*sign*cos(31*a)
       const at=(radius,h)=>[5.25+cos(a)*radius,3.67+sin(a)*radius,-4+side*h]
       const row=[at(r-.066,.982),at(r,1.086+.026*sin(31*a)*sign),at(r+.066,.982)]
       if(i){
         quad(last[0],row[0],row[1],last[1],10,[1.33,1.56,1.51],.05,.04,(i-1)/20)
         quad(last[1],row[1],row[2],last[2],9,alloy,.05,.04,(i-1)/20)
       }
       last=row
     }
   }
   for(let j=0;j<31;j++){
     const a=PI*(j+.5)/31
     if(abs(a-PI*.5)<.246)continue
     const pt=(r,h)=>[5.25+r*cos(a),3.67+r*sin(a),-4+side*h]
     drum(pt(3.063,1.056),pt(3.063,1.151),.087,.054,8,10,mul(white,2.08))
     drum(pt(3.868,.936),pt(3.868,1.024),.108,.052,8,9,alloy)
   }
 }
 // Carved scrolls on the two capitals and on the submerged portico.
 function scrolls(x,y,z,size){
   for(let side of [-1,1]){
     let last
     for(let i=0;i<=33;i++){
       const t=i/33,a=.5*PI-9.85*t,r=.34-.299*t
       let row=[]
       for(const [s,h] of [[-.067,0],[0,.114],[.067,0]]){
         row.push([x+side*(.655+(r+s)*cos(a))*size,y+(r+s)*sin(a)*size,z+h*size])
       }
       if(i)for(let j=0;j<2;j++)quad(last[j],row[j],row[j+1],last[j+1],j?1:9,j?mul(white,1.11):alloy,.05,.07,i*.05)
       last=row
     }
   }
   for(let i=-4;i<=4;i++){
     const a=i*.316,at=(r,f,h)=>[x+size*r*sin(a+f),y+size*(r*cos(a+f)-.284),z+size*h]
     const tip=at(.611-.045*abs(i),0,.019),root=at(.06,0,0),ridge=at(.363,0,.152)
     for(let k of [-1,1]){
       const edge=at(.345,k*.17,.018),tone=k>0?alloy:[1.13,.99,.86]
       tri(root,edge,ridge,9,tone);tri(ridge,edge,tip,9,tone)
     }
   }
 }
 for(let x of [2.04,8.46])scrolls(x,3.369,-2.596,.938)
 for(let i=-3;i<=3;i++)scrolls(tx+i*1.98,-2.91,-28.42,.637)
 // Portico dentils, a bronze frieze, and a stepped votive basin.
 for(let j=-20;j<=20;j++){
   if(j===-13||j===6||j===7)continue
   brick(tx+j*.336,-2.27,-27.837,.208,.252,.273,0,1,color(0xe2dac1,1.03,1.35))
 }
 for(let k of [-1,1]){
   for(let j=0;j<6;j++){
     const x=tx+k*(1.13+.807*j),r=.315-.046*j
     drum([x,-1.815+r,-27.817],[x,-1.815+r,-27.7],r,r*.93,16,9,alloy)
     drum([x,-1.815+r,-27.7],[x,-1.815+r,-27.658],r*.76,r*.49,16,10,mul(white,1.37))
   }
 }
 const basin=[[-8.21,1.61],[-7.956,1.61],[-7.934,1.189],[-7.736,1.14],[-7.696,.764],[-6.88,.64],[-6.76,.76],[-6.69,.821],[-6.33,1.206],[-6.242,1.218],[-6.246,1.041],[-6.592,.514],[-6.604,.002]]
 for(let i=1;i<basin.length;i++){
   const [[y,r],[Y,R]]=basin.slice(i-1,i+1)
   drum([tx,y,tz],[tx,Y,tz],r,R,48,[4,6,9].includes(i)?9:i===7?10:1,limestone,false,i===5?.14:0)
 }
 blocker(tx,tz,1.18,-6.24,-8.25)
 // Wheel-thrown amphorae. Each has an open mouth, a rolled rim, and paired handles.
 function amphora(x,y,z,h,angle){
   const body=[[0,.127],[.072,.148],[.104,.108],[.24,.194],[.495,.265],[.585,.263],[.62,.26],[.73,.199],[.79,.113],[.916,.111],[.933,.149],[.97,.141],[.985,.112],[.958,.086],[.811,.084],[.73,.109],[.46,.002]]
   const at=(t,w=0)=>[x+w*h*cos(angle),y+t*h,z+w*h*sin(angle)]
   const tone=color(0xff8347,1.06,1.52)
   for(let i=1;i<body.length;i++){
     const [t,r]=body[i-1],[T,R]=body[i]
     const col=i>12?mul(tone,i>14?.14:.39):[2,6,9,11].includes(i)?[.13,.207,.224]:tone
     drum(at(t),at(T),h*r,h*R,18,1,col,false,0,t*.527)
   }
   for(let k of [-1,1]){
     let last=at(.889,.107*k)
     for(let i=1;i<=11;i++){
       const a=i*.176,q=at(.732+.164*cos(a)+.037*sin(2*a),k*(.11+.186*sin(a)))
       drum(last,q,.026*h,.027*h,6,1,tone,false)
       last=q
     }
   }
   footprints.push([x,z,.26*h,.26*h])
   blocker(x,z,.206*h,y+h*.92,y)
 }
 for(let [x,z,h] of [[-2.47,-16.26,1.32],[-1.98,-16.13,.86],[4.58,-17.14,1.19],[4.14,-17.38,.82],[2.38,5.19,.935],[-1.03,4.19,.69],[.51,-3.28,.97],[-4.95,3.43,.45],[-5.19,3.52,.31]]){
   amphora(x,ground(x,z)-.05,z,h,range(-.82,.82))
 }
 for(let k of [-1,1])for(let i=0;i<3;i++)amphora(tx+k*(1.76+i*.58),-8.216,tz+range(-.8,1.09),range(.695,1.45),range(-1,1))
 // Alternating bronze and turquoise ribs on the votive bowl. A smaller
 // inverted rosette follows the hollow inside, down to a hammered boss.
 function lotus(x,y,z,n,r,top,span,ridge,face){
   const point=(a,w,h)=>[x+w*cos(a),y+h,z+w*sin(a)]
   for(let i=0;i<n;i++){
     const a=i*TAU/n
     let prev
     for(let j=0;j<=8;j++){
       const f=j/8,half=.935*PI/n*sin(f*PI)**.69+.0003
       const d=r+(top-r)*f,w=d+ridge*sin(f*PI)
       const row=[point(a-half,d,span*f),point(a,w,span*f),point(a+half,d,span*f)]
       if(j)for(let k=0;k<2;k++)quad(prev[k],row[k],row[k+1],prev[k+1],face===9&&i%2?10:face,k?[1.13,1.02,.91]:alloy,.07,.05,.07*j)
       prev=row
     }
   }
 }
 lotus(tx,-6.691,tz,34,.827,1.219,.363,.071,9)
 lotus(tx,-6.59,tz,31,.5,1.037,.35,-.039,9)
 lotus(tx,-7.735,tz,24,.812,.656,.853,.035,10)
 drum([tx,-6.611,tz],[tx,-6.53,tz],.51,.44,40,9,alloy)
 drum([tx,-6.534,tz],[tx,-6.502,tz],.274,.248,36,10,alloy)
 for(let i=0;i<36;i++){
   let a=i*TAU/36
   const at=(r,h)=>[tx+r*cos(a),h,tz+r*sin(a)]
   drum(at(1.171,-6.287),at(1.235,-6.287),.044,.036,7,10,alloy)
   for(let j=0;j<3;j++){
     const r=1.62+j*.155
     const pt=(v,s)=>[tx+v*cos(s),-8.174,tz+v*sin(s)]
     const b=a+.167
     quad(pt(r,a),pt(r+.15,a),pt(r+.15,b),pt(r,b),j===1?9:10,i%2?alloy:limestone,.112,.14)
   }
 }
 // Dendritic coral colonies and folded plate corals grow towards the light
 // along exposed ledges around the two central rows of columns.
 for(let [x,y,z,r] of [[5.62,-6.88,-19.25,.76],[5.59,-6.13,-21.24,.64],[4.32,-7.98,-18.21,.39],[-2.62,-6.48,-19.28,.64],[-2.58,-5.38,-17.21,.69],[1.09,-.893,4.27,.32],[6.32,-.91,2.31,.42]]){
   const side=x>2?-1:1,base=[x,y,z]
   const pigment=rgb(coral[floor(rand()*4)])
   for(let i=0;i<8;i++){
     const p=add(base,[side*r*range(.04,.32),r*range(-.25,.27),r*range(-.35,.32)])
     shelf(p,r*range(.26,.63),mul(pigment,range(.74,1.9)))
   }
   fan(add(base,[side*r*.31,r*.13,.048]),r*1.15,side*-.777,mul(pigment,1.25),8)
   for(let j=0;j<4;j++)sponge(add(base,[side*r*(.02+.064*j),r*.19,r*.195]),r*range(.21,.52),side*range(.1,.42))
 }
 // Fractured lintel ledges hold trailing laminaria and limestone sponges.
 seed=1934832
 for(const side of [-1,1]){
   for(let j=0;j<8;j++){
     const x=1.5+side*(1.38+.579*j),z=-27.759
     let last=[x,-1.93,z],len=range(.19,1.34)
     for(let n=1;n<13;n++){
       const next=[x+.07*sin(n*.51+j),-1.93-len*n/12,z+.067*sin(n*.4+j)]
       drum(last,next,.012,.01,4,6,[.12,.292,.152],false)
       leaf(next,n%2?.18:3.07,range(.063,.131),.052,.035,.137,5,[.86,.819,.44],3)
       last=next
     }
   }
   for(let i=0;i<6;i++){
     const u=range(-.5,.5),p=[1.5+side*(3.42+u),-8.31,-22.6-i*.836]
     fan(p,range(.43,.894),side*.23,color(i%2?0xfe6f33:0xc13e48,.95,1.39),5)
     sponge(add(p,[.132,0,.28]),range(.12,.51),side*.28)
   }
 }
 // Three outer sites share the same stratified shore and descent profile.
 seed=793910
 const brass=mul(white,1.45)
 function grove(x,z,a,b,avoid){
   for(let j=0;j<37;j++){
     const ang=TAU*j/37
     if(avoid(ang))continue
     const X=x+cos(ang)*a,Z=z+sin(ang)*b,Y=ground(X,Z),r=range(.28,1.39)
     rock(X,Y+.18,Z,r,r*range(.55,1.2),r*.9,2,color(0xddd3c7),7,true)
     if(j%3===0)palm(x+.72*a*cos(ang),z+.72*b*sin(ang),range(4.6,7.5),1.9*cos(ang),1.32*sin(ang))
     for(let n=0;n<3;n++){
       const q=range(.47,.79),X=x+cos(ang)*a*q,Z=z+sin(ang)*b*q
       for(let i=0;i<7;i++){
         const r=range(.45,1.51)
         leaf([X,ground(X,Z)-.06,Z],i*2.4,r,.44*r,r*range(1,1.8),.74*r,5,color(0xbdff98),4)
       }
     }
   }
   for(let j=0;j<180;j++){
     let angle=range(0,TAU),d=range(.65,1.28)
     const px=x+cos(angle)*a*d,pz=z+sin(angle)*b*d,size=range(.024,.163)
     rock(px,ground(px,pz)+size*.23,pz,size,size*.56,size*.8,2,color(0xeee0d1),4)
   }
 }
 grove(39,-4,10.5,13.2,a=>a>.99&&a<2.44)
 grove(-39,30,10,8.8,a=>a>.39&&a<2.62)
 // The Pharos. Tapered ashlar drums, projecting cornices, open lantern and dome.
 {
   const x=39,z=-4
   const shaft=(y,h,r,s,m=1,c=limestone)=>drum([x,y,z],[x,y+h,z],r,s,32,m,c)
   for(let j=0;j<6;j++){
     const y=.92+j*.265,r=4.83-j*.322
     shaft(y,.26,r,r,1,mul(white,1.12));blocker(x,z,r,y+.26,y)
   }
   blocker(x,z,2.58,12.5)
   for(let j=0;j<17;j++){
     const y=2.51+j*.52,r=2.83-.077*j
     shaft(y,.515,r,r-.062,1,color(0xfff4dd,1.15,1.36))
     if(j%6===0||j===16)shaft(y,.136,r+.08,r+.11,9,brass)
   }
   for(let j=0;j<12;j++){
     const a=j*TAU/12
     const pt=(r,y)=>[x+r*sin(a),y,z+r*cos(a)]
     drum(pt(2.82,2.68),pt(1.58,11.25),.15,.103,9,8,limestone)
     if(j%2)for(let y of [5.9,9.2]){
       brick(...pt(2.83-(y-2.5)*.148,y),.26,1.01,.09,a,6,[.041,.082,.091])
     }
     drum(pt(1.76,11.86),pt(1.76,14.07),.109,.092,9,9,brass)
   }
   shaft(11.27,.45,1.62,2.34);shaft(11.72,.21,2.4,2.4,10,brass)
   shaft(11.94,.11,2.44,2.44,9,brass)
   shaft(12.05,.51,.79,.61,9,brass)
   shaft(12.53,1.41,.594,.48,6,[3.91,2.42,.71])
   shaft(13.98,.23,2.3,2.26,9,brass)
   for(let j=0;j<8;j++)shaft(14.2+j*.223,.229,2.15*cos(j*.195),2.15*cos((j+1)*.195),10,[1.63,1.7,1.75])
   shaft(15.91,1.33,.18,.014,9,brass)
   for(let side of [-1,1]){
     for(let j=0;j<4;j++){
       const px=x+side*2.65,pz=z+6.1+j*2.18
       pillar(px,ground(px,pz)-.14,pz,j===1&&side<0?1.2:3.3,.29,j===1&&side<0)
     }
   }
 }
 // Brass celestial instrument on a stepped mosaic plinth on the western shoal.
 {
   const x=-39,z=30,y=5.2
   for(let j=0;j<5;j++){
     const r=4.06-.45*j,b=.94+.24*j
     drum([x,b,z],[x,b+.238,z],r,r,36,j===4?10:1,j===4?brass:limestone)
     blocker(x,z,r,b+.238,b)
   }
   drum([x,2.13,z],[x,2.75,z],1.31,.72,24,9,brass)
   blocker(x,z,1.34,7.38,2.07)
   seal(x,y,z,.89)
   for(const [r,a,b] of [[2.57,0,0],[2.23,.95,.49],[2.03,-.58,-.95],[1.69,1.39,-.69]]){
     const point=(t,R)=>[x+R*(cos(t)*cos(a)+sin(t)*sin(a)*sin(b)),y+R*sin(t)*cos(b),z+R*(-cos(t)*sin(a)+sin(t)*cos(a)*sin(b))]
     for(let i=0;i<56;i++){
       let t=i*TAU/56
       drum(point(t,r),point(t+TAU/56,r),.071,.071,7,9,[1.85,1.66,1.37],false)
       if(a===0)drum(point(t,r+.036),point(t,r+(i%7?.164:.353)),.057,.013,6,9,brass)
     }
   }
   for(let j=0;j<10;j++){
     const a=j*.424-.35,X=x+cos(a)*5.6,Z=z-sin(a)*5.6
     pillar(X,ground(X,Z)-.25,Z,range(2.5,5.68),.38,j%4!==0)
   }
 }
 // Flooded processional street, broken lintels and branching red corals.
 for(let j=0;j<6;j++){
   const x=29,z=-39-j*3.88
   for(let side of [-1,1]){
     const px=x+side*3.42
     pillar(px,-11.91,z,7.28,.56,false)
     brick(px,-4.43,z,1.66,.52,2.24,0,8,limestone,0,true)
     if(j%2===0)brick(px,-4.13,z-1.32,1.25,.33,3.83,0,1,limestone,0,true)
     for(let k=0;k<3;k++){
       const X=px+side*range(.41,2.8),Z=z+range(-1.82,1.82)
       const Y=ground(X,Z),r=range(.47,1.42)
       rock(X,Y,Z,r,r,r,8,limestone,7,true)
       if(k===0)fan([X,Y+r*.74,Z],1.28,range(-.7,.7),color(0xfe6139,1.1,1.6),5)
       else sponge([X,Y+r*.76,Z],.64,.31)
     }
   }
   if(j!==2){
     archRing(x,-4.53,z,2.68,3.64,.94,19,limestone,.006)
     archRing(x,-4.53,z,2.8,3.43,1.012,24,lapis,0)
     archRing(x,-4.53,z,2.65,2.81,1.09,24,gold,0)
     for(let k=-3;k<=3;k++){
       const y=-4.53+sqrt(3.25**2-k*k)
       brick(x+k,y,z,.97,1.15,.86,0,8,limestone,0,true)
     }
   }
   for(let i=-2;i<=2;i++)for(let k=0;k<3;k++){
     const X=x+i*1.22,Z=z-k*1.29
     if(rand()<.18)continue
     brick(X,ground(X,Z)+.05,Z,1.188,.235,1.255,0,k===2?8:1,color(0xf5ecd5),range(-.066,.066))
   }
 }
 // The extended west and southern shelves have their own dive sites.
 for(const [x,z] of [[-57,-16],[39,42]]){
   const b=ground(x,z)
   const west=x<0
   for(let j=0;j<(west?14:10);j++){
     const a=TAU*j/(west?14:10)
     const X=x+5*cos(a),Z=z+4*sin(a)
     const h=west?range(2.3,7):range(2.3,4.6)
     if(j!==3&&j!==4&&j!==2)pillar(X,ground(X,Z)-.53,Z,h,.36,j%3===0)
     for(let k=0;k<4;k++){
       const u=X+range(-2.5,2.5),v=Z+range(-2.5,2.5),y=ground(u,v),r=range(.24,1.12)
       rock(u,y,v,r,r*.61,r,8,limestone,7)
       if(k===0)fan([u,y+r*.4,v],.88,range(-.8,.8),color(0xff5930),4)
     }
   }
   for(let j=0;j<4;j++){
     const size=5-j*.85
     brick(x,b+.21*j,z,size,.27,size,j*.043,8,limestone)
   }
   for(let i=0;i<11;i++){
     const a=TAU*i/11
     brick(x+1.15*cos(a),b+.86,z+1.15*sin(a),.26,.19,.54,-a,9,gold)
   }
   if(west)archRing(x,b+2.38,z-1.4,1.61,2.17,.68,19,limestone,.009)
 }
 // Detailed foliage and eroded outcrops on the newly reachable coast.
 for(const [u,v,a,b,peak] of keys){
   for(let i=0;i<(a>10?9:4);i++){
     const t=TAU*i/9+.19,d=range(.44,.82),x=u+a*d*cos(t),z=v+b*d*sin(t)
     if(ground(x,z)>.31&&!(abs(x-u)<2.6&&z>v))palm(x,z,range(4.1,7.6),cos(t)*1.64,sin(t)*1.64)
   }
   for(let j=0;j<30;j++){
     const t=range(0,TAU),d=range(.52,1.24),x=u+a*d*cos(t),z=v+b*d*sin(t)
     if(abs(x-u)<3.4&&z>v)continue
     const r=range(.39,1.53)
     rock(x,ground(x,z),z,r,r*range(.43,1.18),r*.86,2,limestone,6,true)
   }
 }
 for(let i=-3;i<=3;i++){
   const x=-91+i*1.67,z=-12+cos(i*2)*2
   rock(x,ground(x,z)-1,z,2,range(6,12),2.1,2,limestone,9,true)
 }
 for(const [x,z] of [[88,48],[-39,83]]){
   const base=ground(x,z)
   for(let i=-1;i<=1;i+=2)for(let j=0;j<3;j++){
     const px=x+3.14*i,pz=z+3.2-j*3.2,y=ground(px,pz)
     pillar(px,y-.37,pz,j===2?range(2,4):base-y+(x>0?7:4),.46,j===2)
   }
   if(x>0)for(const dz of [3.2,0])brick(x,base+6.8,z+dz,7.88,.81,1.31,0,8,limestone)
   else{
     for(const s of [-1,1])brick(x+s*1.97,base+.94,z,.55,2.78,.82,0,8,limestone,0,true)
     archRing(x,base+2.26,z,1.73,2.21,.73,23,limestone,.013)
   }
 }
 for(const [u,v,a,b] of keys)for(let j=0;j<40;j++){
   const t=range(0,TAU),d=range(.23,.83),x=u+a*d*cos(t),z=v+b*d*sin(t),y=ground(x,z)
   if(y<.52||abs(x-u)<2.77&&z>v-3)continue
   const len=range(.48,1.43)
   for(let k=0;k<7;k++)leaf([x,y-.09,z],k*2.4+t,len,len*.32,len*1.16,len*range(.64,1.31),5,color(0xb1ee6d),4)
 }
 // Broken stone aqueduct with gaps to swim through.
 for(let i=-3;i<=3;i++){
   const x=12+6*i,z=-95
   if(i!==-2){
     archRing(x,-6.31,z,2.35,3.03,1.34,23,limestone,.009)
     for(const k of [-1,1])brick(x+k*2.68,-8.87,z,.71,5.27,1.51,0,8,limestone,0,true)
     brick(x,-3.19,z,5.94,.44,1.62,0,8,limestone)
   }
   for(let j=0;j<9;j++){
     const X=x+range(-3,3),Z=z+range(-3,5),Y=ground(X,Z),r=range(.18,1)
     rock(X,Y,Z,r,r*.71,r*.86,8,limestone,6)
     if(j<2)fan([X,Y+.38*r,Z],.92,range(-.9,.9),color(0xe6683e),4)
   }
 }
 addGate(tri,solids)
 archway(tri,solids,false)
 landmarks(tri,solids,footprints,ground,false)
 const vertices=data.slice(0,index)
 const geometry=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(vertices,9)
 for(const [name,length,offset] of [['position',3,0],['uv',2,3],['albedo',3,5],['surface',1,8]])
   geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,length,offset))
 geometry.computeBoundingSphere()
 return {geometry,vertices,solids,terrainEnd,shadowStart,footprints}
}
let world
export const getWorld=()=>world??=generate()
