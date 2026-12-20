import React, {useMemo, useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as T from 'three'
import {fishAt,gullAt} from './fauna'

function makeFish(){
  // Tapered, laterally compressed body with a forked tail and dorsal fins.
  const p=[], triangles=[], shape=[]
  const add=(x,y,z,kind)=>{p.push(x,y,z);shape.push(kind);return p.length/3-1}
  for(let i=0;i<=20;i++){
    const t=i/20,x=.5-t*.78,r=Math.pow(Math.sin(t*Math.PI),.63)*(.93+.32*Math.cos(t*Math.PI))+.033
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7
      const k=add(x,Math.cos(a)*r*.183,Math.sin(a)*r*.071,0)
      const b=j===13?k-13:k+1
      if(i)triangles.push(k-14,b-14,k,k,b-14,b)
    }
  }
  function fin(pts,kind=1) {
    const start=p.length/3
    pts.forEach(v=>add(...v,kind))
    for(let i=1;i<pts.length-1;i++) triangles.push(start,start+i,start+i+1)
  }
  fin([[-.25,0,0],[-.54,.154,0],[-.46,.046,.006],[-.46,-.048,.006],[-.54,-.154,0]])
  fin([[.24,.15,0],[.06,.239,0],[-.17,.202,0],[-.07,.112,0]])
  fin([[.13,-.144,0],[-.09,-.222,0],[-.125,-.093,0]])
  for(let s of [-1,1]){
    fin([[.22,.011,s*.064],[.037,-.114,s*.159],[-.02,-.046,s*.13]])
    let eye=[]
    for(let j=0;j<10;j++){
      const a=j*.628318
      eye.push([.354+.029*Math.cos(a),.053+.029*Math.sin(a),s*.067])
    }
    fin(eye,2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('part',new T.Float32BufferAttribute(shape,1))
  g.setIndex(triangles);g.computeVertexNormals()
  return g
}
const fishVert=`
attribute float part;
uniform float time;
varying vec3 vPoint;
varying float vPart;
varying float haze;
varying float type;
void main(){
  vPoint=position;
  vPart=part;
  float index=float(gl_InstanceID);
  type=mod(floor(index/8.),3.);
  vec3 p=position;
  float a=time*(5.9+fract(index*.318)*3.)+index*3.;
  p.z+=sin(a+p.x*5.)*pow(.5-p.x,2.)*.164;
  p.y+=.019*sin(a+p.x*6.);
  vec4 v=modelViewMatrix*instanceMatrix*vec4(p,1.);
  haze=smoothstep(1.9,19.,-v.z);
  gl_Position=projectionMatrix*v;
}`
const fishFrag=`
uniform highp sampler2DArray reliefMap;
uniform int day;
varying vec3 vPoint;
varying float vPart;
varying float haze;
varying float type;
void main(){
  float sun=smoothstep(-.09,.096,vPoint.y);
  float bands=smoothstep(.21,.63,cos(vPoint.x*31.));
  vec3 shade=mix(vec3(.44,.66,.62),vec3(.056,.29,.32),sun);
  if(type<.5){
    shade=mix(vec3(.76,.8,.68),vec3(.88,.63,.13),sun);
    shade=mix(shade,vec3(.043,.13,.16),bands*.82);
  }else if(type<1.5) {
    shade=mix(vec3(.23,.64,.81),vec3(.03,.19,.36),sun);
    shade+=vec3(.19,.54,.65)*smoothstep(.64,.94,sin(61.*vPoint.y-3.*vPoint.x));
  }else{
    shade+=.27*exp(-2400.*vPoint.y*vPoint.y);
  }
  if(vPart>.1)shade=vPart>1.5?vec3(.012,.032,.041):mix(shade,vec3(.86,.63,.09),.65);
  shade+=.2*sun*max(0.,1.-vPart);
  vec2 scales=texture(reliefMap,vec3(vPoint.xy*vec2(1.1,1.47),11.)).rg*2.-1.;
  vec3 n=normalize(vec3(scales*vec2(.42,.66)+vec2(vPoint.x*.67,vPoint.y*4.1),.72));
  shade*=.86+.31*max(.0,dot(n,normalize(vec3(-.25,.86,.46))));
  shade+=vec3(.66,.91,1.)*.56*pow(max(.0,dot(n,normalize(vec3(-.17,.55,.83)))),31.);
  vec3 light=day==2?vec3(.28,.54,.75):day==1?vec3(1.,.76,.64):vec3(1.);
  gl_FragColor=vec4(light*mix(shade,vec3(.047,.42,.54),.15+.55*haze),1.);
}`
function Shoals({clock}){
  const fish=useRef()
  const geometry=useMemo(makeFish,[])
  const dummy=useMemo(()=>new T.Object3D(),[])
  const count=48
  useFrame(()=>{
    if(clock.sleep)return
    const t=clock.time
    for(let i=0;i<count;i++){
      const [x,y,z,yaw,len]=fishAt(i,t)
      dummy.position.set(x,y,z)
      dummy.scale.setScalar(len)
      dummy.rotation.set(.08*Math.sin(t*2+i),yaw,.062*Math.sin(t+i))
      dummy.updateMatrix()
      fish.current.setMatrixAt(i,dummy.matrix)
    }
    fish.current.instanceMatrix.needsUpdate=true
  })
  return <instancedMesh ref={fish} args={[geometry,undefined,count]} frustumCulled={false}>
    <shaderMaterial uniforms={clock.uniforms} vertexShader={fishVert} fragmentShader={fishFrag} side={T.DoubleSide}/>
  </instancedMesh>
}
function Birds({clock}){
  const ref=useRef()
  const geom=useMemo(()=>{
    const v=[],ix=[]
    for(const d of [-1,1]){
      let k=v.length/3
      for(const [z,y,front,back] of [[0,0,.16,-.19],[.24,.09,.15,-.066],[.5,.15,.17,.02],[.77,.14,.11,-.02],[1.04,.03,-.136,-.15]]){
        v.push(front,y,z*d,back,y,z*d)
        if(z)ix.push(k-2,k-1,k,k-1,k,k+1)
        k+=2
      }
    }
    v.push(.41,0,0,-.3,.055,-.086,-.3,.055,.086,-.45,.13,0)
    ix.push(20,21,22,21,22,23)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix)
    return g
  },[])
  const obj=useMemo(()=>new T.Object3D(),[])
  useFrame(()=>{
    if(clock.sleep)return
    const t=clock.time
    for(let i=0;i<6;i++){
      const [x,y,z,yaw]=gullAt(i,t)
      obj.position.set(x,y,z)
      obj.rotation.set(.28*Math.sin(t*.53+i),yaw,.06*Math.sin(i+t))
      obj.scale.setScalar(.74+i%3*.15)
      obj.updateMatrix();ref.current.setMatrixAt(i,obj.matrix)
    }
    ref.current.instanceMatrix.needsUpdate=true
  })
  return <instancedMesh ref={ref} args={[geom,undefined,6]} frustumCulled={false}>
    <shaderMaterial side={T.DoubleSide} uniforms={clock.uniforms}
      vertexShader={`
        varying float v;varying vec2 wing;
        uniform float time;
        void main(){
          float i=float(gl_InstanceID);
          vec3 p=position;
          float t=time*4.35+i*5.;
          v=abs(p.z);wing=p.zx;
          p.y+=.38*v*sin(t-v*.7)*smoothstep(-.73,.43,sin(i+time*.73));
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
        }`}
      fragmentShader={`
        varying float v;varying vec2 wing;
        uniform highp sampler2DArray reliefMap;
        uniform int day;
        void main(){
          vec2 quill=texture(reliefMap,vec3(wing*vec2(.72,2.),12.)).rg*2.-1.;
          vec3 col=mix(vec3(.29,.349,.37),vec3(.079,.133,.18),v);
          gl_FragColor=vec4(col*(1.+.52*quill.x-.27*quill.y)*(day==2?.29:1.),1.);
        }`}/>
  </instancedMesh>
}
export default function Wildlife({clock}){
 return <><Shoals clock={clock}/><Birds clock={clock}/></>
}
