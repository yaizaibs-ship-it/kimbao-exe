#include "krle.h"
#include <cstdio>
#include <vector>
#include <cstring>
int main(){ FILE* cf=fopen("crcs.txt","r"); int bad=0;
 for(int c=0;c<20;c++){ char n[32]; sprintf(n,"k%d.kimg",c); FILE* f=fopen(n,"rb"); std::vector<uint8_t> b(400000); size_t len=fread(b.data(),1,b.size(),f); fclose(f);
  sprintf(n,"k%d.raw",c); f=fopen(n,"rb"); std::vector<uint16_t> raw(54400); fread(raw.data(),2,54400,f); fclose(f);
  std::vector<uint16_t> px(54400); bool ok=kimg_decode(b.data(),len,px.data(),54400); unsigned long exp; fscanf(cf,"%lu",&exp);
  if(!ok||memcmp(px.data(),raw.data(),54400*2)||kb_crc32(b.data(),len)!=exp){bad++;printf("fallo %d\n",c);}
  // corrupción: truncado debe detectarse
  if(kimg_decode(b.data(),len/2,px.data(),54400)) {bad++; printf("truncado no detectado %d\n",c);} }
 printf(bad?"FALLO\n":"KIMG+CRC32 OK (20 imágenes, decodificación C == JS, truncado detectado)\n"); }
