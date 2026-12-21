import assert from 'node:assert/strict'
import {landFrag,seaFrag,skyFrag,finishFrag} from '../src/optics.js'
// Count declared samplers, including inactive uniforms: this is a
// conservative guard for drivers exposing the WebGL 2 minimum of 16.
function samplers(src){
 return [...src.matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?sampler\w+\s+([^;]+);/g)].flatMap(m=>m[1].split(',').map(s=>s.trim()))
}
for(const [name,src] of Object.entries({landFrag,seaFrag,skyFrag,finishFrag})){
 const declarations=samplers(src)
 assert(declarations.length<=16,name+' exceeds guaranteed WebGL2 fragment texture slots: '+declarations.length)
 console.log(name,declarations.length,'declared texture slots')
}
assert(landFrag.includes('sampler2DArray modelSkins,surfaceAtlases'))
assert(landFrag.includes('texture(modelSkins,vec3(coords,layer<=30?0.:1.))'))
for(const i of ['vec3(st,0.)','vec3(uv,1.)','vec3(tile+.014+.472*fract(uv),2.)'])assert(landFrag.includes(i))
console.log('WebGL minimum texture budget and atlas layer routing passed')
