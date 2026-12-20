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
  return {
    sound(kind){
      if(kind==='shot'||kind==='click'||kind==='cannon'){
        const shot=kind!=='click',rapid=kind==='cannon',now=ctx.currentTime
        for(const delay of rapid?[0]:shot?[0,.11,.284]:[0,.13]){
          const source=ctx.createBufferSource(),tone=ctx.createOscillator()
          const g=ctx.createGain(),filter=ctx.createBiquadFilter()
          const t=now+delay,duration=rapid?.186:shot?.43:.071
          const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),a=b.getChannelData(0)
          for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
          source.buffer=b
          filter.frequency.setValueAtTime(shot?4200:1900,t)
          filter.frequency.exponentialRampToValueAtTime(shot?210:640,t+duration*.27)
          tone.frequency.setValueAtTime(shot?228:770,t)
          tone.frequency.exponentialRampToValueAtTime(shot?34:325,t+duration*.32)
          g.gain.setValueAtTime((rapid?.31:shot?.56:.067)*(delay&&shot?.16:1),t)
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
      tracks.forEach(({filter,level},i)=>{
        if(weather===2&&id!==2&&i===2){band[i]=9520;levels[i]=.24*Math.sqrt(rain)}
        filter.frequency.setTargetAtTime(band[i],t,.29)
        level.gain.setTargetAtTime(levels[i]*(.52+.48*water),t,.32)
      })
    },
    dispose(){ctx.close()}
  }
}
