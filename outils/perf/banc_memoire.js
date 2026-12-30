#!/usr/bin/env node
/* Banc de chargement et de mémoire (P3.2) : coût du chargement initial, puis mémoire encore vivante après plusieurs matchs enchaînés.
   Usage : node outils/perf/banc_memoire.js [matchs=4] [profil=auto|eco|tv] [racine=/chemin/autre/version] [taille=960x540] [json=1] [apres=code exécuté à la fin]
   Après chaque match, le ramasse-miettes est forcé puis Chrome compte les objets encore vivants (Runtime.queryObjects) : un rendu,
   une scène ou un canvas de l'ancien match toujours vivant est une fuite, pas du bruit. Les « Mo de canvas » sont largeur x hauteur x 4,
   mémoire que le tas JavaScript ne montre pas. Rendu logiciel (SwiftShader) : les durées ne comparent que deux versions entre elles. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png'},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const CHROMES=[process.env.CHROME,'google-chrome','chromium','chromium-browser','/opt/pw-browsers/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
/* avant la page : hasard fixe, réglages, compteurs de décodage base64, de modèles et de sons */
const avant=g=>`(()=>{try{localStorage.setItem('fcstar27',JSON.stringify({intro:false,gfx:'${g}',snd:false,voice:false,vox:false,voxV:4,wx:'beau',tod:'nuit',dur:5}))}catch(e){}
let a=1;window.__graine=()=>{a=1};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));const C=window.__c={b64:0,b64Mo:0,sons:0,long:0},f=window.atob;
window.atob=s=>{C.b64++;C.b64Mo+=s.length/1048576;return f(s)};const d=BaseAudioContext.prototype.decodeAudioData;BaseAudioContext.prototype.decodeAudioData=function(...x){C.sons++;return d.apply(this,x)};
new PerformanceObserver(l=>{for(const e of l.getEntries())C.long+=e.duration}).observe({type:'longtask',buffered:true})})()`;
const PRET=`(async()=>{for(let i=0;i<1200&&!(window.__anim&&__anim.HM.st!=='loading'&&__anim.HM.st!=='none');i++)await new Promise(r=>setTimeout(r,50));const t=performance.now();await new Promise(r=>setTimeout(r,300));
return{pret:Math.round(t),etat:__anim.HM.st,b64:__c.b64,b64Mo:+__c.b64Mo.toFixed(2),longues:Math.round(__c.long)}})()`;
const MATCH=`(async()=>{const S=await import('/js/core/state.js'),L=await import('/js/core/loop.js'),V=await import('/js/rendering/scene.js');document.querySelector('#intro')?.classList.add('hidden');
const b0=__c.b64;if(S.G)L.toMenu();__graine();const t=performance.now();L.startGame();const ms=performance.now()-t;cancelAnimationFrame(S.raf);await new Promise(r=>setTimeout(r,600));cancelAnimationFrame(S.raf);S.G.lu=null;
for(let i=0;i<8;i++)L.step(1/120,i===0);S.G.spC={L:[{x:50,y:30},{x:55,y:30}],sel:0};V.draw(1/60);const racine=o=>{while(o.parent)o=o.parent;return o},m=V.R3.spM||[];
const boule=()=>{let n=0;V.R3.sc.traverse(x=>{if(x.isMesh&&x.geometry.type==="SphereGeometry"&&!x.material.visible&&x.children.length)n++});return n};for(let i=0;i<100&&!boule();i++)await new Promise(r=>setTimeout(r,50));
/* cinq remplacements de suite : les maillots des sortants ne doivent pas s'accumuler dans la carte graphique */
const dess=()=>{V.draw(1/60);return V.R3.info().textures},p=S.G.A.pl[5];V.R3.rebuild(p);const t0=dess();for(let i=0;i<5;i++){V.R3.rebuild(p);dess()}
const o={ms:Math.round(ms),remplacements:dess()-t0,b64:__c.b64-b0,reperes:m.length>0&&m.every(g=>racine(g)===V.R3.sc),reperesVus:m.filter(g=>g.visible).length,ballon:boule()===1&&!window.__ballErr,rendu:V.R3.info()};S.G.spC=null;return o})()`;
const TOT=`(async()=>{for(let i=0;i<400&&!window.__fc;i++)await new Promise(r=>setTimeout(r,25));const menuPendant=document.readyState==='loading';__fc.startGame();__fc.startGame();await new Promise(r=>setTimeout(r,300));return{menuPendant,attend:!__fc.G&&!!document.querySelector('#chg')}})()`;
const TOT2=`(async()=>{for(let i=0;i<400&&!__fc.G;i++)await new Promise(r=>setTimeout(r,25));await new Promise(r=>setTimeout(r,800));return{joueurs:__fc.G.teams.flatMap(t=>t.pl).filter(p=>p.m3&&p.m3.hm).length,sonsDecodes:__c.sons,message:!!document.querySelector('#chg')}})()`;
async function mesure(o={}){const ROOT=path.resolve(o.racine||path.join(__dirname,'../..')),N=o.matchs==null?4:+o.matchs,[w,h]=(o.taille||'960x540').split('x').map(Number);
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(ROOT,u==='/'?'index.html':u);if(f.startsWith(ROOT)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});if(o.retard&&f.endsWith('index.html')){const t=fs.readFileSync(f),k=t.indexOf('<script type="application/octet-stream"');r.write(t.subarray(0,k));return void setTimeout(()=>r.end(t.subarray(k)),+o.retard)}return r.end(fs.readFileSync(f))}r.writeHead(404);r.end()});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port,dbg=9300+Math.floor(Math.random()*600),dir=fs.mkdtempSync(path.join(os.tmpdir(),'mem-'));let ch;
 for(const c of CHROMES){ch=spawn(c,['--headless=new','--no-sandbox','--user-data-dir='+dir,'--remote-debugging-port='+dbg,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info','about:blank'],{stdio:'ignore'});if(await new Promise(r=>{ch.once('error',()=>r(false));ch.once('spawn',()=>r(true))}))break;ch=null}
 if(!ch)throw new Error('Chrome introuvable (variable CHROME)');
 try{let tabs;for(let i=0;i<120&&!tabs;i++){try{tabs=await(await fetch(`http://127.0.0.1:${dbg}/json`)).json()}catch(e){await sleep(250)}}
  const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),W={};let id=0;ws.onmessage=m=>{const d=JSON.parse(m.data);if(W[d.id]){W[d.id](d);delete W[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise((r,j)=>{W[++id]=d=>d.error?j(new Error(method+' '+d.error.message)):r(d.result);ws.send(JSON.stringify({id,method,params}))});
  const ev=async(expression,p={})=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,...p});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  /* objets vivants : le ramasse-miettes passe avant le comptage */
  const vivants=async(proto,fn)=>{const r=await send('Runtime.evaluate',{expression:proto,objectGroup:'q'}),q=await send('Runtime.queryObjects',{prototypeObjectId:r.result.objectId,objectGroup:'q'}),v=await send('Runtime.callFunctionOn',{objectId:q.objects.objectId,functionDeclaration:fn,returnByValue:true});await send('Runtime.releaseObjectGroup',{objectGroup:'q'});return v.result.value};
  const etat=async()=>{for(let i=0;i<3;i++){await send('HeapProfiler.collectGarbage');await sleep(150)}const n='function(){return this.length}';
    const o={tasMo:+((await send('Runtime.getHeapUsage')).usedSize/1048576).toFixed(1),contextes:await vivants('WebGL2RenderingContext.prototype',n),scenes:await vivants('THREE.Scene.prototype',n),textures:await vivants('THREE.Texture.prototype',n),materiaux:await vivants('THREE.Material.prototype',n),
      ...await vivants('HTMLCanvasElement.prototype','function(){let s=0;for(const c of this)s+=c.width*c.height*4;return{canvas:this.length,canvasMo:+(s/1048576).toFixed(1)}}')};
    o.donneesMo=+(await ev(`[...document.querySelectorAll('script[type="application/octet-stream"]')].reduce((s,e)=>s+e.textContent.length,0)/1048576`)).toFixed(2);return o};
  await send('Page.enable');await send('HeapProfiler.enable');await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await send('Page.addScriptToEvaluateOnNewDocument',{source:avant(o.profil||'auto')});await send('Page.navigate',{url:`http://127.0.0.1:${port}/`});
  /* retard : la page s'arrête avant les modèles ; un match demandé deux fois pendant ce temps doit attendre, puis démarrer une seule fois, complet */
  let tot;if(o.retard)tot=await ev(TOT);
  for(let i=0;i<240&&!await ev('document.readyState==="complete"&&!!window.__anim').catch(()=>false);i++)await sleep(250);
  const R={chargement:await ev(PRET),matchs:[]};if(tot)R.tot={...tot,...await ev(TOT2),...await etat()};R.accueil=await etat();
  for(let i=0;i<N;i++){const m=await ev(MATCH);R.matchs.push({...m,...await etat()})}
  await ev('import("/js/core/loop.js").then(L=>{L.toMenu()})');R.menu=await etat();if(o.apres)R.apres=await ev(o.apres);R.erreurs=await ev('__errs');ws.close();return R}
 finally{ch.kill();srv.close()}}
module.exports={mesure};
if(require.main===module)mesure(Object.fromEntries(process.argv.slice(2).map(a=>{const i=a.indexOf('=');return[a.slice(0,i),a.slice(i+1)]}))).then(r=>{if(process.argv.includes('json=1'))console.log(JSON.stringify(r));else{console.log('chargement',JSON.stringify(r.chargement));console.log('accueil',JSON.stringify(r.accueil));r.matchs.forEach((m,i)=>console.log('match '+(i+1),JSON.stringify(m)));console.log('retour au menu',JSON.stringify(r.menu));console.log('erreurs',JSON.stringify(r.erreurs))}process.exit(0)}).catch(e=>{console.error(e);process.exit(1)});
