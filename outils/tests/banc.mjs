/* Banc commun aux tests du gardien pris en main et du multijoueur en compétition (P1-FINAL) : le vrai moteur sans navigateur, à 120 Hz.
   Tirages déterministes, sauvegarde en mémoire (coffre) et manettes simulées (pads). JS=/chemin/js/ teste une autre version du jeu. */
let etat=1;export const graine=g=>{etat=g>>>0};Math.random=()=>{etat=(Math.imul(1664525,etat)+1013904223)>>>0;return etat/4294967296}; // avant les imports : rnd = Math.random
export const coffre={},pads=[],ecoute={};
const rien=()=>{},faux=function(){return el};
// DOM neutre : n'importe quel élément accepte tout ; les écouteurs du document et de la fenêtre sont gardés
const el=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?h=>h==='number'?0:'':k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:k in t&&k!=='name'?t[k]:el,set:(t,k,v)=>{t[k]=v;return true},apply:()=>el,construct:()=>el});
for(const[k,v]of Object.entries({location:{search:'',href:'http://x/',hostname:'x',hash:''},localStorage:{getItem:k=>coffre[k]??null,setItem:(k,v)=>{coffre[k]=String(v)},removeItem:k=>{delete coffre[k]}},navigator:{userAgent:'',platform:'',language:'fr',getGamepads:()=>pads,maxTouchPoints:0},window:globalThis,self:globalThis,
  addEventListener:(t,f)=>{(ecoute[t]=ecoute[t]||[]).push(f)},removeEventListener:rien,scrollTo:rien,matchMedia:q=>({matches:!/coarse/.test(q),addEventListener:rien}),requestAnimationFrame:()=>0,cancelAnimationFrame:rien,innerWidth:1280,innerHeight:720,devicePixelRatio:1,getComputedStyle:()=>el,fetch:()=>new Promise(rien),
  Image:faux,MutationObserver:faux,ResizeObserver:faux,screen:{},setTimeout:()=>0,setInterval:()=>0,document:new Proxy({},{get:(t,k)=>k==='hidden'?false:k==='activeElement'||k==='fonts'?null:k==='querySelectorAll'?()=>[]:el})}))
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
const J=process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href,mod=n=>import(J+n);
export const L=await mod('core/loop.js'),S=await mod('core/state.js'),I=await mod('ui/input.js'),M=await mod('ui/menus.js'),B=await mod('physics/ball.js'),{TEAMS,pool,COMPS}=await mod('data/teams.js');
const A=await mod('animation/mixer.js');globalThis.THREE=undefined;A.MX.st=A.HM.st='err';
/* manettes absentes plus d'une seconde : au-delà du délai toléré avant la pause (padVeille) */
let avance=0;const now0=performance.now.bind(performance);performance.now=()=>now0()+avance;
export const coupure=()=>{I.pollPads();avance+=1100;I.pollPads()};
export const h=1/120,PW=105,PH=68,eq=c=>TEAMS.findIndex(t=>t.c===c);
let fails=0;export const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
export const fin=()=>{console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)};
Object.assign(S.cfg,{diff:1,dur:5,wx:'beau',tod:'jour',snd:false,voice:false,vox:false,subs:'off',mode:'cpu',a:eq('FRA'),b:eq('BRA')});
const{K,E,U}=S;export const vide=()=>{for(const o of[K,E,U])for(const k in o)delete o[k]};
export const appuie=(...L)=>{for(const k of L){if(!K[k])E[k]=true;K[k]=true}},lache=(...L)=>{for(const k of L)if(K[k]){delete K[k];U[k]=true}};
/* n pas du moteur ; les fronts de touche ne valent que pour le premier, comme dans loop() */
export const pas=(n=1,f)=>{for(let i=0;i<n;i++){L.step(h,true);for(const o of[E,U])for(const k in o)delete o[k];if(f&&f(i))return i}return n};
/* place un joueur en mètres depuis la ligne de but défendue par tm */
export const met=(tm,q,a,y=34,o={})=>Object.assign(q,{x:tm.dir>0?a:PW-a,y,vx:0,vy:0,dvx:0,dvy:0,stun:0},o);
export const libre=o=>Object.assign(S.G.ball,{z:0,vx:0,vy:0,vz:0,spin:0,owner:null,target:null,offs:null,kicker:null,kt:S.G.time-9,shot:false,sv:0,bp:false},o);
export const porte=(v,d=.5)=>libre({x:v.x+v.fx*d,y:v.y+v.fy*d,owner:v,touch:v,lastTeam:v.team,kicker:v});
/* remet le match en jeu ouvert, tout le monde écarté et immobile */
export function calme(mi=1){const G=S.G;G.lu=null;if(mi===2){G.half=2;for(const t of G.teams)t.dir=-Math.abs(t.dir)*(t===G.A?1:-1)}
  Object.assign(G,{time:50,t:mi===2?G.dur*.6:50,live:50,phase:'play',phaseT:0,ko:null,koPass:null,spOn:null,spType:null,spC:null,next:null,lastShot:-9,lastSave:null,adv:null,pen:null,penDive:null});
  for(const t of G.teams){for(const q of t.pl)Object.assign(q,{x:52.5,y:4+q.i*2,vx:0,vy:0,dvx:0,dvy:0,locked:false,stun:99,slide:0,cool:0,dive:0,fx:t.dir,fy:0,anim:null,charge:0,pch:null,sta:1,fat:0,hand:false});met(t,t.gk,1);t.gk.smT=t.gk.blT=-9}
  libre({x:52.5,y:34});vide();return G}
