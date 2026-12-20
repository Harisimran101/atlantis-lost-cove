// Dens are on the open side of each basin. The map pins are observation points.
export const dens=[[96,-112],[-108,-113],[60,106],[-110,45],[119,-18]]
export const territories=['Bone Pass','Cinder Vale','The Maw','Pale Reach',"Queen’s Hollow"]
export const signs=['pass','cinder','maw','pale','queen']
export const cache=[1.65,1.25]
export function nearest(x,z){
 let best=Infinity,index=0
 for(let i=0;i<dens.length;i++){
   const d=(x-dens[i][0])**2+(z-dens[i][1])**2
   if(d<best){index=i;best=d}
 }
 return index
}
export const occupied=(x,z)=>dens.some(([u,w])=>(x-u)**2+(z-w)**2<100**2)
export function brood(){
 return dens.flatMap(([u,v],i)=>[[-6,14],[5,16],[2,7]].map(([a,b],j)=>({
   x:u+a,z:v+b,homeX:u+a,homeZ:v+b,den:i,phase:5*i+2*j,face:0,pace:0,lift:0,
   hp:1,death:-10,retreat:0
 })))
}

