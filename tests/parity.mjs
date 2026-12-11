import fs from 'node:fs';
const { FB } = await import('../webapp/js/core/kfb.js');
const { layoutItem, renderItem } = await import('../webapp/js/core/textfx.js');
const cases=[["¡Hola KIMBAO! ♥ ★","clasica",3,"scroll",5,4000],["Corazón de pixel ✿ con muchas palabras para ajustar líneas","bloque",2,"typewriter",4,3000],["Letra por letra ✦","mini",4,"letters",7,2000],["Parpadeo suave ☾","clasica",3,"blink",6,5000],["Alternancia 🎀","bloque",3,"alternate",3,3000],["Estático\nDos líneas ♪","clasica",2,"static",5,3000]];
const ts=[0,137,555,1234,2789,4321]; const cpp=new Uint16Array(fs.readFileSync('cpp_out.bin').buffer.slice(0));
let k=0, bad=0; const fb=new FB();
for(const [text,font,size,effect,speed,dur] of cases){ const L=layoutItem({text,fg:'#ffffff',bg:'#e8409c',font,size,effect,speed,dur}); console.log('total',L.total);
  for(const t of ts){ renderItem(fb,L,t); let diff=0; for(let i=0;i<fb.px.length;i++) if(fb.px[i]!==cpp[k*54400+i]) diff++; if(diff){bad++; console.log('DIFF',effect,t,diff);} k++; } }
console.log(bad? 'FALLO '+bad : 'PARIDAD OK: '+k+' fotogramas idénticos píxel a píxel');
