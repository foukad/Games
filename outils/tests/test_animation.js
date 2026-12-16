#!/usr/bin/env node
/* Tests de l'animation des joueurs (F2A Football Arena 27)
   Usage : node outils/tests/test_animation.js [chemin/index.html]
   Il faut Node 22 ou plus et Chrome (variable CHROME pour un chemin précis).
   Le script sert le jeu en local, l'ouvre dans Chrome sans fenêtre, et appelle window.__anim.selfTest() :
   un joueur seul court à vitesse imposée et on mesure le glissement de ses pieds au sol,
   le clip dominant (états de locomotion) et le plus grand saut de poids d'une image à l'autre. */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),HTML=path.resolve(process.argv[2]||path.join(ROOT,'index.html'));
const THREE_LOCAL=path.join(ROOT,'outils/three-r128.min.js');
const CHROMES=[process.env.CHROME,'google-chrome','chromium','chromium-browser','C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const PORT=8000+Math.floor(Math.random()*900),DBG=9300+Math.floor(Math.random()*500);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
  if(u==='/'||u==='/index.html'){let s=fs.readFileSync(HTML,'utf8');s=s.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','/three.min.js');r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(s)}
  if(u==='/three.min.js'){r.writeHead(200,{'content-type':'text/javascript'});return r.end(fs.readFileSync(THREE_LOCAL))}
  const f=path.join(path.dirname(HTML),u);if(f.startsWith(path.dirname(HTML))&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200);return r.end(fs.readFileSync(f))}
  r.writeHead(404);r.end()}).listen(PORT,'127.0.0.1');

function launch(){for(const c of CHROMES){try{const p=spawn(c,['--headless=new','--no-sandbox','--remote-debugging-port='+DBG,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1280,720','about:blank'],{stdio:'ignore'});p.on('error',()=>{});return p}catch(e){}}throw new Error('Chrome introuvable (variable CHROME)')}

const checks=[];const ok=(cond,label,detail)=>{checks.push({ok:!!cond,label,detail});return cond};

(async()=>{const ch=launch();let tabs;for(let i=0;i<60&&!tabs;i++){try{tabs=await (await fetch(`http://127.0.0.1:${DBG}/json`)).json()}catch(e){await sleep(250)}}
  if(!tabs)throw new Error('Chrome ne répond pas');const t=tabs.find(x=>x.type==='page');const ws=new WebSocket(t.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id;P[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:300000});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception.description);return r.result.result.value};
  await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('fcstar27',JSON.stringify({intro:false}))}catch(e){}"});
  await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Date.now()}`});
  const rep=await ev(`(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200));if(!window.__anim)return{err:'window.__anim absent'};
    const H=__anim.HM,out={calMs:H.calMs,nat:H.nat,cyc:H.cyc&&Object.fromEntries(Object.entries(H.cyc).map(([k,c])=>[k,c.c])),runv:H.runv,runs:{}};
    for(const rv of ['runStd','run2','runB']){const s={nat:H.nat,runv:H.runv,cyc:H.cyc};H.nat=H.runv=H.cyc=null;const avant=__anim.selfTest({rv});Object.assign(H,s);out.runs[rv]={avant,apres:__anim.selfTest({rv})}}
    return out})()`);
  ws.close();ch.kill();srv.close();
  if(rep.err)throw new Error(rep.err);

  // 1. calibration
  const nat=rep.nat||{};ok(Object.keys(nat).length>=15,'calibration : au moins 15 clips mesurés',Object.keys(nat).length+' clips en '+rep.calMs+' ms');
  ok(Object.values(nat).every(v=>v>.8&&v<8),'calibration : vitesses naturelles plausibles (0,8 à 8 m/s)',Object.entries(nat).map(([k,v])=>k+' '+v.toFixed(2)).join(', '));
  ok(rep.calMs<400,'calibration : moins de 400 ms au chargement',rep.calMs+' ms');
  ok(rep.runv&&!rep.runv.includes('run0'),'courses trop lentes (run0) écartées',String(rep.runv));
  // 2. glissement et états
  const STATE={0:/^idle$/,1.2:/^walk$/,2:/^jog/,3:/^jog/,7:/^sprint$/,8:/^sprint$/};
  let sa=0,sb=0;
  for(const [rv,{avant,apres}] of Object.entries(rep.runs)){
    console.log(`\n${rv} — glissement des pieds au sol (m/s), sans → avec calibration :`);
    for(let i=0;i<apres.vitesses.length;i++){const a=avant.vitesses[i],b=apres.vitesses[i];console.log(`  ${String(b.v).padStart(3)} m/s  ${a.glissement.toFixed(2).padStart(5)} → ${b.glissement.toFixed(2).padStart(5)}   état ${b.dominant}`);if(b.v>0){sa+=a.glissement;sb+=b.glissement}
      const lim=b.v<=6?.8:1.2;ok(b.glissement<lim,`${rv} à ${b.v} m/s : glissement < ${lim} m/s`,b.glissement.toFixed(2));
      if(STATE[b.v])ok(STATE[b.v].test(b.dominant),`${rv} à ${b.v} m/s : état ${STATE[b.v]}`,b.dominant)}
    ok(apres.sautMaxPoids<.2,`${rv} : transitions sans saut de poids (rampe 0 → 8 → 0 m/s)`,'saut max '+apres.sautMaxPoids)}
  const gain=1-sb/sa;ok(gain>.4,'glissement moyen réduit d\'au moins 40 % par rapport à sans calibration',(gain*100).toFixed(0)+' %');
  console.log('');let fail=0;for(const c of checks){console.log(`${c.ok?'OK   ':'ÉCHEC'} ${c.label}${c.detail?'  ('+c.detail+')':''}`);if(!c.ok)fail++}
  console.log(`\n${checks.length-fail}/${checks.length} vérifications réussies`);process.exit(fail?1:0)
})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
