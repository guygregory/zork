// Alternate views of the same stationary room for highlights on stone,
// metal and glass. Depth in alpha identifies the first reflecting surface.
// Keep the octahedral map plus a folded border aligned to the first four
// mip levels. This avoids interpolation with the next view along the seams.
static int gloss(const Tracer& trace,int samples){
 constexpr int side=64, pad=8, cell=side+2*pad, width=cell*5;
 constexpr float pitch=2.28f, height=1.714f;
 std::vector<Pixel> image(width*width);
 const float limit=16.f;
 auto channel=[](float v){return uint8_t(255*std::sqrt(min(1.f,max(0.f,v/12.f)))+.5f);};
 #pragma omp parallel for schedule(dynamic,1)
 for(int row=0;row<side*25;row++){
  const int tile=row/side,j=row%side;
  V p={pitch*(tile%5-2),height,pitch*(tile/5-2)};
  int base=tile/5*width*cell+tile%5*cell;
  for(int i=0;i<side;i++){
   rng=0x632be5abu*unsigned(1+row*side+i);
   V sum{};
   float closest=0;
   // Stratify the pixel footprint. Average square-root depth gives a
   // bias toward the nearer surface at thin door jambs and window bars.
   float shift=random01();
   for(int n=0;n<samples;n++){
    float t=shift+.618033989f*n;
    V d=unfold((2.f/side)*(i+(n+random01())/samples)-1,(2.f/side)*(j+t-std::floor(t))-1);
    sum+=trace.radiance(p,d);
    if(n<12){
     RTCRayHit hit{};
     float distance=trace.intersect(p,d,limit,hit)?hit.ray.tfar:limit;
     closest+=std::sqrt(distance/limit);
    }
   }
   sum=sum*(1.f/samples);
   auto depth=uint8_t(min(255.f,24.5f+231*closest/min(samples,12)));
   image[base+width*(j+pad)+i+pad]={channel(sum.x),channel(sum.y),channel(sum.z),depth};
  }
 }
 for(int y=0;y<width;y++)for(int x=0;x<width;x++){
  int i=x%cell-pad,j=y%cell-pad;
  if(i>=0&&j>=0&&i<side&&j<side)continue;
  if(i<0||i>=side){
   i=(i<0?0:side*2)-1-i;
   j=side-1-j;
  }
  if(j<0||j>=side){
   j=(j<0?0:side*2)-1-j;
   i=side-1-i;
  }
  image[y*width+x]=image[(y/cell*cell+j+pad)*width+(x/cell*cell+i+pad)];
 }
 printf("P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",width,width);
 return fwrite(image.data(),1,image.size()*sizeof(Pixel),stdout)==image.size()*sizeof(Pixel)?EXIT_SUCCESS:EXIT_FAILURE;
}
