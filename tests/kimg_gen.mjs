import fs from 'node:fs';
const { encodeKIMG, crc32 } = await import('../webapp/js/core/krle.js');
let seed=42; const rnd=()=> (seed=(seed*1103515245+12345)&0x7fffffff);
const out=[]; for(let c=0;c<20;c++){ const px=new Uint16Array(54400); let v=0;
  for(let i=0;i<px.length;i++){ if(rnd()%(c%4===0?2:30)===0) v=rnd()&0xffff; px[i]=v; }
  const k=encodeKIMG(px,320,170); fs.writeFileSync(`k${c}.kimg`,k); fs.writeFileSync(`k${c}.raw`,Buffer.from(px.buffer)); out.push(crc32(k)); }
fs.writeFileSync('crcs.txt', out.join('\n')); console.log('generados 20, tamaños ok');
