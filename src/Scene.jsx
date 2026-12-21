import {farSide} from './asterra.js'
import {getAsterra} from './asterraWorld.js'
import {modelURL} from './imported.js'
import {solarSweep} from './cameraFX.js'
import {actors,dynamicSize} from './expeditionActors.js'
import {getHollow} from './hollow.js'
import {getInner} from './underlands.js'
import {sunlight} from './meridian.js'
import {getMars,marsSun} from './mars'
import {geometryCache,skyCache,triangles} from './gpu'
import {governor,pixelRatio,report} from './performance'
import {requestLevels} from './lod'
import {mineral} from './mineral'
import React,{useMemo,useEffect,useRef,Suspense} from 'react'
import * as T from 'three'
import {Canvas,useFrame,useLoader,useThree} from '@react-three/fiber'
import {PerspectiveCamera} from '@react-three/drei/core/PerspectiveCamera.js'
import {useFBO} from '@react-three/drei/core/Fbo.js'
import {getWreck} from './wreck'
import {getWorld} from './world'
import {bake,N,pixels,contacts,rainDepth} from './shadow'
import {bathymetry,probes} from './lighting'
import {step} from './navigation'
import {windTexture} from './wind'
import {landVert,landFrag,seaVert,seaFrag,skyFrag,finishFrag} from './optics'
import {CloudShapeDetail} from '@takram/three-clouds'
import {vapor,setCloudShape} from './cumulus'
import {normalLayers,moonDisc} from './surface'
import Combustion from './Combustion'
import Spray from './Spray'


