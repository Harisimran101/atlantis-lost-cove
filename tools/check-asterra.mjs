import assert from 'node:assert/strict'
import {ground} from '../src/world.js'
import {asterraSites,coldness,earthBounds} from '../src/meridian.js'
import {asterraStation,tablets,outerChart,farSide} from '../src/asterra.js'
import {getAsterra} from '../src/asterraWorld.js'
assert.equal(asterraSites.length,7)
assert.equal(tablets.length,6)
for(const s of asterraSites) {
 assert(farSide(s.pos[2])&&s.pos[2]<earthBounds.south)
 assert(Math.abs(s.pos[1]-ground(s.pos[0],s.pos[2])-1.62)<.01)
}
for(let i=1;i<asterraSites.length;i++) {
 const s=asterraSites[i]; assert.equal(asterraStation({pos:s.pos}),'asterra'+(i-1))
 assert.equal(coldness(s.pos[0],s.pos[2]),0)
}
assert.equal(coldness(12,320)>.98,true)
for(let x=-260;x<=260;x+=4)assert(Math.abs(ground(x,306)-ground(x,306.01))<.1)
const w=getAsterra()
assert(w.vertices.length/9<1e6)
assert(w.vertices.every(Number.isFinite))
assert(w.tree.cells.every(c=>c.sets[0].every(i=>i<w.tree.count)))
assert(outerChart.baseZ+earthBounds.south<outerChart.side)
console.log('Asterra: seven destinations, six connected clues, continuous terrain, climate, finite geometry and valid spatial indices',w.tree.count)
