import React,{useEffect,useReducer} from 'react'
import {Crown,Crosshair,Focus,RotateCw,ChevronRight,Skull,ShieldAlert} from 'lucide-react'
import {atCache,pickup,aim,reload,fire} from './hunt.js'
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
export default function HuntHUD({rig,go,blocked}){
 const [,refresh]=useReducer(n=>n+1,0)
 useEffect(()=>{
   rig.hudChange=refresh
   return ()=>{rig.hudChange=null}
 },[rig])
 const h=rig.hunt
 if(rig.driving||rig.flight||rig.crossing)return null
 if(!h.armed&&h.index===4&&h.range<61&&!blocked)return <button className="gate-action resupply" onClick={()=>go('mars')}><Crosshair size={22}/><span>Get the sniper rifle<small>Travel to Ares Basin</small></span></button>
 if(!h.armed)return !blocked&&atCache(rig)?<button className="gate-action resupply" onClick={()=>pickup(rig)}>
    <Crosshair size={22}/><span>Take sniper rifle<small>Vesper · 3.5× optic</small></span><kbd>X</kbd>
 </button>:null
 const killed=h.giants.filter(g=>!g.hp).length
 const next=[1,2,3,4,5].map(n=>((h.range<61||killed?h.index:-1)+n)%5).find(i=>h.giants[i].hp)
 const target=next===undefined?'Hunt complete':'Travel to '+territories[next]
 return <>
   {h.scoped?<Glass/>:<div className="hip-sight" aria-hidden="true"/>}
   {rig.time-h.fired<.6&&<div key={h.fired} className="recoil"/>}
   {rig.time-h.shield<1&&<div key={h.shield} className="shock"/>}
   {h.message&&<div key={h.fired} role="status" className="hit-call">{h.message}</div>}
   <div className="armory">
     {!!h.threats&&<span className="swarm"><ShieldAlert size={14}/>{h.threats} close</span>}
     {h.index!==4&&h.giants[4].hp>0&&<button className="queen-trip" onClick={()=>go('queen')}><Crown size={16}/>Challenge the Queen<ChevronRight size={14}/></button>}
     <div className="ammo">
       <div><strong>Vesper</strong><span>{h.reload?'Cycling':h.rounds?'Sniper':'Reload'}</span></div>
       <b>{String(h.rounds).padStart(2,'0')}</b>
       <div className="charges">{[1,2,3,4,5].map(n=><i className={n<=h.rounds?'full':''} key={n}/>)}</div>
       <button disabled={next===undefined} title={target} aria-label={target} onClick={()=>go(signs[next])}>
        <Skull size={17}/>{killed} / 5{next!==undefined&&<ChevronRight size={13}/>}
       </button>
     </div>
     <div className="trigger">
       <button aria-label="Toggle scope" title="Toggle scope (Q or right click)" aria-pressed={h.scoped} onClick={e=>{aim(rig);e.currentTarget.blur()}}><Focus size={17}/><span>{h.scoped?'Exit':'Scope'}</span><kbd>Q</kbd></button>
       <button aria-label="Reload" title="Reload (R)" disabled={!!h.reload||h.rounds===5} onClick={()=>reload(rig)}><RotateCw size={16}/><kbd>R</kbd></button>
       <button aria-label="Fire" title="Fire at crosshair (click or Enter)" onClick={()=>fire(rig)}><Crosshair size={18}/>Fire</button>
     </div>
   </div>
 </>
}
