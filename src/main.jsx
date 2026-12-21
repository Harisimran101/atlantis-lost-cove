import {farSide} from './asterra.js'
import {commandSquad} from './squad.js'
import {coldness} from './meridian.js'
import {loadSkins} from './imported.js'
const initialModels=loadSkins()
import HuntHUD from './HuntHUD'
import {aim,pickup,fire,reload,newHunt,launch,switchGun,cannon} from './hunt'
import {Crosshair} from 'lucide-react'
import {board,resetMars,framedGiant} from './patrol'
import {Ledger,ChamberPrompt,UndergroundControls} from './Records'
import {BookOpen} from 'lucide-react'
import {tunnelIndex,interiorIndex} from './routes'
import {tunnels} from './depths'
import Crossing from './Crossing'
import {marsIndex,returnIndex,portalIndex,regionOf} from './routes'
import {marsSites} from './mars'
import React,{useState,useRef,useEffect,useCallback,Suspense,lazy} from 'react'
import {createRoot} from 'react-dom/client'
import {reaches,underlands,beginDive,asterraSites} from './meridian.js'
import {Snowflake,Orbit,Mountain,Truck,Radius,ScanLine,Activity,Ship,Flashlight,Focus,PersonStanding,Navigation2,VolumeX,Volume2,SlidersHorizontal,Maximize,Minimize,Waves,TreePalm,Landmark,
   Aperture,Map as MapIcon,Layers,Sunrise,ZoomIn,Grid3x3,Droplets,WavesLadder,ChevronsDown,ChevronsUp,RotateCcw,X,Wind,Sunset,Moon,ChevronDown,CloudSun,CloudRain,Cloud,Camera,SunMedium,Fish,Pause,Play,EyeOff,Eye} from 'lucide-react'
import SoftwareScene from './SoftwareScene'
import Tide from './Tide'
import Chart,{places} from './Chart'
import {stations} from './world'
import {makeRig,attachControls,recenter,perspective} from './navigation'
import {ocean} from './ambience'
import {skies,weather,waveScale} from './atmosphere'
import './style.css'
const skyIcons=[SunMedium,Sunset,Moon]
const weatherIcons=[CloudSun,Cloud,CloudRain]
function SkyOptions({label,items,icons,value,set,mars}){
  return <div role="group" aria-label={label}>
    <p>{label}</p>
    <div className={items===skies?"choices sky-tiles":"choices"}>
      {items.map((option,i)=>{
        const Icon=icons[i]
        return <button key={option} aria-pressed={i===value} onClick={()=>set(i)}>{items===skies&&<img alt="" src={'/view-'+(mars?'mars':'lagoon')+'-'+i+'.webp'}/>}<Icon size={21}/><span>{option}</span></button>
      })}
    </div>
  </div>
}

