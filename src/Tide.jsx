import {advanceFlight,ease,surveyView} from './transit.js'
import React,{useEffect,useRef} from 'react'

// Render the atlas through an expanding, refracting wave front. The uncovered
// pixels are transparent, so the moving 3D camera remains live behind it.
export const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`
export const fragment=`#version 300 es
precision highp float;
uniform sampler2D atlas;
uniform vec2 shape,centre;
uniform float reveal,zoom;
in vec2 uv;
out vec4 outColor;
void main(){
 vec2 p=(uv-.5)*shape;
 float r=length(p),theta=atan(p.y,p.x);
 vec2 dir=p/max(.0001,r);
 float spread=sin(reveal*3.141593);
 float a=sin(8.*theta-reveal*6.+r*18.)+.49*sin(17.*theta+reveal*11.)+.25*sin(theta*31.-r*34.);
 float d=r+.018*a*spread*min(1.,6.*r)-(1.25*reveal-.14);
 float e=exp(-abs(d)*17.);
 float phase=d*104.-a*1.2;
 float displace=e*(.028+.018*sin(phase))+.009*sin(phase*.5)*exp(-abs(d)*6.);
 float spin=spread*(.155+.255*e);
 vec2 turn=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p;
 turn/=max(.6,1.+turn.y*spread*.37);
 vec2 at=centre+(turn*(1.-.55*pow(1.-reveal,2.))+dir*displace)/zoom;
 vec2 offset=.008*dir*e/zoom;
 vec3 map=vec3(texture(atlas,at+offset).r,texture(atlas,at).g,texture(atlas,at-offset).b);
 map=mix(map,vec3(.016,.09,.142),smoothstep(.42,.5,max(abs(at.x-.5),abs(at.y-.5))));
 float fringe=pow(max(0.,cos(phase)),5.);
 float film=exp(-abs(d+.079)*126.);
 float gold=exp(-abs(d)*191.);
 float visible=1.-smoothstep(-.042,.051,d);
 float ticks=step(.92,cos(theta*128.))*smoothstep(.003,.006,d)*(1.-smoothstep(.014,.021,d));
 vec3 light=vec3(.088,.775,.77)*(e*(.64+.61*fringe)+film*.68)+vec3(1.,.81,.43)*(gold+.7*ticks);
 // Project a survey mesh behind the first pressure front.
 vec2 cells=abs(fract((at-centre)*zoom*10.+.5)-.5);
 float lines=1.-smoothstep(.002,.016,min(cells.x,cells.y));
 float echo=exp(-abs(d+.185)*145.);
 float scan=exp(-abs(d+.19)*5.3)*visible*spread;
 float ticks2=step(.927,cos(theta*72.))*smoothstep(-.224,-.213,d)*(1.-smoothstep(-.191,-.187,d));
 light+=vec3(.4,.93,.88)*scan*(.36*lines+.65*echo+.66*ticks2);
 // Lines follow terrain albedo at the moving survey edge. A rotating
 // azimuth sweep exposes the chart along the direction of travel.
 float band=sin(2.4*theta+3.*r-11.*reveal);
 float contour=pow(.5+.5*cos(78.*dot(map,vec3(.21,.71,.08))+2.*band),9.);
 float sweep=pow(max(0.,cos(theta-9.4*reveal+1.6*r)),22.);
 light+=vec3(.21,.84,.91)*visible*spread*(contour*.41*exp(-abs(d)*4.)+.24*sweep+.32*scan);
 float mask=clamp(visible+e*.71+gold+ticks,0.,1.);
 outColor=vec4(map*visible+light,mask);
}`
function gpu(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false})
 if(!gl)return null
 const program=gl.createProgram()
 for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const stage=gl.createShader(kind)
   gl.shaderSource(stage,code);gl.compileShader(stage)
   if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))return null
   gl.attachShader(program,stage);gl.deleteShader(stage)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 const texture=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,texture)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 const loc=s=>gl.getUniformLocation(program,s)
 const size=loc('shape'),center=loc('centre'),zoom=loc('zoom'),u=loc('reveal')
 let last
 return {setup(img,w,h){
   const k=Math.min(devicePixelRatio,1430/w,1024/h)
   canvas.width=w*k;canvas.height=h*k
   gl.viewport(0,0,canvas.width,canvas.height)
   if(last===img)return
   last=img
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   gl.generateMipmap(gl.TEXTURE_2D)
 },draw(x,y,s,w,h,t){
   gl.uniform2f(size,w,h);gl.uniform2f(center,x,y);gl.uniform1f(zoom,s);gl.uniform1f(u,t)
   gl.drawArrays(gl.TRIANGLES,0,3)
 },free(){gl.deleteTexture(texture);gl.deleteProgram(program)}}
}

// The software path composites a decoded chart through a soft iris.
// No full-screen pixel readback or per-frame polar-coordinate field.
function software(canvas){
 const ctx=canvas.getContext('2d')
 let image
 return {setup(img,w,h){
   const k=Math.min(1,1230/w,865/h)
   canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);image=img
 },draw(x,y,s,w,h,t){
   const W=canvas.width,H=canvas.height,L=Math.hypot(W,H)*.5
   const radius=L*(1.24*t-.117),r=Math.max(0,radius)
   ctx.setTransform(1,0,0,1,W/2,H/2);ctx.clearRect(-W/2,-H/2,W,H)
   if(radius<=0)return
   const size=L*s/(1-.55*(1-t)**2)
   ctx.save()
   ctx.rotate(.13*Math.sin(t*Math.PI))
   ctx.fillStyle='#051a2b';ctx.fillRect(-L,-L,L*2,L*2)
   ctx.drawImage(image,-x*size,-y*size,size,size)
   ctx.restore()
   ctx.globalCompositeOperation='destination-in'
   const mask=ctx.createRadialGradient(0,0,Math.max(0,r-.092*L),0,0,r+.038*L)
   mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0')
   ctx.fillStyle=mask;ctx.fillRect(-W/2,-H/2,W,H)
   ctx.globalCompositeOperation='lighter'
   const ring=ctx.createRadialGradient(0,0,Math.max(0,r-.13*L),0,0,r+.07*L)
   ring.addColorStop(0,'#84dffa00');ring.addColorStop(.54,'#16deda43')
   ring.addColorStop(.63,'#f1d193bf');ring.addColorStop(.66,'#52d1ff78');ring.addColorStop(1,'#1ecce700')
   ctx.fillStyle=ring;ctx.fillRect(-W/2,-H/2,W,H)
   ctx.globalCompositeOperation='source-over'
 },free(){}}
}
function chartName(v){
 return v.inner?(v.depth?'inner-depth':'inner'):v.mars?v.grade?'slope':(v.depth?'elevation':'mars'):v.deep?(v.depth?'sonar':'wreck'):(v.depth?'earth-depth-v24':'earth-chart-v24')
}
export default function Tide({phase,rig}){
 const ref=useRef(),engine=useRef(),cache=useRef({})
 function chart(name){
   if(!cache.current[name]){
     const img=new Image()
     img.decoding='async';img.src='/'+name+(name.startsWith('earth-')?'.webp':'-chart.webp')
     cache.current[name]=img
   }
   return cache.current[name]
 }
 useEffect(()=>{
   if(rig.reduced)return
   const host=ref.current
   let canvas=document.createElement('canvas')
   engine.current=gpu(canvas)
   if(!engine.current){canvas=document.createElement('canvas');engine.current=software(canvas)}
   host.appendChild(canvas)
   return ()=>{engine.current.free();canvas.remove()}
 },[rig])
 useEffect(()=>{if(!rig.reduced)chart(chartName(rig)).decode().catch(()=>{})},[rig,rig.point])
 useEffect(()=>{
   if(!phase)return
   const host=ref.current,flight=rig.flight,renderer=engine.current,atlas=rig.chartNode
   if(!atlas||!flight)return
   const show=a=>{
     atlas.style.opacity=a
     atlas.inert=!flight.out||a<.98
   }
   if(!renderer||rig.reduced){
     if(flight.out){flight.u=1;flight.still=true;show(1)}
     else flight.finish()
     return
   }
   const view=flight.view??rig.survey
   flight.view=view
   const image=chart(chartName(view))
   let frame,cancel=false,last=performance.now(),w=0,h=0,ok=false,failed=false
   const begin=last
   image.decode().then(()=>{ok=true}).catch(()=>{failed=true})
   function animate(now){
     if(cancel||rig.flight!==flight)return
     if(!ok&&now-begin>2500)failed=true
     if(ok&&(w!==innerWidth||h!==innerHeight)){
       w=innerWidth;h=innerHeight
       try{renderer.setup(image,w,h)}catch{failed=true}
     }
     const u=advanceFlight(flight,now-last,ok||failed)
     last=now
     const alpha=failed?ease(.33,.7,u):ease(.807,.979,u)
     show(alpha)
     const visibility=(1-ease(.843,.985,u))*ease(.138,.336,u)
     host.style.opacity=visibility
     if(ok&&!failed&&visibility>0){
       const p=surveyView(rig,h,u),k=2/Math.hypot(w,h)
       const side=view.mars?1088:view.deep?1024:view.inner?640:1080
       const wave=ease(.174,.694,u)
       renderer.draw(.5+(p.x-(view.inner?800:0))/side,(view.mars||view.deep||view.inner ? .5:320/1080)+p.z/side,side*p.s*k,k*w,k*h,wave)
     }
     if(flight.out&&u===1){
       show(1);host.style.opacity='0'
       atlas.querySelector('.map-close')?.focus({preventScroll:true})
     }else if(!flight.out&&u===0)flight.finish()
     else frame=requestAnimationFrame(animate)
   }
   show(ease(.807,.979,flight.u))
   frame=requestAnimationFrame(animate)
   return ()=>{cancel=true;cancelAnimationFrame(frame);host.style.opacity='0'}
 },[phase,rig])
 return <div className="tidal" aria-hidden="true" ref={ref}/>
}
