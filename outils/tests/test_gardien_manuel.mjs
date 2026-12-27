#!/usr/bin/env node
/* Tests déterministes du gardien pris en main (P1.7, issue 39) : déplacement, plongeon, trois niveaux d'aide, aucune décision de l'IA à la place du joueur.
   Usage : node outils/tests/test_gardien_manuel.mjs   (Node 22, sans navigateur) */
import{L,S,I,h,PW,ok,fin,graine,appuie,lache,vide,pas,met,libre,porte,calme}from'./banc.mjs';
const k0=t=>t==='p'?'passe':'tir',NIV=['assisté','semi-assisté','manuel'];
function match(lv,mi=1,camp=0,prise=true){S.cfg.mode=camp?'pvp':'cpu';S.cfg.gkl=lv;graine(1);L.startGame();const G=calme(mi),tm=G.teams[camp],k=camp?{g:'KeyY',u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight',p:'KeyK',t:'KeyL',s:'KeyJ'}:{g:'KeyG',u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD',p:'KeyC',t:'Space',s:'ShiftLeft'};
  if(prise){appuie(k.g);pas();lache(k.g);pas();tm.gk.stun=0}return{G,tm,gk:tm.gk,k,opp:S.other(tm)}}
/* tir libre vers le but de tm, qui franchit la ligne à y m de l'axe */
const tir=(m,{d=16,y=0,v=24,vz=1}={})=>{const{G,tm}=m,x=tm.dir>0?d:PW-d;libre({x,y:34,z:.1,vx:-tm.dir*v,vy:y*v/d,vz,shot:true,kicker:S.other(tm).pl[9],lastTeam:S.other(tm),touch:S.other(tm).pl[9],kt:G.time});G.lastShot=G.time;G.shotK={k:'power',t:G.time}};

for(const camp of[0,1])for(const mi of[1,2]){const N=`J${camp+1}, mi-temps ${mi} : `;
  {const m=match(2,mi,camp),{G,tm,gk,k}=m;ok(tm.gkS===1&&S.ctlP(tm)===gk&&!tm.pl.some(S.isCtrl),N+'gardien pris en main, joueurs de champ rendus à l’IA');
    met(tm,gk,3);for(const[t,vx,vy]of[['u',0,-1],['d',0,1],['l',-1,0],['r',1,0]]){gk.x=tm.dir>0?6:PW-6;gk.y=34;gk.vx=gk.vy=0;const x=gk.x,y=gk.y;appuie(k[t]);pas(60);lache(k[t]);const dx=gk.x-x,dy=gk.y-y;ok(vx*dx+vy*dy>.8&&Math.abs(vx*dy)+Math.abs(vy*dx)<.05,N+'déplacement '+t+' en coordonnées écran',dx.toFixed(2)+' ; '+dy.toFixed(2))}}
  for(const lv of[0,1,2])for(const c of[-1,1]){const m=match(lv,mi,camp),{gk,k}=m;tir(m,{y:2*c});pas(18);appuie(c<0?k.u:k.d);pas(1);appuie(k.t);pas(1);ok(gk.dive>0&&gk.dvs===c,N+NIV[lv]+' : plongeon du côté choisi '+(c<0?'(haut)':'(bas)'),gk.dvs)}
  for(const lv of[0,1,2]){const m=match(lv,mi,camp),{gk,k}=m;tir(m,{y:2});pas(18);appuie(k.u);pas(1);appuie(k.t);pas(1);ok(gk.dive>0&&gk.dvs===-1,N+NIV[lv]+' : direction opposée au tir respectée')}
}
// ballon dans les pieds adverses : à la main dans sa surface seulement
for(const camp of[0,1])for(const mi of[1,2])for(const t of['p','t'])for(const[a,y]of[[10,34],[16,34],[18,34],[40,34],[10,56]]){let n=0;for(let g=1;g<=12;g++){const m=match(2,mi,camp),{G,tm,gk,k,opp}=m;met(tm,gk,a-.4,y,{fx:tm.dir});const v=opp.pl[9];met(tm,v,a+.5,y,{fx:-tm.dir});porte(v,.5);graine(g);appuie(k[t]);pas(1);if(G.ball.owner===gk&&gk.hand)n++}
  const dans=a<16.5&&y<54;ok(dans?n>0:!n,`J${camp+1}, mi-temps ${mi}, ${k0(t)} à ${a} m (y ${y}) : ${dans?'ballon pris à la main':'pas de main hors de la surface'}`,n+' sur 12')}
