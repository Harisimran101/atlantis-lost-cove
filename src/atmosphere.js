// The lighting, specular highlights and shadow map use the same directions.
export const skies=['Daylight','Sunset','Moonlight']
export const weather=['Clear','Clouds','Rain']
export const solar=[[-.116,.362,-1],[-.027,.142,-1],[-.062,.334,-1]]
export const maps=['materials','leaves','karst','temple','detail','orbits','pigment','skins','expedition-skins']
export const breezes=[.48,1.28,3.72]
export function waveScale(s){return s.water*(s.weather===2?1+.54*(s.rain??1):s.weather===0?.72:1)}
export function capture(canvas,rig){
  if(!rig.takePhoto)return
  const done=rig.takePhoto
  rig.takePhoto=null
  const photo=document.createElement('canvas')
  photo.width=canvas.width;photo.height=canvas.height
  const ctx=photo.getContext('2d')
  ctx.filter='brightness('+rig.settings.light+'%)'
  ctx.drawImage(canvas,0,0)
  if(rig.mist&&!rig.mist.hidden)ctx.drawImage(rig.mist,0,0,photo.width,photo.height)
  photo.toBlob(blob=>{
    if(!blob){done(false);return}
    const link=document.createElement('a')
    link.download='Atlantis-'+skies[rig.settings.day]+'-'+Date.now()+'.png'
    link.href=URL.createObjectURL(blob)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),4000)
    done(true)
  },'image/png')
}
// Wrap a jittered grid of Voronoi ridge intensities onto a caustics texture.
// Nested frequencies keep the projected light network irregular at every scale.
export function lightPattern(){
 const n=512, result=new Uint8Array(n*n)
 const nodes=[]
 for(let i=0;i<144;i++)nodes.push([.5+.41*Math.sin(i*45.27),.5+.41*Math.cos(i*71.356)])
 for(let i=0;i<result.length;i++){
   const u=i%n/n,v=Math.floor(i/n)/n
   let x=u*12+.21*Math.sin(6.283*(v*4+u*2))+.083*Math.cos(6.283*(u*7+v*10))
   let y=v*12+.26*Math.sin(6.283*(u*4-v*2))+.062*Math.cos(6.283*(u*10-v*8))
   const ix=Math.floor(x),iy=Math.floor(y)
   let a=10,b=10
   for(let j=iy-1;j<=iy+1;j++)for(let k=ix-1;k<=ix+1;k++){
     let p=nodes[(k+12)%12+12*((j+12)%12)]
     const d=(k+p[0]-x)**2+(j+p[1]-y)**2
     if(d<a){b=a;a=d}else if(d<b)b=d
   }
   let r=Math.sqrt(b)-Math.sqrt(a)
   result[i]=Math.min(255,Math.round(182*Math.exp(-r*31)+68*Math.exp(-r*7)))
 }
 return result
}
