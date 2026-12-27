#!/usr/bin/env node
/* Tests déterministes du penalty (P1.9) : le lieu de la faute est le point de contact, lignes comprises, pour J1, J2 et le CPU ; puis déroulement du penalty à deux joueurs.
   Usage : node outils/tests/test_penalty.mjs   (Node 22, sans navigateur : vrai step() à 120 Hz, vraies touches)
   JS=/chemin/js/ teste une autre version du jeu ; MESURES=1 affiche chaque faute ; GRAINES=n fautes par cas. */
let etat=1,tirages=0;Math.random=()=>{tirages++;etat=(Math.imul(1664525,etat)+1013904223)>>>0;return etat/4294967296}; // avant l'import : rnd = Math.random
// DOM neutre : n'importe quel élément accepte tout (rendu, menus et sons absents)
const el=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?h=>h==='number'?0:'':k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:k in t&&k!=='name'?t[k]:el,set:(t,k,v)=>{t[k]=v;return true},apply:()=>el,construct:()=>el}),rien=()=>{},faux=function(){return el};
for(const[k,v]of Object.entries({location:{search:'',href:'http://x/',hostname:'x',hash:''},localStorage:{getItem:()=>null,setItem:rien,removeItem:rien},navigator:{userAgent:'',platform:'',language:'fr',getGamepads:()=>[],maxTouchPoints:0},window:globalThis,self:globalThis,
  addEventListener:rien,removeEventListener:rien,scrollTo:rien,matchMedia:()=>({matches:true,addEventListener:rien}),requestAnimationFrame:()=>0,cancelAnimationFrame:rien,innerWidth:1280,innerHeight:720,devicePixelRatio:1,getComputedStyle:()=>el,fetch:()=>new Promise(rien),
  Image:faux,MutationObserver:faux,ResizeObserver:faux,screen:{},setTimeout:()=>0,setInterval:()=>0,document:new Proxy({},{get:(t,k)=>k==='hidden'?false:k==='activeElement'||k==='fonts'?null:k==='querySelectorAll'?()=>[]:el})}))
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
const J=process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href;
const L=await import(J+'core/loop.js'),S=await import(J+'core/state.js'),M=await import(J+'physics/movement.js'),A=await import(J+'animation/mixer.js'),{TEAMS}=await import(J+'data/teams.js');
globalThis.THREE=undefined;A.MX.st=A.HM.st='err';
const h=1/120,PW=105,PH=68,MES=!!process.env.MESURES;let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
Object.assign(S.cfg,{diff:1,dur:5,wx:'beau',tod:'jour',snd:false,voice:false,vox:false,subs:'man',a:TEAMS.findIndex(t=>t.c==='FRA'),b:TEAMS.findIndex(t=>t.c==='BRA')});
const {K,E,U}=S,vide=()=>{for(const o of[K,E,U])for(const k in o)delete o[k]};
/* un pas du moteur réel à 120 Hz ; les touches enfoncées ou relâchées ne valent que pour ce pas, comme dans loop() */
const pas=()=>{L.step(h,true);for(const o of[E,U])for(const k in o)delete o[k]};
const appuie=k=>{E[k]=K[k]=true},lache=k=>{delete K[k];U[k]=true};
/* configurations : équipe fautive A ou B, humaine (1, 2) ou CPU (0) */
const CONF={A:['J1 sur J2','pvp','A',1,2],B:['J2 sur J1','pvp','B',1,2],C:['humain sur CPU','cpu','A',1,0],D:['CPU sur humain','cpu','B',1,0],E:['CPU sur CPU','cpu','A',0,0]};
let der='';
function match(conf,mi){const[,mode,,hA,hB]=CONF[conf];S.cfg.mode=mode;if(der!==conf+mi){etat=1;L.startGame();der=conf+mi;const G=S.G;if(mi===2){G.half=2;for(const t of G.teams)t.dir*=-1}
    G.A.human=hA;G.B.human=hB;if(!hA)G.ctl=[];G.PL0=G.teams.map(t=>t.pl.slice());G.N0=G.PL0.map(l=>l.map(q=>q.num))}
  const G=S.G;G.teams.forEach((t,i)=>{t.pl=G.PL0[i].slice();t.pl.forEach((q,k)=>{q.num=G.N0[i][k]});/* numéros d'origine, un remplaçant prend celui du sortant */t.subReq=null;t.sec=false;t.secT=null;t.asT=9;t.gkC=0;t.gkN=0;t.gkF=-9;
    for(const q of t.pl){delete q.anim;Object.assign(q,{x:52.5,y:6+q.i*2.5,vx:0,vy:0,dvx:0,dvy:0,locked:false,spHold:false,stun:5,slide:0,slideHit:false,cool:0,yc:0,inj:0,skill:null,anim:null,wall:null,hand:false,charge:0,near:0,fat:0,sta:1})}t.gk.x=t.dir>0?1:PW-1;t.gk.y=34});
  Object.assign(G,{time:50,t:mi===2?G.dur*.6:50,live:50,phase:'play',phaseT:0,ko:null,koPass:null,spOn:null,spType:null,lastShot:0,next:null,injP:null,cardShow:null,pen:null,penDive:null,penSel:null,subS:null,advT:null,kq:null,thrW:null,prot:null,lu:null,goalT:-9});vide();return G}
