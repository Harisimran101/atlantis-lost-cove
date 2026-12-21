import {battleNear,denFor} from './queenAI.js'
import {mech,expeditionModel,expeditionReady} from './imported.js'
import {ordnance,hunter,rifle,depot,alliedWeapon} from './fieldMeshes.js'
import {dens,nearest,brood} from './habitats.js'
const previews=brood()
import {wildlife,animalVisible} from './ecology.js'
import {sentinel,giantFloats} from './hollowOne.js'
import {getMars,marsSun,marsFloor} from './mars.js'
import {suit,suitFloats} from './diver.js'
const {cos,sin,min,max,hypot,abs}=Math
export const parking=()=>({x:-2.34,z:-.23,heading:0,travel:0,speed:0})
const parked=parking()
export const earthDynamicSize=9*96000
export const dynamicSize=suitFloats+giantFloats+67000*27
export function rover(out,index,eye,car=parked){
 const {x,z,heading,travel}=car
 if(hypot(x-eye[0],z-eye[2])>64)return 0
 const {v,wheels}=getMars().vehicle
 const c=cos(heading),s=sin(heading)
 const floor=(u,w)=>marsFloor(x+u*c-w*s,z+u*s+w*c)
 const y=floor(0,0)
 const roll=(floor(1,0)-floor(-1,0))*.5,rise=(floor(0,1)-floor(0,-1))*.5
 const f=1/hypot(1,rise),r=1/hypot(1,roll)
 const C=cos(travel/.285),S=sin(travel/.285)
 const offset=index*9
 out.set(v,offset)
 for(const wheel of wheels){
   const dz=wheel.z,dy=floor(wheel.x,dz)-y-roll*wheel.x-rise*dz
   for(let i=wheel.first;i<wheel.end;i+=9){
     const a=v[i+1]-512.296,b=v[i+2]+.23-dz
     out[offset+i+1]=512.296+a*C-b*S+dy
     out[offset+i+2]=dz-.23+a*S+b*C
   }
 }
 for(let j=offset;j<offset+v.length;j+=9){
    const a=out[j]+2.34,b=out[j+1]-512,d=out[j+2]+.23
    const u=(a-b*roll)*r,w=(d-b*rise)*f
    out[j]=x+u*c-w*s
    out[j+1]=y+(b+a*roll+d*rise)*f*r
    out[j+2]=z+u*s+w*c
 }
 return v.length/9
}
// Two independent orthographic silhouettes from the actual articulated
// meshes. Only the terrain samples them. Projection includes surface height.
const points=new Float32Array(6)
function cast(pixels,v,first,n,x,z,scale,side,sun){
 const sx=sun[0]/sun[1],sz=sun[2]/sun[1],p=points
 for(let j=first*9;j<(first+n)*9;j+=27){
   for(let i=0;i<3;i++){
     let a=j+i*9,h=v[a+1]-512
     p[i*2]=128+(v[a]-x-h*sx)*scale
     p[i*2+1]=128+(v[a+2]-z-h*sz)*scale
   }
   const ax=p[0],ay=p[1],bx=p[2],by=p[3],cx=p[4],cy=p[5]
   const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   if(abs(d)<.02)continue
   const x0=max(0,Math.ceil(min(ax,bx,cx))),x1=min(255,max(ax,bx,cx))
   const y0=max(0,Math.ceil(min(ay,by,cy))),y1=min(255,max(ay,by,cy))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d
     if(a<0||a>1)continue
     const b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d
     if(b>=0&&a+b<=1)pixels[512*y+side+x]=255
   }
 }
}
export function actors(){
 const pixels=new Uint8Array(512*256)
 let last='',lastT=-10
 return {pixels,player:0,count:0,changed:false,center:[0,0,0,0],pose(v,actor,eye,t,day,hunt,car=parked,settings={}){
    this.player=mech(v,actor)||suit(v,actor);this.count=this.player;this.changed=false
    if(eye[1]<350||eye[1]>800){
      if(eye[1]>-80&&eye[1]<180&&eye[0]<450&&settings.animals!==false&&expeditionReady()){
        const selected=wildlife(t).filter(a=>animalVisible(a,eye,settings.aspect??1.65)).sort((a,b)=>hypot(a.x-eye[0],a.y-eye[1],a.z-eye[2])-hypot(b.x-eye[0],b.y-eye[1],b.z-eye[2]))
        let budget=Math.min(v.length/9,earthDynamicSize/9)-this.count
        for(const a of selected){
          const d=hypot(a.x-eye[0],a.y-eye[1],a.z-eye[2]),lod=d>(a.model==='whale'?25:12)||budget<16000
          const count=expeditionModel(v,this.count,a.model,a.x,a.y,a.z,a.face,0,a.size,a.cycle,lod)
          this.count+=count;budget-=count
          if(budget<2500)break
        }
      }
      return this.count
    }
    const i=hunt&&battleNear(hunt)?4:nearest(eye[0],eye[2]),den=hunt?denFor(hunt,i):dens[i]
    let monster=sentinel(v,this.player,eye,t,hunt,i)
    for(const b of hunt?.pack||previews)if(this.player+monster<240000)monster+=hunter(v,this.player+monster,eye,t,b)
    const wheels=rover(v,this.player+monster,eye,car)
    const wheel=wheels+depot(v,this.player+monster+wheels,eye,hunt)
    this.count+=monster+wheel
    for(let j=0;j<dens.length;j++)if(i!==j)this.count+=sentinel(v,this.count,eye,t,hunt,j)
    for(const b of hunt?.allies||[]){
      const d=hypot(b.x-eye[0],b.z-eye[2])
      if(!b.hp||!b.ready||d>52||((b.x-eye[0])*sin(eye[3])-(b.z-eye[2])*cos(eye[3]))< -2||this.count>v.length/9-48000)continue
      const y=marsFloor(b.x,b.z)
      const n=expeditionModel(v,this.count,'robot',b.x,y,b.z,b.face,0,1.86,b.pace*.65,d>11,.47,[.8,1.06,1.12],b.speed> .2?1:0)
      this.count+=n
      this.count+=alliedWeapon(v,this.count,b,y,t,d)
    }
    this.count+=rifle(v,this.count,eye,t,hunt,actor)
    this.count+=ordnance(v,this.count,eye,t,hunt,actor)
    if(this.count*9>v.length)throw Error('Dynamic mesh budget exceeded')
    const key=[i,day,monster,wheel,wheel?car.x:0,wheel?car.z:0,wheel?car.heading:0].join()
    if(last!==key||monster&&abs(lastT-t)>.098){
      this.changed=true;last=key;lastT=t;pixels.fill(0)
      const sun=marsSun[day]
      const mid=i===4?16:9,mx=den[0]-mid*sun[0]/sun[1],mz=den[1]-mid*sun[2]/sun[1]
      const h=marsFloor(car.x,car.z)-511.1
      const vx=car.x-h*sun[0]/sun[1],vz=car.z-h*sun[2]/sun[1]
      this.center=[mx,mz,vx,vz]
      if(monster)cast(pixels,v,this.player,monster,mx,mz,day===1?1.4:3.6,0,sun)
      if(wheel)cast(pixels,v,this.player+monster,wheel,vx,vz,day===1?7:18,256,sun)
    }
    return this.count
 }}
}
