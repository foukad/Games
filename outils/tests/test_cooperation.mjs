#!/usr/bin/env node
/* Tests déterministes de la coopération (P1.8, issue 40) : deux joueurs dans la même équipe, sélections distinctes, aucun conflit avec l'IA,
   coups de pied arrêtés, gardien, manettes et clavier, compétitions. Usage : node outils/tests/test_cooperation.mjs   (Node 22, sans navigateur) */
import{L,S,I,M,B,TEAMS,pool,pads,h,PW,ok,fin,graine,appuie,lache,vide,pas,met,libre,porte,calme,ecoute,coupure} from './banc.mjs';
import{hooks}from'../../js/core/state.js';
const{cfg}=S;
function duo(mi=1){cfg.mode='coop';hooks.PJ=null;graine(1);L.startGame();const G=calme(mi);const tm=G.A;tm.ctrl=tm.pl[5];tm.ctrl2=tm.pl[7];for(const q of[tm.ctrl,tm.ctrl2])q.stun=0;tm.asT=tm.p2.asT=99;return G}
const distincts=tm=>tm.ctrl&&tm.ctrl2&&tm.ctrl!==tm.ctrl2&&tm.ctrl.role!=='GK'&&tm.ctrl2.role!=='GK'&&tm.pl.includes(tm.ctrl)&&tm.pl.includes(tm.ctrl2);

{const G=duo();ok(G.A.duo===1&&G.A.human===1&&!G.B.human&&G.ctl.length===2&&G.ctl.every(e=>e[0]===G.A)&&G.diff===cfg.diff,'match rapide en coopération : deux postes dans l’équipe A, l’adversaire reste à l’IA')}
for(const mi of[1,2]){const N='mi-temps '+mi+' : ',G=duo(mi),{A}=G,a=A.ctrl,b=A.ctrl2;a.y=20;b.y=48;let xa=a.x,yb=b.y;appuie('KeyD','ArrowUp');pas(60);ok(a.x-xa>.5&&yb-b.y>.5&&Math.abs(b.x-52.5)<.1&&Math.abs(a.y-20)<.1,N+'déplacements simultanés et indépendants');vide();
  ok(S.isCtrl(a)&&S.isCtrl(b)&&A.pl.filter(S.isCtrl).length===2,N+'deux joueurs exactement échappent à l’IA')}
// changement de joueur
{const G=duo(),{A}=G;for(const q of A.pl)q.stun=0;libre({x:52.5,y:20,lastTeam:G.B});const a=A.ctrl,b=A.ctrl2;appuie('KeyE');pas(1);lache('KeyE');ok(A.ctrl!==a&&A.ctrl2===b,'J1 change : la sélection de J2 ne bouge pas');const a1=A.ctrl;pas(1);appuie('KeyI');pas(1);lache('KeyI');ok(A.ctrl===a1&&A.ctrl2!==b&&distincts(A),'J2 change : la sélection de J1 ne bouge pas');
  let bad=0;for(let i=0;i<200;i++){G.ball.x=5+(i*37)%95;G.ball.y=3+(i*23)%60;appuie('KeyE','KeyI');pas(1);lache('KeyE','KeyI');pas(1);if(!distincts(A))bad++}ok(!bad,'200 changements au même instant : jamais le même joueur',bad)}