/* faute jouée par le moteur : (ax ; y) = lieu voulu du contact, en mètres depuis la ligne de but et depuis l'axe ; cote : direction victime -> fautif (repère du but) ;
   ballon : regard de la victime, donc place du ballon ; off : l'attaquant commet la faute dans la surface adverse */
function faute(conf,mi,{ax,ay=0,cote=[-1,0],reg=null,geste='debout',off=false},graine){
  const G=match(conf,mi),tm=G[CONF[conf][2]],att=S.other(tm),d=off?-tm.dir:tm.dir,X=a=>d>0?a:PW-a;
  const f=tm.pl.find(q=>q.num===(off?9:4)),v=att.pl.find(q=>q.num===(off?4:9)),m=Math.hypot(...cote),ux=cote[0]/m*d,uy=cote[1]/m;
  Object.assign(v,{x:X(ax)-ux*.35,y:34+ay-uy*.35,stun:0});const r=reg||[-cote[0],-cote[1]],mr=Math.hypot(...r);v.fx=r[0]/mr*d;v.fy=r[1]/mr;
  const D=geste==='debout'?1.1:1.35;Object.assign(f,{x:v.x+ux*D,y:v.y+uy*D,fx:-ux,fy:-uy,stun:0});
  Object.assign(G.ball,{x:v.x+v.fx*.5,y:v.y+v.fy*.5,z:0,vx:0,vy:0,vz:0,owner:v,touch:v,lastTeam:att,kicker:v,kt:40,target:null,offs:null,shot:false,ind:null,dtO:null});
  if(tm.human)tm.ctrl=f;if(att.human)att.ctrl=v;
  let R=null,an=null;const b=G.ball;Object.defineProperty(v,'anim',{configurable:true,enumerable:true,get:()=>an,set:a=>{an=a;if(a&&a.n==='fallen'&&G.phase==='dead'&&!R)R={fx:f.x,fy:f.y,vx:v.x,vy:v.y,bx:b.x,by:b.y}}});
  etat=Math.imul(graine,87654321)>>>0;for(let i=0;i<5;i++)S0();const fo=tm.st.fo;
  if(tm.human)appuie({debout:{1:'KeyC',2:'KeyK'},glisse:{1:'Space',2:'KeyL'}}[geste][tm.human]);else if(geste==='debout')M.tackle(f,v,false);else L.startSlide(f,v.x-f.x,v.y-f.y);
  for(let i=0;i<30&&G.phase==='play'&&tm.st.fo===fo;i++)pas();
  vide();if(tm.st.fo===fo||!R)return null;
  /* lieu attendu, calculé ici sans le code du jeu : bord du corps de la victime (0,35 m) côté fautif, lignes comprises */
  const dd=Math.hypot(R.fx-R.vx,R.fy-R.vy)||1,cx=R.vx+(R.fx-R.vx)/dd*.35,cy=R.vy+(R.fy-R.vy)/dd*.35,prof=tm.dir>0?cx:PW-cx,dans=prof<=16.56&&Math.abs(cy-34)<=20.22;
  const dansB=(tm.dir>0?R.bx:PW-R.bx)<=16.5&&Math.abs(R.by-34)<=20.16,deg=G.phaseT;
  for(let i=0;i<3600&&!(G.phase==='play'&&G.spOn);i++)pas();
  return{G,tm,att,cx,cy,prof,bx:R.bx,by:R.by,dansB,att0:dans?'pen':'free',pris:G.spOn&&G.spOn.type,pour:G.spOn&&G.spOn.tm,deg}}
