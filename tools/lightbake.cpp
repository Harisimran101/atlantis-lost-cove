// Offline, single-bounce diffuse light transport. The three probe grids share
// ray intersections but use different sun directions. Units are metres.
// node --input-type=module -e "import {getWorld} from './src/world.js'; process.stdout.write(Buffer.from(getWorld().vertices.buffer))" | /tmp/bake > public/irradiance.bin
// Compile with g++ -O3 -std=c++17 tools/lightbake.cpp -o /tmp/bake
#include <cstdio>
#include <cmath>
#include <algorithm>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V a) const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a) const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(float k) const{return {x*k,y*k,z*k};}
 V operator*(V v) const{return {x*v.x,y*v.y,z*v.z};}
 float dot(V v)const{return x*v.x+y*v.y+z*v.z;}
 float len()const{return sqrt(dot(*this));}
 V cross(V a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
};
struct Vert{V pos;float u,v;V col;float id;};
const V origin={-60,-12,-68};
constexpr int nx=120,nz=120,ny=32,ss=3,X=nx*ss,Z=nz*ss,Y=ny*ss;
constexpr float unit=1.f/ss;
struct Cell{V albedo,normal;float flux[3];};
static Cell grid[X*Y*Z];
static unsigned char data[3][nx*ny*nz][4];
int index(V p){
 int x=floor(p.x),y=floor(p.y),z=floor(p.z);
 return x<0||y<0||z<0||x>=X||z>=Z||y>=Y?-1:(y*Z+z)*X+x;
}
const V colors[]={{.81,.685,.47},{.53,.5,.414},{.16,.155,.141},{.07,.21,.066},{.14,.3,.057},{.18,.36,.067},{.44,.42,.376},{.24,.32,.163},{.24,.28,.15},{.58,.362,.122},{.088,.296,.288}};
void voxelize(Vert a,Vert b,Vert c){
 V p=(a.pos-origin)*(1/unit),u=(b.pos-a.pos)*(1/unit),v=(c.pos-a.pos)*(1/unit);
 V n=u.cross(v);
 if(n.len()<.004f||u.len()>430||v.len()>430)return;
 n=n*(1/n.len());
 int id=int(a.id);
 if(id<0||id>10)return;
 if(!id&&n.y<0)n=n*(-1);
 int steps=ceil(1.75f*max({u.len(),v.len(),(u-v).len()}));
 for(int j=0;j<=steps;j++)for(int k=0;k<=steps-j;k++){
   int i=index(p+u*(float(j)/steps)+v*(float(k)/steps));
   if(i<0)continue;
   if(id==4||id==5){ // porous leaf clusters
     if((unsigned(i)*2654435769u)>>31)continue;
   }
   grid[i]={colors[id]*a.col,n,{0,0,0}};
 }
}
int trace(V p,V d,float &r,float stop){
 for(r=2.6f;r<stop;r+=.81f){
   int at=index(p+d*r);
   if(at<0)return -1;
   if(grid[at].albedo.y>0)return at;
 }
 return -1;
}
int main(){
 Vert f[3];
 while(fread(f,sizeof(Vert),3,stdin)==3)voxelize(f[0],f[1],f[2]);
 V sun[]={{-.116,.362,-1},{-.027,.142,-1},{-.062,.334,-1}};
 for(V &s:sun)s=s*(1/s.len());
 for(int i=0;i<X*Y*Z;i++){
   auto &cell=grid[i];if(cell.albedo.y==0)continue;
   V p={i%X+.5f,i/(X*Z)+.5f,(i/X)%Z+.5f};
   float depth=max(0.f,-(p.y*unit+origin.y));
   for(int j=0;j<3;j++){
     float r;
     // Bend the incident beam toward vertical under water.
     V d=sun[j];
     if(depth>0){d=d*.75f;d.y=sqrt(1-d.x*d.x-d.z*d.z);}
     bool lit=trace(p,d,r,122)<0;
     cell.flux[j]=.17f+(lit?1.5f*abs(cell.normal.dot(d))*exp(-.057f*depth):0);
   }
   if(depth>0)cell.albedo=cell.albedo*V{exp(-.19f*depth),exp(-.054f*depth),exp(-.038f*depth)};
 }
 constexpr int samples=84;
 V dir[samples];
 for(int i=0;i<samples;i++){
   float y=(i+.5f)*2/samples-1,r=sqrt(1-y*y),phi=i*2.3999632f;
   dir[i]={r*cos(phi),y,r*sin(phi)};
 }
 for(int i=0;i<nx*ny*nz;i++){
   V p={(i%nx+.5f)*ss,(i/(nx*nz)+.5f)*ss,((i/nx)%nz+.5f)*ss};
   float occlusion=0;V bounced[3]={};
   for(V d:dir){
     float r;int k=trace(p,d,r,56);
     if(k<0)continue;
     Cell &hit=grid[k];
     float meters=r*unit;
     float weight=1/(1+.046f*meters*meters);
     float depth=max(0.f,-(origin.y+unit*(p.y+r*d.y)));
     V color=hit.albedo*(weight/samples);
     if(depth>0)color=color*V{exp(-.17f*min(depth,meters)),exp(-.046f*meters),exp(-.035f*meters)};
     for(int j=0;j<3;j++)bounced[j]=bounced[j]+color*hit.flux[j];
     occlusion+=weight*(d.y+.999f)/samples;
   }
   for(int j=0;j<3;j++){
     auto &out=data[j][i];
     auto byte=[](float v){return (unsigned char)clamp(int(v*255+.5f),0,255);};
     out[0]=byte(bounced[j].x*3);out[1]=byte(bounced[j].y*3);out[2]=byte(bounced[j].z*3);out[3]=byte(occlusion);
   }
 }
 fwrite(data,sizeof data,1,stdout);
}
