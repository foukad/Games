#!/usr/bin/env node
/* Tests déterministes des reprises de jeu (P1.4-A) : l'attente d'un joueur encore dans un but est bornée par reprise.
   Usage : node outils/tests/test_reprises.js [chemin/index.html]   (Node 22 ou plus et Chrome, variable CHROME pour un chemin précis)
   MATCHS=100 ajoute les matchs témoins IA contre IA France-Brésil, graines 1000 et suivantes (GRAINE pour changer la première). */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),HTML=path.resolve(process.argv[2]||path.join(ROOT,'index.html')),DIR=path.dirname(HTML);
const CHROME=process.env.CHROME||'google-chrome',MATCHS=+process.env.MATCHS||0,GRAINE=+process.env.GRAINE||1000;
const PORT=20000+process.pid%10000,DBG=PORT+10000,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=u==='/'?HTML:path.join(DIR,u);
  if(f.startsWith(DIR)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});return r.end(fs.readFileSync(f))}
  r.writeHead(404);r.end()}).listen(PORT,'127.0.0.1');

/* code exécuté dans la page : le vrai step() du jeu à 120 Hz, sans dessin */
async function page(){
  const L=await import('/js/core/loop.js'),{cfg,FC_API}=await import('/js/main.js').then(()=>({cfg:__fc.cfg,FC_API:__fc})),h=1/120;
  const {TEAMS}=await import('/js/data/teams.js');
  cfg.a=TEAMS.findIndex(t=>t.c==='FRA');cfg.b=TEAMS.findIndex(t=>t.c==='BRA');cfg.mode='cpu';cfg.diff=1;cfg.dur=3;cfg.wx='beau';cfg.tod='jour';
  const debut=g=>{__graine(g);L.startGame();__anim.run(0);const G=FC_API.G;G.lu=null;for(const t of G.teams){t.human=false;t.ctrl=null}G.ctl=[];__graine(g);return G};
  const pas=()=>{const G=FC_API.G;if(G.rpS)__anim.run(0);L.step(h,false)};
  window.T={L,debut,h,get G(){return FC_API.G},
    /* reprise jouée jusqu'au tir ; tous les `periode` s, un adversaire est remis dans le but pendant 1 image (il en ressort, puis y retourne) */
    reprise({type='free',cote=1,periode=0,x=60,y=20,avant,garde,max=30}={}){const G=garde?FC_API.G:debut(7),tm=cote>0?G.A:G.B;if(avant)avant(G,tm);
      const X=v=>tm.dir>0?v:105-v;L.setPiece(tm,type,X(x),y);const tk=G.ball.owner,q=(tm===G.A?G.B:G.A).pl[5],bx=X(x);let t=0,dmin=99,tenu=0;
      while(t<max&&G.phase==='play'&&G.ball.owner===tk&&tk.locked){if(periode&&Math.round(t/h)%Math.round(periode/h)===0){q.x=X(105.5);q.y=34;q.vx=q.vy=0}
        L.step(h,false);t+=h;if(tk.spHold)tenu+=h;if(tk.locked)for(const o of q.team.pl)if(o.role!=='GK')dmin=Math.min(dmin,Math.hypot(o.x-bx,o.y-y))}
      return{t:+t.toFixed(3),tenu:+tenu.toFixed(3),dmin:+dmin.toFixed(2),phase:G.phase,half:G.half,joue:!tk.locked}},
    /* temps additionnel écoulé pendant la reprise : la période ne finit qu'après le tir */
    fin({cote,half,periode}){const r=T.reprise({cote,periode,avant:G=>{G.half=half;G.t=half===1?G.dur/2+1:G.dur+1;G.add1=0;if(half===2)G.add2=0}}),G=FC_API.G;
      let t=0;while(t<40&&G.phase==='play'){L.step(h,false);t+=h}return{...r,apres:+t.toFixed(2),fin:G.phase}},
    match(g){const G=debut(g);let t=0,cur=null,c0=0,maxR=null,maxT=0;
      while(G.phase!=='end'&&t<1500){if(G.rpS||G.lu)__anim.run(0.034,30);else L.step(h,Math.round(t/h)%4===0);t+=h;
        const s=G.phase==='play'?G.spOn:null;if(s!==cur){cur=s;c0=t}if(s&&t-c0>maxT){maxT=t-c0;maxR=s.type+' '+s.tm.T.c}if(maxT>120)break}
      return{g,phase:G.phase,score:G.A.score+'-'+G.B.score,t:Math.round(t),maxT:+maxT.toFixed(2),maxR}}};
}
(async()=>{const ch=spawn(CHROME,['--headless=new','--no-sandbox','--remote-debugging-port='+DBG,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=640,360','about:blank'],{stdio:'ignore'});
  let tabs;for(let i=0;i<80&&!tabs;i++){try{tabs=await(await fetch(`http://127.0.0.1:${DBG}/json`)).json()}catch(e){await sleep(250)}}if(!tabs)throw new Error('Chrome ne répond pas');
  const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),P={};let id=0;ws.onmessage=m=>{const d=JSON.parse(m.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{P[++id]=r;ws.send(JSON.stringify({id,method,params}))});
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception.description);return r.result.result.value};
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('fcstar27',JSON.stringify({intro:false}))}catch(e){};(()=>{let a=1;window.__graine=g=>{a=g};Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})()"});
  const charge=async()=>{await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Math.random()}`});await sleep(300);
    await ev("(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200))})()");await ev(`(${page})()`)};
  const match=async g=>{await charge();return ev(`T.match(${g})`)}; // page neuve à chaque match : aucun état hérité du précédent
  await charge();
  let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+'  ('+JSON.stringify(d)+')');if(!c)fails++};
  const cas=(f,o)=>ev(`T.${f}(${JSON.stringify(o)})`),BORNE=4+2.2+.1; // attente maximale + élan du tireur CPU sur coup franc
  for(const cote of[1,-1]){const m=cote>0?'but de droite':'but de gauche (miroir)';let r;
    r=await cas('reprise',{cote});ok(r.joue&&r.tenu===0&&r.t<2.3&&r.dmin>=9,`${m} : reprise normale, sans attente, distance de 9,15 m gardée`,r);
    r=await cas('reprise',{cote,periode:99});ok(r.joue&&r.tenu>0&&r.t<2.3+r.tenu&&r.dmin>=9,`${m} : une seule sortie du but, le tireur attend puis joue`,r);
    for(const periode of[1/120,.5,1,2]){r=await cas('reprise',{cote,periode});ok(r.joue&&r.tenu>0&&r.t<BORNE&&r.dmin>=9,`${m} : adversaire de nouveau dans le but toutes les ${+periode.toFixed(3)} s, attente bornée`,r)}
    r=await cas('reprise',{cote,periode:99,garde:true});ok(r.joue&&r.tenu>0,`${m} : reprise suivante, le budget d'attente repart de zéro`,r);
    for(const half of[1,2])for(const periode of[0,1]){r=await cas('fin',{cote,half,periode});ok(r.joue&&r.phase==='play'&&r.t<BORNE&&r.fin===(half===1?'half':'end'),`${m} : fin de période ${half} pendant la reprise${periode?' avec sorties répétées':''}, sifflée après le tir`,r)}}
  for(let g=GRAINE;g<GRAINE+MATCHS;g++)console.log(JSON.stringify(await match(g)));
  ws.close();ch.kill();srv.close();console.log(fails?fails+' échec(s)':'tous les tests réussis');process.exit(fails?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
