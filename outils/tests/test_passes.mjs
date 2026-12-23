#!/usr/bin/env node
/* Tests déterministes du choix de passe du CPU : pickPass() ne choisit jamais un coéquipier hors-jeu (issue 31).
   Usage : node outils/tests/test_passes.mjs   (Node 22, sans navigateur : modules du jeu chargés avec un DOM minimal) */
import {readFileSync} from 'node:fs';
Object.assign(globalThis,{location:{search:'',href:'',hostname:''},localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},
  document:{querySelector:()=>null,addEventListener(){},createElement:()=>({getContext:()=>null,style:{}})}});globalThis.window=globalThis;let tir=.1;Math.random=()=>tir; // rnd() fixé (tirages déterministes), modifiable par cas

const J=new URL('../../js/',import.meta.url);
const S=await import(new URL('core/state.js',J)),{pickPass,passType,carrierAI,spCands,think}=await import(new URL('ai/tactical.js',J)),{passTo,powPass}=await import(new URL('physics/ball.js',J));
let fails=0,appels=0;const PW=105;
const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
// règle du jeu elle-même : offsideSet() est lue dans core/loop.js (ce module demande un navigateur, il n'est pas importable ici)
const src=readFileSync(new URL('core/loop.js',J),'utf8').match(/^function offsideSet\(p\)\{[\s\S]*?\n(?=function )/m);
if(!src)throw new Error('offsideSet() introuvable dans core/loop.js');
const regle=new Function('S','other','PW',src[0].replace(/\bG\.ball\b/g,'S.G.ball')+'return offsideSet')(S,S.other,PW);
S.provideHooks({offsideSet:p=>{appels++;return regle(p)},maxSpd:()=>7,sfxKick(){},comNarr(){},switchCtrl(){},com(){},MS:()=>({sh:0})});

// porteur o en (64,34) ; ligne adverse à 79 m ; cible H en (hx,23) démarquée ; soutien R en retrait si soutien=true
function scene(tac,dir,{hx=80,soutien=true,ox=64,oy=34,hy=23}={}){
  const X=x=>dir>0?x:PW-x,eq=(d,t)=>({dir:d,tac:t,human:false,line:60,T:{s:[80,80,80,80,80],c:'A',n:''},pl:[],st:{pa:0,sh:0,on:0}}),A=eq(dir,tac),B=eq(-dir,'eq');
  const pl=(tm,role,x,y)=>{const p={team:tm,role,i:tm.pl.length,name:'',x:X(x),y,vx:0,vy:0,dvx:0,dvy:0,fx:tm.dir,fy:0,sta:1,near:0,cool:0,stun:0,slide:0,dec:0,lockT:0,ddx:tm.dir,ddy:0};tm.pl.push(p);if(role==='GK')tm.gk=p;return p};
  const gk=pl(A,'GK',3,34),o=pl(A,'MF',ox,oy),H=pl(A,'FW',hx,hy),R=soutien?pl(A,'MF',56,20):null;
  pl(B,'GK',102,34);const d1=pl(B,'DF',79,38),d2=pl(B,'DF',76,54);
  S.setG({time:12,t:12,live:12,dur:600,fat:1,diff:1,half:1,phase:'play',spType:null,teams:[A,B],A,B,ball:{owner:o,x:o.x,y:o.y,z:0,vx:0,vy:0,vz:0,spin:0,kt:-9,pT:12,lastTeam:A,touch:o,target:null}});
  think();return{A,B,gk,o,H,R,d1,d2,dir,X}}
const n=(s,r)=>{const m=r&&(r.m||r);return !m?'aucun':m===s.H?'cible':m===s.R?'soutien':m.role};
const choix=(s,...a)=>pickPass(s.o,s.dir,0,false,...a);

for(const tac of['def','eq','off'])for(const dir of[1,-1]){const m=`${tac}${dir<0?' (miroir)':''}`;
  // 1 : cible hors-jeu
  {const s=scene(tac,dir);appels=0;const hj=regle(s.o).includes(s.H),r=choix(s);
    ok(hj&&r&&r.m===s.R&&appels===1,`${m} : cible hors-jeu écartée, liste calculée une fois`,`choix ${n(s,r)}, ${appels} calcul`);
    // porteur sous pression : le CPU passe, jamais vers la cible hors-jeu
    s.d2.x=s.o.x+s.dir*2.2;s.d2.y=s.o.y+1;tir=.31;carrierAI(s.o,1/120);tir=.1;const b=S.G.ball;
    ok(b.target===s.R&&!(b.offs||[]).includes(b.target),`${m} : décision complète du porteur, passe vers un joueur en jeu`,`passe vers ${n(s,b.target)}`)}
  // 2 : la même cible, en jeu
  {const s=scene(tac,dir,{hx:78.5}),r=choix(s);ok(!regle(s.o).includes(s.H)&&r&&r.m===s.H,`${m} : cible en jeu toujours choisie`,`choix ${n(s,r)}`)}
  // 3 : aucune cible disponible
  {const s=scene(tac,dir,{soutien:false}),r=choix(s);let err=null;S.G.ball.pT=5;tir=.31;try{carrierAI(s.o,1/120)}catch(e){err=e}tir=.1;
    ok(r===null&&!err&&S.G.ball.owner===s.o&&s.A.st.pa===0&&Math.hypot(s.o.dvx,s.o.dvy)>1,`${m} : aucune cible, le porteur garde le ballon et avance`,err?err.message:`${s.A.st.pa} passe`)}
  // 4 : remises en jeu exemptées, puis coup franc (non exempté)
  for(const t of['throw','corner','gk']){const s=scene(tac,dir);s.o.locked=true;S.G.spType=t;const r=choix(s);if(r)passTo(s.o,r.m);
    ok(r&&r.m===s.H&&S.G.ball.offs===null,`${m} : remise en jeu exemptée (${t}), cible conservée`,`choix ${n(s,r)}`)}
  {const s=scene(tac,dir);s.o.locked=true;S.G.spType='free';const r=choix(s);ok(r&&r.m===s.R,`${m} : coup franc, cible hors-jeu écartée`,`choix ${n(s,r)}`)}
  // coups francs joués en entier par carrierAI() (chemin réel : spCands), puis touche exemptée et sélection humaine
  for(const t of['free','ifree']){const s=scene(tac,dir);s.o.locked=true;s.o.lockT=3;S.G.spType=t;const hum=spCands(s.A,s.o).includes(s.H);carrierAI(s.o,1/120);const b=S.G.ball;
    ok(b.target===s.R&&b.offs.includes(s.H)&&hum,`${m} : coup franc CPU (${t}), passe vers un joueur en jeu, liste du joueur humain inchangée`,`passe vers ${n(s,b.target)}`)}
  {const s=scene(tac,dir,{soutien:false});s.o.locked=true;s.o.lockT=3;S.G.spType='ifree';carrierAI(s.o,1/120);const b=S.G.ball;
    ok(b.owner===null&&b.target===null&&b.vx*s.dir>0,`${m} : coup franc CPU sans cible en jeu, ballon joué devant`,`passe vers ${n(s,b.target)}`)}
  {const s=scene(tac,dir,{hx:80,ox:75,oy:15});s.o.locked=true;s.o.lockT=3;S.G.spType='throw';s.R.x=s.X(40);carrierAI(s.o,1/120);const b=S.G.ball;
    ok(b.target===s.H&&b.offs===null,`${m} : touche CPU, cible au-delà de la ligne toujours possible`,`touche vers ${n(s,b.target)}`)}
  // 5 : centre direct, décidé avant pickPass() : conservé vers un joueur en jeu, jamais vers un joueur hors-jeu
  for(const enJeu of[true,false]){const s=scene(tac,dir,{ox:85,oy:8,hx:94,hy:33});if(enJeu)s.d1.x=s.X(96);const hj=regle(s.o).includes(s.H);carrierAI(s.o,1/120);const b=S.G.ball;
    ok(hj!==enJeu&&(enJeu?b.target===s.H&&b.vz>0&&!b.offs.includes(s.H):b.target!==s.H),`${m} : centre direct, cible ${enJeu?'en jeu, conservé':'hors-jeu, écartée'}`,`passe vers ${n(s,b.target)}`)}
  // deux cibles dans la surface : la mieux placée est hors-jeu, le centre va à l'autre
  {const s=scene(tac,dir,{ox:92,oy:8,hx:97,hy:34});s.R.x=s.X(91);s.R.y=30;carrierAI(s.o,1/120);const b=S.G.ball;
    ok(regle(s.o).includes(s.H)&&b.target===s.R&&b.vz>0,`${m} : centre direct reporté sur le partenaire en jeu`,`centre vers ${n(s,b.target)}`)}
  // 6 : la ligne défensive bouge entre la décision et la frappe
  {const s=scene(tac,dir),a=choix(s);s.d1.x=s.X(83);const b=choix(s);
    ok(a.m===s.R&&b&&b.m===s.H,`${m} : ligne qui recule, cible de nouveau possible à la décision suivante`,`${n(s,a)} puis ${n(s,b)}`);
    s.d1.x=s.X(74);passTo(s.o,b.m,'ground');const offs=S.G.ball.offs;
    ok(offs.includes(s.H),`${m} : ligne qui remonte avant la frappe, position jugée à la frappe comme avant`,offs.includes(s.H)?'cible signalée':'cible non signalée')}
  // équipe humaine : assistance inchangée ; en carrière, seuls les coéquipiers joués par le CPU sont filtrés
  {const s=scene(tac,dir,{soutien:false});s.A.human=true;s.A.ctrl=s.o;const a=choix(s),g=pickPass(s.o,s.dir,0,true,true);S.G.meP=s.o;const c=choix(s);S.G.meP=s.gk;const d=choix(s);
    ok(a&&a.m===s.H&&g&&g.m===s.H&&c&&c.m===s.H,`${m} : joueur humain, sélection inchangée`,`choix ${n(s,a)}, ${n(s,g)}, ${n(s,c)}`);
    ok(d===null,`${m} : carrière, coéquipier joué par le CPU filtré`,`choix ${n(s,d)}`)}
  // 7 : appui court sur Passe, joueur humain, défenseur sur la ligne de passe : ballon au sol ; le type lobé reste disponible
  {const mk=hx=>{const s=scene(tac,dir,{hx,soutien:false});s.A.human=true;s.A.ctrl=s.o;s.d2.x=(s.o.x+s.H.x)/2;s.d2.y=(s.o.y+s.H.y)/2;return s};
    for(const[att,y]of[['lobt',38],['lob',25]]){const s=mk(78);s.d1.y=y;const ty=passType(s.o,s.H);powPass(s.o,s.dir,-.7,0,true,false,false,1);const b=S.G.ball;
      ok(ty===att&&b.target===s.H&&b.vz===0,`${m} : appui court sur Passe, ligne coupée, ballon au sol`,`${ty} évité, vz ${b.vz}`)}
    {const s=mk(78);s.o.x=s.X(44);s.d2.x=s.X(60);s.d2.y=50;powPass(s.o,s.dir,-.32,1,false,false,false,1);const b=S.G.ball;
      ok(b.target===s.H&&b.vz===0,`${m} : appui long sur Passe, receveur à plus de 28 m, ballon au sol`,`vz ${b.vz}`)}
    const s=mk(78);passTo(s.o,s.H,'lob');ok(S.G.ball.vz>3,`${m} : passe lobée demandée, toujours en l'air`,`vz ${S.G.ball.vz.toFixed(1)}`)}
}
console.log(fails?`${fails} échec(s)`:'tous les tests réussis');process.exit(fails?1:0)
