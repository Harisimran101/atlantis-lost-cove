// Cylindrical geography with seamless longitude and polar ice caps.
import {execFileSync} from 'node:child_process'
const {max,min,sin,cos,abs,floor,PI}=Math
const n=1024,h=n/2,out=new Uint8ClampedArray(n*n*3)
const saturate=x=>min(1,max(0,x))
const fade=x=>x*x*(3-2*x)
function rand(x,y){
 let v=Math.imul(x,228017)+Math.imul(y,108731)
 v=Math.imul(v^v>>>15,2246822519)
 return ((v^v>>>13)>>>0)/2147483648-1
}
function noise(x,y,f){
 const i=floor(x*f),j=floor(y*f),a=fade(x*f-i),b=fade(y*f-j),u=(i+f*3)%f,w=(u+1)%f
 return (1-b)*(rand(u,j)*(1-a)+rand(w,j)*a)+b*(rand(u,j+1)*(1-a)+rand(w,j+1)*a)
}
function ridges(x,y,k){
 let t=0,w=.61
 for(let i=0;i<7;i++){t+=w*noise(x,y,k<<i);w*=.58}
 return t
}
for(let i=0;i<n;i++)for(let j=0;j<n;j++){
 const x=j/n,y=i%h/h,p=(i*n+j)*3
 const b=ridges(x,y*.56,9),a=ridges(x+.083*b,y*.59+.032*b,5)
 const c=ridges(x+.122*a,y*.51-.046*b,17),crack=1-saturate(abs(c+.39*a-.17)*5)
 const ridge=saturate(.24+1.4*c+.53*a),ice=fade(saturate((abs(y-.5)+.016*c-.417)*24))
 let col
 if(i<h){
    const basalt=saturate(.37+1.6*a-.26*crack+.58*b)
    col=[209-72*basalt+42*c,116-52*basalt+39*c,66-23*basalt+27*c]
    const valley=1-saturate(abs((y-.507)*11+.34*b+.05*c)*27)
    col=col.map(v=>v*(1+.098*c+.071*b-.39*valley*ridge))
 }else{
    const w=ridges(x+.05*c+.27,y*.8+.03*a,6)
    const cloud=saturate((ridges(x+.18*w+.03*b,y+.061*w,13)-.117)*2.64)
    const beach=saturate(1-abs(a-.081)*28)
    col=a>.081?[61+79*ridge+33*beach,88+44*ridge+28*beach,58+28*c]:[13,52+71*beach+18*c,112+35*beach+19*c]
    col=col.map(v=>v+(238-v)*cloud*.94)
 }
 for(let k=0;k<3;k++)out[p+k]=col[k]*(1-ice)+223*ice
}
execFileSync('convert',['-size','1024x1024','-depth','8','rgb:-','-quality','96','public/orbits.webp'],{input:out})
