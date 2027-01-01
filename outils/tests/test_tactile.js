#!/usr/bin/env node
/* Annulations tactiles (P4, lot 3) dans Chrome : vrais doigts (touchStart, touchEnd, touchCancel), vrais boutons, images avancées à la main.
   Usage : node outils/tests/test_tactile.js [racine]   (Node 22 et Chrome, variable CHROME) */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const DIR=path.resolve(process.argv[2]||path.resolve(__dirname,'../..')),CHROME=process.env.CHROME||'google-chrome';
const PORT=20000+process.pid%10000,DBG=PORT+10000,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(DIR,u==='/'?'index.html':u);
  if(f.startsWith(DIR)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});return r.end(fs.readFileSync(f))}
  r.writeHead(404);r.end()}).listen(PORT,'127.0.0.1');
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
(async()=>{const ch=spawn(CHROME,['--headless=new','--no-sandbox','--remote-debugging-port='+DBG,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=844,390','about:blank'],{stdio:'ignore'});
  for(const s of['SIGTERM','SIGINT'])process.on(s,()=>process.exit(1));process.on('exit',()=>ch.kill());
  let tabs;for(let i=0;i<80&&!tabs;i++){try{tabs=await(await fetch(`http://127.0.0.1:${DBG}/json`)).json()}catch(e){await sleep(250)}}if(!tabs)throw new Error('Chrome ne répond pas');
  const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),P={};let id=0;ws.onmessage=m=>{const d=JSON.parse(m.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise((r,j)=>{P[++id]=d=>d.error?j(new Error(method+' '+d.error.message)):r(d);ws.send(JSON.stringify({id,method,params}))});
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception.description);return r.result.result.value};
  const ecran=(w,h)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});
  await ecran(844,390);await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.fcstar27=JSON.stringify({intro:false,snd:false,voice:false,mode:'cpu',a:0,b:1,dur:5,gfx:'eco',wx:'beau',tod:'jour',subs:'off'});window.__ev=[];for(const t of['pointerdown','pointerup','pointercancel','lostpointercapture'])addEventListener(t,e=>{__ev.push(t);window.__pid=e.pointerId},true)`});
  await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/`});
  for(let i=0;;i++){await sleep(500);if(await ev(`(async()=>{if(document.readyState!=='complete')return false;window.S=await import('/js/core/state.js');window.L=await import('/js/core/loop.js');window.H=await import('/js/ui/hud.js');return true})()`).catch(()=>false))break;if(i>120)throw new Error('page non chargée')}
  // le dessin et la boucle automatique sont arrêtés : __img(n) joue n pas du moteur, comme autant d'images
  await ev(`(async()=>{await L.startGame();for(let i=0;i<240&&!S.G;i++)await new Promise(r=>setTimeout(r,250));cancelAnimationFrame(S.raf);window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));
    window.__img=(n=1)=>{for(let i=0;i<n&&!S.G.paused;i++){L.step(1/120,true);for(const o of[S.E,S.U,S.BREF||{}])for(const k in o)delete o[k]}};
    window.__pose=(camp,porteur='A')=>{const G=S.G;if(G.paused)H.togglePause();for(const o of[S.K,S.E,S.U,S.BREF||{}])for(const k in o)delete o[k];G.lu=null;if(G.A.dir!==camp)for(const t of G.teams)t.dir*=-1;Object.assign(G,{time:G.time+9,t:50,phase:'play',phaseT:0,ko:null,koPass:null,spOn:null,spType:null,spC:null,adv:null,pen:null,next:null});
      for(const t of G.teams){t.asT=9;t.gkCh=t.gkPre=t.gkAim=null;for(const q of t.pl)Object.assign(q,{x:52.5,y:4+q.i*2,vx:0,vy:0,dvx:0,dvy:0,locked:false,stun:99,slide:0,cool:0,dive:0,fx:t.dir,fy:0,anim:null,charge:0,pch:null,qs:0,hold:0,hand:false})}
      const A=G.A;if(!A.ctrl||A.ctrl===A.gk)A.ctrl=A.pl.find(q=>q!==A.gk);const c=porteur==='A'?A.ctrl:A.gk,at=(q,a,y)=>Object.assign(q,{x:A.dir>0?a:105-a,y,stun:0});at(c,porteur==='A'?80:8,34);const m=A.pl.find(q=>q!==A.gk&&q!==c);at(m,porteur==='A'?90:30,30);
      if(porteur!=='A')Object.assign(c,{hand:true,hold:1});Object.assign(G.ball,{x:c.x+c.fx*.5,y:c.y,z:0,vx:0,vy:0,vz:0,spin:0,owner:c,touch:c,lastTeam:A,kicker:null,target:null,shot:false,kt:-9});window.__c=c;H.updTouch();__ev.length=0;return true};
    window.__etat=()=>({parti:S.G.ball.kicker===__c,own:S.G.ball.owner===__c,charge:S.G.A.ctrl.charge,pch:S.G.A.ctrl.pch,gkCh:S.G.A.gkCh,tirs:S.G.A.st.sh,K:Object.keys(S.K).filter(k=>S.K[k]).join(),U:Object.keys(S.U).filter(k=>S.U[k]).join(),on:document.querySelectorAll('#tb .on').length,ev:__ev.join()});
    window.__xy=k=>{const r=document.querySelector('[data-k='+k+']').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}}})()`);
  const xy=k=>ev(`__xy('${k}')`),img=n=>ev(`__img(${n})`),etat=()=>ev('__etat()'),pose=(camp,q)=>ev(`__pose(${camp},'${q||'A'}')`);
  // machine lente : Chrome rend la main avant que la page ait reçu l'événement du doigt ; on attend qu'il soit arrivé avant de lire l'état
  const touche=async(type,touchPoints,evt)=>{const n=evt&&await ev(`__ev.filter(t=>t==='${evt}').length`);await send('Input.dispatchTouchEvent',{type,touchPoints});if(evt)for(let i=0;i<400&&await ev(`__ev.filter(t=>t==='${evt}').length`)<=n;i++)await sleep(25)};
  let D=[];const doigts=(type,evt)=>touche(type,type==='touchCancel'?[]:D,evt);
  const bas=async(k,n)=>{D.push({...await xy(k),id:n,radiusX:4,radiusY:4,force:1});await doigts('touchStart','pointerdown')},haut=async n=>{const L=D.filter(d=>d.id===n);D=D.filter(d=>d.id!==n);await touche('touchEnd',D.length?L:[],'pointerup')},annule=async()=>{D=[];await doigts('touchCancel','pointercancel')};
  await ev('S.G.lu&&H.endLineups()');await sleep(700);
  const NOM={TouchA1:'passe',TouchA3:'tir'};
  for(const k of['TouchA1','TouchA3']){let n=0,m=0,d='',p=0;
    for(const camp of[1,-1])for(const t of[2,12]){
      await pose(camp);await bas(k,1);await img(t);const pret=await etat();await annule();const a=await etat();await img(5);const z=await etat();
      if(!(pret.charge>0||pret.pch!=null))p++;if(z.parti||!z.own||z.charge||z.pch!=null||a.U||a.K||z.on)n++;d=a.ev;
      await pose(camp);await bas(k,1);await img(t);await haut(1);await img(1);const v=await etat();await img(5);if(!v.parti||v.on||v.K||!/pointerup.*lostpointercapture/.test(v.ev))m++}
    ok(!p,NOM[k]+' : jauge bien partie avant l\'annulation');ok(!n,NOM[k]+' annulé(e) par le système : rien ne part',n+'/4 ; '+d);ok(!m,NOM[k]+' : un vrai relâchement joue toujours',m+'/4 en défaut')}
  {let n=0;for(const camp of[1,-1]){await pose(camp);await bas('TouchA3',1);await annule();await img(6);const z=await etat();if(!z.own||z.parti||z.charge)n++}ok(!n,'tir annulé avant l\'image suivante : rien ne part')}
  {let n=0;for(const k of['TouchA2','TouchA1'])for(const camp of[1,-1]){await pose(camp,'gk');await img(2);await ev('__c.hold=1,S.G.A.gkH=1');await bas(k,1);if(k==='TouchA1'){await annule();await img(3)}else{await img(30);if((await etat()).gkCh==null)n+=10;await annule();await img(5)}const z=await etat();if(z.parti||!z.own||z.gkCh!=null)n++}ok(!n,'gardien : dégagement ou relance annulé, il garde le ballon',n)}
  {/* perte de capture sans pointerup */await pose(1);await bas('TouchA3',1);D[0].x-=30;await doigts('touchMove');await sleep(300);await img(12);await ev(`(()=>{const b=document.querySelector('[data-k=TouchA3]');b.releasePointerCapture(__pid)})()`);D[0].x-=60;await doigts('touchMove');await sleep(300);await img(5);const z=await etat();ok(/lostpointercapture/.test(z.ev)&&!/pointerup/.test(z.ev)&&z.own&&!z.parti&&!z.charge,'capture perdue sans relâchement : rien ne part',z.ev);await haut(1);await img(3);const w=await etat();ok(w.own&&!w.parti,'puis le doigt se lève : rien non plus')}
  {/* deux doigts */await pose(1);await bas('TouchSprint',1);await bas('TouchA3',2);await img(20);const a=await etat();await haut(1);await img(2);const b=await etat();ok(a.K==='TouchSprint,TouchA3'&&b.K==='TouchA3'&&b.own&&b.charge>a.charge,'deux doigts : lever Sprint ne touche pas au tir en charge',a.K+' puis '+b.K);await haut(2);await img(1);const c=await etat();ok(c.parti&&!c.K,'puis lever Tir : il part')}
  {await pose(1);await bas('TouchA3',1);await bas('TouchA3',2);await img(12);const s0=(await etat()).tirs;await haut(1);await img(3);const a=await etat();await haut(2);await img(3);const b=await etat();ok(b.tirs-s0===1&&!b.K&&!b.on,'deux doigts sur le même bouton : un seul tir, bouton relâché',(a.tirs-s0)+' puis '+(b.tirs-s0))}
  {/* rotation : le navigateur annule les doigts et la page change de taille */await pose(1);await bas('TouchA3',1);await img(12);await annule();await ecran(390,844);await sleep(150);await img(5);const a=await etat();await ecran(844,390);await sleep(150);await img(5);const b=await etat();ok(a.own&&b.own&&!b.parti&&!b.charge&&!b.K,'rotation pendant un tir en charge : rien ne part');await bas('TouchA3',3);await img(12);await haut(3);await img(1);ok((await etat()).parti,'après la rotation, le bouton marche')}
  for(const k of['TouchA1','TouchA3']){await pose(1);await bas(k,1);await img(12);await ev('H.togglePause()');await ev('H.togglePause()');await img(5);const a=await etat();await haut(1);await img(5);const b=await etat();ok(a.own&&b.own&&!b.parti&&!b.on,NOM[k]+' tenu(e) pendant une pause : rien ne part au retour');await pose(1);await bas(k,4);await img(12);await haut(4);await img(1);ok((await etat()).parti,NOM[k]+' : le bouton marche après la pause')}
  ch.kill();srv.close();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
