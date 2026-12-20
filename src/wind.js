import * as T from 'three'

// A periodic, directional short-wave spectrum. The gradient texture is filtered
// with mip levels, preventing the distant glints from boiling at the horizon.
export function windTexture(){
  const size=256, tau=Math.PI*2
  const a=new Float32Array(size*size*2),lut=Float32Array.from({length:size},(_,i)=>Math.sin(tau*i/size))
  let seed=4501
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<64;i++){
    const angle=rand()*Math.PI
    const k=3+rand()**2*29,n=Math.round(k*Math.cos(angle)),m=Math.round(k*Math.sin(angle)*1.42)
    const phi=Math.floor(rand()*size), weight=.162/k
    for(let j=0;j<size;j++)for(let x=0;x<size;x++){
      const v=weight*lut[(n*x+m*j+phi)&255],idx=(j*size+x)*2
      a[idx]+=n*v
      a[idx+1]+=m*v
    }
  }
  const pixels=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    pixels[i*4]=128+Math.tanh(a[i*2]*.79)*127
    pixels[i*4+1]=128+Math.tanh(a[i*2+1]*.72)*127
    pixels[i*4+2]=128+Math.tanh(a[i*2+1]*.24+a[i*2]*.79)*127
    pixels[i*4+3]=255
  }
  const t=new T.DataTexture(pixels,size,size)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.needsUpdate=true
  return t
}
