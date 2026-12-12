// Cámara local. No guardar en disco, un solo envío BLE en curso.
export function camera(el, link, demo=()=>false) {
  el.innerHTML = `<div class="cam">
    <video muted playsinline hidden></video>
    <canvas width="320" height="170" aria-label="Vista de la cámara"></canvas>
    <div role="status">Abre la cámara para ver el encuadre.</div>
    <div class="camkeys"><button>Abrir cámara</button><button>Girar cámara</button>
    <button>Congelar</button><button>Proyectar</button></div>
    <div class="camopts"><label><input type="checkbox"> Espejo</label>
    <label><input type="checkbox"> Pixel art</label></div>
    <button>Detener y cerrar cámara</button></div>`;
  const [open,flip,freeze,send,stop]=el.querySelectorAll('button');
  const [mirror,pixel]=el.querySelectorAll('input');
  const v=el.querySelector('video'), c=el.querySelector('canvas'), ctx=c.getContext('2d');
  const sm=document.createElement('canvas'), sc=sm.getContext('2d',{willReadFrequently:true});
  const say=t=>el.querySelector('[role=status]').textContent=t;
  let front=true, live=false, frozen=false, request=0, generation=0, raf, timer, level=1, ready=false;
  mirror.checked=true;
  const ui=()=>{
    flip.disabled=freeze.disabled=!ready;
    open.disabled=ready;
    send.disabled=!ready;
    freeze.textContent=frozen?'Reanudar':'Congelar';
    send.textContent=live?'Dejar de proyectar':'Proyectar';
  };
  function end(){
    generation++;clearTimeout(timer);
    if(live && link.state==='connected') link.command({cmd:'CAM_STOP'}).catch(()=>{});
    live=false;ui();
  }
  function close(){
    request++;ready=false;frozen=false;end();cancelAnimationFrame(raf);
    v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null;
    ctx.clearRect(0,0,320,170);sm.width=1; say('Cámara apagada');
  }
  function render(){
    if(!ready)return;
    if(!frozen && v.readyState>=2){
      const w=v.videoWidth,h=v.videoHeight,k=Math.min(w/320,h/170);
      ctx.save();
      if(mirror.checked){ctx.translate(320,0);ctx.scale(-1,1)}
      ctx.drawImage(v,(w-320*k)/2,(h-170*k)/2,320*k,170*k,0,0,320,170);
      ctx.restore();
      if(pixel.checked){
        sm.width=40;sm.height=22;sc.drawImage(c,0,0,40,22);
        ctx.imageSmoothingEnabled=false;ctx.drawImage(sm,0,0,320,170);ctx.imageSmoothingEnabled=true;
      }
    }
    raf=requestAnimationFrame(render);
  }
  async function start(){
    close();const token=request;open.disabled=true;say('Solicitando permiso…');
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:front?'user':'environment'}},audio:false});
      if(token!==request){stream.getTracks().forEach(t=>t.stop());return}
      v.srcObject=stream;v.muted=true;await v.play();
      if(token!==request)return;
      stream.getVideoTracks()[0].onended=()=>{if(token===request)close()};
      ready=true;ui();render();say('Vista local · sin enviar');
    }catch(e){if(token===request){close();say('Revisa el permiso de cámara y usa HTTPS. '+e.name)}}
  }
  async function project(){
    if(live){end();say('Vista local · sin enviar');return}
    if(demo() || link.state!=='connected'){say('Conecta la LilyGO y desactiva el modo demo.');return}
    if(!link.status?.camera565){say('Instala el firmware 1.4 y vuelve a conectar.');return}
    live=true;ui();const id=++generation;say('Conectando la cámara…');
    let held=false;
    const valid=()=>live && id===generation;
    async function command(cmd){if((await link.command({cmd})).status!==0)throw Error(cmd)}
    async function frame(){
      if(!valid())return;
      try{
        if(frozen && held){
          await command('CAM_HOLD');
          if(valid())timer=setTimeout(frame,1000);return;
        }
        const t=performance.now();
        const [w,h]=[[40,22],[64,34],[96,51]][pixel.checked?0:level];
        sm.width=w;sm.height=h;sc.drawImage(c,0,0,w,h);
        const a=sc.getImageData(0,0,w,h).data, bytes=new Uint8Array(w*h*2);
        for(let i=0,j=0;i<a.length;i+=4){
          const p=((a[i]&248)<<8)|((a[i+1]&252)<<3)|(a[i+2]>>3);
          bytes[j++]=p&255;bytes[j++]=p>>8;
        }
        const still=frozen;
        const r=await link.cameraFrame(bytes);
        if(!valid())return;
        if(r.status!==0)throw Error('BLE');
        held=still && frozen;
        const ms=performance.now()-t;
        if(!pixel.checked)level=Math.max(0,Math.min(2,level+(ms>650?-1:ms<180?1:0)));
        say(held?'Imagen congelada en la LilyGO':'En directo · '+w+' × '+h+' · '+Math.round(ms)+' ms');
        timer=setTimeout(frame,Math.max(20,120-ms));
      }catch{if(valid()){end();say('Envío interrumpido. Comprueba el Bluetooth.')}}
    }
    try{await command('CAM_START');if(valid())frame()}catch{if(valid()){end();say('La placa no confirmó la cámara.')}}
  }
  open.onclick=start;flip.onclick=()=>{front=!front;mirror.checked=front;start()};
  freeze.onclick=()=>{frozen=!frozen;ui();if(!live)say(frozen?'Fotograma congelado':'Vista local · sin enviar')};
  send.onclick=project;stop.onclick=close;
  const hide=()=>{if(document.hidden)close()};
  const lost=()=>{if(live && link.state!=='connected')close()};
  document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',close);
  link.addEventListener('state',lost);ui();
  return {close,destroy(){close();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',close);link.removeEventListener('state',lost)}};
}
