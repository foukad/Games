#!/usr/bin/env node
/* Tests déterministes des dégagements du gardien (P1.10) : direction, puissance et espace libre pour J1 et J2, relances courtes conservées, choix du CPU.
   Usage : node outils/tests/test_degagements.mjs   (Node 22, sans navigateur : vrai step() à 120 Hz, vraies touches)
   JS=/chemin/js/ teste une autre version du jeu ; MESURES=1 affiche chaque dégagement. */
let etat=1,tirages=0;Math.random=()=>{tirages++;etat=(Math.imul(1664525,etat)+1013904223)>>>0;return etat/4294967296}; // avant l'import : rnd = Math.random
// DOM neutre : n'importe quel élément accepte tout (rendu, menus et sons absents)
const el=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?h=>h==='number'?0:'':k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:k in t&&k!=='name'?t[k]:el,set:(t,k,v)=>{t[k]=v;return true},apply:()=>el,construct:()=>el}),rien=()=>{},faux=function(){return el};
for(const[k,v]of Object.entries({location:{search:'',href:'http://x/',hostname:'x',hash:''},localStorage:{getItem:()=>null,setItem:rien,removeItem:rien},navigator:{userAgent:'',platform:'',language:'fr',getGamepads:()=>[],maxTouchPoints:0},window:globalThis,self:globalThis,
  addEventListener:rien,removeEventListener:rien,scrollTo:rien,matchMedia:()=>({matches:true,addEventListener:rien}),requestAnimationFrame:()=>0,cancelAnimationFrame:rien,innerWidth:1280,innerHeight:720,devicePixelRatio:1,getComputedStyle:()=>el,fetch:()=>new Promise(rien),
  Image:faux,MutationObserver:faux,ResizeObserver:faux,screen:{},setTimeout:()=>0,setInterval:()=>0,document:new Proxy({},{get:(t,k)=>k==='hidden'?false:k==='activeElement'||k==='fonts'?null:k==='querySelectorAll'?()=>[]:el})}))
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
const J=process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href;
const L=await import(J+'core/loop.js'),S=await import(J+'core/state.js'),A=await import(J+'animation/mixer.js'),{TEAMS}=await import(J+'data/teams.js');
globalThis.THREE=undefined;A.MX.st=A.HM.st='err';
const h=1/120,PW=105,PH=68,MES=!!process.env.MESURES;let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
Object.assign(S.cfg,{diff:1,dur:5,wx:'beau',tod:'jour',snd:false,voice:false,vox:false,subs:'man',a:TEAMS.findIndex(t=>t.c==='FRA'),b:TEAMS.findIndex(t=>t.c==='BRA')});
const {K,E,U}=S,vide=()=>{for(const o of[K,E,U])for(const k in o)delete o[k]};
/* un pas du moteur réel à 120 Hz ; les touches enfoncées ou relâchées ne valent que pour ce pas, comme dans loop() */
const pas=()=>{L.step(h,true);for(const o of[E,U])for(const k in o)delete o[k]};
const appuie=k=>{E[k]=K[k]=true},lache=k=>{delete K[k];U[k]=true};
const T={1:{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD',pass:'KeyC',lob:'KeyV',tir:'Space',geste:'KeyF'},2:{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight',pass:'KeyK',lob:'KeyO',tir:'KeyL',geste:'KeyU'}};
/* mise en place : gardien du joueur j ballon en main (ou au pied), à 8 m de sa ligne ; mates et opps = [profondeur, côté] dans le repère du gardien */
let pret=0;
function place(j,mi,mates,opps,o={}){if(!pret){S.cfg.mode='pvp';L.startGame();pret=1;S.G.D0=S.G.teams.map(t=>t.dir)}
  const G=S.G;G.teams.forEach((t,i)=>{t.dir=G.D0[i]*(mi===2?-1:1);t.human=!o.cpu;t.gkAim=o.garde?t.gkAim:null;t.subReq=null;t.asT=9});
  const tm=j===1?G.A:G.B,op=S.other(tm),gk=tm.gk,X=a=>tm.dir>0?a:PW-a,Y=c=>34+c;
  for(const[t,l,k]of[[tm,mates,0],[op,opps,1]]){let n=0;for(const q of t.pl){const p=q===t.gk?(k?[103,0]:[8,0]):l[n++]||[k?100:2,k?-30+n:-32+n*.1];
    Object.assign(q,{x:X(p[0]),y:Y(p[1]),vx:0,vy:0,dvx:0,dvy:0,fx:t.dir,fy:0,locked:false,stun:q===gk?0:99,slide:0,hold:0,wu:null,charge:0,pch:null,wall:null,skill:null,anim:null,hand:false,sta:1,fat:0,off:false})}}
  op.ctrl=op.pl.find(q=>q!==op.gk);tm.ctrl=tm.pl.find(q=>q!==gk);
  Object.assign(G,{half:mi,add1:null,add2:null,waitSaid:0,time:G.time+60,t:mi===2?G.dur*.6:50,live:50,phase:'play',phaseT:0,ko:null,koPass:null,spOn:null,spType:null,spC:null,next:null,pen:null,lu:null,kq:null,rpS:null,subRest:0});
  Object.assign(G.ball,{x:gk.x+tm.dir*.4,y:34,z:0,vx:0,vy:0,vz:0,owner:gk,touch:gk,lastTeam:tm,kicker:gk,kt:G.time-9,pT:G.time,target:null,offs:null,shot:false,bp:false});
  gk.hand=!o.pied;vide();etat=(o.graine||7)*7919;for(let i=0;i<(o.cpu?0:60);i++)pas();return{G,tm,op,gk,X,Y}}
