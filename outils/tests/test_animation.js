#!/usr/bin/env node
/* Tests de l'animation des joueurs (F2A Football Arena 27)
   Usage : node outils/tests/test_animation.js [chemin/index.html]
   Il faut Node 22 ou plus et Chrome (variable CHROME pour un chemin précis).
   Le script sert le jeu en local, l'ouvre dans Chrome sans fenêtre, et appelle window.__anim.selfTest() :
   un joueur seul court à vitesse imposée et on mesure le glissement de ses pieds au sol,
   le clip dominant (états de locomotion) et le plus grand saut de poids d'une image à l'autre.
   Puis deux matchs IA contre IA joués image par image (window.__anim.run) mesurent la distance pied-ballon
   au départ des frappes, à chaque touche de dribble, et le glissement des pieds en jeu,
   d'abord avec l'ancien comportement (sans calibration ni synchronisation), puis avec. */
/* hasard reproductible : Math.random de la page remplacé par mulberry32(SEED) ; SEED=1 par défaut, SEED=aleatoire pour l'ancien comportement */
const SEED=process.env.SEED==='aleatoire'?Math.floor(Math.random()*1e9):(+process.env.SEED||1);
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),HTML=path.resolve(process.argv[2]||path.join(ROOT,'index.html'));
const CHROMES=[process.env.CHROME,'google-chrome','chromium','chromium-browser','C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const PORT=8000+Math.floor(Math.random()*900),DBG=9300+Math.floor(Math.random()*500);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* type MIME obligatoire : Chrome refuse un module ES (<script type="module">) servi sans type JavaScript */
const MIME={'.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
  if(u==='/'||u==='/index.html'){let s=fs.readFileSync(HTML,'utf8');r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(s)}
  const f=path.join(path.dirname(HTML),u);if(f.startsWith(path.dirname(HTML))&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});return r.end(fs.readFileSync(f))}
  r.writeHead(404);r.end()}).listen(PORT,'127.0.0.1');

