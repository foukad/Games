/* Banc commun aux tests dans Chrome : sert une version du jeu, ouvre la page, lance un match, boucle automatique arrêtée.
   const P=await ouvre({racine,taille,tactile,reglages,avant,dpr}) ; P.ev(code) évalue dans la page ; P.photo(fichier) ; P.fin(). */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import{spawn}from'node:child_process';import{fileURLToPath}from'node:url';
const ICI=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png'};
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function ouvre({racine,taille=[1280,720],tactile=false,reglages={},avant='',dpr=1}={}){
  const DIR=path.resolve(racine||ICI),srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(DIR,u==='/'?'index.html':u);
    if(f.startsWith(DIR)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});return r.end(fs.readFileSync(f))}r.writeHead(404);r.end()});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const dir=fs.mkdtempSync(path.join(os.tmpdir(),'page-'));
  const ch=spawn(process.env.CHROME||'google-chrome',['--headless=new','--no-sandbox','--user-data-dir='+dir,'--remote-debugging-port=0','--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader','about:blank'],{stdio:'ignore'});
  for(const s of['SIGTERM','SIGINT'])process.on(s,()=>process.exit(1));process.on('exit',()=>ch.kill());
  let port;for(let i=0;i<120&&!port;i++){try{port=fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0]}catch(e){await sleep(250)}}if(!port)throw new Error('Chrome ne répond pas');
  const tabs=await(await fetch(`http://127.0.0.1:${port}/json`)).json(),ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),W={};let id=0;
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(W[d.id]){W[d.id](d);delete W[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise((r,j)=>{W[++id]=d=>d.error?j(new Error(method+' '+d.error.message)):r(d.result);ws.send(JSON.stringify({id,method,params}))});
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception.description);return r.result.value};
  const ecran=(w,h)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:dpr,mobile:tactile});
  await ecran(...taille);if(tactile)await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await send('Page.enable');
  const cfg={intro:false,snd:false,voice:false,vox:false,voxV:4,mode:'cpu',a:0,b:1,dur:5,gfx:'auto',wx:'beau',tod:'jour',subs:'off',...reglages};
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.fcstar27=${JSON.stringify(JSON.stringify(cfg))};window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));addEventListener('unhandledrejection',e=>__errs.push(String(e.reason)));${avant}`});
  await send('Page.navigate',{url:`http://127.0.0.1:${srv.address().port}/`});
  for(let i=0;;i++){await sleep(500);if(await ev(`(async()=>{if(document.readyState!=='complete'||!(window.__anim&&__anim.HM.ok))return false;window.S=await import('/js/core/state.js');window.L=await import('/js/core/loop.js');window.H=await import('/js/ui/hud.js');window.V=await import('/js/rendering/scene.js');window.A=await import('/js/audio/soundEngine.js');window.D=await import('/js/data/teams.js');return true})()`).catch(()=>false))break;if(i>160)throw new Error('page non chargée')}
  /* __match(a,b) : match entre deux codes d'équipe, présentation passée, boucle arrêtée ; __img(s, dessin) : s secondes de jeu à 60 images/s */
  await ev(`window.__raf=window.requestAnimationFrame;window.__match=async(a,b,o={})=>{const i=c=>D.TEAMS.findIndex(t=>t.c===c);Object.assign(S.cfg,{a:i(a),b:i(b)},o);window.requestAnimationFrame=()=>0;const g=S.G;await L.startGame();for(let k=0;k<240&&(!S.G||S.G===g);k++)await new Promise(r=>setTimeout(r,250));
      cancelAnimationFrame(S.raf);if(S.G.lu)H.endLineups();S.G.lu=null;document.body.classList.remove('luon');const e=document.querySelector('#lu');if(e)e.classList.add('hidden');S.G.ctl=[];S.G.A.human=0;return true};1`);
  return{send,ev,ecran,photo:async f=>fs.writeFileSync(f,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64')),fin:()=>{ws.close();ch.kill();srv.close()}}}
