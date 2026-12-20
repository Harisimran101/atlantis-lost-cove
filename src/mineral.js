// Repeatable wet/dry surface field. RG is a tangent-space slope pair,
// B hides light in pits and fissures, A describes the rough mineral matrix.
export function mineral(){
  const n=512, count=n*n, out=new Uint8Array(4*count)
  const bed=new Float32Array(count),pit=new Float32Array(count)
  let seed=7824
  function rand(){return ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
  function addOctave(cells,gain){
    const k=cells-1, step=cells/n
    const values=Float32Array.from({length:cells*cells},()=>rand()-.5)
    for(let y=0;y<n;y++){
      const j=Math.floor(y*step),a=j*cells,b=((j+1)&k)*cells
      let v=y*step-j;v=v*v*(3-2*v)
      for(let x=0;x<n;x++){
        const i=Math.floor(x*step),l=(i+1)&k
        let u=x*step-i;u=u*u*(3-2*u)
        bed[x+n*y]+=gain*(((1-u)*values[a+i]+u*values[a+l])*(1-v)+((1-u)*values[b+i]+u*values[b+l])*v)
      }
    }
  }
  for(let i=2;i<=9;i++)addOctave(1<<i,.72*.739**(i-2))
  const point=(x,y)=>(Math.floor(y)&511)*512+(Math.floor(x)&511)
  const sat=x=>Math.max(0,Math.min(1,x))
  function carve(x,y,r,amount){
    const l=Math.ceil(r)
    for(let j=-l;j<=l;j++)for(let i=-l;i<=l;i++){
      const u=Math.floor(x)+i,v=Math.floor(y)+j
      const f=sat(1-((u-x)**2+(v-y)**2)/(r*r))
      const index=point(u,v)
      pit[index]=Math.max(pit[index],f*amount)
    }
  }
  function split(x,y,a,length,r,branch){
    let heading=a
    for(let j=0;j<length;j++){
      if(!(j%7))heading=a+(rand()-.5)*1.46
      x+=Math.cos(heading)+.57*(rand()-.5)
      y+=Math.sin(heading)+.57*(rand()-.5)
      const w=Math.sin(Math.PI*j/length)
      carve(x,y,1.13+w*r*(.41+rand()),.23+.57*w)
      if(branch&&rand()<.027)split(x,y,a+(rand()<.5?1:-1)*1.216,length*(.116+.27*rand()),r*.39,false)
    }
  }
  for(let i=0;i<9;i++)split(rand()*512,rand()*512,rand()*6.283,65+rand()*136,rand()*1.61,true)
  for(let i=0;i<1900;i++){
    const x=rand()*n,y=rand()*n
    carve(x,y,.6+rand()**5*3.67,.19+rand()*.36)
  }
  for(let i=0;i<count;i++)bed[i]-=pit[i]*.62
  for(let i=0;i<count;i++){
    const x=i%512,y=i>>9
    const dx=bed[point(x-1,y)]-bed[point(x+1,y)],dy=bed[point(x,y-1)]-bed[point(x,y+1)]
    const w=255/Math.sqrt(1+4*(dx*dx+dy*dy))
    out[4*i]=Math.round(128+dx*w);out[4*i+1]=Math.round(128+dy*w)
    out[4*i+2]=255*sat(pit[i]+.26*sat(-bed[i]*2.2))
    out[4*i+3]=255*sat(.55+bed[i]*1.38)
  }
  return out
}
