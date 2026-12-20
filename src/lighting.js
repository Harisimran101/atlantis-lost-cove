import {ground,clamp} from './world.js'

export function probes(buffer,day){
  const length=120*120*32*4
  return new Uint8Array(buffer,day*length,length)
}

// The wave, foam and navigation code use the same shore profile.
// Pack the depth range [0,3] metres with 50 cm horizontal spacing.
let chart
export function bathymetry(){
  if(chart)return chart
  chart=new Uint8Array(512*512)
  for(let i=0;i<chart.length;i++){
    const x=((i&511)+.5)/2-128,z=((i>>9)+.5)/2-128
    chart[i]=Math.round(255*clamp(-ground(x,z)/3))
  }
  return chart
}
