#!/usr/bin/env node
/* Tests déterministes de l'arbitrage (P1.4-D, issue 55) : exclusions, limites de la surface, avantage, occasion manifeste, tacle tardif.
   Usage : node outils/tests/test_arbitrage.mjs   (Node 22, sans navigateur : vrai step() à 120 Hz)
   JS=/chemin/js/ teste une autre version du jeu ; LOT=1 ne joue qu'un lot. */
let etat=1,fixe=null,nf=0;const file=[];Math.random=()=>{if(fixe!=null&&++nf%8)return fixe;if(file.length)return file.shift();etat=(Math.imul(1664525,etat)+1013904223)>>>0;return etat/4294967296}; // file : prochains tirages imposés ; fixe : tirage constant, sauf un sur huit (les choix « différent du précédent » bouclent sinon)
// DOM neutre : n'importe quel élément accepte tout (rendu, menus et sons absents)
const el=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?h=>h==='number'?0:'':k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:k in t&&k!=='name'?t[k]:el,set:(t,k,v)=>{t[k]=v;return true},apply:()=>el,construct:()=>el}),rien=()=>{},faux=function(){return el};
for(const[k,v]of Object.entries({location:{search:'',href:'http://x/',hostname:'x',hash:''},localStorage:{getItem:()=>null,setItem:rien,removeItem:rien},navigator:{userAgent:'',platform:'',language:'fr',getGamepads:()=>[],maxTouchPoints:0},window:globalThis,self:globalThis,
  addEventListener:rien,removeEventListener:rien,scrollTo:rien,matchMedia:()=>({matches:true,addEventListener:rien}),requestAnimationFrame:()=>0,cancelAnimationFrame:rien,innerWidth:1280,innerHeight:720,devicePixelRatio:1,getComputedStyle:()=>el,fetch:()=>new Promise(rien),
  Image:faux,MutationObserver:faux,ResizeObserver:faux,screen:{},setTimeout:()=>0,setInterval:()=>0,document:new Proxy({},{get:(t,k)=>k==='hidden'?false:k==='activeElement'||k==='fonts'?null:k==='querySelectorAll'?()=>[]:el})}))
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
const J=process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href;
const L=await import(J+'core/loop.js'),S=await import(J+'core/state.js'),B=await import(J+'physics/ball.js'),A=await import(J+'animation/mixer.js'),{TEAMS}=await import(J+'data/teams.js');
globalThis.THREE=undefined;A.MX.st=A.HM.st='err';
const h=1/120,PW=105,PH=68,MES=!!process.env.MESURES;let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
Object.assign(S.cfg,{diff:1,dur:5,wx:'beau',tod:'jour',snd:false,voice:false,vox:false,subs:'man',a:TEAMS.findIndex(t=>t.c==='FRA'),b:TEAMS.findIndex(t=>t.c==='BRA')});
const {K,E,U}=S,vide=()=>{for(const o of[K,E,U])for(const k in o)delete o[k]};
const pas=(s=h)=>{for(let i=0;i<Math.round(s/h);i++){L.step(h,true);for(const o of[E,U])for(const k in o)delete o[k]}};
const lot=n=>!process.env.LOT||+process.env.LOT===n;
/* match neuf ; camp 0 = A (attaque vers la droite), camp 1 = B ; mi-temps 2 : camps échangés */
function match({mode='cpu',mi=1,humain=false,run=null}={}){S.cfg.mode=mode;etat=1;file.length=0;L.startGame();const G=S.G;G.lu=null;if(!humain){for(const t of G.teams){t.human=false;t.ctrl=null}G.ctl=[]}
  if(mi===2){G.half=2;for(const t of G.teams)t.dir*=-1}Object.assign(G,{time:50,t:mi===2?G.dur*.6:50,live:50,phase:'play',phaseT:0,ko:null,koPass:null,spOn:null,spType:null,next:null,run});
  for(const t of G.teams)for(const q of t.pl)Object.assign(q,{x:52.5,y:4+q.i*2,vx:0,vy:0,dvx:0,dvy:0,locked:false,stun:0,fx:t.dir,fy:0});for(const t of G.teams){t.gk.x=t.dir>0?1:PW-1;t.gk.y=34}
  Object.assign(G.ball,{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,owner:null,target:null,offs:null,kicker:null,kt:40,shot:false});vide();return G}
