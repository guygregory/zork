// Diffuse room response at the entrance. Trace outwards from an ear-sized
// source and connect each hit back to that same position. This estimates
// the reflected energy of nearby events, without a direct pulse. Save two
// frequency bands. Actual pressure waveforms are built at device rate.
int echoes(const Tracer& trace, V listener, float low, float high){
 constexpr int bins=128, rays=12288;
 constexpr float speed=343.f;
 double energy[bins][2]={};
 for(int i=0;i<rays;i++){
  rng=(i+1)*494967293u;
  const V ear=listener+randomUnit()*.072f;
  V p=ear,d=sphere((i+.5f)*2/rays-1,i*2.39996323f);
  float length=0,mid=1,air=1;
  for(int j=0;j<90 && mid>1.e-5f;j++){
   RTCRayHit hit{};
   if(!trace.intersect(p,d,180,hit))break;
   const V n=trace.normal(hit,d);
   const float step=hit.ray.tfar;
   length+=step;
   if(length>speed*1.504f)break;
   p=p+d*step+n*.003f;
   // A perforated surface is typically a leafy branch. The material
   // pair for the rest of the room is a broad construction estimate.
   const bool soft=hit.hit.geomID!=0;
   mid*=(soft?.325f:low)*std::exp(-.00054f*step);
   air*=(soft?.118f:high)*std::exp(-.00629f*step);
   const V back=ear-p;
   const float r2=back.dot(back),r=std::sqrt(r2);
   const float t=(length+r)*(1000.f/speed);
   if(t>=1504)break;
   const float cosTheta=n.dot(back)/max(r,.001f);
   if(t>=4 && cosTheta>0 && r>.007f && trace.clear(p,back*(1/r),r-.003f)){
    // Cosine-weighted scattering, relative to a source one metre away.
    // The finite radius limits colouration in very tight spaces.
    const int b=t<96?int(t/2):t<352?48+int((t-96)/8):80+int((t-352)/24);
    const float weight=4*cosTheta/(rays*(r2+.36f));
    energy[b][0]+=weight*mid*std::exp(-.00054f*r);
    energy[b][1]+=weight*air*std::exp(-.00629f*r);
   }
   d=(randomUnit()+n).unit();
  }
 }
 // Three codes per dB, interleaved. Zero represents silence. Keep
 // the first 96 ms in 2 ms cells so a close reflection stays distinct.
 uint8_t stream[2*bins]={};
 int n=0;
 for(int i=0;i<bins;i++)for(int c=0;c<2;c++){
  const int k=2*i+c;
  if(energy[i][c]>1.e-9){
   stream[k]=uint8_t(std::clamp(std::lround(255+30*std::log10(energy[i][c])),0l,255l));
   if(stream[k])n=2*i+2;
  }
 }
 fwrite(stream,1,n,stdout);
 return 0;
}
