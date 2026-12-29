#!/usr/bin/env node
/* Tests de la physique du ballon et de l'interaction joueur-ballon (F2A Football Arena 27)
   Usage : node outils/tests/test_ballon.js [chemin/index.html]   (Node 22 et Chrome ; variable CHROME pour un chemin précis)
   1. Physique pure (window.__ball.sim, fonction ballStep du jeu, pas fixe 1/120 s) : roulement, pelouse mouillée, gravité,
      rebond, freinage de l'air, effet (Magnus), déterminisme.
   2. Deux matchs IA contre IA joués image par image : ancienne conduite (ballon collé au joueur) puis conduite physique.
      On mesure l'écart de vitesse ballon/joueur, la distance, les touches au contact du pied, les pertes, et qu'une frappe
      ne donne qu'une impulsion au ballon. */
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
  await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('fcstar27',JSON.stringify({intro:false}))}catch(e){};window.__errs=[];(()=>{let a="+SEED+";window.__graine=()=>{a="+SEED+"};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();addEventListener('error',e=>window.__errs.push(String(e.message)))"});
  await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Date.now()}`});
  const rep=await ev(`(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200));if(!window.__ball)return{err:'window.__ball absent'};
    const B=__ball,out={};
    // 1. physique pure (ballStep), sans match : déterministe
    out.roll=B.sim({vx:10});out.rollPluie=B.sim({vx:10,kf:.5});out.lob=B.sim({vz:8,sec:3});out.drop=B.sim({z:2,sec:4});
    out.air=B.sim({z:500,vx:25,sec:1});out.magnus=B.sim({vx:20,spin:1,z:100,sec:1});out.det=[JSON.stringify(B.sim({vx:13,vy:4,vz:6,spin:.6})),JSON.stringify(B.sim({vx:13,vy:4,vz:6,spin:.6}))];
    // 2. match IA image par image : conduite physique puis ancienne conduite (ballon collé) pour comparer
    // 2. clips de frappe : pied, instant et point de contact mesurés ; clips en miroir pour l'autre pied
    {const H=__anim.HM;out.kc=H.kc;out.kf=H.kf}
    // pied de frappe (règles de jeu), sur un joueur posé devant le ballon
    // matchs reproductibles, comme dans test_animation : boucle temps réel arrêtée par run(0) (nombre d'images variable selon la machine), hasard remis à la graine
    __fc.cfg.dur=20;__graine();__fc.startGame();__anim.run(0);await new Promise(r=>setTimeout(r,800));__graine();{const G=__fc.G,b=G.ball,p=G.A.pl[9],sav=[p.x,p.y,p.fx,p.fy,b.x,b.y];p.fx=1;p.fy=0;b.x=p.x+.4;b.y=p.y;const R=[];
      for(const pf of['R','L']){p.pfoot=pf;R.push([pf,B.shotFoot(p,-.5,'place'),B.shotFoot(p,.5,'place')])}p.pfoot=null;const feet=B.feet();out.sf=R;out.left=feet.split('').filter(c=>c==='L').length/feet.length;out.feetDet=feet===B.feet();[p.x,p.y,p.fx,p.fy,b.x,b.y]=sav}
    // 3. passe lobée vers un receveur seul, dos au but adverse : amorti orienté, il se retourne vers l'attaque
    {const G=__fc.G,res=[];__anim.noGL=true;__anim.run(3,30);for(let k=0;k<8;k++){const A=G.A,dir=A.dir;G.phase='play';G.koPass=null;G.ko=null;G.kq=null;const ps=A.pl.filter(p=>p.role!=='GK'),pa=ps[5],r=ps[9];
      for(const t of G.teams)for(const p of t.pl){p.vx=p.vy=0;p.stun=0;p.anim=null;if(p!==pa&&p!==r&&p.role!=='GK'){p.x=52.5-dir*30;p.y=10+((p.i*7)%50)}}
      pa.x=dir>0?40:65;pa.y=34;r.x=pa.x+dir*(24+(k%4)*3);r.y=24+(k%3)*8;pa.fx=dir;pa.fy=0;r.fx=-dir;r.fy=0;r.ctlT=-9;{const df=G.B.pl.filter(p=>p.role!=='GK')[2];df.x=r.x+dir*7;df.y=r.y>34?r.y-14:r.y+14}const b=G.ball;Object.assign(b,{x:pa.x+dir*.4,y:pa.y,z:0,vx:0,vy:0,vz:0,owner:null,target:null});B.possess(pa);B.passTo(pa,r,'lob');
      let cush=false,face=null;const t0=G.time;for(let i=0;i<120;i++){__anim.run(1/30,30);if(r.anim&&/chestc|thighc|headc/.test(r.anim.n)&&r.anim.t>t0)cush=true;if(b.owner===r&&G.time-(b.pT||0)>.7){face=r.fx*dir;break}if(G.phase!=='play'||(b.owner&&b.owner!==r))break}
      res.push({own:b.owner===r,cush,face})}out.lobp=res}
    __fc.cfg.dur=3;    const match=async free=>{for(const k in B.DRS)B.DRS[k]=0;for(const k in B.KST)B.KST[k]=0;for(const k in B.KFS)B.KFS[k]=0;window.__fpl=free?[]:null;__graine();__fc.startGame();__anim.run(0);await new Promise(r=>setTimeout(r,1500));__graine();const G=__fc.G;B.free=free;__anim.noGL=true;__anim.ADBG.on=false;__anim.ADBG.toggle();
      const R={n:0,dv:0,d:0,dmax:0,chg:0,lost:0,t:0};let po=null;const A=__anim.ADBG,tk=A.tick.bind(A);
      A.tick=function(dt){tk(dt);if(!(dt>0)||G.phase!=='play')return;R.t+=dt;const b=G.ball,o=b.owner;if(o!==po){if(po&&o&&o.team!==po.team)R.chg++;po=o}if(b.lost&&G.time-b.lost<dt)R.lost++;
        if(!o||o.role==='GK'||o.locked||o.hand)return;const sp=Math.hypot(o.vx,o.vy);if(sp<1)return;const d=Math.hypot(b.x-o.x,b.y-o.y);R.n++;R.dv+=Math.hypot(b.vx-o.vx,b.vy-o.vy);R.d+=d;R.dmax=Math.max(R.dmax,d)};
      G.rb=null; // pas de ralenti après un but : sa transition attend une minuterie réelle, que run() ne laisse pas passer, et le match resterait figé
      __anim.run(170,30);A.tick=tk;const st=__anim.stats();__anim.ADBG.toggle();return{phase:G.phase,dv:R.dv/R.n,d:R.d/R.n,dmax:R.dmax,chgMin:R.chg/R.t*60,lostMin:R.lost/R.t*60,touche:st.touche,kick:st.kick,DRS:{...B.DRS},KST:{...B.KST},KFS:{...B.KFS},fpl:(window.__fpl||[]).map(x=>x[0]).sort((x,y)=>x-y)}};
    out.colle=await match(false);out.libre=await match(true);out.errs=window.__errs||[];return out})()`);
  ws.close();ch.kill();srv.close();
  if(rep.err)throw new Error(rep.err);
  const f2=x=>x==null?'-':(+x).toFixed(2);
  // physique
  console.log(`Roulement à 10 m/s : arrêt à ${f2(rep.roll.dist)} m en ${f2(rep.roll.arret)} s (pluie ${f2(rep.rollPluie.dist)} m)`);
  ok(rep.roll.dist>13&&rep.roll.dist<18&&rep.roll.arret!=null,'roulement : 10 m/s s\'arrête entre 13 et 18 m',f2(rep.roll.dist)+' m');
  ok(rep.rollPluie.dist>rep.roll.dist,'roulement : roule plus loin sur pelouse mouillée',f2(rep.rollPluie.dist)+' > '+f2(rep.roll.dist));
  ok(Math.abs(rep.lob.vol-1.63)<.05&&Math.abs(rep.lob.zmax-3.27)<.06,'vol : ballon lancé à 8 m/s vers le haut, 1,63 s et 3,27 m (gravité 9,8)',f2(rep.lob.vol)+' s, '+f2(rep.lob.zmax)+' m');
  ok(rep.drop.pics.length&&Math.abs(rep.drop.pics[0]-.245)<.05&&rep.drop.rebonds<6&&rep.drop.z===0,'rebond : lâché de 2 m, remonte à ~0,25 m (restitution 0,35) puis s\'arrête',(rep.drop.pics||[]).map(f2).join(', ')+' m, '+rep.drop.rebonds+' rebonds');
  ok(Math.abs(rep.air.x-22.7)<.6,'air : 25 m/s en vol, freinage de l\'air sur 1 s',f2(rep.air.x)+' m parcourus');
  ok(rep.magnus.y>1&&Math.abs(rep.magnus.spin)<1,'effet : un ballon brossé (effet +1) courbe vers la droite du tireur et l\'effet s\'amortit',f2(rep.magnus.y)+' m d\'écart, effet restant '+f2(rep.magnus.spin));
  ok(rep.det[0]===rep.det[1],'déterminisme : deux simulations identiques donnent le même résultat','');
  // pied de frappe
  const kf=rep.kf||{},kc=rep.kc||{};const f3=x=>x==null?'-':(+x).toFixed(3);
  console.log(`\nClips de frappe (pied, contact en s, point de contact de l'orteil) :`);for(const n in kf)console.log(`  ${n.padEnd(9)} ${kf[n].f}  ${f2(kc[n])} s  avant ${f2(kf[n].tz)} m, côté ${f2(kf[n].tx)} m`);
  const mir=['pass','sideK','strike','strike2','strikeO','powerK'].filter(n=>kf[n]&&kf[n+'M']);
  ok(['pass','sideK','strike','strike2','strikeO','powerK'].every(n=>kc[n]!=null),'clips de frappe : instant de contact trouvé pour chaque clip de passe et de tir (le geste n\'est plus coupé)',Object.keys(kc).join(' '));
  ok(mir.length===6&&mir.every(n=>kf[n].f!==kf[n+'M'].f&&Math.abs(kf[n].tx+kf[n+'M'].tx)<.02&&Math.abs(kf[n].tz-kf[n+'M'].tz)<.02),'clips en miroir : l\'autre pied, point de contact symétrique (< 2 cm)',mir.map(n=>n+' '+kf[n].f+'/'+kf[n+'M'].f+' '+f3(kf[n].tx+kf[n+'M'].tx)).join(', '));
  const sf=rep.sf||[];const sfOk=sf.length===2&&sf[0][1].f==='R'&&sf[0][1].spin===-.5&&sf[0][2].f==='R'&&Math.abs(sf[0][2].spin-.3)<1e-9&&sf[1][1].f==='L'&&Math.abs(sf[1][1].spin+.3)<1e-9&&sf[1][2].f==='L'&&sf[1][2].spin===.5;
  ok(sfOk,'enroulé : intérieur du pied fort si l\'effet lui va (droitier vers sa gauche), sinon extérieur avec moins d\'effet',JSON.stringify(sf));
  ok(rep.left>.08&&rep.left<.45&&rep.feetDet,'pied fort : une minorité de gauchers, toujours le même pied pour un joueur',Math.round(rep.left*100)+' % de gauchers');
  {const L=rep.lobp||[],kept=L.filter(e=>e.own).length,cu=L.filter(e=>e.cush),fm=cu.filter(e=>e.face!=null);const avg=fm.length?fm.reduce((a,e)=>a+e.face,0)/fm.length:null;
    console.log(`\nPasses lobées vers un receveur seul : ${kept}/${L.length} gardées, ${cu.length} amortis, orientation après contrôle ${f2(avg)} (1 = face au but adverse)`);
    ok(kept>=L.length-1&&cu.length>=3&&avg>.5,'passe lobée : amorti orienté, le receveur se retourne vers le but adverse',kept+'/'+L.length+' gardées, orientation '+f2(avg))}
  // match
  const a=rep.colle,b=rep.libre;
  console.log(`\nMatch IA (170 s), ballon collé → conduite physique :`);
  console.log(`  écart de vitesse ballon/joueur ${f2(a.dv)} → ${f2(b.dv)} m/s ; distance moyenne ${f2(a.d)} → ${f2(b.d)} m (max ${f2(b.dmax)})`);
  console.log(`  touches : ${b.DRS.c} au contact du pied, ${b.DRS.f} forcées, ${b.DRS.v} de virage ; pied-ballon à la touche ${f2(a.touche&&a.touche.pied)} → ${f2(b.touche&&b.touche.pied)} m`);
  console.log(`  changements de possession/min ${f2(a.chgMin)} → ${f2(b.chgMin)} ; touches trop longues/min ${f2(b.lostMin)}`);
  console.log(`  frappes : ${b.KST.q} élans, ${b.KST.r} départs au contact, ${b.KST.i} départs immédiats, ${b.KST.over} élans écrasés`);
  ok(b.dv>.6&&a.dv<.3,'conduite : le ballon a sa propre vitesse (n\'est plus collé au joueur)',f2(a.dv)+' → '+f2(b.dv)+' m/s');
  ok(b.d>.3&&b.d<1&&b.dmax<2.7,'conduite : ballon entre 0,3 et 1 m du joueur en moyenne, jamais au-delà de 2,7 m',f2(b.d)+' m, max '+f2(b.dmax));
  ok(b.DRS.c>=(b.DRS.c+b.DRS.f)*.85,'conduite : au moins 85 % des touches partent au contact du pied',b.DRS.c+' / '+(b.DRS.c+b.DRS.f));
  ok(b.touche&&b.touche.pied<.3,'conduite : pied-ballon à la touche < 0,3 m',f2(b.touche&&b.touche.pied)+' m');
  {const L=b.fpl||[],med=L.length?L[L.length>>1]:null;console.log(`  prises de balle : ${L.length}, orteil-ballon au premier contact (médiane) ${f2(med)} m`);
  ok(L.length>=10&&med<.9,'récupération : le ballon garde sa course jusqu\'au pied (orteil-ballon au premier contact < 0,9 m en médiane ; depuis la v28.57 le contrôle ramène ensuite le ballon au pied)',f2(med)+' m sur '+L.length)}
  ok(b.lostMin<1,'conduite : moins d\'une touche trop longue par minute',f2(b.lostMin));
  ok(b.chgMin<6,'jeu : changements de possession dans la plage habituelle (< 6 par minute ; très variable d\'un match à l\'autre)',f2(a.chgMin)+' → '+f2(b.chgMin)+' /min');
  ok(b.KST.q===b.KST.r+b.KST.i+b.KST.over||b.KST.q===b.KST.r+b.KST.i+b.KST.over+1,'frappes : une seule impulsion par frappe (chaque élan part une fois)',JSON.stringify(b.KST));
  ok(b.kick&&b.kick.pied<.3,'frappes : pied au ballon à l\'image qui suit le départ (< 0,3 m)',f2(b.kick&&b.kick.pied)+' m');
  const fd=b.KST.fn?b.KST.fd/b.KST.fn:null;console.log(`  pied de frappe : ${b.KFS.L} du gauche, ${b.KFS.R} du droit, ${b.KFS.mir} clips en miroir, ${b.KFS.weak} du pied faible ; orteil-ballon au départ ${f2(fd)} m, ${b.KST.hit}/${b.KST.fn} départs au contact`);
  ok(b.KFS.L>0&&b.KFS.R>0&&b.KFS.mir>0,'pied de frappe : les deux pieds sont utilisés en match',b.KFS.L+' G, '+b.KFS.R+' D');
  ok(fd!=null&&fd<.24&&b.KST.hit>=b.KST.fn*.8,'pied de frappe : son orteil touche le ballon au départ (< 0,24 m en moyenne, 80 % au contact)',f2(fd)+' m, '+b.KST.hit+'/'+b.KST.fn);
  ok(b.phase!=='end'&&!(rep.errs||[]).length,'aucune erreur pendant 2 × 170 s de jeu',(rep.errs||[]).join(' | '));
  console.log('');let fail=0;for(const c of checks){console.log(`${c.ok?'OK   ':'ÉCHEC'} ${c.label}${c.detail?'  ('+c.detail+')':''}`);if(!c.ok)fail++}
  console.log(`\n${checks.length-fail}/${checks.length} vérifications réussies`);process.exit(fail?1:0)
})().catch(e=>{console.error('ERREUR',e.message);process.exit(2)});
