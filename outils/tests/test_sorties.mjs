#!/usr/bin/env node
/* Tests déterministes des sorties de terrain (issue 48, P1.4-B2) : ballon entier au-delà de la ligne, première ligne franchie, poteaux et buts.
   Usage : node outils/tests/test_sorties.mjs   (Node 22, sans navigateur : vrais ballPhys(), dead(), goal() et kick())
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
const h=1/120,PW=105,PH=68,R=.115;let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
Object.assign(S.cfg,{mode:'cpu',diff:1,dur:5,wx:'beau',tod:'jour',snd:false,voice:false,vox:false,a:TEAMS.findIndex(t=>t.c==='FRA'),b:TEAMS.findIndex(t=>t.c==='BRA')});
/* ballon libre, joueurs loin ; der : dernière équipe au contact */
function scene(o,der){etat=1;L.startGame();const G=S.G;G.lu=null;G.ctl=[];for(const t of G.teams){t.human=0;t.ctrl=null;for(const q of t.pl)Object.assign(q,{x:52.5,y:30+q.i*.5,vx:0,vy:0,locked:false,stun:9})}
  Object.assign(G,{time:50,t:50,live:50,phase:'play',ko:null,koPass:null,spOn:null,spType:null,lastShot:0,next:null});const p=(der||G.A).pl.find(q=>q.num===9);
  Object.assign(G.ball,{x:50,y:20,z:0,vx:0,vy:0,vz:0,spin:0,owner:null,kicker:p,kt:49,touch:p,lastTeam:p.team,shot:false,target:null,offs:null,sv:0,ind:null,...o});return G}
const pas=G=>{G.time+=h;B.ballPhys(h,true)},entier=b=>b.x<-R||b.x>PW+R||b.y<-R||b.y>PH+R;
/* joue jusqu'à la décision ; nette : ballon entier dehors à cet instant ; tard : pas joués après la sortie complète */
function joue(G,n=360){const b=G.ball;let tard=0;for(let i=0;i<n&&G.phase==='play';i++){if(entier(b))tard++;pas(G)}
  const r={type:G.phase,nette:entier(b),tard,score:G.A.score+G.B.score,x:b.x,y:b.y};if(G.phase==='dead'){r.tm=null;G.next();r.type=G.spType;r.tm=G.spOn.tm;r.p=G.spOn.p}return r}
const def=(G,x)=>G.teams.find(t=>(t.dir>0)===(x<52)),bon=(r,type,tm)=>r.type===type&&r.tm===tm&&r.nette&&!r.tard;

// 1. les 216 cas de l'issue (A, B, C, F, I) : quatre lignes, deux dernières équipes, 4/14/32 m/s, trois hauteurs, trois effets
{const L4=[['touche du haut',{x:40,y:.01},0,-1],['touche du bas',{x:40,y:PH-.01},0,1],['ligne de but gauche',{x:.01,y:15},-1,0],['ligne de but droite',{x:PW-.01,y:15},1,0]];
 let tot=0,nettes=0;for(const[nom,pos,ux,uy]of L4){let bons=0,n=0;for(const k of[0,1])for(const v of[4,14,32])for(const z of[0,1,3])for(const spin of[-.6,0,.6]){
   const G=scene({...pos,z,spin,vx:ux*v,vy:uy*v});G.ball.lastTeam=G.teams[k];const d=def(G,pos.x),der=G.teams[k],r=joue(G);n++;tot++;if(r.nette)nettes++;
   if(uy?bon(r,'throw',S.other(der)):der===d?bon(r,'corner',S.other(d)):bon(r,'gk',d))bons++}
  ok(bons===n,nom+' : bonne reprise, ballon entièrement sorti',bons+'/'+n)}
 console.log(`      décisions anticipées : ${tot-nettes}/${tot}`)}

// 2. quatre coins (cas D et symétriques) : deux lignes franchies pendant le même pas, la première compte
for(const[cx,cy]of[[0,0],[PW,0],[0,PH],[PW,PH]]){const sx=cx?1:-1,sy=cy?1:-1,nom=`coin (${cx} ; ${cy})`;
  const t=scene({x:cx-sx*.01,y:cy-sy*.001,vx:sx*24,vy:sy*32});ok(bon(joue(t),'throw',t.B),nom+' : touche franchie d\'abord');
  for(const k of[0,1]){const g=scene({x:cx-sx*.001,y:cy-sy*.01,vx:sx*32,vy:sy*24});g.ball.lastTeam=g.teams[k];const d=def(g,cx),r=joue(g);
    ok(g.teams[k]===d?bon(r,'corner',S.other(d)):bon(r,'gk',d),nom+' : ligne de but franchie d\'abord, '+(g.teams[k]===d?'corner':'six mètres'))}
  const e=scene({x:cx-sx*.01,y:cy-sy*.01,vx:sx*25,vy:sy*25});ok(['gk','corner'].includes(joue(e).type),nom+' : égalité exacte, ligne de but')}

