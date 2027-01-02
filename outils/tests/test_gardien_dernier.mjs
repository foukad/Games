#!/usr/bin/env node
/* Deux adversaires humains : gardien difficile à dribbler, et pris en main avec Changer quand il est le dernier joueur.
   Usage : node outils/tests/test_gardien_dernier.mjs   (Node 22, sans navigateur ; JS=/chemin/js/ teste une autre version) */
import{L,S,PW,ok,fin,graine,appuie,vide,pas,met,porte,calme}from'./banc.mjs';
const T={1:{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD',gk:'KeyG',sw:'KeyE',pass:'KeyC',sk:'KeyF'},2:{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight',gk:'KeyY',sw:'KeyI',pass:'KeyK',sk:'KeyU'}},cas=[];for(const j of[1,2])for(const mi of[1,2])cas.push([j,mi]);
/* j : poste qui défend */
function neuf(j,mi,g=1,mode='pvp'){S.cfg.mode=mode;graine(g*17);L.startGame();const G=calme(mi),tm=G.teams[j-1],op=G.teams[2-j],gk=tm.gk,c=tm.pl.find(q=>q!==gk),o=op.pl[9];gk.stun=0;tm.ctrl=c;met(tm,c,45,20,{stun:0});met(tm,o,20,34+(g%5-2)*2,{stun:0});op.ctrl=o;o.fx=-tm.dir;o.fy=0;porte(o);graine(g*7919);return{G,tm,op,gk,c,o,b:G.ball,t:T[j],ta:T[3-j]}}
const prof=(C,q=C.gk)=>C.tm.dir>0?q.x:PW-q.x,av=(C,t)=>C.op.dir>0?t.r:t.l,vers=(C,x)=>x>0?C.t.r:C.t.l;
/* attaquant seul qui va au but : [dribblé, arrêté] ; tenu : le défenseur prend son gardien, se place et plonge */
function duels(pol,tenu,n){const R={drib:0,pris:0};let recul=0;
 for(let g=1;g<=n;g++){const C=neuf(g%2+1,(g>>1)%2+1,g),{G,gk,o,b}=C,s=g%3?1:-1;let sk=0,f='pris';
  pas(840,i=>{if(prof(C)<-.05)recul++;if(b.owner===gk)return 1;if(G.phase!=='play'){if(C.op.score)f='drib';return 1}if(b.owner===o&&prof(C,o)<prof(C)-.3){f='drib';return 1}
   const d=Math.hypot(o.x-gk.x,o.y-gk.y);vide();if(!(pol==='geste'&&d<3.2&&!sk))appuie(av(C,C.ta));if(pol==='ecart'&&d<4.5)appuie(s>0?C.ta.d:C.ta.u);if(pol==='geste'&&d<3.2&&!sk&&b.owner===o){sk=1;appuie(C.ta.sk,s>0?C.ta.d:C.ta.u)}
   if(tenu){if(i===60)appuie(C.t.sw);const X=o.x+o.vx*.3-gk.x,Y=b.y+o.vy*.3-gk.y;if(i>60&&!(gk.dive>0)){if(Math.abs(Y)>.4)appuie(Y>0?C.t.d:C.t.u);if(d<6)appuie(vers(C,X));if(d<2.9&&i%24<3)appuie(C.t.pass)}}});vide();R[f]++}
 return{...R,n,recul}}
