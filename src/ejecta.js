const {sin,cos,min,max,hypot,PI}=Math
const add=(a,b,s)=>[a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]]
const hash=n=>{const v=sin(n*751.123)*12567;return v-Math.floor(v)}
const grit=[.53,.316,.231],sand=[.86,.56,.371],spark=[2.74,1.19,.28],fire=[2.76,.55,.103]
const dark=[.143,.092,.067],char=[.25,.22,.21],core=[3.4,2.76,1.52]
export function discharge(beam,h,t,tip){
 const tr=h.tracer
 if(!tr||t-tr.at>.145)return
 const age=max(0,t-tr.at),base=tip||tr.from
 const v=tr.end.map((x,i)=>x-base[i]),dist=hypot(...v)||1,axis=v.map(x=>x/dist)
 const along=f=>add(base,axis,f)
 // Fast exposure streak and short afterimage. Anchor the flash to the
 // transformed barrel even on portrait screens and while changing FOV.
 const d=age*810
 if(d<dist+19)beam(along(max(0,d-19)),along(min(dist,d+5)),.009,spark,.033)
 if(!tip||age>.095)return
 const k=(1-age/.095)**1.42
 beam(base,along(k*.97),.096*k,core,.004)
 for(let i=0;i<11;i++){
   const a=2.4*i+t*.84,w=k*(.093+.18*hash(i+tr.at))
   const p=add(along(.07),[cos(a),sin(a),cos(a*2)],w*.28)
   const q=add(along(k*(.18+.64*hash(i+tr.at))),[cos(a),sin(a),cos(a*2)],w)
   beam(p,q,k*.049,i%3?spark:fire,.002)
 }
}
export function exhaust(beam,h,t){
 const m=h.missile
 if(m?.dir){
   const tail=add(m.pos,m.dir,-1.14-.31*sin(124*t))
   beam(m.pos,tail,.143,core,.059)
   beam(tail,add(tail,m.dir,-1.41),.069,fire,0)
 }
 let prev
 for(const {p,at} of h.wake){
   const age=t-at,f=max(0,1-age/.81)
   if(age<.012||!f||at-h.launched<.13)continue
   const a=17*at,w=(.057+.18*age)*f*(.8+.46*hash(a))
   const q=[p[0]+age*(.83+.34*sin(a)),p[1]+age*(.68+.37*cos(a)),p[2]+.28*age*sin(2*a)]
   if(prev&&age<.33)beam(prev,q,w*.54,age<.047?spark:[.71,.62,.54],w*.76,age<.047?18:21)
   for(let i=0;i<3;i++){
     const v=add(q,[cos(i*2+a),sin(i-a),cos(a)*.55],w*.71)
     beam(v,add(v,[sin(a+i),.56,cos(a+i)],w*.93),w*.64,hash(a+i)>.42?[.74,.64,.55]:[.59,.53,.49],w*.41,21)
   }
   prev=q
 }
}
export function impacts(beam,h,t){
 for(const {at,point:p,normal:N,material,heavy} of h.impacts){
   const age=t-at
   if(age<0)continue
   const rock=material==='rock',soil=material==='sand',metal=material==='metal',shell=material==='shell'
   const size=heavy?4.6:1,seed=at*113
   // Flatten scorches against the hit plane, retaining only the recent marks.
   if(soil||rock){
     const r=(soil?.173:.092)*size
     beam(add(p,N,-.024),add(p,N,.041),r*1.38,dark,r*.55,21)
     beam(add(p,N,.037),add(p,N,.059),r*.73,char,r*.32,21)
   }
   if(age>(heavy?2.1:.94))continue
   const k=max(0,1-age/(heavy?.41:.094))
   if(k){
     for(let j=0;j<(heavy?20:4);j++){
       const dir=[sin(j*2.4),.41+sin(j*1.3),cos(j*2.4)]
       const q=add(p,dir,(.12+.83*hash(seed+j))*size*(1-k))
       beam(q,add(q,dir,k*size*.62),k*size*.29,j%3?fire:core,.016)
     }
   }
   if(heavy&&age<.62){
     let prev
     const f=1-(1-age/.62)**2
     for(let j=0;j<=46;j++){
       const a=j*PI/23,r=.21+8*f
       const q=add(p,[sin(a),.043,cos(a)],r)
       if(prev)beam(prev,q,.16*(1-f),age<.13?spark:sand,.19*(1-f),age<.13?18:21)
       prev=q
     }
   }
   // Distinct fans of ejecta. The longer arcs use Martian gravity.
   for(let j=0;j<(heavy?62:soil?14:20);j++){
     const a=j*2.4+seed,b=hash(j+seed),hot=!soil&&(metal||j%3===0||heavy&&j%2===0)
     const life=(heavy?1.94:.88)*(.31+.69*b)*(hot?.54:1)
     if(age>=life)continue
     const f=age/life,v=(heavy?7.4:hot?5.3:1.79)*(.24+.77*hash(seed-j))
     const dir=[sin(a)*v+N[0]*v,(.25+b)*v+N[1]*.85,cos(a)*v+N[2]*v]
     const q=add(p,dir,age*(hot?1:1-.38*f))
     q[1]-=1.855*age*age
     const w=(1-f)*(heavy?2.2:1)
     if(hot)beam(q,add(q,dir,-.071*w),.022*w,b>.68?core:spark,.003)
     else if(j%3&& !shell){
       const r=w*(.053+f*.37)*(.46+b)
       beam(q,add(q,[sin(a),1,cos(a)],r*1.24),r,heavy&&b>.52?char:soil?sand:grit,r*.32,21)
     }else beam(q,add(q,[cos(a),sin(12*age),sin(a)],.12*w),.058*w,shell?[.29,.063,.052]:rock?char:grit,.022*w,21)
   }
 }
}
