import {outerFloor,thaw,sitesOfAsterra} from './asterra.js'
// Horizontal coordinates stay in metres. The inner basin occupies an isolated
// band so legacy surface, wreck, cave and Mars poses remain unambiguous.
const {sin,cos,hypot,max,min,abs,exp}=Math
export const coreX=800
export const earthBounds={west:-265,east:265,north:-215,south:710}
export const innerBounds={west:520,east:1080,north:-260,south:260}
export const shaft=[12,199]
export const lift=[800,161]
export const innerSun=[808,91,-31]
export function sunlight(x,y,z){
 const v=[innerSun[0]-x,innerSun[1]-y,innerSun[2]-z],length=hypot(...v)
 return v.map(a=>a/length)
}
const smooth=(a,b,t)=>{const k=min(1,max(0,(t-a)/(b-a)));return k*k*(3-2*k)}
// The fictional polar rim encircles the navigable ocean.
export const polarRadius=(x,z)=>hypot(x/265,(z-20)/235)
export const coldness=(x,z)=>Math.max(smooth(.53,.88,polarRadius(x,z)),smooth(113,171,z))*(1-thaw(z))
const peaks=[
 [-188,-92,56,65,17],[3,-164,56,34,11],[178,-122,64,59,23],
 [183,18,58,64,13],[-186,59,56,49,8],[-115,126,26,19,4],
 [97,112,23,24,5],[-173,209,58,35,14],[115,211,49,36,16],
 [227,180,38,56,22],[-71,225,37,20,9],[39,182,22,20,13],[-15,182,23,20,14],
 [-19,214,18,16,6],[52,222,19,32,7]
]
const gauss=x=>exp(-x*x)
export function coast(x,z,base){
 if(z>306)return outerFloor(x,z,coast(x,306,base))
 const fade=smooth(107,133,max(abs(x),abs(z)))
 if(!fade)return base
 let y=-11-4*cos(.038*z+.025*x)-2*sin(.08*x-.044*z)
 for(const [u,v,a,b,h] of peaks){
   if(abs(x-u)>a*1.7||abs(z-v)>b*1.7)continue
   const r=hypot((x-u)/a,(z-v)/b)+.053*sin(x*.21+z*.14)+.036*cos(.33*z-.23*x)
   const crags=sin(.36*x+.14*z)*cos(.18*z)+.61*sin(.2*x-.45*z)
   const shelf=(1-r)*(r>1?22:h)+smooth(.77,.37,r)*(crags*1.23+.12*h)
   y=max(y,shelf)
 }
 // A real water column below the ice arch. Preserve an open mouth even
 // where the surrounding shelf overhangs the deeper part of the funnel.
 const throat=hypot(x-shaft[0],z-shaft[1])
 if(throat<24)y=min(y,-4-43*smooth(22,6,throat)+.39*sin(.76*x+.2*z))
 const r=polarRadius(x,z)
 const a=Math.atan2((z-20)/235,x/265)
 const edge=.92+.022*sin(a*13)+.009*cos(a*37)
 const front=smooth(edge-.095,edge+.015,r)
 const crest=34+10*cos(5*a)+7*sin(17*a)+4*sin(39*a)+2.5*sin(.7*x+.4*z)
 const shelf=-12+front*(Math.max(21,crest)+12)
 // Keep the existing polar chimney reachable from the sea.
 if(throat>27)y=max(y,shelf)
 return base+(y-base)*fade
}
export function innerFloor(x,z){
 const u=x-coreX,r=hypot(u,z)
 const strata=sin(u*.048+sin(z*.052))+cos(z*.061-u*.017)+.38*sin(u*.136+z*.068)
 const rim=32*smooth(184,308,r)+18*smooth(236,332,r)*(.54+.46*sin(.056*u+.037*z))
 const lake=12*smooth(91,42,r+strata*5)
 const channel=10*gauss((u-38*sin(z*.034)-.32*z)/18)*smooth(20,86,-z)
 const ridge=24*gauss((r-168+16*sin(.04*u)) /25)*smooth(30,98,abs(u))
 const foot=5.7+strata*2.1+.36*sin(.29*z+.062*u)+.29*cos(.34*u-.13*z)
 const plain=foot+rim+ridge-lake-channel
 const plaza=smooth(28,8,hypot(u,z-153))
 return plain*(1-plaza)+plaza*7.2
}
const site=(key,title,x,z,yaw,pitch,note,inner=false)=>({
 key,title,id:0,inner,pos:[x,Math.max(.48,(inner?innerFloor(x,z):coast(x,z,0))+1.62),z],yaw,pitch,note
})
export const reaches=[
 site('antarctic','Antarctic Ocean',12,211,0,.27,'Find the blue lights under the ice arch. Press X to descend, or swim down through the rings with Q.'),
 site('oracle','The Blind Oracle',-188,-69,0,.62,'A buried face looks south. Six tears of blue glass point toward the ice.'),
 site('orrery','Isle of Hours',3,-149,0,.5,'A brass model shows a second sun at the centre of the world. The dial casts two shadows.'),
 site('veil-crater','Veiled Caldera',178,-98,0,.29,'A basalt crown encloses the vents of a drowned volcano. Find the beacon in its throat.'),
 site('steps-east','The Green Stair',183,37,0,.26,'A lost canopy town rises above the strait. Follow its terraces toward the eastern seal.'),
 site('choir','Whispering Stones',-186,81,0,.12,'Standing stones surround the western marsh. Their markings repeat the six beats of the Martian water clock.'),
 site('ice-court','The White Court',115,231,0,.59,'The last surface outpost of the gate keepers. Their bronze mirrors face west across the polar sea.'),
 site('north-rim','Northern Ice Wall',64,-150,0,.16,'Follow the glacier front into the northern frozen ocean.'),
 site('east-rim','Eastern Ice Wall',184,-42,Math.PI/2,.14,'A towering ice shelf seals the eastern horizon.'),
 site('west-rim','Western Ice Wall',-182,3,-Math.PI/2,.14,'Ancient striated glacial cliffs curve toward the south.')
]
export const asterraSites=sitesOfAsterra.map(([key,title,x,z,yaw,note])=>site(key,title,x,z,yaw,-.07,note))
reaches.push(...asterraSites)
export const underlands=[
 site('hollow','Sunwell Landing',800,155,0,.276,'The inner sun hangs above the central lake. The return lift is behind you, beneath the turquoise crown.',true),
 site('bloom','Lantern Forest',688,47,.11,.17,'Follow the roots through a grove of luminous fruit. The first refugees planted their gardens here.',true),
 site('helios','Temple of Dawn',922,-85,0,.28,'A gilded heliostat tracks the light below the crust. The freestanding arch frames the lake.',true),
 site('azure','Prism Strand',813,-107,0,.33,'Skirt the river to find the glass spires where the keepers stored sunlight.',true),
 site('vault','Skyfall Ridge',604,145,.8,.17,'The highest shards broke loose when the inner sun ignited. Look for their shadows on the plateau.',true),
 site('quiet-city','The Quiet City',971,125,0,.14,'The last houses of the tide keepers lie beneath the hanging mountains.',true),
 site('lift','Polar Lift',800,157,Math.PI,.25,'Press X under the turquoise arch to ascend to the Antarctic Ocean.',true)
]
export function polarStation(r){
 if(r.mars||r.cave||r.deep)return ''
 const [x,y,z]=r.pos
 if(r.inner)return hypot(x-lift[0],z-lift[1])<4.9?'ascend':''
 const radius=hypot(x-shaft[0],z-shaft[1])
 if(radius<6.6&&y<=-37)return 'breach'
 return radius<15&&y<3?'descend':''
}