for(const tenu of[false,true]){const q=tenu?'gardien tenu':'gardien à l’IA',d=duels('droit',tenu,40),e=duels('ecart',tenu,40),k=duels('geste',tenu,40);
 ok(d.drib<=6,q+' : courir tout droit ne suffit plus',`${d.drib}/40 dribblés`);ok(e.drib<=24,q+' : un simple écart échoue souvent',`${e.drib}/40`);ok(k.drib>=6&&k.drib<=26,q+' : un geste bien placé peut encore le battre, pas à coup sûr',`${k.drib}/40`);ok(!d.recul&&!e.recul&&!k.recul,q+' : jamais derrière sa ligne')}
{// prise et retour
 let p=0,r=0,cl=0,av1=0,dep=0,ia=0;for(const[j,mi]of cas){const C=neuf(j,mi),{tm,gk,c,o}=C,fige=()=>{met(tm,o,18,34,{stun:9});o.fx=-tm.dir;porte(o)};met(tm,c,45,20,{stun:0});pas(5,fige);appuie(C.t.sw);pas(2,fige);vide();if(S.ctlP(tm)===gk&&tm.ctrl===c&&!S.isCtrl(c))p++;
  const y=gk.y,cx=c.x;appuie(C.t.d);pas(60,fige);if(gk.y>y+1)dep++;if(Math.hypot(c.x-cx,c.y-20)>.5)ia++;vide();appuie(tm.dir>0?C.t.l:C.t.r);let m=9;pas(360,()=>{fige();m=Math.min(m,prof(C))});vide();if(m>.1)cl++;appuie(tm.dir>0?C.t.r:C.t.l);m=0;pas(480,()=>{fige();m=Math.max(m,prof(C))});vide();if(m<=16.6)av1++;
  appuie(C.t.sw);pas(2,fige);vide();if(S.ctlP(tm)===c&&S.isCtrl(c))r++}
 ok(p===4,'dernier joueur : Changer donne le gardien',p+'/4');ok(dep===4,'le stick le déplace',dep+'/4');ok(ia===4,'pendant ce temps, le joueur de champ défend seul',ia+'/4');ok(cl===4,'stick vers son but : il s’arrête sur sa ligne',cl+'/4');ok(av1===4,'stick vers l’avant : il ne quitte pas sa surface',av1+'/4');ok(r===4,'second appui : le même joueur de champ revient',r+'/4')}
{// hors du cas : Changer garde son rôle ; fin de l'action : gardien rendu
 let c1=0,c2=0,c3=0,f=0,po=0;for(const[j,mi]of cas){const ap=(C,fige,n=3)=>{pas(3,fige);appuie(C.t.sw);pas(n,fige);vide()};
  let C=neuf(j,mi);const q=C.tm.pl[4];ap(C,()=>{met(C.tm,C.o,20,34,{stun:9});porte(C.o);met(C.tm,q,12,34,{stun:0})});if(!C.tm.gkM&&S.ctlP(C.tm)!==C.gk)c1++;
  C=neuf(j,mi);ap(C,()=>{met(C.tm,C.o,60,34,{stun:9});porte(C.o)});if(!C.tm.gkM)c2++;
  C=neuf(j,mi);const fg=()=>{met(C.tm,C.o,18,34,{stun:9});porte(C.o)};ap(C,fg);const pris=C.tm.gkM;porte(C.tm.pl[3]);pas(2);if(pris&&!C.tm.gkM)po++;
  C=neuf(j,mi);ap(C,()=>{met(C.tm,C.o,18,34,{stun:9});porte(C.o)});C.G.phase='goal';if(S.ctlP(C.tm)!==C.gk)f++}
 {const C=neuf(1,1,1,'cpu');const fg=()=>{met(C.tm,C.o,18,34,{stun:9});porte(C.o)};pas(3,fg);appuie('KeyE');pas(3,fg);vide();if(!C.tm.gkM)c3++}
 ok(c1===4&&c2===4,'défenseur entre le ballon et le but, ou attaquant loin : Changer passe au joueur suivant',`${c1}/4, ${c2}/4`);ok(c3===1,'contre l’ordinateur : rien ne change');ok(po===4&&f===4,'ballon récupéré ou but : le gardien est rendu',`${po}/4, ${f}/4`)}
{// matchs entiers à deux, touches au hasard (tirage propre au test)
 S.cfg.dur=3;let e=0,pr=0;for(let g=1;g<=2;g++){S.cfg.mode='pvp';graine(g*5);vide();L.startGame();const G=S.G;G.lu=null;let z=g*99,der='',blo=0,mx=0;const al=()=>{z=(Math.imul(1103515245,z)+12345)>>>0;return z/4294967296};
  for(let i=0;i<120*60*14&&G.phase!=='end';i++){if(i%24===0){vide();for(const j of[1,2]){const t=T[j],tm=G.teams[j-1];const c=S.ctlP(tm),lb=!G.ball.owner&&c;/* ballon libre : le joueur commandé doit y aller, l'IA le lui laisse */if(lb){appuie(G.ball.x>c.x?t.r:t.l);if(Math.abs(G.ball.y-c.y)>.5)appuie(G.ball.y>c.y?t.d:t.u)}else{if(al()<.85)appuie(tm.dir>0===(G.ball.owner?.team===tm)?t.r:t.l);if(al()<.4)appuie(al()<.5?t.u:t.d);}if(al()<.12)appuie(t.pass);if(al()<.25)appuie(t.sw);if(al()<.05)appuie(t.sk)}}
   pas();for(const t of G.teams){if(t.gkM)pr++;if(!Number.isFinite(t.gk.x+t.gk.y+G.ball.x)||t.gkM&&(t.dir>0?t.gk.x:PW-t.gk.x)<-.6)e++}
   const o=G.ball.owner,k=o?o.name+Math.round(o.x):Math.round(G.ball.x)+';'+Math.round(G.ball.y);blo=k===der&&G.phase==='play'?blo+1:0;der=k;mx=Math.max(mx,blo)}if(G.phase!=='end'||mx>2400)e++}vide();
 ok(!e&&pr>0,'matchs entiers à deux : ils vont au bout sans blocage',`${e} anomalie(s), gardien tenu ${Math.round(pr/120)} s`)}
fin();
