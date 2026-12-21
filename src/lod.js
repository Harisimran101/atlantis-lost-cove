// Both renderers use the same baked index sets. Keep the full geometry for
// close views, collision, capture and shadows. Only the submitted indices vary.
const loaded=new Map()
export function requestLevels(deep,load=fetch){
 const name=deep==='inner'?'inner':deep==='mars'?'mars':deep?'wreck':'cove'
 if(!loaded.has(name)){
   loaded.set(name,null)
   return load('/'+name+'.lod').then(r=>r.ok?r.arrayBuffer():null)
     .then(data=>{if(data)loaded.set(name,readLevels(data))})
     .catch(()=>{}) // Missing or stale data falls back to the full mesh.
 }
}
export function levelsFor(world,deep){
 if(world.cave||world.outer)return world.tree
 const entry=loaded.get(world.inner?'inner':deep==='mars'?'mars':deep?'wreck':'cove')
 return entry?.count===world.vertices.length/9&&entry.terrainEnd===world.terrainEnd?entry:null
}
export function readLevels(data){
 const bytes=new Uint8Array(data)
 const header=new Float32Array(bytes.buffer,bytes.byteOffset,Math.floor(bytes.byteLength/4))
 const [version,count,terrainEnd,num]=header
 if(version!==903||count>3400000||num>20000||!num)throw Error('Unknown LOD format')
 let offset=4*(4+num*11)
 function unpack(){
   let a=0,n=0,k
   do{
     if(offset>=bytes.length||n>28)throw Error('Invalid LOD stream')
     k=bytes[offset++];a|=(k&127)<<n;n+=7
   }while(k>=128)
   return a>>>0
 }
 const cells=[]
 for(let i=0;i<num;i++){
   const o=4+i*11,ax=header[o],ay=header[o+1],az=header[o+2]
   const bx=header[o+3],by=header[o+4],bz=header[o+5]
   const hx=.5*(bx-ax)+.095,hy=.5*(by-ay)+.06,hz=.5*(bz-az)+.095
   const sets=[]
   for(let l=0;l<4;l++){
     const n=header[o+7+l]
     if(n<0&&l){sets.push(sets[l-1]);continue}
     if(n>count||n%3)throw Error('Invalid chunk')
     const dst=new Uint32Array(n)
     let prev=-1
     for(let p=0;p<n;){
       let v=unpack(),run=v?1:unpack()
       v=v?v-1:unpack()
       prev+=(v>>>1)^-(v&1)
       if(!run||run+p>n||prev+run>=count||prev< -1)throw Error('Invalid vertex ID')
       for(let j=0;j<run;j++)dst[p++]=++prev
     }
     sets.push(dst)
   }
   cells.push({x:(ax+bx)*.5,y:(ay+by)*.5,z:(az+bz)*.5,hx,hy,hz,top:by,base:ay,layer:header[o+6],sets})
 }
 return {count,terrainEnd,cells}
}
// Front-to-back order reduces overdraw. The two passes keep independent
// histories to avoid uploads on small turns and rapid LOD changes at borders.
export function visibility(tree,out){
 const last=new Int8Array(tree.cells.length).fill(-1)
 const visible=[],stats={count:0,dirty:true,levels:[0,0,0,0],cells:0,source:tree.count/3}
 let oldX=Infinity,oldY=0,oldZ=0
 return function select(pose,aspect,q,mirror=false,border=1,pressure=1){
   let [x,y,z,yaw,pitch,fov]=pose
   const deep=y< -3000
   if(mirror){y=-y;pitch=-pitch}
   const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
   const fy=Math.tan(fov*.5)*border,fx=fy*aspect
   const factor=(q===2?.66:q===0?1.58:1)*pressure*(mirror?1.8:1)*Math.min(1.45,Math.tan(fov*.5)/.59)
   let changed=Math.abs(oldX-x)+Math.abs(oldY-y)+Math.abs(oldZ-z)>4
   visible.length=0
   const far=tree.indoor?44:deep?260:360
   for(let i=0;i<tree.cells.length;i++){
     const cell=tree.cells[i]
     const {hx,hy,hz}=cell,a=cell.x-x,b=cell.y-y,c=cell.z-z
     const forward=sy*a-cy*c,d=cp*forward+sp*b
     const reach=Math.abs(sy)*hx+Math.abs(cy)*hz
     const depthExtent=Math.abs(cp)*reach+Math.abs(sp)*hy
     const dx=Math.abs(a*cy+c*sy)-Math.abs(cy)*hx-Math.abs(sy)*hz
     const dy=Math.abs(b*cp-sp*forward)-Math.abs(cp)*hy-Math.abs(sp)*reach
     if(mirror&&cell.top<-.04||d+depthExtent<.07||d-depthExtent>far||dx>fx*(d+depthExtent)||dy>fy*(d+depthExtent)){
       if(last[i]!==-1){changed=true;last[i]=-1}
       continue
     }
     const u=Math.max(0,Math.abs(a)-hx),v=Math.max(0,Math.abs(b)-hy),w=Math.max(0,Math.abs(c)-hz)
     const dist=Math.sqrt(u*u+v*v+w*w)
     const behindWater=!deep&&!mirror&&y>0&&cell.top<-.65
     const scale=cell.layer===7?.4:behindWater?1.45:1
     let level=last[i]
     const k=dist*factor*scale
     const limits=deep?shipRanges:y>350?marsRanges:coveRanges
     if(tree.indoor||q===3)level=0
     else if(level<0)level=k<limits[0]?0:k<limits[1]?1:k<limits[2]?2:3
     else{
       while(level<3&&k>1.09*limits[level])level++
       while(level>0&&k<.91*limits[level-1])level--
     }
     if(last[i]!==level){last[i]=level;changed=true}
     cell.order=dist+.14*Math.abs(d)
     cell.level=level
     visible.push(cell)
   }
   stats.dirty=changed
   if(changed){
     visible.sort(front)
     stats.levels.fill(0)
     let pos=0
     for(const cell of visible){
       const list=cell.sets[cell.level]
       out.set(list,pos);pos+=list.length;stats.levels[cell.level]+=list.length/3
     }
     oldX=x;oldY=y;oldZ=z
     stats.count=pos;stats.cells=visible.length
   }
   return stats
 }
}
const front=(a,b)=>a.order-b.order
const marsRanges=[11,29,67],coveRanges=[7,18,37],shipRanges=[20,42,83]