import {maps,breezes,solar,lightPattern,capture,waveScale} from './atmosphere'
const paths=maps.map(name=>name.endsWith('skins')?modelURL(name+'.webp'):'/'+name+'.webp')
const terrainPaths=paths.slice(0,7),skinPaths=paths.slice(7)
function layeredTexture(layers,size){
 const buffer=new Uint8Array(size*size*4*layers.length)
 layers.forEach((layer,i)=>buffer.set(layer,i*size*size*4))
 const atlas=new T.DataArrayTexture(buffer,size,size,layers.length)
 atlas.format=T.RGBAFormat
 atlas.colorSpace=T.NoColorSpace
 atlas.flipY=false
 atlas.magFilter=T.LinearFilter
 atlas.minFilter=T.LinearMipmapLinearFilter
 atlas.generateMipmaps=true
 atlas.anisotropy=4
 atlas.needsUpdate=true
 return atlas
}
function World({rig,id,ready}){
 const world=useMemo(getWorld,[])
 const diver=useMemo(()=>{
   const buffer=new T.InterleavedBuffer(new Float32Array(dynamicSize),9)
   buffer.setUsage(T.DynamicDrawUsage)
   const geometry=new T.BufferGeometry()
   for(const [key,n,k] of [['position',3,0],['uv',2,3],['albedo',3,5],['surface',1,8]])
     geometry.setAttribute(key,new T.InterleavedBufferAttribute(buffer,n,k))
   geometry.setDrawRange(0,0)
   const cast=actors()
   const shadow=new T.DataTexture(cast.pixels,512,256,T.RedFormat)
   shadow.magFilter=shadow.minFilter=T.LinearFilter
   shadow.needsUpdate=true
   return {geometry,buffer,cast,shadow}
 },[])
 useEffect(()=>()=>{diver.geometry.dispose();diver.shadow.dispose()},[diver])
 const meshes=useMemo(geometryCache,[])
 const sky=useMemo(skyCache,[])
 const control=useMemo(governor,[])
 const skyMat=useRef(),tier=useRef(0),previousMirror=useRef(''),mirrorTime=useRef(-10)
 const wreckFrame=useRef(''),lastFrame=useRef(''),pose=useRef(),stats=useRef({triangles:0,mirror:0})
 const setDpr=useThree(s=>s.setDpr)
 useEffect(()=>()=>{meshes.dispose();sky.dispose()},[meshes,sky])
 useEffect(()=>{if(!rig.cave)requestLevels(rig.inner?'inner':rig.mars?'mars':rig.deep)},[id,rig,rig.point])
 rig.solids=world.solids
 const tex=useLoader(T.TextureLoader,terrainPaths)
 const skinImages=useLoader(T.ImageLoader,skinPaths)
 const lightData=useLoader(T.FileLoader,'/irradiance.bin',loader=>loader.setResponseType('arraybuffer'))
 const shapeData=useLoader(T.FileLoader,'/cloud-shape.bin',loader=>loader.setResponseType('arraybuffer'))
 const erosion=useMemo(()=>new CloudShapeDetail(),[])
 useEffect(()=>()=>erosion.dispose(),[erosion])
 const hdr=useThree(s=>s.gl.extensions.has('EXT_color_buffer_float'))
 const composite=useFBO({type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false})
 const other=useMemo(()=>composite.clone(),[composite])
 useEffect(()=>()=>other.dispose(),[other])
 const sweep=useMemo(solarSweep,[]),swapped=useRef(false)
 const finish=useRef()
 const film=useMemo(()=>({spin:{value:new T.Vector3()},driftVec:{value:new T.Vector3()},oldSky:{value:null},wipe:{value:1},rawOnly:{value:false},budget:{value:0},imageMap:{value:composite.texture},sceneDepth:{value:null},seaPlane:{value:new T.Vector3()},sunUV:{value:new T.Vector3()},warm:{value:0},aperture:{value:0},focusMetres:{value:0},bloom:{value:.36},look:{value:1}}),[composite])
 const solidMesh=useRef(),explorer=useRef(),land=useRef(),post=useRef(),life=useRef(),last=useRef(-1)
 const w=useThree(s=>Math.ceil(s.size.width*s.viewport.dpr*1.18))
 const h=useThree(s=>Math.ceil(s.size.height*s.viewport.dpr*1.18))
 const fbo=useFBO(w,h,{type:T.UnsignedByteType,depthBuffer:true})
 const preset=rig.settings.quality
 const mirror=useFBO([384,576,768][preset],[256,384,512][preset],{type:T.UnsignedByteType})
 const flip=useMemo(()=>new T.Matrix4().makeScale(1,-1,1),[])
 const virtual=useMemo(()=>{
   const camera=new T.PerspectiveCamera()
   camera.matrixAutoUpdate=false
   camera.matrixWorldAutoUpdate=false
   return camera
 },[])
 const clock=useMemo(()=>({uniforms:{time:{value:0}},time:0}),[])
 const uniforms=useMemo(()=>{
   const [materials,leaves,karst,temple,detail,orbits]=tex
   const {day,weather}=rig.settings
   setCloudShape(shapeData)
   const vaporMap=new T.Data3DTexture(vapor(day,weather),256,256,48)
   vaporMap.format=T.RGFormat
   vaporMap.magFilter=vaporMap.minFilter=T.LinearFilter
   vaporMap.wrapS=vaporMap.wrapT=T.RepeatWrapping
   vaporMap.userData={day,weather};vaporMap.needsUpdate=true
   for(let texture of tex){
     texture.colorSpace=T.NoColorSpace;texture.flipY=false;texture.anisotropy=4;texture.needsUpdate=true
   }
   const net=new T.DataTexture(lightPattern(),512,512,T.RedFormat)
   net.wrapS=net.wrapT=karst.wrapS=karst.wrapT=T.RepeatWrapping
   net.magFilter=T.LinearFilter
   net.minFilter=T.LinearMipmapLinearFilter
   net.generateMipmaps=true;net.needsUpdate=true
   const contact=new T.DataTexture(contacts(world),N,N,T.RedFormat)
   contact.magFilter=contact.minFilter=T.LinearFilter
   contact.needsUpdate=true
   const raw=tex.slice(0,5).map(t=>pixels(t.image,1024,1024))
   const alpha=raw[1]
   const modelSkins=layeredTexture(skinImages.map(img=>pixels(img,2048,2048)),2048)
   const surfaceAtlases=layeredTexture([raw[0],raw[3],raw[4]],1024)
   const reliefMap=new T.DataArrayTexture(normalLayers(raw),512,512,16)
   reliefMap.format=T.RGFormat
   reliefMap.wrapS=reliefMap.wrapT=T.RepeatWrapping
   reliefMap.magFilter=T.LinearFilter
   reliefMap.minFilter=T.LinearMipmapLinearFilter
   reliefMap.generateMipmaps=true;reliefMap.needsUpdate=true
   const patinaMap=new T.DataTexture(mineral(),512,512,T.RGBAFormat)
   patinaMap.wrapS=patinaMap.wrapT=T.RepeatWrapping
   patinaMap.magFilter=T.LinearFilter;patinaMap.minFilter=T.LinearMipmapLinearFilter
   patinaMap.generateMipmaps=true;patinaMap.needsUpdate=true
   const moonMap=new T.DataTexture(moonDisc(),256,256,T.RedFormat)
   moonMap.magFilter=moonMap.minFilter=T.LinearFilter
   moonMap.needsUpdate=true
   const rainMap=new T.DataTexture(rainDepth(world,alpha),N,N,T.RedFormat,T.FloatType)
   rainMap.needsUpdate=true
   const shade=new T.DataTexture(bake(world,alpha,rig.settings.day),N,N,T.RedFormat,T.FloatType)
   shade.userData={day:rig.settings.day,alpha};shade.needsUpdate=true
   const bounceMap=new T.Data3DTexture(probes(lightData,day),120,120,32)
   bounceMap.format=T.RGBAFormat
   bounceMap.magFilter=bounceMap.minFilter=T.LinearFilter
   bounceMap.needsUpdate=true
   const depths=new T.DataTexture(bathymetry(),512,512,T.RedFormat)
   depths.magFilter=depths.minFilter=T.LinearFilter
   depths.needsUpdate=true
   const values={flashPoints:[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)],modelSkins,surfaceAtlases,rainRoof:rainMap,castCentre:new T.Vector4(),denStep:0,orbits,dust:1,budget:0,skyReady:false,skyBuffer:null,lamp:1,actorPos:new T.Vector4(),erosionMap:erosion.texture,patinaMap,rainfall:1,rainMap,moonMap,reliefMap,detail,depths,bounceMap,indirect:true,clarity:1,foamAmount:1,materials,leaves,vaporMap,cloudWind:1,skySteps:76,shade,net,contact,karst,temple,sunDir:new T.Vector3(),day:0,weather:1,t:0,strength:1,wind:windTexture(),mirrorPass:false,
     terrain:fbo.texture,depthMap:fbo.depthTexture,reflections:mirror.texture,
     cam:new T.Matrix4(),invPerspective:new T.Matrix4(),impact:new T.Vector3(0,0,-5)}
   return Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
 },[world,tex,skinImages,fbo,mirror,lightData,shapeData,erosion])
 clock.uniforms.reliefMap=uniforms.reliefMap
 clock.uniforms.day=uniforms.day
 useEffect(()=>()=>{uniforms.modelSkins.value.dispose();uniforms.surfaceAtlases.value.dispose();uniforms.patinaMap.value.dispose();uniforms.rainRoof.value.dispose();uniforms.moonMap.value.dispose();uniforms.reliefMap.value.dispose();uniforms.bounceMap.value.dispose();uniforms.depths.value.dispose();uniforms.vaporMap.value.dispose();uniforms.contact.value.dispose();uniforms.net.value.dispose();uniforms.wind.value.dispose();uniforms.shade.value.dispose()},[uniforms])
 useFrame(({camera,size,viewport},dt)=>{
   if(rig.flight?.still||rig.reading||document.hidden){clock.sleep=true;return}
   const q=rig.settings.quality
   tier.current=control(q,rig.settings.adaptive,dt,!!rig.flight||!!rig.takePhoto||rig.settings.paused)
   const dpr=pixelRatio(size.width,size.height,q,tier.current,devicePixelRatio)
   if(!(performance.now()<rig.lightingUntil)&&Math.abs(viewport.dpr-dpr)>.012)setDpr(dpr)
   pose.current=step(rig,dt,size.width,size.height)
   const [x,y,z,yaw,pitch,fov]=pose.current
   explorer.current.material=land.current
   const vertexCount=diver.cast.pose(diver.buffer.array,rig.actor,pose.current,rig.time,rig.settings.day,rig.hunt,rig.car,{...rig.settings,aspect:camera.aspect})
   if(diver.cast.changed)diver.shadow.needsUpdate=true
   diver.geometry.setDrawRange(0,vertexCount)
   if(vertexCount){
     diver.buffer.clearUpdateRanges()
     diver.buffer.addUpdateRange(0,vertexCount*9)
     diver.buffer.needsUpdate=true
   }
   camera.position.set(x,y,z)
   camera.rotation.set(pitch,-yaw,0,'YXZ')
   camera.fov=fov*180/Math.PI;camera.aspect=size.width/size.height
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   clock.time=rig.time;clock.sleep=rig.settings.polar||rig.cave||rig.deep||rig.mars||rig.inner||!rig.settings.animals||!!rig.flight?.still
   const {day}=rig.settings
   const weather=rig.cave||rig.mars||rig.inner?0:rig.settings.weather
   const direction=rig.inner?sunlight(x,y,z):rig.mars?marsSun[day]:solar[day]
   const shade=uniforms.shade.value
   const outer=!rig.mars&&!rig.inner&&!rig.deep&&!rig.cave&&farSide(z)
   if(!rig.cave&&!rig.mars&&!rig.inner&&!rig.deep)rig.solids=outer?getAsterra().solids:world.solids
   if(!rig.cave&&(shade.userData.day!==day||!!shade.userData.mars!==rig.mars||!!shade.userData.inner!==!!rig.inner||!!shade.userData.outer!==outer)){
     const current=rig.inner?getInner():rig.mars?getMars():outer?getAsterra():world
     if(!!shade.userData.mars!==rig.mars||!!shade.userData.inner!==!!rig.inner||!!shade.userData.outer!==outer){
       const contact=uniforms.contact.value
       contact.image.data=contacts(current);contact.needsUpdate=true
       shade.userData.mars=rig.mars;shade.userData.inner=rig.inner;shade.userData.outer=outer
     }
     uniforms.bounceMap.value.image.data=probes(lightData,day)
     uniforms.bounceMap.value.needsUpdate=true
     shade.image.data=bake(current,shade.userData.alpha,day,direction)
     shade.userData.day=day;shade.needsUpdate=true
   }
   const air=uniforms.vaporMap.value
   if(!rig.cave&&!rig.mars&&!rig.deep&&!rig.inner&&(air.userData.day!==day||air.userData.weather!==weather)){
     air.image.data=vapor(day,weather)
     air.userData={day,weather};air.needsUpdate=true
   }
   const budget=rig.takePhoto?0:rig.flight||q===0||tier.current>=2?2:q===2&&tier.current===0?0:1
   const count=[88,55,31][budget]
   const fx=finish.current.uniforms
   fx.budget.value=budget
   fx.sceneDepth.value=fbo.depthTexture
   fx.seaPlane.value.set(y,Math.sin(pitch),2*Math.cos(pitch)*Math.tan(fov/2))
   fx.aperture.value=rig.flight?0:rig.settings.dof
   fx.focusMetres.value=rig.settings.autoFocus?0:rig.settings.focus
   fx.warm.value=day===1?1:0
   // Directional light to camera space. Reject the back hemisphere and
   // let the depth buffer and cloud transmittance occlude the solar disc.
   const sun=fx.sunUV.value.fromArray(direction).transformDirection(camera.matrixWorldInverse)
   const d=-sun.z,tx=.5+.5*sun.x*camera.projectionMatrix.elements[0]/d,ty=.5+.5*sun.y*camera.projectionMatrix.elements[5]/d
   const visible=!rig.cave&&d>.12&&y>.05&&day!==2&&weather!==2&&tx>0&&tx<1&&ty>0&&ty<1
   sun.set(tx,ty,visible?rig.settings.flare:0)
   finish.current.uniforms.bloom.value=rig.settings.bloom
   finish.current.uniforms.look.value=rig.settings.look
   for(const mat of [land.current,post.current,skyMat.current]){
     let u=mat.uniforms;u.denStep.value=rig.hunt.giants[rig.hunt.index].hp?rig.hunt.step:999;u.orbits.value=tex[rig.cave?6:5];u.budget.value=budget;u.actorPos.value.set(...rig.pos,rig.actor?1:0);u.lamp.value=rig.settings.lamp??1;u.t.value=rig.time;u.strength.value=waveScale(rig.settings)
     u.dust.value=rig.settings.dust??1
     u.rainfall.value=rig.settings.polar?rig.settings.snow:rig.settings.rain
     u.indirect.value=rig.settings.gi
     u.clarity.value=rig.settings.clarity
     u.foamAmount.value=rig.settings.foam
     u.cloudWind.value=breezes[weather];u.skySteps.value=count
     u.sunDir.value.fromArray(direction).normalize()
     u.day.value=day;u.weather.value=weather
     u.cam.value.copy(camera.matrixWorld)
     u.invPerspective.value.copy(camera.projectionMatrixInverse)
     u.impact.value.fromArray(rig.impact)
   }
   if(!clock.sleep)life.current.traverse(o=>{if(o.material){o.material.uniforms.time.value=rig.time;o.material.uniforms.day.value=day}})
 },-1)
 useFrame(({camera,scene,gl})=>{
   if(rig.flight?.still||rig.reading||document.hidden||!pose.current)return
   const [x,y,z,yaw,pitch,fov]=pose.current
   const {day,weather,quality}=rig.settings
   if((rig.settings.paused||rig.cave&&!rig.third)&&!rig.flight&&!rig.takePhoto){
     const key=[id,rig.point,rig.hunt.armed,...pose.current,rig.actor?.phase,gl.domElement.width,gl.domElement.height,...Object.values(rig.settings)].join()
     if(key===lastFrame.current&&!rig.surfaceReady&&!(performance.now()<rig.lightingUntil))return
     lastFrame.current=key
   }else lastFrame.current=''
   land.current.uniforms.rainMap.value=rig.mars&&!rig.cave?diver.shadow:uniforms.rainRoof.value
   land.current.uniforms.castCentre.value.fromArray(diver.cast.center)
   if(erosion.needsRender)erosion.render(gl)
   const current=rig.cave?getHollow(rig.mars):rig.inner?getInner():rig.mars?getMars():rig.deep?getWreck():farSide(z)?getAsterra():world
   if(rig.inner)rig.innerSolids=current.solids
   if(rig.mars&&!rig.cave)rig.marsSolids=current.solids
   const q=rig.takePhoto?3:quality,pressure=rig.flight?2.1:1+tier.current*.2
   const u=post.current.uniforms
   u.skyReady.value=!rig.settings.polar&&!rig.cave&&!rig.mars&&!rig.deep&&!rig.inner&&u.budget.value>0&&day!==2
   gl.setClearColor(0,0)
   if(u.skyReady.value)u.skyBuffer.value=sky.update(gl,camera,scene,rig,quality===0||tier.current>=2)
   camera.layers.set(0)
   const key=[day,weather,q,Math.round(x*10),Math.round(y*18),Math.round(z*10),Math.round(yaw*110),Math.round(pitch*110),fov,camera.aspect].join()
   // Waves still perturb a reflection every frame. Its geometry only
   // changes after camera motion or a scheduled vegetation refresh.
   if(!rig.cave&&!rig.mars&&!rig.deep&&y>-.16&&(rig.takePhoto||previousMirror.current!==key||rig.time-mirrorTime.current>[.18,.105,.045][quality])){
     mirrorTime.current=rig.time;previousMirror.current=key
     virtual.projectionMatrix.copy(camera.projectionMatrix)
     virtual.matrixWorld.multiplyMatrices(flip,camera.matrixWorld)
     virtual.matrixWorldInverse.copy(virtual.matrixWorld).invert()
     land.current.uniforms.mirrorPass.value=true
     life.current.visible=false
     solidMesh.current.geometry=meshes.get(current,false,pose.current,camera.aspect,q,true,pressure)
     stats.current.mirror=triangles(solidMesh.current)
     gl.setRenderTarget(mirror);gl.render(scene,virtual)
   }else stats.current.mirror=0
   solidMesh.current.geometry=meshes.get(current,rig.mars?'mars':rig.deep,pose.current,camera.aspect,q,false,pressure)
   stats.current.triangles=triangles(solidMesh.current)+diver.geometry.drawRange.count/3
   land.current.uniforms.mirrorPass.value=false
   life.current.visible=!clock.sleep
   // Patina and hull geometry are static. Preserve their colour and depth
   // while the particles, dive lights and lens still composite every frame.
   const frozen=(rig.deep||rig.cave)&&!rig.third&&!rig.flight&&!rig.takePhoto
   const frame=frozen?[...pose.current,camera.aspect,fbo.width,fbo.height,q,rig.settings.lamp,tier.current,solidMesh.current.geometry.uuid].join():''
   if(!frame||frame!==wreckFrame.current){
     wreckFrame.current=frame
     camera.projectionMatrix.elements[0]/=1.18
     camera.projectionMatrix.elements[5]/=1.18
     gl.setRenderTarget(fbo);gl.render(scene,camera)
     camera.updateProjectionMatrix()
   }else stats.current.triangles=0
   const {phase,capture:freeze}=sweep(day,rig.point,rig.reduced||rig.flight||rig.takePhoto,performance.now())
   if(freeze)swapped.current=!swapped.current
   const target=swapped.current?other:composite
   const prev=swapped.current?composite:other
   if(target===other)other.setSize(composite.width,composite.height)
   gl.setRenderTarget(target);camera.layers.set(1)
   gl.render(scene,camera)
   const lens=finish.current.uniforms
   lens.imageMap.value=target.texture
   lens.oldSky.value=phase<1?prev.texture:target.texture
   lens.wipe.value=phase;lens.rawOnly.value=!rig.settings.post
   lens.spin.value.fromArray(rig.motion)
   lens.driftVec.value.fromArray(rig.motion,3)
   gl.setRenderTarget(null);camera.layers.set(2);gl.render(scene,camera)
   camera.layers.set(0)
   report(rig,gl.domElement.width,gl.domElement.height,stats.current,"WebGL")
   capture(gl.domElement,rig)
   if(rig.flight&&!rig.flight.out)rig.flight.ready=true
   rig.surfaceReady?.(rig.point)
   if(last.current!==id){last.current=id;ready(id)}
 },1)
 return <>
   <mesh ref={solidMesh} geometry={world.geometry} dispose={null} frustumCulled={false}>
    <shaderMaterial ref={land} uniforms={uniforms} vertexShader={landVert} fragmentShader={landFrag} side={T.DoubleSide}/>
   </mesh>
   <mesh geometry={diver.geometry} frustumCulled={false} ref={explorer} dispose={null}/>
   <group ref={life}></group>
   <mesh layers-mask={2} frustumCulled={false}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial ref={post} uniforms={uniforms} vertexShader={seaVert} fragmentShader={seaFrag} depthTest={false} depthWrite={false}/>
   </mesh>
   <Combustion rig={rig} fbo={fbo} pose={pose} lights={uniforms.flashPoints.value} tier={tier}/>
   <Spray rig={rig} depthMap={fbo.depthTexture} roof={uniforms.rainRoof.value.image.data}/>
   <mesh layers-mask={8} frustumCulled={false}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial ref={skyMat} uniforms={uniforms} vertexShader={seaVert} fragmentShader={skyFrag} depthTest={false} depthWrite={false}/>
   </mesh>
   <mesh layers-mask={4} frustumCulled={false}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial ref={finish} uniforms={film} vertexShader={seaVert} fragmentShader={finishFrag} depthTest={false} depthWrite={false}/>
   </mesh>
 </>
}
// Three logs shader failures but does not throw them into React's error
// boundary. Explicitly request the compatibility renderer instead of
// letting the water compositor produce a convincing but empty world.
function ContextWatch({onFailure}){
 const gl=useThree(s=>s.gl)
 useEffect(()=>{
   const lost=e=>{e.preventDefault();onFailure?.('WebGL context lost')}
   gl.domElement.addEventListener('webglcontextlost',lost)
   return ()=>gl.domElement.removeEventListener('webglcontextlost',lost)
 },[gl,onFailure])
 return null
}
export default function Scene(props){
 return <Canvas flat dpr={1} gl={{antialias:false,alpha:true,powerPreference:'high-performance'}} onCreated={({gl})=>{
   gl.debug.checkShaderErrors=true
   gl.debug.onShaderError=(context,program)=>{
     console.warn('WebGL shader failed; switching renderer',context.getProgramInfoLog(program))
     queueMicrotask(()=>props.onFailure?.('Graphics shader unavailable'))
   }
 }}>
   <ContextWatch onFailure={props.onFailure}/>
   <PerspectiveCamera makeDefault near={.07} far={360} fov={61}/>
   <Suspense fallback={null}><World {...props}/></Suspense>
 </Canvas>
}
