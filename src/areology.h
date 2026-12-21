// Material and atmospheric transfer for the red basin. Match the projection,
// light direction, lens and elevation datum used by the WebGL passes.
static float dust=1;
fn void climate(float value){dust=value;}
static inline U horizonGate(float u,float v,float time,int back){
 if(back)u=-u;
 float r2=u*u+v*v,r=root(r2),a=angle(v,u),t=time*.67f;
 float arc=st(7*a-3*t+24*r+1.8f*st(3*a-6*r+t));
 float wave=st(19*r+4*a-t)+.59f*st(17*a+60*r+arc*3+t*4);
 float band=r+.009f*wave+.017f*arc;
 float rim=atten(abs(1-r)*31)+1.9f*atten(abs(.925f-band)*176)+.58f*atten(abs(.866f-band-.019f*wave)*91);
 float light=st(6*a+3*t+28*r+.72f*wave);
 float mist=atten(abs(.88f-r)*7)*(.71f+.34f*arc+.21f*wave+.29f*light);
 float flux=rim+mist;
 float px=u+.003f*wave+r2*(.028f*arc+.014f*wave),py=v+.004f*arc+.013f*r2*wave;
 float dx=px+.115f*st(.11f*time)*r2,dy=py+.037f*st(.073f*time);
 unsigned seed=(U)(int)(dx*188+260)*317993u+(U)(int)(dy*188+260)*87943u;
 seed=(seed^(seed>>12))*1640531527u;
 float star=(seed%811)<4?(.54f+.38f*st((int)(seed%47)+time*2)):0;
 float cr=5+30*flux+199*rim+199*star,cg=9+159*flux+87*rim+219*star,cb=25+215*flux+240*star;
 float x=(px-.027f)/.541f,y=(py+.04f)/.541f,f=x*x+y*y;
 if(f<1){
    float z=root(1-f),h=-.808f*x+.479f*y+.276f*z;
    float tex=angle(x,z)*.159155f+.368f+time*.0041f;
    int i=(int)(tex*1024)&1023,j=(int)(256-161.8f*angle(y,root(hi(0,1-y*y))))+(back?512:0);
    U land=orbits[i+(j<<10)];
    float shade=.041f+1.324f*root(sat(h+.039f)),e=sq(1-z)*(.23f+.86f*sat(h+.37f));
    cr=R(land)*shade+e*(back?82:327)+4;cg=G(land)*shade+e*174+7;cb=Bc(land)*shade+e*(back?331:102)+16;
 }else{
   float aura=atten((f-1)*27)*(.22f+.89f*sat(.48f-.67f*x+.58f*y));
   cr+=aura*(back?56:255);cg+=aura*146;cb+=aura*(back?255:91);
 }
 return pack(cr,cg,cb);
}
// Rough rock and alloy with a view-aligned headlamp and reflected bands.
static inline U underground(int m,Vert mat,Dir n,float x,float y,float z,float d,float radial,float u,float v){
 const int warm=Y>1300,lab=z<-96;
 float a=abs(n.x)>abs(n.z)&&abs(n.y)<.67f?z:x,b=abs(n.y)>.67f?z:y;
 U chip=mineral[((int)(a*129+524288)&511)+(((int)(b*141+524288)&511)<<9)];
 U fine=mineral[((int)(a*412+524288)&511)+(((int)(b*429+524288)&511)<<9)];
 float stone=m==25?1:.12f,relief=((chip>>24)+(fine>>24)-254.f)*.0029f-Bc(chip)*.0016f;
 float layers=st(y*16+z*1.28f+1.4f*st(.47f*x+y*2.2f))*.09f;
 float facing=sat((n.x*(X-x)+n.z*(Z-z)+n.y*(Y-y))/(d*root(1+radial))+.08f);
 float bump=(R(chip)+G(fine)-256)*.0015f;
 float beam=lamp*atten(.098f*d)*(.09f*atten(2*radial)+1.27f*atten(radial*9.6f))*(.37f+.85f*sat(facing+bump));
 float wash=.5f+.5f*st(-1.201f*z-1.71f);
 float fall=lo(lo(abs(-z-24),abs(-z-58)),abs(-z-91));
 float warmGlow=atten(.25f*fall*fall)*.25f;
 float l=beam+.052f+.024f*n.y+.036f*wash+.018f*n.x+(lab?.255f:0);
 float intensity=(1+stone*(relief+layers))*lo(1.17f,l)*245;
 float leak=.036f*wash*sat(abs(x)*.32f)*sat(1.4f-.12f*d);
 float rr=mat.r*(intensity+warmGlow*244)+leak*(warm?190:10),gg=mat.g*(.957f*intensity+warmGlow*123)+leak*(warm?62:119),bb=mat.b*(.87f*intensity+warmGlow*55)+leak*(warm?10:146);
 if(m==27){
    U ochre=orbits[((int)(u*1024)&1023)+(((int)(v*1024)&1023)<<10)];
    float edge=sat((hi(abs(u*2-(int)(u*2)-.5f),abs(v*3-(int)(v*3)-.5f))+.038f*relief-.31f)*5.03f);
    edge=edge*edge*(3-2*edge)*.97f;
    float gain=.79f+.42f*beam+.11f*n.x+.35f*relief;
    rr=mixf(R(ochre)*gain,rr,edge);gg=mixf(G(ochre)*gain*.915f,gg,edge);bb=mixf(Bc(ochre)*gain*.79f,bb,edge);
 }
 if(m==25||m==26){
    float f=sq(sq(sq(sq(sat(facing+bump)))));
    float glint=m==26?f*64*atten(d*.1f):f*f*lamp*46*atten(d*.17f);
    rr+=glint*.84f;gg+=glint;bb+=glint*1.11f;
 }
 if(suitCount&&m==25){float ao=1-.7f*sat(1-(sq(x-actorX)+sq(z-actorZ))/.64f);rr*=ao;gg*=ao;bb*=ao;}
 return pack(rr,gg,bb);
}
static inline U redStone(int m,Vert mat,Dir f,float x,float y,float z,float distance){
 float a=abs(f.y)>.66f?x:abs(f.x)>abs(f.z)?z:x;
 float b=abs(f.y)>.66f?z:y;
 U chip=mineral[((int)(a*73+524288)&511)+(((int)(b*81+524288)&511)<<9)];
 U sand=mineral[((int)((a+.26f*b)*391+524288)&511)+(((int)((b-.26f*a)*380+524288)&511)<<9)];
 float nx=(R(chip)+R(sand)-256)*.00112f,ny=(G(chip)+G(sand)-256)*.00112f;
 float direct=sat(f.x*lx+f.y*ly+f.z*lz+(nx*lx+ny*lz)*sat(1-distance/68));
 float textureFade=.14f+.86f*atten(distance*.102f);
 float grain=1+textureFade*(((chip>>24)-128.f)*.00245f+((sand>>24)-128.f)*.00265f-Bc(chip)*.00212f);
 float tone=1,occlusion=1;
 if(m==20){
   float dx=x-castX-9*sxSun,dz=z-castZ-9*szSun-5.4f*denStep;
   float px=x-y*sxSun,pz=z-y*szSun;
   float k=day==1?1.4f:3.6f;
   int a=(int)(128+(px-castX)*k),b=(int)(128+(pz-castZ)*k);
   if((U)a<256&&(U)b<256)occlusion*=1-.00241f*castMask[a+512*b];
   a=(int)(128+(px-carX)*k*5);b=(int)(128+(pz-carZ)*k*5);
   if((U)a<256&&(U)b<256)occlusion*=1-.00256f*castMask[256+a+512*b];
   occlusion*=1-.71f*atten(.14f*(sq(dx)+sq(dz)));
   float dunes=st(x*1.31f+.63f*z+st(z*.38f));
   float ripple=st(z*28+x*10+2.42f*dunes+2.41f*st(.41f*x+.26f*z));
   float scree=sat(.56f+.37f*st(x*.78f+z*.27f)+.29f*st(.51f*z-.34f*x));
   tone+=scree*.119f*ripple*sat(1-distance*.041f)-.129f*(1-scree);
   tone+=.042f*st(.34f*z+.256f*x+dunes)+.042f*st(.074f*(x-z));
   float bed=st(.21f*x+.32f*z+.00588f*(chip>>24))+.55f*st(.71f*z-.17f*x+.00392f*(sand>>24));
   float basalt=sat((.86f-f.y)*2.75f+.47f*(1-scree)+.22f*bed);
   float salt=sat(-.24f*y-.29f*bed-.18f)*.68f;
   mat.r=mixf(mat.r*(1.08f-.56f*basalt),.84f,salt);
   mat.g=mixf(mat.g*(.96f-.26f*basalt),.687f,salt);
   mat.b=mixf(mat.b*(.84f+.07f*basalt),.536f,salt);
   float scour=st(1.57f+z*28+x*10+2.42f*dunes+2.41f*st(.41f*x+.26f*z));
   direct=sat(direct+(.075f*lx+.21f*lz)*scour*scree*sat((21-distance)*.0625f));
   // Paired tyre tracks approaching the stationary vehicle.
   float track=abs(abs(x+2.34f-.53f*st(.23f*lo(0,z+1.3f)))-1.07f);
   if(z<-.35f&&z>-20)tone-=sat((.19f-track)*50)*sat((z+20)*.41f)*(.124f+.088f*st(z*39+track*5));
   if(f.y<.76f){
     float layers=st(y*12+st(z*.62f+x*.15f))+.58f*st(31*y+.31f*z);
     tone+=.103f*layers-.15f;
   }
   int i=(int)((x+544)*N/1088.f),j=(int)((z+544)*N/1088.f);
   if((U)i<N&&(U)j<N)occlusion-=contact[i+j*N]*.00288f;
 }else if(m==21){
   tone+=.114f*st(26*y+.85f*x+.47f*z)+.061f*st(7*y+st(.13f*x));
   grain=1+1.22f*(grain-1);
 }else if(m==28){
   grain=1+1.33f*(grain-1)+.061f*st(y*36+4*st(5*x+4*z));
   tone=1.17f;
 }else grain=1+(m==19?.88f:.11f)*(grain-1);
 float u=(x-y*sxSun+544)*N/1088.f,v=(z-y*szSun+544)*N/1088.f;
 int ix=(int)u,iz=(int)v;
 if(ix>0&&ix<N-1&&iz>0&&iz<N-1){
   int i=ix+iz*N;float e=y+.107f;
   float l=mixf(shadow[i]>e,shadow[i+1]>e,u-ix);
   float h=mixf(shadow[i+N]>e,shadow[i+N+1]>e,u-ix);
   direct*=1-.93f*mixf(l,h,v-iz);
 }
 if(suitCount)occlusion*=1-.63f*sat(1-(sq(x-actorX)+sq(z-actorZ))/.42f);
 float value=grain*tone*occlusion*249;
 float warm=day==1?.81f:1;
 float lambert=direct*(day==1?.92f:.799f);
 float amb=(.35f+.115f*f.y)*(indirect?1:.66f);
 float red0=mat.r*value*(amb+lambert);
 float green0=mat.g*value*(amb*.953f+lambert*warm);
 float blue0=mat.b*value*(amb*1.093f+lambert*warm*warm*.90f);
 if(m==28){
    float edge=sat(1-(f.x*(X-x)+f.y*(Y-512-y)+f.z*(Z-z))/distance);
    float rim=sq(sq(edge))*83+sq(sq(direct))*28;
    red0+=rim;green0+=rim*.7f;blue0+=rim*.49f;
 }
 if(day==2){red0*=.28f;green0*=.47f;blue0*=.81f;}
 return pack(red0,green0,blue0);
}
static inline U marsAir(U c,float dx,float up,float dz,float depth,float t){
 float len=root(dx*dx+up*up+dz*dz),e=sat(up/len);
 float delta=hi(0,1-(dx*lx+up*ly+dz*lz)/len);
 float sky=atten(2.27f*e),blueHalo=atten(delta*(day==1?16:44));
 float spec=atten(delta*462)*94+atten(delta*4100)*147+(delta<.000024f?222:0);
 float r=day==1?200:238,g=day==1?126:174,b=day==1?95:128;
 if(day==2){r=42;g=43;b=57;}
 if(!c){
   float veil=st(dx*7+dz*4+up*37+t*.023f)+.5f*st(up*63+dz*11-t*.032f);
   float l=.96f*sky+.012f*veil;
   r*=.42f+.63f*l;g*=.451f+.64f*l;b*=.59f+.56f*l;
   if(day!=2){
     r+=spec+blueHalo*(day==1?-39:8);
     g+=spec+blueHalo*(day==1?62:52);
     b+=spec+blueHalo*(day==1?133:77);
   }else{
     int a=(int)(dx*597/len),b0=(int)(dz*687/len),h=(int)(up*1173/len);
     U star=a*194373u+b0*395789u+h*1667281u;
     if(star%1139<2){float light=(star%152)*sat(e*5);r+=light;g+=light;b+=light;}
     r+=spec*.31f;g+=spec*.46f;b+=spec*.61f;
   }
   return pack(r,g,b);
 }
 float d=depth*len;
 float hx=X+depth*dx,hz=Z+depth*dz;
 float stream=st(.42f*hz+.063f*hx+t*.33f+st(.15f*hx+t*.17f));
 float low=atten(.38f*abs(Y+depth*up-512.94f));
 float gust=.72f+.115f*st(7*dx-4*dz+up*19+t*.18f)+low*(.62f+.48f*stream);
 float haze=1+low*.038f*stream;r*=haze;g*=haze;b*=haze;
 float tr=atten(.0086f*d*dust*gust);
 return pack(mixf(r,R(c),tr),mixf(g,G(c),tr),mixf(b,Bc(c),tr));
}
