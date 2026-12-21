import {territories,dens,signs} from './habitats.js'
import {addBones} from './osteology.js'
import {bones} from './relics.js'
// A fictional Martian basin, in metres. The altitude offset keeps both
// renderers and their camera/depth buffers in distinct, unambiguous worlds.
import * as T from 'three'
import {archway} from './hollow.js'
import {addGate} from './portal.js'
const {sin,cos,PI,hypot,abs,min,max,floor,exp}=Math,tau=2*PI
export const datum=512
import {outerRelief as frontierRelief,outerHeight,skirt,buildRelays,ruins} from './redFrontier.js'
export {marsBounds} from './redFrontier.js'
export const marsSun=[[.49,.38,-1],[.27,.112,-1],[-.66,.34,.54]]
const hills=[[-41,-61,24,25],[50,-47,16,22],[62,-60,20,26],[-67,11,21,13],[23,61,16,9],[82,31,15,21],[-72,-86,31,24],[-17,89,26,19],[4,-132,44,23]]
const original=hills.length
const outer=[[-135,-35,14,16],[-111,-65,20,22],[107,76,22,19],[137,67,14,18],[63,-128,14,21],[-96,112,29,26],[-115,94,18,18],[128,-79,25,17]]
const escarpments=[[-232,-142,34,25],[-153,-192,34,32],[-111,-218,22,26],[67,-204,24,24],[189,-223,33,37],[224,-151,29,24],[202,29,37,29],[180,78,21,20],[207,156,32,29],[96,206,26,31],[-42,195,28,17],[-142,216,32,21],[-229,158,42,31],[-194,20,31,18]]
hills.push(...outer,...escarpments)
const fade=t=>t*t*(3-2*t)
const smooth=(a,b,x)=>fade(min(1,max(0,(x-a)/(b-a))))
const hash=(x,z)=>{let v=Math.imul(x,129871)+Math.imul(z,918049);v=Math.imul(v^v>>>16,2246822519);return ((v^v>>>13)>>>0)/2147483648-1}
function noise(x,z){
 const i=floor(x),j=floor(z),u=fade(x-i),v=fade(z-j)
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}
const gauss=a=>exp(-a*a)
export function height(x,z){return max(abs(x),abs(z))<=270.05?raw(x,z):outerHeight(x,z,raw)}
function raw(x,z){
 const r=hypot(x,z),rough=smooth(9,45,r)
 const small=noise(x*.33,z*.33),mid=noise(x*.124,z*.124),big=noise(x*.042,z*.042)
 const k=hypot((x+27)*.96,z+20)+.49*mid+.22*small
 const crater=3.34*gauss((k-17)/2.98)-6.5*smooth(16,5,k)
 let rise=0
 for(const [a,b,R,H] of hills){
   if(abs(x-a)>R*1.7||abs(z-b)>R*1.7)continue
   const q=hypot((x-a)*.95,(z-b)*1.12)/R+.064*mid+.035*small+.095*big
   const step=H*(.49*smooth(1.44,.39,q)+.32*smooth(.75,.59,q)+.19*smooth(.55,.44,q))
   rise=max(rise,step+.22*sin(3.16*step)*smooth(0,1,step))
 }
 const drift=.17*sin(z*.52+x*.22+mid*1.3)+.054*sin(z*1.45+x*.37+big*3)+.068*small
 const plain=(2.14*big+.72*mid+.23*small)*rough+drift+.092*mid
 const bowl=hypot(x+64,z-117)+.52*mid
 const outerRelief=3.78*gauss((bowl-21)/3.9)-8.23*smooth(20,6,bowl)+smooth(86,113,r)*(.51*sin(z*.74+x*.26+1.85*mid)+.31*sin(x*.52-z*.31))
 const horizon=0
 // A low belt of asymmetric transverse dunes. Use the same elevation
 // function for tyre suspension, footsteps, map contours and shadows.
 const belt=gauss((x+14)/47)*gauss((z-55)/18)+gauss((x-106)/26)*gauss((z+45)/17)
 const wave=z*.68+x*.22+.81*big+.5*mid
 const sand=belt*(.94*sin(wave)-.26*sin(2*wave)+.12*sin(3*wave))
 let h=plain+crater+rise+horizon+outerRelief+sand
 if(max(abs(x),abs(z))>143){
   const edge=smooth(143,170,max(abs(x),abs(z)))
   const radius=hypot(x-8,z+211)+mid*1.28+2*big
   const bowl=6.5*gauss((radius-36)/4.2)-12*smooth(32,9,radius)+5*gauss(radius/6)
   const split=abs(x+201+11*sin(z*.049)+2.3*big+.71*mid)
   const canyon=gauss((z+62)/103)*(5*smooth(8,19,split)-12*smooth(12,5,split))
   const crest=.48*z-.16*x+2*big+.61*mid
   const ridges=gauss((z-211)/42)*(1.97*sin(crest)-.69*sin(2*crest)+.25*sin(3*crest))
   h+=edge*(bowl+canyon+ridges+3.1*big+.9*mid)
 }
 if(r>97)for(const b of bones){
   if(abs(x-b.x)<13&&abs(z-b.z-2)<13)h*=smooth(6,11,hypot(x-b.x,z-b.z-2))
 }
 if(max(abs(x),abs(z))>261)return frontierRelief(x,z,h,noise)
 return h*smooth(2,9,hypot(x,z-12))*smooth(1.8,5,hypot(x+2.34,z+.23))
}
export const marsFloor=(x,z)=>datum+height(x,z)
export const marsSites=[
 ['mars','Ares Basin',.38,6.15,-.075,-.086,'Pick up the Vesper sniper rifle with X or board the rover with Z. The return gate is behind you.'],
 ['rover','Survey rover',.36,2.92,-.742,-.169,'Press Z to board. Drive with W and S, steer with A and D and brake with Space.'],
 ['rim','Impact rim',-13,-10,-.873,-.3,'A raised lip surrounds the wind-scoured impact bowl.'],
 ['mesa','Strata Point',-37,-57,1.05,-.374,'An eroded tableland overlooking the basin and crater.'],
 ['rift','Red Narrows',20,-31,.96,.117,'Layered sandstone shelves break into fields of angular scree.'],
 ['return','Return gate',0,4.3,PI,.12,'Approach the ring to return to the drowned Arcade.'],
 ['zephyr','Zephyr Ridge',-63,14,.86,-.395,'Wind has stripped the soft stone from the edge of this western shelf.'],
 ['ochre','Ochre Bluff',29,55,-.52,-.224,'Look north over the dune field toward the landing basin.'],
 ['summit','Twin Peaks',68,-60,-2.23,-.432,'The eastern summit overlooks the fault. Scan the rock below for a second echo.'],
 ['lithos','Salt Flats',-116,-9,0,-.159,'Twin horns cast a shadow north of these flats.'],
 ['lagus','Dry Lake',120,79,0,-.216,'A line of ribs breaks the surface of the ancient lake bed.'],
 ['shelf','North Ledge',42,-98,0,-.184,'Below the ledge, pale tusks rise through the sand.'],
 ['bowl','Ash Caldera',-58,139,-.274,-.482,'A second impact basin in the far south.'],
 ...dens.map(([x,z],i)=>{
   const offset=[26,26,28,23,47][i]
   return [signs[i],territories[i],x,z+offset,0,i?Math.atan2((i===4?20.65:8.9)+height(x,z)-height(x,z+offset),offset):.296,[
   'A 60-foot giant guards the pass. Photograph its face before you fire. Collect a sniper rifle in Ares Basin.',
   'The split crown of the northern giant rises above a pack of three hunters. Find the rifle in Ares Basin.',
   'Listen for the hunting pack under the red crest of the southern giant. Approach from the dunes.',
   'An ivory giant waits on the western plain. Its hunters hide in the rocks below the ridge.',
   'The 110-foot Alien Queen nests in this basin. Fire the mech cannons and launch missiles. Sprint out of the impact circles.'
 ][i]]
 }),
 ['caldera','Vesper Crater',8,-176,0,-.19,'A thirty-six metre rim drops to an exposed central peak.'],
 ['chasm','The Scar',-189,0,.44,-.16,'Follow the fault north through the western badlands.'],
 ['dunes','Singing Dunes',22,215,-.45,-.084,'Wind-carved crests stretch between isolated southern mesas.'],
 ['bastion','Basalt Crown',185,72,.68,.041,'A field of black volcanic spires on the eastern escarpment.'],
 ['spire','Far Ridge',176,-216,-2.82,-.18,'A high lookout over the old northern plateau.'],
 ...ruins.map(s=>[s.key,s.title,s.x,s.z+17,0,s.pitch,'Walk north between the blue lights. Press X near the inscribed stone to read the relay.'])
].map(([key,title,x,z,yaw,pitch,note])=>({key,title,pos:[x,marsFloor(x,z)+1.62,z],yaw,pitch,note,id:0,mars:true}))
export const fossils=bones.map(({x,z,key,title,note})=>({key,title,note,mars:true,id:0,pos:[x,marsFloor(x,z+7.2)+1.62,z+7.2],yaw:0,pitch:-.023}))
let cached
export function getMars(){
 if(cached)return cached
 let cursor=0,seed=907361
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const solids=[],footprints=[]
 let data=new Float32Array(27*990134)
 function put(a,c,m,uv){
   if(cursor+9>data.length){const next=new Float32Array(data.length*2);next.set(data);data=next}
   data[cursor++]=a[0];data[cursor++]=a[1];data[cursor++]=a[2]
   data[cursor++]=uv?uv[0]:a[0];data[cursor++]=uv?uv[1]:a[2]
   data[cursor++]=c[0];data[cursor++]=c[1];data[cursor++]=c[2];data[cursor++]=m
 }
 const scale=(c,k)=>c.map(v=>v*k)
 const tri=(a,b,c,m,col,u,v,w)=>{put(a,col,m,u);put(b,col,m,v);put(c,col,m,w)}
 const face=(a,b,c,d,m,tint)=>{tri(a,b,c,m,tint);tri(c,d,a,m,tint)}
 const line=[0]
 for(let i=1;i<=220;i++){
   const v=i<=65?i*.48:i<=165?31.2+(i-65)*1.25:156.2+(i-165)*2.07
   line.push(v);line.unshift(-v)
 }
 let prev
 for(const z of line){
   const row=line.map(x=>[x,marsFloor(x,z),z])
   if(prev)for(let i=1;i<line.length;i++){
     const a=prev[i-1],b=prev[i],c=row[i],d=row[i-1]
     // Dark deflation pavements and sinuous bleached evaporite beds.
     const u=(a[0]+c[0])*.5,v=(a[2]+c[2])*.5
     const drift=noise(u*.064,v*.064),grain=noise(u*.46,v*.46)
     const vein=gauss((v-2.4*sin(.17*u)-drift*6+12)/1.35)
     const iron=smooth(.04,.78,drift+.23*grain-.19*vein)
     const cc=[.853-.21*iron+.045*grain,.536-.084*iron+.087*vein,.341+.055*vein-.029*iron]
     face(a,b,c,d,20,cc)
   }
   prev=row
 }
 skirt(line,raw,tri)
 const terrainEnd=cursor/9
 // Coherent rings of fractures give each outcrop bedding and a broken cap.
 function rock(x,z,r,h,ration,terrace=false){
   if(hypot(x,z)>93&&bones.some(b=>hypot(x-b.x,z-b.z-3)<r+6.41))return
   const y=marsFloor(x,z),phase=rand()*tau
   const n=terrace?18:r>.55?9:r>.13?6:4
   const layers=terrace?10:r>.2?3:2
   const edges=Array.from({length:n},()=>.78+rand()*.42)
   const c=scale(rand()<.26?[.454,.353,.292]:[.688,.405,.269],.61+.51*rand())
   let lower
   const dx=(rand()-.5)*.43*r,dz=(rand()-.5)*.54*r
   for(let j=0;j<=layers;j++){
     const f=j/layers
     const radi=terrace?1.1-.37*f+.068*(j%2):1.12-.48*f*f
     const y0=h*(j===0?-.56:terrace?f-.048*(j%2):f)
     const upper=[]
     for(let i=0;i<n;i++){
       const a=phase+tau*i/n,b=r*edges[i]*(radi+.133*(rand()-.5))
       upper.push([x+cos(a)*b+dx*f,y+y0+h*(.097*sin(a+phase)+(rand()-.5)*(terrace?.026:.17)),z+sin(a)*b*ration+dz*f])
     }
     if(!terrace&&r<.14&&j===1)continue
     if(lower)for(let i=0;i<n;i++){
       const k=(i+1)%n
       const tint=scale(terrace&&j===6?[.807,.553,.372]:c,(j%2?.87:1.06)*(.71+.29*f)*(.96+.07*cos(i*7+phase)))
       face(lower[i],upper[i],upper[k],lower[k],21,tint)
     }
     lower=upper
   }
   for(let i=0;i<n;i++)tri(lower[i],lower[(i+1)%n],[x+dx,y+h*1.08,z+dz],21,scale(c,1.17))
   if(r>.47&&h>.35)solids.push({x,z,r:r*min(1,ration)*.84,y:y+h,base:y-h*1.6})
   footprints.push([x,z,r*1.27,r*ration*1.24])
 }
 for(const [x,z,r,h] of hills.slice(0,original)){
   for(let j=0;j<14;j++){
     const a=rand()*tau,R=r*(.52+rand()*.24)
     rock(x+R*sin(a),z+R*cos(a),2+rand()*3.6,1+rand()*2.7,.53+rand()*.68,true)
   }
 }
 for(const [a,b,r,h] of [[-14,3.5,3,2],[10,-7,2.4,1.45],[-8,-9,2.1,1.2],[14,-16,3.3,2.3],[-6.7,2,1.2,.47],[4.2,3.8,1.6,.66],[9,16,1.4,1.3],[25,-34,2.2,1.4]])rock(a,b,r,h,.81,true)
 for(let i=0;i<5250;i++){
   const a=rand()*tau,R=rand()**1.48*(i<1850?21:123)
   const x=cos(a)*R,z=sin(a)*R+(i<1850?5:0)
   if(hypot(x+2.3,z+.3)<2.11||hypot(x,z-12)<4.8||hypot(x-.38,z-6.15)<1)continue
   const r=.026+rand()**4*(R<8?.25:R<21?.64:1.09)
   rock(x,z,r,r*(.18+.74*rand()),.58+rand()*.61)
 }
 // An articulated rover on a three-axle bogie. The wheel hubs, radiators,
 // mast, camera shades and antenna each have separate physical geometry.
 const vehicleBegin=cursor,wheels=[]
 const p=(x,y,z)=>[x-2.34,y+datum,z-.23]
 const white=[1.28,1.21,1.11],titanium=[.39,.377,.367],dark=[.091,.087,.083],gold=[1.04,.595,.14],lens=[.049,.217,.28]
 const box=(x,y,z,w,h,d,c)=>{
   const a=w*.5,b=h*.5,e=d*.5
   const corners=[[-a,-e],[a,-e],[a,e],[-a,e]]
   const top=corners.map(([u,v])=>p(x+u,y+b,z+v)),bottom=corners.map(([u,v])=>p(x+u,y-b,z+v))
   for(let i=0;i<4;i++){const j=(i+1)%4;face(top[i],top[j],bottom[j],bottom[i],22,c)}
   face(...top,22,c);face(...bottom,22,c)
 }
 function rod(a,b,r,c,N=12){
   const P=new T.Vector3(...p(...a)),Q=new T.Vector3(...p(...b))
   const axis=Q.clone().sub(P).normalize(),X=new T.Vector3(0,1,0)
   if(abs(axis.y)>.8)X.set(1,0,0)
   X.cross(axis).normalize();const Y=X.clone().crossVectors(axis,X)
   let last
   for(let i=0;i<=N;i++){
     const t=tau*i/N,V=X.clone().multiplyScalar(r*cos(t)).addScaledVector(Y,r*sin(t))
     const u=P.clone().add(V).toArray(),v=Q.clone().add(V).toArray()
     if(i){face(last[0],u,v,last[1],22,c);tri(u,last[0],P.toArray(),22,c);tri(v,last[1],Q.toArray(),22,c)}
     last=[u,v]
   }
 }
 box(0,.795,0,1.43,.46,2.27,white)
 box(0,1.066,0,1.66,.106,2.44,titanium)
 box(0,1.137,0,1.63,.05,2.41,white)
 for(const s of [-1,1]){
   box(s*.722,.796,0,.04,.316,1.92,gold)
   for(let k=-4;k<=4;k++)box(s*.75,.798,.22*k,.03,.36,.022,white)
   for(const z of [-.99,0,.99]){
     const x=s*1.075
     rod([s*.64,.76,z*.5],[x,.535,z*.4],.058,titanium)
     rod([s*.9,.67,z*.38],[x,.294,z],.063,white)
     const first=cursor-vehicleBegin
     rod([s*.887,.296,z],[s*1.247,.296,z],.283,dark,32)
     rod([s*1.246,.296,z],[s*1.258,.296,z],.207,titanium,24)
     rod([s*1.259,.296,z],[s*1.302,.296,z],.093,white,16)
     for(let j=0;j<18;j++){
       const a=j*tau/18
       rod([s*.9,.296+.285*sin(a),z+.285*cos(a)],[s*1.24,.296+.285*sin(a+.26),z+.285*cos(a+.26)],.014,titanium,5)
     }
     wheels.push({first,end:cursor-vehicleBegin,z,x})
   }
   for(let k=0;k<12;k++)box(.39*s,1.2,-.88+.073*k,.683,.08,.042,titanium)
   box(.268*s,1.28,1.014,.419,.24,.216,white)
   rod([.267*s,1.29,1.1],[.267*s,1.29,1.195],.073,dark)
 }
 rod([.4,1.2,.65],[.4,2.38,.65],.076,white)
 for(const y of [1.47,2.05,2.18])rod([.4,y,.65],[.4,y+.05,.65],.096,titanium)
 box(.4,2.33,.64,.718,.31,.32,white)
 box(.4,2.51,.64,.77,.05,.39,dark)
 for(const x of [.183,.622]){
   rod([x,2.34,.75],[x,2.34,.91],.123,dark,20)
   rod([x,2.34,.897],[x,2.34,.916],.086,lens,20)
 }
 rod([-.49,1.15,-.56],[-.49,1.67,-.56],.041,white)
 rod([-.49,1.64,-.58],[-.49,1.74,-.535],.343,white,24)
 rod([-.66,1.17,.41],[-.66,1.98,.41],.019,titanium)
 rod([-.4,.83,1.08],[-.5,.62,1.86],.097,titanium)
 rod([-.5,.62,1.86],[.37,.4,1.74],.077,white)
 rod([.37,.46,1.74],[.37,.23,1.74],.178,dark)
 // Fasteners, recessed radiator panels and low-volume cabling are grouped
 // into the same material cells as the chassis. No extra draw calls.
 const alloy=[.677,.658,.624],rubber=[.18,.155,.134],brass=[.81,.431,.124],blue=[.117,.399,.612]
 const pipe=(path,r,c)=>{for(let i=1;i<path.length;i++)rod(path[i-1],path[i],r,c,6)}
 box(0,.784,1.141,1.39,.405,.023,titanium)
 box(0,.548,0,1.52,.055,2.28,rubber)
 box(.4,2.333,.807,.694,.294,.028,titanium)
 rod([.4,2.09,.65],[.4,2.196,.65],.157,rubber,16)
 rod([.4,2.109,.65],[.4,2.164,.65],.163,brass,16)
 rod([.4,1.16,.65],[.4,1.331,.65],.132,alloy)
 for(const s of [-1,1]){
   for(const side of [-1,1]){
     box(.36*s,.774,side*1.157,.664,.372,.016,white)
     for(let i=0;i<3;i++)box(s*(.086+.216*i),.989,side*1.16,.085,.045,.021,alloy)
     for(let k=0;k<2;k++)box(s*.363,.635+k*.27,side*1.167,.59,.017,.012,titanium)
   }
   box(s*.269,1.395,1.04,.436,.031,.302,rubber)
   rod([s*.267,1.29,1.19],[s*.267,1.29,1.21],.047,blue)
   rod([s*.267,1.29,1.21],[s*.267,1.29,1.218],.031,dark)
   // Wide-angle navigation sensors flanking the sample arm.
   box(.559*s,.93,1.2,.235,.115,.11,dark)
   for(const x of [.51,.61])rod([x*s,.93,1.25],[x*s,.93,1.28],.032,alloy,8)
   box(.782*s,1.11,.0,.075,.126,2.39,alloy)
   for(let j=0;j<10;j++)box(.822*s,1.109,-1.04+j*.23,.018,.08,.037,rubber)
   for(let j=0;j<8;j++){
     const z=j*.22-.77
     box(.749*s,.658,z,.031,.039,.177,rubber)
     box(.75*s,.943,z,.025,.032,.132,brass)
   }
   const X=s*1.075
   for(const z of [-.99,0,.99]){
     const first=cursor-vehicleBegin
     rod([s*1.258,.296,z],[s*1.27,.296,z],.159,rubber)
     rod([s*1.27,.296,z],[s*1.285,.296,z],.114,brass)
     rod([s*1.3,.296,z],[s*1.315,.296,z],.055,titanium,8)
     for(let j=0;j<6;j++){
       const a=j*tau/6,Y=.296+.178*cos(a),Z=z+.178*sin(a)
       rod([s*1.258,Y,Z],[s*1.277,Y,Z],.02,alloy,5)
     }
     wheels.push({first,end:cursor-vehicleBegin,z,x:X})
     rod([s*.853,.665,z*.38],[s*.98,.665,z*.38],.085,rubber)
     rod([s*.948,.665,z*.38],[s*.99,.665,z*.38],.061,brass)
     rod([X,.575,z],[X,.743,z],.077,titanium)
     rod([X,.65,z],[X,.692,z],.087,brass)
     rod([X,.696,z],[s*.963,.68,z*.42],.043,alloy)
     pipe([[s*.774,.87,.52*z],[X,.814,.63*z],[X,.745,z]],.019,dark)
   }
   const x=.4+s*.221
   rod([x,2.34,.907],[x,2.34,.92],.104,alloy,20)
   rod([x,2.34,.92],[x,2.34,.934],.093,rubber,20)
   rod([x,2.34,.934],[x,2.34,.942],.07,blue,20)
   rod([x,2.34,.942],[x,2.34,.949],.057,lens,16)
   rod([x,2.34,.949],[x,2.34,.954],.043,dark)
   rod([x+.033,2.369,.95],[x+.033,2.369,.956],.015,[1.7,2,2],8)
   for(let j=0;j<5;j++)box(.4+s*.364,2.3+j*.035,.61,.025,.019,.21,titanium)
   rod([.4+s*.355,2.395,.704],[.4+s*.407,2.395,.704],.066,alloy)
   pipe([[.4+s*.092,2.207,.65],[.4+s*.153,2.018,.624],[.4+s*.109,1.52,.63],[.4+s*.235,1.222,.47]],.018,s>0?dark:gold)
 }
 box(.4,2.339,.843,.154,.199,.054,dark)
 for(const y of [2.299,2.378])rod([.4,y,.868],[.4,y,.892],.034,gold,8)
 box(.4,2.58,.606,.32,.098,.22,white)
 box(.4,2.644,.6,.362,.04,.249,titanium)
 for(const x of [.313,.4,.487])rod([x,2.58,.715],[x,2.58,.749],.032,rubber)
 box(.193,.774,1.187,.259,.163,.033,dark)
 for(let i=0;i<5;i++)box(.193,.712+i*.03,1.209,.208,.013,.024,alloy)
 box(.47,.764,1.18,.162,.121,.03,brass)
 for(const x of [.42,.52])box(x,.761,1.206,.026,.065,.026,dark)
 for(const x of [-.5,.29]){
   const y=x<0?.62:.42,z=x<0?1.86:1.75
   rod([x,y-.127,z],[x,y+.127,z],.124,titanium)
   rod([x,y+.074,z],[x,y+.1,z],.129,gold)
   rod([x,y+.12,z],[x,y+.149,z],.086,alloy)
 }
 rod([.37,.27,1.74],[.37,.33,1.74],.188,alloy)
 rod([.37,.38,1.74],[.37,.42,1.74],.19,brass)
 rod([.37,.26,1.74],[.37,.089,1.74],.053,alloy,8)
 pipe([[-.184,.933,1.16],[-.35,.849,1.43],[-.45,.735,1.902],[.224,.541,1.86],[.33,.451,1.81]],.027,rubber)
 box(-.403,1.266,.316,.449,.206,.521,titanium)
 box(-.403,1.386,.316,.471,.04,.552,white)
 for(let j=0;j<4;j++)box(-.403,1.25+j*.031,.585,.345,.016,.023,gold)
 rod([-.664,1.17,.41],[-.664,1.34,.41],.052,dark)
 rod([-.66,1.946,.41],[-.66,2.029,.41],.034,white)
 const vehicle={v:data.slice(vehicleBegin,cursor),wheels}
 cursor=vehicleBegin
 addGate(tri,solids,true)
 for(const [x,z,r] of outer){
   for(let i=0;i<11;i++){
     const a=rand()*tau,R=r*(.52+rand()*.24)
     rock(x+R*sin(a),z+R*cos(a),1.9+rand()*3.7,1+rand()*2,.53+rand()*.68,true)
   }
 }
 for(let i=0;i<1620;i++){
   const x=(rand()-.5)*310,z=(rand()-.5)*310
   if(hypot(x,z)<110)continue
   const r=.09+rand()**3*1.24
   rock(x,z,r,r*(.24+.63*rand()),.59+rand()*.64)
 }
 for(const b of bones)for(let i=0;i<171;i++){
   const x=b.x+(rand()-.5)*14,z=b.z+(rand()-.5)*13
   if(Math.abs(x-b.x)<2.5&&z>b.z)continue
   const r=.096+rand()**4*.66
   const y=marsFloor(x,z)
   for(let j=0;j<6;j++){
     const a=j*tau/6,c=a+tau/6
     tri([x+cos(a)*r,y-.042,z+sin(a)*r],[x+cos(c)*r,y-.042,z+sin(c)*r],[x+.14*r,y+.62*r,z-.16*r],21,[.63,.391,.247])
   }
 }
 // Fractured stacks on either side of the nest. Keep the return route clear.
 for(const side of [-1,1])for(let j=0;j<6;j++){
   const x=119+side*(15+rand()*7),z=-38+j*8
   const h=(7+12*rand())*(1-j*.105)
   rock(x,z,3.8+rand()*2.6,h,.78,true)
   for(let l=0;l<7;l++){
     const r=.67+rand()*1.67
     rock(x+rand()*9-4.5,z+rand()*9-4.5,r,r*(.53+rand()),.84)
   }
 }
 // Downwind talus fans and gravel along the margins of the landing plain.
 for(let i=0;i<218;i++){
   const x=(rand()-.5)*118,z=(rand()-.5)*118
   if(hypot(x,z)<4||hypot(x,z-12)<5)continue
   for(let j=0;j<12;j++){
     const d=rand(),r=.025+.23*(1-d)**2
     rock(x+5*d+rand()*.62,z+1.6*d+rand()*2,r,r*(.31+.63*rand()),.46+rand()*.57)
   }
 }
 // Scatter at the perimeter only. Preserve the original seed sequence.
 for(const [x,z,r] of escarpments)for(let j=0;j<6;j++){
   const a=j*2.4+rand(),d=(.62+rand()*.41)*r
   rock(x+d*cos(a),z+d*sin(a),2+rand()*3.6,2+rand()*4,.7+rand()*.32,true)
 }
 // Keep scatter independent of changes to the travel cameras.
 const clearings=[[8,-176],[-202,-25],[29,234],[192,53],[187,-222]]
 for(let i=0;i<1460;i++){
   const x=(rand()-.5)*528,z=(rand()-.5)*528
   if(max(abs(x),abs(z))<152||clearings.some(([a,b])=>hypot(a-x,b-z)<4.2))continue
   const r=.12+rand()**4*1.7
   rock(x,z,r,r*(.4+rand()*.64),.57+rand()*.47)
 }
 addBones(tri,solids,footprints,marsFloor)
 archway(tri,solids,true)
 // Wind-sorted ribbons of low, angular scree. Keep the path to the fault open.
 for(let k=0;k<84;k++){
   const [u,v]=k%3===0?[30,-30]:k%3===1?[.38,6.15]:marsSites[k%23].pos.filter((_,i)=>i!==1)
   const a=k*2.4,R=2.8+rand()*14
   for(let j=0;j<18;j++){
     const x=u+R*cos(a)+(rand()-.5)*6,z=v+R*sin(a)+(rand()-.5)*1.36+.64*sin(x*.7)
     const r=.043+.26*rand()**3
     rock(x,z,r,r*(.26+.32*rand()),.51+.37*rand())
   }
 }
 // Broken approach to the buried aqueduct, capstones and tide graduations.
 for(const s of [-1,1])for(let k=0;k<6;k++){
   const x=30+s*(3.15+.14*k),z=-28+k*3.55,y=marsFloor(x,z),h=k%3===1&&s===1?2:5-k%4
   const slab=(Y,w,b,d,c,m=21)=>{
     const row=t=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>[x+i*w,y+Y+t,z+j*d])
     const lo=row(-b),hi=row(b)
     face(...hi,m,c)
     for(let i=0;i<4;i++)face(lo[i],lo[(i+1)%4],hi[(i+1)%4],hi[i],m,c)
   }
   for(let j=0;j<h;j++){
     slab(j*.54,.54-.035*j,.265,.5,[.53,.324,.24])
     slab(j*.54+.28,.52-.035*j,.033,.52,[.38,.248,.17])
     slab(j*.54+.12,.055,.027,.505,[1.1,.46,.13],18)
   }
   slab(h*.54-.16,.65,.124,.61,[.76,.49,.32])
   solids.push({x,y:y+h*.54,z,r:.68,base:y-.44})
 }
 // Wind-sheared stone fans and fallen blocks outside the inner basin.
 for(let j=0;j<1490;j++){
   const x=rand()*848-424,z=rand()*988-494
   if(max(abs(x),abs(z))<269||ruins.some(o=>hypot(o.x-x,o.z-z)<26))continue
   const y=marsFloor(x,z),r=.31+rand()**3*3.4,h=r*(.43+.84*rand())
   const c=scale([.629,.347,.23],.56+rand()*.48)
   const ring=(a,b,w)=>Array.from({length:5},(_,k)=>[x+a+cos(k*tau/5+j)*w,y+b+.22*h*cos(k*4+j),z+sin(k*tau/5+j)*w*.76])
   const lo=ring(0,-h,r),hi=ring(r*.23,h,r*.58)
   for(let i=0;i<5;i++){
     face(lo[i],lo[(i+1)%5],hi[(i+1)%5],hi[i],21,c)
     tri(hi[i],hi[(i+1)%5],[x+r*.23,y+h*1.11,z],21,scale(c,1.28))
   }
   if(h>.54)solids.push({x,z,r:r*.72,base:y-h,y:y+h})
   footprints.push([x,z,r,r*.86])
 }
 buildRelays(tri,solids,footprints,marsFloor)
 const vertices=data.slice(0,cursor)
 const geometry=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(vertices,9)
 for(const [name,length,offset] of [['position',3,0],['uv',2,3],['albedo',3,5],['surface',1,8]])
   geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,length,offset))
 geometry.computeBoundingSphere()
 return cached={vehicle,vertices,geometry,terrainEnd,solids,shadowStart:0,footprints,mars:true}
}
