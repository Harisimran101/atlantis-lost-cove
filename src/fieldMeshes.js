import {discharge,exhaust,impacts} from './ejecta.js'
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
let broodMesh,broodLow
// A crown of ossified lashes, luminous throat sacs and six long stilt legs.
// Opposing tripods stride independently to keep three feet down on a turn.
function carver(low=false){
 const {pin:fullPin,oval:fullOval,finish}=build()
 const pin=(c,a,b,r,s,m,n)=>fullPin(c,a,b,r,s,m,low?4:n)
 const oval=(c,x,y,z,w,h,d,m,n)=>fullOval(c,x,y,z,w,h,d,m,low?5:n)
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
   const {pin:fullPin,oval:fullOval,finish}=build()
   const pin=(c,a,b,r,s,m,n)=>fullPin(c,a,b,r,s,m,low?4:n)
   const oval=(c,x,y,z,w,h,d,m,n)=>fullOval(c,x,y,z,w,h,d,m,low?5:n)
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
 if(d>58||(!h.hp&&t-h.death>.83))return 0
 if((h.x-eye[0])*sin(eye[3])-(h.z-eye[2])*cos(eye[3])< -2)return 0
 const {body,legs}=d>16?(broodLow??=carver(true)):(broodMesh??=carver())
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
 if(!h?.armed||h.mech||h.machine||h.scoped||h.stowed)return 0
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
 h.rifleTip=new Vector3(0,0,-.955).applyMatrix4(frame).toArray()
 const n=place(out,start,weapon??=vesper(),frame)
 return actor?n:n+place(out,start+n,sleeve??=gauntlet(),frame)
}
// The head frame follows the two animated eye meshes rather than the
// creature's origin. Keep the outer jaw rigid and hinge the inner teeth.
let crown,fangs,artillery,launcher,dart,machine
const molten=[2.3,.22,.027],hot=[2.9,2.1,.47],obsidian=[.094,.056,.066],ivory=[.82,.54,.31]
export function carapace(out,start,v,heading,t,wind,rage){
 if(!crown){
   const {pin,oval,finish}=build(),jaw=build()
   for(const s of [-1,1]){
     oval(obsidian,s*.47,.08,.12,.47,.29,.25)
     for(let j=0;j<3;j++){
       const x=s*(.31+j*.31),y=.05+j*.22
       oval(molten,x,y,.35-j*.13,.212-j*.034,.106,.13,18)
       oval(hot,x,y,.45-j*.13,.064,.056,.063,18)
     }
     for(let j=0;j<5;j++){
       const x=s*(1+j*.13),u=j*.19
       pin(obsidian,[x*.58,-.2,-u],[x*1.52,1.18+u,-.87-u],.43,.26)
       pin(ivory,[x*1.52,1.18+u,-.87-u],[x*1.72,1.82+u,-2.2-u],.26,0)
     }
     pin(obsidian,[s*.74,-.34,-.31],[s*1.22,-1.87,1.04],.36,.23)
     pin(ivory,[s*1.22,-1.87,1.04],[s*.41,-2.79,1.74],.23,.009)
     for(let k=0;k<6;k++){
        const x=s*(.09+k*.126)
        pin(ivory,[x,-.56,.46],[x*.84,-1.34-.22*cos(k*4),1],.1,.001,28,5)
        jaw.pin(ivory,[x,-1.76,.72],[x*.85,-1.05,1.12],.11,.001,28,5)
     }
   }
   jaw.oval(obsidian,0,-1.9,.3,.92,.41,.74)
   jaw.oval(molten,0,-1.28,.14,.47,.42,.45,18)
   crown=finish();fangs=jaw.finish()
 }
 const eye=[]
 for(let k=0;k<3;k++){
   let sum=0
   for(let j=k;j<1118*3;j+=3)sum+=v[j]
   eye[k]=sum/1118
 }
 frame.makeRotationY(heading).setPosition(...eye)
 const n=place(out,start,crown,frame)
 frame.multiply(offset.makeRotationX(.056+.073*sin(t*4)+wind*.51+(rage?.14:0)))
 return n+place(out,start+n,fangs,frame)
}
function buildArmaments(){
 const gun=build(),pack=build(),rocket=build()
 gun.box(charcoal,0,0,0,.282,.235,.56)
 gun.box(metal,0,.105,-.06,.24,.063,.48)
 for(let j=0;j<4;j++){
    const x=.061*cos(j*PI*.5),y=.061*sin(j*PI*.5)
    gun.pin(charcoal,[x,y,-.2],[x,y,-.91],.041,.043,19)
    gun.pin(metal,[x,y,-.89],[x,y,-.95],.044,.041,19)
    gun.pin(ember,[x,y,-.95],[x,y,-.953],.024,.024,18)
 }
 for(const d of [.38,.75])gun.pin(metal,[0,0,-d],[0,0,-d-.068],.12,.12,19,10)
 for(let j=0;j<6;j++)gun.box(j===1?mint:metal,.14,.021,.18-j*.058,.017,.073,.03,18)
 pack.box(charcoal,0,0,0,.336,.314,.5)
 pack.box(metal,0,.16,.01,.36,.024,.48)
 // Stamped exhaust louvers, status lamps and ceramic side plates.
 for(let j=0;j<5;j++){
    pack.box(metal,0,-.103+.049*j,.254,.26,.018,.026,19,.28)
    gun.box(metal,0,.074-j*.035,.288,.209,.014,.022,19,.33)
 }
 for(const side of [-1,1]){
   pack.box([.54,.165,.096],side*.17,0,0,.023,.23,.37)
   pack.box(ember,side*.127,.132,.256,.052,.023,.013,18)
   gun.box([.57,.15,.084],side*.141,-.011,-.021,.018,.165,.32)
   gun.box(mint,side*.114,.096,.286,.034,.016,.023,18)
 }
 for(const a of [-1,1])for(const b of [-1,1]){
   pack.pin(metal,[a*.077,b*.074,-.24],[a*.077,b*.074,-.288],.072,.072,19)
   pack.pin(ember,[a*.077,b*.074,-.29],[a*.077,b*.074,-.321],.047,.018,18)
 }
 rocket.pin(ceramic,[0,0,0],[0,.69,0],.112,.097,19)
 rocket.pin(ember,[0,.69,0],[0,1,0],.112,0,18)
 for(let i=0;i<4;i++){
   const a=i*PI/2
   rocket.pin(metal,[.08*sin(a),.32,.08*cos(a)],[.26*sin(a),.019,.26*cos(a)],.064,.033,19,4)
 }
 rocket.pin(metal,[0,0,0],[0,-.127,0],.13,.143,19,12)
 artillery=gun.finish();launcher=pack.finish();dart=rocket.finish()
}
const facing=new Vector3(),quat=new Quaternion()
function compactGun(){
 const {box,pin,finish}=build()
 box(charcoal,0,0,-.11,.16,.16,.55)
 box(metal,0,.055,-.09,.19,.1,.55)
 box(charcoal,.045,-.165,-.055,.21,.22,.28)
 box(ember,.154,-.088,-.055,.018,.12,.2,18)
 box(ceramic,0,.072,-.34,.17,.1,.2)
 for(let i=0;i<5;i++)box(charcoal,0,.132,-.034-i*.086,.155,.018,.032)
 pin(metal,[0,0,-.36],[0,0,-.86],.035,.029,19,10)
 pin(charcoal,[0,0,-.72],[0,0,-.9],.056,.058,19,10)
 box(charcoal,0,.177,-.24,.075,.094,.105)
 box(mint,0,.225,-.22,.034,.013,.032,18)
 return finish()
}
export function alliedWeapon(out,start,a,y,t,d){
 let n=0
 const m=frame.makeRotationY(a.face+Math.PI).setPosition(a.x,y+1.20,a.z)
 m.multiply(offset.makeTranslation(.24,0,-.16))
 if(d<25)n=place(out,start,machine??=compactGun(),m)
 if(a.shot&&t-a.fired<.15){
   const p=a.shot.from,q=a.shot.end,dir=new Vector3().fromArray(q).sub(new Vector3().fromArray(p)),len=dir.length()
   if(len>.05){
     const progress=min(1,max(.05,(t-a.fired)*28))
     const end=p.map((x,i)=>x+(q[i]-x)*progress),head=p.map((x,i)=>x+(q[i]-x)*max(0,progress-.27))
     const v=[head[0],head[1]+.014,head[2],end[0],end[1],end[2],head[0]+.016,head[1]-.014,head[2]]
     for(let i=0;i<3;i++){out.set([v[i*3],v[i*3+1],v[i*3+2],0,0,.7,2.4,2.9,18],(start+n++)*9)}
     const a0=p[0],a1=p[1],a2=p[2]
     for(const pt of [[a0-.075,a1,a2],[a0+.075,a1,a2],[a0,a1+.115,a2],[a0,a1-.09,a2],[a0,a1+.095,a2],[a0,a1,a2+.12]])out.set([...pt,0,0,2.9,1.6,.42,18],(start+n++)*9)
   }
 }
 return n
}
export function ordnance(out,start,eye,t,h,actor){
 if(!h)return 0
 if(!artillery)buildArmaments()
 let n=0
 const placeAt=(v,m)=>{n+=place(out,start+n,v,m)}
 // Tapered beams, debris and the projected danger ring share one draw.
 let tipPosition
 function beam(p,q,width,c,tip=width,mat=18){
   const a=facing.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
   const d=hypot(a.x,a.z),ex=d?a.z/d:1,ez=d?-a.x/d:0
   let prev
   for(let j=0;j<=4;j++){
     const f=j*PI*.5,U=cos(f),V=sin(f)
     const x=ex*U+a.y*ez*V,y=d*V,z=ez*U-a.y*ex*V
     const u=[p[0]+width*x,p[1]+width*y,p[2]+width*z]
     const v=[q[0]+tip*x,q[1]+tip*y,q[2]+tip*z]
     if(prev)for(const point of [prev[0],prev[1],u,v,u,prev[1]]){
       const at=(start+n++)*9
       out.set([...point,0,0,...c,mat],at)
     }
     prev=[u,v]
   }
 }
 if(!h.stowed&&!h.scoped&&h.machine){
   const kick=max(0,1-(t-h.fired)/.13)*.085
   if(actor?.machineFrame){frame.copy(actor.machineFrame)}else if(actor){
     frame.makeRotationY(-actor.heading).setPosition(...actor.pos)
     frame.multiply(offset.makeTranslation(.31,-.25,-.16+kick))
     frame.multiply(offset.makeRotationX(actor.aim+.04*kick))
   }else{
     frame.makeRotationFromEuler(rot.set(eye[4],-eye[3],0,'YXZ')).setPosition(...eye.slice(0,3))
     frame.multiply(offset.makeTranslation(.255,-.285,-.43+kick))
   }
   placeAt(machine??=compactGun(),frame)
   tipPosition=new Vector3(0,0,-.9).applyMatrix4(frame).toArray()
 }else if(!h.stowed&&!h.scoped){
   for(const s of [-1,1]){
     const elapsed=max(0,t-h.fired)
     const recoil=(Math.exp(-elapsed*21)*.182-Math.exp(-elapsed*15)*.042*sin(elapsed*54))*(h.barrel===s?1:.073)
     if(actor){
       const gait=Math.cos(actor.phase)*actor.stride,heave=.022*actor.stride*(1-Math.cos(2*actor.phase))
       frame.makeRotationY(-actor.heading).setPosition(...actor.pos)
       frame.multiply(offset.makeTranslation(.038*gait,heave+.008*sin(t*2.2),0))
       frame.multiply(offset.makeTranslation(s*.58,.43,0))
       placeAt(launcher,frame)
       frame.multiply(offset.makeTranslation(.125*s,-.73,.02+s*.11*gait))
       frame.multiply(offset.makeRotationX(actor.aim+recoil*.41))
       frame.multiply(offset.makeTranslation(0,0,recoil))
       if(!h.armed||h.mech)placeAt(artillery,frame)
     }else if(!h.armed||h.mech){
       frame.makeRotationFromEuler(rot.set(eye[4],-eye[3],0,'YXZ')).setPosition(eye[0],eye[1],eye[2])
       const k=Math.tan((eye[5]||1.064)*.5)/.589
       frame.multiply(offset.makeScale(k*min(1,(h.aspect||1.5)*.94),k,1))
       frame.multiply(offset.makeRotationFromEuler(rot.set(.114+.27*recoil,.14*s,0,'YXZ')).setPosition(.386*s,-.279,-.441+recoil))
       placeAt(artillery,frame)
     }
     if(s===h.barrel&&(!h.armed||h.mech)){
       const bore=(h.bore||0)*Math.PI*.5
       tipPosition=new Vector3(.061*cos(bore),.061*sin(bore),-.962).applyMatrix4(frame).toArray()
     }
   }
 }
 h.tip=h.stowed||h.scoped?null:h.tracer?.rifle?h.rifleTip:tipPosition
 discharge(beam,h,t,h.tip)
 const m=h.missile
 if(m){
   const d=m.dir?facing.fromArray(m.dir):facing.fromArray(m.end).sub(new Vector3(...m.pos)).normalize()
   placeAt(dart,frame.makeRotationFromQuaternion(quat.setFromUnitVectors(up,d)).setPosition(...m.pos))
 }
 exhaust(beam,h,t)
 impacts(beam,h,t)
 function pulse(center,r,c,w){
   const [x,,z]=center
   let prev
   for(let j=0;j<=48;j++){
     const u=x+cos(j*PI/24)*r,v=z+sin(j*PI/24)*r
     const p=[u,marsFloor(u,v)+.19,v]
     if(prev)beam(prev,p,w,c)
     prev=p
   }
 }
 const a=h.boss?.attack
 if(a){
   const f=min(1,a.elapsed/a.windup)
   pulse(a.target,a.radius,[1.84,.125+.09*cos(20*t),.044],.074)
   pulse(a.target,a.radius*(1-f*.94),hot,.027)
   if(a.kind==='acid'&&a.elapsed>a.windup){
     const pos=p=>a.source.map((v,i)=>v+(a.target[i]-v)*p+(i===1?13*p*(1-p):0))
     const s=(a.elapsed-a.windup)/a.flight
     beam(pos(max(0,s-.28)),pos(s),.032,[.64,1.35,.14],.61)
     beam(pos(max(0,s-.06)),pos(s+.012),.68,[1.67,2.5,.44],.25)
   }
 }
 for(const fx of [h.boss?.impact]){
   if(!fx||t-fx.at>.75)continue
   const s=min(1,(t-fx.at)/.75),p=fx.pos||fx.target
   const c=fx.kind==='acid'?[.78,1.32,.11]:fx.kind==='slam'?[.8,.42,.23]:[2,.67,.12]
   pulse(p,.5+s*7,c,.19*(1-s))
   for(let j=0;j<30;j++){
     const a=j*2.4,r=(1.3+j%7)*s
     const v=[p[0]+r*sin(a),p[1]+(3+j%9)*s-8*s*s,p[2]+r*cos(a)]
     beam(v,[v[0]+.25*sin(a),v[1]+1.2*(1-s),v[2]+.25*cos(a)],.44*(1-s),c,.021)
   }
 }
 return n
}
