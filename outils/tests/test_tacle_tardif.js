#!/usr/bin/env node
/* Tacle glissé en retard (P1.4-D, lot 5) avec le vrai modèle 3D : distance entre les jambes affichées du tacleur et de la victime après le départ du ballon.
   Une faute exige un contact réel ; passer à côté n'en donne pas. Usage : node outils/tests/test_tacle_tardif.js [chemin/index.html]   (Node 22 et Chrome, variable CHROME) */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),HTML=path.resolve(process.argv[2]||path.join(ROOT,'index.html')),DIR=path.dirname(HTML);
const CHROME=process.env.CHROME||'google-chrome';
const PORT=20000+process.pid%10000,DBG=PORT+10000,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=u==='/'?HTML:path.join(DIR,u);
  if(f.startsWith(DIR)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});return r.end(fs.readFileSync(f))}
  r.writeHead(404);r.end()}).listen(PORT,'127.0.0.1');


async function page(){
  const L=await import('/js/core/loop.js'),Bm=await import('/js/physics/ball.js'),{cfg,FC_API}=await import('/js/main.js').then(()=>({cfg:__fc.cfg,FC_API:__fc}));
  const {TEAMS}=await import('/js/data/teams.js');cfg.a=TEAMS.findIndex(t=>t.c==='FRA');cfg.b=TEAMS.findIndex(t=>t.c==='BRA');cfg.mode='cpu';cfg.diff=1;cfg.dur=3;cfg.wx='beau';cfg.tod='jour';
  const V=new THREE.Vector3(),seg=(p,A,B)=>{const g=n=>{p.m3.B[n].getWorldPosition(V);return[V.x+52.5,V.z+34,V.y]},a=g(A),b=g(B);return[a,b]};
  // distance exacte entre deux segments d'os (des points espacés de 10 cm la surestimaient)
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cl=x=>Math.max(0,Math.min(1,x)),dseg=([p,p2],[q,q2])=>{const u=p2.map((x,i)=>x-p[i]),w=q2.map((x,i)=>x-q[i]),r=p.map((x,i)=>x-q[i]),a=dot(u,u)||1e-9,e=dot(w,w)||1e-9,b=dot(u,w),c=dot(u,r),f=dot(w,r),D=a*e-b*b;
    let S=D>1e-9?cl((b*f-c*e)/D):0,t=(b*S+f)/e;if(t<0){t=0;S=cl(-c/a)}else if(t>1){t=1;S=cl((b-c)/a)}return Math.hypot(...r.map((x,i)=>x+u[i]*S-w[i]*t))};
  const jambes=p=>{p.m3.g.updateMatrixWorld(true);return['Left','Right'].flatMap(s=>[seg(p,s+'UpLeg',s+'Leg'),seg(p,s+'Leg',s+'Foot'),seg(p,s+'Foot',s+'ToeBase')])};
  __gel=true; // le banc avance seul : sans ce gel, les images de la page font bouger le match entre deux mesures (résultat selon la vitesse de la machine)
  __graine(1);L.startGame();__anim.run(0);const G0=FC_API.G;__anim.noGL=true;
  const PL=G0.teams.map(t=>t.pl.slice());
  window.T={G0,seul(c){const G=FC_API.G;__fixe=null;__nf=c.nf||0;__graine(c.g||5);
    // chaque glissade repart du même effectif : un tacleur averti deux fois sur les précédentes était exclu et ne glissait plus
    G.teams.forEach((t,i)=>{t.pl=PL[i].slice();for(const q of t.pl){Object.assign(q,{yc:0,inj:false,fat:0,slideHit:false});q.m3.g.visible=true}});G.yDue=null;G.cardShow=null;G.lu=null;if(G.rpS)__anim.run(0);for(const t of G.teams){t.human=false;t.ctrl=null}G.ctl=[];const tm=c.camp?G.B:G.A,at=c.camp?G.A:G.B,f=tm.pl[3],v=at.pl[9],m=at.pl[10],d=at.dir;
    Object.assign(G,{phase:'play',next:null,ko:null,koPass:null,spOn:null,spType:null,live:50,phaseT:0,t:20,adv:null,kq:null,lastSP:-9,injP:null});G.add1=null;
    for(const t of G.teams)for(const q of t.pl)Object.assign(q,{x:t.dir>0?8:97,y:3+q.i*.9,vx:0,vy:0,stun:99,slide:0,cool:0,locked:false,anim:null,dec:99});
    const vit=c.v??5;Object.assign(v,{x:52.5-d*5,y:34,vx:d*vit,vy:0,fx:d,fy:0,stun:0,dec:99});Object.assign(m,{x:v.x+d*16,y:34+(c.lat??8),stun:0});
    Object.assign(G.ball,{x:v.x+d*.5,y:34,z:0,vx:d*vit,vy:0,vz:0,owner:v,touch:v,lastTeam:at,kicker:v,kt:G.time-9,target:null,offs:null,shot:false,dtO:null});
    const fo=tm.st.fo;let t0=null,ts=null,min=9,minC=9,tmin=0,lib=null,ballon=9,parti=false;const pousse=()=>{if(v.stun<=0&&v.slide<=0){v.dvx=d*vit;v.dvy=0}};
    // course 0,5 s, passe, puis glissade lancée c.del s après le départ du ballon
    const run=n=>{for(let i=0;i<n;i++){pousse();v.vx=v.stun>0?v.vx:d*vit;__anim.run(1/60)}};run(30);f.stun=0;Bm.passTo(v,m,'ground');const kt=G.time;
    for(let i=0;i<220;i++){if(v.stun<=0)v.vx=d*vit;const b=G.ball;if(lib==null&&!b.owner&&!G.kq&&Math.hypot(b.vx,b.vy)>1)lib=G.time;
      if(!parti){const a=c.ang*Math.PI/180,D=c.D;f.x=v.x+d*Math.cos(a)*D;f.y=v.y+Math.sin(a)*D;f.vx=v.vx*.8;f.vy=0;if(lib!=null&&G.time>=lib+c.del){parti=true;ts=G.time;f.cool=0;f.stun=0;const T=.2,tx=v.x+v.vx*T-f.x,ty=v.y-f.y;f.vx=tx?Math.sign(tx)*2:0;L.startSlide(f,tx,ty);__fixe=c.tir}}
      __anim.run(1/120);if(!parti)continue;if(f.slide<=0)break;
      minC=Math.min(minC,Math.hypot(f.x-v.x,f.y-v.y));ballon=Math.min(ballon,Math.hypot(f.x-b.x,f.y-b.y));const A=jambes(f),B=jambes(v);let q=9;for(const a of A)for(const e of B)q=Math.min(q,dseg(a,e));if(q<min){min=q;tmin=G.time-ts}if(G.phase!=='play')break}
    return{min:+min.toFixed(2),centre:+minC.toFixed(2),t:+tmin.toFixed(2),ballon:+ballon.toFixed(2),fautes:tm.st.fo-fo,anim:f.m3.one&&f.m3.one.n,av:!!(f.m3.B)}}};
}
(async()=>{const ch=spawn(CHROME,['--headless=new','--no-sandbox','--remote-debugging-port='+DBG,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=640,360','about:blank'],{stdio:'ignore'});
  let tabs;for(let i=0;i<80&&!tabs;i++){try{tabs=await(await fetch(`http://127.0.0.1:${DBG}/json`)).json()}catch(e){await sleep(250)}}if(!tabs)throw new Error('Chrome ne répond pas');
  const ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl),P={};let id=0;ws.onmessage=m=>{const d=JSON.parse(m.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{P[++id]=r;ws.send(JSON.stringify({id,method,params}))});
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception.description);return r.result.result.value};
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{if(!window.__gel)f(t)})}try{localStorage.setItem('fcstar27',JSON.stringify({intro:false}))}catch(e){};(()=>{let a=1;window.__graine=g=>{a=g};window.__fixe=null;Math.random=()=>{if(window.__fixe!=null&&(window.__nf=(window.__nf||0)+1)%8)return window.__fixe;a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})()"});
  const charge=async()=>{await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/?v=${Math.random()}`});await sleep(300);
    await ev("(async()=>{for(let i=0;i<150&&!(window.__anim&&__anim.HM.ok);i++)await new Promise(r=>setTimeout(r,200))})()");await ev(`(${page})()`)};
  const match=async g=>{await charge();return ev(`T.match(${g})`)}; // page neuve à chaque match : aucun état hérité du précédent
  await charge();
  let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};

  // tir .99 : aucune faute tirée, la glissade va au bout et on mesure le contact ; tir .2 : faute dès que la règle voit un contact
  const R=[];for(const camp of[0,1])for(const ang of[180,135,90,0])for(const D of[1.2,2])for(const del of[.15,.3,.5]){const o={camp,ang,D,del};
    // un tirage sur huit reste libre (voir __nf) : s'il siffle une faute ou empêche le tacle, la glissade n'est pas mesurable et on décale ce tirage
    // Même tirage pour la mesure et pour l'essai de faute ; jusqu'à quatre essais, car une faute reste une probabilité.
    let r,n=0;for(let nf=0;nf<8&&n<4;nf++){const m=await ev(`T.seul(${JSON.stringify({...o,tir:.99,nf})})`);if(m.fautes||m.centre===9)continue;n++;r={...o,...m,nf,sif:(await ev(`T.seul(${JSON.stringify({...o,tir:.2,nf})})`)).fautes};if(r.sif)break}R.push(r||{...o,fautes:1})}
  ok(R.every(r=>!r.fautes&&r.centre<9),'les 48 glissades sont mesurées jusqu’au bout');
  if(process.env.MESURES)for(const r of R)console.log(JSON.stringify(r));
  for(const camp of[0,1]){const L=R.filter(r=>r.camp===camp),F=L.filter(r=>r.sif),P=L.filter(r=>r.centre>=.95),N=`camp ${'AB'[camp]} : `;
    // limite connue de la règle (0,6 m entre les corps) : un tacle de face sifflé avec les jambes à 21 cm, d'axe à axe ; un seul écart de ce genre est toléré par camp
    ok(F.length>=6&&F.every(r=>r.sif===1&&r.min<.25)&&F.filter(r=>r.min>=.2).length<=1,N+'faute seulement si les jambes se touchent',`${F.length} fautes sur ${L.length} glissades, jambes à ${Math.max(...F.map(r=>r.min))} m au plus`);
    ok(P.length>=4&&P.every(r=>!r.sif),N+'proximité sans contact, aucune faute',`${P.length} glissades à côté`)}
  ws.close();ch.kill();srv.close();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