/* appui réel : dir = [profondeur, côté] en touches, tenue en secondes ; rend l'angle à la visée, le premier rebond et le receveur */
function degage(j,mi,mates,opps,dir,k,tenue=.05,o={}){const C=place(j,mi,mates,opps,o),{G,tm,gk}=C,b=G.ball,t=T[j],D=[];
  if(dir[0])D.push(dir[0]*tm.dir>0?t.r:t.l);if(dir[1])D.push(dir[1]>0?t.d:t.u);D.forEach(appuie);pas();const x0=b.x,y0=b.y;
  appuie(t[k]);for(let i=0;i<Math.round(tenue*120)&&b.owner===gk;i++)pas();for(const q of tm.pl)q.stun=0;if(b.owner===gk){lache(t[k]);pas()}const arme=!!gk.wu;for(let i=0;i<90&&b.owner===gk;i++)pas();
  vide();if(b.owner===gk)return{non:1};const r={cible:b.target,vz:b.vz,arme,ctrl:tm.ctrl};const vx=b.vx*tm.dir,vy=b.vy,m=Math.hypot(...dir)||1;
  const c=(vx*(dir[0]||(dir[1]?0:1))+vy*dir[1])/Math.hypot(vx,vy)/m;r.angle=Math.acos(Math.min(1,c))*57.3;r.vit=Math.hypot(vx,vy);
  for(let n=0,z=b.vz;b.vz&&b.vz<=z&&n<600&&!b.owner;n++){z=b.vz;pas()}r.sol=Math.hypot(b.x-x0,b.y-y0);r.X=(b.x-x0)*tm.dir;r.C=C;return r}
