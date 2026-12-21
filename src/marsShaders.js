// Triplanar mineral relief, a refracted gate and an analytic dust column.
// Reuse the same procedural mineral atlas as the submerged hull.
export const martianLand=`
 uniform sampler2D orbits;
 uniform float lamp,denStep;
 uniform vec4 castCentre;
 vec3 ringWorld(vec2 uv,bool back){
   if(back)uv.x=-uv.x;
   float r=length(uv),a=atan(uv.y,uv.x),cl=t*.67;
   float arc=sin(7.*a-3.*cl+24.*r+1.8*sin(3.*a-6.*r+cl));
   float wave=sin(19.*r+4.*a-cl)+.59*sin(17.*a+60.*r+arc*3.+cl*4.);
   vec2 current=field(uv*.32+vec2(.027,-.045)*t);
   float band=r+.009*wave+.017*arc+.006*current.x;
   float rim=exp(-abs(1.-r)*29.)+1.9*exp(-abs(.925-band)*152.)+.58*exp(-abs(.866-band-.019*wave)*98.);
   float light=sin(6.*a+3.*cl+28.*r+.72*wave);
   float mist=exp(-abs(.88-r)*7.)*(.71+.34*arc+.21*wave+.29*light);
   vec2 p=uv+.003*vec2(wave,arc)+r*r*(vec2(.028*arc+.014*wave,.013*wave)+.009*current);
   vec2 parallax=normalize(cameraPosition-world).xy*vec2(back?-.155:.155,.155);
   p+=parallax*(1.-r*r);
   vec3 c=vec3(.012,.032,.089)+vec3(.118,.624,.85)*(rim+mist)+vec3(.79,.34,0)*rim;
   for(int j=0;j<2;j++){
      vec2 grid=(p+parallax*(.14+.3*float(j))+.017*vec2(cos(.11*t),sin(.08*t)))*(103.+float(j)*62.);
      float seed=fract(sin(dot(floor(grid),vec2(34.19,87.09)))*41352.);
      vec2 f=fract(grid)-.5;
      c+=step(.983,seed)*exp(-dot(f,f)*21.)*(.71+.29*sin(t*2.+seed*171.));
   }
   vec2 q=(p-vec2(.027,-.04))/.541;
   float r2=dot(q,q);
   vec3 limb=back?vec3(.22,.61,1.28):vec3(1.23,.67,.39);
   if(r2<1.){
      float z=sqrt(1.-r2);
      vec3 n=vec3(q,z);
      float h=dot(n,vec3(-.808,.479,.276));
      vec2 coord=vec2(fract(atan(n.x,n.z)*.159155+.368+t*.0041),.25+.5*float(back)-asin(n.y)*.158);
      vec3 land=texture2D(orbits,coord).rgb;
      float shine=back?pow(max(0.,dot(n,normalize(vec3(-.808,.479,1.276)))),64.)*.31:0.;
      c=land*(.041+1.324*sqrt(clamp(h+.039,0.,1.)))+shine+vec3(.016,.027,.06);
      c+=limb*pow(1.-z,2.)*(.23+.86*clamp(h+.37,0.,1.));
   }else c+=limb*exp(-(r2-1.)*26.)*(.22+.89*clamp(.48-.67*q.x+.58*q.y,0.,1.));
   return c;
 }
 vec3 hollowLight(vec3 p,vec3 n,vec3 col,int m){
    bool hot=cameraPosition.y>1300.;
    vec3 ray=cameraPosition-p;
    float d=length(ray);
    float cone=max(.0,normalize((viewMatrix*vec4(ray,0.)).xyz).z);
    vec2 ab=(abs(n.x)>abs(n.z)&&abs(n.y)<.67)?p.zy:(abs(n.y)>.67?p.xz:p.xy);
    vec4 chip=texture2D(patinaMap,ab*.251),fine=texture2D(patinaMap,ab*.811);
    float bands=sin(p.y*16.+p.z*1.28+1.4*sin(.47*p.x+p.y*2.2))*.09;
    float relief=(chip.a+fine.a-1.)*.74-chip.b*.42+bands;
    vec2 bump=(chip.rg+fine.rg-1.)*.55;
    vec3 face=normalize(n+vec3(bump.x,bump.y,-bump.x*.52));
    float direct=max(0.,dot(face,normalize(ray)));
    float beam=lamp*exp(-d*.094)*(.09*pow(cone,4.)+1.29*pow(cone,17.))*(.37+.85*direct);
    float wash=.5+.5*sin(-1.201*p.z-1.71);
    float fall=min(min(abs(-p.z-24.),abs(-p.z-58.)),abs(-p.z-91.));
    float warm=exp(-.25*fall*fall)*.25;
    float l=beam+.052+.024*n.y+.036*wash+.018*n.x+(p.z< -96.?.255:0.);
    float leak=.036*wash*clamp(abs(p.x)*.32,0.,1.)*clamp(1.4-.12*d,0.,1.);
    vec3 c=col*(1.+(m==25?1.14:.12)*relief)*(min(1.17,l)*vec3(1.,.957,.87)+warm*vec3(1.,.51,.22));
    c+=leak*(hot?vec3(.75,.24,.04):vec3(.041,.47,.57));
    if(m==27){
      vec3 ochre=texture2D(orbits,coords).rgb;
      float edge=smoothstep(.31,.509,max(abs(fract(coords.x*2.)-.5),abs(fract(coords.y*3.)-.5))+.038*relief);
      c=mix(ochre*vec3(1.,.915,.79)*(.79+.42*beam+.11*n.x+.35*relief),c,edge*.97);
    }
    if(m==25)c+=vec3(.17,.194,.23)*pow(direct,28.)*exp(-d*.17)*lamp;
    if(m==26)c+=vec3(.23,.28,.29)*pow(direct,19.)*exp(-d*.1);
    if(actorPos.w>.5&&m==25)c*=1.-.7*max(0.,1.-dot(p.xz-actorPos.xz,p.xz-actorPos.xz)/.64);
    return c;
 }
 vec4 stoneField(vec3 p,vec3 weights){
   return texture2D(patinaMap,p.zy)*weights.x+texture2D(patinaMap,p.xz)*weights.y+texture2D(patinaMap,p.xy)*weights.z;
 }
 vec3 regolith(vec3 p,vec3 f,vec3 col,int m){
   vec3 weights=pow(abs(f),vec3(6.));weights/=max(.0001,dot(weights,vec3(1.)));
   vec4 rock=stoneField(p*.15,weights),grit=stoneField(p*.811,weights);
   float g=1.+(rock.a-.5)*.39+(grit.a-.5)*.49-rock.b*.49;
   float scale=length(world-cameraPosition);
   vec2 gradient=rock.rg+grit.rg-1.;
   vec3 perturb=weights.x*vec3(0.,gradient.yx)+weights.y*vec3(gradient.x,0.,gradient.y)+weights.z*vec3(gradient,0.);
   vec3 norm=normalize(f+perturb*.41);
   float ton=1.,occ=1.;
   if(m==20){
     vec2 dd=p.xz-castCentre.xy-9.*sunDir.xz/sunDir.y-vec2(0.,5.4*denStep);
     vec2 pos=p.xz-p.y*sunDir.xz/sunDir.y;
     float k=(day==1?1.4:3.6)/256.;
     vec2 l=(pos-castCentre.xy)*k+.5;
     if(all(greaterThan(l,vec2(0.)))&&all(lessThan(l,vec2(1.))))occ*=1.-.61*texture2D(rainMap,l*vec2(.5,1.)).r;
     l=(pos-castCentre.zw)*k*5.+.5;
     if(all(greaterThan(l,vec2(0.)))&&all(lessThan(l,vec2(1.))))occ*=1.-.65*texture2D(rainMap,l*vec2(.5,1.)+vec2(.5,0.)).r;
     occ*=1.-.71*exp(-.14*dot(dd,dd));
     float dune=sin(p.x*1.31+.63*p.z+sin(p.z*.38));
     float ripple=sin(p.z*28.+p.x*10.+2.42*dune+2.41*sin(.41*p.x+.26*p.z));
     float scree=clamp(.56+.37*sin(p.x*.78+p.z*.27)+.29*sin(.51*p.z-.34*p.x),.0,1.);
     ton+=scree*.119*ripple*clamp(1.-scale*.041,0.,1.)-.129*(1.-scree);
     ton+=.042*sin(.34*p.z+.256*p.x+dune)+.042*sin(.074*(p.x-p.z));
     // Salt exposures in the troughs, darker lag deposits on windward faces.
     float bed=sin(.21*p.x+.32*p.z+1.5*rock.a)+.55*sin(.71*p.z-.17*p.x+grit.a);
     float basalt=clamp((.86-f.y)*2.75+.47*(1.-scree)+.22*bed,0.,1.);
     float salt=clamp(-.24*p.y-.29*bed-.18,0.,1.);
     col*=mix(vec3(1.08,.96,.84),vec3(.52,.70,.91),basalt);
     col=mix(col,vec3(.84,.687,.536),salt*.68);
     float fade=1.-smoothstep(5.,21.,scale);
     float scour=cos(28.*p.z+10.*p.x+2.42*dune+2.41*sin(.41*p.x+.26*p.z));
     norm=normalize(norm+vec3(.075,0.,.21)*scour*fade*scree);
     float tracks=abs(abs(p.x+2.34-.53*sin(.23*min(0.,p.z+1.3)))-1.07);
     if(p.z<-.35&&p.z> -20.)ton-=clamp((.19-tracks)*50.,.0,1.)*smoothstep(-20.,-18.,p.z)*(.124+.088*sin(p.z*39.+tracks*5.));
     if(f.y<.76)ton+=.103*(sin(p.y*12.+sin(p.z*.62+p.x*.15))+.58*sin(31.*p.y+.31*p.z))-.15;
     occ-=.73*texture2D(contact,p.xz/1088.+.5).r;
   }else if(m==21){
     ton+=.114*sin(26.*p.y+.85*p.x+.47*p.z)+.061*sin(7.*p.y+sin(.13*p.x));
   }else if(m==28){
     g=1.+1.33*(g-1.)+.061*sin(p.y*36.+4.*sin(5.*p.x+4.*p.z));
     ton=1.17;
   }else if(m!=19){g=1.+.11*(g-1.);norm=f;}
   vec2 uv=(p.xz-p.y*sunDir.xz/sunDir.y)/1088.+.5;
   float shadowed=0.;
   if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
     for(int i=0;i<4;i++){
       vec2 o=(vec2(i%2,i/2)-.5)/2048.;
       shadowed+=step(p.y+.113,texture2D(shade,uv+o).r)*.231;
     }
   }
   if(actorPos.w>.5)occ*=1.-.67*max(0.,1.-dot(p.xz-actorPos.xz,p.xz-actorPos.xz)/.42);
   float lambert=max(0.,dot(norm,sunDir))*(1.-shadowed);
   vec3 lum=vec3(1.,.953,1.093)*(.35+.115*f.y)*(indirect?1.:.66);
   lum+=lambert*(day==1?vec3(.92,.745,.604):vec3(.799));
   vec3 c=col*(g*ton*occ)*lum;
   if(m==28){
     float rim=pow(1.-clamp(dot(norm,normalize(cameraPosition-world)),0.,1.),4.)*.32;
     c+=vec3(1.,.7,.49)*(rim+pow(lambert,4.)*.11);
   }
   if(m==19||m==22)c+=vec3(.56,.45,.32)*pow(max(0.,dot(norm,normalize(sunDir+normalize(cameraPosition-world)))),46.)*(1.-shadowed);
   return day==2?c*vec3(.28,.47,.81):c;
 }
`
export const martianSky=`
 uniform float dust;
 vec3 basin(vec3 ray,float dist,vec3 surface,bool sky){
   float e=max(0.,ray.y),k=max(.0,1.-dot(ray,sunDir));
   float halo=exp(-k*(day==1?13.:38.));
   float disc=exp(-k*430.)*.41+exp(-k*3600.)*.75+1.-smoothstep(.000013,.000036,k);
   vec3 color=day==0?vec3(.933,.682,.502):day==1?vec3(.784,.494,.373):vec3(.164,.168,.223);
   if(sky){
     float veil=sin(ray.x*7.+ray.z*4.+ray.y*37.+t*.023)+.5*sin(ray.y*63.+ray.z*11.-t*.032);
     float l=.96*exp(-2.27*e)+.012*veil;
     color*=vec3(.42,.451,.59)+l*vec3(.63,.64,.56);
     if(day==2){
       float star=fract(sin(dot(floor(ray*873.),vec3(14.99,65.81,86.42)))*37124.);
       return color+step(.998,star)*clamp(e*5.,0.,1.)*.64+vec3(.31,.46,.61)*disc;
     }
     return color+disc+halo*(day==1?vec3(-.16,.24,.52):vec3(.03,.2,.302));
   }
   vec3 hit=cameraPosition+ray*dist-vec3(0.,512.,0.);
   float stream=sin(.42*hit.z+.063*hit.x+t*.33+sin(.15*hit.x+t*.17));
   float low=exp(-.38*abs(hit.y-.94));
   float gust=.72+.115*sin(7.*ray.x-4.*ray.z+ray.y*19.+t*.18)+low*(.62+.48*stream);
   color*=1.+low*.038*stream;
   return mix(color,surface,exp(-.0086*dist*dust*gust));
 }
`
