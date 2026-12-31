#!/usr/bin/env node
/* Compétition à la manette seule dans Chrome (P4, contre-audit) : accueil, contre l'IA, Coupe du monde, deux équipes, Lancer, puis Retour ou Jouer, avec une et deux manettes.
   Aucun clic ni focus donné par le test : seulement des boutons et des directions de manette, lus par la boucle du jeu.
   Usage : node outils/tests/test_nav_manette.js [chemin/index.html]   (Node 22 et Chrome, variable CHROME) */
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
  const vu=q=>ev(`!document.querySelector('${q}').classList.contains('hidden')`);
  /* appui d'une manette : tenu puis relâché, chaque état lu par au moins deux images */
  const im=(n=2)=>ev(`(async()=>{for(let i=0;i<${n};i++)await new Promise(r=>requestAnimationFrame(r))})()`);
  const photo=async n=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.CAPTURE.replace('.png','-'+n+'.png'),Buffer.from(r.result.data,'base64'))};
  let P0=0;const bouton=async(j,tenu=2)=>{await ev(`__pads[${P0}].buttons[${j}].pressed=true`);await im(tenu);await ev(`__pads[${P0}].buttons[${j}].pressed=false`);await im(3)};
  const X=0,O=1,DIR={'0,-1':12,'0,1':13,'-1,0':14,'1,0':15};
  const pos=q=>ev(`(()=>{const c=e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},t=[...document.querySelectorAll(${JSON.stringify(q)})].find(e=>e.getBoundingClientRect().width>0),a=document.activeElement;return{t:t?c(t):null,a:a&&a!==document.body?c(a):null,la:!!t&&a===t,n:a&&a.outerHTML.slice(0,90)}})()`);
  /* va jusqu'à un élément avec la croix seulement, comme une personne : vers lui, l'autre axe si rien ne bouge */
  const aller=async q=>{let bloc=0,av='';for(let i=0;i<70;i++){const p=await pos(q);if(p.la)return true;if(!p.t)return false;let d=[0,1];if(p.a){const x=p.t[0]-p.a[0],y=p.t[1]-p.a[1],h=[Math.sign(x)||1,0],v=[0,Math.sign(y)||1];d=(Math.abs(y)>20)!==(bloc%2===1)?v:h}
      await bouton(DIR[d]);const n=(await pos(q)).n;bloc=n===av?bloc+1:0;av=n;if(bloc>5)return false}return false};
  const actif=()=>ev("(()=>{const a=document.activeElement;return a?(a.dataset&&(a.dataset.c||a.dataset.h||a.dataset.k)||a.id||a.tagName):''})()");
  const ouvre=async n=>{await send('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false});await ev("location.protocol==='http:'&&(localStorage.clear(),window.S&&(S.cfg.comp=null))");await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Math.random()}`});await sleep(300);
    await ev(`(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200));window.S=await import('/js/core/state.js');window.M=await import('/js/ui/menus.js');delete S.cfg.run;S.cfg.runs={};S.cfg.mode='cpu';__pads=Array.from({length:${n}},(_,i)=>__pad(i));window.__clics=[];document.addEventListener('click',e=>{const b=e.target.closest('button');b&&__clics.push(b.dataset.c||b.dataset.h||b.id||'?')},true)})()`);await im(4)};
  for(const n of[1,2])for(const cp of n===1?['wc','can','l1']:['wc']){const l=`${n} manette${n>1?'s':''}, ${cp}`;P0=n-1; // avec deux manettes, la seconde commande
    const lance=async()=>{await ouvre(n);const a=await aller(`#home [data-h="comp:${cp}"]`);await bouton(X);const b=await vu('#menu')&&await ev(`S.cfg.comp==='${cp}'&&S.cfg.mode==='cpu'`);
      // deux équipes différentes de celles proposées, puis le bouton Lancer reçoit le focus
      await bouton(X);await bouton(DIR['1,0']);const e1=await ev("+document.activeElement.dataset.i");await bouton(X);await sleep(150);await bouton(DIR['0,1']);const e2=await ev("+document.activeElement.dataset.i"),sb=await ev('document.activeElement.dataset.s');await bouton(X);await sleep(150);
      const f=await actif();ok(a&&b&&sb==='b'&&await ev(`S.cfg.a===${e1}&&S.cfg.b===${e2}`)&&f==='goC',l+' : accueil, compétition, deux équipes, focus sur Lancer',f);
      // bouton gardé enfoncé 30 images : une seule validation, l'écran suivant ne reçoit rien
      await bouton(X,30);ok(await vu('#cup')&&!await ev('!!S.G')&&await ev('S.cfg.run.res.length')===0&&(await ev('__clics')).filter(c=>c==='goC').length===1&&!/play|sim/.test((await ev('__clics')).join()),l+' : Lancer tenu, une seule validation');
      const p=await ev("(()=>{const a=document.activeElement,r=a.getBoundingClientRect();return{c:a.dataset.c,v:a!==document.body&&r.top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===a}})()");ok(p.c==='play'&&p.v,l+' : « Jouer le match » a le focus et il est visible',JSON.stringify(p))};
    await lance();await bouton(O);ok(await vu('#home')&&!await vu('#cup')&&await ev("__clics.at(-1)==='menu'&&!!S.cfg.runs."+cp),l+' : Retour ramène à l\'accueil, compétition gardée');
    // reprise à la manette, puis Simuler et Jouer
    const q=await aller(`#home [data-h="comp:${cp}"]`);await bouton(X);if(await vu('#ov')){ok(await ev("(()=>{const a=document.activeElement,r=a.getBoundingClientRect();return a.dataset.rs==='"+cp+"'&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===a})()"),l+' : fenêtre de reprise visible, focus sur Reprendre');if(process.env.CAPTURE){const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.CAPTURE,Buffer.from(r.result.data,'base64'))}await bouton(DIR['1,0']);ok(await ev("!!document.activeElement.closest('#box')"),l+' : la croix reste dans la fenêtre');const r=await aller(`#box [data-rs="${cp}"]`);await bouton(X)}ok(q&&await vu('#cup')&&await actif()==='play',l+' : compétition reprise, focus sur Jouer',await actif());
    if(n===1&&cp==='wc'){ok(await aller('#cupc [data-c="sim"]'),l+' : la croix atteint Simuler');await bouton(X);ok(await ev('S.cfg.run.res.length')===1&&/play|end/.test(await actif()),l+' : match simulé, focus gardé sur l\'action suivante',await actif());if(await actif()!=='play')await lance()}
    if(cp==='wc'){await bouton(X);for(let i=0;i<300&&!await ev('!!S.G');i++)await sleep(100);ok(await ev('!!S.G&&S.G.run===true')&&(await ev('__clics')).at(-1)==='play',l+' : Jouer lance le match')}}
  /* après un vrai match de poules : fin de match, écran des poules, sauvegarde, reprise. Le score est posé puis le moteur finit la période */
  for(const n of[1,2])for(const q of['cont','contq']){const l=`${n} manette${n>1?'s':''}, fin de match, ${q==='cont'?'Continuer':'Sauvegarder et quitter'}`;P0=n-1;
    await ouvre(n);await ev("(async()=>{window.L=await import('/js/core/loop.js');S.cfg.comp='wc';S.cfg.a=0;M.startRun()})()");await im(3);await bouton(DIR['0,-1']);await bouton(DIR['0,-1']);await aller('#cupc [data-c="play"]');await bouton(X);for(let i=0;i<300&&!await ev('!!S.G');i++)await sleep(100);
    await ev("(()=>{const G=S.G;G.lu=null;G.half=2;G.A.score=2;G.B.score=0;L.endPeriod()})()");await im(3);
    if(process.env.CAPTURE&&n===1&&q==='cont')await photo('fin');
    ok(await aller(`#box [data-a="${q}"]`),l+' : bouton atteint à la croix');await bouton(X);await im(3);
    if(q==='contq'){const r=await ev("(()=>{const s=JSON.parse(localStorage.fcstar27).runs.wc;return!!s&&s.res.length===1})()");ok(r&&await vu('#home')&&!await vu('#ov'),l+' : résultat sauvegardé, accueil sans fenêtre restée ouverte');await bouton(DIR['0,1']);await bouton(DIR['0,1']);ok(await aller('#home [data-h="comp:wc"]'),l+' : l\'accueil se parcourt à la croix');continue}
    ok(await vu('#cup')&&!await vu('#ov')&&await actif()==='play',l+' : écran des poules, focus sur Jouer',await actif());
    if(process.env.CAPTURE&&n===1)await photo('poules');
    ok(await aller('#cupc [data-c="sim"]')&&await aller('#cupc [data-c="menu"]'),l+' : tous les boutons atteints à la croix');
    const y0=await ev('scrollY');for(let i=0;i<4;i++)await bouton(DIR['0,1']);await sleep(500);const y1=await ev('scrollY');for(let i=0;i<8;i++)await bouton(DIR['0,-1']);await sleep(500);const y2=await ev('scrollY');ok(y1>y0+300&&y2===0,l+' : la croix fait défiler les poules et remonte',[y0,y1,y2].join(' '));
    ok(await aller('#cupc [data-c="menu"]')&&/Sauvegarder/.test(await ev('document.activeElement.textContent')),l+' : « Sauvegarder et quitter » proposé');await bouton(X);await im(3);
    ok(await vu('#home')&&await ev("document.activeElement.dataset.h")==='resume',l+' : retour à l\'accueil, focus sur Reprendre',await actif());
    // page rechargée : la partie reprend au même point
    await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Math.random()}`});await sleep(300);await ev("(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200));window.S=await import('/js/core/state.js')})()");await ev(`__pads=Array.from({length:${n}},(_,i)=>__pad(i))`);await im(4);
    const t=await aller('#hRes');await bouton(X);await im(3);ok(t&&await vu('#cup')&&await ev('S.cfg.run.res.length===1&&S.cfg.run.round===1'),l+' : page rechargée, Reprendre retrouve la journée 2')}
  ok(!(await ev('__err')).length,'aucune erreur dans la page',(await ev('__err')).join(' ; '));
  ws.close();ch.kill();srv.close();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
