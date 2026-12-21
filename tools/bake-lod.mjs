import {getInner} from '../src/underlands.js'
import {getMars} from '../src/mars.js'
// Offline simplification. Retain the original vertex IDs so a level change
// only requires switching indices. Collisions and shadow bakes stay full res.
import fs from 'node:fs'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import {getWorld} from '../src/world.js'
import {getWreck} from '../src/wreck.js'
await opt.ready
function bake(world,name) {
 const v=world.vertices,deep=name==='wreck',mars=name==='mars',cells=new Map()
 const stride=deep?14:mars?10:8
 for(let i=0;i<v.length;i+=27){
   const m=v[i+8],ground=m===0||m===15||m===20
   const x=(v[i]+v[i+9]+v[i+18])/3,y=(v[i+1]+v[i+10]+v[i+19])/3,z=(v[i+2]+v[i+11]+v[i+20])/3
   const size=m===7?40:ground?(mars?27:stride*1.4):stride
   const k=[Math.floor(x/size),Math.floor(z/size),Math.floor((y+(deep?3800:.4))/size),m].join(',')
   let cell=cells.get(k)
   if(!cell){cell={start:[],m,ground};cells.set(k,cell)}
   cell.start.push(i/9)
 }
 const header=[],bytes=[],totals=[0,0,0,0]
 const pack=n=>{while(n>=128){bytes.push(128|(n&127));n>>>=7}bytes.push(n)}
 for(const {start,m,ground} of cells.values()){
   const count=start.length*3
   let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity
   const verts=new Float32Array(count*3),ids=new Uint32Array(count)
   let j=0
   for(const idx of start)for(let k=idx;k<idx+3;k++){
     const x=v[9*k],y=v[9*k+1],z=v[9*k+2]
     minX=Math.min(x,minX);maxX=Math.max(x,maxX)
     minY=Math.min(y,minY);maxY=Math.max(y,maxY)
     minZ=Math.min(z,minZ);maxZ=Math.max(z,maxZ)
     ids[j]=k;verts[j*3]=x;verts[j*3+1]=y;verts[j*3+2]=z;j++
   }
   header.push(minX,minY,minZ,maxX,maxY,maxZ,m)
   // Weld UV-equivalent vertices. Keep seams on stone and leaves, and lock
   // terrain borders to avoid cracks where neighbours use different levels.
   const weld=opt.generatePositionRemap(verts,3)
   const indices=new Uint32Array(count)
   for(let i=0;i<count;i++){
     const a=ids[weld[i]]*9,b=ids[i]*9
     indices[i]=(deep||ground||m===6||m===7||v[a+3]===v[b+3]&&v[a+4]===v[b+4])?weld[i]:i
   }
   const broad=ground||m===7
   const flags=broad?['LockBorder','Sparse','ErrorAbsolute']:['Prune','Sparse','ErrorAbsolute','Permissive']
   let last=count+1
   for(let level=0;level<4;level++){
     let result
     if(level===0||m>=17&&m<=19||m===22&&level<2)result=ids
     else{
       let tolerance=(deep?[0,.052,.17,.55]:m===7?[0,.29,.74,1.9]:m===20?[0,.037,.122,.53]:m===21?[0,.05,.15,.51]:ground?[0,.018,.068,.22]:[0,.038,.106,.32])[level]
       const target=Math.max(3,Math.floor(start.length*[1,.42,.145,.045][level])*3)
       const [list]=opt.simplify(indices,verts,3,target,tolerance,flags)
       let pick=list
       // Sub-pixel bevels, iron fittings and scattered chips are separate
       // islands. At a distance collapse those clusters as a single surface.
       if(level>1&&!broad&&m!==4&&m!==5&&list.length>target*1.6&&count>72){
         const rel=tolerance/Math.max(.01,maxX-minX,maxY-minY,maxZ-minZ)
         const [reduced]=opt.simplifySloppy(indices,verts,3,null,target,rel)
         if(reduced.length&&reduced.length<list.length)pick=reduced
       }
       result=pick.map(i=>ids[i])
     }
     if(last<=result.length){header.push(-1);totals[level]+=last;continue}
     last=result.length
     header.push(last);totals[level]+=last
     // Delta and run coding makes the dominant sequential runs nearly free.
     let prev=-1
     for(let k=0;k<last;){
       let end=k+1
       while(end<last&&result[end]===result[end-1]+1)end++
       const delta=result[k]-prev-1
       const code=(delta<<1)^(delta>>31)
       if(end>k+2){pack(0);pack(end-k);pack(code)}
       else{pack(code+1);end=k+1}
       prev=result[end-1];k=end
     }
   }
 }
 const data=Buffer.from(new Float32Array([903,v.length/9,world.terrainEnd,cells.size,...header]).buffer)
 fs.writeFileSync('public/'+name+'.lod',Buffer.concat([data,Buffer.from(bytes)]))
 console.log(name,cells.size,totals.map(t=>t/3),bytes.length)
}
if(process.argv.includes('--cove')){bake(getWorld(),'cove');process.exit(0)}
if(process.argv.includes('--mars')){bake(getMars(),'mars');process.exit(0)}
if(!process.argv.includes('--inner'))bake(getWorld(),'cove')
if(!process.argv.includes('--new')&&!process.argv.includes('--inner'))bake(getWreck(),'wreck')
if(!process.argv.includes('--inner'))bake(getMars(),'mars')
bake(getInner(),'inner')