// passe entre humains, passe à un joueur de l'IA, frappe du deuxième joueur
{const G=duo(),{A}=G,a=A.ctrl,b=A.ctrl2;met(A,a,40,30,{fx:0,fy:1});met(A,b,40,42,{fx:0,fy:-1});for(const q of A.pl)if(q!==a&&q!==b)q.y=3;porte(a,.3);B.passTo(a,b,'ground');pas(150,()=>G.ball.owner===b);ok(G.ball.owner===b&&A.ctrl===a&&A.ctrl2===b,'passe de J1 à J2 : J2 reçoit, chacun garde son joueur');
  const c=A.pl[3];met(A,c,44,52);c.stun=0;pas(30);B.passTo(b,c,'ground');ok(A.ctrl===a&&(A.ctrl2===b||A.ctrl2===c),'passe de J2 à un coéquipier : seul le poste de J2 peut suivre');pas(150,()=>G.ball.owner===c);ok(G.ball.owner===c&&A.ctrl===a&&A.ctrl2===c,'J2 prend le receveur, J1 garde son joueur')}
{const G=duo(),{A}=G,b=A.ctrl2;met(A,b,85,34,{fx:1,fy:0});porte(b,.3);const s=A.st.sh;appuie('KeyL');pas(40);const ch=b.charge,ca=A.ctrl.charge;lache('KeyL');pas(3);ok(ch>.2&&!ca&&A.st.sh===s+1,'J2 charge et frappe, la jauge de J1 reste vide',ch.toFixed(2))}
{const G=duo(),{A}=G,a=A.ctrl,b=A.ctrl2;porte(b,.3);appuie('Space');pas(40);lache('Space');pas(2);ok(G.ball.owner===b||!G.ball.shot,'J1 ne peut pas tirer avec le ballon de J2')}
// ballon récupéré par un joueur de l'IA : un seul poste le prend, le plus proche
{const G=duo(),{A}=G,c=A.pl[9];met(A,A.ctrl,30,10);met(A,A.ctrl2,60,50);met(A,c,62,52);c.stun=0;libre({x:c.x,y:c.y,lastTeam:G.B});B.possess(c);ok(A.ctrl2===c&&A.ctrl!==c,'récupération : le poste le plus proche prend le porteur')}
// coups de pied arrêtés
for(const[ty,x,y]of[['corner',105,0],['free',70,30],['throw',60,0],['ifree',50,30],['pen',94,34]]){const G=duo(),{A}=G;for(const q of A.pl)q.stun=0;L.setPiece(A,ty,x,y);const tk=G.ball.owner,p1=A.ctrl===tk,autre=p1?A.ctrl2:A.ctrl;pas(5);const x0=autre.x;appuie(p1?'ArrowLeft':'KeyA');pas(60);vide();
  ok(distincts(A)&&S.isCtrl(tk)&&x0-autre.x>.5&&G.ball.owner===tk,ty+' : un seul tireur, le partenaire se démarque',p1?'J1 tire':'J2 tire')
  if(ty!=='pen'){appuie(p1?'KeyK':'KeyC');pas(2);vide();const r=G.ball.owner===tk;appuie(p1?'KeyC':'KeyK');pas(20);vide();ok(r&&G.ball.owner!==tk,ty+' : seul le tireur joue le ballon')}}
{const G=duo(),{A}=G;for(const q of A.pl)q.stun=0;L.kickoff(A);ok(distincts(A)&&G.ball.owner===A.ctrl,'coup d’envoi : J1 engage, J2 à côté')}
{const G=duo(),{A,B:O}=G;L.setPiece(O,'pen',11,34);appuie('ArrowDown');pas(3);const n=!G.penSel||!G.penSel.y;vide();appuie('KeyS');pas(3);ok(n&&G.penSel.y===1,'penalty contre l’équipe : J1 seul choisit le côté du gardien')}
// gardien
{const G=duo(),{A}=G;appuie('KeyY');pas(1);lache('KeyY');pas(1);ok(A.gkS===2&&S.ctlP(A,1)===A.gk&&S.isCtrl(A.ctrl)&&!S.isCtrl(A.ctrl2),'J2 prend le gardien, J1 garde son joueur de champ');appuie('KeyG');pas(1);lache('KeyG');ok(A.gkS===2,'J1 ne peut pas prendre le gardien de J2');
  A.gk.stun=0;const y=A.gk.y,ya=A.ctrl.y;appuie('ArrowDown');pas(40);ok(A.gk.y-y>.5&&Math.abs(A.ctrl.y-ya)<.05,'J2 déplace le gardien seul');appuie('KeyL');pas(1);ok(A.gk.dive>0&&A.gk.dvs===1,'J2 plonge');vide();
  const c=A.pl[9];c.stun=0;B.possess(c);ok(A.ctrl===c,'ballon récupéré pendant que J2 garde : J1 prend le porteur');met(A,A.gk,3);A.gk.stun=A.gk.dive=0;libre({x:3,y:34});B.possess(A.gk);A.gk.hand=true;pas(70);appuie('KeyC');pas(3);vide();const g=G.ball.owner===A.gk;appuie('KeyK');pas(3);vide();ok(g&&G.ball.owner!==A.gk,'relance : seul le joueur qui tient le gardien la joue')}
{const G=duo(),{A}=G;met(A,A.gk,3);A.gk.stun=0;libre({x:3,y:34});B.possess(A.gk);A.gk.hand=true;pas(70);appuie('KeyK');pas(3);vide();const g=G.ball.owner===A.gk;appuie('KeyC');pas(3);vide();ok(g&&G.ball.owner!==A.gk,'gardien laissé à l’IA : J1 joue la relance')}
// sélection d'un poste inactif : le ballon qui lui arrive revient au partenaire présent
for(const s of[1,2])for(const cas of['gardien','manette']){const G=duo(),{A}=G,x=s===1?A.ctrl:A.ctrl2;if(cas==='gardien'){appuie(s===1?'KeyG':'KeyY');pas(1);vide()}else A.abs=s;x.stun=0;const av=S.isCtrl(x);libre({x:52.5,y:34});B.possess(x);ok(!av&&S.isCtrl(x)&&S.ctlP(A,2-s)===x&&A.ctrl!==A.ctrl2,`J${s} absent (${cas}) : son ancien joueur reçoit le ballon, J${3-s} le prend`);
  L.setPiece(A,'free',60,34);const tk=[A.ctrl,A.ctrl2].filter(S.isCtrl);ok(tk.length===1&&tk[0]===G.ball.owner&&A.ctrl!==A.ctrl2,`J${s} absent (${cas}) : J${3-s} joue le coup franc`)}
