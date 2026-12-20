// Tangent-space normal layers. Derive texel slopes from the actual material
// tiles, then add independent micron-scale relief for the organic surfaces.
// RG holds signed XY, the third component is reconstructed when sampling.
const size=512,area=size*size
const {min,max,cos,sin,PI,sqrt,floor}=Math
const saturate=x=>min(1,max(0,x))
const frac=x=>x-floor(x)
function prng(){
 let seed=2933971
 return ()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
}
export function normalLayers(textures){
 const out=new Uint8Array(16*area*2),h=new Float32Array(area),rand=prng()
 const strength=[3.3,2.65,2.54,1.45,1.13,1.35,1.79,2.86,2.1,1.79,2.13,2.25,1.5,1,1,1.64]
 for(let m=0;m<16;m++){
   const map=textures[m<4?0:m<6?1:m===7?2:m===6?4:3]
   const tile=m===6?2:m>=8?m-7:m,leaf=m===4||m===5
   if(m===13||m===14){
     // A surface tension cap and thin contact line. Larger drops leave a
     // meandering wet trace. Repetition is seamless along both axes.
     h.fill(0)
     for(let j=0;j<(m===13?610:41);j++){
       const x=rand()*size,y=rand()*size,r=m===13?1.3+rand()**3*6:3+rand()*5
       const long=m===14,stretch=long?1.14+rand()*.62:1+rand()*.3
       const tail=long?20+rand()*129:0
       for(let b=-Math.ceil(stretch*r+tail);b<stretch*r+1;b++){
         const sx=x+(long?sin(b*.104)*.76+sin(b*.036)*1.52:0)
         const end=max(0,min(1,1+b/(tail+1)))
         const w=r*(.093+.224*end)
         for(let a=-Math.ceil(r);a<=r;a++){
           let i=((floor(sx)+a)&511)+(((floor(y)+b)&511)<<9)
           const cap=1-(a*a+b*b/(stretch*stretch))/(r*r)
           h[i]=max(h[i],cap>0?sqrt(cap)*r*.58:0,long&&b<0?.29*end*max(0,w-Math.abs(a)):0)
         }
       }
     }
   }else for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const u=(i+.5)/size,v=(j+.5)/size
     let relief
     if(m===11){
       // Scalloped, overlapping scales with a raised outer rim.
       let y=frac(v*28),x=frac(u*42+(floor(v*28)%2)*.5)-.5
       relief=.53*frac(y+.66*x*x)+.07*rand()
     }else if(m===12){
       const f=frac((u+.085*sin(6.283*v))*27)
       relief=.4*f+.082*cos((v*51+f*4)*6.283)+rand()*.045
     }else if(m===15){
       const a=sin(6.283*(5*u+9*v)),b=sin(6.283*(11*u-3*v))
       relief=.33*sin(6.283*(23*v+7*u)+a)+.19*cos(6.283*(17*u-9*v)+b)
     }else{
       const k=leaf?((m-4)*512+i+j*2048):m===7?2*i+2048*j:((tile&1)*512+i+1024*((tile>>1)*512+j))
       const at=k*4
       relief=(.31*map[at]+.57*map[at+1]+.12*map[at+2])/255
       if(leaf)relief+=.14*cos(2*PI*(v*45+9*Math.abs(u-.5)))+.29*Math.exp(-Math.abs(u-.5)*130)
       if(m===6)relief+=.045*sin(i*.728+sin(j*.13))
       relief+=(rand()-.5)*(m===0?.115:m<4?.064:.031)
     }
     h[i+j*size]=relief
   }
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const k=j*size+i,a=((j+1)&511)*size+i,b=((j-1)&511)*size+i
     const x=(h[j*size+((i+1)&511)]-h[j*size+((i-1)&511)])*strength[m]
     const y=(h[a]-h[b])*strength[m]
     const scale=-127/sqrt(1+x*x+y*y),idx=(area*m+k)*2
     out[idx]=Math.round(128+x*scale);out[idx+1]=Math.round(128+y*scale)
   }
 }
 return out
}

// Orthographic view of a rugged, nearly full moon. A spherical light falloff,
// dark basalt plains and overlapping crater rims remain visible at high zoom.
export function moonDisc(){
 const n=256,rand=prng(),out=new Uint8Array(n*n)
 const relief=new Float32Array(n*n)
 for(let j=0;j<460;j++){
   const x=rand()*256,y=rand()*256,r=1+rand()**4*17
   for(let b=max(0,floor(y-1.3*r));b<min(256,y+1.3*r);b++)
     for(let a=max(0,floor(x-1.3*r));a<min(256,x+1.3*r);a++){
       const f=((a-x)**2+(b-y)**2)/(r*r)
       relief[a+b*n]+= .13*Math.exp(-((f-.88)**2)*30)-.12*max(0,1-f)+.126*(a-x)/r*Math.exp(-f*1.94)
     }
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i+.5)/128-1,y=(j+.5)/128-1,z=sqrt(max(0,1-x*x-y*y)),k=i+n*j
   const f=sin(6*x+sin(8*y))+sin(9*y+cos(7*x))+.48*cos(17*x-12*y)+.35*sin(31*y-21*x)
   const mare=.24*saturate(.69*f+.37)*saturate(.81+y)
   out[k]=Math.round(255*saturate((.98+relief[k]-mare+(rand()-.5)*.079)*(.56+.52*sqrt(max(0,z*.96-x*.33+y*.085)))))
 }
 return out
}
