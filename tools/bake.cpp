// Diffuse transfer, projected lightmaps and specular probes. Metres, Y up,
// linear RGB. Embree accelerates visibility. Sampling and integration are
// local. See tools/extract.mjs for the input and src/lighting.ts for the atlas.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
using std::min;
using std::max;
constexpr float pi=3.14159265359f, tau=2*pi;
struct V {
 float x=0,y=0,z=0;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float n)const{return {x*n,y*n,z*n};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V &operator+=(V b){return *this=*this+b;}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V unit()const{return (*this)*(1.f/std::sqrt(dot(*this)+1e-24f));}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 float peak()const{return max(x,max(y,z));}
};
struct Vertex {V p; float u,v;};
struct Triangle {Vertex a,b,c; V tint; float paint;};
struct Paint {V color,emitted;float map,cutoff;};
struct Light {V p,power; float range;};
struct Header {float version; V extent,direction,sun,sky;float lightCount,bottom,materials,maps,width,triangles;};
struct Face {unsigned a,b,c;};
struct Pixel {uint8_t r=0,g=0,b=0,a=255;};
static_assert(sizeof(Triangle)==76 && sizeof(Paint)==32 && sizeof(Light)==28 && sizeof(Header)==76);
thread_local unsigned rng;
float random01(){
 rng^=rng<<13; rng^=rng>>17; rng^=rng<<5;
 return (rng>>8)*(1.f/16777216.f);
}
V sphere(float y,float a) {
 float r=std::sqrt(max(0.f,1-y*y));
 return {std::sin(a)*r,y,-std::cos(a)*r};
}
V randomUnit(){return sphere(2*random01()-1,tau*random01());}
struct Tracer {
 Header h;
 std::vector<Triangle> tris[2];
 std::vector<Light> lights;
 std::vector<Paint> paints;
 std::vector<Pixel> textures,glazing;
 V center;
 float radius=0;
 int resolution=0;
 int w;
 float linear[256];
 RTCDevice device=rtcNewDevice("threads=3");
 RTCScene scene=rtcNewScene(device);
 Tracer(){
  auto read=[](void* p,size_t size){if(size&&fread(p,1,size,stdin)!=size)std::abort();};
  read(&h,sizeof(h));
  if(h.version!=119.5f){fprintf(stderr,"Re-export scenes with tools/extract.mjs.\n");std::abort();}
  w=int(h.width);
  lights.resize(int(h.lightCount));
  paints.resize(int(h.materials));
  textures.resize(int(h.maps)*w*w);
  read(lights.data(),lights.size()*sizeof(Light));
  read(paints.data(),paints.size()*sizeof(Paint));
  read(textures.data(),textures.size()*sizeof(Pixel));
  for(int i=0;i<256;i++){
   float u=i/255.f;
   linear[i]=u<=.04045f?u/12.92f:std::pow((u+.055f)/1.055f,2.4f);
  }
  Triangle buffer[4096];
  for(int left=int(h.triangles);left>0;left-=4096){
   int n=min(left,4096);
   read(buffer,n*sizeof(Triangle));
   for(int j=0;j<n;j++){
    auto& t=buffer[j];
    const auto& m=paints.at(int(t.paint));
    tris[m.map>=0 && m.cutoff>0].push_back(t);
   }
  }
  // Only scenes with coloured glazing have this optional trailer. It
  // carries the exact sRGB art used for the window in the browser.
  float aperture[5];
  size_t bytes=fread(aperture,1,sizeof(aperture),stdin);
  if(bytes){
   if(bytes!=sizeof(aperture)||aperture[3]<=0||!(aperture[4]>=1&&aperture[4]<=2048))std::abort();
   center={aperture[0],aperture[1],aperture[2]};
   radius=aperture[3];
   resolution=int(aperture[4]);
   glazing.resize(resolution*resolution);
   read(glazing.data(),glazing.size()*sizeof(Pixel));
  }
  if(tris[0].empty())std::abort();
  for(unsigned id=0;id<2;id++){
   const auto& parts=tris[id];
   if(!parts.size())continue;
   RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
   auto *p=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),parts.size()*3);
   auto *f=(Face*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(Face),parts.size());
   for(unsigned i=0;i<parts.size();i++){
    const auto& t=parts[i];
    p[3*i]=t.a.p;p[3*i+1]=t.b.p;p[3*i+2]=t.c.p;
    f[i]={i*3,i*3+1,i*3+2};
   }
   if(id){
    rtcSetGeometryUserData(g,this);
    rtcSetGeometryIntersectFilterFunction(g,mask);
    rtcSetGeometryOccludedFilterFunction(g,mask);
   }
   rtcCommitGeometry(g);rtcAttachGeometryByID(scene,g,id);rtcReleaseGeometry(g);
  }
  rtcCommitScene(scene);
 }
 ~Tracer(){rtcReleaseScene(scene);rtcReleaseDevice(device);}
 Pixel sample(const Triangle& t,float u,float v,int map)const {
  float a=1-u-v;
  auto wrap=[&](float f){return min(w-1,int((f-std::floor(f))*w));};
  int x=wrap(a*t.a.u+u*t.b.u+v*t.c.u);
  int y=wrap(a*t.a.v+u*t.b.v+v*t.c.v);
  return textures[(map*w+y)*w+x];
 }
 // Alpha-tested branches must perforate both sky and direct visibility.
 // Keep the overwhelmingly common opaque path out of the callback entirely.
 static void mask(const RTCFilterFunctionNArguments* a){
  auto& trace=*static_cast<const Tracer*>(a->geometryUserPtr);
  for(unsigned i=0;i<a->N;i++)if(a->valid[i]){
   auto& t=trace.tris[1][RTCHitN_primID(a->hit,a->N,i)];
   auto& m=trace.paints[int(t.paint)];
   const float u=RTCHitN_u(a->hit,a->N,i),v=RTCHitN_v(a->hit,a->N,i);
   if(trace.sample(t,u,v,int(m.map)).a<255*m.cutoff)a->valid[i]=0;
  }
 }
 RTCRay ray(V p,V d,float distance=180)const{
  RTCRay r{};
  r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;r.tnear=.002f;
  r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tfar=distance;r.mask=~0u;
  return r;
 }
 bool clear(V p,V d,float distance=180)const{
  RTCRay r=ray(p,d,distance);
  rtcOccluded1(scene,&r);return r.tfar>0;
 }
 bool intersect(V p,V d,float dist,RTCRayHit& hit)const{
  hit.ray=ray(p,d,dist);hit.hit.geomID=RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene,&hit);
  return hit.hit.geomID!=RTC_INVALID_GEOMETRY_ID;
 }
 static V normal(const RTCRayHit& hit,V d){
  V n=V{hit.hit.Ng_x,hit.hit.Ng_y,hit.hit.Ng_z}.unit();
  return n.dot(d)>0?n*(-1):n;
 }
 V transmit(V p,V d)const{
  if(!resolution||d.y<=.00001f||p.y>center.y)return {1,1,1};
  V pt=(p+d*((center.y-p.y)/d.y)-center)*(1.f/radius);
  if(pt.x*pt.x+pt.z*pt.z>1)return {1,1,1};
  int i=min(resolution-1,int((.5f+.5f*pt.x)*resolution));
  int j=min(resolution-1,int((.5f+.5f*pt.z)*resolution));
  const auto& c=glazing[j*resolution+i];
  return {linear[c.r],linear[c.g],linear[c.b]};
 }
 // Trace a first segment with the same apertures, leaf masks and glazing
 // as the longer paths. An escaping ray measures the direct sky term.
 // The hit distance measures accessibility to light in a 2.1 m neighbourhood.
 V skylight(V p,V d,float &access)const{
  RTCRayHit hit{};
  if(!intersect(p,d,180,hit)){
   access=1;
   return h.sky*(.26f+.74f*max(0.f,d.y))*transmit(p,d);
  }
  const float t=min(1.f,hit.ray.tfar/2.1f);
  access=t*(2.f-t);
  return {};
 }
 // Cosine-weighted Lambert scattering cancels the cosine & pi in the PDF.
 // Only the first connection to a source from the receiving surface is
 // omitted. The browser calculates that with its current shadow and BRDF.
 V radiance(V p,V d)const{
  V result{},weight{1,1,1};
  for(int i=0;i<5;i++){
   RTCRayHit hit{};
   if(!intersect(p,d,180,hit)){
    result+=weight*h.sky*(.26f+.74f*max(0.f,d.y))*transmit(p,d);break;
   }
   const Triangle& tri=tris[hit.hit.geomID][hit.hit.primID];
   const auto& paint=paints[int(tri.paint)];
   V c=tri.tint;
   if(paint.map>=0){
    Pixel px=sample(tri,hit.hit.u,hit.hit.v,int(paint.map));
    c=c*V{linear[px.r],linear[px.g],linear[px.b]};
   }
   V n=normal(hit,d);
   p=p+d*hit.ray.tfar+n*.003f;
   result+=weight*paint.emitted*c;
   V albedo=paint.color*c;
   if(albedo.peak()>.865f)albedo=albedo*(.865f/albedo.peak());
   weight=weight*albedo;
   if(weight.peak()<.003f)break;
   V light{};
   const float incidence=n.dot(h.direction);
   if(incidence>0&&h.sun.peak()>.01f&&clear(p,h.direction))light+=h.sun*incidence*transmit(p,h.direction);
   for(auto& l:lights){
    const V to=l.p-p+randomUnit()*.073f;
    const float r2=to.dot(to);
    if(r2>l.range*l.range||to.dot(n)<=0)continue;
    float len=std::sqrt(r2);
    if(!clear(p,to*(1.f/len),len-.07f))continue;
    float fade=r2/(l.range*l.range);
    fade=1-fade*fade;
    light+=l.power*(to.dot(n)/len*fade*fade/(.12f+r2));
   }
   result+=weight*light*(1/pi);
   d=(randomUnit()+n).unit();
  }
  return result;
 }
};

