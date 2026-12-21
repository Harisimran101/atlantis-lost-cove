// Camera, chart compositing and reticle share one reversible parameter.
// Limit the distance covered after a skipped frame or a suspended tab.
export const ease=(a,b,v)=>{
 const q=Math.min(1,Math.max(0,(v-a)/(b-a)))
 return q*q*(3-2*q)
}
export function advanceFlight(f,ms,decoded){
 const step=Math.min(42,Math.max(0,ms))/f.duration
 const dest=f.out?(decoded?1:.21):(!decoded ? .99 : f.ready ? 0 : .73)
 f.u=f.out?Math.min(dest,f.u+step):Math.min(f.u,Math.max(dest,f.u-step))
 f.still=f.out&&f.u>=.69
 return f.u
}
export function surveyView(r,h,u){
 const [px,py,pz]=r.pos
 const view=r.flight?.view||r.survey||{x:px,z:pz,s:h/140}
 // Inside the 3D far plane, project a vertical north-up camera at the
 // same metres-per-pixel as the chart. Continue the ascent on the atlas.
 const floor=r.mars?512:r.deep?-3800:0
 const s0=h/(2*Math.tan(.56)*(r.deep?87:52))
 const k=ease(.46,.825,u)
 const s=s0*Math.pow(view.s/s0,k)
 return {x:px+(view.x-px)*k,z:pz+(view.z-pz)*k,s,
    height:Math.max(floor,py-1.62)+Math.min(r.deep?216:163,h/(2*Math.tan(.56)*s))}
}
export function ascent(r,eye,h){
 const u=r.flight.u??0
 if(u===0)return eye
 const [x,y,z,yaw,pitch,fov]=eye
 const view=surveyView(r,h,u),rise=ease(0,.46,u),turn=ease(.035,.445,u)
 const heading=Math.atan2(Math.sin(yaw),Math.cos(yaw))
 return [x+(view.x-x)*rise,y+(view.height-y)*rise,z+(view.z-z)*rise,
   heading*(1-turn),pitch+(-Math.PI/2-pitch)*turn,fov+(1.12-fov)*rise+.086*Math.sin(rise*Math.PI)]
}
export function passageFrame(elapsed,readyAt){
 const enter=ease(0,710,elapsed)
 const leave=readyAt==null?0:ease(0,930,elapsed-Math.max(readyAt,1920))
 const t=elapsed*.001
 return {enter,leave,travel:t*.24+.36*ease(.24,2.37,t)+.09*leave,
   light:ease(.58,1.92,t),bend:ease(0,.96,t)*(1-ease(1.26,2.62,t))}
}