// carton rouge, gardien exclu, remplacement
{const G=duo(),{A}=G,b=A.ctrl2;L.sendOff(b);pas(2);ok(distincts(A)&&!A.pl.includes(b),'J2 exclu : il reçoit un autre joueur, J1 garde le sien');const g=A.gk;L.sendOff(g);pas(2);ok(distincts(A)&&A.gk!==g,'gardien exclu : deux sélections valides');const c=A.ctrl;L.subApply(A,c);pas(2);ok(A.ctrl===c&&distincts(A),'remplacement du joueur de J1 : sélection conservée')}
// tactique : un seul décideur
{const G=duo(),{A}=G,touche=c=>{for(const f of ecoute.keydown)f({code:c,key:'',repeat:false,target:null,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){}})},t0=A.tac;touche('KeyH');const t1=A.tac;touche('KeyT');ok(t1===t0&&A.tac!==t0,'tactique commune : J1 seul la change',t0+' puis '+A.tac)}
// manettes
const pad=i=>({index:i,id:'pad'+i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}),branche=(...L)=>{pads.length=0;pads.push(...L)};
{branche(pad(0),pad(1));const G=duo(),{A}=G;G.padInit=1;A.ctrl.y=20;A.ctrl2.y=48;const a=A.ctrl,b=A.ctrl2;pads[0].axes[0]=1;pads[1].axes[1]=1;I.pollPads();const xa=a.x,yb=b.y;pas(60);ok(a.x-xa>.5&&b.y-yb>.5&&Math.abs(b.x-52.5)<.1,'deux manettes : chacune son joueur');
  branche(pad(0));coupure();ok(G.paused&&/joueur 2/.test(G.padMsg),'manette de J2 débranchée : pause');G.paused=false;I.padReprise();ok(!A.abs&&G.ctl[1][1].kb,'reprise : J2 continue au clavier');S.setG(null)}
{branche(pad(0));const G=duo(),{A}=G;ok(G.ctl[0][1].pad===0&&G.ctl[1][1].kb,'une manette et le clavier : J1 manette, J2 clavier');I.pollPads();branche();coupure();G.paused=false;I.padReprise();const b=A.ctrl2;ok(A.abs===1&&!S.isCtrl(A.ctrl)&&S.isCtrl(b),'manette de J1 perdue, clavier pris : l’IA joue son joueur, J2 continue');libre({x:52.5,y:34});B.possess(A.pl[8]);ok(A.ctrl2===A.pl[8],'le ballon va au poste présent');branche(pad(0));I.pollPads();ok(!A.abs&&S.isCtrl(A.ctrl),'manette rebranchée : J1 rejoue');S.setG(null);branche()}
// matchs entiers : entrées aléatoires des deux joueurs, sélections toujours distinctes, une seule décision par joueur et par pas
{const KS=['KeyW','KeyS','KeyA','KeyD','KeyC','KeyV','Space','KeyF','ShiftLeft','KeyE','KeyG','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyK','KeyO','KeyL','KeyU','KeyJ','KeyI','KeyY'];
 for(let g=1;g<=3;g++){cfg.mode='coop';cfg.dur=3;graine(g*11);L.startGame();const G=S.G;G.lu=null;vide();const A=G.A;let r=g*77,mal=0,att=0,maxi=0,der='',nan=0,ea=0;const R=()=>(r=(Math.imul(r,1103515245)+12345)>>>0)/4294967296;
  for(let i=0;i<120*60*14&&G.phase!=='end';i++){if(i%10===0){const k=KS[R()*KS.length|0];S.K[k]?lache(k):appuie(k)}pas();if(G.phase==='play'){if(!distincts(A))mal++;if(A.act)ea++;const n=A.pl.filter(S.isCtrl).length;if(n!==(A.gkS||A.gkC?1:2))mal++;const o=G.ball.owner,c=o?o.name+o.team.dir:Math.round(G.ball.x)+';'+Math.round(G.ball.y);att=c===der?att+h:0;der=c;maxi=Math.max(maxi,att)}else att=0;if(!Number.isFinite(G.ball.x+A.ctrl.x+A.ctrl2.x))nan++}
  ok(G.phase==='end'&&!mal&&!ea&&!nan&&maxi<25,`match entier ${g} en coopération`,`${G.A.score}-${G.B.score}, anomalies ${mal}, plus longue attente ${maxi.toFixed(1)} s`)}cfg.dur=5}
