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
 return {setup(img,w,h){
   const k=Math.min(devicePixelRatio,1900/w,1350/h)
   canvas.width=w*k;canvas.height=h*k
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   gl.generateMipmap(gl.TEXTURE_2D)
 },draw(x,y,s,w,h,t){
   gl.uniform2f(size,w,h);gl.uniform2f(center,x,y);gl.uniform1f(zoom,s);gl.uniform1f(u,t)
   gl.drawArrays(gl.TRIANGLES,0,3)
 },free(){gl.deleteTexture(texture);gl.deleteProgram(program)}}
}

// Same radial field in software. Cache the polar coordinates and only evaluate
// the ripple at the advancing edge on browsers with WebGL disabled.
function software(canvas){
 const ctx=canvas.getContext('2d')
 let pixels,field,tex,data
 return {setup(img,w,h){
   const k=Math.min(1,680/w,500/h)
   canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
   const n=1024,c=document.createElement('canvas')
   c.width=n;c.height=n
   const source=c.getContext('2d')
   source.drawImage(img,0,0,n,n)
   tex=source.getImageData(0,0,n,n).data
   const W=canvas.width,H=canvas.height,scale=2/Math.hypot(W,H)
   pixels=ctx.createImageData(W,H)
   data=pixels.data
   field=new Float32Array(data.length)
   for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k+=4){
     const p=(i-W*.5)*scale,q=(j-H*.5)*scale,r=Math.hypot(p,q),a=Math.atan2(q,p)
     field[k]=r;field[k+1]=p;field[k+2]=q
     field[k+3]=Math.sin(8*a+17*r)+.51*Math.sin(19*a-11*r)+.26*Math.sin(31*a)
   }
 },draw(x,y,s,w,h,t){
   const edge=t*1.25-.14,spread=Math.sin(t*Math.PI)*.018,base=1-.55*(1-t)**2,twist=Math.sin(t*Math.PI)*.156
   for(let i=0;i<data.length;i+=4){
     const r=field[i],d=r+field[i+3]*spread-edge
     if(d>.12){data[i+3]=0;continue}
     const e=Math.max(0,1-Math.abs(d)*8),a=e*e
     const f=(base+(a>0?a*(.026+.015*Math.sin(d*98-field[i+3]))/(r+.001):0))/s
     const angle=twist*(1+1.65*a)
     const tilt=f/Math.max(.6,1+field[i+2]*twist*2.37)
     const px=x+(field[i+1]-angle*field[i+2])*tilt,py=y+(field[i+2]+angle*field[i+1])*tilt
     const offset=(((py*1024|0)<<10)+(px*1024|0))<<2
     const outside=Math.max(Math.abs(px-.5),Math.abs(py-.5))>.49
     const glow=Math.max(0,1-Math.abs(d)*87),ring=a*(.62+.45*Math.cos(d*104))+Math.max(0,1-Math.abs(d+.081)*97)*.37
     const dx=(px-x)*s*10,dy=(py-y)*s*10
     const line=Math.min(Math.abs(dx-Math.round(dx)),Math.abs(dy-Math.round(dy)))
     const echo=Math.max(0,1-Math.abs(d+.188)*75)
     const scan=(.55*echo+.32*Math.max(0,1-line*44))*Math.max(0,1-Math.abs(d+.19)*4.8)*twist*17
     data[i]=(outside?4:tex[offset])+95*scan+35*ring+219*glow
     data[i+1]=(outside?24:tex[offset+1])+220*scan+159*ring+122*glow
     data[i+2]=(outside?36:tex[offset+2])+212*scan+161*ring+35*glow
     data[i+3]=d<0?255:Math.min(255,254*a+glow*70)
   }
   ctx.putImageData(pixels,0,0)
 },free(){}}
}
export default function Tide({phase,rig}){
 const reticle=useRef(),ref=useRef(),engine=useRef(),cache=useRef({})
 useEffect(()=>{
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const host=ref.current
   let canvas=document.createElement('canvas')
   engine.current=gpu(canvas)
   if(!engine.current){canvas=document.createElement('canvas');engine.current=software(canvas)}
   host.appendChild(canvas)
   for(let name of ['cove','depth','wreck','sonar']){
     const img=new Image()
     img.src='/'+name+'-chart.webp'
     cache.current[name]=img
   }
   return ()=>{engine.current.free();canvas.remove()}
 },[])
 useEffect(()=>{
   if(!phase||!engine.current)return
   const host=ref.current,flight=rig.flight,renderer=engine.current
   const name=rig.survey.inner?(rig.survey.depth?'inner-depth':'inner'):rig.survey.mars?rig.survey.grade?'slope':(rig.survey.depth?'elevation':'mars'):rig.survey.deep?(rig.survey.depth?'sonar':'wreck'):(rig.survey.depth?'depth':'cove')
   if(!cache.current[name]){
     const img=new Image()
     img.src='/'+name+'-chart.webp';cache.current[name]=img
   }
   const image=cache.current[name]
   const overlay=reticle.current
   const c=overlay.getContext('2d')
   const W=overlay.width=innerWidth,H=overlay.height=innerHeight
   const size=Math.min(W,H),tau=2*Math.PI
   function lock(u){
     const a=Math.sin(Math.PI*u),s=size*(.063+.31*(1-u)**2)
     c.setTransform(1,0,0,1,W/2,H/2);c.clearRect(-W/2,-H/2,W,H)
     c.save();c.rotate(u*2.52)
     const color=rig.mars?'255,195,123':'136,255,241'
     for(let k=0;k<3;k++){
       c.beginPath();c.arc(0,0,s*(1+k*.115),0,tau)
       c.lineWidth=k===0?1.6:1
       c.strokeStyle='rgba('+color+','+[.84,.43,.32][k]+')'
       c.setLineDash(k===1?[1,4]:k===2?[6,23]:[])
       c.stroke()
     }
     c.setLineDash([]);c.strokeStyle='#ffe5a4';c.lineWidth=2
     for(let i=0;i<4;i++){
       c.rotate(Math.PI/2);c.beginPath();c.arc(0,0,s*1.29,-.19,.19);c.stroke()
       c.beginPath();c.moveTo(0,s*.87);c.lineTo(0,s*1.24);c.stroke()
     }
     c.restore()
     c.save()
     for(let i=0;i<100;i++){
       const r=(((i*.618+u*1.56)%1)*.73+.07)*Math.hypot(W,H)
       c.rotate(2.37)
       c.strokeStyle='rgba('+color+','+.366*a*(i%4+1)/4+')'
       c.beginPath();c.moveTo(r,0);c.lineTo(r*(1+.127*a*a),0);c.stroke()
     }
     c.restore()
     c.fillStyle='#fff5d7';c.textAlign='center';c.font='bold 13px monospace'
     c.shadowColor='#031823';c.shadowBlur=7
     c.fillText((rig.inner?'HOLLOW EARTH':rig.mars?'ARES BASIN':rig.deep?'NORTH ATLANTIC':'LOST COVE')+'   /   '+Math.round(100*u)+'%',0,s*1.29+28)
     c.shadowBlur=0
   }
   let frame,cancel=false
   function animate(){
     if(cancel)return
     const view=rig.survey
     const t=Math.min(1,Math.max(0,(performance.now()-flight.start)/flight.duration))
     const u=flight.out?t:1-t
     const f=Math.min(1,Math.max(0,(u-.175)/.606))
     const k=2/Math.hypot(innerWidth,innerHeight)
     host.style.opacity=Math.max(0,Math.min(1,(.931-u)*7,(u-.133)*15))
     const side=view.mars?1088:view.deep?1024:640
     const scale=f*f*(3-2*f)
     const wave=.36*f+.64*scale
     const x=view.x+(rig.pos[0]-view.x)*(1-scale)
     const z=view.z+(rig.pos[2]-view.z)*(1-scale)
     renderer.draw((x+side/2-(view.inner?800:0))/side,(z+side/2)/side,side*view.s*k*(1+1.62*(1-scale)**2),k*innerWidth,k*innerHeight,wave)
     lock(wave)
     if(t<1)frame=requestAnimationFrame(animate)
   }
   function start(){if(!cancel){renderer.setup(image,innerWidth,innerHeight);animate()}}
   if(image.complete&&image.naturalWidth)start()
   else image.decode().then(start).catch(()=>{})
   return ()=>{cancel=true;cancelAnimationFrame(frame);host.style.opacity='0'}
 },[phase,rig])
 return <div className="tidal" aria-hidden="true" ref={ref}><canvas ref={reticle} style={{zIndex:1}}/></div>
}
