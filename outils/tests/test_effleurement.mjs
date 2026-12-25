#!/usr/bin/env node
/* Tests déterministes du dernier contact quand le gardien effleure un tir (issue 48, P1.4-B1) : corner et non six mètres.
   Usage : node outils/tests/test_effleurement.mjs   (Node 22, sans navigateur : vrais ballPhys(), possess(), dead(), goal() et offside())
   JS=/chemin/js/ teste une autre version du jeu. */
let etat=1,tirages=0;Math.random=()=>{tirages++;etat=(Math.imul(1664525,etat)+1013904223)>>>0;return etat/4294967296}; // avant l'import : rnd = Math.random
// DOM neutre : n'importe quel élément accepte tout (rendu, menus et sons absents)
const el=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?h=>h==='number'?0:'':k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:k in t&&k!=='name'?t[k]:el,set:(t,k,v)=>{t[k]=v;return true},apply:()=>el,construct:()=>el}),rien=()=>{},faux=function(){return el};
for(const[k,v]of Object.entries({location:{search:'',href:'http://x/',hostname:'x',hash:''},localStorage:{getItem:()=>null,setItem:rien,removeItem:rien},navigator:{userAgent:'',platform:'',language:'fr',getGamepads:()=>[],maxTouchPoints:0},window:globalThis,self:globalThis,
  addEventListener:rien,removeEventListener:rien,scrollTo:rien,matchMedia:()=>({matches:true,addEventListener:rien}),requestAnimationFrame:()=>0,cancelAnimationFrame:rien,innerWidth:1280,innerHeight:720,devicePixelRatio:1,getComputedStyle:()=>el,fetch:()=>new Promise(rien),
  Image:faux,MutationObserver:faux,ResizeObserver:faux,screen:{},setTimeout:()=>0,setInterval:()=>0,document:new Proxy({},{get:(t,k)=>k==='hidden'?false:k==='activeElement'||k==='fonts'?null:k==='querySelectorAll'?()=>[]:el})}))
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
const J=process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href;
const L=await import(J+'core/loop.js'),S=await import(J+'core/state.js'),B=await import(J+'physics/ball.js'),A=await import(J+'animation/mixer.js'),{TEAMS}=await import(J+'data/teams.js');
globalThis.THREE=undefined;A.MX.st=A.HM.st='err';
const h=1/120,PW=105,PH=68;let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
Object.assign(S.cfg,{mode:'cpu',diff:1,dur:5,wx:'beau',tod:'jour',snd:false,voice:false,vox:false,a:TEAMS.findIndex(t=>t.c==='FRA'),b:TEAMS.findIndex(t=>t.c==='BRA')});
/* scène de l'issue 48 : tir à bout portant, gardien décalé et déjà sollicité (arrêt 1 s plus tôt) ; sens=1 : but de droite, défendu par B */
function scene(j,sens,{x=104.35,y=38.2,z=1,vx=32,vy=15,gx=104.9,gy=37.5}={}){
  etat=1;L.startGame();const G=S.G,X=v=>sens>0?v:PW-v;G.lu=null;G.ctl=[];for(const t of G.teams){t.human=0;t.ctrl=null}
  const att=sens>0?G.A:G.B,def=S.other(att),gk=def.gk,p=att.pl.find(q=>q.num===9),m=att.pl.find(q=>q.num===10);
  for(const t of G.teams)for(const q of t.pl){Object.assign(q,{x:52.5,y:4+q.i*2,vx:0,vy:0,locked:false,stun:0});}
  Object.assign(gk,{x:X(gx),y:gy,dive:0});Object.assign(p,{x:X(90),y:34});
  Object.assign(G,{time:50,t:50,live:50,phase:'play',ko:null,koPass:null,spOn:null,spType:null,lastShot:49.9,next:null});
  Object.assign(G.ball,{x:X(x),y,z,vx:vx*sens,vy,vz:0,spin:0,owner:null,kicker:p,kt:49.9,touch:p,lastTeam:att,shot:true,target:null,offs:null,sv:0,ind:null,roll:-1,roll2:-1});
  def.svT=49;etat=Math.imul(j,87654321)>>>0;return{G,b:G.ball,att,def,gk,p,m,X}}
const pas=s=>{s.G.time+=h;B.ballPhys(h,true)};
/* joue jusqu'à l'arrêt du jeu ou au premier effleurement (fin) ; compte les effleurements et relève la décision */
function joue(s,fin){const{G,b}=s;let eff=0,t0=null,der=G.skTxt;
  for(let i=0;i<240&&G.phase==='play'&&!b.owner;i++){const kt=b.kt,k=b.kicker;pas(s);
    if(G.skTxt!==der){der=G.skTxt;if(/Effleuré/.test(der.txt)){eff++;t0??={touch:b.touch,last:b.lastTeam,owner:b.owner,meme:b.kt===kt&&b.kicker===k&&b.shot};if(fin)break}}}
  return{eff,t0,der:b.touch,type:G.phase==='dead'?reprise(s):G.phase}}
