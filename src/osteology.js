import {bones} from './relics.js'
const {PI,sin,cos}=Math,twopi=2*PI
// Bone tubes follow their centreline in a locally orthogonal frame. Flared
// cheek arches enclose recessed eye cups. The sutures are separate ridges.
export function addBones(tri,solids,footprints,floor){
 let seed=4491
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pale=[1.17,.944,.661],ivory=[1.37,1.145,.824],ochre=[.844,.604,.384],voids=[.074,.045,.032]
 const shade=(c,t)=>c.map(v=>v*t)
 const norm=([x,y,z])=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d]}
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
 for(const [i,{x,z,scale:k}] of bones.entries()){
   const y=floor(x,z)
   const P=(a,b,c)=>[x+a*k,y+(b+.03)*k,z+c*k]
   function tube(path,col,n=9,rough=.05){
     let lower,X
     for(let j=0;j<path.length;j++){
       const [a,b,c,r,h=r]=path[j],before=path[Math.max(0,j-1)],after=path[Math.min(path.length-1,j+1)]
       const axis=norm([after[0]-before[0],after[1]-before[1],after[2]-before[2]])
       if(!X)X=Math.abs(axis[0])>.88?[0,0,1]:[1,0,0]
       const Y=norm(cross(axis,X));X=cross(Y,axis)
       const row=[]
       for(let l=0;l<n;l++){
          const q=twopi*l/n,rr=1+(rand()-.5)*rough
          const add=v=>(r*X[v]*cos(q)+h*Y[v]*sin(q))*rr
          row.push(P(a+add(0),b+add(1),c+add(2)))
       }
       if(lower)for(let l=0;l<n;l++){
         const f=(l+1)%n,C=shade(col,.88+.18*rand())
         tri(lower[l],row[l],row[f],21,C);tri(lower[l],row[f],lower[f],21,C)
       }
       lower=row
     }
   }
   const spine=i===1?1.78:1.15
   tube([[0,1.03,-1.27,0],[0,1.16,-.96,.84,.79],[0,1.29,-.43,1.184,spine*.78],[0,1.23,.13,1.03,.82],[0,1.04,.65,.69,.48],[0,.94,1.34,.453,.296],[0,.89,1.67,.41,.23],[0,.85,1.78,0]],pale,20,.134)
   tube([[0,.14,-.51,0],[0,.186,.21,.79,.23],[0,.139,1.36,.52,.17],[0,.18,1.72,.39,.145],[0,.19,1.91,0]],ochre,15)
   for(const s of [-1,1]){
     const a=s*.698
     tube([[a,1.28,.26,.455,.48],[a,1.31,.727,.412,.396],[a,1.32,.805,.307,.304],[a,1.31,.819,0]],voids,16)
     const socket=[]
     for(let j=0;j<=19;j++){const q=twopi*j/19;socket.push([a+.414*cos(q),1.33+.434*sin(q)+.052*cos(q)*s,.815-.114*s*cos(q),.112+.045*sin(q)])}
     tube(socket,pale,8,.22)
     tube([[s*.27,1.59,.94,.049],[s*.68,1.82,.91,.144],[s*1.144,1.789,.571,.173],[s*1.28,1.443,.047,.093],[s*1.099,.68,.128,.103],[s*.58,.596,1.15,.083]],ivory)
     tube([[s*.132,.884,1.646,.144,.12],[s*.132,.891,1.738,.116,.146],[s*.132,.93,1.765,0]],voids)
     tube([[s*.913,.06,-.427,.144],[s*.991,.699,-.022,.194],[s*.928,.72,.447,.137],[s*.439,.646,1.59,.127],[s*.19,.711,1.692,.094]],ochre)
     for(let j=0;j<8;j++){
       const t=j/7,x1=s*(.215+.59*t),z1=1.704-t*1.17,b=.63+.067*rand()
       tube([[x1,b+.061,z1,.091],[x1,b-.093,z1,.054],[x1*.91,b-.169-rand()*.15,z1+.037,0]],ivory,6)
       if(j%3)tube([[x1,.221,z1,.079],[x1*.978,.316+rand()*.158,z1+.06,0]],pale,6)
     }
     const horn=i===0?[[.72,1.789,-.182,.318],[1.282,2.26,-.411,.252],[1.76,2.49,-.163,.192],[2.06,2.91,.19,.104],[1.94,3.514,.21,0]]
        :i===1?[[.981,1.641,.128,.314],[1.459,1.921,-.65,.245],[1.962,2.324,-1.479,.136],[2.761,2.56,-2.01,0]]
        :[[.61,.683,1.181,.19],[.802,.419,1.96,.137],[1.05,.581,2.553,.117],[1.09,1.43,2.984,0]]
     tube(horn.map(([u,...v])=>[s*u,...v]),ivory,11,.116)
     for(let n=0;n<5;n++){
       const q=-1.41-n*.872,h=1.846-.224*n
       tube([[0,h-.45,q,.172],[s*1.01,h,q,.144],[s*1.97,h*.746,q+.08,.143],[s*2.31,h*.27,q+.142,.086],[s*2.33,-.31,q+.23,.021]],n%2?pale:ochre,8,.179)
     }
   }
   for(let j=0;j<6;j++){
     const q=.25-j*.264
     tube([[0,1.424,q,.14],[0,1.813,q,.173],[0,1.86+sin(j*.61)*(i===1?1.32:.43),q-.317,0]],ivory)
   }
   solids.push({x,z,r:k*1.32,base:y-1,y:y+2.22*k})
   footprints.push([x,z,1.76*k,2.54*k])
 }
}
