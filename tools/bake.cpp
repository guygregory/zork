// Diffuse path tracer for the room shell templates, metres, Y up.
// Outputs a six-face irradiance atlas. Only the stationary lighting is baked.
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstdint>
#include <random>
#include <vector>
struct V {
 double x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(double n)const{return {x*n,y*n,z*n};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 double dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V unit()const{return (*this)*(1/sqrt(dot(*this)+1e-20));}
};
struct Box {V lo,hi,color;};
struct Hit {double t=1e6;V n{},albedo{};};
struct Light {V pos,power;};
std::vector<Box> boxes;
std::vector<Light> sources;
Hit intersect(V p,V d){
 Hit best;
 for(auto &b:boxes){
  const auto a=b.lo-p,c=b.hi-p;
  double t0=-1,t1=best.t;V n{};
  auto axis=[&](double x,double y,double v,V normal){
   if(fabs(v)<1e-10) return x<=0 && y>=0;
   x/=v;y/=v;
   if(x>y)std::swap(x,y);
   if(x>t0){n=normal*(v<0?1:-1);t0=x;}
   t1=std::min(t1,y);
   return t1>=t0;
  };
  if(axis(a.x,c.x,d.x,{1,0,0})&&axis(a.z,c.z,d.z,{0,0,1})&&axis(a.y,c.y,d.y,{0,1,0})&&t0>.0001&&t0<best.t)
   best={t0,n,b.color};
 }
 return best;
}
thread_local std::minstd_rand gen;
double rnd(){return double(gen())/gen.max();}
V gather(V p,V n,int depth){
 V L{};
 for(auto &s:sources){
  V to=s.pos+V{rnd()-.5,rnd()-.5,rnd()-.5}*.55-p;
  double cosN=n.dot(to.unit());
  if(cosN>0&&intersect(p,to).t>=1)L=L+s.power*(cosN/(1+to.dot(to)));
 }
 if(depth>0){
  const double u=rnd()*2-1,v=rnd()*6.283185,r=sqrt(1-u*u);
  const auto dir=(n+V{cos(v)*r,u,sin(v)*r}).unit();
  auto hit=intersect(p,dir);
  if(hit.t<1e4)L=L+hit.albedo*gather(p+dir*hit.t+hit.n*.002,hit.n,depth-1);
 }
 return L;
}
int main(int argc,char**argv){
 int mode=argc>1?atoi(argv[1]):0;
 V wall=mode==0?V{.51,.36,.22}:V{.38,.39,.42};
 V brown={.42,.27,.13};
 boxes={{{-7,-1,-7},{7,0,7},brown},{{-7,4.4,-7},{7,5,7},wall},
 {{-7,0,-7},{7,5,-5.75},wall},{{-7,0,5.75},{7,5,7},wall},
 {{-7,0,-7},{-5.75,5,7},wall},{{5.75,0,-7},{7,5,7},wall}};
 if(mode==0){
  for(int i=-5;i<6;i+=2)boxes.push_back({{i-.12,4.12,-6},{i+.12,4.42,6},brown});
  sources={{{0,2.3,-5.25},{92,79,52}},{{-4.9,3.5,1},{52,31,16}}};
 }else if(mode==1){
  sources={{{-4.3,2,-3.8},{22,38,65}},{{4.5,3,1},{31,20,9}}};
 }else{
  for(int x:{-4,4})for(int z:{-4,4})boxes.push_back({{x-.39,0,z-.39},{x+.39,4.4,z+.39},wall});
  sources={{{-3.35,2,-3.5},{90,30,8}},{{3.35,2,-3.5},{90,30,8}},{{0,4,3},{28,38,53}}};
 }
 constexpr int W=64,H=W*6,N=128;
 unsigned char data[H][W][3];
 #pragma omp parallel for schedule(dynamic)
 for(int j=0;j<H;j++) for(int i=0;i<W;i++){
  gen.seed(1+j*W+i);
  double x=11.48*((i+.5)/W-.5),z=11.48*((j%W+.5)/W-.5),y=4.38*(j%W+.5)/W+.01;
  V p[]={{x,.01,z},{x,4.39,z},{x,y,-5.74},{x,y,5.74},{-5.74,y,x},{5.74,y,x}};
  V n[]={{0,1,0},{0,-1,0},{0,0,1},{0,0,-1},{1,0,0},{-1,0,0}};
  V L{};
  for(int k=0;k<N;k++)L=L+gather(p[j/W],n[j/W],3);
  auto encode=[](double a){return (unsigned char)std::min(255.,sqrt(a/(N*12))*255.);};
  data[j][i][0]=encode(L.x);data[j][i][1]=encode(L.y);data[j][i][2]=encode(L.z);
 }
 printf("P6\n%d %d\n255\n",W,H);fwrite(data,1,sizeof(data),stdout);
}
