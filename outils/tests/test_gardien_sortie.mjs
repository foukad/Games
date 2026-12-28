#!/usr/bin/env node
/* Gardien du joueur, toujours joué par l'IA : le stick ne le déplace jamais, il monte seul à la rencontre d'un attaquant isolé, et sort vers le ballon tant que le bouton est maintenu.
   Usage : node outils/tests/test_gardien_sortie.mjs   (Node 22, sans navigateur ; JS=/chemin/js/ teste une autre version) */
import{L,S,I,B,PW,ok,fin,graine,appuie,lache,vide,pas,met,libre,porte,calme}from'./banc.mjs';
const T={1:{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD',gk:'KeyG'},2:{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight',gk:'KeyY'}},cas=[];for(const j of[1,2])for(const mi of[1,2])cas.push([j,mi]);
function neuf(j,mi,g=1){S.cfg.mode='pvp';graine(g*17);L.startGame();const G=calme(mi),tm=G.teams[j-1],op=G.teams[2-j],gk=tm.gk,c=tm.pl.find(q=>q!==gk);gk.stun=0;tm.ctrl=c;met(tm,c,45,20);graine(g*7919);const t=T[j];return{G,tm,op,gk,c,b:G.ball,o:op.pl[9],t,av:tm.dir>0?t.r:t.l,ar:tm.dir>0?t.l:t.r}}
const prof=C=>C.tm.dir>0?C.gk.x:PW-C.gk.x,duel=(C,a,y=34)=>{met(C.op,C.o,PW-a,y,{stun:9});C.o.fx=-C.tm.dir;C.o.fy=0;porte(C.o)};
const tire=(C,d,y,z,v)=>{const{G,tm,op,o,b}=C,x=tm.dir>0?d:PW-d,t=d/v;libre({x,y:34,z:.12,vx:-tm.dir*v,vy:(y-34)/t,vz:(z-.12)/t+4.9*t,shot:true,kicker:o,touch:o,lastTeam:op,kt:G.time});G.lastShot=G.time;G.shotK={k:'power',t:G.time}};
{// attaquant qui avance seul, puis tir ; toutes les directions tenues depuis le début
 let n=0,id=0,der=0;const but={};for(const[j,mi]of cas)for(let g=1;g<=6;g++){let ref=null;for(const k of['','ar','av','u','d']){const C=neuf(j,mi,g);let m=9;if(k)appuie(k==='u'||k==='d'?C.t[k]:C[k]);const tr=[],vu=()=>tr.push(C.gk.x.toFixed(4),C.gk.y.toFixed(4));for(let i=0;i<120;i++){duel(C,20-i/30);pas();vu()}tire(C,16,34+((g%5)-2)*1.5,.3+(g%3)*.6,22+g%4);const s=C.op.score;for(let i=0;i<150&&C.G.phase==='play';i++){pas();m=Math.min(m,prof(C));if(i<50)vu()}vide();const r=tr.join();if(!k)ref=r;else{n++;if(r===ref)id++}if(m<0)der++;but[k]=(but[k]||0)+(C.op.score>s)}}
 ok(id===n&&!der,'stick tenu dans n’importe quelle direction : le gardien fait exactement la même chose, jamais derrière sa ligne',`${id}/${n} identiques, ${der} derrière la ligne, buts ${Object.values(but).join('/')}`)}
{// il monte seul sur un attaquant isolé, pas si un défenseur couvre, ni l'équipe de l'IA
 let a=0,b=0,c=0;for(const[j,mi]of cas){let C=neuf(j,mi);pas(150,()=>{duel(C,18)});if(prof(C)>3&&prof(C)<5)a++;C=neuf(j,mi);met(C.tm,C.c,12,34,{stun:0});let m=0;pas(60,()=>{duel(C,18);met(C.tm,C.c,12,34);m=Math.max(m,prof(C))});if(m<2.5)b++;C=neuf(j,mi);C.tm.human=0;C.G.ctl=C.G.ctl.filter(e=>e[0]!==C.tm);pas(60,()=>{duel(C,18)});if(prof(C)<2.5)c++}
 ok(a===4,'attaquant seul à 18 m : le gardien monte de lui-même',a+'/4');ok(b===4,'défenseur entre l’attaquant et le but : il reste en place',b+'/4');ok(c===4,'gardien de l’équipe de l’IA : inchangé',c+'/4')}
{// bouton maintenu
 let sort=0,champ=0,ret=0,boite=0,own=0,loin=0;for(const[j,mi]of cas){const C=neuf(j,mi);const y=C.c.y;appuie(C.t.gk);appuie(C.t.d);let m=0;pas(300,()=>{duel(C,26,30);m=Math.max(m,prof(C))});if(m>12)sort++;if(m<=16.5)boite++;if(Math.abs(C.c.y-y)>2&&S.isCtrl(C.c)&&S.ctlP(C.tm)===C.c)champ++;lache(C.t.gk);pas(240,()=>{duel(C,26,30)});if(prof(C)<5)ret++;vide();
  let D=neuf(j,mi);const q=D.tm.pl[4];met(D.tm,q,25,34,{stun:9});appuie(D.t.gk);pas(61,()=>{porte(q)});const x1=prof(D);vide();D=neuf(j,mi);met(D.tm,D.tm.pl[4],25,34,{stun:9});pas(61,()=>{porte(D.tm.pl[4])});if(Math.abs(x1-prof(D))<.01)own++;
  D=neuf(j,mi);duel(D,60);appuie(D.t.gk);pas(60,()=>{duel(D,60)});const x2=prof(D);vide();D=neuf(j,mi);pas(60,()=>{duel(D,60)});if(Math.abs(x2-prof(D))<.01)loin++}
 ok(sort===4&&boite===4,'bouton maintenu : il sort vers le porteur sans quitter sa surface',`${sort}/4, ${boite}/4`);ok(champ===4,'pendant ce temps, le joueur garde et déplace son joueur de champ',champ+'/4');ok(ret===4,'bouton relâché : il revient à sa place',ret+'/4');ok(own===4&&loin===4,'ballon à son équipe ou loin : le bouton ne fait rien',`${own}/4, ${loin}/4`)}
{// bouton maintenu : le réflexe sur tir reste, un seul plongeon ; ballon libre ramassé à la main
 let e=0,p=0,k=0;for(const[j,mi]of cas)for(const s of[-1,1]){let C=neuf(j,mi);appuie(C.t.gk);tire(C,14,34+2.2*s,1,21);let d=C.gk.diveT,n=0;pas(150,()=>{if(C.gk.diveT!==d){d=C.gk.diveT;n++}});vide();if(n===1&&C.gk.dvs===s)p++;else e++;C=neuf(j,mi);libre({x:C.tm.dir>0?11:PW-11,y:34+4*s,lastTeam:C.op});appuie(C.t.gk);pas(360,()=>C.b.owner===C.gk);vide();if(C.b.owner===C.gk&&C.gk.hand)k++}
 ok(p===8&&!e,'tir pendant la sortie : un seul plongeon, du bon côté',p+'/8');ok(k===8,'ballon libre dans la surface : il va le ramasser',k+'/8')}
{// règles conservées
 let r=0,h=0;for(const[j,mi]of cas){let C=neuf(j,mi),q=C.tm.pl[2],x=a=>C.tm.dir>0?a:PW-a;met(C.tm,C.gk,4);appuie(C.t.gk);libre({x:x(7),y:34,vx:-C.tm.dir*6,lastTeam:C.tm,touch:q,kicker:q,kt:C.G.time-1});pas(60);if(!(C.b.owner===C.gk&&C.gk.hand))r++;vide();C=neuf(j,mi);met(C.tm,C.gk,22);libre({x:x(24),y:34,vx:-C.tm.dir*3,lastTeam:C.op});pas(60);if(!C.gk.hand)h++}
 ok(r===4,'passe en retrait : pas de main',r+'/4');ok(h===4,'hors de sa surface : pas de main',h+'/4');
 let pn=0;for(const[j,mi]of cas){const C=neuf(j,mi);L.setPiece(C.op,'pen',C.tm.dir>0?11:PW-11,34);appuie(C.t.gk);appuie(C.t.d);pas(3);if(C.G.penSel&&C.G.penSel.y===1&&!(C.gk.dive>0)&&prof(C)<1)pn++;vide()}ok(pn===4,'penalty : choix du côté inchangé, le bouton ne le fait pas sortir',pn+'/4')}
{const C=await import('../../js/config/constants.js');S.cfg.kmap={L:{pass:'KeyG'}};S.cfg.pmap={att:{shoot:11}};I.kApply();ok(C.KB.L.pass[0]==='KeyG'&&!C.KB.L.gk.length&&I.PADM().g.gk===-1&&I.PADM().att.shoot===11,'réglages de touches existants conservés');delete S.cfg.kmap;delete S.cfg.pmap;I.kApply();ok(C.KB.L.gk[0]==='KeyG'&&I.PADM().g.gk===11,'touches d’origine : G et R3')}
{// passe d'un coéquipier, joueur sans toucher à rien : le gardien la prend puis dégage vers l'avant, loin, sans la rendre à un joueur collé à lui
 let n=0,av=0,tard=0,but=0;for(const[j,mi]of cas)for(const pr of[0,1])for(const[dx,dy,ty]of[[20,0],[25,15],[30,-18],[14,10],[16,20],[35,8,'lob'],[28,-12,'lob']])for(let g=1;g<=2;g++){const C=neuf(j,mi,g),{G,tm,op,gk,b}=C,q=tm.pl[3];
  met(tm,q,dx,34+dy,{stun:0});q.fx=-tm.dir;q.fy=0;tm.ctrl=q;met(tm,tm.pl[8],60,30,{stun:0});met(tm,tm.pl[5],40,48,{stun:0});if(pr)met(op,op.pl[9],dx+6,34+dy*.3,{stun:0});
  pas(60,()=>{porte(q)});porte(q);B.passTo(q,gk,ty||'ground');n++;let pris=null,lib=null,x0=0,m=0;
  pas(720,()=>{if(G.phase!=='play'){if(G.phase==='goal')but++;return 1}if(b.owner===gk)pris??=G.time;else if(pris!=null){if(lib==null){lib=G.time;x0=b.x}m=(b.x-x0)*tm.dir;return b.owner||G.time-lib>1.2}});
  if(m>12)av++;if(!(lib-pris<1.2))tard++}
 ok(av===n&&!tard&&!but,'passe au gardien : il dégage de lui-même vers l’avant',`${av}/${n}, trop tard ${tard}, buts ${but}`);
 // le joueur garde la main : la passe courte demandée juste après la prise reste une passe courte
 let c=0;for(const[j,mi]of cas){const C=neuf(j,mi),{G,tm,gk,b}=C,q=tm.pl[4];met(tm,q,20,44,{stun:0});libre({x:gk.x+tm.dir*3,y:34,vx:-tm.dir*6,lastTeam:tm,touch:tm.pl[2],kicker:tm.pl[2],kt:G.time-1});pas(200,()=>b.owner===gk);pas(35);appuie(j===1?'KeyC':'KeyK');pas(3);vide();pas(40,()=>b.owner!==gk);if(b.target===q&&b.vz<1)c++}ok(c===4,'passe courte demandée par le joueur : respectée',c+'/4')}
{// relance du gardien (d'elle-même ou demandée) : la sélection passe au receveur dès le départ du ballon et y reste jusqu'à la prise
 S.cfg.mode='cpu';S.cfg.dur=3;let n=0,bon=0,gkc=0;for(const k of['','KeyC','KeyV'])for(let g=1;g<=3;g++){graine(g*31);vide();L.startGame();const G=S.G,tm=G.A,gk=tm.gk,b=G.ball;G.lu=null;let vol=null,h=0,av=false;
  for(let i=0;i<120*60*7&&G.phase!=='end';i++){if(k&&b.owner===gk&&!gk.wu&&gk.hold>1&&!h){appuie(k);h=12}pas();if(h&&!--h)vide();if(tm.ctrl===gk)gkc++;
   if(av&&!b.owner&&b.kicker===gk&&b.target&&G.phase==='play')vol={m:b.target,ok:true};av=b.owner===gk;
   if(vol){if(b.owner||b.kicker!==gk||b.target!==vol.m||G.phase!=='play'){n++;if(vol.ok)bon++;vol=null}else if(tm.ctrl!==vol.m)vol.ok=false}}}vide();
 ok(n>40&&bon===n&&!gkc,'relance du gardien : le receveur est sélectionné aussitôt et le reste',`${bon}/${n}`)}
{// match entier, bouton maintenu tout du long
 S.cfg.dur=3;let e=0;for(let g=1;g<=2;g++){S.cfg.mode='cpu';graine(g*5);vide();L.startGame();const G=S.G;G.lu=null;appuie('KeyG');let der='',b=0,mx=0;for(let i=0;i<120*60*14&&G.phase!=='end';i++){pas();const o=G.ball.owner,c=o?o.name+o.team.dir:Math.round(G.ball.x)+';'+Math.round(G.ball.y);if(o&&o===G.A.ctrl&&i%60===0){appuie('KeyC')}if(i%60===8)lache('KeyC');b=c===der&&G.phase==='play'?b+1:0;der=c;mx=Math.max(mx,b);if(!Number.isFinite(G.A.gk.x)||S.isCtrl(G.A.gk))e++}if(G.phase!=='end'||mx>1800)e++}vide();S.cfg.dur=5;ok(!e,'matchs entiers, bouton maintenu : ils vont au bout, le gardien n’est jamais un joueur commandé',e)}
fin();
