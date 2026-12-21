// Opaque shrapnel and hot streaks depth-test against the same scene as
// the player. The translucent gas is composited separately in plumes.js.
const {sin,cos,min,max,hypot}=Math
const add=(a,b,s)=>[a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]]
const hash=n=>{const v=sin(n*751.123)*12567;return v-Math.floor(v)}
const grit=[.62,.365,.252],spark=[2.74,1.19,.28],fire=[2.76,.55,.103]
const dark=[.117,.073,.052],char=[.245,.203,.187],core=[3.4,2.76,1.52]
function tangent(n,a){
 const m=hypot(n[0],n[2]),u=m?n[2]/m:1,v=m?-n[0]/m:0
 return [u*cos(a)+n[1]*v*sin(a),m*sin(a),v*cos(a)-n[1]*u*sin(a)]
}
export function discharge(beam,h,t,tip){
 const tr=h.tracer
 if(!tr||t-tr.at>.16||h.stowed)return
 const age=max(0,t-tr.at),base=tip||tr.from
 const v=tr.end.map((x,i)=>x-base[i]),dist=hypot(...v)||1,axis=v.map(x=>x/dist)
 const along=f=>add(base,axis,f)
 const d=age*810
 // Integrate a short exposure along the firing axis.
 if(d<dist+11&&!h.scoped){
   const a=max(0,d-11),b=min(dist,d+4.8)
   if(b>a){
     beam(along(a),along(b),.003,spark,.024)
     beam(along(a*.24+b*.76),along(b),.014,core,.007)
   }
 }
 if(!tip||age>.107||h.scoped)return
 const k=(1-age/.107)**1.65
 beam(base,along(k*.71),.068*k,core,.003)
 for(let i=0;i<12;i++){
   const a=2.4*i+tr.at*113,w=.028+hash(i+tr.at)*.23
   const s=tangent(axis,a),f=.064+.7*hash(i-tr.at)
   const p=add(along(f*(.15+age*6)),s,w*(.18+age*8))
   const q=add(p,axis,k*f*.43)
   beam(p,add(q,s,k*w*.9),.009*k,i%4?spark:fire,.001)
 }
}
export function exhaust(beam,h,t){
 const m=h.missile
 if(!m?.dir)return
 const nozzle=add(m.pos,m.dir,-.128)
 beam(nozzle,add(nozzle,m.dir,-.91-.13*sin(128*t)),.096,core,.006)
 for(let j=0;j<4;j++){
   const dist=.27+j*.31
   beam(add(nozzle,m.dir,-dist),add(nozzle,m.dir,-dist-.18),.074-j*.013,spark,.012)
 }
}
export function impacts(beam,h,t){
 for(const {at,point:p,normal:N,material,heavy} of h.impacts){
   const age=t-at
   if(age<0)continue
   const soil=material==='sand',metal=material==='metal',shell=material==='shell',air=material==='air'
   const seed=at*113
   if(!air&&!shell&&!metal){
     const r=(soil?.148:.087)*(heavy?6.1:1)
     // Radial slivers break up the edges of flattened, cooling scars.
     beam(add(p,N,-.025),add(p,N,.027),r*1.1,dark,r*.78,21)
     for(let j=0;j<(heavy?14:5);j++){
       const u=tangent(N,j*2.4+seed),q=add(add(p,N,.023),u,r*.33)
       beam(q,add(q,u,r*(.44+hash(seed+j))),r*.17,j%3?dark:char,.008,21)
     }
   }
   if(age>(heavy?2.42:1.05))continue
   // Emit fragments in the surface hemisphere. Spark tails follow the
   // instantaneous tangent of each arc, including Martian gravity.
   for(let j=0;j<(heavy?88:soil?12:23);j++){
     const a=j*2.4+seed,b=hash(j+seed),hot=air||metal||heavy&&j%3!==0||!soil&&j%3===0
     const life=(heavy?2.4:.99)*(.29+.7*b)*(hot?.5:1)
     if(age>=life)continue
     const f=age/life,speed=(heavy?hot?24:10:hot?12:4.2)*(.23+.77*hash(seed-j))
     const v=add(tangent(N,a).map(k=>k*speed),N,(.25+hash(seed+3*j)*.95)*speed)
     const time=age*(hot?1-.49*f:1-.11*f),q=add(p,v,time)
     q[1]-=1.855*age*age
     const w=(1-f)*(heavy?1.92:1)
     if(hot){
       const tail=add(q,v,-min(time,.034*(1-f)+.004))
       tail[1]+=.068*age
       beam(tail,q,.002,f<.19?core:f<.56?spark:fire,.015*w)
     }else{
       const u=[cos(a+age*12),sin(a+age*12),sin(a-age*11)]
       beam(q,add(q,u,.094*w),.054*w,shell?[.29,.063,.052]:soil?grit:char,.023*w,21)
     }
   }
 }
}
