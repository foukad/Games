#!/usr/bin/env node
/* Parcours réel dans Chrome (P1-FINAL, lot 5) : vrais boutons, vrai rendu, vraie sauvegarde. Compétition à deux de l'écran d'accueil au résultat enregistré,
   égalité et tirs au but, rechargement de la page, retour au menu, match rapide, manette débranchée.
   Usage : node outils/tests/test_parcours_multi.js [chemin/index.html]   (Node 22 et Chrome, variable CHROME) */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),HTML=path.resolve(process.argv[2]||path.join(ROOT,'index.html')),DIR=path.dirname(HTML);
const CHROME=process.env.CHROME||'google-chrome';
const PORT=20000+process.pid%10000,DBG=PORT+10000,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=u==='/'?HTML:path.join(DIR,u);
  if(f.startsWith(DIR)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});return r.end(fs.readFileSync(f))}
  r.writeHead(404);r.end()}).listen(PORT,'127.0.0.1');


(async()=>{const ch=spawn(CHROME,['--headless=new','--no-sandbox','--remote-debugging-port='+DBG,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=640,360','about:blank'],{stdio:'ignore'});
  let tabs;for(let i=0;i<80&&!tabs;i++){try{tabs=await(await fetch(`http://127.0.0.1:${DBG}/json`)).json()}catch(e){await sleep(250)}}if(!tabs)throw new Error('Chrome ne répond pas');
  const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),P={};let id=0;ws.onmessage=m=>{const d=JSON.parse(m.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{P[++id]=r;ws.send(JSON.stringify({id,method,params}))});
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception.description);return r.result.result.value};
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await send('Page.enable');
  // sauvegarde vide au premier chargement seulement ; manettes simulées (__pads) ; textes dessinés gardés (__txt)
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`if(!localStorage.fcstar27)localStorage.fcstar27=JSON.stringify({intro:false,snd:false,voice:false,dur:3,wx:'beau',tod:'jour',subs:'off'});
    {let a=7;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}window.__pads=[];navigator.getGamepads=()=>__pads;window.__err=[];addEventListener('error',e=>__err.push(e.message));window.__txt=new Set();{const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){__txt.add(String(t));return f.call(this,t,...a)}}
    window.__pad=i=>({index:i,id:'pad'+i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))})`});
  let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
  const charge=async()=>{await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Math.random()}`});await sleep(300);await ev("(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200));window.S=await import('/js/core/state.js');window.M=await import('/js/ui/menus.js');window.L=await import('/js/core/loop.js')})()")};
  const clic=q=>ev(`(()=>{const b=document.querySelector(${JSON.stringify(q)});if(!b||b.disabled)return false;b.click();return true})()`),vu=q=>ev(`!document.querySelector('${q}').classList.contains('hidden')`);
  const jeu=async()=>{for(let i=0;i<100&&!await ev('!!S.G');i++)await sleep(100);await ev('S.G.lu=null,S.G.padInit=1')};
  // machine lente : on attend l'état voulu (60 s au plus ; 3 s de jeu demandent 30 images, soit plus de 20 s dans la CI) au lieu d'un délai fixe
  const att=async e=>{for(let i=0;i<600;i++){if(await ev(e))return true;await sleep(100)}return false};
  const fin=(a,b,h=2)=>ev(`(()=>{const G=S.G;G.half=${h};G.A.score=${a};G.B.score=${b};L.endPeriod();return document.querySelector('#box').textContent})()`);
  await charge();
  // duel de l'accueil au résultat, équipes fixes
  await clic('#home [data-h="comp:cdf"]');await clic('#mPvp');ok(await vu('#libRow')&&await ev("document.querySelector('#mFix').getAttribute('aria-pressed')")==='true','à deux en Coupe de France : équipes fixes par défaut');
  await clic('#goC');ok(await vu('#cup')&&await ev('S.cfg.run.duo===1&&S.cfg.mode==="cpu"'),'compétition lancée par le bouton');
  const u=await ev('[S.cfg.run.user,S.cfg.run.u2]');await clic('[data-c="dplay"]');await jeu();const p=await ev('({a:S.cfg.a,k:S.G.pj.k,A:S.G.A.human,B:S.G.B.human,n:S.G.ctl.length})');
  ok(u.includes(p.a)&&p.n===(p.B?2:1),'match lancé avec les bons postes',JSON.stringify(p));
  await fin(1,1);ok(await ev("S.G.phase==='half'&&S.G.half===3&&document.querySelector('#ov').classList.contains('hidden')")&&await att("S.G.phase==='play'"),'égalité en coupe : la prolongation commence');const t=await fin(1,1,4);ok(/Fin de la prolongation/.test(t)&&/Tirs au but/.test(t),'égalité en coupe : tirs au but à la fin du match');const tab=await ev('S.G.runT');await clic('[data-a="cont"]');
  const r=await ev(`(()=>{const R=S.cfg.run,m=(R.res[0]||R.pre)[${p.k}];return{m,sauve:JSON.stringify(JSON.parse(localStorage.fcstar27).run)===JSON.stringify(R)}})()`),o=r.m.a===p.a;ok(r.m.ga===1&&r.m.gb===1&&(o?r.m.pa:r.m.pb)===tab[0]&&(o?r.m.pb:r.m.pa)===tab[1]&&r.sauve&&await vu('#cup'),'« Continuer » enregistre le résultat et les tirs au but, puis revient à la coupe');ok(await ev("/a\\.p\\./.test(document.querySelector('#cupc').textContent)"),'« a.p. » affiché dans le tableau');
  // rechargement de la page, reprise
  await clic('[data-c="menu"]');ok(await vu('#home')&&!await ev('!!S.G'),'retour au menu');const av=await ev('JSON.stringify(S.cfg.runs.cdf)');await charge();await clic('#home [data-h="comp:cdf"]');ok(await clic('#box [data-rs="cdf"]')&&await vu('#cup')&&await ev('JSON.stringify(S.cfg.run)')===av,'page rechargée : la compétition à deux reprend au même point');
  // fin de match en compétition, « Quitter le match » : résultat enregistré, puis accueil
  if(!await ev('M.duoDus(S.cfg.run).length')){await clic('[data-c="menu"]');await ev("(()=>{const t=document.querySelector('#home [data-h=\"comp:cdf\"]');t.dataset.nw=1;t.click();delete t.dataset.nw})()");await clic('#mPvp');await clic('#goC')}
  {await clic('[data-c="dplay"]');await jeu();const a0=await ev('JSON.stringify(S.cfg.run)');await fin(3,0);await clic('#box [data-a="contq"]');ok(await vu('#home')&&!await vu('#cup')&&!await ev('!!S.G')&&await ev('JSON.stringify(S.cfg.run)')!==a0&&await ev('JSON.stringify(JSON.parse(localStorage.fcstar27).run)===JSON.stringify(S.cfg.run)'),'fin de match, « Quitter le match » : résultat enregistré et retour à l’accueil');await clic('#home [data-h="comp:cdf"]');await clic('#box [data-rs="cdf"]')}
  // manette débranchée, puis match quitté
  if(!await ev('M.duoDus(S.cfg.run).length')){await clic('[data-c="menu"]');await ev("(()=>{const t=document.querySelector('#home [data-h=\"comp:cdf\"]');t.dataset.nw=1;t.click();delete t.dataset.nw})()");await clic('#mPvp');await clic('#goC')}
  await ev('__pads=[__pad(0),__pad(1)]');const b0=await ev('JSON.stringify(S.cfg.run)');ok(await ev("dispatchEvent(new Event('gamepadconnected')),document.querySelectorAll('#cupc [data-cmd]').length")===4&&await clic('#cupc [data-cmd="a"][data-v="kb"]')&&await ev("S.cfg.inA==='kb'&&document.querySelector('#cupc [data-cmd=a][data-v=kb]').getAttribute('aria-pressed')==='true'")&&await clic('#cupc [data-cmd="a"][data-v="pad"]'),'choix des commandes avant le match');if(process.env.CAPTURE){const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.CAPTURE,Buffer.from(r.result.data,'base64'))}
  await clic('[data-c="dplay"]');await jeu();ok(await att('S.G.padTeam&&S.G.ctl.some(c=>c[1].pad!=null)'),'manettes attribuées aux joueurs');await ev('__pads=[]');ok(await att('S.G.paused')&&/débranchée/.test(await ev("document.querySelector('#box').textContent")),'manette débranchée : pause et message à l’écran');
  await ev('__pads=[__pad(0),__pad(1)]');await sleep(300);await clic('[data-a="resume"]');ok(await att('!S.G.paused&&!S.G.A.abs&&!S.G.B.abs'),'manette rebranchée : le match reprend');await ev("document.querySelector('#pauseBtn').click()");await clic('[data-a="quitq"]');await clic('[data-a="menu"]');ok(await vu('#cup')&&await ev('JSON.stringify(S.cfg.run)')===b0,'match quitté : rien d’enregistré');await ev('__pads=[]');await clic('[data-c="menu"]');
  // coopération en match rapide, gardien, puis match rapide d'origine
  await clic('#home [data-h="quick"]');await clic('#mCoop');await clic('#go');await jeu();const noms=await att("[1,2].every(j=>[...__txt].some(t=>t.startsWith('J'+j+' · ')))");await ev('S.K.KeyY=true');ok(await att('S.G.A.duo===1&&S.G.A.gkO>0&&!S.G.run'),'coopération en match rapide, J2 fait sortir le gardien');await ev('S.K.KeyY=false');
  ok(await ev("!document.querySelector('#gkBtn')"),'plus de bouton gant dans la barre du match');ok(await ev("(()=>{const b=document.querySelector('#tb .bg'),e=t=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true}));e('pointerdown');const a=S.K.TouchGK;e('pointerup');return a===true&&!S.K.TouchGK})()"),'bouton tactile Gardien : actif tant qu’il est tenu');
  await clic('#mCpu');await clic('#go');await jeu();ok(await att('S.G.A.human===1&&!S.G.B.human&&!S.G.A.duo&&!S.G.pj&&S.G.ctl.length===1&&S.G.diff===S.cfg.diff'),'match rapide solo : inchangé');await fin(1,0);await clic('#box [data-a="menu"]');ok(await vu('#home')&&!await ev('!!S.G'),'fin de match rapide, « Quitter le match » : retour à l’accueil');ok(!(await ev('__err')).length,'aucune erreur dans la page',(await ev('__err')).join(' ; '));
  ws.close();ch.kill();srv.close();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