const Scene=lazy(()=>import('./Scene'))
const icons=[Waves,TreePalm,Landmark]
const canRender=!!document.createElement('canvas').getContext('webgl2')
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
class Catch extends React.Component{
  state={error:false}
  static getDerivedStateFromError(){return {error:true}}
  render(){return this.state.error?this.props.other:this.props.children}
}
function Compass({rig,onClick}){
  return <button className="compass" title="Reset view (Home)" aria-label="Reset view" onClick={onClick}>
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true">
      <circle cx="44" cy="44" r="36" stroke="white" strokeOpacity=".5" strokeWidth=".75" strokeDasharray="207 19" transform="rotate(-75 44 44)"/>
      <text x="44" y="12" textAnchor="middle" fill="white" fontSize="12" fontWeight="700">N</text>
      {Array.from({length:40},(_,i)=>i!==0&&<path key={i} d={'M44 12v'+(i%10===0?7:i%5===0?5:2.8)} stroke="white"
       strokeOpacity={i%5===0?1:.74} strokeWidth={i%5===0?1.5:1} transform={'rotate('+i*9+' 44 44)'}/>)}
      <g ref={el=>rig.compass=el} style={{transformOrigin:'44px 44px'}}>
        <path d="M44 21L50 45L44 43L38 45Z" fill="#ffe3a0"/>
        <path d="M44 67L38 45L44 43L50 45Z" fill="#fff" fillOpacity=".72"/>
        <path d="M44 21V67L50 45Z" fill="#0e3842" fillOpacity=".27"/>
      </g>
    </svg>
  </button>
}
function Round({name,icon:Icon,active,onClick,extra={}}){
  return <button className={'round'+(active?' active':'')} onClick={onClick} title={name} aria-label={name} {...extra}>
    <Icon size={21} strokeWidth={1.8}/>
  </button>
}
function Range({icon:Icon,label,value,set,min=0,max=150,suffix='%'}){
  return <label className="range">
    <span><Icon size={18}/>{label}<output>{value}{suffix}</output></span>
    <input type="range" aria-label={label} min={min} max={max} value={value} onChange={e=>set(+e.target.value)}
      style={{'--fill':(value-min)/(max-min)*100+'%'}}/>
  </label>
}
function Toggle({icon:Icon,label,checked,change}){
  return <button className="toggle" role="switch" aria-checked={checked} onClick={change}>
    <Icon size={18}/>{label}<i className={checked?'on':''}/>
  </button>
}
function SwimControls({rig}){
 const stick=useRef()
 function slide(e){
   if(!e.currentTarget.hasPointerCapture(e.pointerId))return
   const rect=e.currentTarget.getBoundingClientRect()
   let x=(e.clientX-rect.left-rect.width/2)/28
   let y=(e.clientY-rect.top-rect.height/2)/28
   const d=Math.max(1,Math.hypot(x,y))
   rig.stick=[x/d,y/d]
   stick.current.style.transform='translate('+28*x/d+'px,'+28*y/d+'px)'
 }
 function stop(){rig.stick=[0,0];stick.current.style.transform=''}
 return <>
  <div className="stick" role="group" aria-label="Move in any direction" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);slide(e)}} onPointerMove={slide} onLostPointerCapture={stop}><i ref={stick}/></div>
  <div className="dive">
    <span className="meter" ref={el=>rig.meter=el}/>
    {(rig.mars||rig.cave?[1]:[1,-1]).map(n=>{
      const Icon=rig.driving?Pause:n===1?ChevronsUp:ChevronsDown
      const name=rig.driving?'Brake':n===1?'Rise or jump (E)':'Dive (Q)'
      return <button className="round" key={n} aria-label={name} title={name} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);rig.lift=n}}
        onPointerUp={()=>rig.lift=0} onPointerCancel={()=>rig.lift=0} onLostPointerCapture={()=>rig.lift=0} onKeyDown={e=>{if(e.key==='Enter')rig.lift=n}} onKeyUp={()=>rig.lift=0}>
        <Icon size={22} strokeWidth={1.7}/>
      </button>
    })}
  </div>
 </>
}
const defaultLens={motion:reduced?0:.66,dof:.24,autoFocus:true,focus:10,flare:1,lamp:1,gi:true,post:true,look:1,bloom:.38,zoom:100,grid:false}
const firstStop=Math.max(0,places.findIndex(site=>site.key===new URLSearchParams(location.search).get('site')))
function positionRig(rig,index){
  const place=places[index]
  rig.cave=!!place.cave;rig.arrival=place.cave?(index-interiorIndex)%5:0;rig.station=null;rig.mars=!!place.mars;rig.returnIndex=returnIndex;rig.gateDistance=0
  rig.deep=!!place.deep;rig.inner=!!place.inner
  rig.id=place.id
  recenter(rig)
  resetMars(rig,place.key==='rover'||place.key==='mars')
  if(index>2){
    rig.pos=[...place.pos];rig.framed=true
    rig.yaw=rig.wantYaw=place.yaw;rig.pitch=rig.wantPitch=place.pitch
  }
  if(rig.third)perspective(rig,true)
  return rig
}
function performanceOptions(){
  try{
    const {quality,adaptive}=JSON.parse(localStorage.getItem('atlantis.graphics')||'{}')
    return {quality:[0,1,2].includes(quality)?quality:1,adaptive:adaptive!==false}
  }catch{return {quality:1,adaptive:true}}
}
function App(){
  const [rig]=useState(()=>positionRig({...makeRig(),third:!places[firstStop].cave&&(places[firstStop].mars||["sunspire","needle","pearl","aqueduct"].includes(places[firstStop].key))},firstStop))
  rig.solids??=[]
  const [loading,setLoading]=useState(true)
  const [forceCPU,setForceCPU]=useState(()=>new URLSearchParams(location.search).get('renderer')==='cpu')
  const [gpuFailure,setGpuFailure]=useState('')
  const recoverGPU=useCallback(message=>{
    setGpuFailure(message);setLoading(true);setForceCPU(true)
  },[])
  function switchRenderer(value){setLoading(true);setGpuFailure('');setForceCPU(value)}
  const [modelReport,setModelReport]=useState(null),[modelEpoch,setModelEpoch]=useState(0),[textureError,setTextureError]=useState('')
  useEffect(()=>{let active=true;initialModels.then(report=>{if(active)setModelReport(report)});return()=>{active=false}},[])
  rig.onModelTextureError=setTextureError
  async function retryModels(){
    setModelReport(null);setTextureError('');setLoading(true)
    const report=await loadSkins()
    setModelEpoch(n=>n+1);setModelReport(report)
  }
  const [id,setId]=useState(rig.id),[sound,setSound]=useState(false),[open,setOpen]=useState(false)
  const [full,setFull]=useState(false),[hidden,setHidden]=useState(false)
  const [settings,setSettings]=useState(()=>({day:0,weather:1,water:1,rain:1,snow:1,clarity:1,foam:1,dust:1,...performanceOptions(),showFPS:false,...defaultLens,drift:!reduced,animals:true,paused:reduced,light:100}))
  useEffect(()=>{
    const {quality,adaptive}=settings
    try{localStorage.setItem('atlantis.graphics',JSON.stringify({quality,adaptive}))}catch{}
  },[settings.quality,settings.adaptive])
  const scene=useRef(),controls=useRef(),audio=useRef(),cover=useRef(),timer=useRef(),pending=useRef(rig.id),shown=useRef(rig.id)
  const [third,setThird]=useState(rig.third)
  const [point,setPoint]=useState(firstStop)
  const [atlas,setAtlas]=useState('')
  const [waypoint,setWaypoint]=useState(null)
  const [tab,setTab]=useState('Water')
  const previous=useRef(1),mapButton=useRef()
  rig.point=point
  const deep=!!places[point].deep
  const mars=!!places[point].mars,inner=!!places[point].inner
  const [diving,setDiving]=useState(false)
  if(rig.innerKnown==null){try{rig.innerKnown=localStorage.getItem('atlantis.hollow')==='open'}catch{rig.innerKnown=false}}
  if(inner)rig.innerKnown=true
  useEffect(()=>{if(inner)try{localStorage.setItem('atlantis.hollow','open')}catch{}},[inner])
  const cave=!!places[point].cave
  const [,zoneChanged]=useState(false)
  const beyond=!inner&&!mars&&!deep&&!cave&&farSide(rig.pos[2])
  const polar=!inner&&!mars&&!deep&&!cave&&coldness(rig.pos[0],rig.pos[2])>.48
  rig.onZone=zoneChanged
  const [page,showPage]=useState(null),[action,setAction]=useState('')
  const [found,setFound]=useState(()=>{
    try{
      const save=JSON.parse(localStorage.getItem('atlantis.hands'))
      if(save?.stage?.length===2&&Array.isArray(save.read))return {devices:[],bones:[],...save}
    }catch{}
    return {stage:[-1,-1],read:[],devices:[],bones:[]}
  })
  useEffect(()=>{try{localStorage.setItem('atlantis.hands',JSON.stringify(found))}catch{}},[found])
  rig.seen??=found.stage.map(n=>n>=0)
  rig.tracker=found.devices.includes(1)
  rig.specimens=found.bones
  rig.relays=found.relays||[]
  function activate(index){
    setFound(f=>({...f,devices:[...new Set([...f.devices,index])]}))
    if(rig.audible)audio.current?.echo(4)
    showPage('device'+index)
  }
  const reached=Math.max(0,found.stage[+mars],rig.arrival)
  rig.reached=reached
  rig.onLevel=level=>setFound(f=>({...f,stage:f.stage.map((v,i)=>i===+mars?Math.max(level,v):v)}))
  rig.onStation=setAction
  rig.reading=page!==null
  if(cave||point===tunnelIndex+Number(mars))rig.seen[+mars]=true
  function book(which){
    rig.stick=[0,0];rig.keys.clear();rig.extra=0;rig.lift=0
    setOpen(false);setHidden(false);showPage(which)
  }
  function goBelow(level){
    if(rig.crossing||rig.flight)return
    const index=level===-1?tunnelIndex+Number(mars):interiorIndex+5*Number(mars)+level
    if(level>=0)rig.onLevel(level)
    setOpen(false);setHidden(false);setWaypoint(null);showPage(null);setAction('')
    rig.keys.clear();rig.crossing=true
    cover.current.classList.add('covering')
    clearTimeout(timer.current)
    timer.current=setTimeout(()=>{
      rig.surfaceReady=site=>{
        if(site!==index)return
        rig.surfaceReady=null;cover.current?.classList.remove('covering');rig.crossing=false
      }
      switchTo(index,true)
    },reduced?0:280)
  }
  function stopDive(){
    rig.diveRoute=null;rig.keys.clear();rig.station=null;setDiving(false)
  }
  function interact(){
    if(rig.crossing||loading||rig.flight||rig.diveRoute)return
    if(action==='breach'||action==='ascend'){crossGate(true);return}
    if(action==='descend'){
      if(beginDive(rig)){
        setOpen(false);setHidden(false);setAction('');setDiving(true)
        if(rig.reduced){rig.pos=[12,-41.7,199];rig.enterInner()}
      }
      return
    }
    if(action==='enter')goBelow(0)
    else if(action==='leave')goBelow(-1)
    else if(action.startsWith('fork'))book('route')
    else if(action.startsWith('vault')){
      const index=Number(action.at(-1))
      setFound(f=>({...f,vaults:[...new Set([...(f.vaults||[]),index])]}))
      if(rig.audible)audio.current?.echo(5)
      book(action)
    }
    else if(action.startsWith('asterra')){
      const index=Number(action.at(-1))
      setFound(f=>({...f,asterra:[...new Set([...(f.asterra||[]),index])]}))
      book(action)
    }
    else if(action.startsWith('relay')){
      const index=Number(action.at(-1))
      setFound(f=>({...f,relays:[...new Set([...(f.relays||[]),index])]}))
      if(rig.audible)audio.current?.echo(index===6?5:4)
      book(action)
    }
    else if(action.startsWith('skull')){
      const index=Number(action.at(-1))
      setFound(f=>({...f,bones:[...new Set([...f.bones,index])]}))
      if(rig.audible)audio.current?.echo(4)
      book(action)
    }
    else if(action.startsWith('record')){
      const n=Number(action.at(-1))+4*Number(mars)
      if(!found.read.includes(n))setFound(f=>({...f,read:[...new Set([...f.read,n])]}))
      if(rig.audible)audio.current?.echo(n)
      book(n)
    }
  }
  const [passage,setPassage]=useState(null),[gate,setGate]=useState(0)

  const [unlocked,unlock]=useState(()=>{
    if(mars)return true
    try{return localStorage.getItem('atlantis.ares')==='open'}catch{return false}
  })
  rig.unlocked=unlocked;rig.onGate=setGate
  rig.goal=regionOf(waypoint)===regionOf(rig)?waypoint?.pos:null
  const [near,setNear]=useState(false),[driving,setDriving]=useState(false)
  rig.setNear=setNear
  rig.reduced=reduced
  rig.proof=found.proof||0
  rig.onProof=proof=>{
    rig.proof=proof
    setFound(f=>({...f,proof}))
    if(proof===2){
      setNotice('Field report unlocked · J')
      clearTimeout(flash.current)
      flash.current=setTimeout(()=>setNotice(''),3200)
      if(rig.audible)audio.current?.echo(4)
    }
  }
  rig.onKnockout=()=>{setHidden(false);setOpen(false)}
  rig.noise=(...args)=>{if(rig.audible)audio.current?.sound(...args)}
  if(open||page!==null||hidden)rig.hunt.scoped=false
  rig.menu=!!(diving||loading||open||atlas||passage||page!==null)
  if(rig.menu){rig.hunt.trigger=false;rig.holdStart=null}
  rig.shoot=()=>{if(!loading&&!open&&!atlas&&!passage)fire(rig)}
  function vehicle(){
    if(loading||!board(rig))return
    setDriving(rig.driving);setOpen(false);setGate(0);setAction('')
    rig.gateDistance=0;rig.station=null
  }
  const [notice,setNotice]=useState('')
  const flash=useRef()
  const SkyIcon=skyIcons[settings.day]
  function sky(i){
    if(settings.weather!==2)previous.current=settings.weather
    setting('weather',i)
  }
  function quickRain(){
    if(polar){setting('snow',settings.snow?0:1);setOpen(!settings.snow?'sky':false);return}
    const on=settings.weather!==2
    sky(on?2:previous.current)
    setOpen(on?'sky':false)
  }
  function togglePerspective(){
    if(loading||rig.flight||rig.crossing||rig.driving)return
    perspective(rig,!third,true)
    setThird(!third);setOpen(false)
    setNotice(third?'First person':'Third person')
    clearTimeout(flash.current)
    flash.current=setTimeout(()=>setNotice(''),1150)
  }
  function showMap(){
    if(cave){book('route');return}
    if(loading||rig.diveRoute||rig.flight||rig.crossing)return
    setOpen(false);setHidden(false)
    clearTimeout(timer.current)
    cover.current.classList.remove('covering')
    rig.keys.clear();rig.extra=0;rig.lift=0;rig.stick=[0,0]
    rig.flight={out:true,u:0,duration:1280,still:reduced,sequence:performance.now()}
    setAtlas('arrive')
  }
  function closeMap(index){
    const current=rig.flight
    if(!current?.out)return
    const here=regionOf(rig)
    if(typeof index==='number')switchTo(index,true)
    const area=regionOf(rig)
    // Keep the actual panned, zoomed chart under the crossfade, even
    // if the player browsed another world and then cancelled travel.
    const view=rig.charts?.[area]||{x:rig.pos[0],z:rig.pos[2],s:2,inner:!!rig.inner,deep:!!rig.deep,mars:!!rig.mars}
    rig.flight={out:false,u:current.u,duration:1290,sequence:performance.now(),view,
      ready:here===area&&index==null&&!current.still,
      finish:()=>{
        rig.flight=null;setAtlas('')
        mapButton.current?.focus({preventScroll:true})
      }}
    setAtlas('depart')
  }
  function photograph(){
    setOpen(false)
    const evidence=!rig.proof&&framedGiant(rig)
    const missed=!evidence&&rig.mars&&!rig.cave&&!rig.proof&&rig.hunt.range<46
    rig.takePhoto=ok=>{
      if(ok&&evidence)rig.onProof(1)
      setNotice(!ok?'Capture unavailable':evidence?'Giant captured · Retreat beyond 45 m':missed?'Frame the giant’s head and chest':'Photo captured')
      clearTimeout(flash.current)
      flash.current=setTimeout(()=>setNotice(''),1900)
    }
  }
  rig.settings={...settings,polar,cold:!inner&&!mars&&!deep&&!cave?coldness(rig.pos[0],rig.pos[2]):0,rainWeather:settings.weather,weather:polar?(settings.snow?1:0):settings.weather}
  rig.onDepth=under=>audio.current?.adjust(rig.cave?4:rig.mars?3:rig.inner&&!rig.under?1:under?2:(rig.id===2?0:rig.id),rig.audible,waveScale(rig.settings),rig.inner?0:rig.settings.polar?3:rig.settings.weather,rig.settings.polar?rig.settings.snow:rig.settings.rain)
  const setting=(key,value)=>{
    if(key==='day'&&value!==settings.day&&!reduced)rig.lightingUntil=performance.now()+2750
    setSettings(prev=>({...prev,[key]:value}))
  }
  const ready=useCallback(st=>{
    if(st===pending.current&&cover.current){cover.current.classList.remove('covering');setLoading(false)}
  },[])
  const activity=useCallback(()=>setOpen(false),[])
  function reset(){switchTo(rig.point)}
  const switchTo=useCallback((index,fromMap=false)=>{
    const place=places[index],i=place.id
    function arrive(){
      setDriving(false);setNear(false);setPoint(index);setGate(0);setAction('');showPage(null)
      if(regionOf(rig)!==regionOf(place))setWaypoint(null)
      positionRig(rig,index)
      if(new URLSearchParams(location.search).has('site')){
        const url=new URL(location.href)
        url.searchParams.set('site',place.key)
        history.replaceState(null,'',url)
      }
      rig.onDepth(rig.under)
    }
    setOpen(false)
    clearTimeout(timer.current)
    pending.current=i
    if(fromMap){shown.current=i;arrive();setId(i);return}
    if(i===shown.current||rig.cave||place.cave){
      cover.current.classList.remove('covering')
      arrive()
      return
    }
    cover.current.classList.add('covering')
    timer.current=setTimeout(()=>{
      shown.current=i
      arrive()
      setId(i)
    },reduced?0:340)
  },[rig])
  function crossGate(polar=false){
    polar=polar===true
    if(rig.crossing||rig.flight||loading||rig.deep)return
    rig.crossing=true;rig.keys.clear();rig.lift=0;rig.stick=[0,0];rig.extra=0
    const target=polar?places.indexOf(rig.inner?reaches[0]:underlands[0]):rig.mars?portalIndex:marsIndex
    setHidden(false);setOpen(false);setGate(0);setNotice('')
    if(rig.audible)audio.current?.passage()
    clearTimeout(timer.current)
    const trip={polar,toMars:polar?!rig.inner:!rig.mars,reduced,
      eye:rig.eye?[...rig.eye,rig.fov]:null,ready:false,
      covered(){
        if(target===marsIndex){
          unlock(true)
          try{localStorage.setItem('atlantis.ares','open')}catch{}
        }
        rig.surfaceReady=site=>{
          if(site!==target)return
          rig.surfaceReady=null
          trip.ready=true
        }
        switchTo(target,true)
      },
      finish(){
        rig.crossing=false;setPassage(null)
        scene.current?.focus({preventScroll:true})
      }
    }
    setPassage(trip)
  }
  rig.crossGate=crossGate
  rig.enterInner=()=>{stopDive();crossGate(true)}
  function toggleSound(){
    if(!audio.current)audio.current=ocean()
    audio.current.adjust(rig.cave?4:rig.mars?3:rig.inner&&!rig.under?1:rig.under?2:(rig.id===2?0:rig.id),!sound,waveScale(settings),inner?0:polar?3:settings.weather,polar?settings.snow:settings.rain)
    setSound(!sound)
  }
  async function toggleFull(){
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(document.documentElement.requestFullscreen){
      try{await document.documentElement.requestFullscreen();return}catch{}
    }
    setHidden(true)
    setOpen(false)
  }
  useEffect(()=>{
    function sync(){setFull(!!document.fullscreenElement)}
    function visibility(){audio.current?.adjust(rig.cave?4:rig.mars?3:rig.inner&&!rig.under?1:rig.under?2:(rig.id===2?0:rig.id),!document.hidden&&rig.audible,waveScale(rig.settings),rig.inner?0:rig.settings.polar?3:rig.settings.weather,rig.settings.polar?rig.settings.snow:rig.settings.rain)}
    const detach=attachControls(scene.current,rig,activity)
    document.addEventListener('fullscreenchange',sync)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{clearTimeout(timer.current);clearTimeout(flash.current);detach();document.removeEventListener('fullscreenchange',sync);document.removeEventListener('visibilitychange',visibility);audio.current?.dispose()}
  },[])
  useEffect(()=>{
    rig.audible=sound
    audio.current?.adjust(rig.cave?4:rig.mars?3:rig.inner&&!rig.under?1:rig.under?2:(rig.id===2?0:rig.id),sound,waveScale(settings),inner?0:polar?3:settings.weather,polar?settings.snow:settings.rain)
  },[id,mars,inner,cave,sound,polar,settings.snow,settings.water,settings.weather,settings.rain])
  useEffect(()=>{
    function keys(e){
      if(diving){if(e.key==='Escape'||e.code==='KeyX'&&!e.repeat)stopDive();return}
      if(rig.crossing||e.altKey||e.ctrlKey||e.metaKey)return
      if(page!==null){
        if(e.key==='Escape'||e.code==='KeyG'||e.code==='KeyJ'||e.code==='KeyX'){
          e.preventDefault();if(!e.repeat)showPage(null)
        }
        return
      }
      if(atlas){if(e.key==='Escape'||(e.code==='KeyG'&&e.target.tagName!=='INPUT')){e.preventDefault();closeMap()}return}
      if(e.key==='Escape'){if(rig.hunt.scoped)aim(rig);setHidden(false);setOpen(false);return}
      if(e.target.tagName==='INPUT')return
      if(e.key==='Home'||e.key==='0'){reset();e.preventDefault();return}
      if(e.repeat)return
      if(mars&&!cave&&!loading&&!open&&!passage){
        if(e.code==='KeyC'){launch(rig);return}
        if(e.code==='KeyU'){switchGun(rig);return}
        if(e.code==='KeyY'){commandSquad(rig);return}
        if(e.code==='KeyQ'){scene.current?.focus({preventScroll:true});aim(rig);return}
        if(e.code==='KeyR'){reload(rig);return}
        if(e.key==='Enter'&&!(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))){e.preventDefault();rig.hunt.trigger=cannon(rig.hunt);fire(rig);return}
      }
      if(e.code==='KeyT'&&!loading)switchTo(9)
      if(e.code==='KeyV')togglePerspective()
      if(e.code==='KeyZ')vehicle()
      if(e.code==='KeyJ')book('book')
      if(e.code==='KeyX'){if(action)interact();else if(gate)crossGate();else if(!loading&&!open)pickup(rig);return}
      if(/^[1-9]$/.test(e.key)){
        const n=Number(e.key)-1
        if(inner){if(underlands[n])switchTo(places.indexOf(underlands[n]))}
        else if(!mars||n<marsSites.length)switchTo(n+(mars?marsIndex:0))
      }
      if(e.code==='KeyL'){setHidden(false);setOpen(open==='lens'?false:'lens')}
      if(e.code==='KeyG')showMap()
      if(e.code==='KeyR'){setHidden(false);if(!inner&&!deep&&!mars&&!cave)quickRain()}
      if(e.code==='KeyI'){setHidden(false);setting('showFPS',!settings.showFPS)}
      if(e.code==='KeyB'){setting('post',!settings.post)}

      if(e.key.toLowerCase()==='m')toggleSound()
      if(e.key.toLowerCase()==='f')toggleFull()
      if(e.key.toLowerCase()==='h'){setHidden(h=>!h);setOpen(false)}
      if(e.code==='KeyK')photograph()
      if(e.code==='KeyP'){
        e.preventDefault();setting('paused',!settings.paused)
      }
    }
    function stopFiring(e){if(e.key==='Enter')rig.hunt.trigger=false}
    document.addEventListener('keyup',stopFiring)
    function outside(e){if(!controls.current?.contains(e.target)&&!e.target.closest('.map-button,.photo-tools'))setOpen(false)}
    document.addEventListener('keydown',keys);document.addEventListener('pointerdown',outside)
    return ()=>{document.removeEventListener('keyup',stopFiring);document.removeEventListener('keydown',keys);document.removeEventListener('pointerdown',outside)}
  })
  const fallback=<SoftwareScene key={modelEpoch} id={id} ready={ready} rig={rig}/>
  return <main className={(hidden||diving?'clean':atlas?'mapping':'')+(passage?' transiting':'')+(inner?' inner-world':'')+(mars?' martian':'')+(cave?' cavern':'')}>
    <div ref={scene} tabIndex={-1} onContextMenu={e=>{if(mars&&rig.hunt.armed&&!cave&&!open){e.preventDefault();scene.current?.focus({preventScroll:true});aim(rig)}}} className="viewport" role="region" aria-label={places[point].title+'. Drag to look. Move with WASD or the arrow keys. '+(mars||cave?'Press E to jump. ':'Hold Q to dive, E to rise. ')+'Press V for third person. Press Home to reset.'}
      style={{filter:settings.light!==100?'brightness('+settings.light+'%)':'none'}}>
      {modelReport&&(canRender&&!forceCPU?<Catch key={modelEpoch} other={fallback}><Suspense fallback={null}><Scene quality={settings.quality} id={id} rig={rig} ready={ready} onFailure={recoverGPU}/></Suspense></Catch>:fallback)}
      <canvas ref={el=>rig.mist=el} className="drizzle" aria-hidden="true"/>
    </div>
    <div className="veil"  ref={cover}/>
    <div className="shade"/>
    {!hidden&&settings.grid&&<div className="framing" aria-hidden="true"/>}
    {notice&&!atlas&&<div className="notice" role="status">{notice.includes('person')?<PersonStanding size={18}/>:<Camera size={17}/>}{notice}</div>}
    {loading&&<div className="loading"><img src="/crest.svg" alt=""/><span>{!modelReport?'Loading 3D models':inner?'Entering Hollow Earth':mars?'Entering Ares Basin':deep?'Descending to Titanic':'Entering Atlantis'}</span></div>}
    {!loading&&!atlas&&!hidden&&(modelReport?.missing.length>0||textureError)&&<button className="glass model-retry" onClick={retryModels} role="status"><RotateCcw size={16}/> {modelReport?.missing.length>0?modelReport.missing.length+' models unavailable':'Model texture unavailable'} · Retry</button>}
    {diving&&<button className="gate-action polar-action" onClick={stopDive}><ChevronsDown size={20}/><span>Polar descent <strong ref={el=>rig.depthGauge=el}/><small>Tap to stop</small></span><kbd>Esc</kbd></button>}
    {!diving&&!hidden&&!atlas&&<SwimControls rig={rig}/>}
    {waypoint!==null&&!diving&&!hidden&&!atlas&&<button className="waypoint" aria-label="Clear waypoint" title="Clear waypoint" onClick={()=>setWaypoint(null)}>
     <span ref={el=>rig.guide=el}><Navigation2 size={18} fill="currentColor"/></span>{waypoint.title}
     <b ref={el=>rig.remaining=el}/><X size={14}/>
    </button>}
    {settings.paused&&!atlas&&!hidden&&<button className="resume" onClick={()=>setting('paused',false)}><Play size={15}/>Resume motion</button>}
    {settings.showFPS&&!atlas&&!hidden&&<div className="perf-readout">
      <Activity size={18}/><div><span ref={el=>rig.monitor=el}/><small ref={el=>rig.info=el}/></div>
    </div>}
    {page!==null&&<Ledger page={page} setPage={showPage} found={found} activate={activate} rig={rig} read={found.read} close={()=>showPage(null)} jump={goBelow} exit={()=>goBelow(-1)}/>}
    {!diving&&action&&!passage&&!atlas&&!hidden&&!open&&page===null&&<ChamberPrompt key={action} code={action} mars={mars} read={found.read} onClick={interact}/>}
    {mars&&!cave&&!hidden&&!atlas&&!passage&&!open&&page===null&&<>
      <HuntHUD retry={()=>{rig.hunt=newHunt();setHidden(false);switchTo(places.findIndex(s=>s.key==='queen'));rig.hudChange?.()}} rig={rig} blocked={gate||action||loading} go={key=>{switchTo(places.findIndex(s=>s.key===key));scene.current?.focus({preventScroll:true})}}/>
      <div ref={el=>rig.alert=el} className="sighting" hidden>
        <div><Activity size={17}/><strong ref={el=>rig.sense=el}/><span ref={el=>rig.range=el}/></div>
        <i><b ref={el=>rig.alertBar=el}/></i>
        <button onClick={()=>found.proof?book('book'):photograph()} title={found.proof?'Field journal (J)':'Take a photo (K)'}><Camera size={15}/><span ref={el=>rig.objective=el}/></button>
      </div>
      {(near||driving)&&!action&&!gate&&<button className={'gate-action vehicle'+(driving?' driving':'')} onClick={vehicle}>
        <Truck size={23}/><span>{driving?'Exit rover':'Drive rover'}<small>{driving?<><b ref={el=>rig.speedLabel=el}/> · Space to brake</>:'Six-wheel survey vehicle'}</small></span><kbd>Z</kbd>
      </button>}
    </>}
    {gate>0&&!passage&&!atlas&&!hidden&&<button className="gate-action" onClick={crossGate}>
      <Orbit size={23}/><span>{mars?'Return to Atlantis':'Cross to Mars'}<small>Star Gate · {gate} m</small></span><kbd>X</kbd>
    </button>}
    {passage&&<Crossing trip={passage}/>}
    <header className="hud" inert={diving||!!atlas||!!passage}>
      <div className="brand"><img src="/crest.svg" alt=""/><div><h1>{inner?'Hollow Earth':mars?'Mars':deep?'RMS Titanic':beyond?'Asterra':'Atlantis'}</h1><div>{inner?places[point].title:cave?tunnels[+mars].title:mars?'Ares Basin':deep?'North Atlantic':beyond?'Beyond the ice wall':polar?'Antarctic Ocean':'The Lost Cove'}</div></div></div>
      {!inner&&!deep&&!cave&&!mars&&!open&&!loading&&(!action||polar||beyond)&&<button className="polar-link glass" onClick={()=>switchTo(places.indexOf(beyond?reaches[0]:polar?asterraSites[0]:reaches[0]))}>{polar&&!beyond?<Mountain size={17}/>:<Snowflake size={17}/>} {beyond?'Return to Antarctica':polar?'Beyond the wall':'Antarctic Ocean'}</button>}
      <div className="tools" ref={controls}>
        {deep||cave?<div className="climate glass">
          <button className="round sky-switch lamp-key" aria-label="Adjust lights" title="Adjust dive lights (L)" onClick={()=>setOpen(open==='lens'?false:'lens')}><Flashlight size={19}/><span>Lights · {Math.round(settings.lamp*100)}%</span></button>
        </div>:<div className="climate glass">
        <button className={'round sky-switch'+(open==='sky'?' active':'')} aria-label="Time and weather" title="Time and weather" aria-expanded={open==='sky'} onClick={()=>setOpen(open==='sky'?false:'sky')}>
          <SkyIcon size={21} strokeWidth={1.8}/><span>{skies[settings.day]}</span><ChevronDown size={15}/>
        </button>
        {polar?<button aria-label="Toggle snow" aria-pressed={!!settings.snow} title="Toggle snow (R)" className="rain-key" onClick={quickRain}><Snowflake size={20}/><span>Snow</span></button>:!mars&&!inner&&<button aria-label="Toggle rain" aria-pressed={settings.weather===2} title="Toggle rain (R)" className="rain-key" onClick={quickRain}><CloudRain size={20}/><span>Rain</span></button>}
        </div>}
        {open==='sky'&&<section className="panel sky-panel" aria-label="Time and weather">
          <div className="panel-head"><h2>{inner?'Inner sun':mars?'Martian sky':'Sky & weather'}</h2><button className="small" onClick={()=>setOpen(false)} aria-label="Close sky options"><X size={18}/></button></div>
          <SkyOptions mars={mars} label="Time of day" items={skies} icons={skyIcons} value={settings.day} set={i=>setting('day',i)}/>
          {inner?null:polar?<div className="rainfall">
            <Range icon={Snowflake} label="Snowfall" value={Math.round(settings.snow*100)} min={0} max={160} set={v=>setting('snow',v/100)}/>
            <div className="rain-presets">{['Flurries','Steady','Blizzard'].map((n,i)=><button key={n} aria-pressed={settings.snow===[.32,1,1.6][i]} onClick={()=>setting('snow',[.32,1,1.6][i])}>{n}</button>)}</div>
            {rig.under&&<button className="panel-action" onClick={()=>switchTo(places.indexOf(reaches[0]))}><Snowflake size={18}/>Return to the ice arch</button>}
            {settings.paused&&<button className="panel-action" onClick={()=>setting('paused',false)}><Play size={16}/>Resume motion</button>}
          </div>:mars?<Range icon={Wind} label="Atmospheric dust" min={20} max={230} value={Math.round(settings.dust*100)} set={v=>setting('dust',v/100)}/>:<SkyOptions label="Weather" items={weather} icons={weatherIcons} value={settings.weather} set={sky}/>}
          {!polar&&!inner&&!mars&&settings.weather===2&&<div className="rainfall"><Range icon={CloudRain} label="Rainfall" value={Math.round(settings.rain*100)} min={10} max={150} set={v=>setting('rain',v/100)}/>
            <div className="rain-presets">{['Drizzle','Steady','Downpour'].map((n,i)=><button key={n} aria-pressed={settings.rain===[.3,1,1.5][i]} onClick={()=>setting('rain',[.3,1,1.5][i])}>{n}</button>)}</div>
            {rig.under&&<button className="panel-action" onClick={()=>switchTo(0)}><Waves size={18}/>See the rain at the surface</button>}
            {settings.paused&&<button className="panel-action" onClick={()=>setting('paused',false)}><Play size={16}/>Resume motion</button>}
          </div>}
        </section>}
        {open==='lens'&&<section className="panel lens-panel" aria-label="Lens and lighting">
          <div className="panel-head"><h2>Lens &amp; lighting</h2><button className="small" onClick={()=>setOpen(false)} aria-label="Close lens panel"><X size={18}/></button></div>
          {deep||cave?<Range icon={Flashlight} label={cave?'Headlamp':'Dive lights'} max={160} value={Math.round(settings.lamp*100)} set={v=>setting('lamp',v/100)}/>:<Toggle icon={SunMedium} label="Global illumination" checked={settings.gi} change={()=>setting('gi',!settings.gi)}/>}
          <Toggle icon={Layers} label="Post-processing" checked={settings.post} change={()=>setting('post',!settings.post)}/>
          <fieldset disabled={!settings.post}>
            <div className="choices looks" role="group" aria-label="Color grade">
              {['Neutral','Natural','Cinema'].map((name,i)=><button key={i} aria-pressed={i===settings.look} onClick={()=>setting('look',i)}>{name}</button>)}
            </div>
            <Range icon={Sunrise} label="Bloom" max={100} value={Math.round(settings.bloom*100)} set={v=>setting('bloom',v/100)}/>
            {!deep&&!cave&&<Range icon={SunMedium} label="Sun rays & flare" value={Math.round(settings.flare*100)} set={v=>setting('flare',v/100)}/>}
            <Range icon={Wind} label="Motion blur" max={120} value={Math.round(settings.motion*100)} set={v=>setting('motion',v/100)}/>
            <Range icon={Aperture} label="Depth of field" max={100} value={Math.round(settings.dof*100)} set={v=>setting('dof',v/100)}/>
            <Toggle icon={Focus} label="Autofocus" checked={settings.autoFocus} change={()=>setting('autoFocus',!settings.autoFocus)}/>
            {!settings.autoFocus&&<Range icon={Focus} label="Focus distance" suffix=" m" min={1} max={100} value={settings.focus} set={v=>setting('focus',v)}/>}
          </fieldset>
          <div className="divider"/>
          <Range icon={ZoomIn} label="Zoom" min={70} max={260} value={settings.zoom} set={v=>setting('zoom',v)}/>
          <Toggle icon={Grid3x3} label="Framing grid" checked={settings.grid} change={()=>setting('grid',!settings.grid)}/>
          <div className="divider"/>
          <button className="panel-action" onClick={()=>setSettings(s=>({...s,...defaultLens}))}><RotateCcw size={17}/>Reset lens</button>
          <button className="shutter" onClick={photograph}><Camera size={17}/>Take photo<kbd>K</kbd></button>
        </section>}
        <div className="utility glass">
        {!cave&&!deep&&<button className="round records-button" aria-label="Field journal" title="Field journal (J)" onClick={()=>book('book')}><BookOpen size={19}/></button>}
        <Round icon={sound?Volume2:VolumeX} name={sound?'Mute sound (M)':'Enable sound (M)'} onClick={toggleSound} extra={{'aria-pressed':sound}}/>
        <div className="settings">
          <Round icon={SlidersHorizontal} name="Environment settings" active={open==='settings'} extra={{'aria-expanded':open==='settings'}} onClick={()=>setOpen(open==='settings'?false:'settings')}/>
          {open==='settings'&&<section className="panel" aria-label="Environment settings">
            <div className="panel-head"><h2>Environment</h2><button className="small" onClick={()=>setOpen(false)} aria-label="Close settings"><X size={18}/></button></div>
            <div className="tabbar">{['Water','Display','Controls'].map(n=><button key={n} onClick={()=>setTab(n)} aria-pressed={n===tab}>{cave&&n==='Water'?'Cave':mars&&n==='Water'?'Surface':n}</button>)}</div>
            {tab==='Water'&&deep&&<>
              <Range icon={Flashlight} label="Dive lights" max={160} value={Math.round(settings.lamp*100)} set={v=>setting('lamp',v/100)}/>
              <Range icon={Droplets} label="Water clarity" min={40} max={180} value={Math.round(settings.clarity*100)} set={v=>setting('clarity',v/100)}/>
              <button className="panel-action" onClick={showMap}><Ship size={17}/>Explore wreck sites<kbd>G</kbd></button>
              <button className="panel-action" onClick={()=>switchTo(0)}><Waves size={17}/>Return to Lost Cove<kbd>1</kbd></button>
            </>}
            {tab==='Water'&&cave&&<>
              <Range icon={Flashlight} label="Headlamp" max={160} value={Math.round(settings.lamp*100)} set={v=>setting('lamp',v/100)}/>
              <button className="panel-action" onClick={showMap}><MapIcon size={18}/>Cave survey<kbd>G</kbd></button>
              <button className="panel-action" onClick={()=>book('book')}><BookOpen size={18}/>Field journal<kbd>J</kbd></button>
            </>}
            {tab==='Water'&&mars&&!cave&&<>
              <Range icon={Wind} label="Atmospheric dust" min={20} max={230} value={Math.round(settings.dust*100)} set={v=>setting('dust',v/100)}/>
              <button className="panel-action" onClick={()=>switchTo(marsIndex)}><Crosshair size={18}/>Rifle supply case<kbd>1</kbd></button>
              <button className="panel-action" onClick={()=>{rig.hunt=newHunt();setOpen(false);switchTo(marsIndex)}}><RotateCcw size={18}/>Restart hunt</button>
              <button className="panel-action" onClick={()=>switchTo(returnIndex)}><Orbit size={18}/>Find return gate<kbd>6</kbd></button>
              <button className="panel-action" onClick={showMap}><Mountain size={18}/>Explore Ares Basin<kbd>G</kbd></button>
            </>}
            {tab==='Water'&&!deep&&!mars&&!cave&&<>
            <Range icon={Waves} label="Wave strength" value={Math.round(settings.water*100)} set={n=>setting('water',n/100)}/>
            <Range icon={Droplets} label="Water clarity" min={40} max={180} value={Math.round(settings.clarity*100)} set={v=>setting('clarity',v/100)}/>
            <Range icon={WavesLadder} label="Sea foam" min={0} max={200} value={Math.round(settings.foam*100)} set={v=>setting('foam',v/100)}/>
            <div className="divider"/>
            <Toggle icon={Fish} label="Wildlife" checked={settings.animals} change={()=>setting('animals',!settings.animals)}/>
            <button className="panel-action" onClick={()=>setSettings(s=>({...s,water:1,clarity:1,foam:1,animals:true}))}><RotateCcw size={17}/>Reset water</button></>}
            {tab==='Display'&&<>
            <Range icon={SunMedium} label="Brightness" value={settings.light} min={50} max={130} set={n=>setting('light',n)}/>
            <div className="divider"/>
            <div className="quality" role="group" aria-label="Render quality">
              <div>Render quality</div>
              <div className="choices looks">
              {['Fast','Balanced','High'].map((name,i)=><button key={name} aria-pressed={i===settings.quality} onClick={()=>setting('quality',i)}>{name}</button>)}
              </div>
            </div>
            <Toggle icon={SlidersHorizontal} label="Adaptive resolution" checked={settings.adaptive} change={()=>setting('adaptive',!settings.adaptive)}/>
            {canRender&&<Toggle icon={Activity} label="Compatibility renderer (CPU)" checked={forceCPU} change={()=>switchRenderer(!forceCPU)}/>}
            {gpuFailure&&<small role="status">Graphics driver fallback active. All objects remain enabled.</small>}
            <Toggle icon={Activity} label="Performance stats" checked={settings.showFPS} change={()=>setting('showFPS',!settings.showFPS)}/>
            {canRender&&<Toggle icon={Wind} label="Camera drift" checked={settings.drift} change={()=>setting('drift',!settings.drift)}/>}
            <button className="panel-action" onClick={()=>setOpen('lens')}><Aperture size={17}/>Lens &amp; lighting<kbd>L</kbd></button>
            </>}
            {tab==='Controls'&&<><div className="instructions"><div>Move <kbd>W A S D</kbd></div><div>Look around <kbd>Drag</kbd></div>{mars||cave?<div>Jump <kbd>E</kbd></div>:<div>Dive / rise <kbd>Q / E</kbd></div>}<div>Field journal <kbd>J</kbd></div><div>Interact <kbd>X</kbd></div>{mars&&!cave&&<><div>Enter or exit rover <kbd>Z</kbd></div><div>Drive and steer <kbd>W A S D</kbd></div><div>Brake <kbd>Space</kbd></div><div>Take rifle at basin <kbd>X</kbd></div><div>Scope <kbd>Q</kbd></div><div>Hold fire <kbd>Click / Enter</kbd></div><div>Guided missile <kbd>C</kbd></div><div>Swap machine gun / cannons / rifle <kbd>U</kbd></div><div>Reload <kbd>R</kbd></div><div>Squad hold / regroup <kbd>Y</kbd></div></>}<div>Move faster <kbd>Shift</kbd></div><div>Third person <kbd>V</kbd></div><div>Follow distance <kbd>Scroll</kbd></div><div>Map / lens <kbd>G / L</kbd></div><div>Titanic <kbd>T</kbd></div>{!deep&&!mars&&!cave&&<div>{polar?'Snow':'Rain'} <kbd>R</kbd></div>}<div>Photo <kbd>K</kbd></div><div>Performance stats <kbd>I</kbd></div><div>Post-processing <kbd>B</kbd></div></div>
            <a href="/credits.txt" target="_blank" rel="noopener" style={{fontSize:12,color:'inherit'}}>Model credits</a>
            <Toggle icon={PersonStanding} label="Armored character" checked={third} change={togglePerspective}/>
            <div className="touch-guide">Drag the scene to look around. Move with the left stick and use the two side buttons to dive or rise.</div>
            <div className="divider"/>
            <button className="panel-action" onClick={()=>setting('paused',!settings.paused)}>{settings.paused?<Play size={17}/>:<Pause size={17}/>}{settings.paused?'Resume motion':'Pause motion'}<kbd>P</kbd></button>
            <button className="panel-action" onClick={()=>{setHidden(true);setOpen(false)}}><EyeOff size={17}/>Hide controls<kbd>H</kbd></button>
            <button className="panel-action" onClick={reset}><RotateCcw size={17}/>Reset view<kbd>Home</kbd></button></>}
          </section>}
        </div>
        <Round icon={full?Minimize:Maximize} name={full?'Exit fullscreen (F)':'Fullscreen (F)'} onClick={toggleFull}/>
        </div>
      </div>
    </header>
    <footer className="hud" inert={diving||!!atlas||!!passage}>
      <div className="locate">
        {(third||mars)&&!cave?<button className="radar" aria-label="Open local map" onClick={showMap}>
          <div style={inner?{backgroundImage:"url(/inner-chart.webp)"}:mars?{backgroundImage:"url(/mars-chart.webp)"}:deep?{backgroundImage:"url(/wreck-chart.webp)"}:{backgroundImage:"url(/earth-chart-v24.webp)"}} ref={el=>rig.radar=el}/><Navigation2 ref={el=>rig.arrow=el} fill="#67fff0" size={18}/>
          {mars&&<><i className="heat" hidden ref={el=>rig.dot=el}/><i className="truck-dot" hidden ref={el=>rig.truckDot=el}/></>}
          <em ref={el=>rig.blip=el}/><span>N</span>
        </button>:<Compass rig={rig} onClick={reset}/>}
        <button ref={mapButton} className="map-button" aria-expanded={!!atlas} onClick={showMap} title="Map (G)" aria-label={cave?"Cave survey":"Expedition map"}>
          <span><MapIcon size={18} strokeWidth={1.8}/>Map<kbd>G</kbd></span>
          <b ref={el=>rig.bearing=el}/>
        </button>
      </div>
      {cave?<UndergroundControls rig={rig} journal={()=>book('book')} close={()=>goBelow(-1)} reached={reached}/>:<nav aria-label="Viewpoints">
        {inner?[0,1,2,6].map((i,k)=>{
          const st=underlands[i],Icon=[SunMedium,TreePalm,Landmark,ChevronsUp][k]
          return <button key={st.key} onClick={()=>switchTo(places.indexOf(st))} aria-pressed={places[point]===st} title={st.title+' ('+(i+1)+')'}>
            <img src={'/view-'+st.key+'-0.webp'} alt=""/><span><Icon size={17}/>{['Sunwell','Forest','Temple','Lift'][k]}</span>
          </button>
        }):mars?[0,1,2,5].map((i,k)=>{
          const st=marsSites[i],Icon=[Mountain,Truck,Radius,Orbit][k]
          return <button key={st.key} onClick={()=>switchTo(marsIndex+i)} aria-pressed={point===marsIndex+i} title={st.title+' ('+(i+1)+')'}>
            <img src={'/view-'+st.key+'-0.webp'} alt=""/><span><Icon size={17}/>{['Basin','Rover','Crater','Gate'][k]}</span>
          </button>
        }):<>{stations.map((st,i)=>{
          const Icon=icons[i],current=i===point
          return <button key={st.key} onClick={()=>switchTo(i)} aria-pressed={current} title={st.title+' ('+(i+1)+')'}>
            <img src={'/view-'+st.key+'-0.webp'} alt=""/>
            <span><Icon size={17} strokeWidth={1.8}/>{i===2?<><span className="long-name">{st.title}</span><span className="short-name">City</span></>:st.title}</span>
          </button>
        })}
        <button aria-pressed={deep} onClick={()=>switchTo(9)} title="RMS Titanic (T)">
          <img src="/view-titanic-0.webp" alt=""/>
          <span><Ship size={17} strokeWidth={1.8}/>Titanic</span>
        </button></>}
      </nav>}
      <div className="photo-tools glass">
        <button className={'round view-toggle'+(third?' active':'')} disabled={driving} aria-pressed={third} aria-label="Armored character" title="Third person (V)" onClick={togglePerspective}>
          <PersonStanding size={22}/><span>3rd person</span>
        </button>
        <button className={'round lens-button'+(open==='lens'?' active':'')} aria-label="Lens and lighting" title="Lens and lighting (L)" aria-expanded={open==='lens'} onClick={()=>setOpen(open==='lens'?false:'lens')}>
          <Aperture size={21} strokeWidth={1.8}/><span>Lens</span>
        </button>
        <Round icon={Camera} name="Take photo (K)" onClick={photograph}/>
      </div>
    </footer>
    {atlas&&<Chart rig={rig} point={point} phase={atlas} close={closeMap} mark={setWaypoint} waypoint={waypoint}/>}
    <Tide rig={rig} phase={atlas}/>
    {hidden&&<button className="round reveal" onClick={()=>setHidden(false)} aria-label="Show controls" title="Show controls (H)"><Eye size={20}/></button>}
    <div className="sr" aria-live="polite">{places[point].title}</div>
  </main>
}

createRoot(document.getElementById('root')).render(<App/>)
