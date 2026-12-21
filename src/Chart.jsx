import {outerChart} from './asterra.js'
import {ruins,chartSpan} from './redFrontier.js'
import {reaches,underlands,innerBounds,asterraSites} from './meridian.js'
import {Snowflake,SunMedium,Fish} from 'lucide-react'
import Survey from './Survey'
import {signs} from './habitats.js'
import {tunnels,interiors} from './depths.js'
import {Wind,Crown,Skull,MountainSnow,ScanLine,Triangle,ChartNoAxesCombined} from 'lucide-react'
import {frontier,regionOf,portalIndex} from './routes'
import {marsSites,fossils,marsBounds,marsFloor,datum} from './mars'
import React,{useEffect,useState,useRef} from 'react'
import {Search,Star,Mountain,Truck,Radius,Radar,Link2,Ship,ShipWheel,Compass,Unlink,Container,Fan,Ruler,Undo2,Telescope,Orbit,GalleryVerticalEnd,Route,Scan,Layers,Activity,Tags,X,Navigation2,Waves,Landmark,TreePalm,Shell,Columns3,Castle,Plus,Minus,LocateFixed,MapPin,Footprints,Anchor,Check} from 'lucide-react'
import {stations,outerSites,farSites,bounds as coveBounds,clamp,ground} from './world'
import {dives,bed,fieldBounds,chartSide} from './expedition'
import {remaining} from './navigation'
import './chart.css'

