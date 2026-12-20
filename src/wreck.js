import {BufferGeometry,InterleavedBuffer,InterleavedBufferAttribute} from 'three'
import {bed,half,top,seabed,fieldBounds,wreckSolids} from './expedition.js'
const {sin,cos,PI,hypot,max,min,floor,pow}=Math
const tau=2*PI
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const scale=(a,b)=>[a[0]*b,a[1]*b,a[2]*b]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>scale(a,1/max(.00001,hypot(...a)))
const diff=(a,b)=>add(a,scale(b,-1))
const mix=(a,b,t)=>add(a,scale(diff(b,a),t))
// Surface numbers 11-16 distinguish oxidized hull, faded paint, cast iron,
// silted teak, abyssal ooze and dark openings in the deep-water material.
const iron=[.49,.25,.126],hull=[.365,.225,.177],teak=[.413,.318,.255],bone=[.666,.585,.473]
const black=[.024,.033,.034],bronze=[.506,.435,.228],rust=[.641,.272,.093]
let model
export function getWreck(){
 if(model)return model
 let seed=19120415,at=0,buf=new Float32Array(27*524288)
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const rng=(a,b)=>a+(b-a)*random()
 const tone=(t,a=.69,b=1.13)=>scale(t,rng(a,b))
 function put(p,t,m,u,v){
   if(at+9>buf.length){const b=new Float32Array(buf.length*1.5);b.set(buf);buf=b}
   buf[at++]=p[0];buf[at++]=p[1]+seabed;buf[at++]=p[2]
   buf[at++]=u;buf[at++]=v;buf[at++]=t[0];buf[at++]=t[1];buf[at++]=t[2];buf[at++]=m
 }
 function tri(a,b,c,t,m=11){put(a,t,m,0,0);put(b,t,m,1,0);put(c,t,m,1,1)}
 function quad(a,b,c,d,t,m=11){tri(a,b,c,t,m);tri(a,c,d,t,m)}
 function box(x,y,z,w,h,d,c=iron,m=11,yaw=0,roll=0){
   function p(i,j,k){
     const a=i*w*.5*cos(roll)-j*h*.5*sin(roll)
     return [x+a*cos(yaw)+k*d*.5*sin(yaw),y+.5*(j*h*cos(roll)+i*w*sin(roll)),z-a*sin(yaw)+k*d*.5*cos(yaw)]
   }
   const a=p(-1,1,-1),b=p(1,1,-1),e=p(-1,1,1),f=p(1,1,1),g=p(-1,-1,-1),l=p(1,-1,-1),o=p(-1,-1,1),q=p(1,-1,1)
   quad(a,b,f,e,c,m);quad(g,l,q,o,scale(c,.61),m);quad(a,g,l,b,c,m);quad(e,o,q,f,c,m)
   quad(a,e,o,g,c,m);quad(b,l,q,f,c,m)
 }
 function tube(a,b,r,R=r,c=iron,n=8,m=13,cap=true){
   const t=unit(diff(b,a)),u=unit(cross(t,Math.abs(t[1])<.88?[0,1,0]:[0,0,1])),v=cross(t,u)
   let A=add(a,scale(u,r)),B=add(b,scale(u,R))
   for(let i=1;i<=n;i++){
     const theta=i*tau/n,w=add(scale(u,cos(theta)),scale(v,sin(theta)))
     const C=add(a,scale(w,r)),D=add(b,scale(w,R))
     quad(A,B,D,C,c,m)
     if(cap){tri(a,A,C,c,m);tri(b,D,B,c,m)}
     A=C;B=D
   }
 }
 function rope(a,b,sag,r,c=iron,n=14){
   let last=a
   for(let i=1;i<=n;i++){
     const p=mix(a,b,i/n);p[1]-=sag*sin(PI*i/n)
     tube(last,p,r,r,c,5,13,false);last=p
   }
 }
 function icicle(p,l,r){
   let q=add(p,[rng(-.046,.046),-l*.41,rng(-.055,.055)])
   const c=tone(rust,.54,1.39)
   tube(p,q,r,r*.66,c,4,13,false)
   tube(q,add(p,[rng(-.06,.06),-l,rng(-.05,.05)]),r*.71,.002,c,4,13,false)
 }
 function beard(a,b,len=.9,n=9){
   for(let i=0;i<n;i++)icicle(mix(a,b,random()),rng(.045,len)*rng(.18,1.1),rng(.018,.087))
 }
 function disk(p,N,r,c=iron,m=13,n=13){tube(p,add(p,scale(N,.036)),r,r*.992,c,n,m)}
 function porthole(p,N,r){
   const q=add(p,scale(N,.027))
   disk(p,N,r*1.26,tone(iron),13)
   disk(q,N,r,black,16)
   if(random()>.43)beard(add(q,[-.044,-r,0]),add(q,[.044,-r,0]),.39,3)
 }
 function rail(a,b,count,bend=.09,h=1.01){
   let last
   for(let k=0;k<=count;k++){
     const p=mix(a,b,k/count),up=[rng(-bend,bend),h+rng(-.04,.04)-bend*.25,rng(-bend,bend)]
     tube(p,add(p,up),.051,.042,iron,6)
     const points=[.31,.63,1].map(t=>add(p,scale(up,t)))
     if(last){
       for(let j=0;j<3;j++)tube(last[j],points[j],j===2?.047:.027,j===2?.047:.027,j===2?bone:iron,5,13,false)
       if(random()>.27)beard(last[0],points[0],.67,5)
     }
     last=points
   }
 }
 // Terrain is densest close to the wreck. The distant abyss uses large
 // triangles, and the material adds much smaller, world-aligned sediment.
 const grid=[]
 for(let j=-202;j<=202;j++)grid.push(j*2.1)
 const row=z=>{
   const line=[]
   for(let i=-67;i<=67;i++){
     const x=i*1.34*(1+.045*max(0,Math.abs(i)-44))
     line.push([x,bed(x,z)-seabed,z])
   }
   return line
 }
 let prev
 for(const z of grid){
   const line=row(z)
   if(prev)for(let i=1;i<line.length;i++)quad(prev[i-1],prev[i],line[i],line[i-1],[.34,.344,.303],15)
   prev=line
 }
 const terrainEnd=at/9
 function wall(s,h,side,out=0){
   const w=half(s),t=max(0,1-h/16)
   return [side*(w*(1-t*t*.106)+out+.06*sin(.7*s+h*.52)),h,365-s-.121*(14-h)*Math.exp(-s*.14)]
 }
 const deck=(s,side=1,dy=0)=>wall(s,top(s)+dy,side,.018)
 // The sheer narrows to a sharp, almost vertical stem. Rows of individual
 // shell plates recede toward the damaged midships end.
 for(let side of [-1,1]){
   for(let j=0;j<=13;j++){
     const y=-2+j*1.295
     for(let i=0;i<138;){
       const e=min(138,i+(i<12?1:i<40?3:5)),lim=top(i)
       if(y<lim){
         let high=min(lim,y+1.287),end=min(top(e-.0001),y+1.287)
         const b=j%2*.035
         const A=wall(i,y,side,b),B=wall(e,y,side,b),C=wall(e,end,side,b),D=wall(i,high,side,b)
         if(i>123&&random()>.41){C[1]-=rng(.4,4.1);C[0]+=rng(-2,3);D[2]-=rng(0,4)}
         quad(A,B,C,D,tone(j<4?[.414,.158,.101]:hull,.87,1.14))
         if(j>5&&i<78){
           tube(D,C,.021,.02,tone(iron),4,13,false)
           if(random()>.5)beard(D,C,1.07,4)
         }
       }
       i=e
     }
   }
   for(let s=0;s<137;s++){
     const y=top(s),a=deck(s,side),b=wall(s+1,top(s+.999),side,.018)
     quad([0,y,365-s],a,b,[0,b[1],364-s],tone(teak,.84,1.06),14)
     const c=add(a,[side*.084,-.22,0]),d=add(b,[side*.084,-.22,0])
     quad(a,b,d,c,tone(bone),12)
     if(s<57)beard(c,d,1.26,9)
     if(s===32||s===51)quad([0,10.14,364-s],[b[0],10.14,364-s],[b[0],13,364-s],[0,13,364-s],iron)
   }
   for(let s=5;s<130;s+=1.75){
     for(let j=0;j<3;j++){
       if(s<12&&j!==1||s<16&&j===2||s>33&&s<51&&j===2)continue
       const y=5.96+j*2.49+.29*cos(.084*s),N=unit([side,0,max(0,.34-s*.0038)])
       porthole(wall(s,y,side,.103),N,j===2?.208:.153)
     }
   }
   // Missing port railing and bent stanchions, with deposits hanging off the gunwales.
   for(let s=0;s<32;s+=2){
     if(side===1&&s>=4&&s<=8)continue
     rail(deck(s,side),deck(s+2,side),2,s>24?.23:.048)
   }
   rail(deck(33,side),deck(49,side),14,.38)
   const n=unit([side,0,.33])
   const hole=wall(5.16,10.42,side,.114)
   disk(hole,n,.97,tone(iron),13,28);disk(add(hole,scale(n,.04)),n,.78,black,16,26)
   // Anchor shank, crown and flukes seated in the hawse.
   const head=add(hole,scale(n,.44)),toe=add(head,[.54*side,-2.23,-.44])
   tube(head,toe,.226,.265,bronze,10)
   tube(add(toe,[0,0,-1.46]),add(toe,[0,0,1.46]),.25,.27,bronze,11)
   for(let k of [-1,1]){
     const t=add(toe,[0,0,k*1.32])
     tube(t,add(t,[side*.13,.88,k*.118]),.37,.04,tone(iron),6)
     beard(t,add(t,[0,0,-k*.4]),.94,7)
   }
   // Fairleads, bitts, deck winches and through-deck hawse pipes.
   for(let s of [7,11,17,23,29]){
     const w=half(s)-.71,y=top(s),x=side*w,z=365-s
     box(x,y+.087,z,.81,.174,1.81)
     for(let k of [-1,1]){
       tube([x,y,z+.42*k],[x,y+.65,z+.42*k],.194,.177,tone(iron),12)
       tube([x,y+.62,z+.42*k],[x,y+.75,z+.42*k],.244,.257,tone(bone),12)
     }
   }
   for(let s of [14,19,26]){
     const x=side*(s*.121),z=365-s,y=top(s)
     box(x,y+.18,z,1.81,.36,1.74)
     tube([x,y+.22,z],[x,y+1.01,z],.59,.415,tone(iron),18)
     for(let k=0;k<4;k++)tube([x,y+.34+k*.22,z],[x,y+.41+k*.22,z],.625,.64,tone(bronze),20)
   }
   for(let k=0;k<58;k++){
     const s=4+k*.32,x=side*(.39+s*.085),z=365-s,y=top(s)+.124
     const w=k%2?.086:.157
     tube([x,y,z],[x+side*.022,y-.01,z-.325],w,w,tone(iron),7)
   }
 }
 tube([0,-1,363.1],[0,14.41,365],.29,.23,iron,12)
 disk([0,12.42,364.98],[0,0,1],.42,iron);disk([0,12.42,365.03],[0,0,1],.31,black,16)
 rail([-.19,14.38,365],[.19,14.38,365],1)
 tube([0,14.26,364.1],[0,16.48,364.48],.106,.048,iron)
 rope([0,16.41,364.47],[3.53,14.93,354],.42,.022)
 box(0,14.02,343,3.45,.51,3.9)
 for(let x=-1.55;x<=1.56;x+=.24)box(x,14.32,343,.145,.054,3.67,teak)
 // Collapsed mast, stays and cargo handling gear.
 tube([0,10.27,326],[2,22.86,275],.56,.23,tone(iron),18)
 for(let i=0;i<48;i++){
   let t=i/48,x=t*2,y=10.27+12.59*t,z=326-51*t
   tube([x-.51,y+.5,z],[x+.51,y+.5,z],.038,.038,iron,5,13,false)
 }
 for(let side of [-1,1]){
   rope([2,22.86,275],[side*8,11,323],4.3,.037)
   rope([1,17,300],[side*6,13.51,335],2.3,.05)
   tube([side*5,10,321],[side*5,14,321],.68,.48,iron,12)
   tube([side*5,13.6,321],[side*9,12.34,331],.25,.16,iron,8)
 }
 // Promenade and bridge casings. Window openings have actual recesses,
 // collapsed returns, silted ledges and frames standing proud of the shell.
 for(let k=0;k<4;k++){
   let y=13.07+k*2.52,w=13.85-.53*k-Math.max(0,k-1)*1.32
   let front=313-k*1.74,back=231+k*1.23
   box(0,y,front-(front-back)/2,2*w,.27,front-back,tone(bone),12)
   for(let side of [-1,1]){
     for(let j=0;j<39;j++){
       const z=front-j*2.01-1
       if(z<back||j>31&&random()>.61)continue
       let x=side*(w-.44),shift=j>27?rng(-.61,.28):0
       box(x,y+.57+shift,z,.17,1.03,2,tone(bone),12)
       box(x,y+2.293+shift,z,.19,.47,2,tone(bone),12)
       box(x,y+1.54+shift,z+.819,.22,1.39,k===3?.5:.222,tone(bone),12)
       box(x-side*.31,y+1.54+shift,z,.06,1.44,2,black,16)
       if(j<20)beard([x+side*.1,y+2.04,z-.81],[x+side*.1,y+2.04,z+.74],.61,4)
       if(k===2&&j%4===0&&j<27)rail([x+side*.45,y+2.46,z],[x+side*.45,y+2.46,z-7.89],6,.38)
     }
   }
   box(0,y+.55,front,2*w,1.16,.28,bone,12)
   box(0,y+2.33,front,2*w,.39,.25,tone(bone),12)
   box(0,y+1.58,front-.46,2*w,1.37,.12,black,16)
   for(let i=-9;i<=9;i++)box(i*w/9,y+1.6,front,.207,1.22,.25,tone(bone),12)
   beard([-w,y+2.118,front+.119],[w,y+2.118,front+.119],.98,99)
 }
 box(0,23.17,279,18,.25,56,tone(teak),14)
 for(let side of [-1,1])for(let i=0;i<11;i++){
   const x=side*11.15,z=300-i*4.58,h=rng(1.4,3.6),t=[x+side*rng(.37,2.4),20.88+h,z+rng(-1,1)]
   tube([x,20.61,z],t,.17,.107,tone(bone),8)
   rope(t,[x+side*1.53,20.9,z-2.65],.83,.036)
 }
 // Funnel apertures with torn, folded rims.
 for(let z of [285,255]){
   for(let j=0;j<32;j++){
     const edge=(i,r,h)=>[r*3.56*sin(i*tau/32),23.31+h,z+r*4.6*cos(i*tau/32)]
     quad(edge(j,1,0),edge(j+1,1,0),edge(j+1,1,.86+.42*cos(j+1)),edge(j,1,.86+.42*cos(j)),tone(iron))
     tri([0,23.32,z],edge(j,1,0),edge(j+1,1,0),black,16)
   }
 }
 // Jagged break, terminal girders, crumpled stern and exposed shafts.
 for(let i=0;i<154;i++){
   const x=rng(-13.7,13.7),y=rng(.1,18.6),z=rng(224,234)
   box(x,y,z,rng(.18,4.9),rng(.095,.37),rng(2,11),tone(iron),11,rng(-.66,.66),rng(-.87,.68))
   if(i%4===0)rope([x,y,z],[x+4,y-2,z-2],3.25,.064)
 }
 for(let j=0;j<8;j++)for(let k=0;k<26;k++){
   let z=-355+k*3.68,y=2+j*1.776+.79*sin(.22*z+j),w=min(14,3+2.7*Math.sqrt(k))
   const x=6+1.33*sin(j*.53+k*.2)
   box(x,y,z,2*w,.35,4.1,tone(j>5?bone:hull),j>5?12:11,rng(-.08,.08),rng(-.23,.22))
   for(let side of [-1,1]){
     if(random()>.24)box(x+side*w,y+.26,z,.37,rng(1.2,3.34),4.32,tone(hull),11,rng(-.3,.3),rng(-.52,.54))
     if(j>4&&random()<.55)rail([x+side*w,y,z],[x+side*w,y+.65,z+3.11],3,.84)
   }
 }
 for(let i=0;i<348;i++)box(rng(-8,19),rng(2,16),rng(-317,-259),rng(1,9),rng(.15,1),rng(1,4),tone(iron),11,rng(-2,2),rng(-1,1))
 for(let x of [-2,14]){
   tube([x,4,-360],[x,4,-343],.644,.81,iron,19)
   tube([x,4,-361.2],[x,4,-359],.277,.88,bronze,27)
   for(let j=0;j<3;j++){
     const point=(t,u)=>{const a=tau*j/3+.36+.55*t+u*.39*sin(t*2.96),r=.45+3.19*t
       return [x+r*cos(a),4+r*sin(a),-360+u*.48*sin(PI*t)+.19*t]}
     for(let k=0;k<16;k++)for(let l=0;l<5;l++){
       const t=k/16,u=l*.4-1
       quad(point(t,u),point(t+.0625,u),point(t+.0625,u+.4),point(t,u+.4),bronze,13)
     }
   }
 }
 for(let [x,z] of [[-7,-2],[3,-4],[11,-11],[-18,8]]){
   tube([x,1.83,z-2],[x,1.83,z+2],2.48,2.48,tone(iron),28)
   for(let j=-1;j<=1;j++)porthole([x+j*1.39,1.717,z+2.034],[0,0,1],.54)
   for(let j=-3;j<=3;j++)tube([x,1.83,z+.54*j],[x,1.83,z+.54*j+.08],2.51,2.51,tone(iron),24,13,false)
 }
 for(let i=0;i<3200;i++){
   const x=rng(-1,1)*rng(15,101),z=i<1250?rng(-363,380):i<2250?rng(195,374):rng(-377,-216)
   const y=bed(x,z)-seabed
   const r=rng(.09,1.96)*(i%7?.36:1.17)
   box(x,y+r*.077,z,r,r*.154,r*rng(.43,2.29),tone(i%4?iron:bone),11,rng(-3,3),rng(-.52,.79))
 }
 // Engraved name on the shoulders, patched bow strakes and rivet heads.
 const letters={T:[[0,1,1,1],[.5,1,.5,0]],I:[[.2,1,.8,1],[.5,1,.5,0],[.2,0,.8,0]],A:[[0,0,.5,1],[.5,1,1,0],[.24,.42,.76,.42]],N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]],C:[[1,.92,.22,1],[.22,1,0,.77],[0,.77,0,.23],[0,.23,.22,0],[.22,0,1,.08]]}
 for(const side of [-1,1]){
   for(const [i,c] of Array.from('TITANIC').entries()){
     const p=(u,v)=>wall((side===1?i+u*.68:7-i-u*.68)*.835+7.45,11.62+v*.82,side,.163)
     for(const [a,b,C,d] of letters[c])tube(p(a,b),p(C,d),.053,.054,tone([.839,.674,.439]),6,12,false)
   }
   for(let j=0;j<7;j++)for(let i=0;i<83;i++){
     let s=1+i*.29,y=4.31+1.295*j
     if(s>6&&y>11)continue
     const p=wall(s,y,side,.08)
     tube(p,add(p,[side*.047,0,.014]),.041,.026,iron,5)
   }
   for(let j=0;j<12;j++){
     const s=rng(2,27)
     beard(wall(s,12.87,side,.144),wall(s+.62,12.87,side,.144),1.95,13)
   }
   for(let k=0;k<92;k++){
     const s=rng(58,123),y=rng(13.28,18.4),z=365-s
     const x=side*rng(12.47,13.78)
     rope([x,y+1.71,z],[x+side*.22,y+.51,z+2.87],rng(.16,1.6),.027)
     beard([x,y+.53,z],[x,y+.53,z+1.9],1.38,9)
   }
 }
 // Inboard lifeboat davits and twisted spans of collapsed bridge plating.
 for(let k=0;k<41;k++){
   let x=rng(-10.1,10.1),z=rng(297,307)
   box(x,rng(22.94,23.53),z,rng(1.4,5.6),rng(.08,.41),rng(.53,2.46),tone(k%3?iron:bone),11,rng(-2,2),rng(-.57,.57))
 }
 // Crush the bridge wing, boat deck, and the aft edges of the upper
 // promenade together. Every shared vertex gets the same displacement.
 for(let i=terrainEnd*9;i<at;i+=9){
   let x=buf[i],h=buf[i+1]-seabed,z=buf[i+2]
   if(z<222||z>316||h<14)continue
   const k=min(1,(h-14)*.16)
   const front=min(1,max(0,(z-298)/7))
   const collapse=k*(.23+.31*sin(.68*x+.7)+.19*sin(.36*z+1.66*x)+front*(.77+.31*cos(x*1.53))+.64*max(0,1-.29*Math.abs(x-4.6)))
   buf[i+1]-=collapse
   buf[i]+=.31*k*sin(h*1.19+.58*z)
   buf[i+2]-=k*(.31+.76*front)*cos(x*.73+h*.49)
 }
 // Corroded stanchions and trusses above the last intact decks.
 for(const side of [-1,1]){
   for(let j=0;j<15;j++){
     const x=side*(8.9+.42*sin(j*1.71)),z=302-j*3.41
     const base=[x,21.94,z],over=[x+.88*side,23.32+sin(j),z-.22]
     tube(base,over,.071,.051,tone(iron),6)
     const end=add(over,[.34*side,rng(-1.47,.43),-3.24])
     tube(over,end,.097,.075,tone(iron),6)
     if(j%4!==0)beard(over,end,.86,7)
     if(j%2)rope(over,[x-side*3.4,22.71,z+.23],1.64,.042)
   }
   for(let j=0;j<18;j++){
     const x=side*rng(2.5,10.5),z=rng(305.3,312)
     const a=[x,20.03,z],b=[x+side*rng(.34,1.6),rng(20.3,22.76),z+.69]
     tube(a,b,.135,.104,tone(iron),5)
     if(j%2===0)rope(b,[x-2*side,20.55,z+1.17],1.77,.049)
   }
   // Torn stern framing with several runs of sagging rail and cable.
   for(let j=0;j<22;j++){
     const x=6+side*rng(5.97,12.4),z=-266-j*3.34
     const a=[x,12.33,z],b=add(a,[rng(-2,2),rng(1,6),rng(-2,2)]),d=add(b,[side*.75,rng(-1.3,1.3),-3.41])
     tube(a,b,.17,.12,tone(iron),6)
     tube(b,d,.15,.097,tone(iron),5)
     rope(b,add(d,[0,0,-4.17]),rng(.59,3),.064)
     beard(b,d,1.1,13)
     if(j%3===0)rail(b,d,3,.87)
   }
 }
 // Broken conduit and fractured plates scattered over the boat deck.
 for(let j=0;j<73;j++){
   const x=rng(-8.48,8.48),z=rng(255,301)
   if(Math.abs(x)<4.2&&(Math.abs(z-285)<5||z<260))continue
   const a=[x,rng(22.1,23.28),z]
   const b=add(a,[rng(-1.03,1.83),rng(-.36,1.12),rng(-4,1)])
   tube(a,b,.08,.066,tone(iron),6)
   if(j%3===0)box(x,22.97,z,1.94,.17,3.4,tone(iron),11,rng(0,3),rng(-.57,.57))
 }
 const vertices=buf.slice(0,at)
 const geometry=new BufferGeometry(),buffer=new InterleavedBuffer(vertices,9)
 for(const [key,n,k] of [['position',3,0],['uv',2,3],['albedo',3,5],['surface',1,8]])geometry.setAttribute(key,new InterleavedBufferAttribute(buffer,n,k))
 return model={vertices,geometry,solids:wreckSolids,terrainEnd}
}
