// Perspective volumetric cloud integrator for software rendering. Neighboring
// rays reuse their integrals for a fraction of a second. A change of position,
// time, or lighting invalidates them. The only sky input is a 3D density grid.
static U cacheColor[2048*386],cacheTick[2048*386],modelTick;
static float rayX,rayY,rayZ,solarFlux;
static inline float mixf(float a,float b,float k){return a+(b-a)*k;}
static inline float trilinear(float x,float y,float z,float *flux){
 int a=(int)x,b=(int)y,c=(int)z;
 int i=(a&255)|((b&255)<<8)|(c<<16);
 int j=((a+1)&255)|(i&~255);
 int k=(i&~65535)|((i+256)&65535);
 int l=(k&~255)|(j&255);
 float u=x-a,v=y-b,w=z-c;
 U p=vapor[i],q=vapor[j],r=vapor[k],s=vapor[l];
 U f=vapor[i+65536],g=vapor[j+65536],h=vapor[k+65536],m=vapor[l+65536];
 if(((p|q|r|s|f|g|h|m)&255)==0)return 0;
 *flux=mixf(mixf(mixf(p>>8,q>>8,u),mixf(r>>8,s>>8,u),v),mixf(mixf(f>>8,g>>8,u),mixf(h>>8,m>>8,u),v),w)/255;
 return mixf(mixf(mixf(p&255,q&255,u),mixf(r&255,s&255,u),v),mixf(mixf(f&255,g&255,u),mixf(h&255,m&255,u),v),w)/255;
}
static inline float cloudLight(float x,float y,float z){
 float rise=114.9f-y;
 int u=(int)(32768+(x+sxSun*rise+227.29f-.88f*drift)*.5555556f);
 int v=(int)(32768+(z+szSun*rise+217.21f+.23f*drift)*.5555556f);
 return (vapor[(u&255)+((v&255)<<8)]>>8)/255.f;
}
static void refreshWeather(float t){
 if(abs(rayX-X)+abs(rayY-Y)+abs(rayZ-Z)>1.75f){
   rayX=X;rayY=Y;rayZ=Z;
   for(int i=0;i<2048*386;i++)cacheTick[i]=0;
 }
 modelTick=1+(int)(t*26)*9+day*3+weather;
 solarFlux=cloudLight(X,Y,Z);
}
static U cloudRay(int a,int b){
 int cell=(a&2047)+b*2048;
 U age=modelTick-cacheTick[cell];
 if(cacheTick[cell]&&age%9==0&&age/9<(weather==2?4:9)+((cell*3511u)&3u))return cacheColor[cell];
 float y=lo(1,b*(1/384.f)),slope=root(hi(0,1-y*y));
 float x=lut[(a*4)&8191]*slope,z=-lut[(a*4+2048)&8191]*slope;
 float air=1-atten(5.1f*y);
 float r=mixf(fR,day==0?12:day==1?52:2,air);
 float g=mixf(fG,(day==0?95:day==1?46:5)*(weather==2?.72f:1),air);
 float blueSky=mixf(fB,(day==0?185:day==1?110:17)*(weather==2?.64f:1),air);
 float sr=day==2?.4f:1,sg=day==0?.918f:day==1?.425f:.692f,sb=day==0?.751f:day==1?.158f:1;
 float sun=sat(lx*x+ly*y+lz*z),s8=sq(sq(sq(sun))),s64=sq(sq(sq(s8)));
 if(day==2){
   float mx=(x*(-lz)+z*lx)/root(lz*lz+lx*lx);
   float my=(y-ly*sun)/root(lz*lz+lx*lx);
   float rr=root(mx*mx+my*my)/.0258f;
   float halo=(weather==2?.11f:1)*(87*atten(rr*.135f)+107*atten(rr*.76f))*s8;
   r+=.28f*halo;g+=.45f*halo;blueSky+=.72f*halo;
   if(rr<1.05f&&sun>.95f){
     int i=255*sat(mx/.0516f+.5f),j=255*sat(my/.0516f+.5f);
     float disk=moon[i+j*256],opacity=sat((1.05f-rr)*9.5f);
     r=mixf(r,disk*1.016f,opacity);g=mixf(g,disk*1.039f,opacity);blueSky=mixf(blueSky,disk*1.054f,opacity);
   }else if(weather!=2){
     U hash=cell*104395301u;hash^=hash>>13;hash*=347981u;
     float belt=atten(10*abs(x*.61f-z*-.54f-y*.63f+.31f));
     float stars=hash%1279<3+belt*3?63+(hash>>25):0;
     r+=air*(10*belt+stars*.84f);g+=air*(11*belt+stars*.92f);blueSky+=air*(16*belt+stars);
   }
 }else{
   float gl=power*(52*s8+36*s64+138*sq(sq(sq(sq(s64)))));
   float disk=sat((sun-.999815f)*10526.f)*(weather==2?26:315);
   r+=sr*gl+disk+(day==1?56*atten(y*4):0);
   g+=sg*gl+disk*.95f+(day==1?14*atten(y*4):0);
   blueSky+=sb*gl+disk*.86f;
 }
 float start=hi(.01f,(114-Y)/hi(.0001f,y)),end=lo((200.4f-Y)/hi(.0001f,y),1580.f);
 if(start<end){
   int steps=55;
   float size=(end-start)/steps,d=start+size*(.35f+((cell*1373)&255)*.00124f);
   float scatter=0,direct=0,haze=0,T=1;
   for(int i=0;i<steps;i++,d+=size){
     float h=Y+d*y;
     float a=(X+x*d-.88f*drift+215+.107f*h)*.55555556f+16383.5f;
     float b=(Z+z*d+.23f*drift+221-.033f*h)*.55555556f+16383.5f;
     float c=lo(46.999f,hi(.0f,(h-114)*.5555556f-.5f));
     float light=1;
     float density=trilinear(a,b,c,&light);
     if(density<=.005f)continue;
     int fx=(int)(a*4.37f),fy=(int)(b*4.37f),fz=(int)(c*.93f+2);
     float detail=(vapor[(fx&255)+((fy&255)<<8)+(fz<<16)]&255)/255.f;
     density=hi(0,density-.54f*detail*(1-.68f*density));
     float alpha=1-atten(density*size*.11f),energy=T*alpha;
     T-=energy;
     float mist=atten(.00051f*hi(0,d-141));
     scatter+=energy*mist*(.48f+.934f*c/48+.043f*(1-density));
     direct+=energy*mist*(.115f+.949f*root(light)+.55f*sq(s8)*light*(1-density));
     haze+=energy*(1-mist);
     if(T<.008f)break;
   }
   float forward=day==2?13.5f*s8*sq(sq(sun))+73.2f*sq(sq(s64)):31*s8*sq(sq(sun))+79*sq(s64);
   scatter*=weather==2?.73f:1;
   direct*=weather==2?.53f:1;
   float fade=sat((y-.046f)*10.31f);fade*=fade*(3-2*fade);
   r=mixf(r,r*T+fR*haze+scatter*(day==0?153:day==1?84:11)+direct*((day==0?140:day==1?187:24)+sr*forward),fade);
   g=mixf(g,g*T+fG*haze+scatter*(day==0?177:day==1?61:18)+direct*((day==0?122:day==1?83:36)+sg*forward),fade);
   blueSky=mixf(blueSky,blueSky*T+fB*haze+scatter*(day==0?208:day==1?99:34)+direct*((day==0?84:day==1?39:57)+sb*forward),fade);
 }
 if(polar>0){
   float cloud=polar*sat(.18f+.23f*rainfall+.27f*sq(1-y));
   if(day==2){
     float arc=st(7*x+2*z+drift*.07f)+.28f*st(11*z-13*x);
     float veil=atten(15*abs(y-.49f-.103f*arc))*(.7f+.3f*st(x*97-arc*3+drift*.25f));
     g+=72*veil*polar;blueSky+=53*veil*polar;
   }
   r=mixf(r,fR,cloud);g=mixf(g,fG,cloud);blueSky=mixf(blueSky,fB,cloud);
 }
 cacheTick[cell]=modelTick;
 return cacheColor[cell]=pack(r,g,blueSky);
}
static inline U horizon(float x,float y,float z){
 if(X>450){
   float n=1/root(x*x+y*y+z*z);x*=n;y*=n;z*=n;
   float a=sat(y),h=sat(a*1.28f);h=h*h*(3-2*h);
   float vein=st(8*x+3*z+drift*.125f)+.32f*st(16*z-18*x);
   float glow=atten(15*abs(a-.59f-.127f*vein))*(.66f+.27f*st(117*z+vein*8+drift*.42f));
   float d=root((sq(x-lx)+sq(y-ly)+sq(z-lz))*(sq(X-808)+sq(Y-91)+sq(Z+31)))/18;
   float flare=168*atten(.84f*d)+219*atten(5*abs(d-1));
   float core=sat((1.012f-d)*37);
   float hot=sat(1.27f-d*d+.08f*st(275*y+st(x*102+drift)+drift*.9f));
   return pack(mixf(mixf(fR,7,h)+flare,255,core),
     mixf(mixf(fG,12,h)+100*glow+.58f*flare,140+107*hot,core),
     mixf(mixf(fB,34,h)+66*glow+.18f*flare,33+153*hot,core));
 }
 float u=angle(x,-z)*325.9493f+2048;
 float v=384*sat(y/root(x*x+y*y+z*z));
 // Share neighbouring cloud integrals when the screen is smaller than
 // the angular cache. Keep the fine grid for stars, zoom and photographs.
 int scale=day==2||pace==2||F>700?1:(pace==0&&F<360?4:2);
 int a=(int)u&-scale,b=(int)v&-scale,top=b>=384?384:b+scale;
 float p=(u-a)/scale,q=(v-b)/scale;
 U s=cloudRay(a,b),f=cloudRay(a+scale,b),g=cloudRay(a,top),h=cloudRay(a+scale,top);
 return pack(mixf(mixf(R(s),R(f),p),mixf(R(g),R(h),p),q),
             mixf(mixf(G(s),G(f),p),mixf(G(g),G(h),p),q),
             mixf(mixf(Bc(s),Bc(f),p),mixf(Bc(g),Bc(h),p),q));
}