const S0=()=>Math.random();
/* premières graines (fixes, croissantes) qui donnent une faute sifflée */
function fautes(conf,mi,o,n){const L=[];for(let g=1;g<=900&&L.length<n;g++){const r=faute(conf,mi,o,g);if(r)L.push({g,...r})}if(L.length<n)throw Error('fautes introuvables '+conf+mi+JSON.stringify(o));return L}

// 1. configurations x mi-temps x gestes x lieux
const DEV=[-1,0],DOS=[1,0]; // défenseur côté but, ou revenant dans le dos
const CAS=[['5 m',{ax:5,cote:DOS}],['11 m',{ax:11,cote:DOS}],['16 m, dans le dos',{ax:16,cote:DOS}],['16 m, défenseur côté but',{ax:16,cote:DEV,reg:[1,0]}],
  ['sur la ligne',{ax:16.5,cote:DEV,reg:[1,0]}],['juste à l\'extérieur',{ax:16.9,cote:DOS}],['angle, dedans',{ax:16.3,ay:20,cote:[-1,-1],reg:[1,1]}],['angle, dehors',{ax:16.8,ay:20.5,cote:[1,1]}],
  ['ballon dehors, contact dedans',{ax:16.3,cote:DEV,reg:[1,0]}],['ballon dedans, contact dehors',{ax:16.75,cote:DOS}],['faute offensive',{ax:10,cote:DOS,off:true}]];
const N=+process.env.GRAINES||2,T={};let refus=0,accord=0,tot=0;
if(MES)console.log('config;mi-temps;geste;cas;graine;fautif;bénéficiaire;contact;ballon;profondeur;surface;attendu;décidé');
for(const conf in CONF)for(const geste of['debout','glisse']){let bons=0,n=0;for(const mi of[1,2])for(const[nom,o]of CAS)for(const r of fautes(conf,mi,{...o,geste},N)){
    const p=r.att0==='pen',juste=r.pris===r.att0&&r.pour===r.att;n++;tot++;if(juste)bons++;if(p&&r.pris!=='pen')refus++;if(!p&&r.pris==='pen')accord++;
    const t=T[nom]=T[nom]||{n:0,pen:0,refus:0,accord:0,dB:0};t.n++;if(p)t.pen++;if(p&&r.pris!=='pen')t.refus++;if(!p&&r.pris==='pen')t.accord++;if(r.dansB)t.dB++;
    if(MES)console.log([CONF[conf][0],mi,geste,nom,r.g,r.tm===r.G.A?'A':'B',r.pour===r.G.A?'A':'B',r.cx.toFixed(2)+' '+r.cy.toFixed(2),r.bx.toFixed(2)+' '+r.by.toFixed(2),r.prof.toFixed(2),p?'dedans':'dehors',r.att0,r.pris].join(';'))}
  ok(bons===n,`${CONF[conf][0]}, tacle ${geste} : décision et bénéficiaire`,bons+'/'+n)}
