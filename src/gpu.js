import * as T from 'three'
import {levelsFor,requestLevels,visibility} from './lod.js'

// A single dynamic element buffer per pass, sharing the static vertex VBO.
// Unlike a mesh per tile, this doesn't inflate draw calls for the visible set.
function batch(world,tree){
 const geometry=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(world.geometry.attributes))geometry.setAttribute(name,attr)
 const index=new T.BufferAttribute(new Uint32Array(tree.count),1).setUsage(T.DynamicDrawUsage)
 geometry.setIndex(index)
 return {geometry,select:visibility(tree,index.array)}
}
export function geometryCache(){
 const batches=new Map()
 return {
   get(world,deep,pose,aspect,quality,reflection,pressure){
     if(!world.cave)requestLevels(world.inner?'inner':deep)
     const tree=levelsFor(world,deep)
     if(!tree)return world.geometry
     const key=world.outer?(reflection?'asterra-reflection':'asterra'):world.inner?(reflection?'inner-reflection':'inner'):world.cave?world.variant:deep==='mars'?'mars':deep?'deep':reflection?'reflection':'world'
     if(!batches.has(key))batches.set(key,batch(world,tree))
     const {geometry,select}=batches.get(key)
     const info=select(pose,aspect,quality,reflection,reflection?1:1.18,pressure)
     if(info.dirty){
       geometry.setDrawRange(0,info.count)
       geometry.index.clearUpdateRanges()
       if(info.count){
         geometry.index.addUpdateRange(0,info.count)
         geometry.index.needsUpdate=true
       }
     }
     return geometry
   },
   dispose(){for(const {geometry} of batches.values())geometry.dispose();batches.clear()}
 }
}
export function triangles(mesh){
 const geometry=mesh.geometry
 return (geometry.index?geometry.drawRange.count:geometry.attributes.position.count)/3
}

// Shade a rolling band of the actual cloud volume each frame. Scene rays,
// refractions and wave reflections reuse the same lighting field. The cache
// is world-oriented so dragging the camera doesn't invalidate the sky.
export function skyCache(){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.UnsignedByteType})
 target.texture.wrapS=T.RepeatWrapping
 target.texture.generateMipmaps=false
 let weatherKey='',y0=0,prev=-1,oldX=Infinity,oldY=Infinity,oldZ=Infinity
 return {
   update(gl,camera,scene,rig,fast){
     const {day,weather}=rig.settings
     const key=day*3+weather,now=rig.time
     const {x,y,z}=camera.position
     const width=fast?1152:1792,height=width/4
     const reset=key!==weatherKey||target.width!==width||Math.abs(oldX-x)+Math.abs(oldY-y)+Math.abs(oldZ-z)>8
     if(!reset&&now===prev)return target.texture
     if(reset){
       target.setSize(width,height)
       y0=0;weatherKey=key
     }
     const rows=reset?height:Math.min(height-y0,fast?32:56)
     target.scissorTest=!reset
     target.scissor.set(0,y0,width,rows)
     camera.layers.set(3)
     gl.setRenderTarget(target)
     gl.render(scene,camera)
     y0=(y0+rows)%height
     prev=now;oldX=x;oldY=y;oldZ=z
     return target.texture
   },
   dispose(){target.dispose()}
 }
}
