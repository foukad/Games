#!/usr/bin/env node
/* Contrôle contextuel du gardien (P1-FINITION, lot 3, issue 61) : sélection sur danger réel, direction humaine prioritaire, réflexe automatique, retour au joueur de champ.
   Usage : node outils/tests/test_gardien_contextuel.mjs   (Node 22, sans navigateur : vrai step() à 120 Hz, vraies touches) */
import{L,S,PW,ok,fin,graine,appuie,lache,pas,met,libre,porte,calme,vide}from'./banc.mjs';
const T={1:{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD',pass:'KeyC',tir:'Space',gk:'KeyG'},2:{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight',pass:'KeyK',tir:'KeyL',gk:'KeyY'}};
const isC=S.isCtrl,lance=(mode='pvp')=>{S.cfg.mode=mode;graine(1);L.startGame();return S.G};lance();let D0=S.G.teams.map(t=>t.dir);
const raz=(j,mi,g=1)=>{const G=S.G;G.teams.forEach((t,i)=>{t.dir=D0[i];t.gkS=t.gkC=0;t.abs=0;t.gkF=-9;t.gkN=0;t.asT=0});calme(mi);if(mi===2)G.teams.forEach((t,i)=>t.dir=-D0[i]);for(const t of G.teams){met(t,t.gk,1);t.gk.fx=t.dir;t.gk.diveT=t.svT=-9}G.ball.roll=G.shotK=null;G.chantT=G.shT=G.tacT=9;G.evT=0;
  graine(g*7919);const tm=G.teams[j-1],op=G.teams[2-j],gk=tm.gk,c=tm.pl.find(q=>q!==gk);tm.ctrl=c;met(tm,c,30,20);c.stun=0;c.vx=c.vy=0;return{G,tm,op,gk,c,b:G.ball,t:T[j]}};
/* tir de l'adversaire à d mètres, visé à dy du gardien */
const tire=(C,d,dy,z,v)=>{const{G,tm,op,gk,b}=C,k=op.pl.find(q=>q!==op.gk),x=tm.dir>0?d:PW-d;libre({x,y:34,z:.12,vx:0});const X=gk.x-x,T=Math.abs(X)/v*1.03;Object.assign(b,{vx:X/T,vy:(34+dy-34)/T,vz:(z-.12)/T+4.9*T,shot:true,kicker:k,touch:k,lastTeam:op,kt:G.time});G.lastShot=G.time;return C};
/* n pas ; compte les plongeons, les prises et retours du gardien */
const suit=(C,n,f)=>{const R={pl:0,pris:0,rendu:0,cote:0,deux:0,vu:0,sauve:1};let d0=C.gk.dive>0,c0=C.tm.gkC,g0=C.op.score,dT=C.gk.diveT;for(let i=0;i<n;i++){if(f)f(i,C);pas();const d=C.gk.diveT!==dT;if(d){R.pl++;R.cote=C.gk.dvs;if(d0&&C.gk.dvT-C.gk.dive<.01)R.deux++;dT=C.gk.diveT}d0=C.gk.dive>0;if(C.tm.gkC&&!c0)R.pris++;if(!C.tm.gkC&&c0)R.rendu++;c0=C.tm.gkC;if(c0)R.vu++;
  if(c0&&(isC(C.c)||S.ctlP(C.tm,c0-1)!==C.gk))R.conflit=1}if(C.op.score>g0||C.G.phase==='goal')R.sauve=0;return R};
