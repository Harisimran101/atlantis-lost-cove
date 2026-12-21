// Metres relative to Ares Basin. Six relay sites and a final receiver.
export const marsBounds={west:-416,east:416,north:-487.5,south:487.5}
export const chartSpan=1088
export const ruins=[
 ['mercy','The Gate of Mercy',-328,-348,.21,'The two hands',
  'Six mineral prints on one side of the arch. Five on the other. The smallest print is so low that a human child could have left it without standing on tiptoe.',
  'On a thin sheet of copper, Sael writes that his sister Nemi took charge of the last boat. Someone on the beach was using her voice to call the children back. She ordered the steersman to count hands instead of answering.'],
 ['clepsydra','Court of the Last Rain',-42,-413,.18,'A measure of rain',
  'Six great jars drain into the same channel. The seventh has been turned upside down. A little blue stone rattles inside each vessel when you touch the rim.',
  'The potter Or bored six holes in the plates of the water clock. At every stroke a stone struck the iron below. People came from the empty wells to hear it rain. Only his apprentice knew that he was sending a message south.'],
 ['lens','The Broken Meridian',315,-336,.29,'The wrong sky',
  'The instrument still points at the ground. The dark face of its central lens shows a sun among green branches. The angle is wrong for either moon of Mars.',
  'Ione left a sketch of a white arch on the southern ocean of Earth. A line of circles runs down through the water. At the bottom, she has drawn this same small sun, suspended inside the world.'],
 ['sepulchre','Valley of the Unburied',352,19,.15,'Burial without bones',
  'A procession of black stone masks faces the wind. There is a cradle behind each face. The sand inside them carries none of the salts left by a body.',
  'The census marks the children dead on the day they sailed. A second hand has added their heights each following spring. Whoever sent those measurements watched them growing up for another eleven years.'],
 ['tideglass','Glasswater Port',309,368,.11,'The last keel',
  'The ship is longer than the gate is wide. Its ribs bear a pair of hinges, bright where the sand has rubbed them clean. Folded together, they would pass through the ring like the leaves of a book.',
  'Inside the prow is a set of tiny tally marks. Six for the boats that carried the children, a long gap, then one for the boat Nemi sent back empty. She had stayed with them. The thing calling from the shore had never touched an oar.'],
 ['needles','The Singing Needles',-325,295,.24,'The interval',
  'Each pipe has a different length. The wind plays the same five notes over and over, then leaves room for a sixth. The gap lasts exactly one beat of the water clock in Ember Fault.',
  'A brass pin in the lowest pipe carries Or’s seal. Turning it silences the other five. In the sudden quiet the buried array hears a single pulse from the far southern ice. The final receiver stands at the Still Well.'],
 ['stillwell','The Still Well',-61,432,.25,'A third shore',
  'Six empty sockets surround a black disc. At the centre, a carved child holds a leafy branch up to a small gold sun. There is no sky above the tree.',
  'Collect the six other transmissions across the outer basin to reconstruct the voice inside the well.']
].map(([key,title,x,z,pitch,heading,first,last],index)=>({key,title,x,z,pitch,heading,first,last,index}))
export const lastVoice='“Sael, it’s Nemi. Listen to the little one beside me.” Two pulses cross, stumble and separate. A child laughs. “We took the last boat down through the blue rings. Tell the council that the seventh seat is empty because I chose to stay.” In the last seconds of the recording, leaves stir in the Lantern Forest. The signal leads to the ice arch in Earth’s Antarctic Ocean.'
export const ruinAt=(x,z)=>ruins.findIndex(q=>Math.abs(x-q.x)<9&&Math.hypot(x-q.x,z-q.z-5)<9.2)
const {sin,cos,abs,hypot,max,min,floor,exp,PI}=Math
const fade=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const bell=x=>exp(-x*x)
const mesas=[[-330,-192,47,44],[-254,-432,48,34],[-126,-354,35,30],[114,-390,62,47],[234,-290,39,23],[384,-155,48,35],[329,128,51,39],[383,304,31,34],[162,382,54,33],[-154,411,48,44],[-354,417,51,29],[-353,135,45,45],[-390,-50,59,50]]
export function outerRelief(x,z,base,noise){
 const d=max(abs(x),abs(z)),blend=fade(261,292,d)
 if(!blend)return base
 const broad=noise(x*.014,z*.014),detail=noise(x*.054,z*.054)
 let y=7*broad+1.6*detail+2.2*sin(.041*x+.034*z+1.85*broad)
 for(const [u,v,w,h] of mesas){
   if(abs(u-x)+abs(v-z)>2.2*w)continue
   const r=hypot((x-u)*.93,(z-v)*1.16)/w+.16*broad+.06*detail
   y+=h*(.46*fade(1.65,.55,r)+.35*fade(.84,.57,r)+.19*fade(.46,.27,r))
 }
 // Dry glacial trough, serrated impact rim, and folded southern salt beds.
 const channel=abs(x+311+26*sin(z*.024)+8*broad)
 y+=bell(z/200)*(7*bell((channel-32)/13)-16*fade(23,8,channel))
 const bowl=hypot(x-303,z+330)+3*detail+6*broad
 y+=21*bell((bowl-77)/14)-12*fade(72,34,bowl)
 const s=.15*z+.052*x+2.3*broad
 y+=fade(275,362,z)*(2.3*sin(s)+.57*sin(2*s))
 y+=fade(0,48,max(abs(x)-416,abs(z)-487.5))*(41+21*broad+12*detail)
 for(const site of ruins){
   const r=hypot(x-site.x,z-site.z)
   if(r<47){const ground=[7,-4,-10,8,-6,3,12][site.index];y=ground+(y-ground)*fade(26,47,r)}
 }
 return base+(y-base)*blend
}
// Weld a graduated square skirt to the previous dense, non-uniform grid.
// The triangle sampler below uses this same diagonal at every distance.
const start=270.05,step=4.2,segments=220,rows=67
export function outerHeight(x,z,raw){
 const radius=max(abs(x),abs(z))
 if(radius<start+step||radius>=start+step*rows)return raw(x,z)
 const side=abs(x)>abs(z),sign=(side?x:z)<0?-1:1
 const k=floor((radius-start)/step),a=start+step*k,b=a+step
 const v=side?z:x,j=min(segments-1,max(0,floor((v/radius+1)*segments/2)))
 const q=2*j/segments-1,l=(radius-a)/step
 const h=(r,t)=>side?raw(sign*r,t*r):raw(t*r,sign*r)
 const u=(v-q*radius)*segments*.5
 // The lower-left to upper-right diagonal runs from (a,j) to (b,j+1).
 if(u<=b*l)return (1-l)*h(a,q)+(l-u/b)*h(b,q)+(u/b)*h(b,q+2/segments)
 const t=(u-b*l)/a
 return (1-l-t)*h(a,q)+t*h(a,q+2/segments)+l*h(b,q+2/segments)
}
export function skirt(line,raw,tri){
 const point=(x,z)=>[x,512+raw(x,z),z]
 const face=(a,b,c)=>{
   const x=a[0],z=a[2],salt=fade(1,-14,a[1]-512)
   const k=.89+.065*sin(x*.076+z*.134)+.08*cos(.046*x-.02*z)
   tri(a,b,c,20,[(.85+.06*salt)*k,(.53+.18*salt)*k,(.35+.2*salt)*k])
 }
 for(const side of [0,1])for(const sign of [-1,1]){
   const pt=(r,v)=>side?point(sign*r,v):point(v,sign*r)
   let prev=line.map(v=>pt(start,v))
   for(let k=1;k<=rows;k++){
     const radius=start+step*k
     const row=Array.from({length:segments+1},(_,j)=>pt(radius,(2*j/segments-1)*radius))
     let i=0,j=0
     while(i<prev.length-1||j<segments){
       if(j<segments&&(i===prev.length-1||(k===1?2*(j+1)/segments-1<=line[i+1]/start:(j+1)*(prev.length-1)<=(i+1)*segments))){
         face(prev[i],row[j],row[j+1]);j++
       }else{face(prev[i],row[j],prev[i+1]);i++}
     }
     prev=row
   }
 }
}

