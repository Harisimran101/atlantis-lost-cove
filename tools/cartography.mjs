// Offline orthographic survey of the actual triangle mesh, in metres.
// Run with node tools/cartography.mjs to regenerate after terrain edits.
import {execFileSync} from 'node:child_process'
import {coldness} from '../src/meridian.js'
import {getWorld,clamp} from '../src/world.js'
import {getInner} from '../src/underlands.js'
const inner=process.argv.includes('--inner')
const {vertices:v,shadowStart,terrainEnd}=inner?getInner():getWorld()
const origin=inner?800:0
const cutout=execFileSync("convert",["public/leaves.webp","-resize","1024x1024!","-alpha","extract","-depth","8","gray:-"],{maxBuffer:2100000})
// The legacy harbour has its own higher-resolution inset tiles.
const n=4608,scale=n/640
const tile=execFileSync('convert',['public/materials.webp','-resize','1024x1024!','-depth','8','gray:-'],{maxBuffer:2100000})
const count=n*n,z=new Float32Array(count).fill(-70),mat=new Uint8Array(count),shade=new Float32Array(count)
const rgb=new Uint8Array(count*3)
let seed=741
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const X=i=>(v[i]+320-origin)*scale,Y=i=>(v[i+2]+320)*scale
for(let i=0;i<v.length;i+=27){
 const a=X(i),b=X(i+9),c=X(i+18),l=Y(i),m=Y(i+9),r=Y(i+18)
 const d=(m-r)*(a-c)+(c-b)*(l-r)
 if(Math.abs(d)<.004)continue
 const left=Math.max(0,Math.floor(Math.min(a,b,c))),right=Math.min(n-1,Math.ceil(Math.max(a,b,c)))
 const top=Math.max(0,Math.floor(Math.min(l,m,r))),bottom=Math.min(n-1,Math.ceil(Math.max(l,m,r)))
 const layer=v[i+8],tone=(v[i+5]+v[i+6]+v[i+7])*.333
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const u=((m-r)*(x-c)+(c-b)*(y-r))/d,w=((r-l)*(x-c)+(a-c)*(y-r))/d
   if(u<0||w<0||u+w>1)continue
   if(layer===4||layer===5){
     const s=(u*v[i+3]+w*v[i+12]+(1-u-w)*v[i+21]+layer-4)*512
     const t=(u*v[i+4]+w*v[i+13]+(1-u-w)*v[i+22])*1024
     if(cutout[(s|0)+(t|0)*1024]<128)continue
   }
   const p=x+n*y,h=u*v[i+1]+w*v[i+10]+(1-u-w)*v[i+19]
   if(h>z[p]){mat[p]=i<terrainEnd*9?0:i<shadowStart*9?7:layer;z[p]=h;const U=u*v[i+3]+w*v[i+12]+(1-u-w)*v[i+21],V=u*v[i+4]+w*v[i+13]+(1-u-w)*v[i+22]
      const texel=tile[(((U-Math.floor(U))*506+3)|0)+(layer%2)*512+1024*((((V-Math.floor(V))*506+3)|0)+((layer%4)>>1)*512)]
      shade[p]=tone*(layer<4?(.59+texel*.003):1)}
 }
}
const depth=new Uint8Array((n/3)**2*3)
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const p=y*n+x,h=z[p],m=mat[p],u=x/scale-320,w=y/scale-320
 const cloud=.42*Math.sin(u*1.32+Math.cos(w*1.1))+.38*Math.cos(.56*w-u*.23)+.2*Math.sin(w*1.28+u*.97)
 let color,light=1
 if(!(y%3||x%3)){
   const deep=clamp(-h/(inner?10:48)),slope=clamp(.5+.95*(h-z[p-n*3-3]))
   const band=Math.floor(h)!==Math.floor(z[p+n*3+3])
   const ink=h>=0?[113,132,132]:mix([68,209,197],[5,20,52],Math.sqrt(deep))
   const offset=(y/3*n/3+x/3)*3
   for(let i=0;i<3;i++)depth[offset+i]=Math.min(255,ink[i]*(.58+.82*slope)+(band?44:0)+(h>=0?Math.min(h,9)*6:0))
 }
 const plant=m>=3&&m<=5
 const stone=m===1||m>=8
 if(!m&&h<0){
   const t=clamp((h+10)/9.9)
   color=mix([5,33,50],[32,165,162],t*t)
   light*=.87+.13*shade[p]+.04*Math.sin(4*w+cloud+Math.sin(2*u-w))+.022*Math.cos(10*u+5*w+2*cloud)
   const rip=Math.abs(Math.sin(u*5.2+w*2+cloud*2)+Math.sin(w*7-u*1.7+cloud))
   light+=.107*clamp(1-rip*5)*t
   const channel=Math.min(1,Math.abs(h+.14*cloud+8.45))
   light+=.055*Math.cos(.86*u-.15*w+cloud)-.105*(1-channel)
   if(h<-1&&h>-12&&Math.floor((h+.04*cloud)*2.25)!==Math.floor((Math.max(z[p+1],z[p+n])+.04*cloud)*2.25))light+=.083
   color=mix(color,[106,219,192],clamp(1+h/.54))
   light+=.043*cloud
   if(h>-.12)color=[177,234,217]
   else if(h>-11&&Math.floor(h*1.25)!==Math.floor(Math.min(z[p+1],z[p+n])*1.25))color=color.map(v=>v+13)
 }else{
   const rise=(z[p-2]+z[p-n*2]-h*2)*.53
   light=.92+.067*cloud-.26*clamp(rise)+.26*clamp(-rise)
   if(plant||m===7){
     color=plant?[57,126,65]:[41,87,79]
     light*=.52+.61*clamp(shade[p])+.14*Math.sin(h*2)+.24*(rand()-.5)
   }else if(stone){
     color=m===9?[255,207,128]:[224,220,186]
     light*=.74+.31*shade[p]
     if(u>-5.6&&u<8.6&&w>-40.5&&w<-27.6&&h>-2.1){
       // Roof tiles, ridge and eaves of the sanctuary.
       const k=Math.abs(u-1.5)
       const lines=(Math.floor(k*scale)%22<2||Math.abs(Math.floor(w*scale))%17<2)
       color=k<.254?[252,202,117]:k>6.49||w<-40.1||w>-28?[219,186,131]:[142,158,136]
       light*=(lines?.79:1.05)*(u>1.5?.81:1)
     }
   }else if(m===2)color=[102,119,116]
   else if(m===6)color=[93,152,119]
   else color=mix([249,224,169],[105,138,69],clamp((h-.5)*1.05)).map(k=>k*(.6+.46*shade[p]))
   if(h<-.04)color=mix(color,[10,47,64],.24+clamp(-h/16))
   if(h-z[p+1]>.51||h-z[p+n]>.51)light*=1.3
   else if(z[p-2]-h>.35||z[p-2*n]-h>.35)light*=.69
 }
 if(!inner&&h>0)color=mix(color,mix([94,149,170],[222,248,255],clamp(h*.21+.22)),coldness(u,w))
 if(inner&&h>0)color=m===18?[255,207,89]:stone?[231,193,135]:mix([39,82,93],[100,169,137],clamp(h/18))
 let shadow=0
 for(let k=2;k<=124;k+=6)if(z[p-k-k*n]>h+k/scale*.86+.13){shadow=.37-.0017*k;break}
 light*=1-shadow
 light+=.087*(rand()-.5)
 for(let j=0;j<3;j++)rgb[p*3+j]=Math.min(255,Math.max(0,color[j]*light))
}
const save=(px,arr,name,q=89)=>execFileSync('convert',['-size',px+'x'+px,'-depth','8','rgb:-','-quality',String(q),'public/'+name+'.webp'],{input:arr})
save(n/3,depth,inner?'inner-depth-chart':'depth-chart',91)
execFileSync('convert',['-size',n+'x'+n,'-depth','8','rgb:-','-resize','2880x2880','-quality','88',inner?'public/inner-chart.webp':'public/cove-chart.webp'],{input:rgb})
