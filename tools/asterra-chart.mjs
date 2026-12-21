import {execFileSync} from 'node:child_process'
import {ground,clamp} from '../src/world.js'
import {coldness,asterraSites} from '../src/meridian.js'
const scale=1.5,W=960,H=705
for(const depth of [false,true]){
 const pixels=Buffer.alloc(W*H*3)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const x=i/scale-320,z=j/scale+290,y=ground(x,z),cold=coldness(x,z)
   const slope=ground(x-1.3,z-1.3)-y,light=clamp(.94+slope*.09,.62,1.42)
   let c=y<0?[7+33*clamp(1+y/20),38+115*clamp(1+y/18),64+96*clamp(1+y/18)]:depth?[113+y*.9,135+y*.7,132+y*.8]:[105-1.4*clamp(y,0,30),128+clamp(y,0,24),73-.35*y]
   if(y>=0)c=c.map((v,k)=>v+( [191,228,235][k]-v)*cold)
   const contour=depth&&Math.floor(y/2)!==Math.floor(ground(x+1/scale,z)/2)?25:0
   const noise=2.8*Math.sin(x*7.2+z*19.3)
   for(let k=0;k<3;k++)pixels[(j*W+i)*3+k]=clamp(c[k]*light+noise+contour,0,255)
 }
 const draw=[]
 for(const {pos:[x,,z]} of asterraSites.slice(1)){
   const a=(x+320)*scale,b=(z-290+14)*scale
   draw.push('-fill','#d8cfad','-stroke','#735f46','-strokewidth','1','-draw',`rectangle ${a-4},${b-4} ${a+4},${b+4}`)
 }
 const file=depth?'earth-depth-v24.webp':'earth-chart-v24.webp'
 const tile=execFileSync('convert',['-size',W+'x'+H,'-depth','8','rgb:-',...draw,'png:-'],{input:pixels,maxBuffer:8000000})
 execFileSync('convert',['-size','1620x1620','xc:#092b42', '(',depth?'public/depth-chart.webp':'public/cove-chart.webp','-resize','960x960!',')','-geometry','+330+0','-composite','png:-','-geometry','+330+915','-composite','-quality','88','public/'+file],{input:tile,maxBuffer:8000000})
 console.log(file)
}
