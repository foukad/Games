#!/usr/bin/env node
/* Placement aux remises en jeu (P1-FINITION, lot 1, issue 61) : personne n'est poussé hors du terrain, distances tenues même à distance nulle, tireur à sa place, aucune reprise bloquée.
   Usage : node outils/tests/test_remises.mjs   (Node 22, sans navigateur ; JS=/chemin/js/ teste une autre version) */
import{L,S,PW,PH,ok,fin,graine,pas,libre,porte,calme,met}from'./banc.mjs';
const lance=(mode='ia',g=1)=>{S.cfg.mode=mode==='pvp'?'pvp':'cpu';graine(g);L.startGame();const G=S.G;if(mode==='ia'){G.A.human=0;G.ctl=[]}return G};
const dedans=p=>p.x>=0&&p.x<=PW&&p.y>=0&&p.y<=PH,D=(p,x,y)=>Math.hypot(p.x-x,p.y-y),surf=(tm,p)=>(tm.dir>0?p.x:PW-p.x)<16.4&&Math.abs(p.y-34)<20.16;
const pret=(mi,mode,g)=>{lance(mode,g);const G=calme(mi);for(const t of G.teams)for(const q of t.pl)q.stun=0;return G};
let n=0,hors=0,pres=0,tir=0,bloc=0,saut=0,maxi=0;const note=[];
// touches, corners et coups francs : quatre coins, deux camps, deux mi-temps, adversaires collés, sur le point exact ou lancés à pleine vitesse vers le tireur
const POINTS=[['throw',1,0],['throw',1,PH],['throw',PW-1,0],['throw',PW-1,PH],['throw',15,0],['throw',52.5,PH],['corner',.3,.3],['corner',.3,PH-.3],['corner',PW-.3,.3],['corner',PW-.3,PH-.3],['free',3,3],['free',PW-3,PH-3],['free',40,1],['ifree',8,34],['ifree',PW-8,34]];
for(const mi of[1,2])for(const camp of[0,1])for(const[type,x,y]of POINTS)for(const[dx,dy,v]of[[0,0,0],[-.9,0,0],[.9,0,0],[0,-.6,0],[0,.6,7],[-1.5,1.5,7]]){
  const G=pret(mi,'ia',7),tm=G.teams[camp],op=G.teams[1-camp];if(type==='corner'&&(tm.dir>0?x<50:x>50))continue;n++;
  const o=op.pl[5],o2=op.pl[6];Object.assign(o,{x:x+dx,y:y+dy});Object.assign(o2,{x:x+dx*2,y:y+dy*2});L.setPiece(tm,type,x,y);const tk=G.ball.owner,R=type==='throw'?2:9.15,X=G.spOn.x,Y=G.spOn.y;
  if(D(tk,X,Y)>.75||(type==='throw'&&dedans(tk)))tir++;
  let p=null;const juge=(court)=>{for(const q of op.pl){if(q.role==='GK')continue;if(q===o||q===o2){if(!dedans(q)&&!(court&&q!==o)&&(!court||p&&Math.hypot(o.x-p.x,o.y-p.y)>.12)){hors++;note.push([type,x,y,q.x.toFixed(1),q.y.toFixed(1)].join(' '))}}if(D(q,X,Y)<R-.15){pres++;note.push('près '+[type,x,y,dx,dy,q===o,q===o2,q.x.toFixed(2),q.y.toFixed(2)].join(' ')+' '+D(q,X,Y).toFixed(2))}}};
  juge(); // au placement : sur le terrain ; ensuite, il peut sortir en courant, mais jamais par une poussée (plus de 12 cm en un pas)
  o.vx=-dx*v;o.vy=-dy*v;const t0=G.time;let fini=false;for(let i=0;i<120*14;i++){pas();if(!G.spOn||G.spOn.tk!==tk){fini=true;break}juge(1);if(p&&Math.hypot(o.x-p.x,o.y-p.y)>.6)saut++;p={x:o.x,y:o.y}}
  if(!fini)bloc++;maxi=Math.max(maxi,G.time-t0)}