/* place un joueur en mètres depuis la ligne de but défendue par tm */
const met=(tm,q,a,y=34,o={})=>Object.assign(q,{x:tm.dir>0?a:PW-a,y,vx:0,vy:0,stun:0},o);
const porte=(v,d=.5)=>Object.assign(S.G.ball,{x:v.x+v.fx*d,y:v.y+v.fy*d,z:0,vx:0,vy:0,vz:0,owner:v,touch:v,lastTeam:v.team,kicker:v,target:null,shot:false,offs:null});
const JAUNE=.1;

/* ---------- lot 1 : deuxième jaune, gardien exclu, effectif minimal ---------- */
if(lot(1))for(const mi of[1,2])for(const c of[0,1]){const N=`lot 1, camp ${'AB'[c]}, mi-temps ${mi} : `;
  const jaune=(G,tm,f,n=1)=>{const v=S.other(tm).pl[9];met(tm,f,50,34);met(tm,v,51,34);porte(v);G.phase='play';for(let i=0;i<n;i++){file.push(JAUNE);L.foul(f,v,1);file.length=0}};
  const reprise=G=>{for(let i=0;i<1200&&G.phase!=='end'&&!(G.phase==='play'&&G.spOn);i++)pas(h)};
  for(const n of[11,9,8]){const G=match({mi}),tm=G.teams[c];tm.pl=tm.pl.slice(0,n);const f=tm.pl[3];f.yc=1;tm.st.yc=1;jaune(G,tm,f,2);reprise(G);const s=G.spOn;pas(6);
    ok(tm.pl.length===n-1&&!tm.pl.includes(f)&&tm.st.rc===1&&tm.st.yc===2&&G.phase!=='end'&&s&&s.type==='free'&&s.tm!==tm&&G.ball.owner!==f&&tm.ctrl!==f,N+`${n} joueurs, deuxième jaune : exclusion unique, coup franc, jeu repris`,`${tm.pl.length} joueurs, ${tm.st.rc} rouge`);
    L.sendOff(f);ok(tm.pl.length===n-1&&tm.st.rc===1,N+'une deuxième exclusion du même joueur est sans effet')}
  {const G=match({mi}),tm=G.teams[c];tm.pl=tm.pl.slice(0,8);const f=tm.pl[3];jaune(G,tm,f);file.length=0;reprise(G);ok(tm.pl.length===8&&f.yc===1,N+'premier jaune : pas d\'exclusion')}
  {const G=match({mi}),tm=G.teams[c],op=S.other(tm);tm.pl=tm.pl.slice(0,7);tm.score=2;op.score=1;const f=tm.pl[3];f.yc=1;jaune(G,tm,f);reprise(G);pas(2);
    ok(G.phase==='end'&&tm.pl.length===6&&G.forf===tm&&op.score===3&&tm.score===0,N+'7 à 6 joueurs : match arrêté, 3-0 pour l\'adversaire',`${G.phase}, ${op.score}-${tm.score}`)}
  {const G=match({mi}),tm=G.teams[c],op=S.other(tm);tm.pl=tm.pl.slice(0,7);tm.score=1;op.score=6;const f=tm.pl[3];f.yc=1;jaune(G,tm,f);reprise(G);ok(G.phase==='end'&&op.score===6&&tm.score===1,N+'match arrêté : un écart plus large est conservé',`${op.score}-${tm.score}`)}
  for(const subs of[0,5]){const G=match({mi,mode:'pvp',humain:true}),tm=G.teams[c],gk=tm.gk,L0=tm.pl.slice();tm.subs=subs;gk.yc=1;jaune(G,tm,gk);reprise(G);const g=tm.gk;pas(4);
    ok(tm.pl.length===10&&!tm.pl.includes(gk)&&g!==gk&&L0.includes(g)&&g.role==='GK'&&tm.pl.filter(q=>q.role==='GK').length===1&&tm.pl[0]===g&&tm.subs===(subs?5:1)&&tm.ctrl!==g&&tm.ctrl!==gk&&Math.abs(g.x-(tm.dir>0?0:PW))<17,N+(subs?'gardien exclu sans changement restant : un joueur de champ met les gants':'gardien exclu : un gardien remplaçant entre, un joueur de champ sort'),`${tm.pl.length} joueurs, ${tm.subs} changements, gardien n° ${g.num}`)}
  // penalty concédé par le gardien exclu : le nouveau gardien est sur la ligne
  {const G=match({mi}),tm=G.teams[c],gk=tm.gk,v=S.other(tm).pl[9];gk.yc=1;met(tm,gk,8);met(tm,v,9);porte(v);file.push(JAUNE);L.foul(gk,v,1);file.length=0;reprise(G);const r=G.pen&&tm.gk!==gk&&Math.abs(tm.gk.x-(tm.dir>0?0:PW))<.5;pas(12);ok(r&&G.phase!=='end',N+'penalty après exclusion du gardien : le nouveau gardien est sur sa ligne')}
}
/* résultat et sauvegarde : le score du match arrêté passe par recordRound() comme un match normal */
if(lot(1)){const M=await import(J+'ui/menus.js');let ecrit=null;localStorage.setItem=(k,v)=>{ecrit=[k,v]};
  const run={comp:'nat',user:S.cfg.a,ko:true,round:0,sched:[[[S.cfg.a,S.cfg.b]]],res:[]};S.cfg.run=run;const G=match({run:true}),f=G.A.pl[3],v=G.B.pl[9];G.A.pl=G.A.pl.slice(0,7);G.A.score=2;f.yc=1;met(G.A,f,50);met(G.A,v,51);porte(v);file.push(JAUNE);L.foul(f,v,1);file.length=0;pas(4);
  M.recordRound(run,[G.A.score,G.B.score,G.runT]);const d=ecrit&&JSON.parse(ecrit[1]);ok(G.phase==='end'&&!G.runT&&run.done&&run.champ===S.cfg.b&&d.run.res[0][0].ga===0&&d.run.res[0][0].gb===3&&ecrit[0]==='fcstar27','lot 1 : match arrêté enregistré, l\'adversaire est qualifié',JSON.stringify(run.res[0][0]));S.cfg.run=null}
