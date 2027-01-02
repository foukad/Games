#!/usr/bin/env node
/* Humeur des tribunes (P6, lot 4), vrai moteur sans navigateur : spectateurs neutres, buts et penalties, dans les deux camps.
   0 calme 1 tension 2 occasion manquée 3 joie 4 abattement 5 colère 6 applaudissements des neutres.
   Usage : node outils/tests/test_supporters.mjs   (JS=/chemin/js/ pour une autre version) */
import{L,S,graine,ok,fin,pas,calme,libre,porte,met,h}from'./banc.mjs';
const hum=()=>{const c=S.G.cm;return[c.A.m,c.B.m,c.N?c.N.m:c.A.m].join('')},T=(c,a,b)=>c==='A'?a:b;
L.startGame();
for(const mi of[1,2])for(const c of['A','B']){const n=`${c} ${mi===1?'à gauche':'à droite'}`;let G=calme(mi),tm=G[c],op=G[T(c,'B','A')];
  G.phase='play';G.goalT=null;G.ball.touch=tm.pl[9];L.goal(tm);ok(hum()===T(c,'346','436'),`but de ${n} : joie, abattement, et les neutres applaudissent`,hum());const N=G.cm.N;ok(N&&N.t0===G.goalT,`but de ${n} : réaction des neutres datée du but`);
  const s=tm.score;L.goal(tm);ok(tm.score===s,`but de ${n} : compté une fois`);
  // les neutres se calment d'eux-mêmes, sans repasser par une autre réaction
  {let suite='';G.phase='play';libre({x:52.5,y:34});for(let i=0;i<120*12;i++){G.time+=h;L.crowdTick();const m=String(G.cm.N&&G.cm.N.m);if(!suite.endsWith(m))suite+=m}ok(hum()==='000'&&suite==='60',`but de ${n} : retour au calme`,suite)}
  // attaque : tension pour l'équipe et pour les neutres
  G=calme(mi);G.cm.A.m=G.cm.B.m=G.cm.N.m=0;met(tm,tm.pl[9],80);porte(tm.pl[9]);L.crowdTick();ok(hum()===T(c,'101','011'),`attaque de ${n} : tension partagée par les neutres`,hum())}
/* penalties : accordé, attente, puis but, arrêt capté, parade, tir à côté */
const R={};for(const c of['A','B'])for(const cas of['but','capte','parade','dehors']){graine(7);const G=calme(),tm=G[c],op=G[T(c,'B','A')],b=G.ball;for(const t of G.teams)for(const q of t.pl)q.stun=0;G.pk=G.goalT=null;G.cm.A.m=G.cm.B.m=G.cm.N.m=0;
  const v=tm.pl[9],f=op.pl[3];met(tm,v,95,34);met(op,f,10.5,34);f.slide=0;porte(v);L.foul(f,v,0);const acc=hum();
  for(let i=0;i<600&&!(G.pen&&b.owner&&b.owner.locked);i++)pas(1);if(!G.pen)throw new Error('pas de penalty');if(b.owner)b.owner.lockT=-9;pas(300);const att=hum(),tk=b.owner,gk=op.gk;
  const gx=tm.dir>0?105:0;tk.locked=false;G.spOn=null;G.spType=null;G.lastShot=G.time;G.penDive={y:34};
  const dep=(vx,vy,vz)=>{libre({x:b.x+tm.dir,y:34,vx:tm.dir*vx,vy,vz,kicker:tk,touch:tk,lastTeam:tm,shot:true,kt:G.time})};
  if(cas==='but'){dep(25,0,0);gk.stun=9;gk.x=gx;gk.y=20}else if(cas==='dehors'){dep(25,14,0);gk.stun=9;gk.y=20}else if(cas==='capte')dep(11,0,0);else{dep(20,0,0);pas(1);Object.assign(b,{kicker:gk,touch:gk,lastTeam:op,vx:-tm.dir*6,vy:9,shot:false,sv:1});G.lastSave=G.time}
  let vu='';pas(260,()=>{const m=hum();if(!vu.endsWith(m))vu+=' '+m;return false});const n=`penalty de ${c}`;
  if(cas==='but'){ok(acc===T(c,'351','531'),n+' accordé : joie et colère, les neutres sont tendus',acc);ok(att==='111',n+' : tout le stade retient son souffle avant le tir',att)}
  ok(vu.includes(cas==='but'?T(c,'346','436'):T(c,'236','326')),`${n}, ${{but:'marqué',capte:'capté',parade:'repoussé',dehors:'à côté'}[cas]} : les deux camps et les neutres réagissent`,vu.trim());ok(!G.pk,`${n}, ${cas} : jugé une seule fois`)}
/* arrêt du gardien : son camp applaudit puis se calme ; fin du match : le vainqueur fête, le perdant est abattu, un nul laisse tout le monde calme */
for(const c of['A','B']){const G=calme(),tm=G[c],op=G[T(c,'B','A')];G.phase='play';G.goalT=G.pk=null;G.cm.A.m=G.cm.B.m=G.cm.N.m=0;libre({x:52.5,y:34});L.crowdTick();
  L.crowdMood(op,2);tm.svT=G.time;L.crowdTick();ok(hum()===T(c,'622','262'),`arrêt du gardien de ${c} : son camp applaudit, l'autre est déçu`,hum());
  for(let i=0;i<120*7;i++){G.time+=h;L.crowdTick()}ok(hum()==='000',`arrêt du gardien de ${c} : retour au calme`,hum())}
for(const[a,b,v]of[[2,1,'346'],[0,1,'436'],[1,1,'000']]){const G=calme();G.pk=null;G.half=2;G.cm.A.m=G.cm.B.m=G.cm.N.m=0;G.A.score=a;G.B.score=b;G.runObj=null;L.endPeriod();ok(G.phase==='end'&&hum()===v,`fin de match ${a}-${b} : chaque camp réagit au résultat`,hum())}
/* égalité en coupe : la séance de tirs au but, tirée par showEnd, désigne le camp qui fête */
{const vus={};for(let g=1;g<=12;g++){graine(g);const G=calme();G.pk=null;G.half=4;G.cm.A.m=G.cm.B.m=G.cm.N.m=0;G.A.score=G.B.score=1;G.run=true;G.runObj={ko:true,sched:[[[0,1]]],round:0};L.endPeriod();
  const t=G.runT;if(G.phase!=='end'||!t){ok(false,'tirs au but joués');break}const c=t[0]>t[1]?'A':'B';if(!vus[c]){vus[c]=1;ok(hum()===T(c,'346','436'),`tirs au but gagnés par ${c} : son camp fête`,t.join('-')+', '+hum())}}ok(vus.A&&vus.B,'tirs au but : les deux vainqueurs essayés')}
fin();