const cas=[];for(const j of[1,2])for(const mi of[1,2])cas.push([j,mi]);
{// réflexe sans commande : même issue que l'IA seule
 let n=0,pris=0,pl=0,e=0,deux=0,cf=0,id=0;
 for(const[j,mi]of cas)for(const s of[-1,1])for(const[d,v,z]of[[6,20,1],[10,22,.6],[16,25,1.4],[26,27,1]]){n++;let C=tire(raz(j,mi),d,2*s,z,v);const R=suit(C,150);vide();pris+=R.pris===1;pl+=R.pl===1;deux+=R.deux+(R.pl>1);cf+=R.conflit||0;if(R.pl&&R.cote!==s)e++;
   C=raz(j,mi);const H=C.G.ctl;C.G.ctl=[];tire(C,d,2*s,z,v);const Q=suit(C,150);C.G.ctl=H;if(Q.pl===R.pl&&Q.cote===R.cote&&Q.sauve===R.sauve)id++}
 ok(pris===n&&id===n,'tir proche ou lointain : gardien sélectionné, réflexe et arrêt identiques à ceux de l’IA sans commande',`${pris}/${n} sélections, ${pl} plongeons, ${id}/${n} identiques`);ok(!deux&&!e,'un seul plongeon par tir, du bon côté');ok(!cf,'pendant la sélection : le joueur de champ revient à l’IA, le gardien n’a qu’un décideur')}
{// plongeon manuel, des deux côtés, un seul malgré les appuis répétés
 let n=0,k=0,rep=0;for(const[j,mi]of cas)for(const s of[-1,1])for(const bt of['pass','tir']){n++;const C=tire(raz(j,mi),18,2.2*s,1,21),t=C.t;const R=suit(C,150,i=>{if(i===25)appuie(s<0?t.u:t.d);if(i===50)appuie(t[bt]);if(i>55&&i%10===0)lache(t[bt]);if(i>55&&i%10===5)appuie(t[bt])});vide();if(R.pl&&R.cote===s)k++;if(R.pl>1)rep++}
 ok(k===n&&!rep,'plongeon manuel : direction et bouton, jamais répété',`${k}/${n}, ${rep} répétés`)}
{// direction humaine prioritaire
 let n=0,k=0,det=0;for(const[j,mi]of cas)for(const s of[-1,1]){n++;let C=tire(raz(j,mi),20,2.2*s,1,21),y0=C.gk.y;let R=suit(C,95,i=>{if(i===12)appuie(s<0?C.t.d:C.t.u)});if(!R.pl&&(C.gk.y-y0)*-s>.5)k++;vide();C=tire(raz(j,mi),12,3*s,1,21);R=suit(C,95,i=>{if(i===12)appuie(s<0?C.t.u:C.t.d)});vide();if(R.pl===1&&R.cote===s)det++}
 ok(k===n,'direction contraire au tir : elle l’emporte, l’IA ne plonge pas',k+'/'+n);ok(det===n,'direction du bon côté : l’IA ajoute la détente',det+'/'+n)}
{// direction et bouton déjà tenus pour le joueur de champ
 let n=0,k=0;for(const[j,mi]of cas)for(const s of[-1,1]){n++;const C=raz(j,mi);C.c.stun=0;appuie(s<0?C.t.d:C.t.u,C.t.tir);pas(10);tire(C,12,2.2*s,1,21);const R=suit(C,110);vide();if(R.pl===1&&R.cote===s)k++}ok(k===n,'direction et bouton déjà tenus au moment du tir : aucun plongeon ni déplacement involontaire',k+'/'+n)}
{// face-à-face
 let n=0,k=0,pr=0,out=0,osc=0;for(const[j,mi]of cas){n++;let C=raz(j,mi),o=C.op.pl[9];const duel=(a,y)=>{met(C.op,o,PW-a,y);o.fx=-C.tm.dir;o.fy=0;o.stun=0;porte(o)};
  met(C.tm,C.c,40,30);duel(16,34);let R=suit(C,40);if(R.pris===1&&C.gk.smT<0||R.pris===1)k++;
  C=raz(j,mi);met(C.tm,C.c,17,33);duel(16.6,34);pas(1);if(!C.tm.gkC)pr++; // son défenseur est déjà sur le porteur
  C=raz(j,mi);const y0=C.gk.x;duel(18,34);o.stun=9;pas(30);appuie(C.tm.dir>0?C.t.r:C.t.l);pas(60);if((C.gk.x-y0)*C.tm.dir>2)out++;vide();
  // porteur autour du seuil d'entrée : pas de va-et-vient
  C=raz(j,mi);met(C.tm,C.c,50,10);o.stun=9;let ch=0,c0=0;for(let i=0;i<480;i++){met(C.op,o,PW-(20+Math.sin(i/14)*1.5),34,{stun:9});porte(o);pas();if(!!C.tm.gkC!==!!c0){ch++;c0=C.tm.gkC}}if(ch>1)osc++}
 ok(k===n,'face-à-face : gardien sélectionné',k+'/'+n);ok(pr===n,'défenseur humain déjà au duel : son joueur ne lui est pas retiré',pr+'/'+n);ok(out===n,'sortie dirigée par le joueur',out+'/'+n);ok(!osc,'porteur autour du seuil : aucune oscillation',osc)}
{// ballon aérien dans la surface
 let n=0,k=0,cap=0;for(const[j,mi]of cas)for(const s of[-1,1]){n++;const C=raz(j,mi),x=a=>C.tm.dir>0?a:PW-a,o=C.op.pl[9];met(C.tm,C.gk,2);met(C.op,o,PW-16,34,{stun:0});libre({x:x(9),y:34+s*22,z:.3,vx:-C.tm.dir*1.5,vy:-s*14,vz:8,lastTeam:C.op,touch:o,kicker:o});const R=suit(C,260);if(R.pris===1)k++;if(C.b.owner===C.gk||C.b.lastTeam===C.tm)cap++}
 ok(k===n&&cap>=n-1,'centre aérien : sélection une fois, le gardien va le chercher',`${k}/${n}, ${cap} ballons pris`)}
{// retour au joueur de champ
 let n=0,k=0,long=0,m=0;for(const[j,mi]of cas){n++;let C=tire(raz(j,mi),25,8,1,24);let i=0;suit(C,40);C=raz(j,mi);C.tm.pl[4].stun=0;tire(C,14,2,1,21);suit(C,20);const q=C.tm.pl[4];met(C.tm,q,12,30);porte(q);pas(1);if(!C.tm.gkC&&isC(C.tm.ctrl))k++;
  C=tire(raz(j,mi),18,1,1,24);suit(C,60);libre({x:52,y:34,lastTeam:C.op});for(;i<240&&C.tm.gkC;i++)pas();m=Math.max(m,i);if(C.tm.gkC||!isC(C.tm.ctrl))long++}
 ok(k===n,'un coéquipier prend le ballon : retour immédiat',k+'/'+n);ok(!long&&m<130,'danger écarté : retour au joueur de champ',`${(m/120).toFixed(2)} s au plus`)}
{// ballon capté : relance au même poste, puis retour
 let n=0,k=0;for(const[j,mi]of cas){n++;const C=raz(j,mi);C.tm.pl[5].stun=0;met(C.tm,C.tm.pl[5],40,34);tire(C,20,0,1,17);suit(C,200);const a=C.b.owner===C.gk&&C.tm.gkC===1;pas(80);appuie(C.t.tir);pas(6);lache(C.t.tir);pas(90);if(a&&C.b.owner!==C.gk&&!C.tm.gkC)k++;vide()}ok(k===n,'ballon capté : le joueur relance, puis retrouve son joueur de champ',k+'/'+n)}
{// ce qui ne doit rien déclencher
 const G=S.G;let e=[];const non=(l,f,n=60)=>{for(const[j,mi]of cas){const C=raz(j,mi);f(C);let v=0;for(let i=0;i<n;i++){pas();if(C.tm.gkC)v=1}if(v)e.push(l);C.tm.gkS=0;G.pen=null}};
 non('tir hors cadre',C=>tire(C,20,14,1,24));non('passe en retrait',C=>{tire(C,20,0,.1,9);Object.assign(C.b,{shot:false,lastTeam:C.tm,target:C.gk})});non('verrou manuel',C=>{C.tm.gkS=1;tire(C,14,2,1,21)});non('ballon au milieu',C=>{const o=C.op.pl[9];met(C.op,o,60,34);porte(o)});non('gardien au sol',C=>{C.gk.stun=3;tire(C,14,2,1,21)});
 non('manette perdue',C=>{C.tm.abs=1;tire(C,14,2,1,21)});ok(!e.length,'aucune sélection sans danger, ni avec le verrou manuel, ni manette absente',[...new Set(e)].join(', '))}
{// manette perdue ou verrou pendant la sélection
 let k=0,r=0;for(const[j,mi]of cas){let C=tire(raz(j,mi),12,3,1,21);pas(6);const a=C.tm.gkC;C.tm.abs=1;const R=suit(C,120);if(a&&!C.tm.gkC&&R.pl===1)k++;C.tm.abs=0;C=tire(raz(j,mi),25,.5,1,20);pas(6);appuie(C.t.gk);pas(2);if(!C.tm.gkC&&C.tm.gkS===1&&S.ctlP(C.tm)===C.gk)r++;vide()}ok(k===4,'manette débranchée pendant la sélection : l’IA termine l’action',k+'/4');ok(r===4,'touche Gardien pendant la sélection : le verrou manuel prend le relais',r+'/4')}
{// deux joueurs humains : chacun son gardien
 const C=raz(1,1),G=C.G;tire(C,14,2,1,21);let k=0;for(let i=0;i<120;i++){pas();if(G.B.gkC)k++}ok(!k,'deux joueurs : le tir de l’un ne touche pas à la sélection de l’autre')}
{// penalty : chemin existant
 let k=0;for(const[j,mi]of cas){const C=raz(j,mi),{G,tm,op}=C;for(const t of G.teams)for(const q of t.pl)q.stun=0;L.setPiece(op,'pen',tm.dir>0?11:PW-11,34);let v=0;for(let i=0;i<40;i++){pas();v|=tm.gkC}appuie(C.t.u);pas(3);const s=G.penSel&&G.penSel.tm===tm&&G.penSel.y<0;vide();if(!v&&s)k++;G.pen=G.penSel=null}ok(k===4,'penalty : pas de sélection contextuelle, choix du côté inchangé',k+'/4')}
{// coopération : un seul poste désigné
 S.cfg.mode='coop';let G=S.G,A=G.A,k=0;raz(1,1);A.duo=1;A.p2=A.p2||{};A.ctrl2=A.pl.find(q=>q!==A.gk&&q!==A.ctrl);const ctl=G.ctl;G.ctl=[[A,ctl[0][1],1,0],[A,ctl[1][1],2,1]];
 for(const abs of[0,1,2]){const C=raz(1,1);A.abs=abs;const c2=A.ctrl2=A.pl.find(q=>q!==A.gk&&q!==C.c);met(A,c2,40,50);tire(C,14,2,1,21);pas(3);const w=abs===1?2:1,part=w===2?A.ctrl:c2;if(A.gkC===w&&(abs?!isC(part):isC(part)))k++}
 {const C=raz(1,1);A.abs=3;tire(C,14,2,1,21);pas(3);if(!A.gkC)k++;A.abs=0}ok(k===4,'coopération : un seul poste reçoit le gardien, le partenaire garde son joueur, relais si une manette manque',k+'/4');A.duo=0;A.ctrl2=null;G.ctl=ctl}
{// match entier à deux : cohérence à chaque pas
 S.cfg.dur=3;let e=0,n=0,rep=0,osc=0,mx=0,tot=0;for(let g=1;g<=4;g++){const G=lance('pvp');graine(g*31);G.lu=null;const V=G.teams.map(()=>({c:0,t:0,off:-9,d:null}));let i=0;for(;i<120*60*12&&G.phase!=='end';i++){const t=i%97;if(t===0)appuie(['KeyW','KeyS','KeyD','KeyA'][(i/97|0)%4]);if(t===60)vide();if(t===30)appuie(i%2?'KeyL':'KeyC');if(t===36)lache('KeyL','KeyC');pas();
   G.teams.forEach((m,x)=>{const v=V[x];if(!!m.gkC!==!!v.c){if(m.gkC){n++;if(G.time-v.off<.25)osc++;v.t=G.time}else v.off=G.time;v.c=m.gkC}if(m.gkC){tot++;mx=Math.max(mx,G.time-v.t);v.np=G.phase!=='play'?(v.np||0)+1:0;if(v.np>1||m.gkS||isC(m.ctrl))e++}if(m.gk.diveT!==v.d){if(v.d!=null&&m.gk.diveT-v.d<.5)rep++;v.d=m.gk.diveT}})}
  if(G.phase!=='end')e++}S.cfg.dur=5;ok(!e&&!rep&&!osc&&n>0,'quatre matchs entiers à deux joueurs : ni conflit, ni plongeon répété, ni oscillation',`${n} sélections, ${(tot/120/n).toFixed(1)} s en moyenne, ${mx.toFixed(1)} s au plus ; ${e} conflits, ${rep} répétés, ${osc} oscillations`)}
fin();