/* ---------- lot 2 : même décision dans les deux camps aux limites de la surface ---------- */
if(lot(2)){const G=match(),bord=16.56,large=20.22;let n=0,ecart=0,mal=0,ex='';
  /* contact voulu (a depuis la ligne de but, e depuis l'axe) ; le fautif est à 1 m de la victime dans la direction (ux, uy) */
  const juge=(c,a,e,ux,uy)=>{const tm=G.teams[c],f=tm.pl[3],v=S.other(tm).pl[9],va=a-ux*.35,ve=e-uy*.35;met(tm,v,va,34+ve);met(tm,f,va+ux,34+ve+uy);return L.foulPen(f,v)};
  for(const mi of[1,2]){if(mi===2)for(const t of G.teams)t.dir*=-1;
    for(const[a,e]of[[bord,0],[bord,7.3],[bord,-13.37],[8,large],[8,-large],[2.5,large],[bord,large],[bord,-large]])for(const d of[-.01,0,.01])for(let k=0;k<16;k++){
      const t=k*Math.PI/8,ux=Math.cos(t),uy=Math.sin(t),A=a+(a===bord?d:0),B=e+(Math.abs(e)===large?Math.sign(e)*d:0),att=d<=0,r=[0,1].map(c=>juge(c,A,B,ux,uy));n++;
      if(r[0]!==r[1])ecart++;if(r[0]!==att||r[1]!==att){mal++;ex=ex||`${A.toFixed(2)} ; ${B.toFixed(2)}`}}}
  ok(ecart===0&&mal===0,'lot 2 : lignes, angles, positions miroir et ±1 cm, même décision et bonne décision',`${n} contacts par camp, ${ecart} écarts entre camps, ${mal} erreurs${ex?', ex. '+ex:''}`);
  // cas de l'issue 55 : victime à 16,91 m, fautif 1 m plus près du but ; reprise jouée par le moteur
  for(const c of[0,1])for(const[a,t]of[[16.90,'pen'],[16.91,'pen'],[16.92,'free']]){const G=match(),tm=G.teams[c],f=tm.pl[3],v=S.other(tm).pl[9];met(tm,v,a);met(tm,f,a-1);porte(v);file.push(.99,.99,.99,.99);L.foul(f,v,1);file.length=0;for(let i=0;i<600&&!G.spOn;i++)pas(h);
    ok(G.spOn&&G.spOn.type===t&&G.spOn.tm===v.team,`lot 2, camp ${'AB'[c]} : victime à ${a.toFixed(2)} m, ${t==='pen'?'penalty':'coup franc'} pour l'attaque`,G.spOn&&G.spOn.type)}}
