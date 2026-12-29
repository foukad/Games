#!/usr/bin/env node
/* Profils graphiques Normal, Éco et Télé (P2) dans Chrome : même parcours, mêmes commandes, même match, résolution sans image vide, ressources stables.
   Le rendu passe par le processeur (SwiftShader) : ce test vérifie le comportement, pas les images par seconde d'un appareil réel.
   Usage : node outils/tests/test_profils.js [chemin/index.html]   (Node 22 et Chrome, variable CHROME) */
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
    {let a=7;window.__graine=n=>{a=n};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}window.__pads=[];navigator.getGamepads=()=>__pads;window.__err=[];addEventListener('error',e=>__err.push(e.message));window.__txt=new Set();{const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){__txt.add(String(t));return f.call(this,t,...a)}}
    window.__pad=i=>({index:i,id:'pad'+i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))})`});
  let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
  const charge=async()=>{await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Math.random()}`});await sleep(300);await ev("(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200));window.S=await import('/js/core/state.js');window.M=await import('/js/ui/menus.js');window.L=await import('/js/core/loop.js')})()")};
  const clic=q=>ev(`(()=>{const b=document.querySelector(${JSON.stringify(q)});if(!b||b.disabled)return false;b.click();return true})()`),vu=q=>ev(`!document.querySelector('${q}').classList.contains('hidden')`);
  const jeu=async()=>{for(let i=0;i<100&&!await ev('!!S.G');i++)await sleep(100);await ev('S.G.lu=null,S.G.padInit=1')};
  // machine lente : on attend l'état voulu (60 s au plus ; 3 s de jeu demandent 30 images, soit plus de 20 s dans la CI) au lieu d'un délai fixe
  const att=async e=>{for(let i=0;i<600;i++){if(await ev(e))return true;await sleep(100)}return false};
  const fin=(a,b,h=2)=>ev(`(()=>{const G=S.G;G.half=${h};G.A.score=${a};G.B.score=${b};L.endPeriod();return document.querySelector('#box').textContent})()`);
  const IMG=`(async n=>{const R={n:0,vides:0},raf=window.requestAnimationFrame,px=new Uint8Array(4);window.requestAnimationFrame=f=>raf(ts=>{f(ts);if(f.name!=='loop')return;const c=document.querySelector('#gl'),g=c.getContext('webgl2');let s=0;for(const[x,y]of[[.3,.3],[.5,.4],[.7,.2]]){g.readPixels(c.width*x|0,c.height*y|0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);s+=px[0]+px[1]+px[2]}R.n++;if(!s)R.vides++});while(R.n<n)await new Promise(r=>setTimeout(r,50));window.requestAnimationFrame=raf;return R})`;
  await charge();await ev("(async()=>{window.V=await import('/js/rendering/scene.js')})()");
  const res=[];const profil=async(g,mes)=>{await ev(`document.querySelector('#gfxv button[data-v="${g}"]').click()`);ok(await ev(`(S.cfg.gfx||'auto')==='${g}'&&document.querySelector('#gfxv button[data-v="${g}"]').getAttribute('aria-pressed')==='true'`),g+' : profil choisi dans les réglages');
    await ev('L.startGame()');await jeu();if(!await att("S.G.phase==='play'"))throw new Error('coup d\'envoi');const o=await ev(`(${IMG})(6)`);await ev('__perf.start()');await sleep(1200);const i=await ev('__perf.rapport()');await ev('__perf.stop()');ok(o.vides===0&&i.rendu.appels>10,g+' : image affichée',JSON.stringify(i.rendu));res.push(i.rendu);
    /* clavier et manette : une passe part, quel que soit le profil */
    const pose="(()=>{const G=S.G,c=G.A.ctrl,b=G.ball;Object.assign(c,{x:52,y:34,vx:0,vy:0,stun:0,cool:0,locked:false,pch:null});for(const t of G.teams)for(const q of t.pl)if(q!==c&&q.role!=='GK'){q.stun=3;if(t===G.B)q.x=Math.max(q.x,80)}Object.assign(b,{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,owner:c,touch:c,lastTeam:G.A,target:null});G.spOn=G.ko=G.koPass=null;window.__c=c})()";
    const parti=()=>att("S.G.ball.owner!==__c");
    await ev(pose);await ev("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyC',key:'c'}))");await sleep(250);await ev("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyC',key:'c'}))");ok(await parti(),g+' : passe au clavier');
    if(mes)await mes(g)};
  await profil('auto',async()=>{
    await ev("document.querySelector('#pauseBtn').click()");await sleep(200);const t=await ev('S.G.time');await sleep(400);ok(await ev('S.G.paused')&&await ev('S.G.time')===t,'pause : le temps s\'arrête');await clic('[data-a="resume"]');ok(await att('!S.G.paused&&S.G.time>'+t),'reprise');
    /* chaque changement de résolution est dessiné dans la même image (issue 58) */
    for(const pr of[.75,.5,1]){const c=ev(`(${IMG})(3)`);await ev(`V.R3.setPR(${pr})`);const o=await c;ok(o.vides===0,'changement de résolution '+pr+' : aucune image vide',o.n+' images')}
    ok(await ev("(()=>{const c=document.querySelector('#gl'),d=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width');let n=0;Object.defineProperty(c,'width',{get(){return d.get.call(c)},set(v){n++;d.set.call(c,v)},configurable:true});V.R3.setPR(V.R3.info().ratio);V.resize();V.draw(0);delete c.width;return n})()")===0,'même taille redemandée : la toile n\'est pas réécrite');
    ok(await ev("(()=>{const k=S.cfg.cam;S.cfg.cam=k==='near'?'far':'near';V.resize();V.draw(1/60);S.cfg.cam=k;V.resize();return !__err.length})()"),'changement de caméra');
    await ev('S.G.half=2,L.endPeriod()');ok(await att("S.G.phase==='end'"),'fin du match')});
  /* deuxième match sans recharger, autres profils */
  await profil('eco',async()=>{await ev('L.toMenu()');ok(await ev('!S.G')&&await vu('#home'),'retour au menu')});
  await profil('tv',async()=>{ok(await ev('V.R3.tv&&!V.R3.sun.castShadow'),'télé : sans carte d\'ombre');const m=await ev("(async()=>{const G=S.G,o=[],p0=V.prCap();/* repart du palier haut : une machine lente a pu déjà baisser */G.perf={a:16,t:0,pr:p0};V.R3.setPR(p0);V.draw(0);o.push(V.R3.info().ratio);Object.defineProperty(G,'last',{get:()=>performance.now()-60,set(){},configurable:true});for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,250));const h=V.R3.info().ratio;if(o.at(-1)!==h)o.push(h);if(o.length>2)break}return o})()");
    ok(m.length===3&&Math.abs(m[1]/m[0]-.875)<.02&&Math.abs(m[2]/m[0]-.75)<.02,'télé trop lente : résolution baissée par paliers jusqu\'à 75 %',m.join(' → '))});
  ok(res[2].appels<res[1].appels*.5&&res[2].triangles<res[1].triangles*.4,'télé : moins d\'appels et de triangles qu\'Éco',res.map(r=>r.appels+'/'+r.triangles).join('  '));
  /* ressources stables d'un match à l'autre */
  const M=[];for(let i=0;i<3;i++){await ev('L.toMenu(),L.startGame()');await jeu();await sleep(500);const r=await ev('V.R3.info()');M.push([r.geometries,r.textures])}
  /* le compte varie un peu selon ce que la caméra a déjà montré ; une fuite ajouterait un stade entier à chaque match */
  ok([0,1].every(k=>M[2][k]-M[0][k]<10),'géométries et textures stables sur 3 matchs de suite',M.map(m=>m.join('/')).join('  '));
  /* même match dans les trois profils : 60 s simulées sans dessin, page rechargée, tailles de joueur égalisées (tirées au hasard à la construction du décor) */
  const T=[],er=(await ev('__err')).join(),ctx=await ev('__perf.ctx.length');ok(!er&&!ctx,'aucune erreur, aucun contexte WebGL perdu',er);
  for(const g of['auto','eco','tv']){await charge();await ev("(async()=>{window.V=await import('/js/rendering/scene.js')})()");T.push(await ev(`(()=>{const q=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;S.cfg.gfx='${g}';__graine(1);L.startGame();const G=S.G;G.lu=null;G.rb=null;G.ctl=[];G.A.human=0;V.R3.noGL=true;for(const t of G.teams)for(const p of t.pl){p.m3.root.scale.setScalar(1.8/__anim.HM.H);p.m3.sk=1}__graine(5);for(let i=0;i<1800;i++){for(let k=0;k<4;k++)L.step(1/120,k===0);V.draw(1/30)}window.requestAnimationFrame=q;return[G.time,G.ball.x,G.ball.y,G.A.score,G.B.score,...G.teams.flatMap(t=>t.pl.map(p=>p.x))].map(v=>v.toFixed(6)).join()})()`))}
  ok(T[0]===T[1]&&T[1]===T[2],'60 s de match identiques en Normal, Éco et Télé',T[0].slice(0,60));
  ws.close();ch.kill();srv.close();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