// Distinct silhouettes and a common copper-and-ceramic script tie the
// relays together. Keep the central approach wide enough for the rover.
export function buildRelays(tri,solids,footprints,marsFloor){
 const stone=[.78,.474,.322],black=[.294,.26,.275],edge=[1,.772,.53],copper=[1.07,.565,.21],blue=[.174,1.13,1.38],gold=[1.67,.798,.25]
 const tau=2*PI
 let seed=781
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tint=(c,k)=>c.map(a=>a*k)
 const quad=(a,b,c,d,m,col)=>{tri(a,b,c,m,col);tri(c,d,a,m,col)}
 for(const site of ruins){
   const {x:X,z:Z,index:i}=site,Y=marsFloor(X,Z)
   const p=(x,y,z)=>[X+x,Y+y,Z+z]
   const stop=(x,z,r,h,material='rock')=>{
     solids.push({x:X+x,z:Z+z,r,base:Y-2,y:Y+h,material})
     footprints.push([X+x,Z+z,r*1.32,r*1.32])
   }
   function block(x,y,z,w,h,d,c=stone,m=21,angle=0,scale=1){
     const v=(a,b)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([s,t])=>
       p(x+b*(s*w*cos(angle)+t*d*sin(angle))*.5,y+h*a,z+b*(t*d*cos(angle)-s*w*sin(angle))*.5))
     const l=v(-.5,1),u=v(.5,scale)
     for(let j=0;j<4;j++)quad(l[j],l[(j+1)%4],u[(j+1)%4],u[j],m,c)
     quad(...u,m,c);quad(...l,m,c)
   }
   function drum(x,z,y,h,r,R,c,m=21,n=12){
     const ring=(f,a)=>Array.from({length:n},(_,k)=>p(x+f*sin(tau*k/n),a,z+f*cos(tau*k/n)))
     const l=ring(r,y),u=ring(R,y+h)
     for(let j=0;j<n;j++){
       const k=(j+1)%n
       quad(l[j],l[k],u[k],u[j],m,c)
       if(!R)continue
       tri(u[j],u[k],p(x,y+h,z),m,c)
     }
   }
   function arc(x,y,z,r,w,depth,c,m=21,start=0,end=tau,tilt=0,roll=0,crosswise=false){
     const n=Math.ceil(64*(end-start)/tau)
     const at=(a,b,t)=>{
       const H=b*sin(a)*cos(tilt)-t*sin(tilt),U=b*cos(a)
       if(crosswise)return p(x+t,y+H,z+U)
       return p(x+U*cos(roll)-H*sin(roll),y+H*cos(roll)+U*sin(roll),z+b*sin(a)*sin(tilt)+t*cos(tilt))
     }
     const cross=a=>[at(a,r,-depth),at(a,r,depth),at(a,r+w,depth),at(a,r+w,-depth)]
     for(let j=0;j<n;j++){
       const A=cross(start+(end-start)*j/n),B=cross(start+(end-start)*(j+1)/n)
       for(let k=0;k<4;k++)quad(A[k],A[(k+1)%4],B[(k+1)%4],B[k],m,m===18?c:tint(c,j%4===0?.83:1))
     }
   }
   function pylon(x,z,h,w,c=black){
     block(x,.53,z,w*1.62,1.18,w*1.62,stone,21,0,.82)
     block(x,h*.5+.32,z,w,h-.57,w,c,21,0,.69)
     block(x,h-.33,z,w*.96,.42,w*.96,copper,19)
     block(x,h+.31,z,w*.91,.92,w*.91,c,21,0,.4)
     for(let j=0;j<6;j++)block(x,1.64+.38*j,z+w*(.49-j*.006),w*(j===i?.42:.18),.095,.11,j===i?gold:blue,18)
     stop(x,z,w*.69,h+.8)
   }
   // A slotted reader on the right of each causeway, plus six amber runes.
   for(const side of [-1,1])for(let n=0;n<9;n++){
     const x=side*(2.58+.13*sin(n*2)),z=2+n*1.71
     block(x,.071,z,.68,.21,1.64,n%2?black:stone)
     if(n<6)block(x,.188,z,.12,.026,1.21,n===i?gold:blue,18)
   }
   pylon(2.7,5,4.1,1.18)
   for(let n=0;n<105;n++){
     const a=n*2.4,r=13+17*rng(),x=r*cos(a),z=r*sin(a)
     if(z>0&&abs(x)<4)continue
     const w=.14+1.49*rng()**3,h=.28+w*rng(),y=marsFloor(X+x,Z+z)-Y
     block(x,y,z,w,h,w*.74,tint(stone,.54+.55*rng()),21,a,.7)
   }
   if(i===0){
     for(let j=0;j<3;j++){
       const z=-5*j,r=7-j
       arc(0,3,z,r,2,1.32,stone,21,-.72,PI+.72)
       arc(0,3,z+.12,r+.22,.24,1.31,copper,19,-.66,PI+.66)
       arc(0,3,z+.19,r+.66,.07,1.31,blue,18,-.72,PI+.72)
       for(const s of [-1,1])pylon(s*(r+1),z,8-j,2.3)
     }
     for(const s of [-1,1]){
       const x=s*13
       block(x,5.15,-2,5.75,13,5,black,21,0,.76)
       for(let k=0;k<(s<0?6:5);k++){
         const h=4.7-abs(2-k)*.71
         block(x+(k-2.5)*.91,11+h*.5,-2,.82,h,2.5,edge,21,0,.72)
       }
       arc(x,8,.64,1.31,.17,.14,gold,18)
       stop(x,-2,3,12)
     }
   }else if(i===1){
     for(let j=0;j<7;j++){
       const a=(j-3)*.78,x=12*sin(a),z=-2-12*cos(a),h=7+3*cos(a)
       drum(x,z,-.6,2.1,3.26,2.7,black)
       drum(x,z,1.5,h*.54,2.1,3.1,stone)
       drum(x,z,1.5+h*.54,h*.46,3.1,1.54,edge)
       drum(x,z,1.45+h,.34,1.87,1.91,copper,19)
       drum(x,z,1.79+h,.28,1.51,1.28,black)
       for(let l=0;l<4;l++)drum(x,z,1.77+h*.54+.36*l,.09,3.17-l*.13,3.17-l*.13,l===j%4?blue:black,l===j%4?18:21)
       stop(x,z,2.9,h+1.97)
     }
     for(let k=0;k<3;k++)arc(0,.14,-2,2.4+k, .14,.041,k===2?copper:blue,k===2?19:18,0,tau,PI/2)
   }else if(i===2){
     for(let k=0;k<4;k++){
       const r=6+1.68*k,a=k*.72
       arc(0,8,-4,r,.64,.37,k%2?copper:black,19,a,a+5.81,k*.39,k*1.05)
       arc(0,8,-4,r+.24,.081,.397,k%2?gold:blue,18,a,a+5.81,k*.39,k*1.05)
     }
     arc(0,8,-4,1.23,1.35,.75,black)
     arc(0,8,-4,1.14,.21,.79,gold,18)
     for(const s of [-1,1])pylon(11*s,-4,10.1,2.4)
   }else if(i===3){
     for(let j=0;j<11;j++){
       const a=(j-5)*.41,x=17*sin(a),z=-3-17*cos(a),h=8+9*cos(a*.76)
       block(x,h*.49,z,5.3,h,5,black,21,a,.81)
       const plate=(u,v,w,b,d,c,m)=>block(x+u*cos(a)-2.42*sin(a),v,z+u*sin(a)+2.42*cos(a),w,b,d,c,m,-a)
       for(const s of [-1,1]){
         plate(1.1*s,h*.74,1.83,.91,1.27,edge,21)
         plate(1.05*s,h*.69,1.13,.13,.96,blue,18)
         plate(1.54*s,h*.51,.24,h*.29,.79,copper,19)
       }
       plate(0,h*.6,.84,h*.29,2.46,stone,21)
       plate(0,h*.37,2.2,.26,.77,edge,21)
       stop(x,z,2.7,h)
     }
   }else if(i===4){
     for(let j=0;j<12;j++){
       const a=(j-5.5)/6,x=a*19,r=5.9-2.86*a*a,z=-3
       arc(x,r-.76,z,r,.48,.26,j%3?edge:copper,j%3?21:19,1.97,7.32,0,0,true)
       // Rotate each rib across the keel.
       for(const s of [-1,1])stop(x,z+s*r,.44,r*1.7)
     }
     block(0,.62,-3,42,1.46,2.81,black)
     for(const x of [-19,19])pylon(x,-3,9.5,1.8)
     for(let x=-20;x<=20;x+=1.5)stop(x,-3,1.42,1.48)
     for(let k=0;k<3;k++)block(0,1.32+k*.32,-1.53,40,.13,.19,k===1?blue:copper,k===1?18:19)
   }else if(i===5){
     for(let j=0;j<21;j++){
       const x=(j-10)*1.81,z=-7+5*sin(.4*j),h=8+16*(.5+.5*cos(j*1.32))
       drum(x,z,-.55,h,.84,.61,black,21,8)
       drum(x,z,h-.79,.47,.76,.76,copper,19,8)
       drum(x,z,h-.32,.27,.68,.68,blue,18,8)
       drum(x,z,h,.52,.66,.4,edge,21,8)
       stop(x,z,.8,h,'metal')
     }
     arc(0,5,2,5,.26,.22,copper,19)
   }else{
     for(let j=0;j<6;j++){
       const a=j*tau/6
       pylon(11*cos(a),-4+11*sin(a),14.5+2*sin(3*a+.5),2.01)
       arc(0,7,-5,4.9,.73,.44,black,21,a+.03,a+1.02)
       arc(0,7,-5,5.04,.14,.46,blue,18,a+.03,a+1.02)
     }
     for(let j=0;j<5;j++)arc(0,7,-5-j*.47,1.48+j*.64,.091,.08,gold,18)
     drum(0,-5,5.63,1.37,.12,1.37,gold,18)
     drum(0,-5,7,1.37,1.37,.12,gold,18)
     stop(0,-5,6.6,.97)
     for(let j=0;j<4;j++)drum(0,-5,j*.24,.25,7-j*.6,7-j*.6,black)
   }
 }
}
