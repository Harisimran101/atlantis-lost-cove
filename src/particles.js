import {ease} from './transit.js'
import {wave} from './world.js'
import {waveScale,solar} from './atmosphere.js'
import {N,rainSpan} from './shadow.js'
const {cos,sin,min,max,floor,PI}=Math
const wrap=x=>x-floor(x+.5)
export const capacity=24576
let seed=5938
const seeds=Float32Array.from({length:32768*5},()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
// Screen-space endpoints retain view depth. They are depth tested against
// opaque surfaces at drawing time in both the GL and software backends.
export function spray(data,roof,pose,t,settings,under,aspect,flight=0){
 const visibility=1-ease(.015,.18,flight)
 if(!visibility)return 0
 const [x,y,z,yaw,pitch,fov]=pose
 const {weather,day,quality=1}=settings
 const cold=settings.cold??(settings.polar?1:0),rain=(settings.rain??1)*(1-cold)
 const originalWeather=settings.rainWeather??weather
 const f=.5/Math.tan(fov/2),cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch)
 let count=0
 function draw(px,py,pz,dx,dy,dz,width,alpha,kind,bias=0){
   if(count>=capacity||alpha<.014)return
   const a=px-x,b=py-y,c=pz-z,d=a*sy-c*cy,D=cp*d+sp*b
   if(D<.23||D>29)return
   const bx=(a*cy+c*sy)*f/D/aspect,by=(b*cp-sp*d)*f/D
   if(Math.abs(bx)>.545||Math.abs(by)>.545)return
   const side=dx*sy-dz*cy,dd=cp*side+sp*dy,inv=1/max(.15,D+dd)
   const du=((dx*cy+dz*sy)*f/aspect-bx*dd)*inv
   const dv=((dy*cp-sp*side)*f-by*dd)*inv
   const len=Math.hypot(du*aspect,dv)
   const scale=len>.047?.047/len:1
   const k=count++*8
   data[k]=bx+.5;data[k+1]=.5-by;data[k+2]=du*scale;data[k+3]=-dv*scale
   data[k+4]=max(.01,D-bias);data[k+5]=width;data[k+6]=visibility*alpha*min(1,D*2);data[k+7]=kind
 }
 if(under){
   // Suspended sediment and two vents that release rising bubble clusters.
   for(let i=0;i<[630,1200,1780][quality];i++){
     let j=i*5,a=seeds[j],b=seeds[j+1],c=seeds[j+2],u=seeds[j+3]
     const px=x+13*wrap(a+(.077*t-x)/13),py=y+11*wrap(b+(.038*t-y)/11),pz=z+13*wrap(c-z/13)
     if(py>=-.08)continue
     const dist=Math.hypot(px-x,py-y,pz-z)
     draw(px+.082*sin(t*.317+13*c),py,pz,0,0,0,min(.0066,(.0017+.004*u)*f/max(.25,dist))+.00067,(.09+.56*u*u)*max(0,1-dist*.115),day===2&&y> -3000&&u>.883?3:1)
   }
   for(let vent=0;vent<3;vent++){
     const [vx,vy,vz]=[[-1.83,-8.74,-19.03],[4.44,-8.96,-22.11],[2.98,-8.02,-33.23]][vent]
     for(let i=0;i<62;i++){
       let j=5*i+117*vent,k=seeds[j],a=(seeds[j+1]*12+t*(.65+.28*k))%12
       if(a>-vy)continue
       const px=vx+.06*a+.104*sin(3*a+k*8)+.028*a*sin(j),pz=vz+.123*sin(1.7*a+j)
       const w=(.014+.038*k*k)*f/max(.6,Math.hypot(px-x,vy+a-y,pz-z))
       draw(px,vy+a,pz,0,0,0,min(.018,w),.32+.33*k,2)
     }
   }
 }else if(cold>.002&&settings.snow!==0){
   // Periodic, overlapping world volumes. Integrate the gust so wind
   // changes velocity continuously without shifting the flake positions.
   const intensity=(settings.snow??1)*cold
   if(!intensity)return 0
   const baseline=[4650,7580,10900][quality]
   const limit=Math.ceil(baseline*intensity**.82)
   const gust=.53*sin(t*.87)+.16*sin(t*1.77)
   // Keep existing paths intact as the slider adds windblown snow.
   const drift=t*1.19+gust
   const wind=1.19+.46*cos(t*.87)+.283*cos(t*1.77)
   for(let i=0;i<limit;i++){
     const j=i*5,a=seeds[j],b=seeds[j+1],c=seeds[j+2],size=seeds[j+3],s=seeds[j+4]
     const span=i%6===0?7.6:i%3===1?18:43
     const phase=t*(.71+1.97*s)+a*63.7
     const rate=.37+.92*size+.21*s,slide=(.62+.76*b)*(i>=baseline?2.24:1)
     const dx=span*wrap(a+(drift*slide+.196*sin(phase)-x)/span)
     const dz=span*wrap(b+(-.27*drift+.182*cos(phase*.92)-z)/span)
     const dy=span*wrap(c+(.088*sin(phase)-rate*t-y)/span)
     const py=y+dy,px=x+dx,pz=z+dz
     if(py<-.074||cp*(dx*sy-dz*cy)+sp*dy<.23)continue
     const dist=Math.sqrt(dx*dx+dy*dy+dz*dz)
     if(dist>span*.49||dist<.34)continue
     const u=Math.round(((px+.137*py)/rainSpan+.5)*N),v=Math.round(((pz-.055*py)/rainSpan+.5)*N)
     const ground=u>=0&&v>=0&&u<N&&v<N?roof?.[u+N*v]??-50:-50
     if(py<ground||py<.25&&py<wave(px,pz,t)*waveScale(settings))continue
     const fade=min(1,(.49-dist/span)*8,(dist-.34)*1.7,(py-max(ground,0)+.072)*6)
     const blur=max(0,1.8-dist)
     const width=min(.023,.00094+f*(.0048+size*.010+blur*blur*.007)/max(.63,dist))
     const alpha=(.46+.52*size)*fade*(.75+.24*sin(phase*2.31))*(1-.44*blur)*(day===2?.78:1)
     const dt=.013+.008*s
     draw(px,py,pz,dt*(wind*slide+.41*cos(phase)),-rate*dt,dt*(-.28*wind-.31*sin(phase*.92)),width,alpha,6)
   }
 }
 if(!under&&originalWeather===2&&roof&&rain>.015){
   // Intersect each oblique trajectory with a rain-depth texel. Position
   // the trajectory exactly on that ray, including on narrow capstones.
   const strength=waveScale(settings)
   const limit=Math.ceil([10500,15500,20600][quality]*(rain**.82))
   const sun=solar[day]
   // Wide rain columns extend beyond the middle distance. Interleave a
   // smaller volume so the foreground still reads in a tight field of view.
   const zoom=max(1,min(2.45,f/.86))
   const core=10.8/Math.sqrt(zoom)
   // Reject columns against the horizontal view planes before sampling
   // waves or spawning splash segments. Include the wind and impact radius.
   const slope=.55*aspect/f
   const sideWind=-.137*cy+.055*sy
   const depthBound=sp+cp*(-.137*sy-.055*cy)
   for(let i=0;i<limit;i++){
     const j=i*5,a=seeds[j],b=seeds[j+1],c=seeds[j+2],size=seeds[j+3],s=seeds[j+4]
     const freq=.50+.29*s,phase=t*freq+c,cycle=floor(phase)
     const span=i%5<2?core:32
     const rx=x+span*wrap(a+cycle*.2741-x/span),rz=z+span*wrap(b+cycle*.4147-z/span)
     const u=Math.round((rx/rainSpan+.5)*N),v=Math.round((rz/rainSpan+.5)*N)
     // Stay on the actual wind ray. The camera can also be on a tall
     // outer island where a sea-level emitter would be below the player.
     const x0=rx,z0=rz
     const solid=u>=0&&v>=0&&u<N&&v<N?roof[u+N*v]:-50
     const age=(phase-cycle-.79)/freq
     if(age>.36)continue
     const speed=5.98+3.89*size
     const y0=max(solid,0)-min(age,0)*speed
     const forward=(x0-x)*sy-(z0-z)*cy
     const centre=cp*forward+depthBound*y0-sp*y
     const side=(x0-x)*cy+(z0-z)*sy+sideWind*y0
     const vertical=cp*(y0-y)-sp*(forward+(-.137*sy-.055*cy)*y0)
     if(centre<-.56||centre>29.8||Math.abs(side)>slope*(centre+.82)+.46||Math.abs(vertical)*f>.55*(centre+.82)+.55*f)continue
     // A submerged roof at least two metres down guarantees full chop.
     // Keep exact bathymetry in the shallows and skip repeat terrain queries offshore.
     const bed=solid < -2 ? solid : undefined
     const water=solid<.28&&age>-.15?wave(x0,z0,t-age,bed)*strength:0
     let py=max(solid,water)
     if(age<0){
       py-=age*speed
       // Analytic sway vanishes at impact, so the trail meets its splash.
       const gust=.118*sin(t*1.77+z0*.28)+.056*(s-.5)
       const bend=min(1,-age*4)
       const px=x0-.137*py+gust*bend,pz=z0+.055*py
       const vx=px-x,vy=py-y,vz=pz-z,dist=Math.sqrt(vx*vx+vy*vy+vz*vz)
       if(dist>21||dist<.39)continue
       const exposure=.009+.007*size+.003*b
       const len=speed*exposure*min(1,.28+dist*.24)
       const facing=max(0,(vx*sun[0]+vy*sun[1]+vz*sun[2])/dist)
       const bright=.95+.31*facing**4
       const opacity=(.204+.41*size)*min(1,(21-dist)*.079)*min(1,dist*.82)*bright
       const width=min(.0043,.00079+f*(.0011+.0021*size)/max(.87,dist))
       draw(px,py,pz,(-.137+gust)*len,len,.055*len,width,opacity,0)
     }else{
       const afloat=water>solid
       const hy=afloat?wave(x0,z0,t,bed)*strength:solid
       const px=x0-.137*hy,pz=z0+.055*hy,dist=Math.hypot(px-x,hy-y,pz-z)
       if(dist>14)continue
       // The impact throws secondary droplets along ballistic paths.
       if(age<.208)for(let k=0;k<3;k++){
         const angle=PI*2*(a+.333333*k),rad=age*(.21+.39*s)
         const lift=(.42+.61*size+.124*k)*age-4.905*age*age
         if(lift<0)continue
         draw(px+cos(angle)*rad,hy+.008+lift,pz+sin(angle)*rad,.004*cos(angle),.007,.004*sin(angle),min(.0045,.00154+.0062/max(1,dist)),(.34+.55*size)*(1-age/.21),1,.045)
       }
       if(afloat&&dist<10&&size>.42){
         const r=.008+.55*age,opacity=.312*(1-age/.36)*min(1,6/dist)
         for(let k=0;k<12;k++){
           const a0=k*.523599
           draw(px+r*cos(a0),hy+.003,pz+r*sin(a0),r*(cos(a0+.523599)-cos(a0)),0,r*(sin(a0+.523599)-sin(a0)),.00128,opacity,4)
         }
       }
     }
   }
 }else if(!under&&cold<.48&&day===2&&settings.animals){
   for(let i=0;i<95;i++){
     const j=i*5,a=seeds[j],b=seeds[j+1],c=seeds[j+2]
     const pulse=max(0,sin(t*(.65+seeds[j+3])+27*a))**7
     draw(-5.6-a*5+.47*sin(t*.47+32*c),.7+b*3+.35*cos(t*.53+a*14),11-18*c+.4*cos(t*.62+b*12),0,0,0,.0068,pulse*.87,5)
   }
 }
 return count
}