/* exécute la reprise décidée par dead() : type et équipe */
function reprise({G,att}){if(G.phase!=='dead')return G.phase;G.next();return G.spType+(G.spOn.tm===att?' attaque':' défense')}
/* première graine effleurée, arrêtée juste après l'effleurement ; les autres joueurs sont loin */
function effleure(sens,o){for(let j=1;j<=400;j++){const s=scene(j,sens,o),r=joue(s,true);if(r.eff)return s}throw Error('aucun effleurement')}
const sort=s=>{Object.assign(s.b,{owner:null,x:s.X(104.99),y:20,z:.1,vx:20*s.att.dir,vy:0,vz:0});pas(s);return reprise(s)};
const pose=(s,p,v=5)=>{Object.assign(p,{x:s.X(95),y:20});Object.assign(s.b,{x:s.X(95.2),y:20,z:.2,vx:-v*s.att.dir,vy:0,vz:0});};
const tous=(l,f)=>l.length>0&&l.every(f),compte=l=>l.map(e=>e.r.type).reduce((o,t)=>(o[t]=(o[t]||0)+1,o),{});
for(const sens of[1,-1]){const nom=sens>0?'but de droite':'but de gauche';console.log('— '+nom);
  // cas 1, 3 et 7 : les effleurements de l'issue 48 (12 par sens) ; cas 2 : gardien sans contact
  const E=[];for(let j=1;j<=100;j++){const s=scene(j,sens),r=joue(s);if(r.eff)E.push({s,r})}
  ok(E.length===12&&tous(E,e=>e.r.type==='corner attaque'),'tir effleuré puis sorti : 12 corners sur 12',JSON.stringify(compte(E)));
  ok(tous(E,({s,r})=>r.t0.touch===s.gk&&r.t0.last===s.def),'le gardien et son équipe sont le dernier contact');
  ok(tous(E,({r})=>r.t0.owner===null&&r.t0.meme),'pas de possession, pas de nouvelle frappe (kicker, kt et tir inchangés)');
  ok(tous(E,({r})=>r.eff===1),'un seul effleurement par tir');
  const N=[];for(let j=1;j<=20;j++){const s=scene(j,sens,{y:45});N.push({s,r:joue(s)})}
  ok(tous(N,({s,r})=>r.eff===0&&r.der===s.p&&r.type==='gk défense'),'tir non touché : 20 six mètres sur 20',JSON.stringify(compte(N)));
  // cas 4 : second contact après la parade
  {const s=effleure(sens),q=s.att.pl.find(z=>z.num===7);pose(s,q);pas(s);const c=s.b.touch===q&&s.b.lastTeam===s.att,t=sort(s);ok(c&&t==='gk défense','second contact d\'un attaquant : six mètres',t)}
  {const s=effleure(sens),q=s.def.pl.find(z=>z.num===4);pose(s,q);pas(s);const c=s.b.touch===q&&s.b.lastTeam===s.def,t=sort(s);ok(c&&t==='corner attaque','second contact d\'un défenseur : corner',t)}
  // cas 5 : le ballon reste en jeu
  {const s=effleure(sens);Object.assign(s.b,{x:s.X(95),y:20,z:0,vx:-3*s.att.dir,vy:0,vz:0});for(let i=0;i<60;i++)pas(s);
   ok(s.G.phase==='play'&&!s.b.owner&&s.b.touch===s.gk&&Math.abs(s.b.vx)>.5,'ballon resté en jeu : le jeu continue, ballon libre',s.G.phase)}
  // cas 6 : l'effleurement n'efface pas le hors-jeu, et n'en crée pas
  for(const hj of[true,false]){const s=effleure(sens);s.b.offs=hj?[s.m]:[];pose(s,s.m);pas(s);ok(hj?s.G.phase==='dead'&&s.G.flagT===s.G.time:s.G.phase==='play'&&s.b.owner===s.m,hj?'attaquant hors-jeu au départ du tir : hors-jeu sifflé':'attaquant en jeu : pas de hors-jeu',s.G.phase)}
  {let n=0,k=0;for(let j=1;j<=40;j++){const s=effleure(sens);s.b.offs=[s.m];etat=j*7919;pose(s,s.m,24);pas(s);if(s.G.phase==='play'&&s.b.touch===s.m){n++;if(s.b.offs&&s.b.offs.includes(s.m))k++}}ok(n>0&&k===n,'ballon rapide contré par l\'attaquant hors-jeu : position toujours signalée',k+'/'+n)}
  // le but reste au tireur ; un but contre son camp et un coup franc indirect gardent leur sens
  const but=s=>{Object.assign(s.b,{x:s.X(104.99),y:34,z:.5,vx:20*s.att.dir,vy:0,vz:0});pas(s);return s.G.goals&&s.G.goals.at(-1)};
  {const s=effleure(sens),g=but(s);ok(s.G.phase==='goal'&&g.p===s.p.name,'tir effleuré puis but : le tireur est le buteur',g&&g.p)}
  {const s=effleure(sens),q=s.def.pl.find(z=>z.num===4);pose(s,q);pas(s);s.b.owner=null;const g=but(s);ok(g&&g.p===null,'but après un second contact d\'un défenseur : contre son camp',g&&String(g.p))}
  {const s=effleure(sens);s.b.ind=s.p;but(s);ok(s.G.phase==='goal','coup franc indirect effleuré par le gardien : but valable',s.G.phase)}
}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