function launch(){for(const c of CHROMES){try{const p=spawn(c,['--headless=new','--no-sandbox','--remote-debugging-port='+DBG,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1280,720','about:blank'],{stdio:'ignore'});p.on('error',()=>{});return p}catch(e){}}throw new Error('Chrome introuvable (variable CHROME)')}

const checks=[];const ok=(cond,label,detail)=>{checks.push({ok:!!cond,label,detail});return cond};

(async()=>{const ch=launch();let tabs;for(let i=0;i<60&&!tabs;i++){try{tabs=await (await fetch(`http://127.0.0.1:${DBG}/json`)).json()}catch(e){await sleep(250)}}
  if(!tabs)throw new Error('Chrome ne répond pas');const t=tabs.find(x=>x.type==='page');const ws=new WebSocket(t.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id;P[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:300000});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception.description);return r.result.result.value};
  // volet TV désactivé : sinon, après un but, le ralenti attend un setTimeout qui ne part jamais dans la boucle synchrone __anim.run() : le match restait figé en phase « goal »
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('fcstar27',JSON.stringify({intro:false}))}catch(e){};window.__errs=[];(()=>{let a="+SEED+";window.__graine=()=>{a="+SEED+"};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();addEventListener('error',e=>window.__errs.push(String(e.message)))"});
  await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Date.now()}`});
  const rep=await ev(`(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200));if(!window.__anim)return{err:'window.__anim absent'};
    const H=__anim.HM,out={calMs:H.calMs,nat:H.nat,cyc:H.cyc&&Object.fromEntries(Object.entries(H.cyc).map(([k,c])=>[k,c.c])),runv:H.runv,runs:{}};
    for(const rv of ['runStd','run2','runB']){const s={nat:H.nat,runv:H.runv,cyc:H.cyc};H.nat=H.runv=H.cyc=null;const avant=__anim.selfTest({rv});Object.assign(H,s);out.runs[rv]={avant,apres:__anim.selfTest({rv})}}
    out.ik=__anim.selfTest({rv:'runStd',ik:true});
    out.dirs={};for(const d of [45,-45,90,-90,135,-135,180]){const r=__anim.selfTest({rv:'runStd',ang:d*Math.PI/180,speeds:[1.5,2.5,3.5]});out.dirs[d]=r.err?r:r.vitesses}
    // match IA contre IA image par image (30 i/s, sans dessin GPU) : sans puis avec synchronisation ballon-pied
    // match reproductible : boucle temps réel arrêtée par run(0) (nombre d'images variable selon la machine), hasard remis à la graine avant le départ
    // les deux équipes à l'IA (human=0) : sinon le joueur commandé, sans touche appuyée, garde le ballon sur place des dizaines de secondes
    __fc.cfg.dur=3;const match=async off=>{__graine();const sv={nat:H.nat,cyc:H.cyc,runv:H.runv};if(off)H.nat=H.cyc=H.runv=null;__anim.setAnchor(!off);__anim.setIK(!off);__fc.startGame();__anim.run(0);const G=__fc.G;await new Promise(r=>setTimeout(r,1500));__graine();G.A.human=0;G.ctl=[];G.kwOff=G.drOff=off;__anim.noGL=true;__anim.ADBG.on=false;__anim.ADBG.toggle();__anim.run(170,30);const st=__anim.stats();Object.assign(H,sv);return{phase:G.phase,score:[G.A.score,G.B.score],...st}};
    out.match={sans:await match(true),avec:await match(false)};out.errs=window.__errs||[];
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
  // 2 bis. déplacements dans les 8 directions (corps tourné vers l'avant, déplacement à l'angle donné ; + = vers la droite)
  const DSTATE={45:/^jogFR$/,'-45':/^jogFL$/,90:/^strafeR$/,'-90':/^strafeL$/,'-135':/^jogBL$/,180:/^jogB$/,135:/^(jogBLM|jogB|strafeR)$/};
  console.log('\nDéplacements en biais, de côté et en arrière (runStd) — glissement à 1,5 / 2,5 / 3,5 m/s :');
  for(const [d,V] of Object.entries(rep.dirs||{})){if(V.err){ok(false,'direction '+d+'°',V.err);continue}console.log(`  ${String(d).padStart(4)}°  ${V.map(x=>x.glissement.toFixed(2)).join(' / ')}   état ${V[1].dominant}`);
    const lim=d==='135'?1.5:1;ok(V.every(x=>x.glissement<lim),`direction ${d}° : glissement < ${lim} m/s jusqu'à 3,5 m/s`,V.map(x=>x.glissement.toFixed(2)).join(' / '));
    ok(DSTATE[d].test(V[1].dominant),`direction ${d}° : clip ${DSTATE[d]}`,V[1].dominant)}
  // 2 ter. verrouillage des pieds par IK : un pied posé ne doit presque plus bouger, à toutes les vitesses
  if(rep.ik&&!rep.ik.err){console.log('\nAvec IK des pieds (runStd) : '+rep.ik.vitesses.map(x=>x.v+' m/s '+x.glissement.toFixed(2)).join(', '));
    ok(rep.ik.vitesses.every(x=>x.glissement<.15),'IK : glissement < 0,15 m/s à toutes les vitesses',rep.ik.vitesses.map(x=>x.glissement.toFixed(2)).join(' / '))}else ok(false,'IK : selfTest',rep.ik&&rep.ik.err)
  // 3. ballon et pied (frappes, passes, dribble) en match
  const M=rep.match;if(M){const a=M.sans,b=M.avec;
    console.log(`\nMatch IA (170 s) — distance pied-ballon quand le ballon part : ${a.kick?a.kick.pied.toFixed(2):'-'} → ${b.kick?b.kick.pied.toFixed(2):'-'} m (élan ${b.kick?b.kick.elanMs.toFixed(0):'-'} ms, ${b.kick?b.kick.n:0} frappes)`);
    console.log(`Match IA — distance pied-ballon à chaque touche de dribble : ${a.touche?a.touche.pied.toFixed(2):'-'} → ${b.touche?b.touche.pied.toFixed(2):'-'} m (${b.touche?b.touche.n:0} touches)`);
    ok(b.kick&&b.kick.n>=8,'match : au moins 8 frappes ou passes mesurées',b.kick&&b.kick.n);
    ok(b.kick&&b.kick.pied<.25,'match : le pied touche le ballon quand il part (< 0,25 m)',b.kick&&b.kick.pied.toFixed(2)+' m');
    ok(a.kick&&b.kick&&b.kick.pied<a.kick.pied*.7,'match : distance pied-ballon au départ réduite d\'au moins 30 %',a.kick&&b.kick&&(a.kick.pied.toFixed(2)+' → '+b.kick.pied.toFixed(2)));
    ok(b.kick&&b.kick.elanMs>40&&b.kick.elanMs<220,'match : élan de frappe entre 40 et 220 ms',b.kick&&b.kick.elanMs.toFixed(0)+' ms');
    ok(b.touche&&b.touche.pied<.3,'match : touches de dribble près du pied (< 0,3 m)',b.touche&&b.touche.pied.toFixed(2)+' m');
    console.log(`Match IA — glissement moyen des pieds au sol (joueurs > 2,5 m/s, virages compris) : ${a.glisse.toFixed(2)} → ${b.glisse.toFixed(2)} m/s`);
    ok(b.glisse<a.glisse*.75,'match : glissement des pieds réduit d\'au moins 25 % en conditions de jeu',a.glisse.toFixed(2)+' → '+b.glisse.toFixed(2)+' m/s');
    ok(b.glisse<.9,'match : glissement moyen des pieds au sol sous 0,9 m/s (ancrage + IK des pieds ; 0,7 à 0,8 selon le match)',b.glisse.toFixed(2)+' m/s');
    ok(b.phase!=='end'&&!(rep.errs||[]).length,'match : aucune erreur pendant 2 × 170 s de jeu',(rep.errs||[]).join(' | '))}
  const gain=1-sb/sa;ok(gain>.4,'glissement moyen réduit d\'au moins 40 % par rapport à sans calibration',(gain*100).toFixed(0)+' %');
  console.log('');let fail=0;for(const c of checks){console.log(`${c.ok?'OK   ':'ÉCHEC'} ${c.label}${c.detail?'  ('+c.detail+')':''}`);if(!c.ok)fail++}
  console.log(`\n${checks.length-fail}/${checks.length} vérifications réussies`);process.exit(fail?1:0)
})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
