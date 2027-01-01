// Compact omnidirectional depth maps for point lights fixed to the scenery.
// Four lights share each RGBA square. Fold a sphere into an octahedron for a
// seamless view across the six axes, with no empty corners or cubemap arrays.
static V unfold(float x,float y){
 float z=1.f-std::abs(x)-std::abs(y);
 if(z<0.f){
  float a=std::copysign(1.f-std::abs(y),x);
  y=std::copysign(1.f-std::abs(x),y);
  x=a;
 }
 return V{x,y,z}.unit();
}

static int visibility(const Tracer& trace){
 constexpr int size=192;
 int layers=int(trace.lights.size()+3)/4;
 if(!layers)return EXIT_SUCCESS;
 std::vector<uint8_t> pixels(size*size*4*layers,255);
 int index=0;
 for(const auto& l:trace.lights){
  int covered=0;
  #pragma omp parallel for schedule(static) reduction(+:covered)
  for(int y=0;y<size;y++){
   for(int x=0;x<size;x++){
    // Exclude the filament, its bulb or candle and the immediate source
    // fixture. Only the surrounding architecture should occlude the light.
    float near=min(.24f,l.range*.076f);
    float distance=l.range;
    for(const auto d:{unfold((2*x+.56f)/size-1,(2*y+.73f)/size-1),
                      unfold((2*x+1.27f)/size-1,(2*y+.56f)/size-1),
                      unfold((2*x+1.44f)/size-1,(2*y+1.27f)/size-1),
                      unfold((2*x+.73f)/size-1,(2*y+1.44f)/size-1)}){
     RTCRayHit hit{};
     if(trace.intersect(l.p+d*near,d,l.range-near,hit))distance=min(distance,hit.ray.tfar+near);
    }
    if(distance<.4f*l.range)covered++;
    auto value=std::sqrt(distance/l.range)*255+.5f;
    pixels[((index/4*size+y)*size+x)*4+(index%4)]=uint8_t(max(1,min(255,int(value))));
   }
  }
  if(covered>size*size*.965f)
   fprintf(stderr,"Check occlusion at lamp %d (%.2f, %.2f, %.2f): %.1f%% near.\n",index,l.p.x,l.p.y,l.p.z,covered*100.f/(size*size));
  index++;
 }
 printf("P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",size,size*layers);
 return fwrite(pixels.data(),1,pixels.size(),stdout)==pixels.size()?EXIT_SUCCESS:EXIT_FAILURE;
}
