import {marsSites} from './mars.js'
import {dives} from './expedition.js'
export const frontier=[
 {title:'West Court',key:'court',id:2,pos:[-57,-2.59,-8.3],yaw:0,pitch:-.413,note:'A circular court with a broken arch on the western shelf.'},
 {title:'Tide Steps',key:'steps',id:2,pos:[39,1.15,53.3],yaw:0,pitch:-.23,note:'Pillars mark the shallow southern end of the survey.'},
 {title:'Star Gate',key:'portal',id:2,pos:[29,-6.84,-51.4],yaw:0,pitch:0,note:'Swim through the centre of the ring to cross between worlds.'}
]
export const coveExtras=9+dives.length
export const portalIndex=coveExtras+2,marsIndex=portalIndex+1,returnIndex=marsIndex+5
export const tunnelIndex=marsIndex+marsSites.length,interiorIndex=tunnelIndex+2
export const regionOf=site=>site?.inner?'inner':site?.mars?'mars':site?.deep?'wreck':'cove'