console.log(`      ${tot} fautes ; penalties refusés à tort : ${refus} ; accordés à tort : ${accord}`);
if(MES)console.table(T);
ok(refus===0,'aucun penalty refusé à tort',refus);ok(accord===0,'aucun penalty accordé à tort',accord);
{const a=T['ballon dehors, contact dedans'],c=T['ballon dedans, contact dehors'];ok(a.dB<=a.n*.2&&c.dB>=c.n*.8,'ballon et contact de part et d\'autre de la ligne (sauf ballon poussé par le tacle avant la faute)',`${a.n-a.dB}/${a.n} et ${c.dB}/${c.n}`)}

// 2. coup franc indirect (hors-jeu) dans la surface : jamais un penalty
{let n=0;for(const mi of[1,2]){const G=match('A',mi),p=G.A.pl.find(q=>q.num===9);p.x=G.A.dir>0?PW-8:8;p.y=30;L.offside(p);for(let i=0;i<400&&!(G.phase==='play'&&G.spOn);i++)pas();if(G.spOn&&G.spOn.type==='ifree'&&G.spOn.tm===G.B&&!G.pen)n++}ok(n===2,'hors-jeu dans la surface : coup franc indirect',n+'/2')}

// 3. avantage : toujours possible hors de la surface, jamais à la place d'un penalty
{let hors=0,ded=0;for(const ax of[16.9,12])for(let g=1;g<=60;g++){const G=match('A',1),f=G.A.pl.find(q=>q.num===4),v=G.B.pl.find(q=>q.num===9),m=G.B.pl.find(q=>q.num===10);Object.assign(v,{x:ax+.35,y:34});Object.assign(f,{x:ax-.4,y:34});Object.assign(m,{x:ax+6,y:38});G.ball.owner=v;etat=Math.imul(g,87654321)>>>0;L.foul(f,v,1);if(G.phase==='play')ax>16.5?hors++:ded++}
  ok(hors>0&&ded===0,'avantage conservé dehors, penalty sifflé dedans',hors+'/60 et '+ded+'/60')}

// 4. penalty à deux joueurs : tireur, commandes, gardien, but ou arrêt, reprise
for(const conf of['A','B'])for(const mi of[1,2]){let but=0,arret=0,bon=0,plonge=0,repr=0;const NP=12;
  for(let g=1;g<=NP;g++){const[r]=fautes(conf,mi,{ax:11,cote:DOS},1),{G,att,tm}=r,tk=G.ball.owner,k=att.human===1?{t:'Space',b:'KeyS'}:{t:'KeyL',b:'ArrowDown'},kg=tm.human===1?'KeyS':'ArrowDown';
    if(tk.team===att&&tk.role!=='GK'&&att.ctrl===tk&&tk.locked&&Math.abs(G.ball.x-(att.dir>0?94:11))<.01&&G.ball.y===34)bon++;
    etat=Math.imul(g,7654321)>>>0;const s0=att.score;if(g%2)appuie(kg);appuie(k.t);appuie(k.b);for(let i=0;i<72;i++)pas();const tenu=tk.locked&&tk.charge>.5;lache(k.t);pas();const tir=!tk.locked&&G.penDive;vide();
    if(tenu&&tir&&(g%2===0||Math.abs(tir.y-36.7)<.4))plonge++;
    const t0=G.time;while(G.phase==='play'&&G.time-t0<4&&!(G.ball.owner&&G.ball.owner.role==='GK'))pas();
    if(att.score>s0){but++;for(let i=0;i<3600&&!(G.phase==='play'&&G.ko);i++)pas();if(G.ko===tm&&!G.pen)repr++}
    else{arret++;for(let i=0;i<3600&&(G.phase!=='play'||G.pen&&G.time-t0<9);i++)pas();if(G.phase==='play')repr++}}
  ok(bon===NP&&plonge===NP&&repr===NP&&but>0,`penalty ${CONF[conf][0]}, mi-temps ${mi} : tireur, commandes, gardien, reprise`,`tireur ${bon}, tir et plongeon ${plonge}, reprise ${repr} sur ${NP} ; ${but} buts, ${arret} sans but`)}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
