// Orthographic relief from the dive geometry. The overview and zoom
// mosaics share the same world-space origin and include actual debris.
import {execFileSync} from 'node:child_process'
import {getWreck} from '../src/wreck.js'
import {seabed,bed} from '../src/expedition.js'
const {vertices:v,terrainEnd}=getWreck()
const clamp=t=>Math.min(1,Math.max(0,t))
function survey(n,side,cx,cz,file,sonar){
 const scale=n/side,dx=cx-side/2,dz=cz-side/2
 const z=new Float32Array(n*n),m=new Uint8Array(n*n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)z[x+n*y]=bed(dx+x/scale,dz+y/scale)-seabed
 for(let i=terrainEnd*9;i<v.length;i+=27){
   const a=(v[i]-dx)*scale,b=(v[i+9]-dx)*scale,c=(v[i+18]-dx)*scale,l=(v[i+2]-dz)*scale,h=(v[i+11]-dz)*scale,r=(v[i+20]-dz)*scale
   const D=(h-r)*(a-c)+(c-b)*(l-r)
   if(Math.abs(D)<.001)continue
   const x0=Math.max(0,Math.floor(Math.min(a,b,c))),x1=Math.min(n-1,Math.ceil(Math.max(a,b,c)))
   const y0=Math.max(0,Math.floor(Math.min(l,h,r))),y1=Math.min(n-1,Math.ceil(Math.max(l,h,r)))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const u=((h-r)*(x-c)+(c-b)*(y-r))/D,w=((r-l)*(x-c)+(a-c)*(y-r))/D
     if(u<0||w<0||u+w>1)continue
     const p=x+n*y,H=u*v[i+1]+w*v[i+10]+(1-u-w)*v[i+19]-seabed
     if(H>z[p]){z[p]=H;m[p]=v[i+8]}
   }
 }
 const rgb=new Uint8ClampedArray(n*n*3)
 for(let i=0;i<z.length;i++){
   const y=z[i],q=m[i],x=dx+(i%n)/scale,w=dz+Math.floor(i/n)/scale
   const tex=.5*Math.sin(x*.051+w*.04)+.5*Math.sin(w*.086-x*.107)+.16*Math.sin(w*.45+x*.57)
   const relief=bed(x,w)-seabed
   let h=Math.imul(i,0x96f1b07b)
   h=Math.imul(h^(h>>>15),0x85ebca6b)
   const grain=(h>>>0)/4294967296-.5
   const slope=(bed(x+.8,w+.8)-seabed-relief)*25
   let c=[11+tex*3,46+tex*9,66+tex*14].map(t=>t+relief*6+slope)
   if(q)c=q===12?[208,196,167]:q===13?[200,155,94]:q===14?[151,130,103]:q===16?[46,63,61]:[139,120,99]
   const d=clamp((y+.85)/25)
   if(sonar)c=[6+86*d,41+177*Math.sqrt(d),68+138*Math.sqrt(d)]
   let light=.88+.26*clamp(y-z[i-1-n])-.29*clamp(z[i-1-n]-y)+.17*clamp(y-z[i+2])+.16*grain
   for(let j=1;j<=21;j+=2)if(z[i-(n+1)*j]>y+.4*j/scale){light*=.67+.012*j;break}
   if(sonar&&Math.floor(y)!==Math.floor(z[i+n]))light*=1.27
   for(let k=0;k<3;k++)rgb[3*i+k]=c[k]*light
 }
 execFileSync('convert',['-size',n+'x'+n,'-depth','8','rgb:-','-quality','93','public/'+file+'.webp'],{input:rgb})
}
survey(3072,1024,0,0,'wreck-chart',false)
survey(2048,1024,0,0,'sonar-chart',true)
for(let z of [-320,0,224,320])survey(1536,128,0,z,'wreck-'+z,false)
