import {martianLand,martianSky} from './marsShaders.js'
export const landVert=`
 attribute vec3 albedo;
 attribute float surface;
 uniform float t;
 varying vec3 tint,world,anchor;
 varying vec2 coords;
 flat varying int layer;
 void main(){
   tint=albedo;coords=uv;layer=int(surface+.5);world=position;anchor=position;
   if(layer==4||layer==5){
     float sway=sin(1.4*t+world.x*.64+world.z*.41)+.42*sin(2.6*t+world.x);
     world.x+=.068*sway*(1.-coords.y);
     world.y+=.043*sway*(1.-coords.y);
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }
`
const common=`
 uniform float t,strength,rainfall;
 uniform int day,weather,budget;
 uniform vec3 sunDir;
 uniform sampler2D shade,wind,net,moonMap;
 uniform highp sampler2DArray reliefMap;
 vec2 detailNormal(vec2 uv,float m){
   return (texture(reliefMap,vec3(uv,m)).rg*255.-128.)/127.;
 }
 vec3 ambient(){
   vec3 col=day==0?vec3(1.):(day==1?vec3(1.,.7,.57):vec3(.324,.455,.614));
   return col*(weather==2?vec3(.66,.78,.88):vec3(1.));
 }
 float chill(vec2 p){return max(smoothstep(.53,.88,length((p-vec2(0.,20.))/vec2(265.,235.))),smoothstep(113.,171.,p.y))*(1.-smoothstep(318.,387.,p.y));}
 float polarSea(){
   return cameraPosition.x<450.&&abs(cameraPosition.y)<350.?chill(cameraPosition.xz):0.;
 }
 vec3 haze(){
   if(cameraPosition.x>450.)return day==2?vec3(.044,.125,.19):day==1?vec3(.57,.3,.35):vec3(.20,.49,.53);
   vec3 col=day==0?vec3(.66,.84,.93):(day==1?vec3(1.,.663,.472):vec3(.12,.18,.275));
   if(weather==2)col=mix(col,vec3(.42,.53,.62),day==2?.24:.79);
   return mix(col,day==2?vec3(.102,.184,.263):day==1?vec3(.816,.624,.624):vec3(.682,.792,.863),polarSea());
 }
 float sunStrength(){return (weather==2?.09:1.)*(day==2?.51:1.);}
 vec2 lightUV(vec3 p){
   if(cameraPosition.x>450.)return (vec2(328.,289.)+(p.xz-vec2(808.,-31.))*91./max(5.,91.-p.y))/640.;
   vec3 s=p.y<0.?-refract(-sunDir,vec3(0.,1.,0.),.7502):sunDir;
   if(cameraPosition.z>282.&&abs(cameraPosition.y)<350.)return (p.xz-s.xz/s.y*p.y+vec2(320.,-180.))/640.;
   return (p.xz-s.xz/s.y*p.y+vec2(128.))/256.;
 }
 float shadow(vec3 p){
    vec2 uv=lightUV(p);
    if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)return 1.;
    float bias=p.y+.064;
    // Filter width derives from the distance to the nearest light blocker.
    float blocker=max(0.,texture2D(shade,uv).r-bias);
    float rad=clamp(1.26+blocker*1.18,1.,8.);
    if(p.x<-.5)uv.x+=.00062*sin(1.4*t+p.x*.64+p.z*.41)*smoothstep(.54,3.,blocker);

    vec2 dir=vec2(1.,0.);
    float blocked=0.;
    int taps=budget==0?13:budget==1?8:5;
    for(int i=0;i<taps;i++){
      float r=sqrt((float(i)+.5)/float(taps));
      vec2 offset=dir*r*rad/2048.;
      blocked+=step(bias,texture2D(shade,uv+offset+vec2(.5/2048.)).r);
      dir=mat2(-.73737,-.67549,.67549,-.73737)*dir;
    }
    return 1.-(weather==2?.21:.57)*blocked/float(taps);
 }
 uniform highp sampler3D vaporMap,erosionMap;
 uniform float cloudWind;
 uniform int skySteps;
 vec2 flow(){return vec2(-.88,.23)*(t*cloudWind+(day==0&&weather==1?466.:0.));}
 // The source volume has horizontal axes X and Z. A small height-dependent
 // shear and counter-moving erosion field change each cloud's silhouette.
 vec3 cloudUVW(vec3 p){
    return vec3((p.xz+flow()+vec2(215.,221.)+vec2(.107,-.033)*p.y)/460.8,(p.y-114.)/86.4);
 }
 float cloudLight(vec3 p){
   vec3 point=p+sunDir*(114.9-p.y)/sunDir.y;
   return texture(vaporMap,cloudUVW(point)).g;
 }
 vec3 atmosphereRay(vec3 dir, int samples){
    float y=max(.0,dir.y);
    float s=clamp(dot(dir,sunDir),0.,1.);
    if(cameraPosition.x>450.){
      // A suspended photosphere, with a luminous mineral vault behind it.
      float a=clamp(dir.y,0.,1.);
      float vein=sin(dir.x*8.+dir.z*3.+t*.06)+.32*sin(dir.z*16.-dir.x*18.);
      float band=abs(a-.59-.127*vein);
      float glow=exp(-12.*band)*(.66+.27*sin(117.*dir.z+vein*8.+t*.2));
      vec3 vault=mix(haze(),vec3(.026,.048,.135),smoothstep(.0,.78,a));
      vault+=vec3(.01,.39,.26)*glow;
      vec3 grid=dir*335.;
      float fleck=fract(sin(dot(floor(grid),vec3(65.87,32.1,18.31)))*4348.43);
      vault+=step(.984,fleck)*max(0.,1.-length(fract(grid)-.5)*2.5)*a;
      float d=length(dir-sunDir)*distance(cameraPosition,vec3(808.,91.,-31.))/18.;
      float corona=.66*exp(-.64*d)+.86*exp(-3.9*abs(d-1.));
      float core=1.-smoothstep(.985,1.012,d);
      float streak=sin(275.*dir.y+sin(dir.x*102.+t)+t*.43);
      vec3 fire=mix(vec3(1.,.55,.13),vec3(1.,.97,.73),clamp(1.27-d*d+.08*streak,0.,1.));
      return mix(vault+vec3(1.,.58,.18)*corona,fire,core);
    }
    float air=1.-exp(-5.1*y);
    vec3 blue=day==0?vec3(.049,.371,.727):(day==1?vec3(.205,.182,.432):vec3(.009,.019,.068));
    if(weather==2)blue*=vec3(1.,.72,.64);
    vec3 col=mix(haze(),blue,air);
    vec3 tint=day==0?vec3(1.,.918,.751):(day==1?vec3(1.,.425,.158):vec3(.4,.692,1.));
    if(day==1)col+=vec3(.22,.054,.0)*exp(-4.*y);
    if(day==2){
      // A stable star field with different magnitudes, slightly warm and
      // cool stars and a faint belt of stardust. Cloud optical depth
      // attenuates both the moon and the stars later in the ray march.
      vec2 skyUV=vec2(atan(dir.x,-dir.z),asin(clamp(y,.0,1.)));
      if(weather!=2){
        float belt=exp(-10.*abs(dir.x*.61+dir.z*.54-dir.y*.63+.31));
        float dust=texture2D(wind,skyUV*.079).b;
        col+=vec3(.044,.043,.064)*belt*air*(.52+dust);
        for(int j=0;j<2;j++){
          vec2 at=skyUV*(j==0?91.:181.);
          vec2 cell=floor(at);
          float seed=fract(sin(dot(cell,vec2(39.94,93.178)))*14572.61);
          if(seed>.969-.032*belt){
            vec2 center=.21+.58*fract(seed*vec2(311.8,746.6));
            float r=length(fract(at)-center);
            float glow=exp(-r*r*(j==0?54.:31.));
            col+=mix(vec3(.62,.81,1.),vec3(1.,.826,.641),fract(seed*416.))*
              air*glow*(.23+.69*pow(fract(seed*158.58),4.))*(j==0?1.:.47);
          }
        }
      }
      vec3 axis=normalize(cross(sunDir,vec3(0.,1.,0.)));
      vec2 lunar=vec2(dot(dir,axis),dot(dir,cross(axis,sunDir)))/.0258;
      float r=length(lunar);
      if(s>.71){
        vec3 halo=vec3(.28,.45,.72)*(.34*exp(-r*.135)+.42*exp(-r*.76));
        col+=halo*(weather==2?.11:1.);
        if(r<1.06){
          float disk=texture2D(moonMap,.5+.5*lunar).r;
          col=mix(col,vec3(1.016,1.039,1.054)*disk,1.-smoothstep(.941,1.034,r));
        }
      }
    }else{
      float aureole=.205*pow(s,7.)+.14*pow(s,60.)+.54*pow(s,970.);
      col+=sunStrength()*tint*aureole;
      float disk=smoothstep(.999815,.99991,s);
      col+=disk*vec3(1.28,1.204,1.04)*(weather==2?.1:1.);
    }
    if(y<.046)return col;
    float start=max(.01,(114.-cameraPosition.y)/y);
    float end=min((200.4-cameraPosition.y)/y,1580.);
    if(start>=end)return col;
    float stepLen=(end-start)/float(samples);
    float d=start+stepLen*(.365+.27*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
    float trans=1.;
    vec3 scattering=vec3(0.);
    vec3 ambientSky=day==0?vec3(.599,.695,.817):(day==1?vec3(.33,.239,.389):vec3(.043,.069,.132));
    float forwardLobe=day==2?.053*pow(s,12.)+.287*pow(s,246.):.12*pow(s,12.)+.31*pow(s,110.);
    vec3 direct=(day==0?vec3(.548,.478,.331):(day==1?vec3(.734,.326,.152):vec3(.095,.142,.223)))+tint*forwardLobe;
    if(weather==2){ambientSky*=.73;direct*=.53;}
    for(int i=0;i<samples;i++){
       vec3 p=cameraPosition+dir*d;
       vec3 uvw=cloudUVW(p);
       vec2 fog=texture(vaporMap,uvw).rg;
       if(fog.r>.005){
         vec3 q=uvw*vec3(4.37,4.37,1.94)+vec3(t*.00048,-t*.00029,.03);
         float fine=texture(vaporMap,vec3(q.xy,.14+.48*q.z)).r;
         // Takram high-frequency Worley erosion. Advection varies with
         // height so upper tufts shear across the slower cloud bases.
         vec3 ripple=p*.039+vec3(.018,-.002,.006)*t*cloudWind;
         float curl=texture(erosionMap,ripple).r;
         float scallop=texture(erosionMap,ripple*2.98+curl*.36).r;
         float erosion=clamp((.719-curl)*1.61+(.68-scallop)*.68,-.21,.54);
         float rho=max(.0,fog.r-(.35*fine+erosion)*(1.-fog.r*.72));
         float alpha=1.-exp(-rho*stepLen*.11);
         float silver=pow(s,18.)*(1.-rho)*fog.g;
         float powder=1.-exp(-rho*4.55);
         vec3 light=ambientSky*(.415+.923*uvw.z+.079*powder)+direct*(.112+.94*sqrt(fog.g)+silver*.67);
         light+=vec3(.122,.121,.135)*fog.g*(.4+.6*powder)*(day==2?.1:.75);
         float vaporHaze=1.-exp(-.00051*max(.0,d-141.));
         light=mix(light,haze(),vaporHaze);
         scattering+=light*trans*alpha;
         trans*=1.-alpha;
         if(trans<.008)break;
       }
       d+=stepLen;
    }
    return mix(col,col*trans+scattering,smoothstep(.046,.143,y));
 }
 vec3 clouds(vec3 dir){return atmosphereRay(dir,skySteps);}
 vec2 field(vec2 p){return texture2D(wind,p).rg*2.-1.;}
 float caustic(vec3 w){
    vec3 bent=-refract(-sunDir,vec3(0.,1.,0.),.7502);
    vec2 s=w.xz-w.y*bent.xz/bent.y;
    vec2 u=field(s*.049+t*vec2(.012,-.009));
    vec2 v=field(s*.067+u*.022+t*vec2(-.009,.011));
    float a=texture2D(net,s*.128+.013*u+t*vec2(.008,.013)).r;
    float b=texture2D(net,s*.169+.009*v-t*vec2(.012,.006)).r;
    return (.69*a+.55*b+1.13*a*b)*(.85+.23*v.x);
 }
`
export const landFrag=common+`
 // A WebGL 2 implementation is only required to expose 16 fragment texture
 // units. Pack related atlases in array textures, leaving two spare slots.
 uniform highp sampler2DArray modelSkins,surfaceAtlases;
 uniform sampler2D leaves,karst,contact,rainMap,patinaMap;
 // Cotangent frame from the actual UV derivatives also handles mirrored
 // shells, non-uniformly scaled columns and curved leaf triangles.
 vec3 mapped(vec3 n,vec3 dx,vec3 dy,vec2 st,vec2 xy,float amount){
    vec2 a=dFdx(st),b=dFdy(st);
    vec3 i=cross(dy,n),j=cross(n,dx);
    vec3 U=i*a.x+j*b.x,V=i*a.y+j*b.y;
    float k=inversesqrt(max(1.e-12,max(dot(U,U),dot(V,V))));
    return normalize(n*sqrt(max(.2,1.-dot(xy,xy)*amount*amount))+(U*xy.x+V*xy.y)*(k*amount));
 }
 uniform highp sampler3D bounceMap;
 uniform bool indirect;
 uniform bool mirrorPass;
 uniform vec4 actorPos;
 varying vec3 tint,world,anchor;
 varying vec2 coords;
 flat varying int layer;
 uniform vec4 flashPoints[2];
 vec3 flashLight(vec3 p,vec3 n){
   float lum=0.;
   for(int i=0;i<2;i++){
     vec4 source=flashPoints[i];
     if(source.w<=0.)continue;
     vec3 v=source.xyz-p;
     float d=dot(v,v);
     lum+=source.w*(.28+.72*max(.0,dot(n,v)*inversesqrt(d+.001)))/(.74+d);
   }
   return vec3(1.,.461,.155)*lum/(1.+lum*.78);
 }
 ${martianLand}
 void main(){
   if(mirrorPass&&world.y<-.04)discard;
   vec3 col=tint;
   if(layer>=29){
     vec3 n=normalize(cross(dFdx(world),dFdy(world)));
     vec3 v=normalize(cameraPosition-world),L=normalize(sunDir);
     float edge=pow(1.-clamp(dot(n,v),0.,1.),2.);
     float spec=pow(max(0.,dot(n,normalize(v+L))),layer==29?41.:21.);
     vec4 texel=texture(modelSkins,vec3(coords,layer<=30?0.:1.));
     if(layer>=31&&texel.a<.45)discard;
     vec3 pigment=texel.rgb;
     vec3 metal=vec3(1.,.84,.68)*(.17*edge+.33*spec);
     vec3 lit=pigment*(.60+.22*n.y+.72*max(0.,dot(n,L)))+metal*(layer>=32&&layer<=34?.28:1.);
     if(layer==33)lit+=pigment*vec3(.06,.21,.2);
     if(layer==30){
       // UV-anchored chitin relief with cold grazing reflections and wet ridges.
       vec3 grain=texture2D(patinaMap,coords*18.).rgb;
       vec3 coat=normalize(n+.21*vec3(grain.rg-.5,0.));
       float slick=pow(max(0.,dot(coat,normalize(v+L))),68.);
       float seam=clamp((pigment.r-pigment.b-.16)*3.6,0.,1.);
       lit*=vec3(.79,.71,.77)*(.88+.26*grain.g);
       lit+=vec3(.27,.45,.51)*(.42*edge+slick)+vec3(.28,.049,.012)*seam;
     }
     gl_FragColor=vec4(flashLight(world,n)*(.104+.88*lit*tint)+lit*tint*(day==2?vec3(.53,.62,.73):vec3(1.)),1.);return;
   }
   if(layer==17){gl_FragColor=vec4(ringWorld(coords,cameraPosition.y>350.),1.);return;}
   if(layer==18||layer==23){gl_FragColor=vec4(tint,1.);return;}
   if(cameraPosition.y>800.){
     vec3 n=normalize(cross(dFdx(world),dFdy(world)));
     gl_FragColor=vec4(hollowLight(world,n,tint,layer),1.);return;
   }
   if(cameraPosition.y>350.){
     vec3 n=normalize(cross(dFdx(world),dFdy(world)));
     gl_FragColor=vec4(regolith(world-vec3(0.,512.,0.),n,tint,layer)+flashLight(world,n)*(.125+.79*tint),1.);return;
   }
   float iceBlend=(layer<=2&&cameraPosition.x<450.&&cameraPosition.y> -3000.)?smoothstep(.44,.95,chill(world.xz))*smoothstep(-4.,2.,world.y):0.;
   vec3 iceColor=vec3(0.);
   if(iceBlend>.002){
     vec3 N=normalize(cross(dFdx(world),dFdy(world)));
     float d=length(world-cameraPosition);
     vec2 uv=vec2(.121*world.x+.083*world.z,.101*world.y-.028*world.z);
     vec4 a=texture(patinaMap,uv),b=texture(patinaMap,uv*vec2(4.7,6.1)+world.zx*vec2(-.19,.24));
     float flowIce=a.a-.5,grit=(b.a-.5)*max(0.,1.-d*.019);
     float fold=world.y*.68+sin(world.x*.26-world.z*.15)*.156+flowIce*.36+.08*sin(.84*world.x+world.z*.27);
     float seam=pow(max(0.,1.-abs(fract(fold)-.5)*16.),2.)*max(0.,1.-d*.022);
     float grain=a.r+b.g-1.;
     float fissure=pow(max(0.,1.-abs(.24*sin(world.y*.55)+sin(world.x*2.16-world.z*1.46+world.y*.29+flowIce*2.47))*19.),2.)*max(0.,1.-d*.038);
     float crust=clamp((N.y-.29+flowIce*.46+grit*.14)*2.3+step(.9,tint.r)*.34,0.,1.)*smoothstep(-.065,.102,world.y);
     float back=clamp(-N.z*.64+.32+.39*N.y+grain*.42,0.,1.);
     float rim=pow(1.-clamp(dot(N,normalize(cameraPosition-world)),0.,1.),2.);
     float bounce=.21*back+.17*rim+.064*seam+.097*fissure;
     float cold=clamp(.15+.47*clamp((world.y+.17)*.66,0.,1.)+flowIce*.32+.125*sin(fold*6.2832)+bounce,0.,1.);
     float bright=(.74+.24*back+.11*N.y+.15*grit+.082*grain)*(weather==2?.76:1.);
     vec3 ice=vec3(.063,.447,.639)+vec3(.628*cold,.38,.278)*cold+vec3(.376,.251,.165)*bounce;
     ice=mix(ice,vec3(.937,.973,.996),crust)*bright*mix(ambient(),vec3(1.),vec3(0.,.2,.22));
     ice*=.28+.72*clamp(world.y*.19+.95,0.,1.);
     iceColor=mix(haze(),ice,exp(-max(0.,d-6.)*(.011+.009*rainfall)));
     if(iceBlend>.998){gl_FragColor=vec4(iceColor,1.);return;}
   }
   if(layer==19){
     vec3 n=normalize(cross(dFdx(world),dFdy(world)));
     float mineral=texture2D(patinaMap,vec2(world.x+world.z*.53,world.y)*.26).a;
     gl_FragColor=vec4(col*(.61+.36*n.y+.25*n.z+.74*mineral)+vec3(0.,.05,.086),1.);return;
   }
   if(cameraPosition.y< -3000.){
     vec3 p=world+vec3(0.,3800.,0.);
     vec3 N=normalize(cross(dFdx(world),dFdy(world)));
     vec2 uv=abs(N.y)>.71?p.xz:abs(N.x)>abs(N.z)?p.zy:p.xy;
     vec4 coarse=texture(patinaMap,uv*vec2(.207,.18));
     vec4 fine=texture(patinaMap,uv*vec2(.756,.822));
     vec4 drip=texture(patinaMap,uv*vec2(.141,.029));
     float speck=(coarse.a-.5)*.67+(fine.a-.5)*.72;
     float pits=dot(vec2(coarse.b,fine.b),vec2(.73,.27));
     float oxide=clamp((drip.a-.458)*3.3+speck*.71+.18,0.,1.);
     vec3 n=mapped(N,dFdx(p),dFdy(p),uv,(coarse.rg+fine.rg-1.)*.69,layer<11?.046:.42);
     float light=.39+.49*max(.0,dot(n,normalize(cameraPosition-world)))+.27*max(.0,dot(n,vec3(-.44,.86,.19)));
     if(layer>=11&&layer<=14){
        col=mix(col,vec3(.584,.248,.098),oxide*(layer==12?.61:.53));
        float dust=max(.0,N.y)*max(.0,N.y)*(.22+.35*oxide)+clamp((.43-p.y)*.93,.0,1.)*.24;
        col+=vec3(.084,.18,.184)*dust;
     }
     if(layer>=11&&layer<16)col*=1.+speck-.71*pits+.23*(fine.r+coarse.g-1.);
     if(layer>=11&&layer<=15){
        float scour=sin(.78*p.x+.425*p.z+.64*sin(p.z*.7)+.28*p.y)*sin(.394*p.z+.646*p.y+.22*p.x);
        col*=1.+.19*scour;
        if(layer==15){
          float keel=clamp((20.-abs(p.x-(p.z<0.?6.:0.)))*.084,0.,1.)*clamp((abs(p.z)-219.)*.1,0.,1.)*clamp((369.-abs(p.z))*.1,0.,1.);
          col*=1.-.68*keel;
        }
        if(layer==14)col*=.79+.21*clamp(12.*abs(fract(p.x*6.5)-.5),0.,1.);
     }
     gl_FragColor=vec4(col*light*(layer==15?.829:1.118),1.);
     return;
   }
   if(layer<4){
     vec2 tile=vec2(float(layer%2),float(layer/2));
     vec2 uv=coords;
     vec2 grad=clamp(.49*abs(fwidth(uv)),.0001,.09);
     vec2 st=tile*.5+.004+.492*fract(uv);
     col*=textureGrad(surfaceAtlases,vec3(st,0.),vec2(grad.x,0),vec2(0,grad.y)).rgb;
     if(layer==1){
       float patina=texture2D(wind,world.xy*.024+world.z*.019).x;
       col*=1.-.42*(1.-smoothstep(.0,.59,abs(world.y)))*(.8+.2*patina);
       col*=.94+patina*.103;
     }
   }else if(layer<6){
     vec4 leaf=texture2D(leaves,vec2((coords.x+float(layer-4))*.5,coords.y));
     if(leaf.a<.36)discard;
     col*=leaf.rgb*vec3(.97,.805,1.);col+=vec3(.007,.025,.041);
   }
   if(layer==7)col*=texture2D(karst,coords).rgb;
   if(layer>=8){
     int k=layer-7;
     vec2 tile=vec2(float(k%2),float(k/2));
     vec2 uv=tile*.5+.013+.474*fract(coords);
     col*=textureGrad(surfaceAtlases,vec3(uv,1.),dFdx(coords)*.47,dFdy(coords)*.47).rgb;
   }
   if(mirrorPass&&budget>0){
     float hazeAmount=1.-exp(-.0084*max(0.,length(world-cameraPosition)-12.));
     gl_FragColor=vec4(mix(col*ambient()*(.36+.64*shadow(world)),haze(),hazeAmount),1.);
     return;
   }
   float occlusion=shadow(world);
   vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
   float rangeToEye=length(world-cameraPosition);
   vec3 face=normal,ddX=dFdx(world),ddY=dFdy(world);
   vec2 tileUV=layer==6?world.xy*.681+world.z*vec2(-.28,.49):coords;
   vec2 nm=detailNormal(tileUV,float(layer));
   float depthFade=1.-smoothstep(4.,layer==7?187.:42.,rangeToEye);
   normal=mapped(face,ddX,ddY,tileUV,nm,(layer==4||layer==5?.45:.62)*depthFade);
   // A second material frequency supplies grain, pores and corroded metal.
   // Project through world space to keep the pits a consistent size.
   if(layer<=2||layer>=8){
     int id=layer==0?0:layer==1?1:layer>=9?3:2;
     vec2 tile=vec2(float(id%2),float(id/2))*.5;
     vec2 uv=layer==0?world.xz*1.193:(world.xy+world.z*vec2(-.46,.697))*.719;
     vec3 grain=textureGrad(surfaceAtlases,vec3(tile+.014+.472*fract(uv),2.),.472*dFdx(uv),.472*dFdy(uv)).rgb;
     float fine=1.-smoothstep(7.,33.,rangeToEye);
     float value=dot(grain,vec3(.27,.59,.14));
     float mean=id==0?.705:id==1?.718:id==2?.328:.402;
     col*=1.+(value-mean)*fine*(id==0?.91:.75);
     if(id==3)col=mix(col,grain*tint*1.23,smoothstep(.104,.31,grain.g-grain.r)*.51);
     float micro=(value-mean)*(id==0?.0048:.014);
     vec3 dx=dFdx(world),dy=dFdy(world),a=cross(dy,normal),b=cross(normal,dx);
     normal=normalize(normal-fine*(a*dFdx(micro)+b*dFdy(micro))/max(abs(dot(dx,a)),.000001));
   }
   if(layer==1||layer==2||layer>=8){
      // Patchy calcite, sea lettuce and oxidised mineral deposits. The mapping
      // continues through joints between blocks and around fluted columns.
      vec2 k=world.xy*vec2(.33,-.21)+world.z*vec2(-.223,.19);
      vec3 stain=textureGrad(surfaceAtlases,vec3(vec2(.516,.016)+fract(k)*.464,1.),dFdx(k)*.464,dFdy(k)*.464).rgb;
      float mask=texture2D(wind,k*.092).b*.56+texture2D(wind,k*.243).b*.25+.19*stain.g;
      float wetWall=1.-smoothstep(.06,.967,world.y);
      float algal=smoothstep(.55,.725,mask)*(.31+.69*wetWall);
      col=mix(col,col*(.426+stain*vec3(.886,1.13,.73)),.69);
      col=mix(col,col*vec3(.38,.74,.52)+stain*vec3(.064,.112,.064),algal);
      float relief=dot(stain,vec3(.36,.53,.11))*.023+col.g*.012;
      vec3 dpdx=dFdx(world),dpdy=dFdy(world);
      vec3 r1=cross(dpdy,normal),r2=cross(normal,dpdx);
      float det=dot(dpdx,r1);
      vec3 gradient=(r1*dFdx(relief)+r2*dFdy(relief))/max(abs(det),.0000003);
      normal=normalize(normal-gradient*.68*(1.-smoothstep(2.,22.,rangeToEye)));
   }
   vec3 V=normalize(cameraPosition-world);
   float film=0.,bead=0.,beadLight=0.;
   bool metal=layer==9||layer==10;
   bool foliage=layer==4||layer==5;
   bool mineralFace=layer==1||layer==2||layer>=8;
   float roughness=metal?.324:foliage?.418:layer==0?.79:.72;
   float pores=metal?.052:foliage?.15:layer==0?.94:.81;
   if(mineralFace||layer==0||layer==7||layer==6){
     // Breaking up the primary tiles in object space preserves the authored
     // engraving UVs. Crossfade a second sample with unrelated orientation.
     float scale=layer==7?.058:layer==0?.89:layer==6?1.04:.376;
     vec2 st=layer==0?anchor.xz:abs(face.y)>.69?anchor.xz:
             abs(face.x)>abs(face.z)?vec2(-anchor.z,-anchor.y):vec2(anchor.x,-anchor.y);
     st*=scale;
     vec2 uv2=mat2(.6,.8,-.8,.6)*st*1.713+vec2(.26,.81);
     vec4 a=texture(patinaMap,st),b=texture(patinaMap,uv2);
     float blend=smoothstep(.25,.77,texture2D(wind,(anchor.xy+vec2(.76,-.37)*anchor.z)*scale*.069).b);
     float cavity=mix(a.b,b.b,blend),base=mix(a.a,b.a,blend);
     float detailWeight=layer==7?1.-smoothstep(62.,202.,rangeToEye):1.-smoothstep(17.,48.,rangeToEye);
     float variation=(base-.52);
     roughness=clamp(roughness+.33*variation+.23*cavity,.18,.95);
     pores=clamp(pores+.24*variation+.33*cavity,.02,.98);
     float strength=(layer==0?.22:layer==6?.36:metal?.56:1.)*detailWeight;
     col*=1.+strength*(.24*variation-.71*cavity);
     col+=strength*vec3(.038,.02,.008)*variation;
     vec2 grain=mix(a.rg-.502,mat2(.6,-.8,.8,.6)*(b.rg-.502),blend)*2.;
     // Rotate the detail normal from the unperturbed surface onto the
     // current normal, retaining the tilt of the large scale relief.
     vec3 micro=mapped(face,ddX,ddY,st,grain,.74*strength);
     vec3 rotation=cross(face,normal);
     vec3 arc=cross(rotation,micro);
     normal=normalize(micro+arc+cross(rotation,arc)/max(.14,1.+dot(face,normal)));
   }
   if(weather==2&&world.y>-.015){
     vec2 at=(world.xz-vec2(-.137,.055)*world.y+vec2(288.))/576.;
     float above=texture2D(rainMap,at).r-world.y;
     float exposed=1.-smoothstep(.058,.481,above);
     // Water spreads on stone and collects in small round beads on waxy leaves.
     float side=1.-abs(face.y);
     film=(.26+.74*exposed)*(.69+.31*max(.0,face.y));
     film=max(film,.61*side);
     if(layer==4||layer==5)film=max(film,.67);
     vec2 st=abs(face.y)>.64?anchor.xz:vec2(abs(face.x)>abs(face.z)?anchor.z:anchor.x,-anchor.y);
     st*=layer==4||layer==5?1.213:.76;
     vec2 flow=vec2(st.x+.005*sin(st.y*21.+t),st.y-t*(.116+.179*rainfall));
     vec2 running=detailNormal(flow,14.)*side*min(1.,rainfall);
     vec2 dew=detailNormal(st,13.);
     vec2 beads=dot(running,running)>dot(dew,dew)?running:dew;
     float resolved=1.-smoothstep(.007,.026,max(length(dFdx(st)),length(dFdy(st))));
     bead=min(1.,length(beads)*2.1)*resolved*film*min(1.,.34+.66*rainfall)*(layer==0?.18:1.);
     normal=mapped(normal,ddX,ddY,st,beads,bead*.95);
     float highlight=dot(normal,normalize(V+vec3(-.26,.95,.12)));
     float point=clamp(dot(beads,vec2(-.47,-.9)),.0,1.);
     float rim=clamp(dot(beads,vec2(.52,.88)),.0,1.);
     beadLight=bead*(1.17*pow(max(.0,highlight),13.)+1.24*pow(point,3.)+.69*rim*rim+.058);
     film*=min(1.,.52+.55*rainfall);
     roughness=mix(roughness,.112,film*(.84-.19*pores));
     col*=1.-film*(.024+.284*pores)-bead*.167;
   }
   // Refracted key light for submerged relief.
   vec3 L=world.y<0.?-refract(-sunDir,vec3(0.,1.,0.),.7502):sunDir;
   float directLight=max(.0,dot(normal,L));
   float wet=1.-smoothstep(.03,.32,abs(world.y));
   if(layer<4||layer>7){
     col*=1.-wet*.21;
     float highlight=pow(max(.0,dot(normal,normalize(sunDir+normalize(cameraPosition-world)))),38.);
     col+=highlight*(.34*wet+(layer>8?.58:.065)+(weather==2?.3:0.))*occlusion;
   }
   if(layer==0){
     vec2 uv=cameraPosition.x>450.?(world.xz-vec2(480.,-320.))/640.:cameraPosition.z>282.&&abs(cameraPosition.y)<350.?(world.xz+vec2(320.,-180.))/640.:(world.xz+vec2(128.))/256.;
     col*=1.-texture2D(contact,uv).r;
     float strand=1.-smoothstep(.153,.258,world.y+.023*field(world.xz*.13).x);
     if(world.y>0.)col+=strand*vec3(.053,.078,.089)*pow(1.-max(.0,dot(normal,normalize(cameraPosition-world))),2.);
     float ripple=sin(27.*world.x+5.*world.z+field(world.xz*.034).x*3.);
     col*=1.+.062*ripple*(1.-smoothstep(-.2,.18,world.y))*(1.-smoothstep(3.,18.,rangeToEye));
   }
   if(layer==1||layer>=8)col*=1.16;
   col*=.891+.319*directLight;
   col*=1.+depthFade*.24*(normal.y-face.y);
   // GGX lobe and correlated Smith visibility. The broad sky is the fill.
   vec3 H=normalize(V+L);
   float nh=max(.0,dot(normal,H)),nv=max(.015,dot(normal,V)),nl=max(.0,directLight);
   float m=max(.045,roughness*roughness),m2=m*m;
   float den=nh*nh*(m2-1.)+1.;
   float D=m2/(3.14159*den*den);
   float vis=.5/max(.001,nl*sqrt(nv*nv*(1.-m2)+m2)+nv*sqrt(nl*nl*(1.-m2)+m2));
   vec3 f0=layer==9?vec3(.72,.41,.147):layer==10?vec3(.13,.22,.195):vec3(mix(.042,.021,film));
   vec3 F=f0+(1.-f0)*pow(1.-clamp(dot(V,H),0.,1.),5.);
   col+=min(vec3(.785),sqrt(max(vec3(0.),F*D*vis*nl))*.39)*occlusion*sunStrength();
   if(metal)col+=f0*(.081+.13*max(0.,reflect(-V,normal).y));
   if(foliage){
     float trans=pow(max(.0,dot(-V,L)),3.)*(.38+.62*max(0.,-dot(face,L)));
     col=col*vec3(.967,.947,1.015)+vec3(.186,.196,.049)*trans*occlusion*sunStrength();
   }
   col*=ambient()*(.847+.153*cloudLight(world));
   vec3 light=mix(vec3(.03,.1,.26),vec3(1.),occlusion);
   if(indirect){
     vec3 cell=((world+.355*normal).xzy+vec3(60.,68.,12.))/vec3(120.,120.,32.);
     if(all(greaterThan(cell,vec3(0.)))&&all(lessThan(cell,vec3(1.)))){
       vec4 gi=texture(bounceMap,cell);
       light*=1.-gi.a*.265;
       light+=sqrt(gi.rgb)*(.15+.54*sunStrength())*(1.39-occlusion);
     }
   }
   col*=light;
   if(actorPos.w>.5&&layer!=6){
     vec2 v=(world.xz-actorPos.xz)*vec2(1.,.84);
     float a=clamp(1.-1.81*dot(v,v),0.,1.);
     col*=1.-.49*a*a*(1.-smoothstep(.27,.51,abs(world.y-actorPos.y+1.62)));
   }
   if(layer==6&&tint.g>1.25)col+=vec3(0.,.39,.455);
   if(layer==6&&tint.r>2.4&&world.y>11.)col+=vec3(.75,.47,.17);
   if(weather==2&&film>.0){
     float glancing=pow(1.-clamp(dot(V,normal),0.,1.),3.);
     float sky=smoothstep(-.09,.92,reflect(-V,normal).y);
     col+=ambient()*vec3(.78,.9,1.)*(beadLight+film*(.021+.31*glancing+(.21-.12*roughness)*sky));
   }
   if(day==2){
     float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.);
     col+=vec3(.134,.222,.313)*occlusion*(.22+.78*directLight)*(.27+.89*rim);
     if(world.y>0.&&layer>=8)col+=vec3(.068,.074,.079)*(.63+.37*rim);
     if(world.y<-.13){
       // Low light from clustered luminescent colonies on the reef.
       vec3 u=vec3(abs(world.x-1.5)-3.67,world.y+6.9,world.z+18.22);
       vec3 v=vec3(abs(world.x-1.5)-4.7,world.y+6.1,world.z+25.1);
       float glow=1./(1.+dot(u,u)*.76)+.78/(1.+dot(v,v)*.49);
       col+=vec3(.007,.181,.218)*glow*(.81+.19*sin(t*.7+world.x));
     }
     if(layer>=4&&layer<=5)col+=vec3(.039,.116,.137)*max(.0,-dot(face,sunDir))*occlusion;
   }
   if(world.y<0.){
      float sun=caustic(world)*(.27+.87*strength)*occlusion*(.55+.38*smoothstep(-6.,-1.,world.y));
      float incidence=max(.0,dot(normal,normalize(vec3(sunDir.x*.75,.71,sunDir.z*.75))));
      sun*=.67+.64*incidence;
      col*=vec3(.79,.975,1.035)*(.79+.26*max(.0,normal.y));
      float shaft=field(world.xz*.039+world.y*vec2(.008,.04)+t*.0045).x;
      col*=1.+.13*shaft;
      col+=vec3(.48,.59,.49)*sun*sunStrength()*ambient()*(1.-smoothstep(-.64,-.04,world.y));
   }
   float d=length(cameraPosition-world);
   float fog=1.-exp(-max(.0,d-12.)*(weather==2?.011+.009*rainfall:cameraPosition.x>450.?.0051:.0084));
   if(weather==2&&world.y>0.){
     float spray=exp(-world.y*.47)*(.43+.57*field(world.xz*.016-.012*t).x);
     fog+=rainfall*(.036+.11*spray)*smoothstep(4.,29.,d);
   }
   if(day==2&&layer==10)col+=vec3(.029,.185,.19)*(.67+.19*sin(t+world.z));
   if(day==2&&world.y<-.55&&layer==6){
     float emissive=smoothstep(.21,.618,tint.r-tint.g);
     col+=vec3(.082,.431,.481)*emissive*(.64+.28*sin(t+world.z*.53));
   }
   gl_FragColor=vec4(mix(mix(col,haze(),min(1.,fog)),iceColor,iceBlend),1.);
 }
`
export const seaVert=`
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const skyFrag=common+`
 varying vec2 coord;
 void main(){
   float a=(coord.x-.5)*6.2831853,b=coord.y*1.5707963;
   vec3 dir=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));
   gl_FragColor=vec4(atmosphereRay(dir,skySteps),1.);
 }