// Each wall is a depth-keyed orthographic lightmap. The shader checks the
// distance before applying it. A moving lift or a door in front of the wall
// still gets its own probe light. No runtime mesh IDs or secondary UVs.
constexpr int N=28, K=16, W=N*6, P=N*K, L=P+W+W/2, Wall=112, H=L+4*Wall+W*2+4;
Pixel pixels[H][W];
void store(int x,int y,V color,float white=6,float alpha=1){
 auto channel=[&](float c){return uint8_t(255*std::sqrt(min(1.f,max(0.f,c/white)))+.5f);};
 pixels[y][x]={channel(color.x),channel(color.y),channel(color.z),uint8_t(255*min(1.f,alpha)+.5f)};
}

struct Receiver {
 V normal,energy;
 float access;
 float depth=0;
};
Receiver receivers[W][W];
// Leave a nonzero alpha even in deep contact so WebP keeps all colour
// channels. Keep the depth of each receiver in the main atlas.
float visibilityCode(float x){return .125f+.875f*min(1.f,max(0.f,x));}
void project(const Tracer& trace,int face,int samples,bool skyOnly){
 const V box=trace.h.extent;
 const float bottom=trace.h.bottom;
 const int rows=face<4?Wall:W;
 const int offset=face<4?L+face*Wall:L+4*Wall+(face-4)*W;
 constexpr V directions[]={{-1,0,0},{1,0,0},{0,0,-1},{0,0,1},{0,1,0},{0,-1,0}};
 const V d=directions[face];
 const float eye=1.71f;
 const float limit=face<2?box.x:face<4?box.z:face==4?box.y+bottom-eye:eye-bottom;
 if(limit<=0)return;
 #pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<rows;j++)for(int i=0;i<W;i++){
  rng=(2654435761u+31*face)*(1+j*W+i);
  auto& receiver=receivers[j][i];
  receiver={};
  float u=(i+.5f)/W*2-1,v=(j+.5f)/rows,y=v*box.y+bottom;
  V p=face<2?V{0,y,box.z*u}:face<4?V{box.x*u,y,0}:V{box.x*u,eye,box.z*(v*2-1)};
  RTCRayHit hit{};
  if(!trace.intersect(p,d,limit,hit))continue;
  const V n=Tracer::normal(hit,d);
  if(n.dot(d)>-.486f)continue;
  const float distance=hit.ray.tfar;
  p=p+d*distance+n*.0061f;
  // The high density ground receiver already covers flat paving.
  if(face==5&&std::abs(p.y)<.035f&&n.y>.947f)continue;
  const V t=(std::abs(n.y)<.96f?n.cross({0,1,0}):n.cross({1,0,0})).unit(),b=t.cross(n);
  V sum{};
  float shift=tau*random01();
  for(int k=0;k<samples;k++){
   const V hemi=sphere(std::sqrt((k+.5f)/samples),k*2.39996323f+shift);
   const V dir=t*hemi.x+n*hemi.y+b*hemi.z;
   if(skyOnly){
    float access;
    sum+=trace.skylight(p,dir,access);
    receiver.access+=access;
   }else sum+=trace.radiance(p,dir);
  }
  receiver.access/=samples;
  receiver.normal=n;
  receiver.energy=sum*(pi/samples);
  receiver.depth=distance;
 }
 // Denoise only on continuous parts of the same receiver. Never blur
 // through a window reveal or across a shelf into its contents.
 for(int j=0;j<rows;j++)for(int i=0;i<W;i++){
  const auto& a=receivers[j][i];
  if(!a.depth){store(i,offset+j,{},6,skyOnly?1.f:.04f);continue;}
  V sum=a.energy;
  float norm=1,access=a.access;
  for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){
   if((!dz&&!dx)||i+dx<0||i+dx>=W||j+dz<0||j+dz>=rows)continue;
   auto& b=receivers[j+dz][i+dx];
   if(!b.depth||a.normal.dot(b.normal)<.91f||std::abs(b.depth-a.depth)>.082f)continue;
   V delta=b.energy-a.energy;
   float w=.424f/(dx*dx+dz*dz+.84f*delta.dot(delta));
   sum+=b.energy*w;
   access+=b.access*w;
   norm+=w;
  }
  store(i,offset+j,sum*(1/norm),6,skyOnly?visibilityCode(access/norm):.22f+.78f*a.depth/limit);
 }
}