const colors=['213,235,248','218,250,255','188,248,255','82,255,236','205,239,251','244,251,143']
// Bucket similar streaks and ring segments into shared canvas paths.
// Depth testing and movement remain per droplet.
const batches=Array.from({length:128},()=>[])
const snowTiles=[]
function flake(night){
 const n=+night
 if(snowTiles[n])return snowTiles[n]
 const c=document.createElement('canvas')
 c.width=c.height=32
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(15,14,0,16,16,16)
 g.addColorStop(0,night?'#c3e4ff':'#fff');g.addColorStop(.34,'#e6f8fff0')
 g.addColorStop(.62,'#cae6fa80');g.addColorStop(1,'#d8f5ff00')
 ctx.fillStyle=g;ctx.fillRect(0,0,32,32)
 return snowTiles[n]=c
}
let streams
export function precipitation(rig,pose,depth,w,h,roof){
 const canvas=rig.mist
 if(!canvas)return
 const {under,settings,time}=rig
 if(!under&&!((settings.cold??(settings.polar?1:0))>.002&&settings.snow!==0)&&(settings.rainWeather??settings.weather)!==2&&settings.day!==2){canvas.hidden=true;return}
 canvas.hidden=false
 const scale=!under&&(settings.weather===2||settings.polar)?max(1,min(2,560/h)):1
 const W=Math.round(w*scale),H=Math.round(h*scale)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,W,H)
 const buf=streams??=new Float32Array(capacity*8)
 const n=spray(buf,roof,pose,time,settings,under,w/h,rig.flight?.u)
 ctx.lineCap='round'
 for(let i=0;i<n*8;i+=8){
   const x=W*buf[i],y=H*buf[i+1],kind=buf[i+7],width=max(.66,H*buf[i+5])
   if(x<0||y<0||x>=W||y>=H)continue
   const index=floor(w*buf[i])+floor(h*buf[i+1])*w
   if(index>=0&&index<w*h&&depth[index]*buf[i+4]>1)continue
   const rgb=colors[kind],opacity=buf[i+6]*(kind===0?(settings.day===2?.49:.63):1)
   if(kind===6){
     const sprite=flake(settings.day===2),s=max(1.9,width*1.33)
     ctx.globalAlpha=min(1,opacity*1.18)
     ctx.drawImage(sprite,x-s*.5,y-s*.5,s+Math.abs(W*buf[i+2])*.51,s+Math.abs(H*buf[i+3])*.58)
   }else if(kind===0||kind===4){
     const bin=min(15,floor(24*opacity))
     const weight=kind===4?0:min(7,max(1,Math.round(max(.89,width*.64)*2)-1))
     batches[weight*16+bin].push(i)
   }else{
     ctx.globalAlpha=opacity
     ctx.strokeStyle=ctx.fillStyle='rgb('+rgb+')'
     ctx.beginPath();ctx.arc(x,y,width*.51,0,2*PI)
     if(kind===2){
       ctx.lineWidth=.66;ctx.stroke();ctx.beginPath();ctx.arc(x-width*.15,y-width*.29,max(.47,width*.103),0,6.284);ctx.fill()
     }else if(kind===3||kind===5){
       ctx.globalAlpha=opacity*.17;ctx.fill()
       ctx.globalAlpha=opacity;ctx.beginPath();ctx.arc(x,y,max(.74,width*.154),0,6.284);ctx.fill()
     }else ctx.fill()
   }
 }
 for(let bin=0;bin<batches.length;bin++){
   const items=batches[bin]
   if(!items.length)continue
   const weight=bin>>4,alpha=((bin&15)+.5)/24
   ctx.strokeStyle='rgb('+colors[weight?0:4]+')'
   ctx.lineWidth=weight?(weight+1)*.5:max(.63,.001*H)
   ctx.globalAlpha=alpha
   ctx.beginPath()
   for(const i of items){
     const x=W*buf[i],y=H*buf[i+1]
     ctx.moveTo(x,y);ctx.lineTo(x+W*buf[i+2],y+H*buf[i+3])
   }
   ctx.stroke()
   if(weight>=2){
     ctx.globalAlpha=alpha*.59;ctx.lineWidth*=.64;ctx.beginPath()
     for(const i of items){
       const x=W*buf[i],y=H*buf[i+1]
       ctx.moveTo(x,y);ctx.lineTo(x+.31*W*buf[i+2],y+.31*H*buf[i+3])
     }
     ctx.stroke()
   }
   items.length=0
 }
 ctx.globalAlpha=1
}
