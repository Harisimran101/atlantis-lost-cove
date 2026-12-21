// WebAssembly triangle rasterizer for browsers without WebGL2.
// zig cc -target wasm32-freestanding -nostdlib -O3 -ffast-math -Wl,--no-entry -Wl,--export-dynamic -Wl,--export-memory -o public/cove.wasm src/raster.c
typedef unsigned int U;
typedef unsigned char B;
typedef struct{float x,y,z,u,v,r,g,b,m;} Vert;
typedef struct{float x,y,z,u,v;} V;
#define fn __attribute__((visibility("default")))
#define N 2048
#define PX (1500*1000)
#define lo(a,b) __builtin_fminf(a,b)
#define hi(a,b) __builtin_fmaxf(a,b)
#define abs(a) __builtin_fabsf(a)
#define root(a) __builtin_sqrtf(a)
static Vert geo[3400000];
// The scene is fixed between visits. Batches of nearby faces share a conservative
// world-space bounding sphere to reject entire plants and columns before projection.
#define BATCH 144
static struct Cluster {Vert center; float radius, top;} cluster[3400000/BATCH+1];
static int boundsReady;
#define VMAX 3400000
static U visible[2*VMAX];
static int mainLen=-1,mirrorLen=-1,pace=2,skipMirror;
fn void selectMesh(int mainCount,int mirrorCount,int tier,int reuse){
 mainLen=mainCount;mirrorLen=mirrorCount;pace=tier;skipMirror=reuse;
}
static float lamp;
fn void dive(float light,int change){lamp=light;if(change)boundsReady=0;}
static float actorX,actorY,actorZ;
static int staticCount,actorCount,suitCount;
static float denStep,castX,castZ,carX,carZ;
static B castMask[512*256];
fn void denmarch(float phase,int body,float a,float b,float c,float d){castX=a;castZ=b;carX=c;carZ=d;denStep=phase;suitCount=body;}
fn void avatar(int fixed,int count,float x,float y,float z){
 staticCount=fixed;actorCount=count;actorX=x;actorY=y;actorZ=z;
}
static void measure(int size){
 for(int i=boundsReady?staticCount/BATCH*BATCH:0;i<size;i+=BATCH){
   float ax=9999,ay=9999,az=9999,bx=-9999,by=-9999,bz=-9999;
   for(int j=i;j<size&&j<i+BATCH;j++){
     Vert p=geo[j];
     ax=lo(ax,p.x);ay=lo(ay,p.y);az=lo(az,p.z);
     bx=hi(bx,p.x);by=hi(by,p.y);bz=hi(bz,p.z);
   }
   float a=bx-ax,b=by-ay,c=bz-az;
   cluster[i/BATCH]=(struct Cluster){{ax+a*.5f,ay+b*.5f,az+c*.5f,0,0,0,0,0,0},.501f*root(a*a+b*b+c*c),by};
 }
 boundsReady=1;
}
static unsigned short slopeMap[16*512*512];
static U skins[2048*2048],expeditionSkins[2048*2048];
static U orbits[1024*1024];
static U wetSurface[PX],mineral[512*512];
static B moon[256*256];
static float roof[N*N];
static float shadow[N*N],inv[PX],lut[8192];
static U mats[1024*1024],leaves[1024*1024],wind[65536],frame[PX],base[PX];
static U karst[1024*1024],temple[1024*1024],mirror[PX/4+1600];
static unsigned short vapor[256*256*48];
static U detail[1024*1024],probes[120*120*32];
static int indirect;
static B depths[512*512];
static B net[512*512],contact[N*N];
static int W,H,MW,MH,reflecting,day,weather;
static float lx,ly,lz,sxSun,szSun,sxWet,szWet,drift,red,green,blue,fR,fG,fB,power;
static float X,Y,Z,S,C,A,D,F,rainfall;
fn void* ptr(int i){
 switch(i){
   case 24:return expeditionSkins;case 23:return skins;case 22:return castMask;case 21:return orbits;case 20:return visible;case 0:return geo;case 1:return mats;case 2:return leaves;case 3:return vapor;case 4:return wind;case 5:return shadow;case 6:return frame;case 7:return lut;
   case 9:return karst;case 10:return temple;case 11:return net;case 12:return contact;
   case 13:return detail;case 14:return probes;case 15:return depths;
   case 16:return slopeMap;case 17:return moon;case 18:return roof;case 19:return mineral;
   default:return inv;
 }
}
static inline float sat(float x){return hi(0,lo(1,x));}
static inline float st(float x){return lut[((int)(x*1303.7973f))&8191];}
static inline float R(U c){return c&255;}
static inline float G(U c){return (c>>8)&255;}
static inline float Bc(U c){return (c>>16)&255;}
static inline U pack(float r,float g,float b){
 return (U)lo(255,hi(0,r))|((U)lo(255,hi(0,g))<<8)|((U)lo(255,hi(0,b))<<16)|0xff000000u;
}
static inline float sq(float x){return x*x;}
static inline float atten(float x){return 1/(1+x*(1+.56f*x));}
static inline float angle(float x,float y){
 float a=abs(x),b=abs(y),k=lo(a,b)/(hi(a,b)+.00001f);
 float f=k*(.9998f+k*k*(-.3276f+k*k*(.1593f-k*k*.0461f)));
 if(b<a)f=1.570796f-f;
 if(y<0)f=3.141593f-f;
 return x<0?-f:f;
}
fn void lighting(int mode,int wet,float x,float y,float z,float t,int gi,float rain){
 rainfall=rain;
 indirect=gi;
 day=mode;weather=wet;
 float n=1/root(x*x+y*y+z*z);
 lx=x*n;ly=y*n;lz=z*n;sxSun=x/y;szSun=z/y;
 float syWet=root(sq(1/.7502f)-lx*lx-lz*lz);
 sxWet=lx/syWet;szWet=lz/syWet;
 drift=(wet==1&&day==0?466.f:0.f)+t*(wet==2?3.72f:wet==0?.48f:1.28f);
 red=day==2?.324f:1;green=day==2?.455f:day==1?.7f:1;blue=day==2?.614f:day==1?.57f:1;
 fR=day==0?168:day==1?255:31;fG=day==0?214:day==1?169:46;fB=day==0?237:day==1?120:70;
 power=day==2?.51f:1;
 if(wet==2){
   float a=day==2?.24f:.79f;
   red*=.66f;green*=.78f;blue*=.88f;
   fR+=(107-fR)*a;fG+=(135-fG)*a;fB+=(158-fB)*a;power*=.09f;
 }
}
static float polar;
#include "sky.h"
static inline float light(float x,float y,float z){
 float u=(x-(y<0?sxWet:sxSun)*y+128)*8.f,v=(z-(y<0?szWet:szSun)*y+128)*8.f;
 if(X<450&&Z>282&&abs(Y)<350){u=(x-(y<0?sxWet:sxSun)*y+320)*3.2f;v=(z-(y<0?szWet:szSun)*y-180)*3.2f;}
 if(X>450){float k=91/hi(5,91-y);u=(328+(x-808)*k)*3.2f;v=(289+(z+31)*k)*3.2f;}
 int a=(int)u,b=(int)v;
 if(a<9||b<9||a>=N-9||b>=N-9)return 1;
 int k=a+b*N;
 float bias=y+.064f;
 float left=(shadow[k]>bias)*(1-(u-a))+(shadow[k+1]>bias)*(u-a);
 float right=(shadow[k+N]>bias)*(1-(u-a))+(shadow[k+N+1]>bias)*(u-a);
 float amount=left+(right-left)*(v-b);
 if(pace==0)return 1-(weather==2?.21f:.54f)*amount;
 int r=lo(7,hi(1,1+(shadow[k]-bias)*.81f));
 int others=(shadow[k-r]>bias)+(shadow[k+r]>bias)+(shadow[k-r*N]>bias)+(shadow[k+r*N]>bias);
 int k2=r>2?r-2:1;
 others+=(shadow[k-k2*(N+1)]>bias)+(shadow[k+k2*(N+1)]>bias)+(shadow[k-k2*(N-1)]>bias)+(shadow[k+k2*(N-1)]>bias);
 return 1-(weather==2?.21f:.54f)*(.32f*amount+.085f*others);
}
static inline float lines(float x,float z,float u,float v,float t){
 int a=(int)(x*65.53f+u*6+4*t+32768),b=(int)(z*65.53f+v*6+7*t+32768);
 int c=(int)(x*86.53f+v*5-6*t+32768),d=(int)(z*86.53f-u*5-3*t+32768);
 float r=net[(a&511)+((b&511)<<9)],s=net[(c&511)+((d&511)<<9)];
 return .268f*r+.221f*s+r*s*.00143f;
}
static inline V camera(Vert v){
 float x=v.x-X,y=v.y-Y,z=v.z-Z,d=S*x-C*z;
 return (V){C*x+S*z,D*y-A*d,A*y+D*d,v.u,v.v};
}
static inline V cut(V a,V b){
 float t=(.079f-a.z)/(b.z-a.z);
 return (V){a.x+t*(b.x-a.x),a.y+t*(b.y-a.y),.079f,a.u+t*(b.u-a.u),a.v+t*(b.v-a.v)};
}
static inline V proj(V p){
 float q=1/p.z;
 return (V){W*.5f+p.x*F*q,H*.5f-p.y*F*q,q,p.u*q,p.v*q};
}
static inline float frac(float x){return x-__builtin_floorf(x);}
static inline U blend4(U a,U b,U c,U d){
 return ((a&0xfcfcfcfc)>>2)+((b&0xfcfcfcfc)>>2)+((c&0xfcfcfcfc)>>2)+((d&0xfcfcfcfc)>>2);
}
// Trilinear irradiance reconstruction. The voxel order is X, Z, Y.
static inline void bounce(float x,float y,float z,float illumination,float *r,float *g,float *b){
 float fx=(x+60)-.5f,fz=(z+68)-.5f,fy=(y+12)-.5f;
 if(fx<0||fz<0||fy<0||fx>=119||fz>=119||fy>=31)return;
 int u=fx,v=fz,w=fy;
 fx-=u;fz-=v;fy-=w;
 float a=0,cr=0,cg=0,cb=0;
 U *p=probes+u+120*(v+w*120);
 for(int j=0;j<4;j++){
   float weight=(j&1?fz:1-fz)*(j&2?fy:1-fy)/255;
   int i=(j&1)*120+(j>>1)*14400;
   U low=p[i],high=p[i+1];
   float f1=weight*fx,f0=weight-f1;
   cr+=f0*R(low)+f1*R(high);cg+=f0*G(low)+f1*G(high);
   cb+=f0*Bc(low)+f1*Bc(high);a+=f0*(low>>24)+f1*(high>>24);
 }
 float vis=1-a*.265f,k=(.15f+.54f*power)*(1.39f-illumination)/hi(.4f,illumination);
 *r*=vis+root(cr)*k;*g*=vis+root(cg)*k;*b*=vis+root(cb)*k;
}
// Per-triangle tangent frame with separate handedness for mirrored UVs.
typedef struct{float x,y,z;} Dir;
typedef struct{Dir n,t,b;} Basis;
#include "areology.h"
#include "combustion.h"
static inline float dot3(Dir a,Dir b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline Dir product(Dir a,Dir b){return (Dir){a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline Dir combo(Dir a,float u,Dir b,float v){return (Dir){a.x*u+b.x*v,a.y*u+b.y*v,a.z*u+b.z*v};}
static inline Dir normalized(Dir a){
 float r=1/root(hi(1.e-15f,dot3(a,a)));return (Dir){a.x*r,a.y*r,a.z*r};
}
static inline Basis basis(Vert a,Vert b,Vert c){
 Dir d={b.x-a.x,b.y-a.y,b.z-a.z},e={c.x-a.x,c.y-a.y,c.z-a.z};
 Dir n=normalized(product(d,e));
 float sign=((b.u-a.u)*(c.v-a.v)-(c.u-a.u)*(b.v-a.v))<0?-1:1;
 Dir t=normalized(combo(d,sign*(c.v-a.v),e,sign*(a.v-b.v)));
 Dir bit=product(n,t);
 if(sign<0)bit=combo(n,0,bit,-1);
 if(dot3(n,(Dir){X-a.x,Y-a.y,Z-a.z})<0)n=combo(n,-1,d,0);
 return (Basis){n,t,bit};
}
static inline U sampleNormal(int m,float x,float y){
 int u=(int)(x*512.f+262144),v=(int)(y*512.f+262144);
 return slopeMap[(m<<18)+((v&511)<<9)+(u&511)];
}
static inline float NX(U value){return ((int)(value&255)-128)*.007874016f;}
static inline float NY(U value){return ((int)(value>>8)-128)*.007874016f;}
// Store the wet surface's projected coordinates once in the geometry pass.
// Animate the film separately so steady rain can reuse the depth buffer.
static inline U rainFilm(int i,U col,float time){
 U sample=wetSurface[i];if(!sample)return col;
 int x=sample&511,y=(sample>>9)&511;
 U bead=slopeMap[(13<<18)+(y<<9)+x];
 if(sample&(1<<18)){
   int q=(y-(int)(time*(59.392f+91.648f*rainfall)))&511;
   int w=(x+(int)(2.6f*st(y*.043f+time)))&511;
   U flow=slopeMap[(14<<18)+(q<<9)+w];
   if(sq(NX(flow))+sq(NY(flow))>sq(NX(bead))+sq(NY(bead)))bead=flow;
 }
 if(bead==32896)return col;
 float u=NX(bead),v=NY(bead),w=(sample>>19)*sat(.34f+.66f*rainfall)/1024.f;
 float glint=sat(-.53f*u-.892f*v),rim=sat(.52f*u+.88f*v);
 float light=(sq(sq(glint))*194+sq(rim)*81+16)*w;
 float mask=1-.29f*w*sat((u*u+v*v)*4);
 return pack(R(col)*mask+.87f*light*red,G(col)*mask+light*green,Bc(col)*mask+light*blue);
}
// Resolve visibility before evaluating material, GI and specular response.
// Alpha-cutout leaves still write depth only where a leaf is present.
static float hitU[PX],hitV[PX];
static void draw(V a,V b,V c,Vert mat,int tri){
 a=proj(a);b=proj(b);c=proj(c);
 float den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
 if(abs(den)<(pace==2?.025f:reflecting?.49f:pace==0?.315f:.118f))return;
 int x0=hi(0,__builtin_ceilf(lo(a.x,lo(b.x,c.x)))),x1=lo(W-1,hi(a.x,hi(b.x,c.x)));
 int y0=hi(0,__builtin_ceilf(lo(a.y,lo(b.y,c.y)))),y1=lo(H-1,hi(a.y,hi(b.y,c.y)));
 if(x0>x1||y0>y1)return;
 float da=(b.y-c.y)/den,db=(c.y-a.y)/den;
 float ea=(c.x-b.x)/den,eb=(a.x-c.x)/den;
 int m=mat.m;

 for(int y=y0;y<=y1;y++){
    float p=da*(x0-c.x)+ea*(y-c.y),q=db*(x0-c.x)+eb*(y-c.y);
    float sy=(.5f*H-y)/F;
    int started=0;
    for(int x=x0;x<=x1;x++,p+=da,q+=db){
      float w=1-p-q;
      if(p<-.00002f||q<-.00002f||w<-.00002f){if(started)break;continue;}
      started=1;
      int i=x+W*y;
      float iz=p*a.z+q*b.z+w*c.z;
      if(iz<=inv[i])continue;
      float depth=1/iz,u=(p*a.u+q*b.u+w*c.u)*depth,v=(p*a.v+q*b.v+w*c.v)*depth;
      if((m==4||m==5)&&Y> -3000){
        int tx=(m-4)*512+(int)(sat(u)*511),ty=(int)(sat(v)*1023);
        if((leaves[ty*1024+tx]>>24)<93)continue;
      }
      if(m>=31&&(expeditionSkins[(int)(sat(u)*2047.99f)+2048*(int)(sat(v)*2047.99f)]>>24)<115)continue;
      if(reflecting&&Y+depth*(A+sy*D)<-.04f)continue;
      inv[i]=iz;base[i]=tri+1;hitU[i]=u;hitV[i]=v;
    }
 }
}
#include "glacier.h"
static void resolve(int end,int n,const U *ids){
 int last=-1,m=0;
 Vert mat;
 Basis axes;
 for(int y=0;y<H;y++){
    float sy=(.5f*H-y)/F;
    for(int x=0;x<W;x++){
      int i=y*W+x,tri=(int)base[i]-1;
      if(tri<0){last=-1;continue;}
      // Sample broad, distant faces at half the shading rate during
      // navigation, without relaxing depth, silhouette or leaf tests.
      if(pace==0&&m<17&&tri==last&&x>0&&x+1<W&&((x+y)&1)&&inv[i]<.107f&&
         base[i+1]==(U)(tri+1)&&m!=4&&m!=5&&Y> -3000){
        base[i]=base[i-1];wetSurface[i]=0;continue;
      }
      if(tri!=last){
        int direct=n<0||tri>=end,k=tri+staticCount-end;
        mat=geo[direct?k:ids[tri]];m=mat.m;
        axes=basis(mat,geo[direct?k+1:ids[tri+1]],geo[direct?k+2:ids[tri+2]]);
        last=tri;
      }
      float u=hitU[i],v=hitV[i],depth=1/inv[i];
      if(m>=29){
        Dir f=axes.n;
        U pixel=(m<=30?skins:expeditionSkins)[(int)(sat(u)*2047.99f)+2048*(int)(sat(v)*2047.99f)];
        float rim=1-sat(f.z*C*D-f.x*S*D-f.y*A);
        float light=.60f+.22f*f.y+.72f*sat(f.x*lx+f.y*ly+f.z*lz);
        float k=day==2?.62f:1.f;
        float edge=rim*rim*(m==29?45:m>=32&&m<=34?12:30)*k;
        if(m==30){
          U grain=mineral[((int)(u*9216)&511)+(((int)(v*9216)&511)<<9)];
          Dir h=normalized((Dir){lx-S*D,ly-A,lz+C*D});
          float s=sat(dot3(f,h)+.00081f*(R(grain)-128));
          float slick=sq(sq(sq(sq(sq(s)))));
          float seam=sat((R(pixel)-Bc(pixel)-41)*.014f);
          float value=light*k*(.88f+.00102f*G(grain));
          float glint=k*(rim*rim*.43f+slick);
          base[i]=pack((R(pixel)*value*.79f+edge+69*glint+71*seam)*mat.r,
             (G(pixel)*value*.71f+edge*.84f+115*glint+12*seam)*mat.g,
             (Bc(pixel)*value*.77f+edge*.68f+130*glint+3*seam)*mat.b);
          wetSurface[i]=0;continue;
        }
        base[i]=pack((R(pixel)*light*k+edge)*mat.r,(G(pixel)*light*k+edge*.83f)*mat.g,(Bc(pixel)*light*k+edge*.73f)*mat.b);
        wetSurface[i]=0;continue;
      }
      if(m==17||m==18||m==19||m==23||Y>350){
        const float sx=(x-W*.5f)/F,d=D-sy*A;
        float wx=X+depth*(C*sx+S*d),wy=Y+depth*(A+sy*D),wz=Z+depth*(S*sx-C*d);
        wetSurface[i]=0;
        if(m==17)base[i]=1;
        else if(m==18||m==23)base[i]=pack(255*mat.r,255*mat.g,255*mat.b);
        else if(Y>800)base[i]=underground(m,mat,axes.n,wx,wy,wz,depth,sx*sx+sy*sy,u,v);
        else if(Y>350)base[i]=redStone(m,mat,axes.n,wx,wy-512,wz,depth);
        else{
          U relief=mineral[((int)((wx+wz*.53f)*133+262144)&511)+(((int)(wy*128+262144)&511)<<9)];
          float l=(.61f+.36f*axes.n.y+.25f*axes.n.z+(relief>>24)*.0029f)*236;
          base[i]=pack(l*mat.r,l*mat.g+13,l*mat.b+22);
        }
        continue;
      }
      if(Y < -3000){
        float sx=(x-W*.5f)/F,d=D-sy*A;
        float wx=X+depth*(C*sx+S*d),wy=Y+depth*(A+sy*D)+3800,wz=Z+depth*(S*sx-C*d);

        Dir f=axes.n;
        int top=abs(f.y)>.71f;
        float a=top?wx:(abs(f.x)>abs(f.z)?wz:wx),b0=top?wz:wy;
        int ix=(int)(a*106+524288)&511,iy=(int)(b0*92+524288)&511;
        U small=mineral[ix+(iy<<9)],flake=mineral[((int)(a*387+524288)&511)+(((int)(b0*421+524288)&511)<<9)];
        U drip=mineral[((int)(a*72+524288)&511)+(((int)(b0*15+524288)&511)<<9)];
        float speck=((small>>24)-128.f)*.0026f+((flake>>24)-128.f)*.0028f;
        float pit=(Bc(small)*.73f+Bc(flake)*.27f)*.00392f;
        float rust=sat(((drip>>24)-117.f)*.013f+speck*.71f+.18f);
        float nl=sat(abs(f.x*(C*sx+S*d)+f.y*(A+sy*D)+f.z*(S*sx-C*d))/root(1+sx*sx+sy*sy));
        float bright=.391f+.49f*nl+.27f*sat(f.y*.86f-f.x*.44f+f.z*.19f);
        float grain=(m>=11&&m<16)?1+speck-.71f*pit+.00091f*(R(flake)+G(small)-255):1;
        float r=mat.r,g=mat.g,b=mat.b;
        if(m>=11&&m<=14){
          float k=rust*(m==12?.61f:.53f);
          r=mixf(r,.584f,k);g=mixf(g,.248f,k);b=mixf(b,.098f,k);
          float wet=sat((.43f-wy)*.93f);
          float silt=sq(sat(f.y))*(.22f+.35f*rust)+wet*.24f;
          r+=.084f*silt;g+=.18f*silt;b+=.184f*silt;
        }
        // Silt in sheltered pockets is darker than exposed ridges. Break
        // the repeating fine mineral texture with broad streaks of scale.
        if(m>=11&&m<=15){
          float scour=st(.78f*wx+.425f*wz+.64f*st(wz*.7f)+.28f*wy)*st(.394f*wz+.646f*wy+.22f*wx);
          grain*=1+.19f*scour;
          if(m==15){
            float keel=sat((20-abs(wx-(wz<0?6:0)))*.084f)*sat((abs(wz)-219)*.1f)*sat((369-abs(wz))*.1f);
            grain*=1-.68f*keel;
          }
          if(m==14)grain*=.79f+.21f*sat(12*abs(frac(wx*6.5f)-.5f));
        }
        float value=grain*bright*285;
        if(m==15)value*=.741f;
        base[i]=pack(r*value,g*value,b*value);
        continue;
      }
      float iceMix=0;U icePixel=0;
      if(m<=2&&X<450&&Y>-3000){
        float rr=sat((root(sq(mat.x/265)+sq((mat.z-20)/235))-.53f)/.35f),ss=sat((mat.z-113)/58);
        float thaw=sat((mat.z-318)/69);float chill=hi(rr*rr*(3-2*rr),ss*ss*(3-2*ss))*(1-thaw*thaw*(3-2*thaw));
        iceMix=sat((chill-.44f)/.51f);
        float wy=Y+depth*(A+sy*D);
        iceMix=iceMix*iceMix*(3-2*iceMix)*sat((wy+4)/6);
        if(iceMix>.002f){
          float sx=(x-W*.5f)/F,d=D-sy*A;
          icePixel=glacier(axes.n,X+depth*(C*sx+S*d),wy,Z+depth*(S*sx-C*d),depth,mat.r>.9f?1:0);
          if(iceMix>.998f){wetSurface[i]=0;base[i]=icePixel;continue;}
        }
      }
      U pixel=0xffffffff;
      if(m<4){
         int tx=(m&1)*512+3+(int)(frac(u)*506),ty=(m>>1)*512+3+(int)(frac(v)*506);
         int uv=ty*1024+tx;pixel=depth<4?mats[uv]:blend4(mats[uv],mats[uv+1],mats[uv+1024],mats[uv+1025]);
      }else if(m==4||m==5){
         int tx=(m-4)*512+(int)(sat(u)*511),ty=(int)(sat(v)*1023);
         pixel=leaves[ty*1024+tx];
      }else if(m==7){
         int at=(int)(frac(u)*1024)+(int)(frac(v)*1024)*1024;
         pixel=blend4(karst[at],karst[(at+2)&1048575],karst[(at+2048)&1048575],karst[(at+2050)&1048575]);
      }else if(m>7){
         int tx=((m-7)&1)*512+13+(int)(frac(u)*485),ty=((m-7)>>1)*512+13+(int)(frac(v)*485);
         int at=ty*1024+tx;
         pixel=blend4(temple[at],temple[at+1],temple[at+1024],temple[at+1025]);
      }

      float sx=(x-W*.5f)/F,d=D-sy*A;
      float wx=X+depth*(C*sx+S*d),wy=Y+depth*(A+sy*D),wz=Z+depth*(S*sx-C*d);


      float brightness=depth>66?1:light(wx,wy,wz)*(.85f+.15f*cloudLight(wx,wy,wz));
      float r=R(pixel)*mat.r*brightness,g=G(pixel)*mat.g*(brightness*.91f+.09f),b=Bc(pixel)*mat.b*(brightness*.71f+.29f);
      float layer=(m<4||m>=8)?1-sat(1-abs(wy)*2.4f)*(m==1?.43f:.21f):1;
      if(actorCount&&m!=6&&wy<actorY-1.32f&&wy>actorY-2.13f){
        float d=sq(wx-actorX)+sq((wz-actorZ)*.84f);
        layer*=1-.49f*sq(sat(1-d*1.81f));
      }
      if((reflecting&&pace<2)||(pace==0&&depth>16&&m!=6&&day!=2)){
        if(!reflecting&&m>=8){r*=.94f;g*=.98f;b*=.94f;}
        if(!reflecting&&m==4){g=g*.81f+8;b+=10;}
        // The water blurs detail smaller than the reflection texel.
        wetSurface[i]=0;
        float dim=.92f*layer;
        const float fog=atten(hi(0,depth-12)*(weather==2?.011f+.009f*rainfall:X>450?.0051f:.0084f));
        base[i]=pack(fR+(r*dim*red-fR)*fog,fG+(g*dim*green-fG)*fog,fB+(b*dim*blue-fB)*fog);
        continue;
      }
      if(m==0){
        int u=(int)((wx+128)*8.f+.5f),v=(int)((wz+128)*8.f+.5f);
        if(X<450&&Z>282&&abs(Y)<350){u=(int)((wx+320)*3.2f);v=(int)((wz-180)*3.2f);}
        if(X>450){u=(int)((wx-480)*3.2f);v=(int)((wz+320)*3.2f);}
        if((U)u<N&&(U)v<N)layer*=1-contact[u+N*v]*.00392f;
      }
      if(m==4||m==5){g=g*.81f+8;b+=10;}
      if(!reflecting&&(m==1||m==2||m>=8)){
        float a=wx*.33f-wz*.223f,c=-wy*.21f+wz*.19f;
        int k=528+(int)(frac(a)*475)+(16+(int)(frac(c)*475))*1024;
        U patch=blend4(temple[k],temple[k+1],temple[k+1024],temple[k+1025]);
        int q=(((int)(a*23.55f+16384))&255)+((((int)(c*23.55f+16384))&255)<<8);
        int l=(((int)(a*62.2f+16384))&255)+((((int)(c*62.2f+16384))&255)<<8);
        float algae=sat((Bc(wind[q])*.56f+Bc(wind[l])*.25f+G(patch)*.19f-139)*.022f)*(.28f+.72f*sat(1-wy));
        r*=.694f+.00224f*R(patch);g*=.704f+.00236f*G(patch);b*=.734f+.00194f*Bc(patch);
        r+=algae*(R(patch)*.075f-.61f*r);g+=algae*(G(patch)*.11f-.26f*g);b+=algae*(Bc(patch)*.075f-.49f*b);
      }
      if(depth<(pace==0?5:33)&&!reflecting&&(m<=2||m>=8)){
        int tile=m==0?0:m==1?1:m>8?3:2;
        float su=m==0?wx*1.193f:(wx-.46f*wz)*.719f,sv=m==0?wz*1.193f:(wy+.697f*wz)*.719f;
        int at=(tile&1)*512+14+(int)(483*frac(su))+1024*((tile>>1)*512+14+(int)(483*frac(sv)));
        U grain=blend4(detail[at],detail[at+1],detail[at+1024],detail[at+1025]);
        float dc=R(grain)*.27f+G(grain)*.59f+Bc(grain)*.14f-(tile==0?180:tile==1?182:tile==2?84:102);
        layer*=1+dc*sat((33-depth)*.03846f)*(m==0?.00357f:.00294f);
        if(tile==3){
          float patina=.51f*sat((G(grain)-R(grain)-26)/52);
          r+=(R(grain)*brightness*mat.r-r)*patina;
          g+=(G(grain)*brightness*mat.g-g)*patina;
          b+=(Bc(grain)*brightness*mat.b-b)*patina;
        }
      }
      Dir f=axes.n;
      float U0=m==6?.681f*wx-.28f*wz:u,V0=m==6?.681f*wy+.49f*wz:v;
      U norm=sampleNormal(m,U0,V0);
      float gain=(m==4||m==5?.38f:.51f)*sat(1-(depth-2)/(m==7?145:23));
      float pxn=NX(norm)*gain,pyn=NY(norm)*gain;
      int foliage=m==4||m==5,metal=m>=9;
      float pores=metal?.052f:foliage?.15f:m==0?.94f:.81f;
      float rough=metal?.324f:foliage?.418f:m==0?.79f:.72f;
      if(!reflecting&&pace>0&&!foliage&&m!=3&&(depth<48||m==7)){
        float freq=m==7?.058f:m==0?.89f:m==6?1.04f:.376f;
        int top=m==0||abs(f.y)>.69f;
        float a=(top||abs(f.x)<abs(f.z)?wx:-wz)*freq;
        float b0=(top?wz:-wy)*freq;
        int p=(int)(a*512+262144)&511,q=(int)(b0*512+262144)&511;
        U slab=mineral[p+q*512];
        int ix=(int)((.6f*a-.8f*b0)*877+262277)&511,iy=(int)((.8f*a+.6f*b0)*877+262559)&511;
        U fleck=mineral[ix+iy*512];
        float blend=sat((Bc(wind[(((int)(a*18+4096))&255)+((((int)(b0*18+4096))&255)<<8)])-63)*.0075f);
        float fade=(m==7?sat((202-depth)/140):sat((48-depth)/31))*(m==0?.22f:m==6?.36f:metal?.56f:1);
        float pit=(Bc(slab)+(Bc(fleck)-Bc(slab))*blend)*.00392f;
        float vary=((slab>>24)*(1-blend)+(fleck>>24)*blend)*.00392f-.52f;
        pores=sat(pores+.24f*vary+.33f*pit);
        rough=sat(rough+.33f*vary+.23f*pit);
        layer*=1+fade*(.24f*vary-.71f*pit);
        float slope=.0043f*fade*sat((17-depth)*.11f);
        pxn+=((R(slab)-128)*(1-blend)+(R(fleck)-128)*blend)*slope;
        pyn+=((G(slab)-128)*(1-blend)+(G(fleck)-128)*blend)*slope;
      }
      Dir perturb=combo(axes.t,pxn,axes.b,pyn);
      Dir normal=normalized(combo(f,1,perturb,1));
      Dir hv=normalized((Dir){X-wx,Y-wy,Z-wz});
      Dir sun=wy<0?normalized((Dir){sxWet,1,szWet}):(Dir){lx,ly,lz};
      float ndl=sat(dot3(sun,normal));
      float reflected=sat(dot3(normal,normalized(combo(sun,1,hv,1))));
      float spec=sq(sq(sq(sq(reflected))));
      float edge=sq(sat(1-dot3(normal,hv)));
      layer*=.985f+.27f*(ndl-sat(dot3(sun,f)))+.23f*(normal.y-f.y);
      if(wy<0)layer*=.837f+.201f*sat(normal.y);
      float shine=brightness*spec*(metal?76:(foliage?39:12));
      if(foliage){
        float trans=26*sq(sat(-dot3(sun,hv)))*brightness*power;
        r=.97f*r+trans;g=.93f*g+trans;b+=.38f*trans;
      }
      if(metal){r+=m==9?17:4;g+=m==9?10:7;b+=m==9?2:8;}
      if(day==2){
        shine+=brightness*(.15f+.85f*ndl)*(33+104*edge);
        if(m==4||m==5){g+=18*brightness;b+=10*brightness;}
      }
      wetSurface[i]=0;
      if(weather==2&&wy>-.015f){
        int a=(int)((wx+.137f*wy+288)*(N/576.f)+.5f),b0=(int)((wz-.055f*wy+288)*(N/576.f)+.5f);
        float delta=(U)a<N&&(U)b0<N?roof[a+b0*N]-wy:0;
        float exposed=1-sat((delta-.058f)/.423f);
        float wall=1-abs(f.y);
        float film=(.25f+.75f*exposed)*(.71f+.29f*sat(f.y));
        float wet=hi(film,wall*.61f);if(m==4||m==5)wet=hi(wet,.67f);
        wet*=sat(.52f+.55f*rainfall);
        layer*=1-wet*(.024f+.284f*pores);
        rough+=(.112f-rough)*wet*(.84f-.19f*pores);
        shine+=wet*(5+52*edge+(51-28*rough)*sat(2*dot3(hv,normal)*normal.y-hv.y));
        if(!reflecting&&depth<13){
          float scale=m==4||m==5?1.21f:.76f;
          float su=(abs(f.y)>.64f||abs(f.z)>abs(f.x)?wx:wz)*scale;
          float sv=(abs(f.y)>.64f?wz:-wy)*scale;
          int weight=(int)(1024*wet*sat((13-depth)*.124f)*(m==0?.21f:1));
          wetSurface[i]=((int)(512*su+262144)&511)|(((int)(512*sv+262144)&511)<<9)|((wall>.36f)<<18)|(weight<<19);
        }
      }
      if((metal||weather==2)&&!reflecting){
        float aa=sq(hi(.045f,rough*rough)),D=aa/(3.14159f*sq(1+(aa-1)*sq(reflected)));
        float nv=hi(.015f,dot3(normal,hv));
        float v=.5f/hi(.001f,ndl*root(nv*nv*(1-aa)+aa)+nv*root(ndl*ndl*(1-aa)+aa));
        float l=lo(135,root((metal?.31f:.027f)*D*v*ndl)*85)*brightness*power;
        r+=l;g+=l*(m==9?.75f:1);b+=l*(m==9?.46f:1);
      }
      r+=.89f*shine;g+=.99f*shine;b+=1.13f*shine;
      if(indirect&&(pace>0||depth<6))bounce(wx,wy+.21f,wz,brightness,&r,&g,&b);
      if(m==1||m>7)layer*=1.13f;
      r*=red*layer;g*=green*layer;b*=blue*layer;
      if(day==2&&m==10){r+=5;g+=34;b+=37;}
      if(day==2&&m>=8&&wy>0){r+=13;g+=14;b+=15;}
      if(day==2&&wy<-.13f){
        float q=1/(1+.76f*(sq(abs(wx-1.5f)-3.67f)+sq(wy+6.9f)+sq(wz+18.22f)));
        q+=.78f/(1+.49f*(sq(abs(wx-1.5f)-4.7f)+sq(wy+6.1f)+sq(wz+25.1f)));
        g+=37*q;b+=45*q;
      }
      if(day==2&&m==6&&wy<-.55f){float f=sat((mat.r-mat.g-.27f)*2.24f);r+=14*f;g+=77*f;b+=87*f;}
      if(m==6&&mat.g>1.25f){g+=100;b+=116;}
      if(m==6&&mat.r>2.4f&&wy>11){r+=190;g+=121;b+=42;}
      float haze=1-atten(hi(0,depth-12)*(weather==2?.011f+.009f*rainfall:X>450?.0051f:.0084f));
      haze=1-haze;
      base[i]=pack(mixf(fR+(r-fR)*haze,R(icePixel),iceMix),mixf(fG+(g-fG)*haze,G(icePixel),iceMix),mixf(fB+(b-fB)*haze,Bc(icePixel),iceMix));
    }
 }
}
static void pass(int width,int height,int size,float x,float y,float z,float cy,float sy,float cp,float sp,float focal){
 W=width;H=height;X=x;Y=y;Z=z;
 float rr=sat((root(sq(X/265)+sq((Z-20)/235))-.53f)/.35f),ss=sat((Z-113)/58);polar=X<450&&abs(Y)<350?hi(rr*rr*(3-2*rr),ss*ss*(3-2*ss)):0;
 float thaw=sat((Z-318)/69);polar*=1-thaw*thaw*(3-2*thaw);
 if(polar>0){
   fR=mixf(fR,day==2?26:day==1?208:174,polar);
   fG=mixf(fG,day==2?47:day==1?159:202,polar);
   fB=mixf(fB,day==2?67:day==1?159:220,polar);
 }
 if(X>450){fR=day==2?11:day==1?145:51;fG=day==2?32:day==1?77:125;fB=day==2?48:day==1?89:135;}
 C=cy;S=sy;A=sp;D=cp;F=focal;
 float tanX=.501f*W/F,tanY=.501f*H/F;
 for(int j=0;j<H;j++){
   float v=(H*.5f-j)/F,front=D-A*v,up=A+v*D;
   for(int i=0;i<W;i++){
     float h=(i-W*.5f)/F;
     int k=i+W*j;
     inv[k]=0;
     base[k]=0;
   }
 }
 const int n=reflecting?mirrorLen:mainLen;
 const U *ids=visible+(reflecting?VMAX:0);
 const int end=n<0?staticCount:n;
 float ex=root(1+tanX*tanX),ey=root(1+tanY*tanY);
 for(int i=0;i<end+actorCount;i+=3){
   if(n<0&&i%BATCH==0){
     struct Cluster k=cluster[i/BATCH];
     V center=camera(k.center);
     if((reflecting&&k.top<-.04f)||center.z+k.radius<.079f||abs(center.x)>center.z*tanX+k.radius*ex||abs(center.y)>center.z*tanY+k.radius*ey){i+=BATCH-3;continue;}
   }
   int direct=n<0||i>=end,start=i+staticCount-end;
   Vert m=geo[direct?start:ids[i]],v1=geo[direct?start+1:ids[i+1]],v2=geo[direct?start+2:ids[i+2]];
   if(reflecting&&m.y<-.04f&&v1.y<-.04f&&v2.y<-.04f)continue;
   V a=camera(m),b=camera(v1),c=camera(v2);
   if(a.z<.079f&&b.z<.079f&&c.z<.079f)continue;
   if(a.x>a.z*tanX&&b.x>b.z*tanX&&c.x>c.z*tanX)continue;
   if(a.x<-a.z*tanX&&b.x<-b.z*tanX&&c.x<-c.z*tanX)continue;
   if(a.y>a.z*tanY&&b.y>b.z*tanY&&c.y>c.z*tanY)continue;
   if(a.y<-a.z*tanY&&b.y<-b.z*tanY&&c.y<-c.z*tanY)continue;
   if(a.z>=.079f&&b.z>=.079f&&c.z>=.079f){draw(a,b,c,m,i);continue;}
   V pv[3]={a,b,c},v[5];int n=0;
   for(int k=0;k<3;k++){
     V from=pv[k],to=pv[(k+1)%3];
     if(from.z>=.079f)v[n++]=from;
     if((from.z>=.079f)!=(to.z>=.079f))v[n++]=cut(from,to);
   }
   if(n>2)draw(v[0],v[1],v[2],m,i);
   if(n>3)draw(v[0],v[2],v[3],m,i);
 }
 resolve(end,n,ids);
}
// A reflected camera records the island, foliage and arch into a half-resolution
// color buffer, with the submerged triangles clipped out. Only update on motion.
fn void render(int width,int height,int size,float x,float y,float z,float cy,float sy,float cp,float sp,float focal){
 if(mainLen<0)measure(size);
 if(y>-.25f&&y<350&&!skipMirror){
   reflecting=1;
   float ratio=pace==2?.5f:pace==1?.38f:.28f;
   MW=hi(1,width*ratio);MH=hi(1,height*ratio);
   pass(MW,MH,size,x,-y,z,cy,sy,cp,-sp,focal*ratio);
   for(int j=0;j<MH;j++)for(int i=0;i<MW;i++)mirror[i+MW*j]=base[i+MW*(MH-1-j)];
 }
 reflecting=0;
 pass(width,height,size,x,y,z,cy,sy,cp,sp,focal);
}
static inline U noise(float x,float z){return wind[(((int)(x+16384))&255)+((((int)(z+16384))&255)<<8)];}
static inline float shoal(float x,float z){
 float u=x*2+255.5f,v=z*2+255.5f;
 if(u<0||u>=511||v<0||v>=511)return 1;
 int i=(int)u+512*(int)v;
 float a=frac(u),b=frac(v);
 float dep=(depths[i]*(1-a)+depths[i+1]*a)*(1-b)+(depths[i+512]*(1-a)+depths[i+513]*a)*b;
 dep=sat(dep/132.6f);return dep*dep*(3-2*dep);
}
fn void water(float t,float amplitude,float hitx,float hitz,float age,float clarity,float foamAmount){
 if(Y>800){
   solarFlux=0;
   int warm=Y>1300;
   for(int i=0;i<W*H;i++){
     float d=inv[i]>0?1/inv[i]:64;
     float k=atten(d*.048f)*sat((44-d)*.111f);
     U c=base[i];
     frame[i]=pack(mixf(warm?11:2,R(c),k),mixf(warm?5:7,G(c),k),mixf(warm?6:11,Bc(c),k));
   }
   return;
 }
 if(Y>350){
   solarFlux=1;
   for(int y=0;y<H;y++){
     float v=(.5f*H-y)/F,d=D-A*v,up=A+D*v;
     for(int x=0;x<W;x++){
       const int i=x+W*y;
       const float h=(x-.5f*W)/F;
       U c=base[i]==1?horizonGate(hitU[i],hitV[i],t,1):base[i];
       if(c&&(lamps[3]>0||lamps[7]>0))c=localFlash(c,S*d+C*h,up,-C*d+S*h,1/inv[i]);
       frame[i]=marsAir(c,S*d+C*h,up,-C*d+S*h,c?1/inv[i]:400,t);
     }
   }
   return;
 }
 refreshWeather(t);
 float level=.065f*st(-.53f*X+.237f*Z-2.39f*t)+.029f*st(.29f*X+.58f*Z-2.5f*t)+.042f*st(1.26f*X+.94f*Z-3.93f*t)+.034f*st(1.83f*Z-.86f*X-4.45f*t)+.016f*st(3.5f*X+1.7f*Z-6.17f*t+1.57f);
 level+=.00793f*st(2*(-.53f*X+.237f*Z-2.39f*t)-1.57f)+.006426f*st(2*(1.26f*X+.94f*Z-3.93f*t)-1.57f);
 int submerged=Y<level*amplitude*(.24f+.76f*shoal(X,Z));
 for(int y=0;y<H;y++){
  float v=(.5f*H-y)/F,d=D-A*v,up=A+D*v;
  for(int x=0;x<W;x++){
    int k=y*W+x;
    // In motion, interleave expensive ocean shading on flat-depth spans.
    // Leave every silhouette, coastline and near-field sample intact.
    if(pace==0&&Y> -3000&&(submerged||up<-.002f)&&((x+y)&1)&&x>0&&x<W-1&&y>0&&y<H-1){
      float z=inv[k],epsilon=.00008f+.031f*z;
      if((submerged||z*(Y+.24f)<-up)&&z<.6f&&
         abs(z-inv[k-1])<epsilon&&abs(z-inv[k+1])<epsilon&&
         abs(z-inv[k-W])<epsilon&&abs(z-inv[k+W])<epsilon){
        frame[k]=0;continue;
      }
    }
    if(base[k]==1){
      U gate=horizonGate(hitU[k],hitV[k],t,0);
      float fog=atten(.027f/inv[k]);
      frame[k]=pack(R(gate)*fog,mixf(89,G(gate),fog),mixf(115,Bc(gate),fog));continue;
    }
    U pixel=Y> -3000&&weather==2&&base[k]?rainFilm(k,base[k],t):base[k];float z=inv[k]>0?1/inv[k]:420;
    float h=(x-.5f*W)/F;
    float dx=S*d+C*h,dz=-C*d+S*h;
    if(Y < -3000){
      const float len=root(1+h*h+v*v);
      float range=z*len/clarity;
      float fog=atten(.033f*range),far=atten(.014f*range);
      float cone=atten((sq(h-.094f)+sq(v+.04f))*3.6f);
      float beam=atten((sq(h+.36f)+sq(v-.16f))*9.5f);
      float flood=(.41f+1.21f*cone+.49f*beam)*lamp;
      float shade=0;
      // Local screen-space occlusion, sampled in opposite pairs to cancel
      // the slope of a smooth surface. Ignore gaps larger than 3 metres.
      if(z<92){
        int radius=(int)hi(2,lo(22,F*.53f/z));
        for(int j=0;j<4;j++){
          int dx=j==0?0:j==1?radius:(radius*3)/5,dy=j==1?0:j==0?radius:j==2?dx:-dx;
          if(x<dx||x+dx>=W||y<__builtin_abs(dy)||y+__builtin_abs(dy)>=H)continue;
          int f=dx+W*dy;
          float a=1/hi(.001f,inv[k+f]),b=1/hi(.001f,inv[k-f]);
          shade+=sat((z-.5f*(a+b)-.041f)*3)*sat((3-abs(a-z))*.71f)*sat((3-abs(b-z))*.71f);
        }
      }
      float l=flood*fog*(1-.128f*shade);
      float dust=1-fog;
      float sky=(.28f+.52f*sat(.48f+up*.96f)+.41f*cone+.32f*beam)*(.28f+.72f*lamp);
      float r=R(pixel)*l*atten(.018f*range)+dust*sky*5;
      float g=G(pixel)*(l+.17f*far)+dust*sky*48+6;
      float b=Bc(pixel)*(l+.32f*far)+dust*sky*73+11;
      frame[k]=pack(r,g,b);
      continue;
    }
    if(!pixel&&(up>=-.0001f||submerged||up*420+Y>-.66f))pixel=horizon(dx,up,dz);
    if(submerged){
      float air=up>0?-Y/up:500;
      int above=up>0&&air<z;
      float dist=above?hi(0,air):z;
      float wx=X+dist*dx,wz=Z+dist*dz;
      float env=sat(.53f+up*.8f);
      U n=noise(wx*19+t*8,wz*19-t*6);
      float wave=(R(n)+G(n)-256)*.0039f;
      float shaft=st(6*dx+3*dz+.43f*t)+st(14*dx-3*dz+.71f*t);
      float sun=(2.5f+4.5f*shaft)*env;
      float r=R(pixel),g=G(pixel),b=Bc(pixel);
      if(above){
        float window=sat((up/root(1+h*h+v*v)-.63f+wave*.18f*amplitude)*7);
        r=19*red+window*(r*.67f+55*red);g=102*green+window*(g*.51f+33*green);b=138*blue+window*(b*.41f+21*blue);
        sun+=amplitude*(wave*38+6*st(wx*2.7f+wz+t*3))*sat(13/dist);
        float shimmer=sat(.44f+wave*.6f+.27f*st(wx*5+wz+1.8f*t));
        sun+=sq(shimmer)*shimmer*65;
      }else{
        float wy=Y+up*dist;
        float caustic=lines(wx-sxWet*wy,wz-szWet*wy,wave,st(wx+wz+t),t);
        float lit=light(wx,wy,wz);
        sun+=caustic*(.16f+.58f*amplitude)*lit*atten(.044f*dist);
        float shade=.985f+.079f*st(wx*.9f+wy*.48f+wz*.25f+t*.36f);
        r*=.88f*shade;g*=1.045f*shade;b*=1.047f*shade;
      }
      if(Z< -31&&X>13&&X<45){
        float q=sq(wx-29)+sq(wz+59.8f)+sq(Y+up*dist+6.88f);
        float l=atten(.057f*q)*(.93f+.07f*st(t*2));
        g+=l*69;b+=l*90;
      }
      float deep=sat(-.073f*(Y+lo(0,Y+up*dist)));
      float fog=atten(.045f*dist/clarity),g0=(79-54*deep+env*78)*(day==2?.57f:1),b0=(111-64*deep+env*94)*(day==2?.66f:1);
      float volumetric=0;
      int taps=pace==2?5:pace==1?3:2;
      for(int i=0;i<taps;i++){
        float step=lo(25,dist)*((.45f+i)/taps),qx=X+step*dx,qy=Y+step*up,qz=Z+step*dz;
        int a=(int)((qx-qy*sxWet+128)*8.f),b=(int)((qz-qy*szWet+128)*8.f);
        float lit=(a<0||b<0||a>=N||b>=N||shadow[a+b*N]<qy+.08f)?1:.15f;
        float ux=qx-sxWet*qy,uz=qz-szWet*qy;
        U n=noise(ux*6.656f+t*.512f,uz*6.656f-t*.768f);
        float sheet=sat(.56f+.45f*st(ux*2.65f-uz*.771f+(G(n)-128)*.01085f+t*.32f));
        float ray=sat(.54f+.00351f*(R(n)-128)+.0011f*(G(n)-128));
        volumetric+=lit*(ray*ray*ray+.27f*sq(sq(sheet))*sheet)*atten(.039f*step-.069f*lo(qy,0));
      }
      sun+=volumetric*(205.f/taps)*sat(.79f+up)*sat(.135f*dist);
      float alignment=sat((dx*sxWet+up+dz*szWet)/root((1+h*h+v*v)*(1+sxWet*sxWet+szWet*szWet)));
      sun+=84*sq(sq(sq(sq(alignment))));
      sun*=power;
      frame[k]=pack(6*red+(r-6*red)*atten(.119f*dist/clarity)+sun*.65f,g0*green+(g*1.07f-g0*green)*fog+sun,b0*blue+(b*1.12f-b0*blue)*atten(.037f*dist/clarity)+sun);
      continue;
    }
    if(up>=-.0001f){frame[k]=pixel;continue;}
    float surface=hi(.01f,Y)/(-up);
    if(surface>z+.21f*amplitude/(-up)){frame[k]=pixel;continue;}
    float wx=X+surface*dx,wz=Z+surface*dz;
    float dist=sat(20/(1+surface)),wx1=1.26f*wx+.94f*wz-3.93f*t,wz1=1.83f*wz-.86f*wx-4.45f*t;
    float swell=-.53f*wx+.237f*wz-2.39f*t,tide=.29f*wx+.58f*wz-2.5f*t;
    float wave=amplitude*dist*(.065f*st(swell)+.029f*st(tide)+.042f*st(wx1)+.034f*st(wz1)+.016f*st(3.5f*wx+1.7f*wz-6.17f*t+1.57f));
    float shelf=shoal(wx,wz);
    wave+=amplitude*dist*(.00793f*st(2*swell-1.57f)+.006426f*st(2*wx1-1.57f));
    wave*=.24f+.76f*shelf;
    float depth=wave-Y-z*up;
    if(depth<0){frame[k]=pixel;continue;}
    U n=noise(wx*23+t*5,wz*23-t*6),n2=noise(wx*61-t*6,wz*61+t*9);
    float nx=.055f*st(wx1+1.57f)-.034f*st(wz1+1.57f)+(R(n)+.54f*R(n2)-197)*.00057f;
    float nz=.053f*st(wx1+1.57f)+.064f*st(wz1+1.57f)+(G(n)+.56f*G(n2)-200)*.00061f;
    U n3=noise(wx*147+t*20,wz*147+t*16);
    nx=nx*.687f+(R(n3)-128)*.00028f-.03445f*st(swell+1.57f)+.00841f*st(tide+1.57f);
    nz=nz*.687f+(G(n3)-128)*.00028f+.0154f*st(swell+1.57f)+.01682f*st(tide+1.57f);
    if(age<2.7f){
      float ax=wx-hitx,az=wz-hitz,rad=root(ax*ax+az*az)+.001f,front=rad-age*1.14f;
      float f=.28f*st(31*front)*atten(abs(front)*11+age)/rad;
      nx+=f*ax;nz+=f*az;
    }
    nx+=.012f*st(2*wx1)-.0084f*st(2*swell)-.031f*st(3.5f*wx+1.7f*wz-6.17f*t);
    nz+=.009f*st(2*wx1)+.00376f*st(2*swell)-.015f*st(3.5f*wx+1.7f*wz-6.17f*t);
    U ripples=sampleNormal(15,.621f*wx+t*.074f,.621f*wz-t*.041f);
    nx+=.021f*NX(ripples);nz+=.021f*NY(ripples);
    if(weather==2){
      if(surface<17)for(int j=0;j<(pace==0&&surface>4?1:2);j++){
        float u=wx*(j?2.81f:1.95f)+31*j,vv=wz*(j?2.81f:1.95f)+17*j;
        U seed=noise(__builtin_floorf(u),__builtin_floorf(vv));
        float phase=frac((1.29f+.00161f*G(seed))*t+.10588f*R(seed));
        float cx=frac(u)-.5f-(R(seed)-128)*.00107f,cz=frac(vv)-.5f-(G(seed)-128)*.00107f;
        float r=root(cx*cx+cz*cz)+.001f,f=r-phase*.447f;
        float pulse=atten(abs(f)*17)*st(91*f+1.57f)+.52f*atten(abs(f+.093f)*24)*st(97*(f+.093f)+1.57f);
        float impact=.115f*rainfall*pulse*(1-phase)*sat(phase*13.333f)*sat((17-surface)*.091f)/r;
        nx+=cx*impact;nz+=cz*impact;
      }
    }
    float scale=amplitude*dist*(.35f+.65f*shelf);
    nx*=scale;nz*=scale;
    float wobble=F*sat(depth*3)*.26f/(1+surface*.17f);
    float len=root(1+h*h+v*v);
    float ci=sat((-up+nx*dx+nz*dz)/len);
    float ct=root(1-.56278f*(1-ci*ci)),kN=(ct-.7502f*ci);
    float bentY=up*.7502f/len-kN;
    float path=hi(0,(z-surface)*len);
    float through=lo(path,depth/hi(.28f,-bentY));
    float bend=lo(2.37f,through);
    float side=nx*C+nz*S,front=nx*S-nz*C;
    float den=surface+bend*(.7502f/len+(D*front-A)*kN);
    float border=sat(lo(lo(x,W-1-x),lo(y,H-1-y))*.02f);
    float offset=.63f*F*bend*kN/hi(.15f,den)*border;
    wobble*=border;
    float du=offset*(side-h*(D*front-A))+.46f*side*wobble;
    float dv=offset*(D+A*front+v*(D*front-A))-.46f*front*wobble;
    du/=1+abs(du)*9.8f/W;dv/=1+abs(dv)*9.8f/H;
    int tx=lo(W-1,hi(0,x+du*sat((du>0?W-1-x:x)/(abs(du)+1))));
    int ty=lo(H-1,hi(0,y+dv*sat((dv>0?H-1-y:y)/(abs(dv)+1))));
    int j=ty*W+tx;
    float thickness=depth;
    if(inv[j]*surface<1&&base[j]!=0){
      float q=wave-Y-(A+D*(.5f*H-ty)/F)/inv[j];
      if(q>0){pixel=base[j];thickness=q;}
    }
    float illum=light(wx,wave,wz),soft=.68f+.32f*illum;
    path=(path*.45f+.55f*thickness/hi(.25f,-bentY))/clarity;
    float optical=atten(.224f*path),bl=atten(.155f*path);
    float landY=Y+z*up;
    float glint=0;
    if(path<12)glint=amplitude*lines(X+z*dx+landY*.32f,Z+z*dz+landY*1.25f,nx*6,nz*6,t)*sat(depth*3)*atten(path*.45f)*power;
    float far=sat((surface-6)*.019f);
    float r=R(pixel)*atten(.79f*path)*.94f+3,g=G(pixel)*optical+(168-99*far)*green*soft*(1-optical),b=Bc(pixel)*bl+(177-70*far)*blue*soft*(1-bl);
    if(polar>0){
      r=mixf(r,r*.71f+7,polar);g=mixf(g,g*.56f+8,polar);b=mixf(b,b*.74f+9,polar);
    }
    if(weather==2){float wet=sat(rainfall);r+=wet*(8-.24f*r);g+=wet*(7-.284f*g);b+=wet*(6-.18f*b);}
    float fr=lo(.967f,.017f+.5f*(sq((ci-1.333f*ct)/(ci+1.333f*ct))+sq((ct-1.333f*ci)/(ct+1.333f*ci))));
    float shore=depth+.076f*(R(n2)-128)*.0078f+.04f*nz-.023f*st(t*1.72f+wx*2);
    float surf=0;
    if(shore<.385f){
      float lace=lines(wx*2,wz*2,nx,nz,-t)*.0075f;
      float wet=.142f+.083f*st(t*2.17f+wz*.69f)+.046f*(G(n)-128)*.00781f;
      float edge=abs(depth-wet+.034f*(R(n2)-128)*.00781f);
      float swash=sat((.092f-edge)*12.34f)*(.23f+.7f*lace+.32f*(R(n)-128)*.00781f);
      swash+=sat(1-abs(depth-wet-.146f-.065f*(R(n)-128)*.0078f)*10.64f)*.72f*lace;
      surf=sat(swash*sat(-.115f-wx*.372f)*amplitude+sat((.084f-shore)*12.66f)*(.36f+G(n2)*.0026f)+sat((.32f-shore)*3.82f)*(.08f+lace));
    }
    surf=sat(surf*foamAmount*sat(depth/.018f));
    fr*=.46f+.54f*sat(depth/.17f);
    float rr=2*(up-nx*dx-nz*dz)/(1+nx*nx+nz*nz);
    float rx=dx+rr*nx,ry=up-rr,rz=dz+rr*nz;
    int mx=lo(MW-1,hi(0,(x+(nx*C+nz*S)*W*.18f)*MW/W)),my=lo(MH-1,hi(0,(y+(nz*C-nx*S)*H*.315f)*MH/H));
    U reflected=mirror[mx+my*MW];
    if(!reflected){
      // The rough reflection at low Fresnel angles needs only the broad radiance.
      if(fr<.32f){
        int a=(int)(angle(rx,-rz)*325.9493f+2050),b=(int)(384*sat(ry/len)+2);
        reflected=cloudRay(a&~3,b&~3);
      }else reflected=horizon(rx,ry,rz);
    }
    float focus=hi(0,1-(rx*lx+ry*ly+rz*lz)/len);
    float flash=843*atten(6200*focus)+175*atten(924*focus)+26*atten(85*focus);
    float shine=flash*power*(.085f+.915f*solarFlux)*sat((illum-.49f)*2);
    float foamLight=.78f+.22f*illum;
    r+=(R(reflected)-r)*fr;g+=(G(reflected)-g)*fr;b+=(Bc(reflected)-b)*fr;
    r+=(242*(day==2?.31f:red)*foamLight-r)*surf+shine*(day==2?.71f:1)+glint*.9f;
    g+=(251*(day==2?.65f:green)*foamLight-g)*surf+shine*(day==1?.65f:day==2?.86f:.94f)+glint;
    b+=(255*(day==2?.735f:blue)*foamLight-b)*surf+shine*(day==1?.33f:.82f)+glint;
    if(day==2){float bio=sat((nx+nz-.126f)*6.8f);g+=bio*58;b+=bio*82;}
    float mist=.87f*sat((surface-(weather==2?29:66))*.00685f);
    if(weather==2)mist+=lo(.76f,rainfall*(.55f+.00155f*(R(n)-128))*sat((surface-4)*.0175f))*(1-mist);
    frame[k]=pack(r+(fR-r)*mist,g+(fG-g)*mist,b+(fB-b)*mist);
  }
 }
 if(pace==0&&Y> -3000)for(int y=1;y<H-1;y++){
   for(int x=1+(y&1);x<W-1;x+=2){
     int i=x+W*y;
     if(!frame[i])frame[i]=blend4(frame[i-1],frame[i+1],frame[i-W],frame[i+W])|0xff000000u;
   }
 }
}

// Extract bright regions into a quarter-resolution buffer, blur them twice,
// then combine with the antialiased scene and a film curve.
#define QP (376*251)
static float glare[QP],blur[QP];
static U graded[PX];
static inline float luma(U p){return R(p)*.213f+G(p)*.715f+Bc(p)*.072f;}
// Thin lens in inverse metres, sampled with a golden angle disk.
// Reject foreground samples when filtering a defocused background edge.
static float aperture,focusMetres,sunFX;
fn void lens(float aperture0,float focus0,float sun0){
 aperture=aperture0;focusMetres=focus0;sunFX=sun0;
}
static inline float depthLens(int x,int y){
 float q=inv[y*W+x];
 float water=Y>.025f?-(A+D*(H*.5f-y)/F)/Y:0;
 return hi(q,water);
}
static inline float ghost(float u,float v,float radius){
 float d=sat(1-(u*u+v*v)/(radius*radius));
 return d*(.12f+.88f*sq(1-d));
}
fn void finish(int look,float bloom){
 float focus=1/hi(.1f,focusMetres);
 if(focusMetres<=0){
   focus=0;
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)focus+=depthLens(W/2+x*(W/162),H/2+y*(H/162))/9;
   focus=lo(.95f,focus);
 }
 float sunD=(S*lx-C*lz)*D+A*ly,ux=0,uy=0,visibility=0;
 if(Y<800&&sunD>.12f&&Y>.05f&&day!=2&&weather!=2&&sunFX>.01f){
   ux=F*(C*lx+S*lz)/sunD;
   uy=F*(A*(S*lx-C*lz)-D*ly)/sunD;
   int ix=(int)(ux+W*.5f),iy=(int)(uy+H*.5f);
   float clear=0;
   for(int j=-2;j<=2;j++)for(int l=-2;l<=2;l++){
     int a=ix+j*(1+H/390),b=iy+l*(1+H/390);
     if((U)a<W&&(U)b<H&&inv[b*W+a]<.004f)clear+=sat((luma(frame[b*W+a])-168)*.014f);
   }
   visibility=clear*.04f*sunFX*(.26f+.74f*root(solarFlux));
 }

 int w=(W+3)/4,h=(H+3)/4;
 if(bloom>.001f){
   for(int j=0;j<h;j++)for(int i=0;i<w;i++){
     float g=0;
     for(int y=j*4;y<j*4+4&&y<H;y++)for(int x=i*4;x<i*4+4&&x<W;x++)g+=hi(0,luma(frame[y*W+x])-187);
     glare[j*w+i]=g*.13f*bloom;
   }
   for(int pass=0;pass<2;pass++){
     int step=1+pass;
     for(int y=0;y<h;y++)for(int x=0;x<w;x++){
       int k=x+y*w,a=x<step?k:k-step,b=x+step>=w?k:k+step;
       blur[k]=glare[k]*.5f+.25f*(glare[a]+glare[b]);
     }
     for(int y=0;y<h;y++)for(int x=0;x<w;x++){
       int k=x+y*w,a=y<step?k:k-w*step,b=y+step>=h?k:k+w*step;
       glare[k]=blur[k]*.5f+.25f*(blur[a]+blur[b]);
     }
   }
 }
 // The solar halo varies slowly. Integrate rays on the bloom grid.
 if(visibility>.001f&&pace<2){
   for(int j=0;j<h;j++)for(int i=0;i<w;i++){
     float a=(i*4+2-W*.5f-ux)/H,c=(j*4+2-H*.5f-uy)/H;
     float rad=root(a*a+c*c),rays=0;
     if(rad<.79f)for(int n=1;n<=6;n++){
       int x=lo(W-1,hi(0,i*4+2-.086f*n*a*H)),y=lo(H-1,hi(0,j*4+2-.086f*n*c*H));
       rays+=inv[y*W+x]<.004f?sat((luma(frame[y*W+x])-126)/129):0;
     }
     float star=sq(sq(sq(st(5*angle(a,c)+.27f))))*atten(rad*23);
     blur[j*w+i]=visibility*(47*atten(rad*9)+.007f/(.00031f+c*c*15+a*a*.05f)+rays*8*atten(3.9f*rad)+168*star);
   }
 }
 for(int y=0;y<H;y++){
   float ry=sq((float)y/H-.5f);
   for(int x=0;x<W;x++){
     int k=y*W+x;
     U p=frame[k];float r=R(p),g=G(p),b=Bc(p);
     if(x>0&&x<W-1&&y>0&&y<H-1){
       U avg=blend4(frame[k-1],frame[k+1],frame[k-W],frame[k+W]);
       float k=.375f*sat((abs(luma(avg)-luma(p))-6)*.04f);
       r+=(R(avg)-r)*k;g+=(G(avg)-g)*k;b+=(Bc(avg)-b)*k;
     }
     if(bloom>.001f){
       int i=(y>>2)*w+(x>>2);
       float a=(x&3)*.25f,c=(y&3)*.25f;
       int j=i+((x>>2)+1<w),s=(y>>2)+1<h?w:0;
       float light=(glare[i]*(1-a)+glare[j]*a)*(1-c)+(glare[i+s]*(1-a)+glare[j+s]*a)*c;
       r+=light*(1-r*.00247f);g+=light*(1-g*.00247f);b+=light*(1-b*.00247f);
     }
     if(aperture>.001f){
       float q=depthLens(x,y);
       float radius=lo(H*.014f,abs(q-focus)*H*.119f)*aperture;
       if(pace<2&&radius>.6f){
         int d=hi(1,radius*.75f);
         if(x>=d&&y>=d&&x<W-d&&y<H-d){
           U avg=blend4(frame[k-d],frame[k+d],frame[k-d*W],frame[k+d*W]);
           float w=.73f*sat(radius-.5f);
           r+=w*(R(avg)-r);g+=w*(G(avg)-g);b+=w*(Bc(avg)-b);
         }
       }else if(pace==2&&radius>.46f){
         float n=1,cr=r,cg=g,cb=b;
         for(int j=0;j<13;j++){
           float a=j*2.3999632f,len=radius*root((j+.5f)/13);
           int xx=lo(W-1,hi(0,x+.5f+len*st(a))),yy=lo(H-1,hi(0,y+.5f+len*st(a+1.571f)));
           float wt=sat(1.3f-15*hi(0,inv[xx+yy*W]-q));
           U pixel=frame[xx+yy*W];
           wt*=1+.64f*sat((luma(pixel)-174)*.02f);
           n+=wt;cr+=R(pixel)*wt;cg+=G(pixel)*wt;cb+=Bc(pixel)*wt;
         }
         float a=sat(radius-.44f);
         r=mixf(r,cr/n,a);g=mixf(g,cg/n,a);b=mixf(b,cb/n,a);
       }
     }
     if(visibility>.001f&&pace<2){
       int j=(y>>2)*w+(x>>2);
       float glow=blur[j];
       float a=(x-W*.5f+.78f*ux)/H,c=(y-H*.5f+.78f*uy)/H;
       float gold=visibility*ghost(a,c,.088f);
       r+=glow+gold*155;g+=glow*(day==1?.62f:.889f)+gold*74;
       b+=glow*(day==1?.29f:.614f)+gold*24;
     }else if(visibility>.001f){
       float s=(x-W*.5f)/H,t=(y-H*.5f)/H;
       float u=ux/H,v=uy/H,a=s-u,c=t-v,rad=root(a*a+c*c);
       float rays=0;
       if(rad<.84f){
         for(int j=1;j<=10;j++){
           float m=.052f*j;
           int kx=lo(W-1,hi(0,x-m*a*H)),ky=lo(H-1,hi(0,y-m*c*H));
           int k=ky*W+kx;
           rays+=inv[k]<.004f?sat((luma(frame[k])-126)/129):0;
         }
       }
       float star=sq(sq(sq(st(5*angle(a,c)+.27f))))*atten(rad*23);
       float air=47*atten(rad*9)+.007f/(.00031f+c*c*15+a*a*.05f)+rays*4.8f*atten(3.9f*rad)+168*star;
       float gold=ghost(s+u*.78f,t+v*.78f,.088f)+ghost(s-u*.29f,t-v*.29f,.034f);
       float teal=ghost(s+u*1.46f,t+v*1.46f,.16f)+ghost(s+u*.42f,t+v*.42f,.026f);
       r+=visibility*(air+gold*155+teal*34);
       g+=visibility*((day==1?.62f:.889f)*air+gold*74+teal*132);
       b+=visibility*((day==1?.29f:.614f)*air+gold*24+teal*142);
     }
     float l=r*.213f+g*.715f+b*.072f;
     float rad=ry+sq((float)x/W-.5f);
     if(look==1){
       float q=1-.181f*rad,t=1-sat((l-10)/107);
       r=(1.094f*r-.039f*l-5.22f+1.6f*t)*q;
       g=(1.094f*g-.039f*l-5.22f+2.3f*t)*q;
       b=(1.094f*b-.039f*l-5.22f+3.6f*t)*q;
     }else if(look==2){
       float q=1-.368f*rad,t=sat((l-19)/195);
       r=(1.025f*r+.095f*l-9.88f+13.77f*t)*q;
       g=(1.025f*g+.095f*l-3.0f-3.06f*t)*q;
       b=(1.025f*b+.095f*l+2.1f-20.91f*t)*q;
     }
     r-=hi(0,r-225)*.34f;g-=hi(0,g-225)*.34f;b-=hi(0,b-225)*.34f;
     graded[k]=pack(r,g,b);
   }
 }
 for(int i=0;i<W*H;i++)frame[i]=graded[i];
}
// Solar transition and velocity pass. Keep history in its original resolution
// since adaptive quality can change between the two lighting configurations.
static U earlier[PX];
static int oldW,oldH;
fn void saveLight(void){
 oldW=W;oldH=H;
 for(int i=0;i<W*H;i++)earlier[i]=frame[i];
}
fn void shutter(float wipe,float sx,float sy,float zoom,float tx,float ty,float tz){
 if(wipe<1&&oldW>0&&oldH>0){
   for(int y=0;y<H;y++){
     float v=(y+.5f)/H,front=1.64f*wipe-.26f-.16f*v+.034f*st(7*(1-v)+4*wipe)+.014f*st(16*(1-v)-5*wipe);
     for(int x=0;x<W;x++){
       float u=(x+.5f)/W,b=front-u,d=abs(b);
       int i=x+y*W;
       if(b>.38f)continue;
       float mix=sat((b+.17f)/.34f);mix=mix*mix*(3-2*mix);
       float arc=atten(31*d);
       int a=(int)(sat(u+.018f*st(34*b+8*(1-v))*arc)*(oldW-.01f));
       int j=(int)(sat(v-.007f*st(9*(1-v)+1.57f)*arc)*(oldH-.01f));
       U old=earlier[a+j*oldW],p=frame[i];
       float radiance=(59*arc+21*atten(8*d))*st(3.14159265f*wipe);
       frame[i]=pack(mixf(R(old),R(p),mix)+radiance,mixf(G(old),G(p),mix)+.61f*radiance,mixf(Bc(old),Bc(p),mix)+.225f*radiance);
     }
   }
   return;
 }
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   int idx=y*W+x;
   U c=frame[idx];
   float q=depthLens(x,y),u=x/(float)W-.5f,v=.5f-y/(float)H;
   float a=sx+zoom*u+q*(tx-u*tz),b=sy+zoom*v+q*(ty-v*tz);
   float length=root(a*a+b*b),k=lo(1,.049f/hi(.00001f,length));
   float dx=a*W*k*.25f,dy=-b*H*k*.25f;
   if(dx*dx+dy*dy<.04f){graded[idx]=c;continue;}
   float red=1.6f*R(c),green=1.6f*G(c),blue=1.6f*Bc(c),weight=1.6f;
   for(int s=1;s<=4;s++){
     int xx=(int)(x+dx*s+.5f),yy=(int)(y+dy*s+.5f);
     if((U)xx>=W||(U)yy>=H||abs(depthLens(xx,yy)-q)>.14f)continue;
     U p=frame[yy*W+xx];
     red+=R(p);green+=G(p);blue+=Bc(p);weight++;
   }
   graded[idx]=pack(red/weight,green/weight,blue/weight);
 }
 for(int i=0;i<W*H;i++)frame[i]=graded[i];
}
