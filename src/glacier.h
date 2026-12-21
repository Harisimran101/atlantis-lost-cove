// Tinted deep ice, compressed air bands, granular wind crust and
// Fresnel glints. Map in world metres to keep strata continuous on cliffs.
static inline U iceSample(float u,float v){
 return mineral[((int)(u*512+65536)&511)+(((int)(v*512+65536)&511)<<9)];
}
static inline U glacier(Dir fnrm,float x,float y,float z,float d,float snow){
 float u=x*.121f+z*.083f,v=y*.101f-z*.028f;
 U a=iceSample(u,v),b=iceSample(4.7f*u-.19f*z,6.1f*v+.24f*x);
 float flow=(float)(a>>24)/255-.5f,grit=((float)(b>>24)/255-.5f)*sat(1-d*.019f);
 float fold=y*.68f+st(x*.26f-z*.15f)*.156f+flow*.36f+.08f*st(.84f*x+z*.27f);
 float seam=sq(sat(1-abs(frac(fold)-.5f)*16))*sat(1-d*.022f);
 float grain=(R(a)+G(b)-256)/255;
 float fissure=sq(sat(1-abs(.24f*st(y*.55f)+st(x*2.16f-z*1.46f+y*.29f+flow*2.47f))*19))*sat(1-d*.038f);
 float crust=sat((fnrm.y-.29f+flow*.46f+grit*.14f)*2.3f+snow*.34f)*sat((y+.065f)*6);
 float edge=sat((y+.17f)*.66f);
 float back=sat(-fnrm.z*.64f+.32f+.39f*fnrm.y+grain*.42f);
 float rim=sq(1-sat(fnrm.z*C*D-fnrm.x*S*D-fnrm.y*A));
 float bounce=.21f*back+.17f*rim+.064f*seam+.097f*fissure;
 float cold=sat(.15f+.47f*edge+flow*.32f+.125f*st(fold*6.2832f)+bounce);
 float bright=(.74f+.24f*back+.11f*fnrm.y+.15f*grit+.082f*grain)*(weather==2?.76f:1);
 float k=.28f+.72f*sat(y*.19f+.95f);
 float r=mixf(16+160*cold*cold+96*bounce,239,crust)*bright*red*k;
 float g=mixf(114+97*cold+64*bounce,248,crust)*bright*(green*.8f+.2f)*k;
 float b0=mixf(163+71*cold+42*bounce,254,crust)*bright*(blue*.78f+.22f)*k;
 float air=atten(hi(0,d-6)*(.011f+.009f*rainfall));
 return pack(mixf(fR,r,air),mixf(fG,g,air),mixf(fB,b0,air));
}
