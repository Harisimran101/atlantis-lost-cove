// Same sprite layout as plumes.js. Work only inside each projected quad.
static float puffs[224*12],lamps[8];
static B turbulence[256*256];
fn float *plumeBuffer(){return puffs;}
fn float *flashBuffer(){return lamps;}
fn B *noiseBuffer(){return turbulence;}
static inline float smokeNoise(float x,float y){
 x=x*256+4095.5f;y=y*256+4095.5f;
 int u=(int)x,v=(int)y,a=u&255,b=v&255,c=(u+1)&255,d=(v+1)&255;
 return mixf(mixf(turbulence[a+b*256],turbulence[c+b*256],x-u),
             mixf(turbulence[a+d*256],turbulence[c+d*256],x-u),y-v)/255;
}
static inline U localFlash(U color,float x,float y,float z,float depth){
 float energy=0;
 for(int k=0;k<8;k+=4){
   if(lamps[k+3]<=0)continue;
   float d=sq(lamps[k]-X-depth*x)+sq(lamps[k+1]-Y-depth*y)+sq(lamps[k+2]-Z-depth*z);
   energy+=lamps[k+3]/(.74f+d);
 }
 float g=energy*.95f/(1+energy*.78f);
 return pack(R(color)+g*(31+.88f*R(color)),G(color)+g*(13+.43f*G(color)),Bc(color)+g*(4+.133f*Bc(color)));
}
fn void plumes(int n){
 for(int j=0;j<n&&j<224;j++){
   float *f=puffs+12*j,cx=.5f*W+H*f[0],cy=H*(.5f-f[1]),w=f[2]*H,h=f[3]*H;
   float c=f[4],s=f[5],z=f[6],alpha=f[9],seed=f[10],age=f[11];
   int kind=(int)f[8];
   float width=abs(w*c)+abs(h*s),height=abs(h*c)+abs(w*s);
   int left=hi(0,cx-width),right=lo(W,cx+width+1),top=hi(0,cy-height),bottom=lo(H,cy+height+1);
   for(int y=top;y<bottom;y++)for(int x=left;x<right;x++){
     float a=x-cx,b=cy-y,u=(a*c+b*s)/w,v=(b*c-a*s)/h,r=u*u+v*v;
     if(r>1)continue;
     int i=y*W+x;
     float amp=alpha*(inv[i]>0?sat(.47f+(1/inv[i]-z)/f[7]):1);
     if(amp<.003f)continue;
     U dst=frame[i];
     float dr=R(dst),dg=G(dst),db=Bc(dst);
     if(kind==0){
       float g=255*amp*sq(1-r)*(1-r)/(1+13*r);
       frame[i]=pack(dr+g,dg+g*.48f,db+g*.127f);
       continue;
     }
     if(kind==4){
       float q=sat(1-abs(r-.82f)*7)*amp;
       if(q<=0)continue;
       int ix=x+(int)(u*q*W*.006f),iy=y-(int)(v*q*H*.006f);
       U bg=(U)ix<W&&(U)iy<H?base[ix+iy*W]:0;
       if(bg<=1)bg=dst;
       frame[i]=pack(mixf(dr,R(bg)+66,q),mixf(dg,G(bg)+48,q),mixf(db,Bc(bg)+33,q));
       continue;
     }
     float tx=u*.31f+seed,ty=v*.31f+seed*.43f-age*.22f;
     float cloud=smokeNoise(tx,ty),fine=smokeNoise(tx*2.71f+age*.17f,ty*2.71f+seed);
     float swirl=(cloud-.5f)*.84f+(fine-.5f)*.35f;
     float density=sat((.72f-r+swirl)*2.4f)*sat(5*(1-r)),k=amp*density;
     if(k<.002f)continue;
     if(kind==1){
       float temp=sat(1.15f-age*.95f-r*.86f+swirl*1.68f),keep=1-k*(1-.64f*temp);
       frame[i]=pack(dr*keep+k*(37+467*temp),dg*keep+k*(16+337*temp*temp),db*keep+k*(9+247*sq(sq(temp))*temp));
     }else{
       float dim=(.82f+swirl-.25f*u+.17f*v)*(day==2?.44f:1);
       k*=.68f+.32f*cloud;
       if(kind==3)dim*=.66f+age*.53f;
       frame[i]=pack(mixf(dr,dim*(kind==3?224:26+203*age),k),mixf(dg,dim*(kind==3?138:21+188*age),k),
                     mixf(db,dim*(kind==3?82:19+167*age),k));
     }
   }
 }
}
