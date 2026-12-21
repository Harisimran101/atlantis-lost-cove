import React,{useMemo,useEffect,useRef} from 'react'
import * as T from 'three'
import {useFrame} from '@react-three/fiber'
import {curlNoise,plumeCap,plumeFrame,stride} from './plumes.js'

export const flashVert=`
 attribute vec4 placement,rotationDepth,plume;
 uniform float aspect;
 varying vec2 at,screen,rangeFade;
 varying vec4 effect;
 void main(){
   vec2 q=position.xy*2.,v=q*placement.zw;
   vec2 axis=rotationDepth.xy;
   vec2 uvp=placement.xy+v.x*axis+v.y*vec2(-axis.y,axis.x);
   screen=.5+uvp/vec2(aspect,1.);
   gl_Position=vec4(screen*2.-1.,0.,1.);
   at=q;effect=plume;rangeFade=rotationDepth.zw;
 }`
export const flashFrag=`
 uniform sampler2D depthMap,cloud,source;
 uniform float night;
 varying vec2 at,screen,rangeFade;
 varying vec4 effect;
 void main(){
   float r2=dot(at,at);
   if(r2>1.)discard;
   vec2 screenUV=.5+(screen-.5)/1.18;
   float z=texture2D(depthMap,screenUV).r;
   float depth=.07*360./(360.-z*(360.-.07));
   float soft=clamp(.47+(depth-rangeFade.x)/rangeFade.y,0.,1.);
   if(soft<.003)discard;
   float amp=effect.y*soft,seed=effect.z,age=effect.w;
   int kind=int(effect.x+.5);
   if(kind==0){
     float glow=amp*pow(1.-r2,3.)/(1.+13.*r2);
     gl_FragColor=vec4(vec3(1.,.48,.127)*glow,0.);return;
   }
   if(kind==4){
     float q=clamp(1.-abs(r2-.82)*7.,0.,1.);
     if(q<.01)discard;
     vec3 shifted=texture2D(source,screenUV+at*.006*q*amp).rgb;
     gl_FragColor=vec4((shifted+vec3(.26,.19,.13))*q*amp,q*amp);return;
   }
   vec2 sampleUV=at*.31+vec2(seed,seed*.43-age*.22);
   float n=texture2D(cloud,sampleUV).r;
   float fine=texture2D(cloud,sampleUV*2.71+vec2(age*.17,seed)).r;
   float swirl=(n-.5)*.84+(fine-.5)*.35;
   float density=clamp((.72-r2+swirl)*2.4,0.,1.)*clamp(5.*(1.-r2),0.,1.);
   if(kind==1){
     float heat=clamp(1.15-age*.95-r2*.86+swirl*1.68,0.,1.);
     vec3 hot=vec3(.147,.061,.035)+vec3(1.83*heat,1.32*heat*heat,.97*pow(heat,5.));
     float alpha=amp*density;
     gl_FragColor=vec4(hot*alpha,alpha*(1.-.64*heat));return;
   }
   float scatter=.82+swirl-.25*at.x+.17*at.y;
   vec3 tint=kind==3?vec3(.88,.54,.32)*(.66+age*.53):mix(vec3(.104,.081,.076),vec3(.9,.82,.73),age);
   float alpha=amp*density*(.68+.32*n);
   gl_FragColor=vec4(tint*scatter*alpha*(1.-night*.56),alpha);
 }`
// One transparent draw in the composite pass. Use the opaque scene depth
// instead of a second depth buffer, so smoke softens against actual cover.
export default function Combustion({rig,pose,fbo,lights,tier}){
 const material=useRef()
 const batch=useMemo(()=>{
   const geo=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry()
   geo.index=plane.index;geo.setAttribute('position',plane.attributes.position)
   const stream=new T.InstancedInterleavedBuffer(new Float32Array(plumeCap*stride),stride,1)
   stream.setUsage(T.DynamicDrawUsage)
   for(const [i,name] of ['placement','rotationDepth','plume'].entries())
     geo.setAttribute(name,new T.InterleavedBufferAttribute(stream,4,i*4))
   geo.instanceCount=0
   const cloud=new T.DataTexture(curlNoise(),256,256,T.RedFormat)
   cloud.magFilter=cloud.minFilter=T.LinearFilter;cloud.wrapS=cloud.wrapT=T.RepeatWrapping;cloud.needsUpdate=true
   const params={depthMap:{value:fbo.depthTexture},source:{value:fbo.texture},cloud:{value:cloud},aspect:{value:1},night:{value:0}}
   return {geo,cloud,stream,params,timing:{},light:new Float32Array(8)}
 },[fbo])
 useEffect(()=>()=>{batch.cloud.dispose();batch.geo.dispose()},[batch])
 useFrame(({camera})=>{
   const {geo,light,stream,timing}=batch
   geo.instanceCount=0
   if(!rig.mars||rig.cave||rig.flight||!pose.current){lights[0].w=lights[1].w=0;return}
   const n=plumeFrame(stream.array,light,rig.hunt,pose.current,rig.time,camera.aspect,tier.current>=2||!rig.settings.quality,rig.reduced,timing)
   lights[0].fromArray(light);lights[1].fromArray(light,4)
   if(!n)return
   const params=material.current.uniforms
   params.aspect.value=camera.aspect;params.night.value=+(rig.settings.day===2)
   stream.clearUpdateRanges();stream.addUpdateRange(0,n*stride);stream.needsUpdate=true
   geo.instanceCount=n
 },-.5)
 return <mesh geometry={batch.geo} layers-mask={2} frustumCulled={false} renderOrder={3}>
  <shaderMaterial ref={material} uniforms={batch.params} transparent premultipliedAlpha depthTest={false} depthWrite={false} vertexShader={flashVert} fragmentShader={flashFrag}/>
 </mesh>
}
