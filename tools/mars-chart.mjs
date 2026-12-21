// Orthographic height survey with relief, contour and geological views.
import {getMars} from '../src/mars.js'
import {execFileSync} from 'node:child_process'
import {chartSpan} from '../src/redFrontier.js'
const n=4096,side=chartSpan,scale=n/side,{vertices:v}=getMars()
const z=new Float32Array(n*n).fill(-200),m=new Uint8Array(n*n),shade=new Float32Array(n*n)
const rgb=new Uint8ClampedArray(n*n*3),topo=new Uint8ClampedArray(n*n*3)
const {min,max,sin,cos,floor}=Math,clamp=x=>min(1,max(0,x))
for(let i=0;i<v.length;i+=27){
 const a=v[i]*scale+n/2,b=v[i+9]*scale+n/2,c=v[i+18]*scale+n/2
 const l=v[i+2]*scale+n/2,h=v[i+11]*scale+n/2,r=v[i+20]*scale+n/2
 const d=(h-r)*(a-c)+(c-b)*(l-r)
 if(Math.abs(d)<.00001)continue
 const x0=max(0,floor(min(a,b,c))),x1=min(n-1,max(a,b,c)),y0=max(0,floor(min(l,h,r))),y1=min(n-1,max(l,h,r))
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=((h-r)*(x-c)+(c-b)*(y-r))/d,w=((r-l)*(x-c)+(a-c)*(y-r))/d
   if(u<-.00001||w<-.00001||u+w>1.00001)continue
   const p=x+n*y,t=u*v[i+1]+w*v[i+10]+(1-u-w)*v[i+19]-512
   if(t>z[p]){z[p]=t;m[p]=v[i+8];shade[p]=v[i+5]}
 }
}
const slope=new Uint8ClampedArray(n*n*3)
let seed=7878
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const p=y*n+x,h=z[p]
 seed=Math.imul(1664525,seed)+1013904223|0
 const dx=((z[p+5]??h)-(z[p-5]??h))*scale/10,dy=((z[p+5*n]??h)-(z[p-5*n]??h))*scale/10
 const slopeAngle=clamp(Math.atan(Math.sqrt(dx*dx+dy*dy))*4/Math.PI)
 const light=(.61+.65*dx+.46*dy)/Math.sqrt(1+dx*dx+dy*dy)
 let brightness=.51+clamp(.15+light*.74)+.065*seed/2147483648
 for(let k=4;k<198;k+=10)if(z[p+k-k*n]>h+k*.044){brightness*=.642;break}
 const env=sin(x*.044+sin(y*.074)+cos(y*.008))*.033+cos(.32*y+x*.16+.4*sin(.053*x))*.042
 const t=clamp((h+18)/64),line=floor(h)!==floor(z[p+n])||floor(h)!==floor(z[p+1])
 const dust=clamp(.45+sin(.018*x+.011*y)*.16+cos(.014*y-.006*x)*.11+.084*cos(h*3)-slopeAngle*.6)
 const color=m[p]===20?[169+dust*64,86+dust*91,61+dust*72]:m[p]===21?[97+65*shade[p],61+29*shade[p],51+17*shade[p]]:[240,209,157]
 const f=clamp(2*slopeAngle),g=clamp(2*slopeAngle-1)
 const grade=[35+208*f-29*g,104+87*f-139*g,113-33*f-40*g]
 const bands=[29+188*t,69+96*t,85+39*t]
 for(let j=0;j<3;j++){
   slope[p*3+j]=grade[j]*(brightness*.62+.38)+(line&&floor(h)%5===0?45:0)
   rgb[p*3+j]=color[j]*(brightness+env)*(.905+.19*t+.053*sin(h*6))
   topo[p*3+j]=bands[j]*brightness+(line?(floor(h)%5===0?99:47):0)
 }
}
for(const [name,arr] of [['mars',rgb],['elevation',topo],['slope',slope]])execFileSync('convert',['-size',n+'x'+n,'-depth','8','rgb:-','-quality','85','public/'+name+'-chart.webp'],{input:arr})
