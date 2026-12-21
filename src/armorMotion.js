// Original skinned armor, compressed to fifteen weighted joints. The same
// joint matrices feed the GPU and software triangle streams, with no new draw
// calls. Leg and arm IK preserves limb lengths; feet travel backwards during
// stance and lift only during swing, instead of dragging through the floor.
import {Matrix4,Quaternion,Vector3} from 'three'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Q=()=>new Quaternion()
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a,b,t)=>a+(b-a)*t
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
const tau=Math.PI*2
export const armorHeight=2.03
const jointMatrix=(rest,target,q)=>new Matrix4().makeRotationFromQuaternion(q).setPosition(target.clone().sub(rest.clone().applyQuaternion(q)))
const transformed=(pt,mat)=>pt.clone().applyMatrix4(mat)
const rotate=(axis,angle)=>Q().setFromAxisAngle(axis,angle)
function solve(a,b,c,start,end,bend){
 const l=a.distanceTo(b),m=b.distanceTo(c),delta=end.clone().sub(start)
 const distance=clamp(delta.length(),Math.abs(l-m)+.0001,l+m-.0005)
 const axis=delta.lengthSq()>.000001?delta.normalize():V(0,-1,0)
 const direction=bend.clone().addScaledVector(axis,-bend.dot(axis))
 if(direction.lengthSq()<.00001)direction.copy(V(1,0,0)).addScaledVector(axis,-axis.x)
 direction.normalize()
 const k=(l*l+distance*distance-m*m)/(2*distance)
 const middle=start.clone().addScaledVector(axis,k).addScaledVector(direction,Math.sqrt(Math.max(0,l*l-k*k)))
 const target=start.clone().addScaledVector(axis,distance)
 const qa=Q().setFromUnitVectors(b.clone().sub(a).normalize(),middle.clone().sub(start).normalize())
 const qb=Q().setFromUnitVectors(c.clone().sub(b).normalize(),target.clone().sub(middle).normalize())
 return {middle,target,qa,qb}
}
export function armorJoints(rig,a,grips=null){
 const p=rig.points,M=rig.matrices,time=a.time||0,phase=a.armorPhase??a.phase??0
 const speed=a.speed??(a.stride||0)*3.64,swim=clamp(a.swim||0),air=clamp(a.air??a.jump??0)*(1-swim)
 const move=clamp(speed/.9)*(1-air)*(1-swim),run=clamp((speed-3.5)/2.9)
 const landing=clamp(a.land||0)*(1-swim)
 const stance=mix(.64,.53,run),cycleDistance=mix(1.65,2.7,run)
 const reach=Math.min(.228,cycleDistance*stance/(2*armorHeight))*move
 const yaw=-(a.twist||0),forward=V(Math.sin(yaw),0,Math.cos(yaw))
 const lateral=V(forward.z,0,-forward.x)
 const breath=.003*Math.sin(time*2.5),sway=.017*Math.sin(phase)*move
 const drop=(.038+.025*run)*move+.057*landing+.035*air
 const origin=p[0].clone().addScaledVector(lateral,sway).add(V(0,breath-drop+.011*move*Math.cos(2*phase),0))
 const rootQ=rotate(Z,-.035*Math.sin(phase)*move)
 M[0]=jointMatrix(p[0],origin,rootQ)
 const chestQ=rootQ.clone().multiply(rotate(Y,.075*Math.sin(phase)*move)).multiply(rotate(X,-.06*move-.14*run*move-.045*landing+.035*(a.recoil||0)))
 M[1]=jointMatrix(p[1],transformed(p[1],M[0]),chestQ)
 const neckQ=chestQ.clone().multiply(rotate(X,clamp(a.aim||0,-.7,.7)*-.34*(1-swim)+.22*swim))
 M[2]=jointMatrix(p[2],transformed(p[2],M[1]),neckQ)
 const targets=[]
 for(let i=0;i<2;i++){
   const k=9+i*3,s=i===0?1:-1
   const f=((phase/tau+i*.5)%1+1)%1
   const swing=f>=stance?(f-stance)/(1-stance):0
   const travel=f<stance?1-2*f/stance:-Math.cos(Math.PI*swing)
   const lift=f<stance?0:Math.pow(Math.sin(Math.PI*swing),1.5)*mix(.075,.16,run)*move
   const foot=p[k+2].clone().addScaledVector(forward,travel*reach)
   foot.y+=lift
   foot.addScaledVector(forward,air*(s*.08-.045))
   foot.y+=air*(.09+(i===1?.06:0))
   foot.addScaledVector(Z,swim*.095*Math.sin((a.kick??time*4)+i*Math.PI))
   foot.y+=swim*.018
   foot.addScaledVector(lateral,s*landing*.022)
   const start=transformed(p[k],M[0]),ik=solve(p[k],p[k+1],p[k+2],start,foot,forward)
   M[k]=jointMatrix(p[k],start,ik.qa);M[k+1]=jointMatrix(p[k+1],ik.middle,ik.qb)
   const toe=rotate(X,(f<stance?0:.16*Math.sin(Math.PI*swing))*move+.21*air+.16*swim*Math.cos(time*4+i*Math.PI))
   M[k+2]=jointMatrix(p[k+2],ik.target,toe)
   targets.push({hip:start,knee:ik.middle,ankle:ik.target,desired:foot,stance:f<stance})
 }
 for(let i=0;i<2;i++){
   const k=3+i*3,s=i===0?1:-1
   const start=transformed(p[k],M[1])
   const idle=transformed(p[k+2],M[1])
   const swing=Math.cos(phase+i*Math.PI)
   const hand=idle.add(V(s*.008*move,.038*move+.055*run*move,.11*move*swing))
   hand.y+=.035*air;hand.z+=.06*air
   hand.x+=s*.065*swim;hand.y+=swim*(.06+.18*(1+Math.cos(time*3.5+i*Math.PI))*.5)
   hand.z+=swim*.10*Math.sin(time*3.5+i*Math.PI)
   if(grips)hand.lerp(grips[i],clamp(a.weaponMix??1)*(1-swim))
   const bend=grips?V(s*.48,-.8,-.22):V(s*.14,-.18,-1)
   const ik=solve(p[k],p[k+1],p[k+2],start,hand,bend)
   M[k]=jointMatrix(p[k],start,ik.qa);M[k+1]=jointMatrix(p[k+1],ik.middle,ik.qb)
   M[k+2]=jointMatrix(p[k+2],ik.target,ik.qb)
   targets.push({shoulder:start,elbow:ik.middle,wrist:ik.target,desired:hand})
 }
 return targets
}
export function initArmorRig(points,weights){
 return {points:Array.from({length:15},(_,i)=>V(...points.subarray(i*3,i*3+3))),weights,matrices:Array.from({length:15},()=>new Matrix4())}
}
export function poseArmor(model,a){
 const {rig,frames,xyz}=model,swim=clamp(a.swim||0),tilt=swim*1.18
 const yaw=Math.PI-a.heading
 const world=new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(tilt))
 const base=V(0,1.62,0).applyMatrix4(world)
 world.setPosition(a.pos[0]-base.x,a.pos[1]-base.y,a.pos[2]-base.z)
 const scale=armorHeight
 world.multiply(new Matrix4().makeScale(scale,scale,scale))
 const inverse=world.clone().invert()
 let grips=null
 if(a.weapon==='machine'||a.weapon==='rifle'||a.armed){
   const gun=new Matrix4().makeRotationY(-a.heading).setPosition(...a.pos)
   const recoil=clamp(a.recoil||0),reload=clamp(a.reload||0)
   gun.multiply(new Matrix4().makeTranslation(.12,-.24-.13*reload,-.32+.052*recoil))
   gun.multiply(new Matrix4().makeRotationX(clamp(a.aim||0,-.85,.76)+.05*recoil-.36*reload))
   if(a.weapon==='machine')a.machineFrame=gun
   else a.rifleFrame=gun
   grips=[V(-.02,-.065,-.18),V(.035,-.07,.06)].map(v=>v.applyMatrix4(gun).applyMatrix4(inverse))
 }
 armorJoints(rig,a,grips)
 const mat=rig.matrices.map(m=>world.clone().multiply(m).elements),weights=rig.weights
 for(let i=0,j=0;i<xyz.length;i+=3,j+=8){
   const x=frames[i]/26000,y=frames[i+1]/26000,z=frames[i+2]/26000
   let u=0,v=0,w=0,total=0
   for(let k=0;k<4;k++){
     const f=weights[j+4+k];if(!f)continue
     const m=mat[weights[j+k]]
     u+=f*(m[0]*x+m[4]*y+m[8]*z+m[12]);v+=f*(m[1]*x+m[5]*y+m[9]*z+m[13]);w+=f*(m[2]*x+m[6]*y+m[10]*z+m[14]);total+=f
   }
   if(total){xyz[i]=u/total;xyz[i+1]=v/total;xyz[i+2]=w/total}
   else {const m=mat[0];xyz[i]=m[0]*x+m[4]*y+m[8]*z+m[12];xyz[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];xyz[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14]}
 }
}