// 3. ballon sur la ligne ou revenant en jeu : pas d'arrêt
{const G=scene({x:30,y:.02,vx:7});for(let i=0;i<90;i++)pas(G);ok(G.phase==='play','ballon longeant la touche à 2 cm, 7 m/s : en jeu')}
{let n=0;for(const[x,y,vx,vy]of[[30,0,0,-1],[30,PH,0,1],[0,15,-1,0],[PW,15,1,0]]){const G=scene({x:x+vx*.09,y:y+vy*.09,vx:vy*3,vy:vx*3});for(let i=0;i<30;i++)pas(G);if(G.phase==='play'&&!entier(G.ball))n++}ok(n===4,'centre à 9 cm dehors, ballon encore sur la ligne : en jeu sur les quatre lignes',n+'/4')}
{let n=0;for(const s of[1,-1]){const G=scene({x:30,y:s>0?-.05:PH+.05,vy:-s*1,vx:0});pas(G);G.ball.vy=s*6;G.ball.kt=G.time;for(let i=0;i<40;i++)pas(G);if(G.phase==='play'&&(s>0?G.ball.y>1:G.ball.y<PH-1))n++}ok(n===2,'ballon rejoué sur la ligne de touche : revient en jeu',n+'/2')}
{let n=0;for(const s of[1,-1]){const G=scene({x:s>0?PW-.01:.01,y:34,vx:s*6});pas(G);pas(G);const d=s>0?G.ball.x>PW:G.ball.x<0;G.ball.vx=-s*9;G.ball.kt=G.time;for(let i=0;i<40;i++)pas(G);if(d&&G.phase==='play'&&G.A.score+G.B.score===0)n++}ok(n===2,'ballon sauvé sur la ligne de but : ni but ni sortie',n+'/2')}
{let n=0;for(const y of[1,PH-1]){const G=scene({x:30,y,z:.03,vy:y<2?-9:9,vz:-4});if(bon(joue(G),'throw',G.B))n++}ok(n===2,'rebond puis sortie (cas E) : deux touches',n+'/2')}
{let n=0;for(const s of[1,-1]){const G=scene({}),p=G.A.pl.find(q=>q.num===9);Object.assign(p,{x:30,y:s>0?-.2:PH+.2,fx:0,fy:s,locked:true,stun:0});G.ball.owner=p;G.spType='throw';G.spOn=null;for(let i=0;i<20;i++)pas(G);const a=G.phase==='play';B.kick(p,0,s*9,2);let b=0;for(let i=0;i<60;i++){pas(G);if(G.phase!=='play')b++}if(a&&!b)n++}ok(n===2,'remise en touche depuis l\'extérieur (cas J) : aucun second arrêt',n+'/2')}

// 4. buts et poteaux : le but demande le ballon entier, le poteau se juge toujours au passage du centre
for(const s of[1,-1]){const nom=s>0?'but de droite':'but de gauche',X=v=>s>0?v:PW-v;let n=0,m=0;
  for(const v of[4,14,32])for(const y of[31,34,37])for(const z of[0,1.5]){const G=scene({x:X(104.99),y,z,vx:s*v}),r=joue(G);m++;if(r.type==='goal'&&r.score===1&&r.nette&&!r.tard)n++}
  ok(n===m,nom+' : buts, ballon entier derrière la ligne',n+'/'+m);
  n=0;for(const y of[30.34,37.66])for(const v of[8,20,32]){const G=scene({x:X(104.99),y,z:.5,vx:s*v});pas(G);const b=G.ball;if(G.phase==='play'&&Math.abs(b.x-X(104.95))<1e-9&&b.vx*s<-.5*v*.9)n++}
  ok(n===6,nom+' : poteau, rebond vers le terrain',n+'/6');
  {const G=scene({x:X(104.99),y:37.39,z:.5,vx:s*6,vy:4}),r=joue(G);ok(r.type==='goal','      tir croisé entré près du poteau : but',r.type)}
  {const G=scene({x:X(104.99),y:34,z:2.6,vx:s*3,vz:-5}),r=joue(G);ok(r.type===(s>0?'gk':'corner')&&r.nette,'      ballon passé au-dessus puis redescendu : pas de but',r.type)}}

// 5. fin de période : la remise n'est décidée qu'une fois le ballon sorti, puis la période se termine comme avant
{let n=0;for(const s of[1,-1]){const G=scene({x:30,y:s>0?.01:PH-.01,vy:-s*4});G.t=1e4;G.half=1;G.add1=0;let avant=0;while(G.phase==='play'&&avant<99){pas(G);avant++}
  const net=entier(G.ball);if(net&&G.phase==='dead'&&G.next.name==='endPeriod')n++}ok(n===2,'temps écoulé, ballon sorti en touche : fin de période, une fois le ballon dehors',n+'/2')}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