`
export const seaFrag=common+`
 uniform sampler2D skyBuffer;
 uniform bool skyReady;
 vec3 radiance(vec3 d,int samples){
   if(polarSea()>0.){
     vec3 col=atmosphereRay(d,samples);
     float veil=polarSea()*clamp(.18+.23*rainfall+.27*pow(1.-max(0.,d.y),2.),0.,1.);
     if(day==2){
       float arc=sin(7.*d.x+2.*d.z+t*.07)+.28*sin(11.*d.z-13.*d.x);
       float aurora=exp(-15.*abs(d.y-.49-.103*arc))*(.7+.3*sin(d.x*97.-arc*3.+t*.25));
       col+=vec3(.012,.29,.21)*aurora*polarSea();
     }
     return mix(col,haze(),veil);
   }
   if(!skyReady||d.y<.04)return atmosphereRay(d,samples);
   vec2 uv=vec2(.5+atan(d.x,-d.z)*.15915494,asin(clamp(d.y,0.,1.))*.63661977);
   return texture2D(skyBuffer,uv).rgb;
 }
 uniform sampler2D terrain,depthMap,reflections,depths;
 uniform float clarity,foamAmount,lamp;
 uniform vec3 impact;
 uniform mat4 invPerspective,cam;
 varying vec2 coord;
 vec2 overscan(vec2 uv){return .5+(uv-.5)/1.18;}
 float depthAt(vec2 uv){
   float z=texture2D(depthMap,overscan(uv)).r;
   return .07*360./(360.-z*(360.-.07));
 }
 float shoal(vec2 p){
   if(max(abs(p.x),abs(p.y))>128.)return 1.;
   return smoothstep(0.,1.56,3.*texture2D(depths,.5+p/256.).r);
 }
 float height(vec2 s){
   float p=dot(s,vec2(-.53,.237))-2.39*t;
   float q=dot(s,vec2(1.26,.94))-3.93*t;
   // Second harmonics narrow the crests and broaden the troughs.
   return (.065*(sin(p)-.122*cos(2.*p))
    +.029*sin(dot(s,vec2(.29,.58))-2.50*t)
    +.042*(sin(q)-.153*cos(2.*q))
    +.034*sin(dot(s,vec2(-.86,1.83))-4.45*t)
    +.016*cos(dot(s,vec2(3.5,1.7))-6.17*t))*strength*(.24+.76*shoal(s));
 }
 vec2 slope(vec2 s,float d){
   float p=dot(s,vec2(-.53,.237))-2.39*t;
   float q=dot(s,vec2(1.26,.94))-3.93*t;
   float a=cos(q)+.306*sin(2.*q);
   float b=cos(dot(s,vec2(-.86,1.83))-4.45*t);
   float c=sin(dot(s,vec2(3.5,1.7))-6.17*t);
   vec2 large=vec2(.05292*a-.02924*b-.056*c,.03948*a+.06222*b-.0272*c);
   vec2 n1=field(s*.081+t*vec2(.019,-.022));
   vec2 n2=field(s*.227+t*vec2(-.024,.031)+n1*.017);
   vec2 n3=field(s*.71+t*vec2(.074,.058)+n1*.029);
   vec2 n4=field(s*1.27+t*vec2(-.103,.127)+n2*.042);
   vec2 swell=vec2(-.03445,.015405)*(cos(p)+.244*sin(2.*p))
             +vec2(.00841,.01682)*cos(dot(s,vec2(.29,.58))-2.50*t);
   vec2 comb=field(s*vec2(.94,2.16)+n3*.081+vec2(.056,-.161)*t);
   float shelf=shoal(s);
   vec2 ripples=.056*n1+.047*n2+.029*n3+.022*n4+.015*comb;
   vec2 n=((swell+large*.73)*(.24+.76*shelf)+ripples*(.5+.5*shelf))*strength;
   n+=strength*.021*detailNormal(s*.621+n1*.025+vec2(.074,-.041)*t,15.);
   if(weather==2){
     n+=.05*rainfall*field(s*1.92+t*.242);
     // Two independently timed capillary trains, with different centres
     // in each cell. Fade at the Nyquist limit to avoid distant shimmer.
     for(int j=0;j<2;j++){
       vec2 at=s*(j==0?1.95:2.81)+vec2(31.,17.)*float(j);
       vec2 seed=textureLod(wind,(floor(at)+.5)/256.,0.).rg;
       vec2 p=fract(at)-.5-(seed-.5)*.274;
       float age=fract((1.29+.41*seed.y)*t+seed.x*27.);
       float r=length(p),wave=r-age*.447;
       float pulse=exp(-17.*abs(wave))*cos(91.*wave);
       pulse+=.52*exp(-24.*abs(wave+.093))*cos(97.*(wave+.093));
       n+=.134*rainfall*pulse*p/max(.003,r)*(1.-age)*smoothstep(.0,.075,age)*(1.-smoothstep(6.,17.,d));
     }
   }
   float age=t-impact.z;
   if(age<3.4){
     vec2 delta=s-impact.xy;
     float r=length(delta),edge=r-age*1.15;
     n+=.31*exp(-7.*abs(edge)-.81*age)*cos(33.*edge)*delta/max(.001,r);
   }
   return n*(1.-.853*smoothstep(8.,90.,d));
 }
 ${martianSky}
 vec3 colorAt(vec2 screen,vec3 ray){
   vec4 material=texture2D(terrain,overscan(screen));
   return depthAt(screen)>347.?radiance(ray,skySteps):material.rgb/max(.03,material.a);
 }
 void main(){
   vec3 eye=cameraPosition;
   vec3 local=(invPerspective*vec4(coord*2.-1.,1.,1.)).xyz;
   float ratio=length(local)/abs(local.z);
   vec3 ray=normalize(mat3(cam)*local);
   float sceneZ=depthAt(coord)*ratio;
   if(eye.y>800.){
     vec3 base=texture2D(terrain,overscan(coord)).rgb;
     vec3 air=eye.y>1300.?vec3(.044,.019,.024):vec3(.008,.028,.041);
     float k=exp(-sceneZ*.048)*(1.-smoothstep(35.,44.,sceneZ));
     gl_FragColor=vec4(mix(air,base,k),1.);return;
   }
   if(eye.y>350.){
     vec3 base=texture2D(terrain,overscan(coord)).rgb;
     gl_FragColor=vec4(basin(ray,sceneZ,base,depthAt(coord)>347.),1.);return;
   }
   if(eye.y< -3000.){
     float dist=sceneZ/clarity;
     vec2 p=local.xy/abs(local.z);
     float cone=1./(1.+pow(length(p-vec2(.094,-.04)),2.)*4.5);
     float beam=1./(1.+pow(length(p+vec2(.36,-.16)),2.)*11.);
     float fog=1./(1.+.033*dist*(1.+.01848*dist));
     float flood=(.41+1.21*cone+.49*beam)*lamp;
     // Symmetric paired depth taps approximate short-range contact shadows.
     if(sceneZ<92.){
       vec2 px=1./vec2(textureSize(depthMap,0));
       float z=sceneZ/ratio;
       vec2 delta=px*clamp(.45/(px.y*z),2.,22.);
       float shade=0.;
       for(int i=0;i<4;i++){
         vec2 uv=delta*vec2(cos(.785398*float(i)),sin(.785398*float(i)));
         float a=depthAt(coord+uv),b=depthAt(coord-uv);
         shade+=clamp((z-.5*(a+b)-.041)*3.,0.,1.)*clamp((3.-abs(a-z))*.71,0.,1.)*clamp((3.-abs(b-z))*.71,0.,1.);
       }
       flood*=1.-.128*shade;
     }
     float sky=(.28+.52*clamp(.48+ray.y*.96,0.,1.)+.41*cone+.32*beam)*(.28+.72*lamp);
     vec3 base=texture2D(terrain,overscan(coord)).rgb;
     vec3 irradiance=flood*fog*vec3(1./(1.+.018*dist*(1.+.01*dist)),1.,1.)+vec3(0.,.17,.32)/(1.+.014*dist*(1.+.00784*dist));
     gl_FragColor=vec4(base*irradiance+sky*(1.-fog)*vec3(.0196,.188,.286)+vec3(.0,.0235,.043),1.);
     return;
   }
   // Land and open sky need neither wave derivatives nor water shading.
   if(eye.y>.46&&ray.y>=0.){
     gl_FragColor=vec4(colorAt(coord,ray),1.);return;
   }
   vec3 endPoint=eye+ray*sceneZ;
   float h0=height(eye.xz);
   bool submerged=eye.y<h0;
   float signY=submerged?1.:-1.;
   float hit=clamp(abs(eye.y)/max(.0001,signY*ray.y),0.,500.);
   // Two bounded corrections intersect the displaced surface near the viewer.
   if(signY*ray.y>.038){
     for(int i=0;i<2;i++){
       float h=height(eye.xz+hit*ray.xz);
       hit=mix(hit,clamp((h-eye.y)/ray.y,.015,500.),.62);
     }
   }else if(signY*ray.y<=0.)hit=500.;
   vec3 surf=eye+ray*hit;
   if(!submerged&&(hit>=sceneZ||ray.y>=0.)){
     gl_FragColor=vec4(colorAt(coord,ray),1.);return;
   }
   vec2 g=(submerged&&hit>=sceneZ)?vec2(0.):slope(surf.xz,hit);
   vec3 N=normalize(vec3(-g.x,1.,-g.y));
   vec2 shift=vec2(dot(vec3(g.x,0.,g.y),cam[0].xyz),dot(vec3(g.x,0.,g.y),cam[2].xyz));
   if(submerged){
     float d=min(sceneZ,hit);
     float waterColumn=clamp(-.073*(eye.y+min(0.,endPoint.y)),.0,1.);
     vec3 light=mix(vec3(.012,.309,.436),vec3(.005,.095,.183),waterColumn)
         +vec3(.0,.331,.395)*clamp(.44+ray.y,0.,1.);
     if(day==2)light*=vec3(.48,.57,.66);
     vec3 col=colorAt(coord,ray)*vec3(1.068,1.134,1.151);
     if(hit<sceneZ){
       float win=smoothstep(.629,.727,dot(ray,N));
       vec2 sampleAt=clamp(coord+.21*shift,.0,1.);
       vec3 escape=refract(ray,-N,1.333);
       vec3 skyRay=dot(escape,escape)<.02?ray:normalize(escape);
       vec3 transmission=colorAt(sampleAt,skyRay);
       vec2 k=surf.xz*.093+vec2(-.018,.017)*t;
       float shimmer=pow(max(.0,.51+.42*field(k+g*.145).x+.44*g.x),3.);
       vec3 bounce=vec3(.027,.34,.435)+vec3(.27,.55,.62)*shimmer+vec3(.17,.37,.48)*(g.x+g.y);
       col=mix(bounce*ambient(),transmission+ambient()*.073,win);
       col+=ambient()*.46*smoothstep(.12,.245,g.x+g.y);
     }
     float gate=1.-smoothstep(2.56,2.63,length(endPoint.xy-vec2(29.,-6.88)));
     gate*=1.-smoothstep(.006,.12,abs(endPoint.z+59.8));
     col=mix(light*ambient(),col,exp(-mix(vec3(.119,.045,.037),vec3(.027),gate)*d/clarity));
     // Integrate the shafts of light along the view ray. Test the sun's
     // visibility at each sample, so the roof and columns break up the beams.
     float beams=0.;
     vec3 refractedLight=refract(-sunDir,vec3(0.,1.,0.),.7502);
     int steps=budget==0?14:budget==1?9:5;
     for(int i=0;i<steps;i++){
       float dist=(float(i)+.45)*min(25.,d)/float(steps);
       vec3 q=eye+ray*dist;
       vec2 st=q.xz-q.y*refractedLight.xz/refractedLight.y;
       vec2 uv=lightUV(q);
       float lit=step(texture2D(shade,uv).r,q.y+.09);
       vec2 facets=field(st*.026+vec2(.002,-.003)*t);
       float slit=field(st*.087+facets*.093-t*.009).x;
       float sheet=pow(clamp(.56+.45*sin(st.x*2.65-st.y*.771+facets.y*1.39+t*.32),.0,1.),5.);
       float beam=pow(max(.0,.478+.44*facets.x+.166*facets.y+.082*slit),3.);
       beams+=(.08+.92*lit)*(beam+.29*sheet)*exp(-.039*dist+min(.0,.069*q.y));
     }
     col+=ambient()*sunStrength()*vec3(.071,.129,.124)*beams*(14./float(steps))*min(1.,d*.135)*clamp(.79+ray.y,.2,1.);
     float halo=pow(max(.0,dot(ray,-refractedLight)),14.);
     col+=vec3(.168,.359,.395)*sunStrength()*ambient()*halo;
     vec3 gatePos=eye+ray*d-vec3(29.,-6.88,-59.8);
     float spill=exp(-.049*dot(gatePos,gatePos));
     col+=vec3(.0,.203,.295)*spill*(.93+.07*sin(2.*t));
     if(abs(gatePos.z)<.027&&length(gatePos.xy)<2.55)
       col=mix(vec3(.0,.32,.42),colorAt(coord,ray),exp(-.027*d));
     gl_FragColor=vec4(col,1.);return;
   }

   float travel=sceneZ-hit;
   float cover=max(.0,surf.y-endPoint.y);
   // Snell refraction at the current wave normal. Reproject the estimated
   // bottom point and reject samples where foreground geometry intervenes.
   vec3 bent=refract(ray,N,1./1.333);
   float interior=min(travel,cover/max(.28,-bent.y));
   vec3 q=ray*hit+bent*min(2.37,interior);
   vec3 cameraRay=q*mat3(cam);
   vec2 projectUV=.5+.5*cameraRay.xy/max(.001,-cameraRay.z)/vec2(invPerspective[0][0],invPerspective[1][1]);
   vec2 offset=(projectUV-coord)*.63+shift*(.066/(1.+hit*.15))*smoothstep(.01,.75,cover);
   vec2 refractUV=coord+offset/(1.+abs(offset)*9.8);
   // Test the refracted ray against the visible depth layer. Reject an
   // occluding object above the displaced interface instead of smearing it.
   vec3 viewToSample=mat3(cam)*(invPerspective*vec4(refractUV*2.-1.,1.,1.)).xyz;
   float sampledHeight=eye.y+viewToSample.y*depthAt(refractUV);
   if(sampledHeight>=surf.y||depthAt(refractUV)*ratio<hit){
     refractUV=coord;sampledHeight=endPoint.y;
   }
   vec3 bottom=texture2D(terrain,overscan(refractUV)).rgb;
   float shadeAt=shadow(surf);
   float skylight=cloudLight(surf);
   float shadeFactor=smoothstep(.41,.97,shadeAt);
   float thickness=max(.0,surf.y-sampledHeight);
   float path=mix(travel,thickness/max(.25,-bent.y),.55)/clarity;
   // Spectral absorption leaves gold sand visible in the shallows.
   float seabed=field(surf.xz*.008).y;
   vec3 tint=mix(vec3(.009,.661,.689),vec3(.008,.245,.421),smoothstep(3.,55.,hit));
   tint*=.975+.071*seabed;
   tint*=ambient()*(.63+.37*shadeAt);
   vec3 col=mix(tint,bottom,exp(-vec3(.793,.224,.155)*path));
   if(weather==2){
     float wet=min(1.,rainfall);
     col=mix(col,col*vec3(.76,.716,.82)+vec3(.032,.028,.022),wet);
   }
   col=mix(col,col*vec3(.71,.56,.74)+vec3(.027,.031,.035),polarSea());
   vec3 refl=reflect(ray,N);
   vec2 reflected=coord+shift*vec2(.18,.315);
   vec4 reflectedColor=texture2D(reflections,clamp(reflected,0.,1.));
   vec3 skyLight=reflectedColor.a>.999?vec3(.0):radiance(refl,max(14,skySteps/3));
   vec3 skyOrRock=mix(skyLight,reflectedColor.rgb,reflectedColor.a);
   float grazing=1.-clamp(dot(N,-ray),.0,1.);
   float cosI=1.-grazing;
   float cosT=sqrt(1.-(1.-cosI*cosI)*.56278);
   vec2 fr=(vec2(cosI,cosT)-1.333*vec2(cosT,cosI))/(vec2(cosI,cosT)+1.333*vec2(cosT,cosI));
   float fresnel=min(.967,.5*dot(fr,fr)+.017);
   float film=smoothstep(.003,.17,cover);
   col=mix(col,skyOrRock,fresnel*(.46+.54*film));
   float sun=max(dot(refl,sunDir),0.);
   float glitter=(3.4*pow(sun,6200.)+.71*pow(sun,924.)+.102*pow(sun,85.))*(.4+.6*film);
   vec3 glow=day==0?vec3(1.,.946,.777):(day==1?vec3(1.,.65,.33):vec3(.71,.86,1.));
   col+=glow*glitter*shadeFactor*sunStrength()*(.085+.915*skylight);
   vec2 froth=field(surf.xz*.47+t*.028);
   float edge=cover+.076*froth.x+.04*g.y-.023*sin(t*1.72+surf.x*2.);
   float lace=texture2D(net,surf.xz*.28+.017*froth-t*.023).r;
   float foam=(1.-smoothstep(.005,.084,edge))*(.68+.34*froth.y)
             +(1.-smoothstep(.058,.32,edge))*(.082+1.04*lace);
   float beach=1.-smoothstep(-3.,-.31,surf.x);
   vec2 wash=field(surf.xz*.162+vec2(.045,0.)*t);
   float front=.142+.083*sin(t*2.17+surf.z*.69)+.046*wash.y;
   float width=abs(cover-front+.034*froth.x);
   float swash=(1.-smoothstep(.011,.092,width))*(.23+lace*.7+.32*wash.x);
   float backwash=1.-smoothstep(.0,.094,abs(cover-front-.146-.065*wash.x));
   foam+=(swash+backwash*.72*lace)*beach*strength;
   foam*=smoothstep(.0,.018,cover);
   foam+=smoothstep(.117,.29,g.x+g.y)*(.15+.52*lace)*smoothstep(1.,1.8,strength);
   vec3 white=day==2?vec3(.29,.65,.735):ambient()*vec3(.95,.993,1.);
   col=mix(col,white*(.76+.24*shadeAt),clamp(foamAmount*foam,.0,.96));
   if(day==2)col+=vec3(.013,.225,.318)*smoothstep(.136,.311,g.x+g.y);
   if(weather==2){
     float mist=(.55+.21*field(surf.xz*.049+vec2(.056,.028)*t).x)*smoothstep(4.,61.,hit);
     col=mix(col,haze(),min(.76,rainfall*mist));
   }
   col=mix(col,haze(),.87*smoothstep(weather==2?29.:66.,212.,hit));
   gl_FragColor=vec4(col,1.);
 }