// sans commande : aucun plongeon ; l'IA, elle, plonge sur le même tir
{const m=match(0,1,0,false);m.gk.stun=0;tir(m,{y:2.4});let d=false;pas(120,()=>{d=d||m.gk.dive>0});ok(d,'témoin : le gardien de l’IA plonge sur ce tir')}
for(const lv of[0,1,2]){let n=0;for(const y of[-3,-2,-1,1,2,3])for(const v of[16,24,30]){const m=match(lv);tir(m,{y,v});pas(120,()=>{if(m.gk.dive>0)n++;return m.G.phase!=='play'})}ok(!n,NIV[lv]+' : jamais de plongeon sans commande (18 tirs)',n)}
// l'IA ne sort pas non plus d'elle-même : attaquant seul à 6 m, ballon libre dans la surface
{const m=match(2),{tm,gk,opp}=m,v=opp.pl[9];met(tm,v,7,34,{stun:0});met(tm,gk,1);v.fx=-tm.dir;porte(v);v.stun=99;pas(90);const a=Math.abs(gk.x-1);libre({x:5,y:36,lastTeam:opp});pas(60);ok(a<.02&&Math.abs(gk.x-1)<.02&&Math.abs(gk.y-34)<.02,'manuel : aucune sortie automatique, il reste où le joueur l’a mis',gk.x.toFixed(2)+' ; '+gk.y.toFixed(2))}
// placement sans direction : 0 = suit l'axe ballon-but, 2 = immobile ; pas de recentrage forcé contre le stick
{const D=[0,1,2].map(lv=>{const m=match(lv),{gk}=m;met(m.tm,gk,6,42);libre({x:30,y:20,lastTeam:m.opp});pas(60);return Math.hypot(gk.x-6,gk.y-42)});ok(D[0]>D[1]&&D[1]>.3&&D[2]<.01,'aide au placement décroissante : assisté > semi-assisté > manuel nul',D.map(x=>x.toFixed(2)).join(' ; '))
  const m=match(0),{gk,k}=m;met(m.tm,gk,6,40);libre({x:30,y:20,lastTeam:m.opp});appuie(k.d);pas(60);ok(gk.y>41,'assisté : le stick l’emporte sur l’aide au placement',gk.y.toFixed(2))}
// sans direction : lecture du tir en assisté et semi-assisté, blocage axial en manuel
for(const lv of[0,1,2]){const m=match(lv),{gk,k}=m;tir(m,{y:2.6});pas(18);const x=gk.x,y=gk.y;appuie(k.t);pas(1);if(lv<2)ok(gk.dive>0&&gk.dvs===1,NIV[lv]+' : sans direction, plonge du côté du tir');else{pas(30);ok(!(gk.dive>0)&&Math.hypot(gk.x-x,gk.y-y)<.05,'manuel : sans direction, blocage axial sans déplacement')}}
// touche maintenue ou double appui : un seul plongeon, puis relevé
{const m=match(2),{gk,k}=m;libre({x:60,y:34});let n=0,av=0;appuie(k.d,k.t);pas(360,()=>{if(gk.dive>0&&!av)n++;av=gk.dive>0});ok(n===1&&gk.stun<=0,'touche maintenue 3 s : un seul plongeon, le gardien se relève',n);
  const q=match(2);libre({x:60,y:34});n=av=0;for(let i=0;i<4;i++){appuie(q.k.d,q.k.t);pas(6,()=>{if(q.gk.dive>0&&!av)n++;av=q.gk.dive>0});lache(q.k.t);pas(3)}ok(n===1,'appuis répétés pendant le plongeon : ignorés',n)}
// plongeon tardif : arrivé après le ballon, il ne change rien
{const m=match(2),{G,k}=m;tir(m,{y:3,v:30});const s=m.opp.score;let t=0;pas(120,i=>{if(i===70)appuie(k.d,k.t);return G.phase!=='play'});ok(m.opp.score===s+1,'plongeon tardif : but encaissé, pas d’arrêt garanti')}
// arrêts : même géométrie que l'IA (gkReach) ; bien fait, le plongeon manuel arrête des tirs, du mauvais côté jamais
{const essai=(c,lv)=>{let a=0,n=0;for(let g=1;g<=40;g++){const m=match(lv);graine(g*7919);const y=(1.6+(g%10)*.14)*(g%2?1:-1);tir(m,{y,v:21,vz:1.2});const t=c==='ia'?null:Math.sign(y)*(c==='bon'?1:-1);let but=false;
      if(c==='ia')m.tm.gkS=0;pas(150,i=>{if(t&&i===48)appuie(t>0?m.k.d:m.k.u,m.k.t);if(m.G.phase==='goal')but=true;return m.G.phase!=='play'||m.G.ball.owner});n++;if(!but)a++}return a/n};
  const ia=essai('ia',2),bon=essai('bon',2),mal=essai('mal',2),as=essai('bon',0);ok(bon>.15&&mal<.05&&bon<1,'40 tirs : bon côté et bon moment arrêtent, mauvais côté non',`IA ${ia} ; manuel ${bon} ; assisté ${as} ; mauvais côté ${mal}`)}
