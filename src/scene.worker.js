import {loadSkins} from './imported.js'
import {getInner} from './underlands.js'
import {getMars} from './mars.js'
// Keep the UI and rain responsive while the software renderer draws.
import {setCloudShape} from './cumulus.js'
import {getWorld} from './world.js'
import {prepare} from './raster.js'
import {requestLevels} from './lod.js'
let renderer,hadMars=false,hadInner=false
self.onmessage=async({data})=>{
  if(data.wasm){
    requestLevels(data.deep)
    await loadSkins(name=>{const buffer=data.modelBuffers?.[name];if(!buffer)throw Error("Model unavailable: "+name);return buffer})
    setCloudShape(data.shape)
    renderer=await prepare(data.wasm,data.maps,data.light)
    const roof=renderer.roof
    self.postMessage({solids:getWorld().solids,roof},[roof.buffer])
    return
  }
  const {w,h,pose,time,settings,hit,actor}=data
  if(pose[1]<800)requestLevels(pose[0]>450?'inner':pose[1]>350?'mars':pose[1]<-3000)
  // The previous depth map is still needed to animate suspended particles.
  // The main thread returns the one before it and the last colour buffer.
  const pixels=data.pixels?.length===4*w*h?data.pixels:new Uint8ClampedArray(4*w*h)
  const depth=data.depth?.length===w*h?data.depth:new Float32Array(w*h)
  pixels.set(renderer.draw(w,h,pose,time,settings,hit,actor))
  depth.set(renderer.depth.subarray(0,w*h))
  const innerSolids=!hadInner&&pose[0]>450?getInner().solids:null
  if(innerSolids)hadInner=true
  const marsSolids=!hadMars&&pose[1]>350&&pose[1]<800?getMars().solids:null
  if(marsSolids)hadMars=true
  self.postMessage({pixels,depth,marsSolids,innerSolids,stats:renderer.stats},[pixels.buffer,depth.buffer])
}
