// Filtered stereo surf. All sources are made locally and start on user input.
export function ocean(){
  const ctx=new (window.AudioContext||window.webkitAudioContext)()
  const master=ctx.createGain()
  master.gain.value=0
  const limiter=ctx.createDynamicsCompressor()
  master.connect(limiter).connect(ctx.destination)
  const tracks=[]
  for(let n=0;n<3;n++){
    const buffer=ctx.createBuffer(2,ctx.sampleRate*(12+n),ctx.sampleRate)
    for(let c=0;c<2;c++){
      const data=buffer.getChannelData(c)
      let a=0,b=0,d=0
      for(let i=0;i<data.length;i++){
        const white=2*Math.random()-1
        a=.996*a+white*.065;b=.96*b+white*.238;d=.72*d+white*.51
        data[i]=(a+b+d+white*.26)*.33
      }
    }
    const src=ctx.createBufferSource()
    src.buffer=buffer;src.loop=true
    const filter=ctx.createBiquadFilter()
    filter.type='lowpass';filter.Q.value=.23
    const level=ctx.createGain()
    const motion=ctx.createGain()
    level.gain.value=0;motion.gain.value=.65
    const tidal=ctx.createOscillator(), mod=ctx.createGain()
    tidal.frequency.value=[.145,.194,.083][n]
    mod.gain.value=n===0?.225:.29
    tidal.connect(mod).connect(motion.gain)
    const roll=ctx.createOscillator(), flutter=ctx.createGain()
    roll.frequency.value=[.221,.135,.102][n]
    flutter.gain.value=.22
    roll.connect(flutter).connect(motion.gain)
    roll.start();tidal.start();src.start()
    src.connect(filter).connect(motion).connect(level).connect(master)
    tracks.push({filter,level})
  }
  // Individual taps on broad leaves mixed with the diffuse rain hiss.
  // Short asymmetric envelopes prevent clicks as the stereo buffer loops.
  const drops=ctx.createBuffer(2,ctx.sampleRate*13,ctx.sampleRate)
  for(let ear=0;ear<2;ear++){
    const channel=drops.getChannelData(ear)
    for(let i=0;i<1580;i++){
      const start=Math.floor(Math.random()*channel.length)
      const f=420+Math.random()**1.4*4600
      const amp=.019+Math.random()**3*.143
      const decay=104+Math.random()*223
      for(let j=0;j<.046*ctx.sampleRate;j++){
        const t=j/ctx.sampleRate
        const env=amp*Math.exp(-decay*t)*(1-Math.exp(-3510*t))
        channel[(start+j)%channel.length]+=env*(Math.sin(6.283*f*t*(1+3*t))+.64*(Math.random()-.5))
      }
    }
  }
  const taps=ctx.createBufferSource(),wet=ctx.createGain()
  wet.gain.value=0;taps.buffer=drops;taps.loop=true;taps.connect(wet).connect(master);taps.start()
  // Reuse one noise bed. Offset each transient and pitch the two breeches
  // slightly apart. Radio return is delayed and filtered by impact range.
  const bed=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),samples=bed.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const voices={
    cannon:[[0,.068,11800,980,.57,237],[.008,.217,1290,118,.42,112],[.047,.057,4380,750,.19,674],[.107,.3,1470,201,.145,96]],
    shot:[[0,.09,12800,520,.7,245],[.012,.39,1120,91,.53,92],[.093,.18,3860,550,.17,171],[.201,.55,1630,152,.19,76],[.36,.49,790,138,.097,63]],
    ignition:[[0,.21,3200,120,.47,106],[.045,.87,650,4800,.37,57],[.22,1.08,2300,160,.22,73]],
    detonation:[[0,.132,9800,670,.86,176],[.012,.72,2710,156,.74,101],[.042,1.6,620,59,.92,67],[.136,.71,3410,179,.35,137],[.31,1.86,890,86,.43,48],[.73,1.09,370,62,.18,61]],
    metal:[[0,.108,8100,2400,.28,1430],[.03,.59,4200,320,.12,2160]],
    shell:[[0,.14,5270,297,.26,118],[.034,.29,1690,70,.21,63]],
    sand:[[0,.26,1870,210,.18,74]],
    rock:[[0,.19,5630,420,.24,180],[.06,.31,4320,560,.16,380]],
    air:[]
  }
  return {
    sound(kind,distance=0,side=0,flightTime=0){
      if(voices[kind]){
        for(const [gap,len,hi,lo,amp,freq] of voices[kind]){
          const pitch=(.946+.102*Math.random())*(kind==='cannon'?1+side*.038:1)
          const t=ctx.currentTime+gap/pitch+distance/248+flightTime,end=t+len
          const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),osc=ctx.createOscillator(),gain=ctx.createGain()
          const pan=ctx.createStereoPanner()
          pan.pan.value=Math.max(-1,Math.min(1,side*(distance?.86:.33)+(gap>.1?.31*(Math.random()-.5):0)))
          src.buffer=bed;src.playbackRate.value=pitch
          filter.frequency.setValueAtTime(Math.min(ctx.sampleRate*.47,hi*pitch/(1+distance/59)),t)
          filter.frequency.exponentialRampToValueAtTime(lo,end)
          osc.frequency.setValueAtTime(freq*pitch,t)
          osc.frequency.exponentialRampToValueAtTime(kind==='metal'?freq*.8:Math.max(27,freq*.32),t+len*.39)
          gain.gain.setValueAtTime(.00001,t)
          gain.gain.linearRampToValueAtTime(amp/(1+distance/49),t+(gap===0?.0015:.006))
          gain.gain.exponentialRampToValueAtTime(.00001,end)
          src.connect(filter).connect(gain);osc.connect(gain);gain.connect(pan).connect(master)
          src.start(t,Math.random()*.63);src.stop(end);osc.start(t);osc.stop(end)
        }
        return
      }
      if(kind==='click'){
        const now=ctx.currentTime
        for(const delay of [0,.13]){
          const source=ctx.createBufferSource(),tone=ctx.createOscillator()
          const g=ctx.createGain(),filter=ctx.createBiquadFilter()
          const t=now+delay,duration=.071
          const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),a=b.getChannelData(0)
          for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
          source.buffer=b
          filter.frequency.setValueAtTime(1900,t)
          filter.frequency.exponentialRampToValueAtTime(640,t+duration*.27)
          tone.frequency.setValueAtTime(770,t)
          tone.frequency.exponentialRampToValueAtTime(325,t+duration*.32)
          g.gain.setValueAtTime(.067,t)
          g.gain.exponentialRampToValueAtTime(.00001,t+duration)
          source.connect(filter).connect(g).connect(master);tone.connect(g)
          source.start(t);tone.start(t);tone.stop(t+duration)
        }
        return
      }
      const tread=kind==='tread',roar=kind==='roar',cave=kind==='cavern'
      const start=ctx.currentTime,duration=tread?.26:roar?2.76:cave?3.25:1.17
      const pitch=tread?121:roar?49:cave?78:59
      for(const n of (tread?[1,1.81]:[1,1.041,2.07,3.18,6.31])){
        const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter()
        o.type=roar||cave?'sawtooth':'triangle'
        f.type='lowpass';f.frequency.value=roar?568:cave?326:260
        const t=start+(n>2?.12:0)
        o.frequency.setValueAtTime(n*pitch,t)
        o.frequency.exponentialRampToValueAtTime(n*pitch*(roar?1.79:.8),t+duration*.23)
        o.frequency.exponentialRampToValueAtTime(n*pitch*.53,t+duration)
        g.gain.setValueAtTime(.00001,t)
        g.gain.exponentialRampToValueAtTime((roar?.132:cave?.042:tread?.067:.182)/n,t+(cave?.78:roar?.24:.015))
        g.gain.exponentialRampToValueAtTime(.00001,t+duration)
        o.connect(f).connect(g).connect(master);o.start(t);o.stop(t+duration+.04)
      }
    },
    echo(id){
      const now=ctx.currentTime
      for(let j=0;j<(id<4?5:6);j++){
        const note=ctx.createOscillator(),level=ctx.createGain(),start=now+j*.121
        note.frequency.value=[329.63,493.88,587.33,493.88,659.25,880][j]
        level.gain.setValueAtTime(.001,start)
        level.gain.exponentialRampToValueAtTime(.09,start+.013)
        level.gain.exponentialRampToValueAtTime(.0001,start+1.4)
        note.connect(level).connect(master);note.start(start);note.stop(start+1.42)
      }
    },
    passage(){
      const t=ctx.currentTime
      for(const hz of [57,86,229,344]){
        const source=ctx.createOscillator(),gain=ctx.createGain()
        source.type='sine'
        source.frequency.setValueAtTime(hz,t)
        source.frequency.exponentialRampToValueAtTime(2.4*hz,t+.81)
        source.frequency.exponentialRampToValueAtTime(.68*hz,t+1.71)
        gain.gain.setValueAtTime(.00001,t)
        gain.gain.exponentialRampToValueAtTime(.081,t+.63)
        gain.gain.exponentialRampToValueAtTime(.00001,t+2.4)
        source.connect(gain).connect(master)
        source.start(t);source.stop(t+2.42)
      }
    },
    adjust(id,audible,water,weather,rain=1){
      if(id>=3){weather=0;water=.65}
      const t=ctx.currentTime
      if(audible&&ctx.state==='suspended')ctx.resume().catch(()=>{})
      master.gain.setTargetAtTime(audible?.67:0,t,.1)
      wet.gain.setTargetAtTime(weather===2?(id===2?.031:id===1?.72:.44)*Math.sqrt(rain):0,t,.24)
      const band=[[370,2600,5000],[580,4400,7810],[170,300,1010],[141,631,2460],[83,244,820]][id]
      const levels=[[.28,.14,.047],[.31,.23,.092],[.32,.08,.006],[.168,.056,.013],[.19,.072,.01]][id]
      if(weather===3&&id!==2){
        band.splice(0,3,198,830,3540)
        levels.splice(0,3,.24,.115+.117*rain,.016+.063*rain)
      }
      tracks.forEach(({filter,level},i)=>{
        if(weather===2&&id!==2&&i===2){band[i]=9520;levels[i]=.24*Math.sqrt(rain)}
        filter.frequency.setTargetAtTime(band[i],t,.29)
        level.gain.setTargetAtTime(levels[i]*(.52+.48*water),t,.32)
      })
    },
    dispose(){ctx.close()}
  }
}