#include "visibility.h"
#include "gloss.h"
#include "echoes.h"

int main(int argc,char**argv){
 const Tracer trace;
 if(argc==7&&!std::strcmp(argv[1],"--echoes")){
  const V ear={strtof(argv[2],nullptr),strtof(argv[3],nullptr),strtof(argv[4],nullptr)};
  return echoes(trace,ear,strtof(argv[5],nullptr),strtof(argv[6],nullptr));
 }
 if(argc>1&&!std::strcmp(argv[1],"--lamps"))return visibility(trace);
 if(argc>1&&!std::strcmp(argv[1],"--gloss"))return gloss(trace,argc>2?max(4,atoi(argv[2])):64);
 const auto box=trace.h.extent;
 const bool skyOnly=argc>1&&!std::strcmp(argv[1],"--sky");
 const int samples=skyOnly?(argc>2?max(8,atoi(argv[2])):768):(argc>1?max(8,atoi(argv[1])):1536);
 constexpr V axes[6]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};
 // Stratify the sphere with a per-probe azimuth rotation. The six hemispheres
 // share rays. Each is convolved with a different clamped cosine.
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<P;j++)for(int i=0;i<N;i++){
  rng=1597334677u*(1+j*N+i);
  V p={box.x*((i+.5f)/N*2-1),trace.h.bottom+box.y*(j/N+.5f)/K,box.z*((j%N+.5f)/N*2-1)};
  float shift=tau*random01();
  V sum[6]={};
  float visibility[6]={};
  for(int k=0;k<samples;k++){
   V dir=sphere((k+.5f)*2.f/samples-1,k*2.39996323f+shift);
   float access=0;
   const auto light=skyOnly?trace.skylight(p,dir,access):trace.radiance(p,dir);
   for(int n=0;n<6;n++){
    const float w=max(0.f,axes[n].dot(dir));
    sum[n]+=light*w;
    if(skyOnly)visibility[n]+=access*w;
   }
  }
  for(int n=0;n<6;n++)store(n*N+i,j,sum[n]*(4*pi/samples),6,skyOnly?visibilityCode(visibility[n]*4.f/samples):1.f);
 }
 // Extra, higher-density upward receiver plane for contacts on the floor.
 const int floorSamples=max(6,samples/2);
 #pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<W;j++)for(int i=0;i<W;i++){
  rng=3812015801u*(1+j*W+i);
  V sum{};
  float access=0;
  float shift=tau*random01();
  for(int k=0;k<floorSamples;k++){
   const float x=(i+random01())/W,z=(j+random01())/W;
   V p={box.x*(x*2-1),.029f,box.z*(z*2-1)};
   const auto dir=sphere(std::sqrt((k+.5f)/floorSamples),k*2.39996323f+shift);
   if(skyOnly){
    float value;
    sum+=trace.skylight(p,dir,value);
    access+=value;
   }else sum+=trace.radiance(p,dir);
  }
  store(i,P+j,sum*(pi/floorSamples),6,skyOnly?visibilityCode(access/floorSamples):1.f);
 }
 // A box-projected local radiance panorama for brass, stone and wet surfaces.
 const int rayCount=max(4,samples/8);
 if(!skyOnly){
 #pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<W/2;j++)for(int i=0;i<W;i++){
  rng=2654435761u*(1+j*W+i);
  V sum{};
  for(int k=0;k<rayCount;k++){
   const V dir=sphere(std::sin(((j+random01())*2.f/W-.5f)*pi),((i+random01())/W-.5f)*tau);
   sum+=trace.radiance({0,1.81f,.97f},dir);
  }
  store(i,P+W+j,sum*(1.f/rayCount),8);
 }
 }
 for(int f=0;f<6;f++)project(trace,f,max(6,samples/2),skyOnly);
 // The projection maps are the only planes that can have partial alpha.
 // Protect the six ambient faces, floor and reflecting environment against
 // a stray write from a sparse surface (windows and empty sky in particular).
 if(!skyOnly)for(int j=0;j<L;j++)for(int i=0;i<W;i++){
  if(pixels[j][i].a!=255){
   fprintf(stderr,"Depth data leaked into irradiance at %d, %d.\n",i,j);
   return EXIT_FAILURE;
  }
 }
 printf("P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",W,H);
 fwrite(pixels,1,sizeof(pixels),stdout);
}
