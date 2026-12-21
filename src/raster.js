import {farSide} from './asterra.js'
import {getAsterra} from './asterraWorld.js'
import {plumeFrame,curlNoise,plumeCap,stride} from './plumes.js'
import {solarSweep} from './cameraFX.js'
import {occupied} from './habitats.js'
import {actors,dynamicSize,earthDynamicSize} from './expeditionActors.js'
import {getHollow} from './hollow.js'
import {getInner} from './underlands.js'
import {sunlight} from './meridian.js'
import {getMars,marsSun} from './mars.js'
import {visibility,levelsFor} from './lod.js'
import {getWreck} from './wreck.js'
import {suitFloats} from './diver.js'
import {mineral} from './mineral.js'
import {vapor} from './cumulus.js'
import {windTexture} from './wind.js'
import {normalLayers,moonDisc} from './surface.js'
import {bake,contacts,rainDepth} from './shadow.js'
import {getWorld} from './world.js'
import {solar,lightPattern,waveScale} from './atmosphere.js'
import {probes,bathymetry} from './lighting.js'
export async function prepare(bytes,textures,lightData){
 const {instance}=await WebAssembly.instantiate(bytes)
 const {ptr,render,water,memory,lighting,finish}=instance.exports
 const world=getWorld()
 if(world.vertices.length+earthDynamicSize>9*3400000)throw Error("Geometry capacity exceeded")
 new Float32Array(memory.buffer,ptr(0),world.vertices.length).set(world.vertices)
 const upload=(idx,a)=>new Uint8Array(memory.buffer,ptr(idx),a.length).set(a)
 if(textures[8])upload(24,textures[8]);if(textures[7])upload(23,textures[7]);upload(1,textures[0]);upload(2,textures[1]);upload(4,windTexture().image.data)
 upload(9,textures[2]);upload(10,textures[3]);upload(11,lightPattern());upload(12,contacts(world))
 upload(13,textures[4]);upload(15,bathymetry())
 const roof=rainDepth(world,textures[1])
 upload(19,mineral());if(textures[5])upload(21,textures[5])
 upload(16,normalLayers(textures));upload(17,moonDisc())
 new Float32Array(memory.buffer,ptr(18),roof.length).set(roof)
 const table=new Float32Array(memory.buffer,ptr(7),8192)
 for(let i=0;i<table.length;i++)table[i]=Math.sin(i*2*Math.PI/8192)
 const depth=new Float32Array(memory.buffer,ptr(8),1500000)
 let previous='',lastDay=-1,lastSky=-1,tree,select,reflect,lastReflection=''
 const sweep=solarSweep()
 const cast=actors()
 const timing={}
 const plumeData=new Float32Array(memory.buffer,instance.exports.plumeBuffer(),plumeCap*stride)
 const flash=new Float32Array(memory.buffer,instance.exports.flashBuffer(),8)
 new Uint8Array(memory.buffer,instance.exports.noiseBuffer(),65536).set(curlNoise())
 const stats={triangles:0,mirror:0}
 const lists=new Uint32Array(memory.buffer,ptr(20),6800000)
 let active=world,mesh=new Float32Array(memory.buffer,ptr(0)+4*world.vertices.length,earthDynamicSize)
 function draw(w,h,pose,t,settings,hit,actor=null){
   const [x,y,z,yaw,pitch,fov]=pose
   const inside=y>800,mars=y>350,inner=x>450
   const {day=0,gi=true,look=1,bloom=.38,post=true,clarity=1,foam=1}=settings
   const weather=inner||mars?0:settings.weather??1
   const next=inner?getInner():inside?getHollow(y>1300):mars?getMars():y< -3000?getWreck():farSide(z)?getAsterra():world
   const sun=inner?sunlight(x,y,z):mars?marsSun[day]:solar[day]
   instance.exports.climate(settings.dust??1)
   instance.exports.dive(settings.lamp??1,+(next!==active))
   if(active!==next){
     if(!!active.cave!==inside&&textures[6])upload(21,textures[inside?6:5])
     if(!inside&&(inner||active.inner||mars||active.mars||active.cave||next.outer||active.outer)){
       upload(12,contacts(mars||inner||next.outer?next:world))
       lastDay=-1
     }
     active=next
     new Float32Array(memory.buffer,ptr(0),active.vertices.length).set(active.vertices)
     mesh=new Float32Array(memory.buffer,ptr(0)+4*active.vertices.length,active.mars?dynamicSize:next===world||next.outer?earthDynamicSize:suitFloats)
     previous=''
   }
   const fx=sweep(day,settings.point??next,settings.reduce||settings.photo||settings.inFlight,performance.now())
   if(fx.capture)instance.exports.saveLight()
   const encounter=mars&&!inside&&(settings.hunt?.boss.active||settings.hunt?.missile||t<settings.hunt?.fxUntil||settings.hunt?.armed||occupied(x,z))
   const tier=settings.photo?2:settings.moving?0:settings.quality??1
   const lod=levelsFor(active,mars?'mars':y< -3000)
   if(lod!==tree){
     tree=lod;previous='';lastReflection=''
     select=tree&&visibility(tree,lists.subarray(0,3400000))
     reflect=tree&&visibility(tree,lists.subarray(3400000))
   }
   const idx=day*3+weather
   if(!mars&&idx!==lastSky){upload(3,vapor(day,weather));lastSky=idx}
   if(!inside&&day!==lastDay){
     const shadow=bake(mars||inner||active.outer?active:world,textures[1],day,sun)
     new Float32Array(memory.buffer,ptr(5),shadow.length).set(shadow)
     upload(14,probes(lightData,day));lastDay=day
   }
   const key=[w,h,tier,settings.quality,settings.photo,settings.hunt?.armed,settings.car?.x,settings.car?.z,settings.car?.heading,!!actor,day,weather,gi,inside?settings.lamp:0,settings.polar?settings.snow:weather===2?settings.rain:0,...pose.map(n=>n.toFixed(5))].join()
   lighting(day,weather,...sun,t,gi,settings.polar?settings.snow:settings.rain??1)
   if(previous!==key||actor||encounter||settings.car?.speed||(next===world||next.outer)&&settings.animals!==false||mars&&!inside&&settings.hunt?.allies?.length){
     const count=cast.pose(mesh,actor,pose,t,day,settings.hunt,settings.car,{...settings,aspect:w/h})
     if(cast.changed)upload(22,cast.pixels)
     instance.exports.denmarch(settings.hunt?.giants?.[settings.hunt.index]?.hp===0?999:settings.hunt?.step||0,cast.player,...cast.center)
     const q=settings.photo?3:settings.quality??1
     const pressure=!settings.moving?1:y< -3000?1.55:Math.max(1.55,Math.min(2.7,630/h))
     const mainCount=select?select(pose,w/h,q,false,1,pressure).count:-1
     const mirrorKey=[w,h,tier,idx,gi,Math.round(x*4),Math.round(y*8),Math.round(z*4),Math.round(yaw*45),Math.round(pitch*45),fov].join()
     const reuse=y>-.25&&tier!==2&&mirrorKey===lastReflection
     if(mars||y<=-.25){stats.mirror=0;lastReflection=''}
     if(!mars&&y>-.25&&!reuse){
       stats.mirror=reflect?reflect(pose,w/h,q,true,1.015,pressure).count/3:active.vertices.length/27
       lastReflection=mirrorKey
     }
     stats.triangles=mainCount<0?active.vertices.length/27:mainCount/3
     stats.triangles+=count/3
     instance.exports.selectMesh(mainCount,reflect?stats.mirror*3:-1,tier,+reuse)
     instance.exports.avatar(active.vertices.length/9,count,...(actor?.pos||[0,0,0]))
     render(w,h,active.vertices.length/9+count,x,y,z,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch),.5*h/Math.tan(fov/2))
     previous=key
   }
   const clouds=mars&&!inside?plumeFrame(plumeData,flash,settings.hunt,pose,t,w/h,tier===0,settings.reduce,timing):0
   water(t,waveScale(settings),hit[0],hit[1],t-hit[2],clarity,foam)
   if(clouds)instance.exports.plumes(clouds)
   if(post){
     instance.exports.lens(settings.dof??.24,settings.autoFocus===false?(settings.focus??10):0,settings.flare??.86)
     finish(look,bloom)
   }
   const b=settings.blur
   if(fx.phase<1||post&&b?.some(v=>v))instance.exports.shutter(fx.phase,...(b||[0,0,0,0,0,0]))
   return new Uint8ClampedArray(memory.buffer,ptr(6),w*h*4)
 }
 return {draw,depth,roof,stats}
}
