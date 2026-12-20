import {bones} from './relics.js'
// In the renderer each underground space occupies its own vertical band.
// Distances along the route are real metres, including the descent.
const {sin,cos,min,max,PI}=Math
export const mouths=[[-48,-9.29,-24],[30,512.69,-32]]
export const tunnels=[
  {title:'Echo Grotto',key:'grotto',id:2,pos:[-48,-7.14,-16.5],yaw:0,pitch:-.01,note:'A hollow echo west of the temple. Look for two blue lamps beneath the rock.'},
  {title:'Ember Fault',key:'fault',id:0,mars:true,pos:[30,515,-24.5],yaw:0,pitch:.02,note:'The fault returns a second echo. Follow the amber lamps into the split rock.'}
]
export const levels=[4,19,53,86,108]
export const heightBand=m=>m?1536:1024
const clamp=x=>min(1,max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const depthAt=(d,m)=>((m?72:56)*smooth((d-5)/92)+2.8*smooth((d-31)/27))
export const floorAt=(d,m)=>heightBand(m)-depthAt(d,m)
export const course=(d,m)=>(m?-1:1)*(1.48*sin(d*.113)-.43*sin(d*.23))*(1-smooth((d-78)/18))
export const widthAt=(d,m)=>3.55+.35*cos(d*.19)+2.5*(.5+.5*cos((d-25)*.186))**4+3.9*smooth((d-94)/9)
export const headroom=(d,m)=>5.6+.74*cos(d*.173)+2.9*smooth((d-89)/14)
export const stops=['Threshold','First chamber','Deep gallery','Inner seal','Laboratory']
export const siteAt=(m,k)=>{
 const d=levels[k]
 return {title:tunnels[+m].title,key:(m?'ares':'echo')+'-depth-'+k,mars:m,cave:true,id:0,pos:[course(d,m),floorAt(d,m)+1.62,-d],yaw:0,pitch:k===4?.051:k===0?-.238:k===2?(m?-.883:-.761):k===1?-.48:-.246}
}
export const interiors=[false,true].flatMap(m=>levels.map((_,i)=>siteAt(m,i)))
export const inHall=(x,y,z,m,r=0)=>{
 const d=-z
 return d>-.95+r&&d<121.4-r&&Math.abs(x-course(d,m))<widthAt(d,m)-.68-r&&y>floorAt(d,m)+r&&y<floorAt(d,m)+headroom(d,m)-r
}
export const fixtures=[[-4,113,1.28],[4,113,1.28],[0,118,1.95],[-5.4,106,1.1],[5.4,106,1.1]]
export function station(r){
 if(r.deep)return ''
 const [x,y,z]=r.pos,m=!!r.mars
 if(!r.cave){
   if(m){
     const i=bones.findIndex(b=>Math.hypot(x-b.x,z-b.z)<9)
     if(i!==-1)return 'skull'+i
   }
   const [a,b,c]=mouths[+m]
   const near=z-c
   return near>-.5&&near<9.4&&Math.abs(x-a)<3.1&&Math.abs(y-b-1.7)<2.5?'enter':''
 }
 const d=-z
 if(d<2.65)return 'leave'
 if(d>=17&&d<=32)return 'record0'
 if(d>=51&&d<=66)return 'record1'
 if(d>=83&&d<=96)return 'record2'
 if(d>=105)return 'record3'
 return ''
}
export const fragments=[
 [
  ['The diver’s mark','Red ochre · Western shelf','My brother tied five shells to my wrist before I dived. Behind the reef I heard six knocks. I tapped back five. An answer came through the stone, in the rhythm of my own heart.','Ione, keeper of the tide'],
  ['A visitor in the glass','Charcoal ring · Deep gallery','I pressed my palm to the dark ring. A hand with six long fingers met mine. Behind it, two moons rose over a red plain. We drew the same spiral in the mist, each starting at the other end.','Ione, keeper of the tide'],
  ['The first crossing','Herd painting · Inner seal','The stranger was called Sael. Their people cut the ring from fallen iron. Our singers taught the sea to hold it open. We led our herds through first. For nine winters the children of both shores slept beneath the same roof.','Ledger of the two shores'],
  ['The sleeping pair','Laboratory memory · Atlantis','The flood arrived before the last boat. We set a human pulse and a visitor’s pulse in these two vessels. Together they could recall the way home, even if the cities drowned. Touch the prism to hear the past inside a bone. Its matching receiver lies under the red hills.','Ione, last watch']
 ],[
  ['The Hollow One','Charcoal and iron oxide · Eastern fault','The ground shook twice. Then the tall one bent down and repeated my sister’s voice. We ran. It still walks beneath the two moons, beyond the north-east ridge. If it lifts its face, keep still.','Sael, listener of the basin'],
  ['The impossible tide','Flood procession · Deep gallery','To escape it we sent six knocks down the iron seam. A girl across the stars tapped back five. Through the ring came a tide of living things, and the girl who taught me the word for blue.','Sael, listener of the basin'],
  ['The price of rescue','Family portrait · Inner seal','When their island sank, we reversed the ring. We led the last children into these galleries. One child refused to let go of my sixth finger. She carried five white shells.','Sael, night of the crossing'],
  ['The homeward key','Laboratory memory · Ares','The children grew old here. Their descendants built the second chamber. Our machines have been listening for two heartbeats ever since. Switch on the buried array. It remembers every beast that survived the crossing.','Keeper of the second watch']
 ]]
export const reunion=['Two shores, one family','Combined transmission','I am Mira. My grandmother Ione taught me the song of the ocean. My grandfather Sael taught me the names of both moons. The ring remembers our family. When you touched the two consoles, it heard us again. Tonight, for the first time in twelve thousand years, the children on this side can hear the waves.','Mira, first child of both shores']