/* ---------- lot 3 : avantage rappelé s'il ne se concrétise pas ---------- */
if(lot(3))for(const mi of[1,2])for(const c of[0,1]){const N=`lot 3, camp ${'AB'[c]}, mi-temps ${mi} : `;
  /* faute à 40 m du but du fautif avec avantage ; les autres joueurs sont figés, la victime garde le ballon tant qu'on ne le lui prend pas */
  const avantage=(carton=false)=>{const G=match({mi}),tm=G.teams[c],att=S.other(tm),f=tm.pl[3],v=att.pl[9],m=att.pl[10];met(tm,f,41,30);met(tm,v,40,30);met(tm,m,40,36);
    for(const t of G.teams)for(const q of t.pl){q.dec=99;if(q!==v)q.stun=99}porte(v);file.push(carton?JAUNE:.99,.99,.1);L.foul(f,v,1);file.length=0;v.stun=99;v.dec=99;return{G,tm,att,f,v,m,lieu:L.foulPt(f,v),ok:G.phase==='play'&&G.advT===G.time}};
  const jusque=(G,t=6)=>{for(let i=0;i<t*120&&!(G.phase==='play'&&G.spOn);i++)pas(h);return G.spOn};
  const rappel=(r,s)=>r.ok&&s&&s.type==='free'&&s.tm===r.att&&Math.hypot(s.x-r.lieu.x,s.y-r.lieu.y)<.01&&r.tm.st.fo===1&&!r.G.adv;
  {const r=avantage(),{G}=r;pas(.2);const t0=G.t;porte(r.tm.pl[4]);pas(h);const ph=G.phase,s=jusque(G);ok(ph==='dead'&&rappel(r,s)&&G.t-t0<.05,N+'perte immédiate : coup franc au lieu de la faute, chronomètre arrêté',s&&s.type)}
  {const r=avantage(),{G}=r;pas(1.6);const solde=!G.adv;porte(r.tm.pl[4]);pas(.2);ok(r.ok&&solde&&G.phase==='play'&&r.tm.st.fo===1,N+'ballon gardé 1,6 s : avantage soldé, une perte ensuite ne rappelle rien')}
  {const r=avantage(),{G,v}=r;pas(.3);Object.assign(G.ball,{owner:null,kicker:v,kt:G.time+.01,shot:true,vx:r.att.dir*20,vy:0});pas(.05);ok(r.ok&&!G.adv&&G.phase==='play',N+'tir de l\'équipe lésée : avantage soldé')}
  // vrai shoot(), gardien à portée de main : le ballon est capté dans le même pas de physique que le tir
  {const r=avantage(),{G,v,tm}=r,gk=tm.gk;pas(.3);met(tm,v,9,34,{stun:99});met(tm,gk,8.6,34);gk.fx=tm.dir;gk.fy=0;v.fx=-tm.dir;v.fy=0;porte(v,.1);G.lastShot=-9;B.shoot(v,.3,34);Object.assign(G.ball,{vx:G.ball.vx*.3,vy:0});pas(h);const capte=G.ball.owner===gk;pas(.2);ok(r.ok&&capte&&!G.adv&&G.phase==='play',N+'tir capté dans le même pas : avantage soldé, pas de rappel',capte?G.phase:'non capté')}
  for(const sens of['touche','six mètres']){const r=avantage(),{G,att}=r;pas(.1);Object.assign(G.ball,sens==='touche'?{x:52,y:.3,vx:0,vy:-8}:{x:att.dir>0?PW-.3:.3,y:10,vx:att.dir*8,vy:0},{owner:null,kicker:r.v,touch:r.v,lastTeam:att,kt:G.time,shot:false});pas(.2);const s=jusque(G);ok(rappel(r,s),N+`ballon sorti (${sens}) : faute rappelée`,s&&s.type)}
  {const r=avantage(),{G,m}=r;pas(.1);Object.assign(G.ball,{owner:null,offs:[m],touch:r.v});L.offside(m);const s=jusque(G);ok(rappel(r,s),N+'hors-jeu pendant l\'avantage : faute rappelée',s&&s.type)}
  {const r=avantage(),{G,v,tm,att}=r,f2=tm.pl[4];pas(.2);met(tm,f2,39,30);f2.stun=99;file.push(.99,.99,.99);L.foul(f2,v,1);file.length=0;const s=jusque(G);ok(r.ok&&s&&s.type==='free'&&s.tm===att&&tm.st.fo===2&&tm.st.yc===0&&!G.adv&&Math.abs((tm.dir>0?s.x:PW-s.x)-39.65)<.01,N+'nouvelle faute : elle seule est jouée, la première n\'est pas rappelée',`${tm.st.fo} fautes`)}
  // carton différé : compté une fois, montré au premier arrêt, avec ou sans rappel
  for(const rap of[true,false]){const r=avantage(true),{G,f,tm}=r,avant=!G.cardShow&&f.yc===1&&tm.st.yc===1;pas(rap?.2:1.7);if(rap)porte(tm.pl[4]);else Object.assign(G.ball,{owner:null,x:52,y:.3,vx:0,vy:-8,kt:G.time,lastTeam:tm});pas(.3);const vu=G.cardShow&&G.cardShow.c==='#ffd400'&&!G.yDue.length;const s=jusque(G);
    ok(avant&&vu&&f.yc===1&&tm.st.yc===1&&tm.st.fo===1&&s&&s.type===(rap?'free':'throw'),N+`carton différé, montré à ${rap?'la faute rappelée':'la sortie suivante'}, compté une fois`,`${tm.st.yc} jaune`)}
  // deuxième jaune : jamais d'avantage, exclusion à l'arrêt
  {const G=match({mi}),tm=G.teams[c],f=tm.pl[3],v=S.other(tm).pl[9];f.yc=1;met(tm,f,41,30);met(tm,v,40,30);met(tm,S.other(tm).pl[10],40,36);porte(v);file.push(JAUNE,.99,.1);L.foul(f,v,1);file.length=0;jusque(G);ok(tm.pl.length===10&&tm.st.rc===1,N+'deuxième jaune : le jeu s\'arrête et le joueur est exclu')}
  // fin de période : attendre le sort de l'avantage, puis jouer le coup franc rappelé
  for(const perd of[true,false]){const r=avantage(),{G}=r;G.half=2;G.t=G.dur+G.dur*5/90;G.add1=0;G.add2=0;pas(.3);const attend=G.phase==='play';let s=null;if(perd){porte(r.tm.pl[4]);pas(h);s=jusque(G)}else{Object.assign(G.ball,{owner:null,x:52.5,y:34});G.ball.owner=r.v;pas(3)}
    ok(attend&&(perd?rappel(r,s):G.phase==='end'),N+`fin du match pendant l'avantage, ${perd?'perdu : coup franc joué':'soldé : fin sifflée'}`,G.phase)}
}
/* ---------- lot 4 : occasion de but manifeste ---------- */
if(lot(4))for(const mi of[1,2])for(const c of[0,1]){const N=`lot 4, camp ${'AB'[c]}, mi-temps ${mi} : `;
  /* porteur à a mètres du but, lancé à 5 m/s dans la direction (av vers le but, lat) ; fautif 1 m derrière lui ; carton tiré quand l'occasion est reconnue */
  const juge=({a=23,y=34,av=1,lat=0,ballon=.6,defs=[],gk=[1,34],fd=1,carton=.99}={})=>{const G=match({mi}),tm=G.teams[c],att=S.other(tm),f=tm.pl[3],v=att.pl[9],d=tm.dir;
    for(const q of tm.pl)met(tm,q,70,4+q.i*5);met(tm,tm.gk,...gk);const m=Math.hypot(av,lat),hx=-d*av/m,hy=lat/m;met(tm,v,a,y,{vx:hx*5,vy:hy*5,fx:hx,fy:hy});met(tm,f,0,0);f.x=v.x-hx*fd;f.y=v.y-hy*fd;defs.forEach((p,i)=>met(tm,tm.pl[5+i],...p));porte(v,ballon);
    file.push(carton,.1,.99,.99);L.foul(f,v,1);file.length=0;const jv=f.yc||0;for(let i=0;i<600&&!(G.phase==='play'&&G.spOn);i++)pas(h);return(G.spOn?G.spOn.type:'rien')+(tm.st.rc?' rouge':jv?' jaune':' sans carton')};
  const cas=(l,o,att)=>{const r=juge(o);ok(r===att,N+l,r)};
  cas('attaquant seul vers le but : rouge',{},'free rouge');
  cas('attaquant vers son camp : pas d\'occasion manifeste',{av:-1},'free sans carton');
  cas('course parallèle à la ligne de but : pas d\'occasion manifeste',{av:0,lat:1},'free sans carton');
  cas('ballon hors de contrôle (2,5 m) : pas d\'occasion manifeste',{ballon:2.5},'free sans carton');
  cas('à 31 m du but : pas d\'occasion manifeste',{a:31},'free sans carton');
  cas('défenseur dans l\'axe : il peut intervenir',{defs:[[17,35]]},'free sans carton');
  cas('défenseur à la hauteur du porteur, à 1,5 m : il peut intervenir',{defs:[[22.5,35.5]]},'free sans carton');
  cas('défenseur plus profond mais excentré de 30 m : il ne peut pas intervenir',{defs:[[18,64]]},'free rouge');
  cas('gardien sorti, plus près du ballon : pas d\'occasion manifeste',{gk:[20.5,34]},'free sans carton');
  cas('gardien battu, but vide : rouge',{gk:[30,50]},'free rouge');
  cas('dans la surface, ballon jouable : penalty et jaune',{a:11},'pen jaune');
  cas('dans la surface, ballon hors de portée du fautif : penalty et rouge',{a:11,fd:1.3,ballon:1},'pen rouge');
  cas('dans la surface, sans occasion manifeste : penalty sans carton',{a:11,av:-1},'pen sans carton')}
