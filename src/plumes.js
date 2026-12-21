// Shared frame description for instanced WebGL quads and the software
// rasterizer. Positions and radii are in units of screen height, Y up.
// Each sprite carries its own depth and a soft intersection distance.
export const plumeCap=224,stride=12
const {min,max,cos,sin,hypot,exp,floor}=Math
const hash=n=>{const x=sin(n*46.253+14.64)*9517.647;return x-floor(x)}
const sat=x=>max(0,min(1,x))
const push=(p,d,x)=>[p[0]+d[0]*x,p[1]+d[1]*x,p[2]+d[2]*x]
let noise
export function curlNoise(){
 if(noise)return noise
 // Tileable turbulence, shared across the two renderers. Advection and
 // expansion are applied later, so its fine detail follows a moving puff.
 const n=256,field=new Float32Array(n*n)
 const fade=f=>f*f*(3-2*f)
 for(let s=32;s>=1;s>>=1){
   const w=n/s,grid=Float32Array.from({length:w*w},(_,i)=>2*hash(i+s*77)-1)
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     const i=x/s|0,j=y/s|0,k=(i+1)%w,l=(j+1)%w,u=fade(x/s-i),v=fade(y/s-j)
     field[x+y*n]+=((grid[i+j*w]*(1-u)+grid[k+j*w]*u)*(1-v)+(grid[i+l*w]*(1-u)+grid[k+l*w]*u)*v)*.227*(s/32)**.57
   }
 }
 return noise=Uint8Array.from(field,x=>255*sat(x+.5))
}
export function plumeFrame(out,lights,h,eye,t,aspect,low=false,reduced=false,timing){
 lights.fill(0)
 if(!h||t>h.fxUntil&&!h.missile&&!h.wake?.length)return 0
 const [X,Y,Z,yaw,pitch,fov]=eye,c=cos(yaw),s=sin(yaw),a=sin(pitch),b=cos(pitch),f=.5/Math.tan(fov*.5)
 let count=0,load=0
 // Discard unseen emitters and cap close-up translucent overdraw.
 function puff(pos,rx,ry,angle,type,alpha,seed,phase=0,soft=.54){
   if(alpha<.008||count>=plumeCap||rx<=0||ry<=0)return
   const x=pos[0]-X,y=pos[1]-Y,z=pos[2]-Z,w=x*s-z*c,d=b*w+a*y
   if(d<=.11)return
   const k=f/d,u=(c*x+s*z)*k,v=(b*y-a*w)*k,r=max(rx,ry)*k
   if(abs(u)>aspect*.5+r||abs(v)>.5+r||r<.00077)return
   if(load>(low?2.1:5.5)&&type!==0&&type!==1)return
   load+=min(1,rx*ry*k*k*4/aspect)
   const offset=count++*stride
   out.set([u,v,rx*k,ry*k,cos(angle),sin(angle),d,max(.023,min(rx,ry)*soft),type,alpha,hash(seed)*4,phase],offset)
 }
 function light(slot,p,power){
   if(power>lights[slot+3])lights.set([p[0],p[1],p[2],power*(reduced?.28:1)],slot)
 }
 const abs=Math.abs
 const tr=h.tracer
 if(tr&&t-tr.at<.47&&!h.stowed){
   const p=h.tip||tr.from,size=tr.rifle?.65:1
   // Give a short pulse one presentation frame on slow devices. Never
   // rewind the simulation, sound, hit test or a shot from before a pause.
   let age=max(0,t-tr.at)
   if(timing&&timing.at!==tr.at){
     if(age>.035&&age<.30)age=.022
     timing.at=tr.at
   }
   const delta=tr.end.map((v,i)=>v-p[i]),l=hypot(...delta)||1,dir=delta.map(v=>v/l)
   const stem=push(p,dir,.157),peak=sat(1-age/.101),seed=tr.at*177
   const flash=peak**1.6*(reduced?.24:1)
   if(peak>0){
     light(0,stem,peak**2*.83*size)
     if(!h.scoped){
       puff(stem,.92*size,.92*size,0,0,flash*.81,seed,.45)
       puff(stem,.61*size,.036*size,.04,0,flash*.65,seed,.61)
       // The muzzle brake vents sideways. Resolve its two short jets
       // from the chase camera, where the breech hides the barrel tip.
       if(!tr.rifle&&hypot(X-p[0],Y-p[1],Z-p[2])>2.4){
         const k=peak**.52
         for(const side of [-1,1]){
           const q=push(p,dir,.11)
           q[0]+=c*side*.42*k;q[2]+=s*side*.42*k
           puff(q,.51*k,.137*k,side*.114,1,flash*.93,seed+side,age*6+.13)
           puff(q,.7*k,.59*k,0,0,flash*.54,seed,.4)
         }
       }
       for(let i=0;i<(low?3:6);i++){
         const a=i*2.4+seed,u=hash(seed+i),length=(.11+u*.77)*size*peak
         const centre=push(p,dir,length)
         centre[0]+=.083*size*cos(a);centre[1]+=.083*size*sin(a)
         const width=(.11+u*.104)*size*(.44+.56*peak)
         puff(centre,width,width*.84,a,1,min(1,flash*1.33),seed+i,age*5)
       }
     }
   }
   if(!h.scoped)for(let i=0;i<4;i++){
     const age0=age-.027*i
     if(age0<0)continue
     const q=push(p,dir,.22+age0*1.13+i*.066)
     q[1]+=age0*(.68+.41*hash(i));q[0]+=age0*(.46+.22*sin(i*4))
     const width=size*(.103+age0*.61)
     puff(q,width,width*1.32,i+age,2,.195*sat(1-age0/.39),i+seed,age0+.48)
   }
   const d=age*810
   if(d<l+1&&d>1&&!h.scoped){
     const q=push(p,dir,min(l,d))
     puff(q,.19,.19,0,0,.95,6,.69)
   }
 }
 const m=h.missile
 if(m?.dir){
   const nozzle=push(m.pos,m.dir,-.15)
   light(0,nozzle,1.35)
   puff(nozzle,.94,.94,0,0,.89,2,.7)
   for(let i=0;i<8;i++){
     const k=i/8,q=push(nozzle,m.dir,-k*(1.91+.22*sin(178*t)))
     const r=(.205-.14*k)*(1+.24*sin(i*4+83*t))
     puff(q,r,r,0,1,1-k*.58,i+.7,k*.45)
   }
 }
 for(let j=0;j<h.wake.length;j+=low?4:2){
   const {p,at}=h.wake[j],age=t-at
   if(age<=.018||at-h.launched<.084)continue
   const u=age/1.05,w=.16+u*.64
   const q=[p[0]+age*(.8+.55*cos(at*19)),p[1]+age*(.87+.26*sin(11*at)),p[2]+age*.23]
   puff(q,w,w*1.24,at*5,2,.62*sat(1-u),at*17,.71+u*.25)
 }
 // A fireball expands rapidly, sheds a few buoyant lobes and leaves a
 // column of soot. The low dust curtain follows the impact tangent plane.
 for(let k=h.impacts.length-1;k>=0;k--){
   const {at,point:p,normal:N,material,heavy}=h.impacts[k]
   const age=t-at,seed=at*178
   if(age<0||age>(heavy?3.35:1.21))continue
   const air=material==='air',sand=material==='sand',metal=material==='metal',shell=material==='shell'
   const q=push(p,N,heavy?.46:.083)
   const peak=sat(1-age/(heavy?.76:.14)),scale=heavy?4.5:sand?.65:1
   if(peak)light(4,q,peak*peak*(heavy?48:sand?.72:1.35))
   if(heavy&&age<.51&&!reduced){
     const r=.54+13*(1-exp(-age*3.82))
     puff(q,r,r,0,4,.77*(1-age/.51)**2,seed,age,.13)
   }
   const drift=heavy?age*1.07:age*.53
   if(!air){
     const n=heavy?(low?11:21):sand?5:metal?2:3
     for(let i=0;i<n;i++){
       const a=i*2.4+seed,b=hash(seed+i),life=(heavy?2.53:1.15)*(.57+.43*b)
       if(age>=life)continue
       const u=age/life,r=scale*(heavy?1.91:1.15)*(1-exp(-age*(heavy?2.3:4.1)))*(.48+b*.54)
       const x=cos(a)*r,z=sin(a)*r,y=(heavy?.19:.088)*r
       const dot=x*N[0]+y*N[1]+z*N[2]
       const pos=push([q[0]+x+drift,q[1]+y,q[2]+z],N, -dot+(.23+b)*scale*u)
       const w=(heavy?.37:.16)+scale*(.18+.27*b)*Math.sqrt(u)
       puff(pos,w*1.46,w*(heavy?.78:1.18),.34*sin(a),shell||metal?2:3,(1-u)*.78,seed+i,.24+.54*b+.17*u)
     }
   }
   if(heavy){
     for(let i=0;i<(low?7:13);i++){
       const a=2.4*i+seed,b=hash(i-seed),t0=age-.027*i
       if(t0<=0)continue
       const u=t0/(2.27+b*.88)
       if(u>=1)continue
       const radius=1.6*(.43+b)*(1-exp(-4*t0))
       const v=[q[0]+radius*cos(a)+drift,q[1]+(.87+b)*3.28*Math.sqrt(t0),q[2]+radius*sin(a)]
       const w=(1.28+1.46*b)*(.59+u)
       puff(v,w,w*1.18,a+u*.74,2,min(.91,t0*4.81)*(1-u),i+seed,.035+.46*u)
     }
   }
   if(peak){
     const white=sat(1-age/(heavy?.29:.095))
     puff(q,scale*1.94,scale*1.94,0,0,white*(reduced?.29:1.23),seed,.46)
     if(!sand||heavy)for(let i=0;i<(heavy?low?6:12:2);i++){
       const a=2.4*i+seed,b=hash(seed-i),t0=age-(heavy?.015*i:0)
       if(t0<0)continue
       const u=t0/(heavy?.5+.24*b:.107)
       if(u>=1)continue
       const radius=scale*(.13+.53*b)*(1-exp(-7*t0))
       const v=[q[0]+radius*cos(a)+drift*.47,q[1]+scale*u*(.45+b*.72),q[2]+radius*sin(a)]
       const w=scale*(.18+.41*b)*(.58+.92*Math.sqrt(u))
       puff(v,w,w*1.15,a+.55*u,1,sat((1-u)*2.26),seed+i,u)
     }
     if(white>.08)puff(q,scale*.41,scale*.41,0,1,white,seed,age)
   }
 }
 return count
}
