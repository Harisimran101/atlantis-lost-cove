// The rings share topology in both worlds. The opening is an actual disc in
// the depth pass, so the event horizon is occluded by masonry and the player.
export const coveGate=[29,-6.88,-59.8],marsGate=[0,514.74,12]
const {cos,sin,PI}=Math
export const frameRadius=2.54
export function portalDistance([x,y,z],mars){
 const [a,b,c]=mars?marsGate:coveGate
 return [Math.hypot(x-a,y-b),z-c]
}
export function addGate(tri,solids,mars=false){
 const [x,y,z]=mars?marsGate:coveGate
 const pt=(a,r,d)=>[x+r*sin(a),y+r*cos(a),z+d]
 const brass=[.86,.55,.219],patina=[.182,.29,.296],bronze=[.49,.288,.11],ceramic=[.069,.105,.126]
 const emit=[.36,1.48,1.65],amber=[1.88,1.05,.29]
 const face=(a,b,c,d,m,col)=>{tri(a,b,c,m,col);tri(a,c,d,m,col)}
 function arc(a,b,r,R,d,D,col,m=19,n=1){
   for(let j=0;j<n;j++){
     const u=a+(b-a)*j/n,v=a+(b-a)*(j+1)/n
     for(let side of [-1,1]){
       const p=side*d,q=side*D
       face(pt(u,r,q),pt(u,R,q),pt(v,R,q),pt(v,r,q),m,col)
       face(pt(u,r,p),pt(u,r,q),pt(v,r,q),pt(v,r,p),m,col)
       face(pt(u,R,p),pt(u,R,q),pt(v,R,q),pt(v,R,p),m,col)
       if(!j)face(pt(u,r,p),pt(u,R,p),pt(u,R,q),pt(u,r,q),m,col)
       if(j===n-1)face(pt(v,r,p),pt(v,R,p),pt(v,R,q),pt(v,r,q),m,col)
     }
   }
 }
 const tau=2*PI
 for(let i=0;i<112;i++){
   const a=tau*i/112,b=tau*(i+1)/112
   tri([x,y,z],pt(a,2.56,0),pt(b,2.56,0),17,emit,[0,0],[sin(a),cos(a)],[sin(b),cos(b)])
 }
 arc(0,tau,2.54,3.35,0,.29,ceramic,19,112)
 for(const [r,R,d,c,m] of [[2.54,2.593,.329,emit,18],[2.62,2.68,.37,brass,19],[2.71,2.748,.32,bronze,19],[3.164,3.225,.35,brass,19],[3.274,3.31,.32,emit,18]])arc(0,tau,r,R,.27,d,c,m,112)
 for(let i=0;i<40;i++){
   const a=i*tau/40
   arc(a-.075,a+.075,2.78,3.12,.27,.342,i%2?patina:bronze,19,3)
   arc(a-.069,a+.069,2.797,3.1,.34,.347,ceramic,19,2)
   // Engraved, non-repeating five-bit constellation cartouches.
   for(let k=0;k<5;k++){
     const r=2.83+.052*k,w=(i+5)&(1<<k)?.038:.012
     arc(a-w,a+w,r,r+.021,.346,.354,i%5===0?amber:emit,18)
   }
   arc(a-.012,a+.012,3.32,3.384,.236,.372,brass)
   if(i%5===0){
     const c=a+PI/40
     arc(c-.049,c+.049,2.58,3.55,.17,.413,brass,19,3)
     arc(c-.038,c+.038,2.65,3.49,.41,.441,ceramic,19,2)
     arc(c-.014,c+.014,2.7,3.41,.44,.457,amber,18)
     arc(c-.031,c+.031,3.25,3.32,.45,.463,amber,18)
   }
   if(Math.abs(sin(a))>.42)solids.push({material:"metal",x:x+2.995*sin(a),z,r:.39,y:y+2.995*cos(a)+.36,base:y+2.995*cos(a)-.36})
 }
 for(let step=0;step<4;step++){
   const h=y-2.44-step*.273,w=2.43+step*.54,d=1.13+step*.73
   const A=[x-w,h,z-d],B=[x+w,h,z-d],C=[x+w,h,z+d],D=[x-w,h,z+d]
   face(A,B,C,D,19,step%2?patina:ceramic)
   for(const [a,b] of [[A,B],[B,C],[C,D],[D,A]]){
     const drop=(p,k)=>[p[0],h-k,p[2]]
     face(a,b,drop(b,.52),drop(a,.52),19,bronze)
     face(drop(a,.046),drop(b,.046),drop(b,.074),drop(a,.074),18,emit)
   }
 }
}