/* ---------- lot 5 : tacle glissé en retard (contact avec le modèle 3D : test_tacle_tardif.js) ---------- */
if(lot(5))for(const mi of[1,2])for(const c of[0,1]){const N=`lot 5, camp ${'AB'[c]}, mi-temps ${mi} : `;
  /* ballon parti depuis `del` s, 5 m plus loin ; glissade depuis dx (vers la victime immobile), décalée de dy */
  const glisse=({del=.2,dx=1.5,dy=0,ballon=5,tir=.1,cote=1,mate=false}={})=>{const G=match({mi}),tm=G.teams[c],att=S.other(tm),f=tm.pl[3],v=att.pl[9],d=att.dir;for(const t of G.teams)for(const q of t.pl)q.stun=99;met(tm,v,50,34,{stun:99});v.fx=d;v.fy=0;met(tm,f,50,34+dy);f.x=v.x+cote*d*dx;
    Object.assign(G.ball,{x:v.x+d*ballon,y:34,vx:0,vy:0,owner:null,kicker:v,touch:v,lastTeam:att,kt:G.time-del});if(mate){const m=att.pl[10];m.x=G.ball.x+.3;m.y=34;m.dec=99;G.ball.owner=m}
    L.startSlide(f,-cote*d,0);fixe=tir;nf=0;pas(.55);fixe=null;return tm.st.fo};
  ok(glisse()===1&&glisse({cote:-1})===1&&glisse({mate:true})===1,N+'contact après le départ du ballon (face, dos, ballon déjà chez un partenaire) : faute');
  ok(glisse({dy:.8})===0&&glisse({dx:-1.5})===0,N+'passage à côté ou dans l\'autre sens : aucune faute');
  ok(glisse({del:1.2})===0,N+'ballon parti depuis longtemps : pas un tacle en retard');
  ok(glisse({ballon:.6})===0,N+'ballon touché par la glissade : pas de faute');
  ok(glisse({tir:.31})===0&&glisse({tir:.59,cote:-1})===1&&glisse({tir:.61,cote:-1})===0,N+'probabilités existantes reprises (30 % de face, 60 % dans le dos)')}
//FIN
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