// compétitions en coopération : une seule équipe suivie, équipes fixes et libres ; carrière
for(const c of['cdf','can','l1']){cfg.comp=c;cfg.runs={};cfg.run=null;cfg.troph=[];cfg.lib=false;cfg.mode='coop';cfg.a=pool(c)[0];cfg.b=pool(c)[1];graine(9);M.startRun();const run=cfg.run;let e=0,n=0;while(!run.done&&n<60)for(const k of M.duoDus(run)){n++;M.playDuo(run,k,M.duoCamps(run,k));const G=S.G;if(!G.A.duo||G.B.human||cfg.a!==run.user||G.ctl.length!==2)e++;const pj=G.pj;S.setG(null);M.duoRes(run,pj.k,[2,0,null],pj.a)}ok(!e&&run.co===1&&run.u2===undefined&&run.done&&run.champ===run.user&&cfg.troph.length===1,c+' en coopération : même équipe à chaque match, titre commun',n+' matchs')}
{cfg.comp='cdf';cfg.runs={};cfg.run=null;cfg.lib=true;cfg.mode='coop';graine(9);cfg.a=pool()[0];M.startRun();const run=cfg.run,k=M.duoDus(run).find(k=>!run.sched[0][k].includes(run.user)),s=M.duoCamps(run,k);M.playDuo(run,k,[1,1]);ok(s[0]===s[1]&&S.G.A.duo===1&&cfg.a===run.sched[0][k][1],'équipes libres : les deux joueurs prennent une autre équipe ensemble');S.setG(null);M.playDuo(run,k,[0,1]);ok(!S.G.A.duo&&S.G.B.human===2,'équipes libres : ils peuvent aussi s’affronter');S.setG(null);cfg.lib=false}
{graine(5);cfg.car=null;M.carStart(pool('l1')[0],'Test');cfg.car.j2='coop';M.playCareer();ok(S.G.A.duo===1&&!S.G.B.human&&S.G.run==='car','carrière entraîneur : deuxième joueur dans l’équipe');S.setG(null);M.carApply(false);cfg.car=null}
fin();