`

// Final lens pass. Keep bright glints above display white in the intermediate
// half-float target. Filter edges before grading, then roll highlights off.
export const finishFrag=`
 uniform sampler2D imageMap,oldSky;
 uniform vec3 spin,driftVec;
 uniform float wipe;
 uniform bool rawOnly;
 uniform sampler2D sceneDepth;
 uniform vec3 seaPlane;
 uniform vec3 sunUV;
 uniform float aperture,focusMetres,warm;
 float inverseZ(vec2 at){
   float z=texture2D(sceneDepth,.5+(at-.5)/1.18).r;
   float meters=(360.-z*(360.-.07))/(.07*360.);
   return max(meters,seaPlane.x>.02?-(seaPlane.y+seaPlane.z*(at.y-.5))/seaPlane.x:0.);
 }
 float ghost(vec2 p,float r){
    float d=clamp(1.-dot(p,p)/(r*r),0.,1.);
    return d*(.12+.88*(1.-d)*(1.-d));
 }

 uniform int budget;
 uniform float bloom;
 uniform int look;
 varying vec2 coord;
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 vec3 sampleColor(vec2 at){return texture2D(imageMap,at).rgb;}
 vec3 bright(vec3 c){return c*smoothstep(.754,1.23,luma(c));}
 void main(){
   vec2 unit=1./vec2(textureSize(imageMap,0));
   vec2 dx=vec2(unit.x,0.),dy=vec2(0.,unit.y);
   vec3 col=sampleColor(coord);
   if(wipe<1.){
     float band=1.64*wipe-.26-coord.x-.16*(1.-coord.y);
     band+=.034*sin(7.*coord.y+wipe*4.)+.014*sin(16.*coord.y-5.*wipe);
     float d=abs(band),corona=exp(-d*31.);
     vec2 shift=vec2(.018*sin(34.*band+coord.y*8.),.007*cos(coord.y*9.))*corona;
     vec3 former=texture2D(oldSky,clamp(coord+shift,vec2(0.),vec2(1.))).rgb;
     col=mix(former,sampleColor(coord-shift),smoothstep(-.17,.17,band));
     col+=vec3(1.,.61,.225)*(.23*corona+.083*exp(-d*8.))*sin(3.14159*wipe);
   }
   if(rawOnly){gl_FragColor=vec4(col,1.);return;}
   vec3 a=sampleColor(coord+dx),b=sampleColor(coord-dx);
   vec3 c=sampleColor(coord+dy),d=sampleColor(coord-dy);
   vec3 average=.25*(a+b+c+d);
   float gradX=luma(a-b),gradY=luma(c-d);
   float high=length(vec2(gradX,gradY));
   vec2 tangent=vec2(gradY,-gradX)*unit/max(.01,high);
   vec3 smoothColor=.5*(sampleColor(coord+tangent*.797)+sampleColor(coord-tangent*.797));
   float edge=smoothstep(.064,.284,high);
   col=mix(col+.109*(col-average),mix(smoothColor,average,.34),.59*edge);
   if(wipe>=1.&&dot(abs(spin)+abs(driftVec),vec3(1.))>.00008){
     float q=inverseZ(coord);
     vec2 speed=spin.xy+(coord-.5)*spin.z+q*(driftVec.xy-(coord-.5)*driftVec.z);
     speed*=min(1.,.049/max(length(speed),.00001));
     if(length(speed/unit)>.8){
       vec3 acc=col*1.85;
       float weight=1.85;
       for(int j=1;j<=6;j++){
         vec2 p=clamp(coord+speed*(float(j)/6.),vec2(.001),vec2(.999));
         float pass=1.-smoothstep(.043,.24,abs(inverseZ(p)-q));
         acc+=sampleColor(p)*pass;weight+=pass;
       }
       col=acc/weight;
     }
   }
   if(bloom>.001){
     vec3 flare=bright(col)*.05;
     vec2 v=vec2(1.,0.);
     int count=budget==0?8:4;
     for(int j=0;j<count;j++){
       v=budget==0?mat2(.707107,-.707107,.707107,.707107)*v:vec2(-v.y,v.x);
       flare+=bright(sampleColor(coord+v*unit*2.15))*.063;
       flare+=bright(sampleColor(coord+v*unit*6.5))*.037;
       if(budget<2)flare+=bright(sampleColor(coord+v*unit*14.5))*.019;
     }
     col+=bloom*(8./float(count))*flare*(1.-.63*min(col,vec3(1.)));
   }
   if(aperture>.0){
     float focal=1./max(.1,focusMetres);
     if(focusMetres<.01){
       focal=.36*inverseZ(vec2(.5));
       focal+=.16*(inverseZ(vec2(.51,.5))+inverseZ(vec2(.49,.5))+inverseZ(vec2(.5,.51))+inverseZ(vec2(.5,.49)));
       focal=min(.95,focal);
     }
     float q=inverseZ(coord);
     float radius=min(.014,.119*abs(q-focal))*aperture/unit.y;
     if(radius>.46){
       vec3 gathered=col;
       float total=1.;
       vec2 dir=vec2(1.,0.);
       int taps=budget==0?16:budget==1?9:5;
       for(int i=0;i<taps;i++){
         vec2 sampleUV=coord+dir*unit*radius*sqrt((float(i)+.5)/float(taps));
         vec3 c=sampleColor(sampleUV);
         float wt=clamp(1.3-15.*max(.0,inverseZ(sampleUV)-q),0.,1.)*(1.+.64*smoothstep(.68,1.,luma(c)));
         total+=wt;gathered+=c*wt;
         dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
       }
       col=mix(col,gathered/total,clamp(radius-.44,0.,1.));
     }
   }
   if(sunUV.z>.001){
     vec2 aspect=vec2(unit.y/unit.x,1.);
     vec2 v=(coord-.5)*aspect,sun=(sunUV.xy-.5)*aspect;
     vec2 a=v-sun;
     float rad=length(a);
     float visibility=0.;
     for(int i=0;i<9;i++){
       vec2 uv=sunUV.xy+.004*vec2(float(i%3)-1.,float(i/3)-1.)/aspect;
       float lum=luma(sampleColor(uv));
       visibility+=step(inverseZ(uv),.004)*smoothstep(.66,.95,lum);
     }
     float rays=0.;
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     int samples=budget==0?17:budget==1?9:5;
     for(int i=0;i<samples;i++){
       vec2 uv=mix(coord,sunUV.xy,(float(i)+jitter)*.561/float(samples));
       rays+=step(inverseZ(uv),.004)*smoothstep(.495,1.,luma(sampleColor(uv)));
     }
     float star=pow(abs(sin(5.*atan(a.y,a.x)+.27)),8.)*exp(-20.*rad);
     float halo=.19*exp(-8.*rad)+.653*star+.323*rays/float(samples)*exp(-3.9*rad)+.078*exp(-abs(a.y)*255.-abs(a.x)*6.);
     float gold=ghost(v+.78*sun,.088)+ghost(v-.29*sun,.034);
     float teal=ghost(v+1.46*sun,.16)+ghost(v+.42*sun,.026);
     vec3 light=mix(vec3(1.,.89,.62),vec3(1.,.62,.29),warm);
     col+=sunUV.z*visibility/9.*(halo*light+gold*vec3(.61,.29,.09)+teal*vec3(.13,.52,.56));
   }
   vec2 off=coord-.5;
   float radius=dot(off,off);
   if(look==1){
     col=mix(vec3(luma(col)),col,1.037);
     col=(col-.39)*1.055+.391;
     col+=vec3(.006,.009,.014)*(1.-smoothstep(.04,.46,luma(col)));
     col*=1.-.181*radius;
   }else if(look==2){
     float tone=smoothstep(.073,.84,luma(col));
     col=mix(vec3(luma(col)),col,.915);
     col=(col-.398)*1.12+.405;
     col+=mix(vec3(.002,.029,.049),vec3(.056,.017,-.033),tone);
     col*=1.-.368*radius;
   }
   vec3 top=max(vec3(0.),col-.826);
   col=min(col,vec3(.826))+.174*(1.-exp(-top/.174));
   gl_FragColor=vec4(col,1.);
 }
`
