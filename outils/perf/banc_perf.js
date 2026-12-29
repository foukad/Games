#!/usr/bin/env node
/* Banc de performances reproductible (P2) : même graine, même match, mêmes images, pour comparer deux versions sur la même machine.
   Usage : node outils/perf/banc_perf.js [profil=auto,eco,tv] [taille=1920x1080,1280x720,960x540] [images=90] [racine=/chemin/autre/version] [json=1] [js=code exécuté avant la mesure, avec R3 et G]
   Chrome headless rend avec SwiftShader (processeur, pas de carte graphique) : les temps « raster » comparent deux versions entre elles,
   ils ne disent rien des FPS d'une télé, d'un iPhone ou d'un ordinateur réel. Appels de dessin et triangles sont, eux, exacts
   (comptés au niveau de WebGL, toutes passes comprises). Le temps JavaScript n'est pas un temps GPU. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const A=Object.fromEntries(process.argv.slice(2).map(a=>{const i=a.indexOf('=');return[a.slice(0,i),a.slice(i+1)]}));
const ROOT=path.resolve(A.racine||path.join(__dirname,'../..')),PROF=(A.profil||'auto,eco').split(','),TAIL=(A.taille||'1280x720').split(',').map(t=>t.split('x').map(Number)),N=+A.images||90;
const CHROMES=[process.env.CHROME,'google-chrome','chromium','chromium-browser','/opt/pw-browsers/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png'},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(ROOT,u==='/'?'index.html':u);if(f.startsWith(ROOT)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});return r.end(fs.readFileSync(f))}r.writeHead(404);r.end()});
/* avant la page : hasard fixe, réglages, compteurs WebGL */
const avant=g=>`(()=>{try{localStorage.setItem('fcstar27',JSON.stringify({intro:false,gfx:'${g}',snd:false,voice:false,vox:false,voxV:4,wx:'beau',tod:'nuit',dur:5}))}catch(e){}
let a=1;window.__graine=()=>{a=1};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));const C=window.__gl={d:0,t:0};
const P=WebGL2RenderingContext.prototype,tri=(m,n)=>m===4?n/3:m===5||m===6?n-2:0;for(const[k,ix,inst]of[['drawElements',1,0],['drawArrays',2,0],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]){const f=P[k];P[k]=function(...x){C.d++;C.t+=tri(x[0],x[ix])*(inst?x[inst]:1);C.gl=this;return f.apply(this,x)}}})()`;
const page=n=>`(async()=>{for(let i=0;i<200&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,100));
const S=await import('/js/core/state.js'),L=await import('/js/core/loop.js'),V=await import('/js/rendering/scene.js');document.querySelector('#intro')?.classList.add('hidden');
__graine();L.startGame();window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,900));__graine();const G=S.G;G.lu=null;document.body.classList.remove('luon');document.querySelector('#lu')?.classList.add('hidden');G.ctl=[];G.A.human=0;G.rb=null;
const pr=V.prCap(),R3=V.R3;V.R3.setPR(pr);const M=await import('/js/animation/mixer.js'),rgba=new Uint8Array(4),R={step:[],js:[],raster:[],anim:[],d:[],t:[]};
const joue=(mes)=>{const t0=performance.now();for(let i=0;i<4;i++)L.step(1/120,i===0);const t1=performance.now();__gl.d=__gl.t=0;V.draw(1/30);const t2=performance.now();const gl=__gl.gl;gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);const t3=performance.now();if(mes){R.step.push(t1-t0);R.js.push(t2-t1);R.raster.push(t3-t2);R.d.push(__gl.d);R.t.push(__gl.t)}};
V.R3.noGL=true;for(let i=0;i<240;i++){for(let k=0;k<4;k++)L.step(1/120,k===0);V.draw(1/30)}
for(let i=0;i<${n};i++){const t=performance.now();V.draw(1/30);R.anim.push(performance.now()-t);for(let k=0;k<4;k++)L.step(1/120,k===0)}V.R3.noGL=false;
${A.js||''};for(let i=0;i<6;i++)joue(false);for(let i=0;i<${n};i++)joue(true);const c=document.querySelector('#gl'),b=G.ball;
return{R,canvas:c.width+'x'+c.height,pr,err:__errs,trace:[G.time,b.x,b.y,...G.teams.flatMap(t=>t.pl.map(p=>p.x))].reduce((h,v)=>(h*31+Math.round(v*1e4))%1e9,7)}})()`;
const st=a=>{const s=[...a].sort((x,y)=>x-y),q=k=>s[Math.min(s.length-1,Math.floor(k*s.length))];return{moy:s.reduce((x,y)=>x+y,0)/s.length,med:q(.5),p95:q(.95),max:s[s.length-1]}};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port,out=[];
 for(const g of PROF)for(const[w,h]of TAIL){const dbg=9300+Math.floor(Math.random()*600),dir=fs.mkdtempSync(path.join(os.tmpdir(),'perf-'));let ch;for(const c of CHROMES){ch=spawn(c,['--headless=new','--no-sandbox','--user-data-dir='+dir,'--remote-debugging-port='+dbg,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1280,720','about:blank'],{stdio:'ignore'});if(await new Promise(r=>{ch.once('error',()=>r(0));ch.once('spawn',()=>r(1))}))break;ch=null}
  if(!ch)throw new Error('Chrome introuvable (variable CHROME)');
  let tabs;for(let i=0;i<60&&!tabs;i++){try{tabs=await(await fetch(`http://127.0.0.1:${dbg}/json`)).json()}catch(e){await sleep(250)}}
  const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),W={};let id=0;ws.onmessage=m=>{const d=JSON.parse(m.data);if(W[d.id]){W[d.id](d);delete W[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{W[++id]=r;ws.send(JSON.stringify({id,method,params}))});
  await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await send('Page.addScriptToEvaluateOnNewDocument',{source:avant(g)});await send('Page.navigate',{url:`http://127.0.0.1:${port}/`});
  const r=await send('Runtime.evaluate',{expression:page(N),awaitPromise:true,returnByValue:true});ws.close();ch.kill();
  if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception.description);const v=r.result.result.value,o={profil:g,ecran:w+'x'+h,canvas:v.canvas,trace:v.trace,erreurs:v.err};
  for(const k in v.R)o[k]=st(v.R[k]);out.push(o);const f=(k,d=1)=>`${o[k].moy.toFixed(d)}/${o[k].med.toFixed(d)}/${o[k].p95.toFixed(d)}`;
  if(!A.json)console.log(`${g.padEnd(5)} ${o.ecran.padEnd(9)} canvas ${o.canvas.padEnd(9)} | ms moy/méd/p95 : simulation ${f('step',2)}  dessin JS ${f('js')}  dont animation+HUD sans WebGL ${f('anim')}  raster logiciel ${f('raster')} | appels ${f('d',0)}  triangles ${f('t',0)} | trace ${o.trace}${v.err.length?' ERREURS '+v.err.join(';'):''}`)}
 if(A.json)console.log(JSON.stringify(out));srv.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
