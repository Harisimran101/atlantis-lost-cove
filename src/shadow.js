import {solar} from './atmosphere.js'
import {shadowBox} from './world.js'
// Depth in the sun's orthographic projection. The same map feeds both renderers.
export const N=2048,rainSpan=576
export function bake({vertices:v,shadowStart,mars,inner,outer},leaf,day=0,sun=solar[day],coverage){
 // Below the water, project along the refracted solar ray. Above it,
 // continue the same light path through air at the original elevation.
 const refracted=Math.sqrt((Math.hypot(...sun)/.7502)**2-sun[0]**2-sun[2]**2)
 const box=coverage|| (inner?[480,-320,640]:mars?[-544,-544,1088]:outer?[-320,180,640]:shadowBox)
 const map=new Float32Array(N*N).fill(-50)
 const p=new Float32Array(15)
 for(let i=shadowStart*9;i<v.length;i+=27){
   for(let k=0;k<3;k++){
     const j=i+k*9,x=v[j],y=v[j+1]-(mars?512:0),z=v[j+2]
     const slopeY=y<0&&sun===solar[day]?refracted:sun[1]
     // Project away from the inner sun onto the lake plane.
     const kSun=inner?91/Math.max(5,91-y):0
     p[k*5]=((inner?808+(x-808)*kSun:x-y*sun[0]/slopeY)-box[0])*N/box[2]
     p[k*5+1]=((inner?-31+(z+31)*kSun:z-y*sun[2]/slopeY)-box[1])*N/box[2]
     p[k*5+2]=y;p[k*5+3]=v[j+3];p[k*5+4]=v[j+4]
   }
   const ax=p[0],ay=p[1],bx=p[5],by=p[6],cx=p[10],cy=p[11]
   const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(N-1,Math.ceil(Math.max(ax,bx,cx)))
   const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(N-1,Math.ceil(Math.max(ay,by,cy)))
   const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   if(Math.abs(d)<.03)continue
   const inv=1/d,tex=v[i+8]
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     let a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))*inv
     let b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))*inv
     if(a<0||b<0||a+b>1)continue
     const c=1-a-b
     if(tex===4||tex===5){
       let u=Math.floor((a*p[3]+b*p[8]+c*p[13]+tex-4)*512)
       let w=Math.floor((a*p[4]+b*p[9]+c*p[14])*1024)
       if(leaf[(w*1024+u)*4+3]<110)continue
     }
     const k=y*N+x,h=p[2]*a+p[7]*b+p[12]*c
     if(map[k]<h)map[k]=h
   }
 }
 return map
}
export function pixels(img,w,h){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 c.drawImage(img,0,0,w,h)
 return c.getImageData(0,0,w,h).data
}

// A local occlusion term at the actual footprints of beach stones. Its size
// follows the boulder, so little pebbles cast much shorter contact shadows.
export function contacts({footprints,mars,inner,outer}){
  const box=inner?[480,-320,640]:mars?[-544,-544,1088]:outer?[-320,180,640]:shadowBox
  const result=new Uint8Array(N*N)
  const scale=N/box[2]
  for(const [x,z,w,h] of footprints){
    const ox=(x-box[0])*scale,oy=(z-box[1])*scale
    const a=scale*w+.6,b=scale*h+.6
    for(let y=Math.max(0,Math.floor(oy-b*1.66));y<Math.min(N,oy+b*1.66);y++){
      for(let k=Math.max(0,Math.floor(ox-a*1.66));k<Math.min(N,ox+a*1.66);k++){
        const d=((k-ox)/a)**2+((y-oy)/b)**2
        const f=210*Math.exp(-d*.993)
        result[y*N+k]=Math.max(f,result[y*N+k])
      }
    }
  }
  return result
}

// Orthographic depth from the wind-driven rain direction, including the
// ground, sloped stones, and the cutouts between individual leaflets.
export function rainDepth(world,leaf){
 return bake({...world,shadowStart:0},leaf,0,[-.137,1,.055],[-rainSpan/2,-rainSpan/2,rainSpan])
}
