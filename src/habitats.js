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
export const huntersPerDen=21
export const hunterHealth=2.4
export const giantHealth=i=>i===4?18:5
export function brood(){
 return dens.flatMap(([u,v],i)=>Array.from({length:huntersPerDen},(_,j)=>{const ring=1+Math.floor(j/7),a=j*2.39996,offset=7+ring*4;const first=[[-6,14],[5,16],[2,7]][j];const x=u+(first?first[0]:Math.cos(a)*offset),z=v+(first?first[1]:Math.sin(a)*offset+12);return {
   x,z,homeX:x,homeZ:z,den:i,phase:5*i+2*j,face:0,pace:0,lift:0,
   hp:hunterHealth,death:-10,retreat:0,attack:-10
 }}))
}

