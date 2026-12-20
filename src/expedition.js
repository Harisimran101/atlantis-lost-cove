// Local coordinates in metres. Depth is a nominal North Atlantic seabed datum.
// This is an interpretive exterior reconstruction, not a survey for navigation.
export const seabed=-3800
export const fieldBounds={west:-178,east:178,north:-402,south:404}
export const dives=[
 ['titanic','Titanic bow',[11.8,18.3,378.3],-.437,-.259,'The forecastle, anchor pockets and broken port rail.'],
 ['windlass','Forecastle',[-3.8,17.5,362.2],.24,-.398,'Follow the anchor chains toward the fallen foremast.'],
 ['bridge','Bridge',[19,25.4,317],-.657,-.224,'Explore the bridge wings and collapsed promenade.'],
 ['break','Fracture',[-23,19,211],2.32,-.28,'The decks end in torn girders and buckled plating.'],
 ['boilers','Boiler field',[10,7,18],-.47,-.22,'Detached boilers lie among plates and debris.'],
 ['stern','Stern',[23,23,-251],-.46,-.297,'Crushed decks and the exposed afterbody.'],
 ['screw','Propeller',[-13,6,-371],2.45,-.102,'A bronze propeller emerges from the sediment.']
].map(([key,title,[x,y,z],yaw,pitch,note])=>({key,title,pos:[x,seabed+y,z],yaw,pitch,note,id:2,deep:true}))
export const bed=(x,z)=>seabed+.53*Math.sin(.073*x+.029*z)+.28*Math.cos(.134*z-.08*x)+.119*Math.sin(.71*x+.42*z)+.07*Math.cos(.34*x-.54*z)
// The two familiar hull sections and the scattered boiler field are separate.
export const half=s=>Math.min(14.08,.185+.339*s-.00189*s*s+Math.max(0,s-66)**2*.00187)
export const top=s=>s<33?14.35-.045*s:s<52?10.16:13.1
export const wreckSolids=[]
for(let s=1;s<137;s+=2){
 const w=half(s)
 wreckSolids.push({x:0,z:365-s,w:w*.99,d:1.04,s:0,c:1,y:seabed+top(s)-.02,base:seabed-5})
}
function solid(x,z,w,d,y,b=-2){wreckSolids.push({x,z,w,d,s:0,c:1,y:y+seabed,base:seabed+b})}
solid(0,275,11.85,37.9,20.6,12.6)
solid(0,280,9.4,29.8,22.9,19.1)
for(let s=2;s<=89;s+=3)solid(6,-355+s,Math.min(13,3+Math.sqrt(s)*2),1.6,7+s*.046)
for(const [x,z] of [[-7,-2],[3,-4],[11,-11],[-18,8]])solid(x,z,2.4,2,4.3)
export const chartSide=1024
