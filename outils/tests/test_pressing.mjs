#!/usr/bin/env node
/* Tests déterministes des rôles défensifs de think() : un joueur indisponible (immobilisé, en glissade, exclu) ne presse pas et ne chasse pas le ballon libre (issue 27).
   Usage : node outils/tests/test_pressing.mjs   (Node 22, sans navigateur : modules du jeu chargés avec un DOM minimal) */
Object.assign(globalThis,{location:{search:'',href:'',hostname:''},localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},
  document:{querySelector:()=>null,addEventListener(){},createElement:()=>({getContext:()=>null,style:{}})}});globalThis.window=globalThis;Math.random=()=>.1; // rnd() fixé (tirages déterministes)

const J=new URL('../../js/',import.meta.url).href;
const S=await import(J+'core/state.js'),{movePl}=await import(J+'physics/movement.js'),{think,aiPlayer}=await import(J+'ai/tactical.js');
const h=1/120,TACS=['def','eq','off'];let fails=0;
const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
// slideStep : même fin de glissade que core/loop.js (0,45 s au sol)
S.provideHooks({maxSpd:()=>7,injure(){},startSlide(){},slideStep(p,dt){p.slide-=dt;if(p.slide<=0){p.slide=0;p.stun=.45}}});

const indispo=p=>!!p&&(p.stun>0||p.slide>0||!!p.off);
// 4-3-3 face à un porteur fixe à 24 m du but défendu ; ax, ay : attaquant de soutien
function scene(tac,dir=1){
  const X=x=>dir>0?x:105-x,A={dir,tac,human:false,T:{s:[75,75,75,75,75],c:'A'},pl:[]},B={dir:-dir,human:false,T:{s:[75,75,75,75,75],c:'B'},pl:[]};
  const pl=(tm,role,i,x,y)=>{const p={team:tm,role,i,x:X(x),y,bx:x,by:y,vx:0,vy:0,dvx:0,dvy:0,fx:tm.dir,fy:0,sta:1,near:0,cool:0,stun:0,slide:0};tm.pl.push(p);return p};
  pl(A,'GK',0,2,34);[[18,10],[18,27],[18,41],[18,58],[22,14],[22,36],[22,54],[45,10],[45,34],[45,58]].forEach(([x,y],i)=>pl(A,i<4?'DF':i<7?'MF':'FW',i+1,x,y));
  pl(B,'GK',0,103,34);const o=pl(B,'FW',1,24,34);pl(B,'FW',2,20,50);
  S.setG({time:12,live:1,dur:600,fat:1,diff:1,half:1,phase:'play',teams:[A,B],A,B,ball:{owner:o,x:o.x,y:o.y,z:0,vx:0,vy:0,vz:0,lastTeam:B,target:null}});
  return{A,B,o}}
const pas=A=>{think();const r={p:A.presser,d:A.d2,c:A.cover,bad:indispo(A.presser)};
  for(const q of A.pl)if(q.role!=='GK')aiPlayer(q,h);for(const q of A.pl)if(q.role!=='GK')movePl(q,h);S.G.time+=h;return r};
const n=p=>p?p.role+p.i:'aucun';

