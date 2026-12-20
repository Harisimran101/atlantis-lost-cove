import React,{useRef,useEffect} from 'react'

// Only the incoming sheet needs a texture. The full-resolution image below
// stays mounted, and the route SVG, pins and view transform never move.
function scanner(canvas){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:true,depth:false,premultipliedAlpha:false})
 if(!gl)return
 const program=gl.createProgram()
 const compile=(type,code)=>{
   const shader=gl.createShader(type)
   gl.shaderSource(shader,'#version 300 es\n'+code)
   gl.compileShader(shader)
   gl.attachShader(program,shader)
   gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`out vec2 uv;
 void main(){
   vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
   uv=vec2(v.x,1.-v.y);
   gl_Position=vec4(2.*v-1.,0.,1.);
 }`)
 compile(gl.FRAGMENT_SHADER,`precision highp float;
 in vec2 uv;
 uniform sampler2D sheet;
 uniform float phase;
 out vec4 color;
 void main(){
   vec3 land=texture(sheet,uv).rgb;
   float relief=dot(land,vec3(.25,.56,.19));
   float edge=dot(uv,vec2(.72,.28))+.037*(relief-.5)+.018*sin(uv.y*24.);
   float d=mix(-.2,1.2,phase)-edge;
   float contour=1.-smoothstep(.001,.003,abs(d));
   float halo=exp(-abs(d)*42.);
   float sweep=smoothstep(-.126,.126,d);
   vec3 tint=vec3(1.,.765,.416);
   color=vec4(land+tint*(contour*.68+halo*.37),mix(phase,sweep,.71));
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return}
 gl.useProgram(program)
 const phase=gl.getUniformLocation(program,'phase'),tex=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 return {
   start(img){
     if(gl.isContextLost())return false
     // Cap the transient target on low memory devices. Native tiles take
     // over immediately after the last shader frame.
     const size=innerWidth<=840?1024:1536
     canvas.width=canvas.height=size
     gl.viewport(0,0,size,size)
     const src=document.createElement('canvas')
     src.width=src.height=size
     src.getContext('2d').drawImage(img,0,0,size,size)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
     return gl.getError()===0
   },
   draw(t){gl.uniform1f(phase,t);gl.drawArrays(gl.TRIANGLES,0,3)},
   dispose(){gl.deleteTexture(tex);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}
 }
}
export default function Survey({mode,reduced,leaving}){
 const base=useRef(),top=useRef(),layer=useRef(),controller=useRef()
 useEffect(()=>{
   let current=base.current,next=top.current
   const canvas=layer.current
   let active='',pending='',running=false,raf,gpu,dead=false,instant=false
   async function run(){
     if(dead||running||active===pending)return
     running=true
     const key=pending
     const url='/'+key+'-chart.webp'
     next.style.zIndex=1
     next.src=url
     try{await next.decode()}catch{running=false;if(pending!==key)run();return}
     if(dead)return
     if(key!==pending){running=false;run();return}
     let shader=false
     if(active&&!instant){
       try{
         if(gpu===undefined)gpu=scanner(canvas)||null
         shader=!!gpu?.start(next)
       }catch{shader=false}
     }
     const start=performance.now()
     function frame(now){
       if(dead)return
       const p=!active||instant?1:Math.min(1,Math.max(0,(now-start)/660))
       const t=p*p*(3-2*p)
       if(p<1){
         if(shader){gpu.draw(t);canvas.style.opacity=1}
         else next.style.opacity=t
         raf=requestAnimationFrame(frame)
         return
       }
       // Swap the two decoded images. Reassigning src here costs another
       // fetch on private deployments where the browser cache is disabled.
       const old=current
       current=next
       next=old
       next.removeAttribute('data-layer')
       current.dataset.layer=active=key
       current.style.zIndex=0
       current.style.opacity=1
       next.style.opacity=canvas.style.opacity=0
       running=false
       run()
     }
     frame(start)
   }
   controller.current=(key,skip)=>{pending=key;instant=skip;run()}
   return ()=>{dead=true;cancelAnimationFrame(raf);gpu?.dispose()}
 },[])
 useEffect(()=>controller.current(mode,reduced||leaving),[mode,reduced,leaving])
 return <div className="survey-sheets">
   <img ref={base} draggable={false} alt=""/>
   <img ref={top} style={{opacity:0}} draggable={false} alt=""/>
   <canvas ref={layer} aria-hidden="true" className="survey-scan"/>
 </div>
}
