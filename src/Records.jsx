import {tablets} from './asterra.js'
import {asterraSites} from './meridian.js'
import {ruins,lastVoice} from './redFrontier.js'
import {bones,devices} from './relics'
import {Skull,RadioTower} from 'lucide-react'
import React,{useEffect,useRef} from 'react'
import {X,BookOpen,LockKeyhole,DoorOpen,AudioLines,Map as Atlas,Orbit,Check,ScanLine} from 'lucide-react'
import {archives,coda,forks,fragments,levels,depthAt,stops,tunnels,reunion,interiors} from './depths'
import './records.css'
const titles=['Ione · Earth','Sael · Mars']
export function ChamberPrompt({code,mars,onClick,read}){
 const polar={descend:['Dive to Hollow Earth','Antarctic shaft · 42 m'],breach:['Enter Hollow Earth','Polar threshold'],ascend:['Return to the ocean','Polar lift · Antarctica']}[code]
 if(polar)return <button className="gate-action polar-action" onClick={onClick}><ScanLine size={22}/><span>{polar[0]}<small>{polar[1]}</small></span><kbd>X</kbd></button>
 const record=Number(code.at(-1)),i=record+4*Number(mars)
 if(code.startsWith('asterra'))return <button className="gate-action dig-action" onClick={onClick}><ScanLine size={22}/><span>Translate stone tablet<small>{tablets[record].title}</small></span><kbd>X</kbd></button>
 if(code.startsWith('relay'))return <button className="gate-action dig-action" onClick={onClick}><RadioTower size={22}/><span>Read relay<small>{ruins[record].title}</small></span><kbd>X</kbd></button>
 if(code.startsWith('fork'))return <button className="gate-action dig-action" onClick={onClick}><Atlas size={20}/><span>Side caves · turn left or right<small>{archives[record*2][0]} / {archives[record*2+1][0]}</small></span><kbd>G</kbd></button>
 if(code.startsWith('vault'))return <button className="gate-action dig-action" onClick={onClick}><ScanLine size={20}/><span>Study the relics<small>{archives[record][0]}</small></span><kbd>X</kbd></button>
 if(code.startsWith('skull'))return <button className="gate-action dig-action" onClick={onClick}><Skull size={22}/><span>Study skull<small>{bones[record].title}</small></span><kbd>X</kbd></button>
 const title=code==='leave'?'Leave cave':code==='enter'?'Enter '+tunnels[+mars].title:record===3?'Access laboratory':read.includes(i)?'Read again':'Read cave painting'
 const sub=code==='enter'?'Hidden passage':code==='leave'?tunnels[+mars].title:fragments[+mars][record][0]
 return <button className="gate-action dig-action" onClick={onClick}><ScanLine size={22}/><span>{title}<small>{sub}</small></span><kbd>X</kbd></button>
}
export function UndergroundControls({rig,journal,close,reached}){
 return <div className="underground">
    <button onClick={journal} title="Field journal (J)"><BookOpen size={20}/><span>Journal</span></button>
    <div><strong ref={el=>rig.depthLabel=el}/><div className="stages">{levels.map((d,i)=><i className={i<=reached?'done':''} key={i}/>)}</div></div>
    <button onClick={close} title="Leave cave"><DoorOpen size={20}/><span>Exit</span></button>
 </div>
}
export function Ledger({page,setPage,rig,read,close,jump,exit,found,activate}){
 const m=+rig.mars,dialog=useRef(),position=Math.max(0,-rig.pos[2])
 const complete=read.length===8
 const vaults=found.vaults||[]
 const decoded=vaults.length===4&&found.devices.includes(1)
 const vault=typeof page==='string'&&page.startsWith('vault')?archives[+page.at(-1)]:null
 const article=page==='coda'?coda:page===8?reunion:typeof page==='number'?fragments[page>>2][page%4]:null
 const graphX=d=>32+d*4.5,graphY=d=>19+depthAt(d,!!m)*1.725
 const line=Array.from({length:121},(_,d)=>[graphX(d),graphY(d)].join(',')).join(' ')
 const tech=typeof page==='string'&&page.startsWith('device')
 const specimen=typeof page==='string'&&page.startsWith('skull')
 const index=Number(String(page).at(-1))
 const relays=found.relays||[],collected=relays.filter(i=>i<6).length
 const outer=String(page).startsWith('asterra')?tablets[index]:null
 const relay=String(page).startsWith('relay')?ruins[index]:null
 const lab=page===7||page===3
 const mural=article&&!lab&&page!==8&&page!=='coda'?page-(page>3?1:0):-1
 const label=outer?'Asterra · Recovered inscription':relay?'Outer Mars · Relay archive':tech?'Recovered technology':specimen?'Fossil record':article?'Recovered record':page==='route'?'Cave survey':'Field journal'
 useEffect(()=>{
   const el=dialog.current
   el.showModal()
   return ()=>el.close()
 },[])
 useEffect(()=>{dialog.current.querySelector('.paper').scrollTop=0},[page])
 return <dialog className={'ledger'+(m?' ember':'')} ref={dialog} aria-label={label} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
  <div className="paper">
   <div className="folio-top">
    <div><BookOpen size={20}/>{label}</div>
    <button className="small" aria-label="Close journal" onClick={close}><X size={18}/></button>
   </div>
   {outer?<section className="translation" key={page}><div className="sigil"><Orbit size={48}/></div><div className="type">{asterraSites[index+1].title} · {(found.asterra||[]).length}/6 inscriptions</div><h2>{outer.title}</h2><p>{outer.text}</p><p>{outer.last}</p><div className="folio-actions"><button onClick={()=>setPage('book')}>Journal</button><button className="record-gold" onClick={close}>Continue</button></div></section>:relay?<section key={page} className="translation">
     <img className="fossil-photo" alt={relay.title} src={'/view-'+relay.key+'-0.webp'}/>
     <div className="type">{relay.title} · {collected} of 6 signals</div>
     <h2>{relay.heading}</h2><p>{relay.first}</p>
     <p>{index===6&&collected===6?lastVoice:relay.last}</p>
     {index!==6&&<p className="hint">{collected===6?'The six voices are in phase. Read the receiver at the Still Well.':'Next signal · '+ruins.find(q=>!relays.includes(q.index)).title+' · G → Ruins'}</p>}
     <div className="folio-actions">
       <button onClick={()=>setPage('book')}><BookOpen size={17}/>Journal</button>
       <button className="record-gold" onClick={close}>Continue</button>
     </div>
   </section>:tech||specimen?<section key={page} className="translation">
     {tech?<div className="sigil"><RadioTower size={42}/></div>:<img className="fossil-photo" alt={bones[index].title} src={'/view-'+bones[index].key+'-0.webp'}/>}
     <div className="type">{tech?['Earth laboratory','Mars laboratory'][index]:'Outer basin · Mars'}</div>
     <h2>{tech?devices[index][0]:bones[index].title}</h2>
     <p>{tech?devices[index][found.devices.includes(index)?2:1]:found.devices.includes(0)?bones[index].memory:bones[index].note+' A memory is sealed in this bone. Find the resonance prism in the laboratory beneath Echo Grotto on Earth.'}</p>
     {specimen&&<strong>{found.bones.length} of 3 specimens archived</strong>}
     <div className="folio-actions">
       <button onClick={()=>setPage('book')}><BookOpen size={17}/>Journal</button>
       {tech&&!found.devices.includes(index)?<button className="record-gold" onClick={()=>activate(index)}>Activate</button>:<button className="record-gold" onClick={close}>Continue</button>}
     </div>
   </section>:vault?<section key={page} className="translation">
     <div className="type">{vault[0]} · {vault[2]}</div>
     <h2>{vault[1]}</h2><p>{vault[3]}</p><p>{vault[4]}</p>
     <div className="folio-actions"><button onClick={()=>setPage('book')}>Journal · {vaults.length}/4</button>
     <button className="record-gold" onClick={close}>Continue</button></div>
   </section>:article?<section key={page} className="translation">
     {mural>=0?<div className="ochre" role="img" aria-label={article[0]+' cave painting'} style={{backgroundPosition:(mural%2)*100+'% '+Math.floor(mural/2)*50+'%'}}/>:<div className="sigil"><Orbit size={48}/></div>}
     <div className="type">{article[1]}</div>
     <h2>{article[0]}</h2>
     <p>“{article[2]}”</p>
     <strong>{article[3]}</strong>
     {lab&&<button className="console-link" onClick={()=>setPage('device'+(page===7?1:0))}><RadioTower size={18}/>{devices[page===7?1:0][0]}</button>}
     <div className="folio-actions">
      {complete&&page!==8?<button className="record-gold" onClick={()=>setPage(8)}><AudioLines size={17}/>Final message</button>:<button onClick={()=>setPage('book')}><BookOpen size={17}/>Journal · {read.length}/8</button>}
      <button className="record-gold" onClick={close}>Continue</button>
     </div>
   </section>:page==='route'?<section key="route">
     <h2>{tunnels[m].title}</h2>
     <div className="type">{Math.round(depthAt(position,!!m))} m below entry · {m?'Mars':'Earth'}</div>
     <svg className="strata" viewBox="0 0 604 182" role="img" aria-label="Profile of the underground route">
      {[20,60,100,140].map(y=><path d={'M12 '+y+'h580'} stroke="#9ae6ed25" strokeDasharray="3 5" key={y}/>)}
      <polyline fill="none" stroke="#82949a77" strokeWidth="10" points={line}/>
      <polyline fill="none" stroke="currentColor" strokeWidth="3" points={line.split(' ').slice(0,1+Math.ceil(position)).join(' ')}/>
      {levels.map((d,i)=><circle key={d} cx={graphX(d)} cy={graphY(d)} r="5" fill={i<=rig.reached?'currentColor':'#41545a'}/>)}
      <circle cx={graphX(position)} cy={graphY(position)} r="8" stroke="white" strokeWidth="3" fill="currentColor"/>
     </svg>
     {!!m&&<p className="hint">Turn off the amber trail at the blue lights. Walk west or east through the arches to read each wall. {forks.map((d,i)=><strong key={d}> {Math.round(depthAt(d,true))} m down · {archives[2*i][0]} / {archives[2*i+1][0]}.</strong>)}</p>}
     <div className="breaks">{levels.map((d,i)=><button key={i} disabled={i>rig.reached} onClick={()=>jump(i)}>
       {i>rig.reached?<LockKeyhole size={17}/>:<img alt="" src={'/view-'+interiors[5*m+i].key+'-0.webp'}/>}
       <span>{i>rig.reached?'Uncharted':stops[i]}</span><small>{Math.round(depthAt(d,!!m))} m</small>
     </button>)}</div>
     <div className="folio-actions"><button onClick={()=>setPage('book')}><BookOpen size={17}/>Journal</button><button onClick={exit}><DoorOpen size={17}/>Leave cave</button></div>
   </section>:<section key="book">
     <h2>The two hands</h2>
     <div className="type">{read.length} of 8 records translated</div>
     <p className="hint">Follow the floor lights north. Read the paintings and search the last chamber for a console.</p>
     {found.proof===2?<details className="field-find"><summary>Field report · The Hollow One</summary><p>Bone Pass, northeast of the basin. The forked crown stands 18.3 metres above the ground. When I played back the recording, I heard a child tapping five times from inside its chest. Then I saw the same ribs in Sael’s painting. Someone had drawn five little marks between them.</p></details>:<p className="hint">{found.proof===1?'Retreat 45 m from the giant to secure the observation.':'Field assignment · Photograph a living giant within 45 m. Retreat beyond 45 m. Look for the red map markers at Bone Pass, Cinder Vale, The Maw and Pale Reach. If all four are down, restart the hunt in Surface settings.'}</p>}
     {!!(found.bones.length||read.includes(3)||read.includes(7))&&<div className="book-row">
       <strong>Laboratory archive</strong>
       {devices.map(([title],i)=>read.includes(3+i*4)&&<button key={i} onClick={()=>setPage('device'+i)}><RadioTower size={17}/>{title} · {found.devices.includes(i)?'Online':'Offline'}</button>)}
       {found.bones.map(i=><button key={'bone'+i} onClick={()=>setPage('skull'+i)}><Skull size={17}/>{bones[i].title}</button>)}
     </div>}
     {!!(m||relays.length)&&<div className="book-row">
       <strong>The seventh boat · {collected}/6 signals</strong>
       {ruins.map(({title,index:i})=><button key={i} disabled={!relays.includes(i)} onClick={()=>setPage('relay'+i)}>
         {relays.includes(i)?<Check size={17}/>:<RadioTower size={15}/>}<span>{title}</span>
       </button>)}
       <p className="hint">On the Mars map, select Ruins. Follow the blue lights to read each stone. The last transmission plays at the Still Well.</p>
     </div>}
     {!!(m||vaults.length)&&<div className="book-row">
       <strong>Ember Fault · {vaults.length}/4 relics</strong>
       {archives.map(([name,title],i)=><button key={i} disabled={!vaults.includes(i)} onClick={()=>setPage('vault'+i)}>{vaults.includes(i)?<Check size={17}/>:<LockKeyhole size={15}/>}<span>{vaults.includes(i)?title:name+' · '+(i%2?'East':'West')+' · '+Math.round(depthAt(forks[i>>1],true))+' m'}</span></button>)}
       {decoded?<button onClick={()=>setPage('coda')}><AudioLines size={17}/>Mira’s cylinder · The empty seat</button>:<p className="hint">Read all four relics and activate the array in the Mars laboratory to decode Mira’s cylinder.</p>}
     </div>}
     <div className="book-row"><strong>Asterra · {(found.asterra||[]).length}/6 inscriptions</strong>
       {tablets.map((v,i)=><button key={i} disabled={!(found.asterra||[]).includes(i)} onClick={()=>setPage('asterra'+i)}>{(found.asterra||[]).includes(i)?<Check size={17}/>:<LockKeyhole size={17}/>}<span>{(found.asterra||[]).includes(i)?v.title:asterraSites[i+1].title}</span></button>)}
       <p className="hint">Earth map · Beyond the southern ice wall. Approach the glowing tablets and press X.</p></div>
     {titles.map((name,side)=><div className="book-row" key={name}>
       <strong>{name}</strong>
       {fragments[side].map(([title],i)=>{
        const n=side*4+i,done=read.includes(n)
        return <button key={i} disabled={!done} onClick={()=>setPage(n)}>{done?<Check size={17}/>:<LockKeyhole size={15}/>}<span>{done?title:stops[i+1]}</span></button>
       })}
     </div>)}
     <div className="folio-actions">
      {rig.cave&&<button onClick={()=>setPage('route')}><Atlas size={18}/>Cave survey</button>}
      {complete?<button className="record-gold" onClick={()=>setPage(8)}><Orbit size={18}/>Final message</button>:<button className="record-gold" onClick={close}>Continue</button>}
     </div>
   </section>}
  </div>
 </dialog>
}
