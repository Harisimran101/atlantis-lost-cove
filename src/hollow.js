import {cisterns} from './cisterns.js'
import * as T from 'three'
import {course,floorAt,widthAt,headroom,mouths} from './depths.js'
const {sin,cos,PI,abs}=Math,tau=2*PI
const metal=[.33,.395,.43],bronze=[.742,.422,.18],bone=[.814,.835,.774],dark=[.097,.135,.158],teal=[.13,1.24,1.35],amber=[1.55,.578,.12],pearl=[1.1,1.32,1.37]
const tint=(c,l)=>c.map(v=>v*l)
function kit(tri,m){
 let state=m?8331:5021
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const face=(a,b,c,d,color,type=25)=>{tri(a,b,c,type,color);tri(c,d,a,type,color)}
 function box(x,y,z,w,h,d,c,layer=26){
   let a=w/2,b=h/2,k=d/2
   const side=q=>[[x-a,y+q,z+k],[x+a,y+q,z+k],[x+a,y+q,z-k],[x-a,y+q,z-k]]
   const p=side(b),u=side(-b)
   face(...p,c,layer);face(...u,c,layer)
   for(let i=0;i<4;i++){let j=(i+1)%4;face(p[i],u[i],u[j],p[j],c,layer)}
 }
 function ring(x,y,z,r,width,thick,c,layer=26,flat=false,n=48){
   const p=(a,R,D)=>flat?[x+R*cos(a),y+D,z+R*sin(a)]:[x+R*cos(a),y+R*sin(a),z+D]
   for(let i=0;i<n;i++){
     let a=tau*i/n,b=tau*(i+1)/n
     for(const [ra,rb,h,k] of [[r,r+width,thick,thick],[r,r+width,-thick,-thick],[r,r,thick,-thick],[r+width,r+width,thick,-thick]])
       face(p(a,ra,h),p(b,ra,h),p(b,rb,k),p(a,rb,k),c,layer)
   }
 }
 function gem(x,y,z,w,h,d,c,layer=25,n=7,sharp=.02){
   let lower
   const a0=random()*PI
   for(let k=0;k<5;k++){
     const f=k*.25,rad=k===0||k===4?0:sin(f*PI)**.64
     const upper=[]
     for(let i=0;i<n;i++){
       const a=a0+i*tau/n,r=rad*(1+sharp*(random()-.5))
       upper.push([x+w*r*cos(a)+h*sharp*f*.13,y+h*(2*f-1)+h*rad*(random()-.5)*sharp*.39,z+d*r*sin(a)])
     }
     if(lower)for(let i=0;i<n;i++){
       let j=(i+1)%n
       const col=tint(c,.6+.5*f)
       if(k>1)tri(lower[i],lower[j],upper[i],layer,col)
       if(k<4)tri(upper[j],upper[i],lower[j],layer,col)
     }
     lower=upper
   }
 }
 return {face,box,ring,gem,random}
}
export function archway(tri,solids,m){
 const [x,y,z]=mouths[+m],{gem,box,random}=kit(tri,m)
 const c=m?[.64,.367,.239]:[.342,.433,.416],light=m?amber:teal
 for(let i=0;i<26;i++){
   const f=i*PI/25,r=3.64+random()*.36
   gem(x+cos(f)*r,y+sin(f)*4.6-.18,z-.72-random(),1.7+random()*.74,1.6+random()*.99,2.44+random(),tint(c,.6+random()*.55),19,8,.68)
 }
 gem(x,y+1,z-3.75,6,5.2,2.7,[.008,.012,.02],23,18,.06)
 for(const s of [-1,1]){
   for(let k=0;k<3;k++)solids.push({x:x+3.55*s,y:y+4.3,z:z-k*2,r:1.57,base:y-2})
   for(let j=0;j<7;j++)gem(x+s*(2.5+random()*4),y+.2,z+random()*2,1,.95,.91,c,19,7,.65)
   box(x+s*1.84,y+.95,z+.78,.33,2.2,.37,bronze,19)
   for(let j=0;j<4;j++)box(x+1.84*s,y+1+j*.263,z+.986,.195,.109,.06,light,18)
   gem(x+1.84*s,y+2.23,z+.79,.176,.362,.176,light,18)
 }
 solids.push({x,y:y+5,z:z-3.6,r:2.74,base:y-2})
}
const cache=[]
export function getHollow(m){
 if(cache[+m])return cache[+m]
 const values=[]
 function tri(a,b,c,t,col){for(const p of [a,b,c])values.push(p[0],p[1],p[2],p[3]??p[0],p[4]??p[2],...col,t)}
 const {face,gem,box,ring,random}=kit(tri,m)
 const light=m?amber:teal,other=m?teal:amber,rock=m?[.604,.388,.294]:[.412,.449,.448]
 const X=d=>course(d,m),Y=d=>floorAt(d,m),W=d=>widthAt(d,m)
 // A continuous bed and two curved, irregular walls. Each band has its own
 // rock faces, lighting seams, ribs, mineral deposits and sediment fans.
 let row
 for(let i=-4;i<=188;i++){
   const d=i*2/3,x=X(d),y=Y(d),z=-d,w=W(d),h=headroom(d,m)
   const p=[]
   for(let j=0;j<=28;j++){
     const a=PI*j/28
     const radius=1+.11*random()+.062*sin(d*.64+1.54*j)+.042*sin(.9*d-.52*j)
     p.push([x+w*radius*cos(a),y-.33+h*radius*sin(a)**.71,z])
   }
   for(let j=0;j<17;j++){
     const a=j/16
     p.push([x+(a-.5)*w*2.52,y+(random()-.5)*(.07+abs(a-.5)**3*.94),z])
   }
   if(row)for(let j=0;j<p.length-1;j++){
     const base=j>=29?tint(rock,.83):rock
     const c=tint(base,.79+random()*.24+.09*sin(j*1.32+.11*d)+.16*cos(d*.234))
     face(row[j],row[j+1],p[j+1],p[j],c,25)
   }
   row=p
   if(d>95)continue
   for(const s of [-1,1]){
     const g=x+s*(w-.36)
     if(random()<.47)gem(g,y+.16,z,.47+random()*.67,.33+random()*.75,.66,tint(rock,.86),25,6,.64)
     if(random()<.64&&![25,59,92].some(a=>abs(d-a+2)<3.5))gem(x+s*w*.59,y+h*.86,z,.28+random()*.42,.41+random()*1.27,.31,rock,25,6,.44)
     for(let j=0;j<3;j++){
       const r=.044+random()**3*.28
       gem(x+s*(random()*w),y+.013,z+random()*.56,r,r*.43,r*.79,tint(rock,.5+random()*.7),25,5,.55)
     }
   }
 }
 const end=Y(114)
 for(const d of [-1.8,123])box(X(d),Y(d)+4,-d,25,13,.52,rock,25)
 // Calcite curtains and needle clusters follow the ceiling. The long
 // ridges share a spine while each ring is broken by the local strata.
 function drip(x,y,z,r,length,c,n=7){
   let lower,phase=random()*tau
   const slope=(random()-.5)*r*.53
   for(let j=0;j<=5;j++){
     const k=j/5,l=r*(.021+(1-k)**1.59)*(1+.12*sin(j*4+phase))
     const row=[]
     for(let i=0;i<n;i++){
       const a=phase+tau*i/n,h=l*(1+.19*sin(4*a)+.19*random())
       row.push([x+h*cos(a)+slope*k,y+length*k,z+h*sin(a)*.91])
     }
     if(lower)for(let i=0;i<n;i++){
       const o=(i+1)%n
       face(lower[i],lower[o],row[o],row[i],tint(c,.57+.55*k+.1*sin(i*3)),25)
     }
     lower=row
   }
 }
 const calcite=m?[.72,.455,.315]:[.58,.558,.492]
 for(let k=0;k<132;k++){
   const d=1+random()*94,s=random()<.5?1:-1,r=.11+random()*.63
   const x=X(d)+s*W(d)*(.16+.64*random()),h=headroom(d,m),y=Y(d)
   if([25,59,92].some(a=>abs(d-a+2)<3.5))continue
   const hanging=1.27+random()*1.89
   drip(x,y+h+.42,-d,r,-hanging,tint(calcite,.63+.47*random()))
   for(let j=0;j<2;j++)drip(x+(random()-.5)*1.24,y+h+.32,-d+random()*.72,.09+.39*random(),-hanging*(.5+random()*.51),rock,5)
   if(k%2===0){
      const a=X(d)+s*(W(d)-.6)
      drip(a,y-.38,-d,r*1.18,.95+random()*2.65,calcite)
      for(let j=0;j<3;j++)drip(a+(random()-.5)*.66,y-.26,-d+random()*.77,.12+random()*.36,.53+random(),rock,5)
   }
 }
 for(let i=0;i<18;i++){
   const d=3+i*5.23
   for(const s of [-1,1]){
     const x=X(d)+s*(W(d)-.78),y=Y(d)
     if(i%3===1)for(let j=0;j<5;j++){
       const size=.07+random()*.32
       gem(x+.48*(random()-.5),y+size*.37,-d+random(),.063,size,.079,tint(light,random()*.36+.13),18,5,.24)
     }
     if(i%2===0||s<0)gem(X(d)+s*1.21,y+.057,-d,.064,.054,.092,tint(light,.53),18,5)
   }
 }
 // Mineral pigments are carried by the irregular relief of the rock.
 // Keep the passage open down the middle, with a lit face angled inward.
 for(const [index,d] of [25,59,92].entries()){
   const side=(index===1?-1:1)*(m?1:-1)
   const x=X(d-1),y=Y(d-1),panel=(m?[3,4,5]:[0,1,2])[index]
   const rows=22,columns=24
   function surface(u,v,offset=0){
     const o=side===1?u:1-u
     const rim=Math.max(abs(2*u-1),abs(2*v-1))
     const jag=.065*sin(11*u+3*v)+.042*cos(v*22-u*3)+.041*sin(u*25-v*16)
     const a=1.42+o*3.19+.12*sin(v*7.4)*rim**4+.068*sin(18*v+3*o)
     const D=d+.68-o*2.01+.2*cos(v*3.6+u*1.8)+jag+.38*rim**6
     return [x+side*a,y+4.23-4.17*v+(jag+.15*sin(u*11.2))*rim**3,-D+offset,
       ((panel%2)+.008+.984*u)/2,(Math.floor(panel/2)+.008+.984*v)/3]
   }
   for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      let a=i/columns,b=(i+1)/columns,c=j/rows,k=(j+1)/rows
      face(surface(a,c),surface(b,c),surface(b,k),surface(a,k),rock,27)
   }
   // A fractured limestone rim ties the painted face into the ceiling.
   for(let i=0;i<=12;i++){
      const u=i/12
      for(const v of [0,1]){
        const [a,b,c]=surface(u,v)
        gem(a,b+(v===0?.32:-.27),c-.06,.49,.44+random()*.28,.57,calcite,25,7,.61)
      }
   }
   for(const s of [-1,1]){
     const a=x+s*2.39
     for(let j=0;j<8;j++){
        gem(a+.24*sin(j*3),y+.62*j,-d-(s===side?1.68:.63),s===side?.92:1.28,.92,.69+random()*.53,rock,25,9,.59)
     }
     if(s!==side)for(let i=0;i<7;i++){
       const xx=x+s*(1.7+.166*i)
       drip(xx,y+5.19,-d+.7,.23+random()*.28,-(.54+random()*1.19),calcite)
       if(s!==side)drip(xx,y-.46,-d+.67,.34,.66+random()*2.11,calcite)
     }
   }
   const a=x+side*1.58,z=-d+1.62,b=Y(d-1.62)
   gem(a,b+.155,z,.26,.26,.27,dark,25,8,.42)
   gem(a,b+.379,z,.094,.107,.085,[1.37,.586,.176],18,8)
 }

 // Recessed pressure chamber, instrument rails, ceiling conduits and a
 // cross-section of the two stasis capsules. There is room to walk between them.
 for(let i=0;i<16;i++){
   const d=96+i*1.66
   for(let j=-3;j<=3;j++){
     box(j*1.69,end-.022,-d,1.676,.172,1.64,j%2?metal:[.235,.296,.342])
     if(abs(j)===1)box(j*1.69,end+.078,-d,.042,.015,1.48,light,18)
   }
   for(const s of [-1,1]){
     box(s*6.1,end+2.8,-d,.34,5.8,1.63,dark)
     box(s*5.903,end+3,-d,.116,4.5,1.45,metal)
     box(s*5.803,end+3.88,-d,.04,.083,1.49,other,18)
   }
   box(0,end+5.94,-d,12.3,.32,1.635,metal)
 }
 for(let i=0;i<6;i++){
   let z=-98.5-i*4.33
   for(let s of [-1,1]){
     box(5.64*s,end+2.73,z,.38,5.62,.39,bronze)
     box(5.43*s,end+2.52,z,.109,4.5,.19,light,18)
     box(2.44*s,end+5.57,z,.374,.084,3.78,pearl,18)
     box(1.91*s,end+5.422,z,.15,.15,4.32,dark)
   }
   box(0,end+5.669,z,11.5,.32,.4,dark)
 }
 for(const d of [0,-1.038]){
   ring(0,end+2.44,-97+d,2.704,.43,.47,dark)
   ring(0,end+2.44,-96.5+d,2.796,.06,.03,light,18)
   for(const s of [-1,1])box(4.76*s,end+2.7,-97+d,4.34,6,.37,metal)
 }
 for(let s of [-1,1]){
   let x=s*4,z=-113,y=end,alien=s>0,l=alien?amber:teal
   for(let i=0;i<2;i++){
     const a=i*3.75
     ring(x,y+.39+a,z,.03,1.22,.326,dark,26,true,24)
     ring(x,y+.52+a,z,1.22,.08,.067,l,18,true,24)
     ring(x,y+.16+a,z,1.22,.123,.091,metal,26,true,24)
   }
   for(let j=0;j<11;j++){
     const a=PI*j/10
     box(x+1.118*cos(a),y+2.29,z-1.115*sin(a),.38,3.155,.34,j%2?dark:metal)
     if(j%2===0)box(x+1.118*cos(a),y+2.29,z-1.115*sin(a)+.185,.053,3.07,.04,l,18)
   }
   for(let j=0;j<5;j++)ring(x,y+1.084+j*.62,z,1.128,.028,.012,tint(l,.51),18,true,32)
   const shell=alien?[.426,.514,.474]:bone,skin=alien?[.311,.433,.421]:metal
   // Two articulated silhouettes, one sealed in plate armour and the
   // other carrying a segmented nacre carapace over its shoulders.
   function form(a,b,c,w,h,d,col,k=26){
     const steps=12,rows=10
     let prev
     for(let j=0;j<=rows;j++){
       const ring=[],lat=PI*(j/rows-.5)
       for(let i=0;i<steps;i++){
         const lon=tau*i/steps
         ring.push([x+a+w*cos(lat)*cos(lon),y+b+h*sin(lat),z+c+d*cos(lat)*sin(lon)])
       }
       if(prev)for(let i=0;i<steps;i++){
         const l=(i+1)%steps
         face(prev[i],prev[l],ring[l],ring[i],col,k)
       }
       prev=ring
     }
   }
   const coat=alien?[.178,.285,.282]:[.144,.177,.224]
   form(0,2.264,0,.326,.507,.196,coat)
   form(0,2.519,0,.395,.31,.253,shell)
   form(0,1.917,0,.302,.189,.191,coat)
   form(0,2.85,0,.153,.18,.126,skin)
   form(0,3.15,0,alien?.244:.284,alien?.34:.298,alien?.257:.277,shell)
   for(let t=0;t<5;t++){
     form(0,2.029+t*.068,.093,.231+.013*t,.056,.152,alien?skin:metal)
   }
   if(!alien){
     form(0,3.156,.126,.267,.201,.209,dark)
     form(0,3.166,.18,.243,.154,.189,[.115,.276,.317])
     form(-.109,3.248,.32,.053,.013,.019,pearl,18)
     ring(x,y+2.857,z,.135,.106,.057,bronze,26,true,18)
     for(let t=0;t<4;t++)box(x+(t-1.5)*.052,y+2.934,z+.231,.023,.065,.042,dark)
     box(x,y+2.536,z+.237,.385,.241,.106,metal)
     box(x,y+2.535,z+.302,.331,.171,.034,dark)
     for(let t=0;t<6;t++)box(x+(t-2.5)*.048,y+2.522,z+.327,.029,.031+.041*random(),.021,t<4?teal:amber,18)
     box(x,y+1.975,z+.173,.39,.096,.072,bronze)
   }else{
     form(0,3.31,-.059,.286,.29,.332,skin)
     form(0,3.026,.07,.159,.176,.17,shell)
     for(let t=0;t<4;t++)form(0,3.293+t*.069,.128,.167-.016*t,.043,.136-.012*t,metal)
     form(0,2.967,.232,.081,.013,.015,dark)
     form(0,2.556,.263,.042,.13,.041,amber,18)
   }
   for(const k of [-1,1]){
     if(alien){
       form(k*.122,3.156,.189,.094,.096,.069,dark)
       form(k*.108,3.167,.254,.025,.039,.012,l,18)
       for(let j=0;j<4;j++){
         form(k*(.181+.006*j),2.397+j*.086,.183,.134,.053,.057,coat)
         gem(x+k*(.23+.041*j),y+3.36+j*.061,z-.027,.054,.15,.075,skin,26,7)
       }
     }else{
       form(k*.252,3.116,0,.074,.108,.126,metal)
       form(k*.261,2.66,.12,.076,.144,.119,bronze)
     }
     const leg=k*.159
     form(leg,1.664,.008,.139,.313,.143,skin)
     form(leg,1.349,.017,.119,.116,.123,coat)
     form(leg,1.359,.105,.092,.106,.081,shell)
     form(leg,1.088,-.014,.115,.236,.111,shell)
     form(leg,.874,.078,.127,.108,.194,coat)
     form(leg,.993,0,.12,.041,.116,bronze)
     form(k*.407,2.577,-.011,.138,.149,.146,metal)
     form(k*.431,2.607,.031,.141,.127,.17,shell)
     form(k*.465,2.337,0,.092,.209,.105,skin)
     form(k*.473,2.17,.024,.094,.082,.093,coat)
     form(k*.488,2.021,.069,.092,.164,.121,shell)
     form(k*.497,1.89,.081,.093,.044,.093,bronze)
     form(k*.493,1.798,.1,.079,.102,.068,skin)
     for(let j=0;j<(alien?6:5);j++)gem(x+k*(.427+j*.03),y+1.681+.014*abs(j-2),z+.129,.017,.092,.024,skin,26,5)
   }
   for(let j=0;j<17;j++){
     const a=j*tau/17
     box(x+1.106*cos(a),end+.684,z+1.106*sin(a),.109,.084,.102,l,18)
     box(x+1.106*cos(a),end+3.845,z+1.106*sin(a),.109,.132,.102,bronze)
   }
   for(let j=0;j<5;j++){
     const p=-103.7-j*3.34
     box(s*5.26,end+.664,p,.91,1.29,2.95,dark)
     box(s*5.26,end+1.52,p,.88,.58,2.94,metal)
     for(let k=0;k<10;k++)box(s*4.805,end+1.496,p-1.24+.27*k,.04,.124+.17*random(),.168,k%3?l:other,18)
   }
 }
 box(0,end+2.94,-121.99,12,6.1,.7,dark)
 for(let k=0;k<14;k++){
   const z=-97-k*1.81
   for(let s of [-1,1]){
     box(s*3.95,end+.094,z,.098,.026,1.54,bronze)
     for(let i=0;i<5;i++)box(s*3.64,end+.097,z+.192*i,.31,.036,.031,dark)
   }
 }
 for(let s of [-1,1]){
    for(let j=0;j<3;j++){
      box(3.3*s+j*.48*s,end+2.74,-121.4,.42,5.28,.26,metal)
      for(let i=0;i<18;i++)box(3.3*s+j*.48*s,end+.47+i*.264,-121.2,.29,.04,.045,(i+j)%3?dark:light,(i+j)%3?26:18)
    }
 }
 for(let j=0;j<9;j++){
   const r=1.12+.202*j
   ring(0,end+2.95,-121.51,r,.035,.029,j%3?bronze:light,j%3?26:18)
 }
 for(let j=0;j<4;j++){
   ring(0,end+.23+j*.209,-118,.01,1.85-j*.156,.11,dark,26,true)
   ring(0,end+.29+j*.209,-118,1.85-j*.156,.032,.024,j%2?light:other,18,true)
 }
 for(let j=0;j<3;j++)ring(0,end+2.64,-118-j*.088,1.07+j*.218,.075,.057,j===2?bronze:light,j===2?26:18)
 if(m){
   for(let j=0;j<8;j++){
     const a=j*tau/8
     gem(.73*sin(a),end+2.64+.73*cos(a),-117.8,.077,.131,.087,teal,18)
   }
   ring(0,end+2.64,-118,.63,.033,.116,bronze,26,true,32)
   ring(0,end+2.64,-118,.39,.064,.061,pearl,18)
   gem(0,end+2.64,-118,.231,.35,.28,amber,18,9,.12)
 }else{
   gem(0,end+2.64,-118,.314,.649,.314,pearl,18,8,.23)
   for(const s of [-1,1])gem(s*.56,end+2.64,-118,.122,.351,.132,teal,18)
 }
 for(let k=0;k<28;k++){
   const a=k*tau/28
   gem(1.526*cos(a),end+2.64+1.526*sin(a),-117.92,.052,.039,.064,k%7?bronze:other,k%7?26:18)
 }
 if(m)cisterns({box,ring,gem,face,random})
 const vertices=new Float32Array(values),geometry=new T.BufferGeometry(),buf=new T.InterleavedBuffer(vertices,9)
 for(const [name,n,i] of [['position',3,0],['uv',2,3],['albedo',3,5],['surface',1,8]])geometry.setAttribute(name,new T.InterleavedBufferAttribute(buf,n,i))
 // Bin rigid faces only once. The lamp fades before the indoor clip plane.
 const cells=[],bins=new Map()
 for(let i=0;i<vertices.length;i+=27){
   const key=Math.floor(vertices[i+2]/5)*100+Math.floor(vertices[i]/4)
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(i/9,i/9+1,i/9+2)
 }
 for(const ids of bins.values()){
   let l=Infinity,r=-Infinity,u=l,v=r,a=l,b=r
   for(const i of ids){
     const x=vertices[i*9],y=vertices[i*9+1],z=vertices[i*9+2]
     l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);v=Math.max(v,y);a=Math.min(a,z);b=Math.max(b,z)
   }
   const set=new Uint32Array(ids)
   cells.push({x:(l+r)*.5,y:(u+v)*.5,z:(a+b)*.5,hx:(r-l)*.5+.05,hy:(v-u)*.5+.05,hz:(b-a)*.5+.05,sets:[set,set,set,set]})
 }
 return cache[+m]={vertices,geometry,cave:true,variant:m?'ember':'echo',tree:{indoor:true,count:vertices.length/9,cells}}
}
