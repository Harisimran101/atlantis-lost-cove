import {asterraStation} from './asterra.js'
import {ruinAt} from './redFrontier.js'
import {bones} from './relics.js'
// In the renderer each underground space occupies its own vertical band.
// Distances along the route are real metres, including the descent.
const {sin,cos,min,max,PI}=Math
export const mouths=[[-48,-9.29,-24],[30,512.69,-32]]
export const tunnels=[
  {title:'Echo Grotto',key:'grotto',id:2,pos:[-48,-7.14,-16.5],yaw:0,pitch:-.01,note:'A hollow echo west of the temple. Look for two blue lamps beneath the rock.'},
  {title:'Ember Fault',key:'fault',id:0,mars:true,pos:[30,515,-24.5],yaw:0,pitch:.02,note:'Enter between the amber lamps. Look for the blue side passages after the first and second paintings.'}
]
export const levels=[4,19,53,86,108]
export const heightBand=m=>m?1536:1024
const clamp=x=>min(1,max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const forks=[40,74]
export const junction=d=>forks.findIndex(v=>Math.abs(d-v)<3.4)
// Level the old canals across the passage, preserving the depth of every stop.
function shelf(d){
 for(const k of forks)if(Math.abs(d-k)<10)return k+(d-k)*smooth((Math.abs(d-k)-2.7)/7.3)
 return d
}
export const depthAt=(d,m)=>depth(m?shelf(d):d,m)
const depth=(d,m)=>((m?72:56)*smooth((d-5)/92)+2.8*smooth((d-31)/27))
export const floorAt=(d,m)=>heightBand(m)-depthAt(d,m)
export const course=(d,m)=>(m?-1:1)*(1.48*sin(d*.113)-.43*sin(d*.23))*(1-smooth((d-78)/18))
export const widthAt=(d,m)=>(m?14.4*(1-smooth((min(Math.abs(d-40),Math.abs(d-74))-2.6)/3.2)):0)+3.55+.35*cos(d*.19)+2.5*(.5+.5*cos((d-25)*.186))**4+3.9*smooth((d-94)/9)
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
import {polarStation} from './meridian.js'
export function station(r){
 if(r.deep)return ''
 const [x,y,z]=r.pos,m=!!r.mars
 if(!r.cave){
   const polar=polarStation(r)
   if(polar||r.inner)return polar
   const beyond=asterraStation(r);if(beyond)return beyond
   if(m){
     const relay=ruinAt(x,z)
     if(relay!==-1)return 'relay'+relay
     const i=bones.findIndex(b=>Math.hypot(x-b.x,z-b.z)<9)
     if(i!==-1)return 'skull'+i
   }
   const [a,b,c]=mouths[+m]
   const near=z-c
   return near>-.5&&near<9.4&&Math.abs(x-a)<3.1&&Math.abs(y-b-1.7)<2.5?'enter':''
 }
 const d=-z
 if(m&&junction(d)>=0){
   const side=x-course(d,m)
   return Math.abs(side)>8?'vault'+(junction(d)*2+Number(side>0)):'fork'+junction(d)
 }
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

// Number the four galleries west to east, descending from the entrance.
export const archives=[
 ['House of Wells','The water clock','Painted flood marks · West sluice',
 'Each black stroke on the jamb is one household’s share of the melt. The shallow bowl below it has a hole the width of a hair. Fill the bowl and it takes exactly six beats to empty. The six-fingered figures in the painting pass it from hand to hand.',
 'When the northern ice stopped running, the council rented the last well to the furnace houses. Somebody scratched out the seal of the council. Under it, in a child’s hand, are the words “Even the dead are thirsty.” The channel runs east, to a kiln.'],
 ['Kiln of Voices','The singing iron','Slag and votive rings · East foundry',
 'Black beads in the slag match the iron of the Star Gate. The smiths cast it into hoops and sank them down dry wells. Striking a hoop sent a note through the rock. They were listening for water. They heard waves breaking against a beach under a yellow sun.',
 'A potter named Or wrote on the underside of a mould. “Six strokes to ask for water. Five answered. We took the cover off the well and found a girl looking up at us.” The girl drew a spiral. Ione drew the same sign in Echo Grotto on Earth.'],
 ['Hall of Names','The seventh boat','Inlaid shell and clay · West refuge',
 'Six long boats cross the painted ring. A seventh is half erased. The little clay tablets give the names of everyone aboard, first in tide knots, then in the square script of the wells. Each child was adopted by a furnace house. A shell set into each doorway let them find their way back in the dark.',
 'The last tablet has two entries for the same passenger. Sael’s sister is listed among the dead. Below, the night guard insists that she spoke from the seventh boat. The chalk figure on its prow has a forked crown. Across the gallery the guard left his instrument.'],
 ['Quiet Engine','A stolen voice','Broken resonator · East watch',
 'The guard tried to seal the ring with a password. The Hollow One learned it in a night. Behind the instrument a painter has shown a woman singing, a beast repeating her song, and two hands pressed to the chest of a sleeping child.',
 'Or’s last instruction survives in the bronze. “A voice can be carried away. Two living hearts never stumble together twice. Let one shore hear the other before the door opens.” Follow the amber lights down to the laboratory. Its twin vessels still carry the irregular pulses of Ione and Sael.']
]
export const coda=['The empty seat','Decoded at the buried array','The seventh boat came through empty. We sent the voice back across the ring without a body, then closed the water clock over the well. For twelve thousand years our descendants kept a seat at supper for those who never crossed. Today the second vessel stirred. I am setting another place.','Mira · private cylinder']