ok(!hors,`${n} remises : aucun adversaire poussé hors du terrain`,hors+' relevés'+(note.length?' ; '+note[0]:''));
ok(!pres,'distance tenue à chaque pas, même avec un adversaire exactement sur le point ou lancé',pres);ok(!tir,'tireur derrière le ballon, lanceur de touche hors du terrain',tir);ok(!saut,'aucun joueur ne saute d’un côté à l’autre pendant l’attente',saut);
ok(!bloc,'chaque reprise est jouée',`la plus longue ${maxi.toFixed(1)} s`);
// six mètres
{let e=0,b=0,k=0,m=0;for(const mi of[1,2])for(const camp of[0,1])for(const[a,y]of[[4.5,34],[5.5,34],[.5,34],[10,20],[15,50],[-1,34]]){const G=pret(mi,'ia',3),tm=G.teams[camp],op=G.teams[1-camp],o=op.pl[9];met(tm,o,a,y);L.setPiece(tm,'gk',0,0);k++;const f=()=>!dedans(o)||surf(tm,o);if(f())e++;let i=0;for(;i<120*14&&G.spOn;i++){pas();if(G.spOn&&f())e++}m=Math.max(m,i/120);if(i>=120*14)b++}
  ok(!e&&!b,'six mètres : l’adversaire sort de la surface par l’avant, dès le placement, et la relance est jouée',`${k} cas, ${m.toFixed(1)} s au plus`)}
// ballon dans les mains du gardien, adversaire entre lui et son but
{let e=0,q=0;for(const mi of[1,2])for(const camp of[0,1])for(const[a,da,y]of[[1,-.5,34],[1,0,34],[.6,-.3,30],[4,-3,40],[2,1,34]]){const G=pret(mi,'ia',3),tm=G.teams[camp],op=G.teams[1-camp],gk=tm.gk,o=op.pl[9];met(tm,gk,a,y);met(tm,o,a+da,y);libre({x:gk.x,y});porte(gk,.4);gk.hand=true;gk.hold=0;for(let i=0;i<60&&G.ball.owner===gk;i++){pas();if(!dedans(o))e++;if(D(o,gk.x,gk.y)<3.8)q++}}
  ok(!e&&!q,'ballon en main : l’adversaire recule à 4 m sans passer derrière la ligne de but',`${e} hors du terrain, ${q} trop près`)}
// gardien trop près d'un coup franc : sur sa ligne
{let e=0;for(const mi of[1,2])for(const camp of[0,1]){const G=pret(mi,'ia',3),tm=G.teams[camp],op=G.teams[1-camp],x=op.dir>0?6:PW-6;met(op,op.gk,3);L.setPiece(tm,'ifree',x,34);if(!dedans(op.gk)||Math.abs(op.gk.y-34)>3.7||(op.dir>0?op.gk.x:PW-op.gk.x)>1)e++}ok(!e,'coup franc dans la surface : le gardien se replace sur sa ligne, entre les poteaux')}
// remplacement pendant l'arrêt de jeu, puis touche
{let e=0,s=0;for(const camp of[0,1])for(const y of[0,PH]){const G=pret(1,'pvp',5),tm=G.teams[camp],op=G.teams[1-camp];tm.lastSub=op.lastSub=-99;tm.subReq=tm.pl[7];op.subReq=op.pl[8];const nb=tm.subs+op.subs;L.setPiece(tm,'throw',12,y);let i=0;for(;i<120*40&&!(G.phase==='play'&&G.spOn);i++)pas();s+=tm.subs+op.subs-nb;const S0=G.spOn;if(!S0||S0.type!=='throw'||S0.tm!==tm)e++;for(let k=0;k<120*14&&G.spOn===S0;k++){pas();if(G.spOn===S0&&op.pl.some(q=>q.role!=='GK'&&(D(q,S0.x,S0.y)<1.88||!dedans(q))))e++}if(G.spOn===S0)e++}
  ok(!e&&s>=4,'remplacements avant une touche : reprise conservée, distances tenues, jouée',s+' changements')}
// matchs entiers sans humain : arrêts de jeu bornés
{let maxi=0,nan=0,k=0;for(let g=1;g<=4;g++){S.cfg.dur=3;const G=lance('ia',g*13);G.lu=null;let S0=null,t=0;for(let i=0;i<120*60*12&&G.phase!=='end';i++){pas();if(G.spOn!==S0){S0=G.spOn;t=G.time;if(S0)k++}if(S0)maxi=Math.max(maxi,G.time-t);if(!Number.isFinite(G.ball.x))nan++}if(G.phase!=='end')nan++}S.cfg.dur=5;ok(!nan&&maxi<14,'quatre matchs entiers : aucune reprise infinie',`${k} reprises, la plus longue ${maxi.toFixed(1)} s`)}
fin();