// First centre the swimmer between the ice walls, then follow the rings.
// Position is evaluated from elapsed time, independent of render frame rate.
export function beginDive(r){
 if(polarStation(r)!=='descend'||r.diveRoute)return false
 r.keys.clear();r.lift=0;r.stick=[0,0];r.extra=0;r.vel=[0,0,0]
 r.diveRoute={start:[...r.pos],yaw:Math.atan2(sin(r.yaw),cos(r.yaw)),pitch:r.pitch,age:0}
 r.started=true;r.swimming=true;r.boom=null
 return true
}
export function diveStep(r,dt){
 const d=r.diveRoute
 const t=d.age+=dt
 const a=smooth(0,1.95,t),b=smooth(.89,5.65,t),c=smooth(.1,2.05,t)
 const [x,y,z]=d.start
 r.pos=[x+(shaft[0]-x)*a,y+(-41.7-y)*b,z+(shaft[1]-z)*a]
 r.yaw=r.wantYaw=d.yaw*(1-a)
 r.pitch=r.wantPitch=d.pitch+(-1.49-d.pitch)*c
 if(!r.under&&r.pos[1]<-.05){r.under=true;r.impact=[r.pos[0],r.pos[2],r.time];r.onDepth?.(true)}
 if(r.depthGauge)r.depthGauge.textContent=Math.max(0,Math.round(-r.pos[1]))+' m'
 if(t>=5.65){r.diveRoute=null;r.enterInner?.()}
}
