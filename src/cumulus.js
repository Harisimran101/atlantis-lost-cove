// A periodic 460.8 m × 460.8 m × 86.4 m cloud volume. Red stores liquid water density,
// green holds transmittance to the light source. The GL and CPU paths march the
// same volume from the current viewpoint, including for water reflections.
import {CloudLayers, CLOUD_SHAPE_TEXTURE_SIZE} from '@takram/three-clouds'
import {solar} from './atmosphere.js'
const n=256,levels=48,area=n*n
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>x*x*(3-2*x)
// Two overhead layers and a thin, high veil. CloudLayers keeps local weather
// profiles in metres, converted to our smaller periodic domain once per bake.
const layers=CloudLayers.DEFAULT.clone()
layers[0].set({altitude:0,height:81,densityScale:.246,shapeAmount:1.46,shapeAlteringBias:.14})
layers[1].set({altitude:10,height:69,densityScale:.215,shapeAmount:1.22,shapeAlteringBias:.29})
layers[2].set({altitude:68,height:18,densityScale:.034,shapeAmount:.52,shapeAlteringBias:.15})
let shape,largeScale
export function setCloudShape(data){
  const volume=new Uint8Array(data)
  if(volume.length!==CLOUD_SHAPE_TEXTURE_SIZE**3)throw Error('Invalid cloud shape volume')
  largeScale=volume
  shape=null
}
function profile(layer,y){
  const h=(y-layer.altitude)/layer.height
  if(h<=0||h>=1)return 0
  const d=layer.densityProfile
  return layer.densityScale*6.1*ease(clamp(h*10))*ease(clamp((1-h)*4.1))*
         (.78+(.5-h)*layer.shapeAlteringBias+d.constantTerm+.22*d.linearTerm*h)
}
function synthesize(){
 let seed=8703
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const field=new Float32Array(area*levels)
 // Interpolate octaves of periodic 3D turbulence. Fold the upper octaves to
 // carve rounded billows into larger, wind-stretched cells.
 for(let octave=0;octave<7;octave++){
   const size=[3,6,11,21,42,84,160][octave]
   const amp=[.63,.511,.538,.409,.325,.221,.158][octave]
   const pitch=size/n,height=Math.ceil(levels*pitch)+2
   const lattice=Float32Array.from({length:(size+1)*(size+1)*height},()=>random()*2-1)
   const stride=size+1,plane=stride*stride
   for(let k=0;k<height;k++){
     for(let j=0;j<size;j++)lattice[k*plane+j*stride+size]=lattice[k*plane+j*stride]
     lattice.copyWithin(k*plane+size*stride,k*plane,k*plane+stride)
   }
   const blends=Float32Array.from({length:n},(_,i)=>ease((i*pitch)%1))
   for(let k=0;k<levels;k++){
     const h=k*pitch+.41,off=Math.floor(h)*plane
     const z=ease(h%1)
     for(let j=0;j<n;j++){
       const b=off+Math.floor(j*pitch)*stride,y=blends[j]
       let idx=k*area+j*n
       for(let i=0;i<n;i++,idx++){
         const a=b+Math.floor(i*pitch),c=a+plane,x=blends[i]
         const d=lattice[a]*(1-x)+lattice[a+1]*x
         const e=lattice[c]*(1-x)+lattice[c+1]*x
         const f=lattice[a+stride]*(1-x)+lattice[a+stride+1]*x
         const g=lattice[c+stride]*(1-x)+lattice[c+stride+1]*x
         const sample=(d*(1-y)+f*y)*(1-z)+(e*(1-y)+g*y)*z
         field[idx]+=amp*(octave<2?sample:.32-Math.abs(sample))
       }
     }
   }
 }
 if(!largeScale)throw Error('Cloud shape has not loaded')
 // Tileable Perlin-Worley macro structure, offset independently for
 // cumulus towers, their lower deck and a sheared band of cirrus.
 for(let k=0;k<levels;k++){
   const level=k*1.8
   const lower=profile(layers[0],level),tower=profile(layers[1],level),veil=profile(layers[2],level)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const idx=i+j*256+k*area
     const u=(i>>1)+((j>>1)<<7),z=(k>>1)<<14
     // Smoothly reconstruct the 128³ shape rather than duplicating
     // voxels in the 256³ density buffer.
     const i1=((i>>1)+1)&127,j1=(((j>>1)+1)&127)<<7
     const ax=i1+(u&16256),ay=j1+(u&127),ab=i1+j1
     const dx=(i&1)*.5,dy=(j&1)*.5,dz=(k&1)*.5
     const slice=b=>((1-dx)*largeScale[b+u]+dx*largeScale[b+ax])*(1-dy)+
        ((1-dx)*largeScale[b+ay]+dx*largeScale[b+ab])*dy
     const macro=((1-dz)*slice(z)+dz*slice(z+16384))/255-.795
     const cell=largeScale[((i+56)&127)+(((j+14)&127)<<7)+(((k+39)&127)<<14)]/255-.795
     const wisps=largeScale[((i+k*2)&127)+(((j>>2)&127)<<7)+(k<<14)]/255-.799
     field[idx]=field[idx]*.87+lower*macro*layers[0].shapeAmount*1.24+
       tower*cell*layers[1].shapeAmount*1.18+veil*(1.23+wisps*6.9)
   }
 }
 return field
}
export function vapor(day=0,weather=1){
 shape??=synthesize()
 const volume=new Uint8Array(area*levels*2)
 const [x,y,z]=solar[day]
 const sx=x/y,sz=z/y,ix=Math.floor(sx),iz=Math.floor(sz)
 const u=sx-ix,v=sz-iz,travel=Math.hypot(1,sx,sz)
 let prev=new Float32Array(area),next=new Float32Array(area)
 // Top-down optical depth sweep along the solar vector. Broadening the beam
 // slightly between slices models the sky fill on partially sheltered lobes.
 for(let k=levels-1;k>=0;k--){
   const h=k/(levels-1)
   const profile=.173+.668*h*h+.43*Math.max(0,1-h*10)+.104*Math.sin(8*h)*h
   const threshold=profile+[.53,.089,-.505][weather]+(day===2&&weather===1?.104:0)
   const envelope=ease(clamp(h*11))*ease(clamp((1-h)*6))
   for(let j=0;j<n;j++){
     const row=((j+iz)&255)<<8,row1=(row+256)&65535
     for(let i=0;i<n;i++){
       const a=(i+ix)&255,b=(a+1)&255,cell=i+j*n
       const idx=cell+area*k
       const cap=shape[idx]+.063*shape[cell+area*Math.max(0,k-5)]
       const d=clamp((cap-threshold)*3.43+.203)*envelope
       const path=((1-u)*prev[row+a]+u*prev[row+b])*(1-v)+((1-u)*prev[row1+a]+u*prev[row1+b])*v
       const depth=(path+d*travel*.097)
       volume[2*idx]=Math.round(255*d)
       volume[2*idx+1]=Math.round(255/(1+depth*(1+.49*depth)))
       next[cell]=Math.min(22,path+d*travel*.194)
     }
   }
   ;[prev,next]=[next,prev]
 }
 return volume
}