for(const tac of TACS)for(const dir of[1,-1]){const m=`${tac}${dir<0?' (miroir)':''}`;
  // tous disponibles : rôles attribués par distance, comme avant
  {const{A,o}=scene(tac,dir);think();const s=A.pl.filter(p=>p.role!=='GK').sort((a,c)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(c.x-o.x,c.y-o.y)),two=tac==='eq'||tac==='off';
    ok(A.presser===s[0]&&A.d2===(two?s[1]:null)&&A.cover===s[two?2:1],`${m} : rôles inchangés quand tous sont disponibles`,`presseur ${n(A.presser)}, d2 ${n(A.d2)}, couverture ${n(A.cover)}`)}
  // 1 et 2 : immobilisé 1 s puis reprise
  {const{A,o}=scene(tac,dir);think();const v=A.presser;v.stun=1;let bad=0,none=0,dup=0;const x0=v.x,y0=v.y;let i=0;
    for(;v.stun>0;i++){const r=pas(A);if(r.bad)bad++;if(!r.p||!r.c)none++;if([r.p,r.d,r.c].includes(v)||r.p===r.d||r.p===r.c||r.d&&r.d===r.c)dup++}
    ok(i>=120&&!bad&&!none&&!dup&&v.x===x0&&v.y===y0,`${m} : presseur immobilisé 1 s, relayé aussitôt`,`${bad}/${i} décisions avec un presseur immobilisé`);
    v.x=o.x-o.team.dir*-.6;v.y=o.y;v.vx=v.vy=0;think();ok(A.presser===v,`${m} : reprise du pressing dès la fin de l'immobilisation`,`presseur ${n(A.presser)}`)}
  // 3 : glissade (0,6 s) puis 0,45 s au sol
  {const{A}=scene(tac,dir);think();const v=A.presser;v.slide=.6;let bad=0,role=0,i=0;for(;indispo(v);i++){const r=pas(A);if(r.bad)bad++;if([r.p,r.d,r.c].includes(v))role++}
    ok(i>=120&&!bad&&!role,`${m} : joueur en glissade puis au sol, sans rôle`,`${bad}/${i} décisions avec un presseur en glissade ou au sol`)}
  // joueur exclu
  {const{A}=scene(tac,dir);think();const v=A.presser;v.off=true;think();ok(A.presser&&![A.presser,A.d2,A.cover].includes(v)&&!A.pl.some(p=>p===v&&p.mark),`${m} : joueur exclu écarté`,`presseur ${n(A.presser)}`)}
  // ballon libre : le chasseur est toujours un joueur disponible
  {const libre=()=>{const{A}=scene(tac,dir),b=S.G.ball;b.owner=null;think();return{A,v:A.chaser}};
    for(const[l,k,t]of[['immobilisé 1 s','stun',1],['en glissade puis au sol','slide',.6]]){const{A,v}=libre();v[k]=t;let bad=0,none=0,i=0;
      for(;indispo(v);i++){think();if(indispo(A.chaser))bad++;if(!A.chaser)none++;movePl(v,h);S.G.time+=h}
      ok(i>=120&&!bad&&!none,`${m} : chasseur ${l}, relayé aussitôt`,`${bad}/${i} décisions avec un chasseur indisponible`);
      think();ok(A.chaser===v,`${m} : chasseur ${l}, réattribué dès son retour`,`chasseur ${n(A.chaser)}`)}
    {const{A,v}=libre();v.off=true;think();ok(A.chaser&&A.chaser!==v,`${m} : chasseur exclu écarté`,`chasseur ${n(A.chaser)}`)}
    {const{A}=libre(),L=A.pl.filter(p=>p.role!=='GK');for(const p of L)p.stun=1;let bad=0,i=0;for(;L[0].stun>0;i++){pas(A);if(A.chaser)bad++}
      think();const u=A.chaser;ok(i>=120&&!bad&&u&&!indispo(u),`${m} : aucun candidat, aucun chasseur, puis réattribution`,`${bad}/${i} décisions avec un chasseur, puis ${n(u)}`)}}
  // 4 : aucun candidat, puis un seul
  {const{A}=scene(tac,dir);for(const p of A.pl)if(p.role!=='GK')p.stun=.5;let err=null,r;try{r=pas(A)}catch(e){err=e}
    ok(!err&&r.p===null&&r.d===null&&r.c===null&&A.pl.every(p=>!p.mark),`${m} : aucun défenseur disponible, aucun rôle et aucune erreur`,err?err.message:`presseur ${n(r.p)}`);
    const u=A.pl[2];u.stun=0;think();ok(A.presser===u&&A.d2===null&&A.cover===null,`${m} : un seul disponible, il presse`,`presseur ${n(A.presser)}`)}
}
// équipe humaine : le joueur dirigé fait le pressing s'il est proche et disponible, sinon un partenaire prend le relais
{const{A}=scene('eq');A.human=true;A.ctrl=A.pl[6];A.sec=false;think();ok(A.presser!==A.ctrl&&A.cover&&A.cover!==A.ctrl,'humain : joueur dirigé disponible, rôle jamais pris par l\'IA',`presseur ${n(A.presser)}, couverture ${n(A.cover)}`);
  A.ctrl.stun=1;think();ok(A.presser&&A.presser!==A.ctrl&&!indispo(A.presser),'humain : joueur dirigé immobilisé, un partenaire presse',`presseur ${n(A.presser)}`)}
{const{A}=scene('eq');S.G.ball.owner=null;A.human=true;A.ctrl=A.pl[6];think();const a=A.chaser;A.ctrl.stun=1;think();ok(a===null&&A.chaser&&A.chaser!==A.ctrl&&!indispo(A.chaser),'humain : ballon libre, joueur dirigé immobilisé, un partenaire chasse',`avant ${n(a)}, après ${n(A.chaser)}`)}
console.log(fails?`${fails} échec(s)`:'tous les tests réussis');process.exit(fails?1:0)
