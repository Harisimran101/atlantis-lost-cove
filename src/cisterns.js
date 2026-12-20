// Four sanctuaries cut across the old watercourse. The painted figures and
// the physical relics share a local coordinate system facing the visitor.
import {forks,course,floorAt} from './depths.js'
const {sin,cos,PI}=Math
const lime=[.79,.53,.34],iron=[.31,.211,.16],gilt=[.78,.43,.18],coal=[.104,.072,.055]
const lapis=[.16,1.08,1.16],fire=[1.68,.55,.12],red=[.49,.12,.052],chalk=[.91,.77,.53]
export function cisterns({box,ring,gem,face,random}){
 for(const [level,d] of forks.entries())for(const s of [-1,1]){
   const n=level*2+Number(s>0),y=floorAt(d,true),z=-d
   const X=u=>course(d,true)+s*u
   const Z=v=>z+s*v
   const stone=(u,h,v,w,b,l,c,m=25)=>box(X(u),y+h,Z(v),w,b,l,c,m)
   const cone=(u,h,v,r,b,c,m=25)=>gem(X(u),y+h,Z(v),r,b,r,c,m,9,.38)
   // Chamfered gates with corbelled lintels, lamplight and a dry floor channel.
   for(let i=0;i<25;i++){
     stone(1+i*.54,.019,0,.53,.067,.48,iron)
     for(const t of [-1,1])stone(1+i*.54,.067,t*.213,.49,.03,.034,i%4?gilt:lapis,i%4?26:18)
   }
   for(const b of [4.3,8.6,13.6]){
     for(const t of [-1,1]){
       for(let j=0;j<9;j++){
         const a=1.82-Math.max(0,j-5)**2*.083
         stone(b,.23+j*.48,t*a,.82+.1*random(),.46,.69,j%3?iron:lime)
         if(j===3||j===6)stone(b,.47+j*.48,t*a,.95,.054,.75,gilt,26)
       }
       stone(b-.49,1.83,t*1.82,.075,1.24,.19,iron,26)
       for(let j=0;j<=n;j++)stone(b-.54,1.56+j*.16,t*1.82,.038,.082,.136,lapis,18)
       cone(b-.54,.32,t*1.47,.19,.46,gilt)
       cone(b-.54,.75,t*1.47,.079,.19,fire,18)
     }
     stone(b,4.45,0,1,.45,4.8,lime)
     stone(b,3.98,0,.86,.46,.55,iron)
   }
   // Broken pottery, shell inlays and the surviving instrument.
   for(let j=0;j<32;j++){
     const u=4+random()*10,v=(1.1+random())*(j%2?1:-1)
     cone(u,.075,v,.05+random()*.17,.07+random()*.13,j%3?iron:lime)
   }
   for(const t of [-1,1]){
     stone(12,.43,t*1.43,1.57,.9,.74,iron)
     stone(12,.91,t*1.43,1.7,.12,.79,lime)
     if(n===0){
       for(let i=0;i<6;i++)ring(X(12),y+1+i*.059,Z(t*1.43),.12+i*.046,.054,.032,gilt,26,true,20)
     }else if(n===2){
       for(let i=0;i<5;i++){
         stone(11.48+i*.26,1.13,t*1.41,.21,.32,.24,gilt)
         cone(11.48+i*.26,1.32,t*1.41,.064,.052,chalk)
       }
     }else{
       for(let i=0;i<5;i++)ring(X(12),y+1.36,Z(t*1.43+i*.053),.36+i*.027,.037,.02,i===2?fire:gilt,i===2?18:26,false,24)
       if(n===3)cone(12,1.35,t*1.41,.11,.25,lapis,18)
     }
   }
   // Project the pigment onto a buckled sandstone tablet. Short strokes
   // vary in pressure and colour. No texture atlas or extra draw pass.
   const P=(u,v,l=0)=>[X(14.1+.043*sin(u*4+v)+.028*cos(6*v-u)-l),y+v,Z(u)]
   for(let i=-14;i<14;i++)for(let j=0;j<23;j++){
     const a=i*.16,b=j*.16
     face(P(a,b),P(a+.16,b),P(a+.16,b+.16),P(a,b+.16),lime.map(c=>c*(.91+.12*random())),25)
   }
   function stroke(c,w,...p){
     for(let i=2;i<p.length;i+=2){
       const x=p[i-2],a=p[i-1],u=p[i],b=p[i+1],len=Math.hypot(x-u,a-b),steps=Math.ceil(len/.081)
       for(let k=0;k<steps;k++){
         const h=k/steps,l=(k+1.18)/steps,r=w*(.64+.48*random())/len
         const pt=(f,t)=>P(x+(u-x)*f+t*(b-a)*r,a+(b-a)*f+t*(x-u)*r,.021+.003*random())
         face(pt(h,-1),pt(h,1),pt(l,1),pt(l,-1),c.map(v=>v*(.81+.36*random())),25)
       }
     }
   }
   const hoop=(x,h,r,c)=>stroke(c,.046,...Array.from({length:35},(_,i)=>[x+r*cos(i*PI/17),h+r*sin(i*PI/17)]).flat())
   function person(x,h,k,c,fingers){
     const line=(...a)=>stroke(c,.043*k,...a.map((v,i)=>v*k+(i%2?h:x)))
     hoop(x,h+1.37*k,.116*k,c)
     line(-.34,0,0,.58,.22,.08);line(0,.55,0,1.22)
     line(-.52,1.25,0,.96,.46,1.28)
     for(let j=0;j<fingers;j++)line(.46,1.28,.46+.21*sin(j*.54-1.26),1.28+.22*cos(j*.54-1.26))
   }
   hoop(-1.48,3,.17,red);hoop(1.42,3.1,.089,coal)
   if(n===0){
     for(let i=-1;i<=1;i++)person(i*1.19,1.05,1,red,6)
     for(let i=0;i<6;i++)stroke(coal,.033,-1.66,.31+.089*i,1.64,.32+.089*i)
   }else if(n===2){
     for(let i=0;i<7;i++){
       const x=(i%3-1)*1.23,h=.49+Math.floor(i/3)*.94
       stroke(i===6?chalk:red,.06,x-.51,h+.21,x-.33,h,x+.3,h,x+.46,h+.17)
       person(x,h,.42,coal,5)
     }
   }else{
     hoop(0,1.72,.86,red);hoop(0,1.72,.71,coal)
     person(-1.37,.56,1.04,coal,5);person(1.21,.5,1.24,red,6)
     if(n===1)for(let i=0;i<72;i++){
       const a=i*.24,f=.03*i*.24
       stroke(red,.032,f*cos(a),1.72+f*sin(a),f*cos(a+.26),1.72+f*sin(a+.26))
     }
     else{
       person(0,.86,.79,coal,0)
       stroke(coal,.064,-.46,2.76,0,1.99,.41,2.81)
     }
   }
 }
}
