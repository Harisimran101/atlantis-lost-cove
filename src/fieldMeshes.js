// Bake small repeated pieces once. Only the rigid transforms and flexing
// joints need updating in the interleaved vertex stream during play.
import {Vector3,Quaternion,Matrix4,Euler,BoxGeometry,SphereGeometry,CylinderGeometry} from 'three'
import {marsFloor} from './mars.js'
import {cache} from './habitats.js'
const {sin,cos,min,max,hypot,PI}=Math
const up=new Vector3(0,1,0)
function build(){
 const a=[],p=new Vector3(),q=new Quaternion()
 function mesh(g,c,x,y,z,mat=19){
   const pos=g.attributes.position
   for(const j of g.index.array){
     p.fromBufferAttribute(pos,j).applyQuaternion(q)
     a.push(x+p.x,y+p.y,z+p.z,p.x,p.y,...c,mat)
   }
   q.identity()
 }
 function box(c,x,y,z,w,h,d,m=19,tilt=0){
   q.setFromAxisAngle(new Vector3(1,0,0),tilt)
   mesh(new BoxGeometry(w,h,d),c,x,y,z,m)
 }
 function oval(c,x,y,z,w,h,d,m=28,n=9){
   mesh(new SphereGeometry(1,n,Math.max(4,n>>1)).scale(w,h,d),c,x,y,z,m)
 }
 function pin(c,u,v,r,b=r,m=28,n=7){
   const d=new Vector3().fromArray(v).sub(new Vector3().fromArray(u))
   const l=d.length()
   q.setFromUnitVectors(up,d.normalize())
   mesh(new CylinderGeometry(b,r,l,n,1,!b),c,(u[0]+v[0])/2,(u[1]+v[1])/2,(u[2]+v[2])/2,m)
 }
 return {pin,box,oval,finish:()=>new Float32Array(a)}
}
const joint=new Matrix4(),frame=new Matrix4(),rot=new Euler(),offset=new Matrix4()
function place(out,index,v,m){
 const b=m.elements
 out.set(v,index*9)
 for(let j=0,k=index*9;j<v.length;j+=9,k+=9){
   const u=v[j],h=v[j+1],w=v[j+2]
   out[k]=u*b[0]+h*b[4]+w*b[8]+b[12]
   out[k+1]=u*b[1]+h*b[5]+w*b[9]+b[13]
   out[k+2]=u*b[2]+h*b[6]+w*b[10]+b[14]
 }
 return v.length/9
}
const charcoal=[.047,.056,.063],metal=[.25,.31,.34],ceramic=[.84,.805,.706],ember=[1.15,.315,.046],mint=[.34,1.79,1.62]
const scale=[.083,.058,.079],bone=[.73,.553,.345],flesh=[.54,.108,.059],shell=[.29,.156,.131]
let broodMesh
// A crown of ossified lashes, luminous throat sacs and six long stilt legs.
// Opposing tripods stride independently to keep three feet down on a turn.
function carver(){
 const {pin,oval,finish}=build()
 oval(scale,0,.815,-.22,.455,.39,.864,28,14)
 for(let j=0;j<6;j++){
   const k=j/6
   oval(j%2?scale:shell,0,1-.21*k,.24-j*.218,.505-.18*k,.282,.23,28,10)
   pin(bone,[0,1.17-.23*k,.29-j*.21],[0,1.58-.4*k,.02-j*.21],.097,0)
 }
 oval(flesh,0,.884,.483,.46,.39,.41)
 oval(charcoal,0,.965,.69,.485,.444,.337,28,13)
 for(const s of [-1,1]){
   const pt=(x,y,z)=>[x*s,y,z]
   for(let j=0;j<5;j++){
     const a=.33+j*.285
     const u=pt(.22,1,.51),v=pt(.69*sin(a),1+.64*cos(a),.46)
     pin(shell,u,v,.13,.095)
     pin(j%2?scale:bone,v,pt(.96*sin(a),1+.99*cos(a),.24),.102,0)
   }
   for(let j=0;j<3;j++){
     const x=s*(.107+j*.119)
     oval(flesh,x,1.06+j*.075,.998-j*.047,.094,.09,.072)
     oval(mint,x,1.07+j*.075,1.054-j*.047,.053,.044,.041,18,7)
     oval([1.58,.26,.083],s*.392,.865,.156-j*.226,.076,.087,.115,18,7)
     pin(shell,pt(.046,.86,.987),pt(.32,.87+j*.15,.898),.047,.085)
   }
   const a=pt(.422,.582,1.156)
   pin(bone,pt(.36,.902,.76),a,.123,.075)
   pin(bone,a,pt(.097,.469,1.29),.075,0)
   for(let j=0;j<4;j++)pin(bone,pt(.05+.07*j,.844,.981),pt(.03+.072*j,.622+.038*j,1.072),.036,0)
   pin(flesh,pt(.176,.79,-.79),pt(.33,1.18,-1.45),.135,.08)
   pin(bone,pt(.33,1.18,-1.45),pt(.11,1.53,-1.57),.092,0)
 }
 const legs=[]
 for(const s of [-1,1])for(let j=0;j<3;j++){
   const {pin,oval,finish}=build()
   const k=1-j,u=[s*.27,.825,k*.48],v=[s*.825,1.21-.08*j,k*.83],w=[s*1.04,.245,k*1.21]
   pin(shell,u,v,.139,.086)
   pin(scale,v,w,.113,.058)
   pin(bone,v,[s*1.042,1.43-.078*j,k*1.05],.103,0)
   pin(bone,w,[s*.912,-.052,k*1.17+.069],.07,0)
   oval(flesh,...v,.13,.105,.109,28,7)
   legs.push({v:finish(),u,w,side:s*(j===1?-1:1)})
 }
 return {body:finish(),legs}
}
export function hunter(out,index,eye,t,h){
 const d=hypot(h.x-eye[0],h.z-eye[2])
 if(d>47||(!h.hp&&t-h.death>.83))return 0
 if((h.x-eye[0])*sin(eye[3])-(h.z-eye[2])*cos(eye[3])< -2)return 0
 const {body,legs}=broodMesh??=carver()
 const gait=h.phase+4.1*h.pace,fall=h.hp?0:min(1,(t-h.death)*1.6)
 const a=frame.makeRotationFromEuler(rot.set(.05*sin(t*2+h.phase),h.face,fall*1.93,'YXZ'))
 const ground=marsFloor(h.x,h.z)
 a.setPosition(h.x,ground+.038*sin(gait*2)+h.lift-fall*1.51,h.z)
 let n=place(out,index,body,a)
 for(const leg of legs){
   const [x,y,z]=leg.u,b=leg.side*.445*sin(gait)
   const m=offset.makeRotationX(b).setPosition(x,y,z).multiply(joint.makeTranslation(-x,-y,-z)).premultiply(a)
   const k=index+n
   n+=place(out,k,leg.v,m)
   if(fall===0){
     // Blend ground corrections towards the ankle, keeping the hip socket fixed.
     const [u,,v]=leg.w,b=m.elements
     const fx=b[0]*u+b[8]*v+b[12],fz=b[2]*u+b[10]*v+b[14]
     const dy=max(-.71,min(.71,marsFloor(fx,fz)-b[1]*u-b[9]*v-b[13]+h.lift))
     const lift=max(0,leg.side*cos(gait))*.148
     for(let j=k*9;j<(index+n)*9;j+=9)out[j+1]+=(dy+lift)*max(0,1-leg.v[j-k*9+1]/.78)
   }
 }
 return n
}
let weapon,crate,sleeve
function vesper(){
 const {box,pin,finish}=build()
 const ring=(c,z,w,r,b=r,m=19)=>pin(c,[0,0,z],[0,0,z-w],r,b,m,16)
 box(charcoal,0,0,.22,.067,.096,.278)
 box(metal,0,.03,.215,.073,.064,.188)
 box(charcoal,0,-.074,.049,.051,.182,.075,19,.26)
 box(metal,0,-.072,-.125,.061,.172,.088,19,-.106)
 box(ember,0,-.152,-.136,.067,.026,.098)
 box(charcoal,0,0,-.099,.103,.116,.48)
 box(ceramic,0,-.01,-.281,.115,.082,.346)
 box(metal,0,.048,-.248,.091,.023,.506)
 for(let j=0;j<16;j++)box(charcoal,0,.062,-.482+j*.022,.092,.014,.012)
 for(const s of [-1,1]){
   box(ember,s*.055,-.009,-.158,.014,.086,.044)
   box(metal,s*.054,-.012,-.319,.016,.045,.206)
   for(let i=0;i<7;i++)box(charcoal,s*.063,-.011,-.403+i*.028,.005,.027,.015)
   box(mint,s*.052,.017,-.05,.005,.008,.106,18)
 }
 ring(ember,-.45,.06,.043)
 ring(charcoal,-.5,.321,.028,.022)
 ring(metal,-.811,.134,.047,.045)
 for(let j=0;j<4;j++)ring(charcoal,-.823-j*.032,.017,.048)
 box(charcoal,0,.077,-.098,.052,.057,.181)
 const optic=(c,z,w,r,b=r,m=19)=>pin(c,[0,.128,z],[0,.128,z-w],r,b,m,20)
 optic(metal,.034,.28,.042)
 optic(charcoal,.086,.112,.065,.055)
 optic(ember,.044,.013,.067)
 optic(metal,.09,.012,.059)
 optic([.046,.376,.401],.091,.008,.048,.048,18)
 optic(charcoal,-.19,.1,.041,.071)
 optic(metal,-.289,.067,.072)
 optic(ember,-.34,.011,.073)
 for(let j=0;j<6;j++)optic(charcoal,-.237-j*.009,.004,.06+j*.0027)
 pin(charcoal,[0,.14,-.106],[0,.204,-.106],.034,.034,19,16)
 pin(metal,[0,.199,-.106],[0,.209,-.106],.032,.032,19,16)
 pin(metal,[0,.128,-.106],[.072,.128,-.106],.033,.03,19,12)
 box(mint,.074,.128,-.106,.005,.012,.021,18)
 return finish()
}
function gauntlet(){
 const {pin,oval,finish}=build()
 pin(ceramic,[-.26,-.225,.185],[-.095,-.093,-.16],.092,.068,19,14)
 for(let j=0;j<3;j++)pin([metal,ember,charcoal][j],[-.132+.011*j,-.122+.009*j,-.089-.023*j],[-.121+.011*j,-.113+.009*j,-.112-.023*j],.082,.082,19,14)
 oval(charcoal,-.064,-.068,-.245,.064,.074,.117,19,14)
 for(let i=0;i<4;i++){
   const z=-.197-i*.036
   pin(metal,[-.11,-.08,z],[-.086,-.016,z-.017],.021,.018,19,8)
   oval(charcoal,-.078,-.012,z-.02,.025,.021,.021,19,8)
 }
 pin(charcoal,[-.091,-.04,-.19],[-.079,.023,-.144],.031,.024,19,9)
 return finish()
}
function supply(){
 const {box,finish}=build()
 box(charcoal,0,.348,0,1.63,.69,.742)
 box(metal,0,.4,0,1.65,.42,.76)
 box(ember,0,.659,0,1.69,.135,.81)
 box(charcoal,0,.728,0,1.66,.026,.784)
 for(const s of [-1,1]){
   for(const x of [-.733,-.378,.378,.733]){
     box(charcoal,x,.342,.396*s,.09,.68,.06)
     box(ceramic,x,.489,.437*s,.071,.13,.037)
   }
   box(mint,0,.4,s*.39,.476,.029,.021,18)
   box(metal,s*.389,.806,0,.065,.157,.126)
 }
 return finish()
}
export function depot(out,start,eye,h){
 const [x,z]=cache,y=marsFloor(x,z)-.04
 if(hypot(eye[0]-x,eye[2]-z)>42)return 0
 let n=place(out,start,crate??=supply(),frame.makeTranslation(x,y,z))
 if(!h?.armed)n+=place(out,start+n,weapon??=vesper(),frame.makeRotationY(PI/2).setPosition(x+.285,y+.962,z))
 return n
}
export function rifle(out,start,eye,t,h,actor){
 if(!h?.armed||h.scoped||h.stowed)return 0
 if(actor){
   if(!actor.rifleFrame)return 0
   frame.copy(actor.rifleFrame)
 }else{
   const kick=max(0,1-(t-h.fired)/.26)**2
   const reload=sin(PI*max(0,min(1,(h.reload-t)/1.48)))
   frame.makeRotationFromEuler(rot.set(eye[4],-eye[3],0,'YXZ')).setPosition(...eye.slice(0,3))
   const size=Math.tan((eye[5]||1.064)*.5)/.589
   frame.multiply(offset.makeScale(size*min(1,(h.aspect||1.5)*1.32),size,1))
   frame.multiply(offset.makeRotationFromEuler(rot.set(.108+kick*.112,.19,.02+.36*reload,'YXZ')).setPosition(.251,-.304+.018*kick+.003*sin(t*2)-reload*.172,-.461+.075*kick))
 }
 const n=place(out,start,weapon??=vesper(),frame)
 return actor?n:n+place(out,start+n,sleeve??=gauntlet(),frame)
}
let shard
export function sparks(out,start,t,h){
 const hit=h?.hit,age=t-h?.fired
 if(!hit||age<0||age>.73)return 0
 if(!shard){const {pin,finish}=build();pin([2.1,.93,.32],[0,0,0],[0,.19,0],.024,0,18,4);shard=finish()}
 let n=0
 for(let j=0;j<31;j++){
   const k=age*(2.4+j%7),a=j*2.4
   frame.makeRotationFromEuler(rot.set(a,age*9,j))
   frame.setPosition(hit[0]+k*sin(a),hit[1]+k*cos(a*.71)-6*age*age,hit[2]+k*cos(a))
   n+=place(out,start+n,shard,frame)
 }
 return n
}
