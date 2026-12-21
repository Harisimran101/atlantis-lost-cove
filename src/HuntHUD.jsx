import React,{useEffect,useReducer} from 'react'
import {Rocket,Crown,Crosshair,Focus,RotateCw,ChevronRight,Skull,ShieldAlert} from 'lucide-react'
import {atCache,pickup,aim,reload,fire,launch,cannon,switchGun} from './hunt.js'
import {commandSquad} from './squad.js'
import {territories,signs} from './habitats.js'
import './hunt.css'

function Glass(){
 return <div className="optic" aria-hidden="true"><svg viewBox="-250 -250 500 500">
   <g fill="none" stroke="currentColor">
     <circle r="241" opacity=".5"/><circle r="233" strokeWidth="2" strokeDasharray="1.22 11"/>
     <path d="M-235 0H-5 M235 0H5 M0 -235V-5 M0 235V5" strokeWidth=".85"/>
     <path d="M-235 0H-112 M235 0H112 M0 235V112" strokeWidth="4"/>
     {Array.from({length:13},(_,i)=>i!==6&&<path key={i} d={'M-5 '+(i-6)*16+'h10 M'+(i-6)*16+' -5v10'}/>)}
     <circle r="112" opacity=".54" strokeDasharray="15 7"/>
   </g>
   <circle r="2.2" fill="#ff552a"/>
   <text x="12" y="164" fontSize="10" fontWeight="800" fill="currentColor">3.5×</text>
 </svg></div>
}
export default function HuntHUD({rig,go,blocked,retry}){
 const [,refresh]=useReducer(n=>n+1,0)
 useEffect(()=>{
   rig.hudChange=refresh
   return ()=>{rig.hudChange=null}
 },[rig])
 const h=rig.hunt
 if(rig.flight||rig.crossing)return null
 if(h.knocked)return <div className="destroyed" role="alert">
   <div><ShieldAlert size={36}/><h2>Centurion offline</h2><p>Hostile creatures overwhelmed your armour.</p>
   <button onClick={retry}><RotateCw size={15}/>Restart hunt</button></div>
 </div>
 if(rig.driving)return null
 const auto=cannon(h),wait=Math.max(0,h.rocketAt-rig.time)
 const threat=h.boss.attack
 const killed=h.giants.filter(g=>!g.hp).length
 const next=[1,2,3,4,5].map(n=>((h.range<61||killed?h.index:-1)+n)%5).find(i=>h.giants[i].hp)
 const target=next===undefined?'Hunt complete':'Travel to '+territories[next]
 return <>
   {!h.armed&&!blocked&&atCache(rig)&&<button className="gate-action resupply" onClick={()=>pickup(rig)}>
    <Crosshair size={22}/><span>Take sniper rifle<small>Vesper · 3.5× optic</small></span><kbd>X</kbd>
   </button>}
   {threat&&<div className="danger-call" role="alert"><ShieldAlert size={16}/>{threat.kind==='acid'?'Acid incoming · Sprint clear':'Ground slam · Jump'}</div>}
   {rig.time-h.hurt<1&&<div key={h.hurt} className="damage-flash"/>}
   {h.scoped?<Glass/>:<div className="hip-sight" aria-hidden="true"/>}
   {!auto&&rig.time-h.fired<.6&&<div key={h.fired} className="recoil"/>}
   {rig.time-h.shield<1&&<div key={h.shield} className="shock"/>}
   {h.message&&<div key={h.fired} role="status" className="hit-call">{h.message}</div>}
   <div className="armory">
     {!!h.threats&&<span className="swarm"><ShieldAlert size={14}/>{h.threats} close</span>}
     {h.index!==4&&h.giants[4].hp>0&&<button className="queen-trip" onClick={()=>go('queen')}><Crown size={16}/>Challenge the Queen<ChevronRight size={14}/></button>}
     <div className="integrity" data-critical={h.armor<=34}><span>Armour</span><i><b style={{width:h.armor+'%'}}/></i>{h.armor}%</div>
     <div className="ammo">
       <div><strong>{auto?h.machine?'Machine gun':'Twin cannon':'Vesper'}</strong><span>{auto?h.hot?'Cooling':'Heat':h.reload?'Cycling':h.rounds?'Sniper':'Reload'}</span></div>
       {auto?<div className={'heat'+(h.hot?' hot':'')}>{Array.from({length:10},(_,i)=><i className={h.heat>i/10?'lit':''} key={i}/>)}</div>:<b>{String(h.rounds).padStart(2,'0')}</b>}
       <button disabled={next===undefined} title={target} aria-label={target} onClick={()=>go(signs[next])}>
        <Skull size={16}/>{killed} / 5{next!==undefined&&<ChevronRight size={12}/>}
       </button>
     </div>
     <div className="trigger">
       <button onClick={()=>switchGun(rig)}>{h.machine?h.armed?'Vesper':'Cannons':auto?'Machine gun':'Cannons'} <kbd>U</kbd></button>
       {h.armed&&<button title="Toggle scope (Q)" aria-pressed={h.scoped} onClick={e=>{aim(rig);e.currentTarget.blur()}}><Focus size={16}/>{h.scoped?'Exit':'Scope'} <kbd>Q</kbd></button>}
       {!auto&&<button aria-label="Reload" disabled={!!h.reload||h.rounds===5} onClick={()=>reload(rig)}><RotateCw size={14}/><kbd>R</kbd></button>}
     </div>
     <div className="squad-status"><span>Allies {h.allies?.filter(a=>a.hp).length||0}/12</span><span>Hunters {h.pack.filter(p=>p.hp).length}/{h.pack.length}</span><button onClick={()=>commandSquad(rig)}>{h.hold?'Regroup':'Hold'} <kbd>Y</kbd></button></div>
     <div className="trigger">
       <button title="Launch missile (C)" disabled={wait>0} onClick={()=>launch(rig)}><Rocket size={16}/>{wait?wait.toFixed(1)+'s':'Missile'} <kbd>C</kbd></button>
       <button aria-label="Fire" title="Hold to fire automatic weapon" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);h.trigger=auto;fire(rig)}} onPointerUp={()=>h.trigger=false} onLostPointerCapture={()=>h.trigger=false} onClick={e=>{if(!e.detail)fire(rig)}}><Crosshair size={17}/>{auto?'Hold fire':'Fire'}</button>
     </div>
   </div>
 </>
}
