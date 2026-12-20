// Parametric hard-shell dive suit. Each bone owns a local frame. The same
// posed triangles go through the scene, depth and reflection passes on both backends.
import {Matrix4,Vector3,Quaternion} from 'three'
const {sin,cos,PI}=Math
const neoprene=[.058,.102,.121], rubber=[.033,.046,.06], slate=[.143,.228,.247]
const copper=[.93,.42,.126],amber=[1.13,.627,.168],glass=[.019,.099,.13],glow=[.248,1.68,1.63]
const rim=[1.52,1.42,1.24],pale=[.778,.83,.776]
export const suitFloats=21200*27
const X=new Matrix4(),Y=new Matrix4(),Z=new Matrix4(),p=new Vector3()
function bone(frame,x,y,z,pitch=0,yaw=0,roll=0){
  const m=new Matrix4().makeTranslation(x,y,z)
  if(yaw)m.multiply(Y.makeRotationY(yaw))
  if(pitch)m.multiply(X.makeRotationX(pitch))
  if(roll)m.multiply(Z.makeRotationZ(roll))
  return m.premultiply(frame)
}
const unit=new Matrix4()
const titanium=[.415,.497,.525],bootBlack=[.106,.111,.138],red=[1.46,.082,.012],ice=[.29,1.43,1.91]
export function suit(buf,actor){
 if(!actor)return 0
 let cursor=0
 function vertex(pt,u,v,tint,tone,tex){
   if(actor.mars){
     if(tint===neoprene)tint=pale
     else if(tint===slate)tint=rim
     else if(tint===glass)tint=[.68,.355,.064]
   }
   buf[cursor++]=pt[0];buf[cursor++]=pt[1];buf[cursor++]=pt[2]
   buf[cursor++]=u;buf[cursor++]=v
   buf[cursor++]=tint[0]*tone;buf[cursor++]=tint[1]*tone;buf[cursor++]=tint[2]*tone
   buf[cursor++]=tex
 }
 // Turn an elliptical profile about the bone axis, with separate bevels.
 function lathe(m,rings,c,sides=12,tex=6){
   let last
   for(let j=0;j<rings.length;j++){
     const [y,a,b=a]=rings[j],row=[]
     for(let i=0;i<=sides;i++){
       const phi=i*PI*2/sides
       p.set(sin(phi)*a,y,cos(phi)*b).applyMatrix4(m)
       row.push([p.x,p.y,p.z])
       if(!i||!last)continue
       const A=last[i-1],B=last[i],C=row[i],D=row[i-1]
       const x=B[0]-A[0],h=B[1]-A[1],z=B[2]-A[2]
       const u=C[0]-D[0],v=C[1]-D[1],w=C[2]-D[2]
       const l=D[0]-A[0],k=D[1]-A[1],d=D[2]-A[2]
       const nx=(h+v)*d-(z+w)*k,ny=(z+w)*l-(x+u)*d,nz=(x+u)*k-(h+v)*l
       const n=1/(Math.hypot(nx,ny,nz)+.000001)
       const tone=.71+(.16*ny+.081*nz+.112*nx)*n+.49*Math.max(0,(-.39*nx+.68*ny+.62*nz)*n)
       const lo=(i-1)/sides,hi=i/sides,t=rings[j-1][0]*3
       vertex(A,lo,t,c,tone,tex);vertex(B,hi,t,c,tone,tex);vertex(C,hi,y*3,c,tone,tex)
       vertex(C,hi,y*3,c,tone,tex);vertex(D,lo,y*3,c,tone,tex);vertex(A,lo,t,c,tone,tex)
     }
     last=row
   }
 }
 const band=(m,y,h,a,b,c,t=6,n=12)=>lathe(m,[[y-h*.5,.001],[y-h*.5,a,b],[y+h*.5,a,b],[y+h*.5,.001]],c,n,t)
 function bulb(m,a,b,d,c,n=12,tex=6){
   lathe(m,[-1.568,-1.1,-.61,0,.61,1.1,1.568].map(q=>[b*sin(q),a*cos(q),d*cos(q)]),c,n,tex)
 }
 const {pos:[x,y,z],heading,phase,stride,swim,kick,jump,time}=actor
 const sway=sin(phase),breath=.006*sin(time*2.2)
 const base=bone(unit,x,y+breath+.034*stride*Math.abs(sway)*(1-swim),z,0,-heading)
 const spine=bone(base,0,0,0,-swim*(1.08+.36*stride)-.112*stride,0,sway*stride*.075)
 const body=bone(spine,0,-1.62,0)
 const chest=bone(body,0,1,0,0,sway*stride*.15)
 lathe(chest,[[-.26,.105,.078],[-.181,.184,.131],[-.045,.166,.117],[.148,.19,.139],[.293,.239,.154],[.376,.215,.123],[.463,.092,.087]],neoprene,18)
 band(chest,.003,.088,.187,.142,rubber)
 band(chest,.045,.012,.187,.142,amber)
 band(chest,.34,.038,.235,.149,copper)
 const head=bone(chest,0,.597,-.019,swim*.69)
 band(chest,.451,.072,.162,.158,slate)
 band(chest,.486,.032,.166,.161,rim,9,20)
 bulb(head,.157,.177,.166,copper,24)
 const visor=bone(head,0,.011,-.111,-PI/2)
 band(visor,.003,.062,.155,.147,rubber,6,24)
 band(visor,.038,.023,.148,.14,rim,9,24)
 bulb(bone(visor,0,.043,0),.129,.058,.126,glass,24)
 band(head,.003,.026,.161,.17,rubber,6,24)
 band(head,.049,.019,.154,.162,amber,6,24)
 // Multi-layer neck seal, reinforced jaw and recessed helmet lights.
 const lit=actor.mars?18:6
 for(let j=0;j<4;j++)band(chest,.408+j*.013,.009,.148,.151,j%2?titanium:rubber,6,16)
 band(bone(head,0,-.089,-.054),0,.045,.147,.16,rubber,6,16)
 band(bone(head,0,-.103,-.082),0,.032,.135,.15,slate,6,16)
 band(bone(head,0,-.1,-.219),0,.043,.061,.028,titanium,6,8)
 for(let j=-2;j<=2;j++)band(bone(head,j*.015,-.099,-.245),0,.032,.004,.005,rubber,6,4)
 band(bone(head,0,.124,-.123),0,.057,.091,.051,bootBlack,6,8)
 band(bone(head,0,.126,-.168),0,.024,.068,.008,ice,lit,8)
 // Hard torso insert with an oxygen indicator and parallel locking seals.
 band(bone(chest,0,.207,-.132),0,.189,.143,.042,rubber,6,8)
 band(bone(chest,0,.221,-.152),0,.144,.139,.042,slate,6,8)
 for(let j=-1;j<2;j++)band(bone(chest,j*.036,.215,-.195),0,.033,.014,.006,j===1?amber:glow,lit,6)
 // Centre spine, twin tanks, pressure dials, valve housings and hoses.
 const pack=bone(chest,0,.205,.148)
 band(pack,0,.427,.18,.067,slate,6,8)
 band(pack,0,.365,.159,.078,rubber,6,8)
 band(bone(pack,0,.116,.081),0,.016,.049,.009,glow,6,8)
 // The two wrists follow sockets on the weapon. Bend the elbows out and
 // down, and solve both upper and lower arm directions in the chest frame.
 let stock
 if(actor.armed){
   const pitch=Math.max(-.76,Math.min(.93,actor.aim))+actor.recoil*.096
   stock=bone(unit,.118,.292,-.112,pitch,.165)
   stock=bone(stock,0,0,-.336+actor.recoil*.046)
   actor.rifleFrame=new Matrix4().multiplyMatrices(chest,stock)
 }
 function hold(side){
   const u=new Vector3(.241*side,.319,0)
   const hand=(side>0?new Vector3(.004,-.075,.044):new Vector3(-.042,-.066,-.079)).applyMatrix4(stock)
   const axis=hand.clone().sub(u),distance=Math.min(.627,axis.length())
   axis.normalize()
   const bend=new Vector3(side*.54,-1,.17)
   bend.addScaledVector(axis,-axis.dot(bend)).normalize()
   const mid=u.clone().addScaledVector(axis,distance*.5).addScaledVector(bend,Math.sqrt(.318**2-(distance*.5)**2))
   const boneTo=(a,b)=>new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,-1,0),b.clone().sub(a).normalize())).setPosition(a).premultiply(chest)
   return {arm:boneTo(u,mid),elbow:boneTo(mid,hand)}
 }
 for(let side of [-1,1]){
   const ridge=bone(head,side*.073,.071,.081,.13,0,side*.18)
   band(ridge,0,.122,.024,.063,slate,6,7)
   band(ridge,.003,.018,.026,.067,ice,lit,7)
   const tank=bone(pack,side*.088,.004,.061)
   lathe(tank,[[-.243,.038],[-.219,.069],[-.176,.072],[.151,.072],[.19,.062],[.213,.026]],side===1?pale:amber,16)
   for(let i of [-1,1]){
     band(tank,i*.132,.038,.077,.077,neoprene)
     band(tank,i*.132+.002,.008,.078,.078,pale)
   }
   band(tank,-.224,.039,.069,.069,slate)
   band(tank,.221,.032,.031,.031,rim,9,9)
   band(tank,.249,.027,.036,.035,rubber)
   for(let j=0;j<10;j++){
     const t=j*.26
     band(bone(tank,side*(.043+.095*sin(t)),.187+.067*sin(t),-.135+.139*cos(t),-t,0,-side*.16),0,.054,.014,.014,rubber,6,6)
   }
   for(const h of [-.085,-.066,.082,.103])band(tank,h,.007,.073,.073,titanium,6,12)
   band(bone(tank,0,.027,.072),0,.096,.038,.014,rubber,6,8)
   for(let j=0;j<4;j++)band(bone(tank,0,.058-j*.021,.085),0,.011,.022,.004,j===3?amber:glow,lit,5)
   band(bone(tank,0,-.141,.073),0,.054,.031,.015,titanium,6,6)
   band(bone(tank,0,-.141,.087),0,.013,.017,.006,red,lit,6)
   // Flexible return lines curve down to the lumbar couplers.
   for(let j=0;j<9;j++){
     const a=j*.297
     band(bone(tank,side*(.042+.091*sin(a)),.073-.235*j/8,.034+.032*cos(a),0,0,side*.71*cos(a)),0,.048,.017,.018,j%3?rubber:titanium,6,6)
   }
   if(side===-1&&actor.mars){
     band(bone(tank,-.048,.281,.023),0,.272,.007,.007,bootBlack,6,6)
     band(bone(tank,-.048,.218,.024),0,.122,.017,.017,titanium,6,8)
     band(bone(tank,-.048,.416,.024),0,.023,.01,.01,red,18,6)
   }
   const port=bone(head,side*.143,0,0,0,0,-side*PI/2)
   band(port,.005,.042,.075,.075,rim,9)
   band(port,.032,.021,.057,.057,slate)
   band(port,.046,.011,.029,.029,glow)
   const angle=side*sway*stride,stroke=side*sin(kick)*swim
   const grip=stock&&hold(side)
   const arm=grip?.arm||bone(chest,.241*side,.319,0,-angle*.66*(1-swim)+swim*(1.03+.44*stride+.38*stroke)-.28*jump,0,side*(.141+.39*swim+.44*jump))
   bulb(arm,.109,.117,.123,slate)
   lathe(arm,[[-.34,.071],[-.226,.083],[-.094,.101],[.012,.091]],neoprene)
   band(arm,-.072,.092,.113,.122,copper)
   band(arm,-.107,.018,.114,.123,pale)
   const shoulder=bone(arm,side*.083,.012,0,0,0,-side*PI/2)
   band(shoulder,0,.048,.085,.098,bootBlack,6,10)
   band(shoulder,.022,.027,.078,.092,slate,6,10)
   band(shoulder,.038,.012,.039,.045,copper,6,8)
   band(shoulder,.046,.009,.02,.022,glow,lit,8)
   const elbow=grip?.elbow||bone(arm,0,-.318,0,.34+.22*stride+.18*swim,-side*.18)
   bulb(elbow,.075,.076,.085,rubber,8)
   lathe(elbow,[[-.27,.056],[-.18,.067],[-.076,.089],[0,.074]],slate)
   band(elbow,-.2,.075,.075,.077,rubber)
   band(elbow,-.185,.028,.078,.079,amber)
   bulb(bone(elbow,0,-.306,-.012),.061,.093,.053,neoprene)
   bulb(bone(elbow,-side*.039,-.296,-.048),.025,.061,.024,rubber,8)
   for(let i=-2;i<=1;i++){
     const finger=bone(elbow,.024*i+.012,-.368,-.025,.39)
     bulb(finger,.013,.041,.021,bootBlack,6)
     band(finger,-.002,.012,.014,.022,titanium,6,6)
   }
   const cuff=bone(elbow,side*.072,-.117,0,0,0,-side*PI/2)
   band(cuff,.005,.026,.054,.067,bootBlack,6,8)
   band(cuff,.023,.012,.041,.044,side===1?titanium:ice,side===1?6:lit,8)
   const thigh=bone(body,.109*side,.884,0,.58*angle*(1-swim)+.29*stroke+.19*stride+.3*jump,0,side*(.05+.055*swim))
   lathe(thigh,[[-.441,.08,.086],[-.267,.111,.113],[-.117,.118,.133],[.02,.102,.12],[.085,.058,.066]],neoprene)
   band(thigh,-.216,.052,.123,.13,slate)
   band(thigh,-.192,.012,.124,.133,amber)
   const pocket=bone(thigh,side*.09,-.171,0)
   band(pocket,0,.18,.061,.102,bootBlack,6,8)
   band(pocket,.016,.134,.068,.087,slate,6,8)
   band(pocket,.025,.023,.069,.09,copper,6,8)
   const knee=bone(thigh,0,-.414,0,-.08-.99*stride*Math.max(0,side*cos(phase))*(1-swim)-.458*swim*(1+stroke)-.65*jump)
   bulb(knee,.086,.093,.092,rubber,10)
   bulb(bone(knee,0,0,-.069),.08,.083,.049,copper,10)
   lathe(knee,[[-.389,.063,.073],[-.28,.073,.08],[-.15,.092,.107],[0,.078,.079]],slate)
   band(knee,-.232,.059,.087,.097,rubber)
   band(knee,-.253,.016,.088,.099,amber)
   const boot=bone(knee,0,-.368,-.044,-swim*.98)
   bulb(boot,.082,.082,.158,rubber,12)
   band(boot,-.054,.033,.086,.163,slate)
   band(boot,-.069,.018,.089,.162,bootBlack)
   for(let j=0;j<5;j++)band(bone(boot,0,-.078,-.097+.049*j),0,.012,.083,.019,rubber,6,6)
   band(bone(boot,0,0,.127),0,.04,.063,.032,copper,6,8)
   if(swim>.16)band(bone(boot,0,-.047,-.136-.146*swim),0,.026,.1,.185*swim,neoprene)
 }
 if(cursor>buf.length)throw Error('Suit vertex budget exceeded')
 return cursor/9
}