const info=r=>r.non?'pas parti':`angle ${r.angle.toFixed(0)}°, premier rebond ${r.sol.toFixed(1)} m`,voir=(l,r)=>{if(MES)console.log('   ',l,info(r),r.cible?'receveur '+r.cible.num:'sans receveur')};
const LARGE=[[40,22],[40,-22]];
for(const j of[1,2])for(const mi of[1,2]){const N=`J${j}, mi-temps ${mi} : `,de=(...a)=>{const r=degage(j,mi,...a);voir(N+a[2]+' '+a[3]+' '+(a[4]??.05),r);return r};
  // 1. direction : les coéquipiers sont à environ 35° de l'axe, le ballon doit suivre la visée
  {const L=[[1,0],[1,1],[1,-1],[0,1],[0,-1]].map(d=>de(LARGE,[],d,'tir',.6)),e=Math.max(...L.map(r=>r.non?999:r.angle));ok(e<5,N+'direction visée respectée, appui maintenu',`écart maximal ${e.toFixed(0)}°`)}
  {const L=[[1,0],[0,1]].map(d=>de(LARGE,[],d,'lob')),e=Math.max(...L.map(r=>r.non?999:r.angle));ok(e<27,N+'direction visée respectée, appui court',`écart maximal ${e.toFixed(0)}°`)}
  // 2. puissance
  {const L=[.2,.4,.6,.8,1.05].map(s=>de([],[],[1,0],'tir',s).sol),d=L.map(v=>v.toFixed(0)).join(' / ');ok(L.every((v,i)=>!i||v>L[i-1]+3)&&L[0]<26&&L[4]>45,N+'la jauge fixe la longueur',d+' m')}
  // 3. espace libre : seul coéquipier marqué sur le côté, terrain vide devant
  {const r=de([[45,20]],[[46,20]],[1,0],'lob',.6);ok(!r.non&&r.angle<5&&r.cible&&r.cible.role!=='GK'&&r.ctrl===r.cible,N+'dégagement dans l\'espace libre, un coéquipier le poursuit',info(r))}
  {const r=de([[52,1]],[],[1,0],'tir',.7);ok(!r.non&&r.cible===r.C.tm.pl.find(q=>q!==r.C.gk),N+'un coéquipier au point visé reçoit le ballon',info(r))}
  // appui court : dégagement vers un coéquipier dans l'axe, comme avant
  {const r=de([[45,3],[60,-4]],[],[1,0],'tir');ok(!r.non&&r.cible&&r.sol>30,N+'appui court : coéquipier lointain dans l\'axe',info(r))}
  // la visée d'une possession précédente ne sert plus
  {de(LARGE,[],[0,-1],'tir');const r=degage(j,mi,[[45,3]],[],[0,0],'tir',.05,{garde:1}),b=degage(j,3-mi,[[45,3]],[],[0,0],'tir',.05,{garde:1});ok(r.X>15&&b.X>15,N+'sans direction, le dégagement part vers l\'avant',`${r.X.toFixed(0)} et ${b.X.toFixed(0)} m vers l'avant`)}
  // 5. relances courtes
  {const L=[['pass',{}],['geste',{}],['pass',{pied:1}]].map(([k,o])=>degage(j,mi,[[22,5],[50,0]],[],[1,0],k,.05,o));ok(L.every(r=>!r.non&&r.vz===0&&r.cible===r.C.tm.pl.find(q=>q!==r.C.gk)),N+'relances courtes au sol (main, Geste, pied)',L.map(r=>r.vit.toFixed(1)).join(' / ')+' m/s')}
}
// geste armé (modèle 3D présent) : le ballon part après l'élan, dans l'espace visé
{const g=(pret||place(1,1,[],[]),S.G.A.gk),m3=g.m3;A.HM.ok=true;g.m3={hm:1};const r=degage(1,1,LARGE,[],[1,0],'tir',.6);A.HM.ok=false;g.m3=m3;ok(r.arme&&r.angle<5&&r.sol>30,'élan du gardien conservé pour un dégagement dans l\'espace',info(r))}
// 4. CPU : ballon en main, le coéquipier dont le couloir est coupé n'est pas choisi au sol
{let mal=0,n=0,sol=0;for(let g=1;g<=40;g++){const{G,tm,gk}=place(1,1,[[24,-8],[24,8],[50,0]],[[16,-4]],{cpu:1,graine:g}),b=G.ball,[coupe]=tm.pl.filter(q=>q!==gk);G.ctl.length&&(tm.human=false);gk.hold=5;gk.gkRel=0;
    for(let i=0;i<30&&b.owner===gk;i++)pas();if(b.owner===gk)continue;n++;if(!b.vz)sol++;if(b.target===coupe)mal++}
  ok(n===40&&mal===0&&sol>0,'CPU : le couloir coupé est évité',`${n} relances, ${sol} au sol, ${mal} vers le joueur coupé`)}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
