import React,{useEffect,useRef} from 'react'
import {coveGate,marsGate} from './portal.js'
import {ease,passageFrame} from './transit.js'
const {cos,sin,PI,min,max,hypot}=Math
const tau=2*PI
// Build a translucent whirl of fine filaments once. A compositor transform
// keeps this layer moving even when the 3D scene is compiling its shaders.
function filaments(canvas,reverse){
 const n=canvas.width=canvas.height=880,c=canvas.getContext('2d')
 c.translate(n/2,n/2)
 c.globalCompositeOperation='lighter'
 for(let k=0;k<196;k++){
   c.beginPath()
   const phase=k*2.39996
   for(let j=0;j<=90;j++){
     const z=j/90,r=(.035+.46*z*z)*n
     const a=phase+(reverse?-1:1)*(1.74*z+.083*sin(11*z+phase*3)+.07*cos(15*z-4*phase))
     c.lineTo(r*cos(a),r*sin(a))
   }
   c.lineWidth=k%7?1:3.6
   c.strokeStyle=k%7?'#92e8ff26':'#fbe3cd14';c.stroke()
 }
}
function centre(eye,gate,aspect){
 if(!eye||!gate)return [0,0]
 const [x,y,z,a,b,fov]=eye,X=gate[0]-x,Y=gate[1]-y,Z=gate[2]-z
 const front=X*sin(a)-Z*cos(a),depth=front*cos(b)+Y*sin(b)
 if(depth<1)return [0,0]
 const k=.5/(depth*Math.tan(fov*.5))
 return [max(-.41,min(.41,(X*cos(a)+Z*sin(a))*k/aspect)),max(-.41,min(.41,(front*sin(b)-Y*cos(b))*k))]
}
export default function Crossing({trip}){
 const ref=useRef(),lines=useRef(),title=useRef()
 const {toMars,polar}=trip
 useEffect(()=>{
   const canvas=ref.current,c=canvas.getContext('2d'),host=canvas.parentElement
   let raf,elapsed=0,readyAt,previous,swapped=false,seed=1128
   const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
   const dust=Array.from({length:420},()=>[rand()*tau,.65+rand()*.6,rand(),rand()])
   const [ox,oy]=centre(trip.eye,polar?null:toMars?coveGate:marsGate,innerWidth/innerHeight)
   if(!trip.reduced)filaments(lines.current,!toMars)
   function paint(now){
     if(trip.reduced){
       if(!swapped){swapped=true;trip.covered()}
       if(trip.ready)trip.finish()
       else raf=requestAnimationFrame(paint)
       return
     }
     elapsed+=min(40,max(0,now-(previous??now)));previous=now
     if(trip.ready&&readyAt==null)readyAt=elapsed
     const {enter,leave,travel,light,bend}=passageFrame(elapsed,readyAt)
     const t=elapsed*.001
     const scale=min(1,1160/innerWidth,780/innerHeight)
     const w=Math.floor(innerWidth*scale),h=Math.floor(innerHeight*scale)
     if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
     const L=hypot(w,h)*.54
     const mix=toMars?light:1-light
     const cold=polar?[100,196,255]:[27,186,246],hot=polar?[88,248,162]:[254,112,46]
     const rgb=cold.map((x,i)=>Math.round(x+(hot[i]-x)*mix)).join(',')
     const ink=a=>'rgba('+rgb+','+a+')'
     const sx=w*(.5+ox*(1-enter)),sy=h*(.5+oy*(1-enter))
     const dx=.075*sin(t*2.17)*bend*L,dy=.058*sin(t*3.14)*bend*L
     const x=sx+dx,y=sy+dy
     const outer=L*enter,inner=L*leave*1.41
     const strength=ease(0,.26,enter)*(1-ease(.55,1,leave))
     host.style.opacity=strength
     lines.current.style.opacity=.83*ease(.53,1,enter)*(1-ease(0,.39,leave))
     title.current.style.opacity=ease(720,1100,elapsed)*(1-ease(0,.42,leave))
     title.current.style.transform='translateY('+(1-enter-leave)*12+'px)'
     c.globalCompositeOperation='source-over';c.globalAlpha=1
     c.clearRect(0,0,w,h)
     const haze=c.createRadialGradient(x,y,0,x,y,L*1.28)
     haze.addColorStop(0,'#010616');haze.addColorStop(.05,'#020818')
     haze.addColorStop(.066,ink(1));haze.addColorStop(.135,'#092139');haze.addColorStop(.35,'#071326')
     haze.addColorStop(1,'#010410')
     c.fillStyle=haze;c.fillRect(0,0,w,h)
     c.globalCompositeOperation='lighter'
     const turn=toMars?1:-1
     for(let j=0;j<38;j++){
       const u=(j/38+travel)%1,r=L*(.077+1.08*u**2.64)
       const k=.16+.84*sin(j*1.947)**6,twist=turn*(t*.44+u*1.21)
       c.beginPath()
       for(let i=0;i<68;i++){
         const a=tau*i/68,v=a+twist
         const radius=r*(1+.083*sin(3*v)+.04*sin(8*v+t*1.2)+.034*cos(13*v-t))
         c.lineTo(x-dx*u+cos(a)*radius,y-dy*u+sin(a)*radius)
       }
       c.closePath()
       const alpha=k*ease(0,.28,u)*(1-ease(.79,1,u))
       c.lineWidth=.032*r+1.6;c.strokeStyle=ink(alpha*.21);c.stroke()
       c.lineWidth=.6+k;c.strokeStyle=ink(alpha*.77);c.stroke()
     }
     // Project each tracer at two distinct depths during its exposure.
     for(const [a,r,b,v] of dust){
       const u=(b+travel*(.62+v*.83))%1,f=1.09-u
       const rad=L*r*.093/f,tail=L*r*.093/(f+.028+.055*v)
       const angle=a+turn*(f*.65+t*.28)
       c.globalAlpha=(.41+.59*v)*ease(0,.18,u)*(1-ease(.95,1,u))
       c.lineWidth=.55+v*1.37;c.strokeStyle=v>.71?'#fff4cd':ink(.9)
       c.beginPath();c.moveTo(x+cos(angle)*rad,y+sin(angle)*rad)
       c.lineTo(x+cos(angle+.034*turn)*tail,y+sin(angle+.034*turn)*tail);c.stroke()
     }
     c.globalAlpha=1
     const radius=inner+.077*L
     const glow=c.createRadialGradient(x,y,0,x,y,radius*1.64)
     for(const [k,a] of [[0,'#01051b'],[.48,'#010314'],[.54,ink(.96)],[.573,'#fff9db'],[.61,ink(.72)],[1,ink(0)]])glow.addColorStop(k,a)
     c.globalCompositeOperation='source-over';c.fillStyle=glow;c.fillRect(0,0,w,h)
     if(enter<1||leave>0){
       const r=leave?inner:outer
       c.globalCompositeOperation=leave?'destination-out':'destination-in'
       const mask=c.createRadialGradient(x,y,r*.84,x,y,max(.1,r*1.06))
       mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0')
       c.fillStyle=mask;c.fillRect(0,0,w,h)
     }
     if(enter===1&&!swapped){swapped=true;trip.covered()}
     if(leave===1)trip.finish()
     else raf=requestAnimationFrame(paint)
   }
   raf=requestAnimationFrame(paint)
   return ()=>cancelAnimationFrame(raf)
 },[trip])
 return <div className={'passage wormhole'+(trip.reduced?' static':'')} role="status">
   <canvas ref={ref}/><canvas ref={lines} className="filaments"/>
   <div ref={title}>{polar?(toMars?'Hollow Earth':'Antarctic Ocean'):toMars?'Ares Basin':'The Arcade'}<small>{polar?'Polar passage':toMars?'Mars':'Lost Cove'}</small></div>
 </div>
}
