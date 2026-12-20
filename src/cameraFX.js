// Displacement over a 1/60 s virtual exposure. UV motion includes
// rotation, lens change, and parallax from the depth buffer.
const {sin,cos,tan,min,max,hypot,abs}=Math
const zero=[0,0,0,0,0,0]
export function shutter(r,pose,dt,w,h){
 const old=r.previousLens
 r.previousLens=pose
 if(!old||!dt||r.reduced||r.flight||r.reading||r.crossing||r.takePhoto||
    r.settings.paused||!r.settings.post||!r.settings.motion)return zero
 const [x,y,z,yaw,pitch,fov]=pose
 const dx=x-old[0],dy=y-old[1],dz=z-old[2]
 if(hypot(dx,dy,dz)>5||abs(yaw-old[3])>.52||abs(fov-old[5])>.35)return zero
 const exposure=r.settings.motion*min(1.7,1/(60*dt))
 const k=exposure/(2*tan(fov*.5)),a=h/w
 const u=dx*cos(yaw)+dz*sin(yaw),v=dx*sin(yaw)-dz*cos(yaw)
 const blur=[(yaw-old[3])*k*a,(pitch-old[4])*k,(fov-old[5])*k*2,
    u*k*a,(dy*cos(pitch)-v*sin(pitch))*k,(v*cos(pitch)+dy*sin(pitch))*exposure]
 return blur.some(n=>abs(n)>.00009)?blur:zero
}
// Start on the first rendered frame of the new atmosphere. Cap the step
// so a long shadow bake cannot skip the entire transition.
export function solarSweep(){
 let lastDay=-1,world=-1,start=0,p=1
 return function update(day,scene,reduce,now){
    const capture=lastDay>=0&&lastDay!==day&&scene===world&&!reduce
    if(scene!==world||reduce)p=1
    if(capture){start=now;p=0}
    else if(p<1){p=min(1,p+min(.12,max(0,now-start)/1390));start=now}
    lastDay=day;world=scene
    return {capture,phase:p*p*(3-2*p)}
 }
}
