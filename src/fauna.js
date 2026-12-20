import {cos,sin,ground} from './world.js'
export function fishAt(i,t){
  const g=i>>3,j=i%8
  const a=t*(.132+g*.012)+j*.086+g*1.53
  const x=1+[5,6.1,5.2,3.31,3.02,2.38][g]*sin(a)
  const z=[-19,-23,-27,-9,5,2][g]+1.35*cos(a)+.58*sin(j*28.24)
  const y=Math.max(ground(x,z)+.39,[-5.6,-4.6,-7.1,-2.6,-.78,-.64][g]+.31*sin(6.8*j+a*2.6)+.17*sin(t*.7+j))
  return [x,y,z,Math.atan2(.27*sin(a),cos(a)),g<4?.29+.055*sin(i*89):.16]
}
export function gullAt(i,t){
 const a=t*.093+i*.098
 return [13*sin(a)-6,7.3+1.6*sin(i*2.6)+.53*sin(a*6),-25-9*cos(a)+sin(i*3.2)*4,-a]
}
