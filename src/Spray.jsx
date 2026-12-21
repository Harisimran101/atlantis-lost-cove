import React,{useMemo,useRef} from 'react'
import * as T from 'three'
import {useFrame} from '@react-three/fiber'
import {capacity,spray} from './particles'

export const sprayVert=`
attribute vec4 endpoints;
attribute vec4 droplet;
uniform float aspect;
uniform sampler2D depthMap;
varying vec2 at,screen;
varying vec4 info;
void main(){
 vec2 vector=endpoints.zw*vec2(aspect,1.);
 float len=length(vector);
 vec2 axis=len>1e-6?vector/len:vec2(1.,0.);
 // Projection goes from top-left canvas coordinates to GL (+Y up).
 // Reverse the perpendicular too, or front-face culling rejects every drop.
 vec2 side=vec2(axis.y,-axis.x);
 vec2 p=position.xy*2.;
 // At reduced resolution, integrate the streak across a pixel footprint.
 float pixel=1.18/float(textureSize(depthMap,0).y);
 float width=max(droplet.y,pixel*(droplet.w<.5?1.68:1.35));
 vec2 offset=axis*(p.x*(len+width)+len)*.5+side*p.y*width*.5;
 vec2 uvp=endpoints.xy+offset/vec2(aspect,1.);
 screen=vec2(uvp.x,1.-uvp.y);
 gl_Position=vec4(2.*screen-1.,0.,1.);
 at=p;
 info=droplet;
}`
export const sprayFrag=`
varying vec2 at,screen;
varying vec4 info;
uniform sampler2D depthMap;
uniform int night;
void main(){
 float z=texture2D(depthMap,.5+(screen-.5)/1.18).r;
 float depth=.07*360./(360.-z*(360.-.07));
 if(depth<info.x)discard;
 float k=info.w,r=length(at),alpha=info.z;
 vec3 tint=vec3(.836,.925,1.);
 if(k<.5){
   // A slightly curved luminous core with two specular peaks inside
   // the exposure path. Keep phase stable while a single drop falls.
   float phase=fract(info.z*13.61+info.y*2281.3);
   float ax=.5+.5*at.x;
   float across=abs(at.y+.095*sin(6.28*(ax+phase)));
   float gleam=.44+.44*exp(-82.*pow(abs(ax-.26*phase-.16),2.))
                   +.24*exp(-139.*pow(abs(ax-.65-.22*phase),2.));
   float focus=smoothstep(.6,2.1,info.x);
   alpha*=(1.-smoothstep(.17*focus,1.,across))*gleam*(1.-smoothstep(.68,1.,abs(at.x)));
   if(night==1){tint=vec3(.59,.788,1.);alpha*=.86;}
 }
 else if(k<1.5)alpha*=1.-smoothstep(.31,1.,r);
 else if(k<2.5){
   alpha*=.78*(1.-smoothstep(.04,.285,abs(r-.76)))+1.-smoothstep(.037,.31,length(at+vec2(.28,.49)));
   tint=vec3(.77,.94,1.);
 }else if(k>5.5){
   float nearBlur=1.-smoothstep(.6,2.1,info.x);
   alpha*=1.-smoothstep(.33-.21*nearBlur,1.,length(at*vec2(.95,1.)));
   tint=night==1?vec3(.757,.886,1.):vec3(.961,.986,1.);
 }else if(k>3.5&&k<4.5)alpha*=1.-smoothstep(.24,1.,abs(at.y));
 else{
   alpha*=exp(-r*r*32.)+.32*exp(-r*r*3.);
   tint=k<4.?vec3(.28,1.25,1.17):vec3(1.34,1.32,.45);
 }
 gl_FragColor=vec4(tint,min(.96,alpha));
}`
export default function Spray({rig,depthMap,roof}){
 const ref=useRef()
 const mesh=useMemo(()=>{
   const geo=new T.InstancedBufferGeometry()
   const plane=new T.PlaneGeometry()
   geo.index=plane.index
   geo.setAttribute('position',plane.attributes.position)
   const buffer=new T.InstancedInterleavedBuffer(new Float32Array(capacity*8),8,1)
   buffer.setUsage(T.DynamicDrawUsage)
   geo.setAttribute('endpoints',new T.InterleavedBufferAttribute(buffer,4,0))
   geo.setAttribute('droplet',new T.InterleavedBufferAttribute(buffer,4,4))
   geo.instanceCount=0
   return {geo,buffer}
 },[])
 const uniforms=useMemo(()=>({depthMap:{value:depthMap},night:{value:0},aspect:{value:1}}),[depthMap])
 useFrame(({camera})=>{
   if(rig.flight?.u>=.18||rig.mars||rig.inner||rig.cave){mesh.geo.instanceCount=0;return}
   const u=ref.current.uniforms
   u.aspect.value=camera.aspect;u.night.value=+(rig.settings.day===2)
   const n=spray(mesh.buffer.array,roof,[...camera.position.toArray(),-camera.rotation.y,camera.rotation.x,camera.fov*Math.PI/180],rig.time,rig.settings,rig.under,camera.aspect,rig.flight?.u)
   mesh.geo.instanceCount=n
   if(n){mesh.buffer.clearUpdateRanges();mesh.buffer.addUpdateRange(0,n*8);mesh.buffer.needsUpdate=true}
 },-.5)
 return <mesh layers-mask={2} geometry={mesh.geo} frustumCulled={false} renderOrder={5}>
   <shaderMaterial ref={ref} transparent depthTest={false} depthWrite={false} uniforms={uniforms} vertexShader={sprayVert} fragmentShader={sprayFrag}/>
 </mesh>
}
