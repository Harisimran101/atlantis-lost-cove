import React,{useEffect,useRef} from 'react'
const {sin,cos,PI}=Math
const tau=2*PI
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
// A curved passage in perspective. The entrance grows from the centre of
// the ring. The exit opens only once the destination has painted a frame.
export default function Crossing({toMars,landed,polar}){
 const ref=useRef(),arrival=useRef(0)
 useEffect(()=>{if(landed)arrival.current=performance.now()},[landed])
 useEffect(()=>{
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const canvas=ref.current,c=canvas.getContext('2d')
   let raf,seed=5589
   const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
   const dust=Array.from({length:625},()=>[rand()*tau,.16+rand()*.95,rand(),rand()])
   const start=performance.now()
   function render(now){
     const t=(now-start)*.001,exit=arrival.current?ease((now-arrival.current)/830):0
     const scale=Math.min(1,1390/innerWidth,940/innerHeight)
     const w=Math.floor(innerWidth*scale),h=Math.floor(innerHeight*scale)
     if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
     const L=Math.hypot(w,h)*.55
     const ramp=ease((t-.57)*.7),mix=toMars?ramp:1-ramp,speed=t*.38+.57*ramp+.34*exit
     const cold=polar?[120,212,255]:[41,205,241],hot=polar?[113,255,191]:[255,134,67]
     const rgb=cold.map((x,i)=>Math.round(x+(hot[i]-x)*mix)).join(',')
     const ink=a=>'rgba('+rgb+','+a+')'
     const bend=ease(t*1.81)*(1-ease((t-1.7)*1.07))
     const dx=.116*sin(t*2.82)*bend,dy=.079*sin(t*3.64)*bend
     const rx=w*.5+dx*L,ry=h*.5+dy*L
     c.setTransform(1,0,0,1,0,0)
     c.globalCompositeOperation='source-over'
     c.globalAlpha=1;c.fillStyle='#01040e';c.fillRect(0,0,w,h)
     const haze=c.createRadialGradient(rx,ry,0,rx,ry,L)
     for(const [k,a] of [[0,0],[.051,.08],[.072,.88],[.113,.13],[.26,.08],[.4,.27],[.67,.05],[1,.0]])haze.addColorStop(k,ink(a))
     c.fillStyle=haze;c.fillRect(0,0,w,h)
     c.globalCompositeOperation='lighter'
     const path=(a,f,offset=0)=>{
       const z=.078/(.064+f),ang=a+1.7*f+.65*t
       const ripple=.045*sin(6*ang+8*f-t*3)+.066*cos(3*ang+f*5+t)+.019*cos(11*ang-7*f)
       const R=L*z*(1+offset+ripple)
       return [w*.5+dx*L*(2*f-f*f)+cos(ang)*R,h*.5+dy*L*(2*f-f*f)+sin(ang)*R]
     }
     // Foreshortened folds, with a second, inner layer of moving filaments.
     for(let j=0;j<62;j++){
       const f=(j/62+1-speed%1)%1
       const u=(.5+.5*cos(j*.794))**5
       c.lineWidth=1+Math.pow(1-f,3)*(5+u*20)
       c.strokeStyle=ink(.031+.097*u)
       c.beginPath()
       for(let k=0;k<83;k++){
         const pt=path(k/82*tau,f)
         if(!k)c.moveTo(...pt);else c.lineTo(...pt)
       }
       c.closePath();c.stroke()
       c.lineWidth=.7+u*1.2;c.strokeStyle=ink(.073+u*.445);c.stroke()
     }
     for(let j=0;j<98;j++){
       const a=j*2.39996,offset=.14*sin(j*9)
       c.strokeStyle=j%6?ink(.086):'rgba(255,227,182,.145)'
       c.lineWidth=.7+(j%5)*.34;c.beginPath()
       for(let i=0;i<=28;i++){
         const f=i/28
         const p=path(a+.12*sin(12*f+speed*9+a),f,offset)
         if(i)c.lineTo(...p);else c.moveTo(...p)
       }
       c.stroke()
     }
     for(const [a,r,u,b] of dust){
       const f=1-((u+speed*(.56+.92*b))%1),tail=f+.006+.049*b
       const p=path(a,f,r-1),q=path(a,tail,r-1)
       c.strokeStyle=b>.69?'#fff8e4':ink(.91)
       c.lineWidth=.5+1.28*b;c.globalAlpha=(1-f)*(.29+.68*b)
       c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()
     }
     c.globalAlpha=1
     const r=L*(.062+.92*exit)
     const pulse=c.createRadialGradient(rx,ry,0,rx,ry,r*1.66)
     pulse.addColorStop(0,'#010510');pulse.addColorStop(.49,'#020314');pulse.addColorStop(.548,ink(.87));pulse.addColorStop(.579,'#fffde4');pulse.addColorStop(.602,ink(.5));pulse.addColorStop(1,ink(0))
     c.globalCompositeOperation='source-over';c.fillStyle=pulse;c.fillRect(0,0,w,h)
     if(exit>0){
       c.globalCompositeOperation='destination-out'
       const iris=c.createRadialGradient(rx,ry,r*.79,rx,ry,r*1.05)
       iris.addColorStop(0,'#fff');iris.addColorStop(1,'#fff0')
       c.fillStyle=iris;c.fillRect(0,0,w,h)
     }
     if(exit<1)raf=requestAnimationFrame(render)
   }
   raf=requestAnimationFrame(render)
   return ()=>cancelAnimationFrame(raf)
 },[toMars,polar])
 return <div className={'passage wormhole '+(toMars?'outward':'homeward')+(landed?' landed':'')} role="status">
   <canvas ref={ref}/><div>{polar?(toMars?'Hollow Earth':'Antarctic Ocean'):toMars?'Ares Basin':'The Arcade'}<small>{polar?'Polar passage':toMars?'Mars':'Lost Cove'}</small></div>
 </div>
}
