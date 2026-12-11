#include "textfx.h"
#include <cstdio>
int main(int argc,char**argv){
  static uint16_t px[320*170]; Canvas565 fb{px,320,170};
  struct C{const char* text; const char* font; int size; KEffect fx; int speed; int dur; } cases[]={
    {"¡Hola KIMBAO! ♥ ★",  "clasica",3,FX_SCROLL,5,4000},
    {"Corazón de pixel ✿ con muchas palabras para ajustar líneas","bloque",2,FX_TYPEWRITER,4,3000},
    {"Letra por letra ✦","mini",4,FX_LETTERS,7,2000},
    {"Parpadeo suave ☾","clasica",3,FX_BLINK,6,5000},
    {"Alternancia 🎀","bloque",3,FX_ALTERNATE,3,3000},
    {"Estático\nDos líneas ♪","clasica",2,FX_STATIC,5,3000}};
  uint32_t ts[]={0,137,555,1234,2789,4321};
  FILE* f=fopen("cpp_out.bin","wb");
  for(auto& c:cases){ TextItem it; it.text=c.text; it.fg=rgb565FromHex("#ffffff"); it.bg=rgb565FromHex("#e8409c"); it.font=fontIndex(c.font); it.size=c.size; it.effect=c.fx; it.speed=c.speed; it.dur=c.dur;
    TextLayout L; layoutItem(it,L); for(auto t:ts){ renderItem(fb,L,t); fwrite(px,2,320*170,f);} printf("total %u\n",L.total);}
  fclose(f);
}