const cove=[
  {...stations[0],id:0},{...stations[1],id:1},{...stations[2],id:2},
  {title:'Gateway',key:'gate',id:0,pos:[5,1.37,4.8],yaw:.019,pitch:.253},
  {title:'Reef',key:'reef',id:2,pos:[3.4,-6.2,-17],yaw:.758,pitch:-.334},
  {title:'Sanctuary',key:'temple',id:2,pos:[1.5,-5.87,-30.6],yaw:0,pitch:-.243},...outerSites
]
export const places=[...cove,...dives,...frontier,...marsSites,...tunnels,...interiors,...fossils,...farSites,...reaches,...underlands]
const allSites=places
const signal={...frontier[2],title:'Faint signal',note:'A pulse north of the Arcade. Travel to the signal and look through the last arch.'}
const redIcons=[Mountain,Truck,Radius,Telescope,GalleryVerticalEnd,Orbit,MountainSnow,Triangle,Mountain,Mountain,Orbit,MountainSnow,Radius,Activity,Activity,Activity,Activity,Crown,Radius,GalleryVerticalEnd,Wind,Mountain,Telescope]
const overview=(mars,inner=false)=>{
 const phone=innerWidth<=840
 const w=innerWidth-(phone?24:480),h=innerHeight-(phone?331:182)
 const span=mars?894:inner?600:980
 return {x:inner?800:0,z:mars||inner?0:220,s:Math.max(mars?.23:inner?.34:.18,Math.min(w/span,h/(mars?1050:span*.92)))}
}
function Profile({points,terrain}){
 if(points.length<2)return null
 const data=[]
 for(let i=1;i<points.length;i++){
   const [u,v]=points[i-1],[x,z]=points[i]
   const n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/2))
   for(let j=0;j<n;j++)data.push(terrain(u+(x-u)*j/n,v+(z-v)*j/n))
 }
 data.push(terrain(...points.at(-1)))
 const low=Math.min(...data),high=Math.max(...data)
 const profile=data.map((v,i)=>[i*118/(data.length-1),28-26*(v-low)/Math.max(.5,high-low)].join(',')).join(' ')
 return <div className="elevation-profile"><svg viewBox="0 0 118 30" aria-label="Terrain profile"><polyline points={profile} fill="none" stroke="currentColor" strokeWidth="1.65"/></svg><small>{(high-low).toFixed(1)} m relief</small></div>
}
const coveIcons=[Waves,TreePalm,Landmark,Castle,Shell,Columns3,Telescope,Orbit,GalleryVerticalEnd]
const wreckIcons=[Ship,Anchor,ShipWheel,Unlink,Container,Compass,Fan]
const coveNames=['Lagoon','Shoreline','Sunken City','Gateway','Reef','Sanctuary','The Pharos','Star Dial','The Arcade']
const bearing=a=>(Math.round(a*180/Math.PI)%360+360)%360
const distance=(a,b)=>Math.hypot(...b.map((v,i)=>a[i]-v))
const unit=()=>Math.max(2.4,Math.min((innerWidth-(innerWidth>840?485:36))/118,(innerHeight-(innerWidth>840?146:274))/111))
const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
const initial=()=>overview(false)
// The precise survey point stays anchored under a displaced pin at low zoom.
function sector(z){
 return {x:0,z:z>158?297:z< -158?-310:z,s:Math.max(1.3,(innerHeight-(innerWidth<=840?385:190))/202)}
}
function layout(s,places){
 const spacing=innerWidth>840?46:39
 const pins=places.map(({pos:[x,,z]})=>[x*s,z*s])
 for(let k=0;k<16;k++)for(let i=0;i<pins.length;i++)for(let j=0;j<i;j++){
   const a=pins[i],b=pins[j],u=a[0]-b[0],v=a[1]-b[1],len=Math.hypot(u,v)
   if(len>=spacing)continue
   if(!len){a[0]+=spacing*.5;b[0]-=spacing*.5;continue}
   const mag=.51*(spacing-len)/len
   a[0]+=u*mag;a[1]+=v*mag;b[0]-=u*mag;b[1]-=v*mag
 }
 return pins.map(([a,b])=>[a/s,b/s])
}
function Tiles({x,z,s}){
 const tiles=[]
 if(s>8.7)for(let j=0;j<6;j++)for(let i=0;i<6;i++){
   if(Math.abs((i+.5)*288/6-148-x)*s>innerWidth*.5+25*s||
      Math.abs((j+.5)*288/6-155-z)*s>innerHeight*.5+25*s)continue
   tiles.push(<img className="survey-tile" key={i+'-'+j} alt="" draggable={false}
     style={{left:i*100/6+'%',top:j*100/6+'%'}} src={'/survey-'+i+'-'+j+'.webp'}/>)
 }
 return tiles
}
function SiteLink({site}){
 const [result,setResult]=useState('')
 const link=new URL(location.pathname,location.origin)
 link.searchParams.set('site',site.key)
 async function copy(){
   try{
     await navigator.clipboard.writeText(link.href)
     setResult('Copied')
   }catch{setResult('Select link')}
 }
 useEffect(()=>{
   if(result==='Copied'){
     const timer=setTimeout(()=>setResult(''),1900)
     return ()=>clearTimeout(timer)
   }
 },[result])
 return <>{result==='Select link'?<input className="site-url" readOnly aria-label="Location link" autoFocus onFocus={e=>e.target.select()} value={link.href} onBlur={()=>setResult('')}/>:<button className="site-link" aria-label={result||'Copy location link'} onClick={copy} title="Copy location link">{result?<Check size={16}/>:<Link2 size={17}/>}</button>}</>
}
export default function Chart({rig,point,close,phase,mark,waypoint}){
 const [region,setRegion]=useState(regionOf(rig))
 const [found,find]=useState(!!rig.scanned||point===portalIndex||rig.unlocked)
 const [relics,onlyRuins]=useState(false)
 const [query,setQuery]=useState(''),[savedOnly,filterSaved]=useState(false)
 const [saved,save]=useState(()=>{try{return new Set(JSON.parse(localStorage.getItem('atlantis.stars')||'[]'))}catch{return new Set()}})
 const [pulse,ping]=useState(0)
 const leaving=phase==='depart',area=region
 const inner=area==='inner',deep=area==='wreck',mars=area==='mars',local=area===regionOf(rig)
 const [reveal,showTunnel]=useState(()=>[0,1].map(i=>rig.seen?.[i]||allSites[point]===tunnels[i]))
 const [grades,setGrades]=useState(!!rig.charts?.[region]?.grade)
 const grade=mars&&grades
 const base=inner?underlands:deep?dives:mars?marsSites:[...cove,...farSites,...reaches,...frontier.slice(0,2),...(found?[rig.unlocked||point===portalIndex?frontier[2]:signal]:[])]
 const echoSites=inner||deep||!reveal[+mars]?base:[...base,tunnels[+mars]]
 const traces=fossils.filter((site,i)=>rig.tracker||rig.specimens.includes(i)||site===allSites[point])
 const sites=mars?[...echoSites,...traces]:echoSites
 const places=sites
 const icons=inner?[SunMedium,TreePalm,Landmark,Triangle,Mountain,Columns3,Orbit]:deep?wreckIcons:mars?[...redIcons,Landmark,Container,Telescope,Columns3,Ship,GalleryVerticalEnd,Orbit,...(reveal[1]?[ScanLine]:[]),...traces.map(()=>Skull)]:[...coveIcons,Landmark,Mountain,Waves,Orbit,Fish,Snowflake,Landmark,Orbit,Mountain,TreePalm,Columns3,MountainSnow,MountainSnow,MountainSnow,MountainSnow,...asterraSites.map((_,i)=>[MountainSnow,Landmark,Castle,Orbit,TreePalm,Skull,Telescope][i]),Landmark,Waves,...(found?[Orbit]:[]),ScanLine]
 const names=places.map((site,i)=>!inner&&!deep&&!mars&&i<9?coveNames[i]:site.title)
 const bounds=inner?innerBounds:mars?marsBounds:deep?fieldBounds:coveBounds
 const terrain=mars?marsFloor:deep?bed:ground
 const side=mars?chartSpan:deep?chartSide:inner?640:outerChart.side
 const baseX=side/2-(inner?800:0),baseZ=inner||deep||mars?side/2:outerChart.baseZ
 const getIndex=i=>allSites.findIndex(p=>p.key===places[i]?.key)
 const matches=i=>!savedOnly||saved.has(places[i].key)
 const relic=site=>ruins.find(q=>q.key===site?.key)
 const show=i=>(!relics||!!relic(places[i]))&&matches(i)&&names[i].toLowerCase().includes(query.trim().toLowerCase())
 function bookmark(site){
   const list=new Set(saved)
   if(list.has(site.key))list.delete(site.key)
   else list.add(site.key)
   save(list)
   try{localStorage.setItem('atlantis.stars',JSON.stringify([...list]))}catch{}
 }
 const [measuring,measure]=useState(false),[points,setPoints]=useState([])
 const [view,setView]=useState(()=>rig.charts?.[region]||(deep?sector(rig.pos[2]):overview(mars,inner)))
 const [depth,setDepth]=useState(!!rig.charts?.[region]?.depth)
 const [tags,setTags]=useState(rig.labelsVisible!==false)
 const [trail,setTrail]=useState(rig.trailVisible!==false)
 const [selected,select]=useState(()=>Math.max(0,places.findIndex(v=>v.key===allSites[point].key)))
 const [moving,setMoving]=useState(false)
 const [custom,setCustom]=useState(waypoint?.key==='pin'?waypoint:null)
 const tap=useRef()
 const root=useRef(),touch=useRef(new Map()),focus=useRef()
 const {x,z,s}=view
 const offsets=layout(s,places)
 if(!leaving){
   rig.survey={x,z,s,depth,deep,mars,grade,inner}
   rig.charts??={}
   rig.charts[region]=rig.survey
 }
 rig.trailVisible=trail;rig.labelsVisible=tags
 const [ax,,az]=rig.pos
 const choice=places[selected]||custom||places[0],Icon=icons[selected]||MapPin,isMarked=waypoint===choice
 const [,cy]=choice.pos
 function at(a,b){return {left:'calc(50% + '+(a-x)*s+'px)',top:'calc(50% + '+(b-z)*s+'px)'}}
 function changeRegion(next){
   if(next===area)return
   const current=next===regionOf(rig)
   const list=next==='inner'?underlands:next==='wreck'?dives:next==='mars'?[...marsSites,...(reveal[1]?[tunnels[1]]:[]),...traces]:[...cove,...farSites,...reaches,...frontier]
   const idx=tunnels.indexOf(allSites[point])
   const savedView=rig.charts?.[next]
   setRegion(next);setGrades(!!savedView?.grade);setDepth(!!savedView?.depth)
   select(current?(idx<0?Math.max(0,list.indexOf(allSites[point])):idx===1?marsSites.length:11+farSites.length+reaches.length+Number(found)):0)
   setView(savedView||(next==='wreck'?sector(current?az:325):overview(next==='mars',next==='inner')))
   setPoints([]);measure(false);setQuery('');onlyRuins(false);filterSaved(false);ping(0)
   setCustom(current&&waypoint?.key==='pin'?waypoint:null)
 }
 function caveScan(){
   if(deep)return
   const index=+mars,[a,,b]=tunnels[index].pos
   showTunnel(v=>v.map((s,i)=>s||i===index));rig.seen[index]=true
   ping(n=>n+1);measure(false);setQuery('');onlyRuins(false);filterSaved(false);select(base.length)
   setView({x:a,z:b,s:Math.max(7,unit()*1.85)})
 }
 function scan(){
   rig.scanned=true;find(true);ping(n=>n+1)
   setDepth(true);measure(false);setQuery('');onlyRuins(false);filterSaved(false)
   select(cove.length+farSites.length+reaches.length+2);setView({x:29,z:-46,s:Math.max(5,unit()*1.45)})
 }
 function fit(){
   if(!deep){setView(overview(mars,inner));return}
   // Keep the two outermost site icons clear of the tab row and ruler.
   const phone=innerWidth<=840,short=innerHeight<=580
   const top=short?105:phone?192:164,bottom=short?16:phone?219:measuring?137:64
   const scale=Math.max(.16,(innerHeight-top-bottom)/831)
   setView({x:0,z:(bottom-top)/2/scale,s:scale})
 }
 function add(a,b){setPoints(ps=>[...ps,[a,b]])}
 const length=points.reduce((sum,v,i)=>sum+(i?distance(v,points[i-1]):0),0)
 function adjust(k,px=0,py=0,dx=0,dy=0){
   setView(v=>{
     const n=clamp(v.s*k,deep?.16:Math.max(mars?.22:inner?.31:.15,overview(mars,inner).s*.61),deep?32:Math.min(54,Math.max(36,unit()*8)))
     return {x:clamp(v.x+px*(1/v.s-1/n)-dx/n,bounds.west,bounds.east),z:clamp(v.z+py*(1/v.s-1/n)-dy/n,bounds.north,bounds.south),s:n}
   })
 }
 function target(i,center=true){
   if(!places[i])return
   if(measuring){const [a,,b]=places[i].pos;add(a,b)}
   select(i)
   if(center){
     const [px,,pz]=places[i].pos
     setView(v=>({x:px,z:pz,s:Math.max(v.s,deep?5.2:Math.max(11.7,unit()*1.5))}))
   }
 }
 useEffect(()=>{
   const panel=root.current
   touch.current.clear()
   tap.current=null
   setMoving(false)
   const zoom=e=>{e.preventDefault();adjust(Math.exp(-clamp(e.deltaY,-230,230)*.0021),e.clientX-innerWidth/2,e.clientY-innerHeight/2)}
   const resize=()=>setView(v=>({...v}))
   panel.addEventListener('wheel',zoom,{passive:false})
   window.addEventListener('resize',resize)
   focus.current.focus({preventScroll:true})
   return ()=>{panel.removeEventListener('wheel',zoom);window.removeEventListener('resize',resize)}
 },[area])
 function move(e){
   const fingers=touch.current,p=fingers.get(e.pointerId)
   if(!p)return
   const q=[e.clientX,e.clientY]
   if(tap.current&&distance(tap.current,q)>5)tap.current=null
   fingers.set(e.pointerId,q)
   if(fingers.size===2){
     const other=[...fingers.values()].find(a=>a!==q)
     const [mx,my]=midpoint(p,other)
     adjust(distance(q,other)/Math.max(1,distance(p,other)),mx-innerWidth/2,my-innerHeight/2,(q[0]-p[0])/2,(q[1]-p[1])/2)
   }else adjust(1,0,0,q[0]-p[0],q[1]-p[1])
 }
 useEffect(()=>{
   document.addEventListener('keydown',key)
   return ()=>document.removeEventListener('keydown',key)
 })
 function key(e){
   if(e.key==='Tab'&&!leaving){
     const items=[...root.current.parentNode.querySelectorAll('input,button:not(:disabled)')].filter(node=>node.getClientRects().length)
     const i=items.indexOf(e.target),n=items.length
     if(n&&(i===-1||(e.shiftKey?i===0:i===n-1))){
       e.preventDefault()
       items[e.shiftKey?n-1:0].focus()
     }
   }
   if(e.target.tagName==='INPUT'||leaving||e.altKey||e.metaKey||e.ctrlKey)return
   if(e.key==='='||e.key==='+')adjust(1.4)
   if(e.key==='-')adjust(1/1.4)
   if(e.key==='Home')fit()
   if(e.code==='KeyT')changeRegion(deep?'cove':'wreck')
   if(e.code==='KeyS'&&!deep&&!inner) mars?caveScan():scan()
   if(e.code==='KeyU')measure(!measuring)
   if(e.key.startsWith('Arrow')){
     adjust(1,0,0,(Number(e.key==='ArrowLeft')-Number(e.key==='ArrowRight'))*75,(Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown'))*75)
     e.preventDefault()
   }
   if(/^[1-9]$/.test(e.key))target(+e.key-1)
 }
 const meters=s>28?2:s>16?5:s>7?10:s>3?20:s>1.2?50:s>.6?100:200
 const floor=terrain(choice.pos[0],choice.pos[2])-(mars?datum:0)
 const [metres,delta]=remaining(rig.pos,choice.pos)
 const course=bearing(Math.atan2(choice.pos[0]-ax,az-choice.pos[2]))
 return <section ref={node=>{rig.chartNode=node}} role="dialog" inert={leaving} aria-modal="true" aria-label="Expedition map" className={'atlas '+phase+(inner?' inner-map':deep?' wreck':mars?' red-map':' earth-wide')+(measuring?' measuring':'')}>
  <div className={'map-view'+(moving?' moving':'')} ref={root}

   onPointerDown={e=>{
     if(e.button!==0)return
     e.currentTarget.setPointerCapture(e.pointerId)
     tap.current=touch.current.size?null:[e.clientX,e.clientY]
     touch.current.set(e.pointerId,[e.clientX,e.clientY]);setMoving(true)
   }} onPointerUp={e=>{
     if(!touch.current.has(e.pointerId)||!tap.current)return
     tap.current=null
     const px=x+(e.clientX-innerWidth*.5)/s,pz=z+(e.clientY-innerHeight*.5)/s
     if(px<bounds.west||px>bounds.east||pz<bounds.north||pz>bounds.south)return
     if(measuring){add(px,pz);return}
     if(!local)return
     const y=mars?marsFloor(px,pz)+1.62:deep?Math.max(rig.pos[1],bed(px,pz)+1):Math.max(.43,ground(px,pz)+1.62)
     setCustom({title:'Custom pin',key:'pin',deep,mars,inner,pos:[px,y,pz]})
     select(-1)
   }} onPointerMove={move} onPointerCancel={()=>tap.current=null} onLostPointerCapture={e=>{if(touch.current.delete(e.pointerId)&&!touch.current.size){tap.current=null;setMoving(false)}}}>
    <div className={"survey"+(depth?" bathy":"")+(s<5?" overview":"")} style={{...at(side/2-baseX,side/2-baseZ),width:s*side,height:s*side}}>
      {mars?<Survey mode={grade?'slope':depth?'elevation':'mars'} reduced={rig.reduced} leaving={leaving}/>:<>
      <img src={inner?'/inner-chart.webp':deep?'/wreck-chart.webp':'/earth-chart-v24.webp'} alt="" draggable={false}/>
      {depth?<img className="depth-layer" alt="" draggable={false} src={inner?'/inner-depth-chart.webp':deep?'/sonar-chart.webp':'/earth-depth-v24.webp'}/>:
        deep?s>3&&[-320,0,224,320].map(a=>Math.abs(a-z)*s<innerHeight*.5+64*s&&
          <img key={a} className="survey-tile" style={{left:'43.75%',top:(.5+(a-64)/side)*100+'%',width:'12.5%',height:'12.5%'}} alt="" draggable={false} src={'/wreck-'+a+'.webp'}/>) :!inner&&<div style={{position:'absolute',left:'36.296296%',top:'15.277778%',width:'26.666667%',height:'26.666667%'}}><Tiles x={x} z={z} s={s}/></div>}</>}
      <div className="survey-grid"/>
      <svg viewBox={[-baseX,-baseZ,side,side].join(' ')} fill="none" aria-hidden="true">
       <rect x={bounds.west} y={bounds.north} width={bounds.east-bounds.west} height={bounds.south-bounds.north} rx=".7" stroke="#dafcff" strokeOpacity=".37" strokeWidth={1.4/s} strokeDasharray={5/s+' '+5/s}/>
       {local&&mars&&rig.hunt.boss.active&&<circle cx={rig.hunt.boss.x} cy={rig.hunt.boss.z} r={7/s} stroke="#fff1ca" strokeWidth={1.8/s} fill="#df3927"/>}
       {local&&trail&&rig.trail.length>1&&<polyline points={rig.trail.map(a=>a.join(',')).join(' ')}
        stroke="#79ffec" opacity=".96" strokeWidth={2.4/s} strokeLinecap="round" strokeLinejoin="round"/>}
       {offsets.map(([a,b],i)=>show(i)&&<path key={i} d={'M'+a+' '+b+' L'+places[i].pos[0]+' '+places[i].pos[2]} stroke="#edffff" strokeWidth={1.6/s}/>)}
       {local&&waypoint&&<path d={'M'+ax+' '+az+' L'+waypoint.pos[0]+' '+waypoint.pos[2]} stroke="#ffe59c" strokeWidth={2.8/s} strokeDasharray={7/s+" "+5/s}/>}
       {measuring&&<g stroke="#ffe39b" strokeWidth={2.2/s}><polyline points={points.map(p=>p.join(',')).join(' ')}/>
        {points.map(([a,b],i)=><circle key={i} cx={a} cy={b} r={4.4/s} fill="#112834"/>)}</g>}
      </svg>
      {tags&&deep&&[[297,'Bow section'],[0,'Debris field'],[-310,'Stern section']].map(([n,title])=>
        <span key={n} style={{left:(50-Math.max(46,115/s)*100/side)+'%',top:(50+n/side*100)+'%'}}>{title}</span>)}
      {tags&&mars&&[[-318,-128,'River of Ash'],[112,-350,'The Long Winter'],[320,228,'Glasswater'],[-166,348,'The Salt Sea'],
        ...(s>1.55?[[-110,69,'Zephyr ridge'],[92,98,'Dune sea'],[-152,155,'South caldera'],[132,-189,'Glass shelf'],[-12,-149,'North escarpment']]:[])].map(([u,v,name])=>
        <span key={name} style={{left:(50+u/side*100)+'%',top:((baseZ+v)/side*100)+'%'}}>{name}</span>)}
      {tags&&!mars&&!deep&&(inner?
        [[0,0,'Sunwell Lake'],[-185,-87,'The Hanging Range'],[123,50,'Keeper’s Plain'],[11,-185,'Glass River']]:
        [[-136,177,'Antarctic Ocean'],[101,-175,'The Outer Reach'],[-161,-26,'Oracle Strait'],[134,92,'The Green Passage'],[-105,347,'Beyond the ice wall'],[0,562,'ASTERRA'],
        ...(s>4?[[-27,3,'Palm Key'],[31,-17,'East Channel'],[-33,-44,'West Shelf'],[19,47,'Southern Sound'],[36,-71,'Nereid Trench']]:[])])
        .map(([u,v,name])=><span key={name} style={{left:(50+u/side*100)+'%',top:((baseZ+v)/side*100)+'%'}}>{name}</span>)}
    </div>
    {pulse>0&&!inner&&!deep&&<div key={pulse} className="ping" style={choice===tunnels[+mars]||traces.includes(choice)?at(choice.pos[0],choice.pos[2]):at(29,-51.4)}/>}
    {local&&custom&&(selected===-1||waypoint===custom)&&<button className="marker marked" aria-label="Custom pin"
      style={at(custom.pos[0],custom.pos[2])} onPointerDown={e=>e.stopPropagation()} onClick={()=>select(-1)}><MapPin size={19}/></button>}
    {mars&&<i className="map-crosshair" aria-hidden="true"/>}
    {local&&<div className={'heading'+(s<5?' small':'')} style={{...at(ax,az),'--yaw':bearing(rig.yaw)+'deg'}}><Navigation2 size={19} fill="#57fff0"/></div>}
    {mars&&local&&!rig.driving&&rig.car&&Math.hypot(rig.car.x+2.34,rig.car.z+.23)>7&&<div className="park" style={at(rig.car.x,rig.car.z)}><Truck size={14}/>Parked</div>}
    {places.map(({key,title},i)=>{
      if((Math.abs((offsets[i][0]-x)*s)>innerWidth/2+16||Math.abs((offsets[i][1]-z)*s)>innerHeight/2+16))return null
      if(!show(i))return null
      const item=mars&&relic(places[i])
      const Pin=places[i]===waypoint?MapPin:saved.has(key)?Star:item&&rig.relays?.includes(item.index)?Check:(icons[i]||MapPin)||MapPin
      return <button key={key} title={title} aria-pressed={selected===i} aria-label={'Select '+title}
        onPointerDown={e=>e.stopPropagation()} onClick={()=>target(i,false)}
        className={'marker'+(item?' relay-marker':'')+((offsets[i][0]-x)*s>innerWidth/2-180?' flip':'')+(places[i]===waypoint?' marked':'')+(signs.includes(key)&&rig.hunt.giants[signs.indexOf(key)].hp?' danger':'')} style={at(...offsets[i])}>
        <Pin size={19}/><span>{title}</span>
      </button>
    })}
  </div>
  <header className="chart-top">
   <div><img src="/crest.svg" alt=""/><h2>Expedition map</h2></div>
   <button className="map-close" ref={focus} onClick={()=>close()} aria-label="Close map"><span>Back to scene</span><X size={19}/></button>
  </header>
  <div className="map-modes areas" role="group" aria-label="Expedition">
    <button aria-pressed={!inner&&!mars&&!deep} onClick={()=>changeRegion('cove')}><TreePalm size={16}/>Earth</button>
    <button aria-pressed={deep} onClick={()=>changeRegion('wreck')}><Ship size={17}/>Titanic</button>
    {rig.innerKnown&&<button aria-pressed={inner} onClick={()=>changeRegion('inner')}><SunMedium size={17}/>Inner</button>}
    {rig.unlocked&&<button aria-pressed={mars} onClick={()=>changeRegion('mars')}><Orbit size={17}/>Mars</button>}
  </div>
  <div className="map-modes layers" role="group" aria-label="Map view">
   <button aria-pressed={!depth&&!grade} onClick={()=>{setDepth(false);setGrades(false)}}><Layers size={16}/>{deep?'Wreck':'Terrain'}</button>
   <button aria-pressed={depth&&!grade} onClick={()=>{setDepth(true);setGrades(false)}}><Activity size={17}/>{mars?'Elevation':deep?'Sonar':'Depth'}</button>
   {mars&&<button aria-pressed={grade} onClick={()=>{setGrades(true);setDepth(false)}}><ChartNoAxesCombined size={16}/>Slope</button>}
   {mars&&rig.tracker&&<button title="Cycle through fossil sites" className="bonescan" onClick={()=>{
      const i=(traces.indexOf(choice)+1)%traces.length
      setQuery('');onlyRuins(false);filterSaved(false);measure(false);select(echoSites.length+i);ping(n=>n+1)
      setView({x:traces[i].pos[0],z:traces[i].pos[2],s:9})
    }}><Skull size={17}/>Fossils</button>}
   {!inner&&!deep&&<button className="sonar" onClick={caveScan} title="Scan for underground chambers"><ScanLine size={17}/>{mars?'Scan':'Caves'}</button>}
   {!inner&&!mars&&!deep&&<button className="sonar" onClick={scan} title="Scan for hidden signals (S)"><Radar size={17}/>Scan</button>}
  </div>
  <div className="index-list">
   <div className="map-kicker">{deep?'Dive sites':'Locations'} <span>{String(places.filter((_,i)=>show(i)).length).padStart(2,'0')}</span></div>
   <div className="map-search"><Search size={15}/><input type="search" aria-label="Search locations" placeholder="Find a site" value={query} onChange={e=>setQuery(e.target.value)}/>
     <button onClick={()=>filterSaved(a=>!a)} aria-pressed={savedOnly} aria-label="Show saved sites" title="Show saved sites"><Star size={15} fill={savedOnly?'currentColor':'none'}/></button>
   </div>
   {mars&&<button className="relay-filter" aria-pressed={relics} onClick={()=>{
     const next=ruins.find(q=>!rig.relays.includes(q.index))||ruins[6]
     onlyRuins(!relics);filterSaved(false);setQuery('');measure(false);ping(0)
     if(!relics)select(places.findIndex(q=>q.key===next.key))
     setView(overview(true))
   }}><Landmark size={17}/>Ruins <span>{rig.relays.length}/7</span></button>}
   {!places.some((_,i)=>show(i))&&<button className="no-matches" onClick={()=>{setQuery('');onlyRuins(false);filterSaved(false)}}>Show all sites</button>}
   {places.map((_,i)=>{
     if(!show(i))return null
     const I=mars&&relic(places[i])&&rig.relays.includes(relic(places[i]).index)?Check:(icons[i]||MapPin)
     return <button key={i} aria-pressed={selected===i} onClick={()=>target(i)}>{mars&&signs.includes(places[i].key)&&!rig.hunt.giants[signs.indexOf(places[i].key)].hp?<Check size={18}/>:<I size={18}/>}{names[i]}{places[i]===waypoint?<MapPin size={15}/>:saved.has(places[i].key)?<Star size={15}/>:i<9?<kbd>{i+1}</kbd>:null}</button>
   })}
  </div>
  <div className="map-zoom">
    <button onClick={()=>adjust(1.45)} title="Zoom in" aria-label="Zoom in"><Plus/></button>
    <button onClick={()=>adjust(1/1.45)} title="Zoom out" aria-label="Zoom out"><Minus/></button>
    <button disabled={!local} onClick={()=>setView({x:ax,z:az,s:Math.max(s,deep?6:14)})} title="Center on me" aria-label="Center on me"><LocateFixed/></button>
    <button onClick={fit} aria-label="Fit entire map" title="Fit entire map"><Scan/></button>
    <button aria-pressed={tags} onClick={()=>setTags(!tags)} aria-label="Map labels" title="Map labels"><Tags/></button>
    <button aria-pressed={measuring} onClick={()=>measure(!measuring)} aria-label="Measure distance" title="Measure distance (U)"><Ruler/></button>
    <button disabled={!local} aria-pressed={trail} onClick={()=>setTrail(!trail)} aria-label="Travel trail" title="Travel trail"><Route/></button>
  </div>
  {measuring?<aside className="measure-box">
    <Ruler size={18}/><div><b>{points.length?length.toFixed(1)+' m':'Measure distance'}</b><small>{points.length?'Tap to extend the path':'Choose two or more points'}</small></div>
    <Profile points={points} terrain={terrain}/>
    <button title="Undo point" aria-label="Undo point" disabled={!points.length} onClick={()=>setPoints(ps=>ps.slice(0,-1))}><Undo2 size={17}/></button>
    <button title="Finish measuring" aria-label="Finish measuring" onClick={()=>{setPoints([]);measure(false)}}><X size={17}/></button>
  </aside>:<aside className="location">
    {selected!==-1&&<img alt="" src={asterraSites.includes(choice)?'/earth-chart-v24.webp':'/view-'+(choice===signal?'arcade':choice.key)+'-0.webp'}/>}
    <div className="destination" key={choice.key}>
      <div className="map-kicker"><Icon size={15}/>{inner?'Hollow Earth':mars&&relic(choice)?rig.relays.includes(relic(choice).index)?'Archived':'Unheard relay':mars?'Ares Basin':cy<0?Math.abs(cy).toFixed(1)+' m deep':'Surface'}<span>{!local?(mars?'Mars':deep?'North Atlantic':inner?'Inner':'Earth'):metres<1?'At destination':Math.round(metres)+' m away'}</span></div>
      <div className="site-heading"><h3>{choice.title}</h3>{selected!==-1&&<><button className="site-link save-site" aria-label={saved.has(choice.key)?'Unsave site':'Save site'} aria-pressed={saved.has(choice.key)} onClick={()=>bookmark(choice)}><Star size={16} fill={saved.has(choice.key)?'currentColor':'none'}/></button>{choice!==signal&&<SiteLink site={choice} key={choice.key}/>}</>}</div>
      {choice.note&&<p className="site-note">{choice.note}</p>}
      <div className="survey-data"><span>{!mars&&floor<0?'Seabed '+(-floor).toFixed(1)+' m':'Elevation '+(Math.abs(floor)<.05?0:floor).toFixed(1)+' m'}</span>
        <span>{!local?(mars?'Mars site':deep?'Wreck site':inner?'Inner site':'Earth site'):Math.hypot(choice.pos[0]-ax,choice.pos[2]-az)<.5?(Math.abs(delta)<1?'':delta<0?'Below you':'Above you'):String(course).padStart(3,'0')+'° bearing'}</span></div>
      <div className="map-actions">
        {selected===-1?<button className="visit" onClick={()=>{mark(choice);close()}}><MapPin/>Navigate</button>:<button className="visit" onClick={()=>close(getIndex(selected))}>{cy<0?<Anchor/>:<Footprints/>}Travel here</button>}
        {local&&<button aria-pressed={isMarked} onClick={()=>mark(isMarked?null:choice)}>{isMarked?<Check/>:<MapPin/>}{isMarked?'Marked':'Waypoint'}</button>}
      </div>
    </div>
  </aside>}
  <div className="map-info" aria-live="off">
    {grade?<div className="depth-key slopes"><span>0°</span><i/><span>45°+</span></div>:depth&&<div className="depth-key"><span>{mars?'−18':deep?'3,776':'0'} m</span><i/><span>{mars?'+46':deep?'3,800':inner?'10':'48'} m</span></div>}
    {mars&&<div className="surface-grade">Slope {Math.round(Math.atan(Math.hypot(terrain(x+.5,z)-terrain(x-.5,z),terrain(x,z+.5)-terrain(x,z-.5)))*180/Math.PI)}° · {(Math.round((terrain(x,z)-datum)*10)/10).toFixed(1)} m elevation</div>}
    <div className="grid-readout">{Math.round(Math.abs(x-(inner?800:0)))} m {x<(inner?800:0)?'W':'E'} · {Math.round(Math.abs(z))} m {z<0?'N':'S'}</div>
    <div className="map-scale" style={{width:s*meters}}>{meters} m</div>
    {local&&<div className="player-key"><Navigation2 size={15} fill="#6cf6dc"/>You<span>{String(bearing(rig.yaw)).padStart(3,'0')}°</span></div>}
    <div>{measuring?'Click to measure':local?'Click to pin':'Select a site'} · Drag to move · Scroll to zoom</div>
  </div>
  <div className="north">N<Navigation2 size={20} fill="currentColor"/></div>
 </section>
}