// possession, relance, retour à l'IA, reprise du contrôle
{const m=match(2),{G,tm,gk,k}=m;tm.pl[2].stun=0;met(tm,tm.pl[2],18,34);met(tm,gk,4);libre({x:6,y:34,vx:-3,lastTeam:m.opp});pas(90);ok(G.ball.owner===gk&&gk.hand,'ballon ramassé à la main');appuie(k.r);pas(60);appuie(k.p);pas(3);lache(k.p,k.r);pas(30);ok(G.ball.owner!==gk&&tm.gkS===1,'relance courte par le joueur, gardien toujours pris en main')
  appuie(k.g);pas(1);lache(k.g);pas(1);ok(tm.gkS===0&&S.ctlP(tm)===tm.ctrl&&tm.ctrl.role!=='GK','même touche : gardien rendu à l’IA, joueur de champ repris')}
// passe en retrait : pas de main
{const m=match(2),{G,tm,gk}=m,q=tm.pl[2];met(tm,gk,4);libre({x:7,y:34,vx:-6,lastTeam:tm,touch:q,kicker:q,kt:G.time-1});pas(60);ok(!(G.ball.owner===gk&&gk.hand),'passe en retrait : le gardien ne prend pas le ballon à la main')}
// hors de sa surface : il joue au pied, sans les mains
{const m=match(2),{G,tm,gk}=m;met(tm,gk,22);libre({x:24,y:34,vx:-3,lastTeam:m.opp});pas(60);ok(!gk.hand,'hors de la surface : pas de main')}
// penalty : chemin existant
{const m=match(2),{G,tm,gk,k}=m;L.setPiece(m.opp,'pen',94,34);appuie(k.d);pas(3);ok(G.penSel&&G.penSel.y===1&&!(gk.dive>0),'penalty : sélection du côté inchangée')}
// corner et coup d'envoi de la mi-temps : le contrôle reste au joueur
{const m=match(1),{G,tm}=m;L.setPiece(m.opp,'corner',0,0);pas(240);const c=tm.gkS;G.half=1;G.t=G.dur/2;L.endPeriod();for(let i=0;i<600&&G.phase!=='play';i++)pas();ok(c===1&&tm.gkS===1&&tm.dir===-1,'corner et mi-temps : contrôle conservé jusqu’à ce que le joueur le rende')}
// équipe rendue à l'IA : elle joue (porteur, passes) et le match va au bout
{S.cfg.mode='cpu';S.cfg.gkl=0;S.cfg.dur=3;graine(5);L.startGame();const G=S.G;G.lu=null;vide();appuie('KeyG');pas();vide();const tm=G.A;let bloque=0,max=0,hors=0,ko=0,der='';for(let i=0;i<120*60*14&&G.phase!=='end';i++){pas();const b=G.ball,c=b.owner?b.owner.name+b.owner.team.dir:Math.round(b.x)+';'+Math.round(b.y);bloque=c===der&&G.phase==='play'?bloque+h:0;der=c;max=Math.max(max,bloque);if(!Number.isFinite(tm.gk.x))ko++;if(!tm.gkS)hors++}
  ok(G.phase==='end'&&max<15&&!ko&&!hors&&tm.st.pa>20,'match entier avec le gardien pris en main, champ joué par l’IA',`${G.A.score}-${G.B.score}, ${tm.st.pa} passes, plus longue attente ${max.toFixed(1)} s`)}
// touches personnalisées avant l'arrivée du gardien : leur touche garde son rôle, rien en double
{const C=await import('../../js/config/constants.js');S.cfg.kmap={L:{pass:'KeyG'}};S.cfg.pmap={att:{shoot:11}};I.kApply();ok(C.KB.L.pass[0]==='KeyG'&&!C.KB.L.gk.length&&I.PADM().g.gk===-1&&I.PADM().att.shoot===11,'réglages de touches existants conservés');delete S.cfg.kmap;delete S.cfg.pmap;I.kApply();ok(C.KB.L.gk[0]==='KeyG'&&I.PADM().g.gk===11,'touches d’origine : G et R3')}
fin();
