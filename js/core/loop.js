/* Match : démarrage, machine à états (coups d'envoi, arrêts, buts, fautes, remplacements, fin), pas fixe 1/120 s, boucle requestAnimationFrame, initialisation. */
import { provideHooks } from './state.js';
import { $, clamp, dist, rnd } from './utils.js';
import { GY0, GY1, GW, PH, PW } from '../config/constants.js';
import { BREF, E, G, KF, U, cfg, donne, edge, isCtrl, other, raf, save, setG, setKF, setRaf } from './state.js';
import { HAIR, TEAMS, benchName, cd, flag } from '../data/teams.js';
import { HM, MX, loadHM, loadMX } from '../animation/mixer.js';
import { ballPhys } from '../physics/ball.js';
import { autoSteal, movePl, steer } from '../physics/movement.js';
import { aiPlayer, aiTac, homePos, tacLbl, think } from '../ai/tactical.js';
import { FX, R3, cam, draw, flares, flashes, initR3, libere3D, prCap, resize, setFX } from '../rendering/scene.js';
import { apres, attackSwell, audio, boo, chant, cheer, claps, com, comBusy, consult, crowdOn, crowdUpd, drums, horn, hush, ooh, pick, say, sbPlay, setSnd, setVoiceOn, sfxKick, shout, snd, sonRaz, sonTick, voiceOn, voxLoad, whistle } from '../audio/soundEngine.js';
import { REFON, coachTick, padPressed, protStep, refAskOff, refHud, refInc, refInit, refReact, refRec, refStep, refTick, refVarPen, replayTick, startReplay } from './referee.js';
import { banner, luTick, setTbMode, showEnd, showLineups, tbMode, ticker, tkSub } from '../ui/hud.js';
import { KL, MAC, PADN, TJ, TOUCH, ctlMaps, enPoste, poste, pollPads } from '../ui/input.js';
import { PERF } from './perf.js';
import { introStart, logoIcon } from '../ui/intro.js';
import { PCV, RUNM, RUNO, PJ, carApply, homeRub, mkTeam, openMenu, rubRender, showHome, syncSB } from '../ui/menus.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get CELPOSE() { return CELPOSE; },
  get MS() { return MS; },
  get clearPen() { return clearPen; },
  get clk() { return clk; },
  get clkS() { return clkS; },
  get crowdMood() { return crowdMood; },
  get dead() { return dead; },
  get dogso() { return dogso; },
  get foul() { return foul; },
  get foulPen() { return foulPen; },
  get goal() { return goal; },
  get inBox() { return inBox; },
  get injure() { return injure; },
  get maxSpd() { return maxSpd; },
  get nearestOut() { return nearestOut; },
  get offside() { return offside; },
  get offsideSet() { return offsideSet; },
  get setPiece() { return setPiece; },
  get slideStep() { return slideStep; },
  get startGame() { return startGame; },
  get startSlide() { return startSlide; },
  get step() { return step; },
  get switchCtrl() { return switchCtrl; },
  get toMenu() { return toMenu; },
  get wxLabel() { return wxLabel; }
});

function attente(on){let e=$('#chg');if(!on){if(e)e.remove();return}if(e)return;e=document.createElement('div');e.id='chg';e.setAttribute('role','status');e.textContent='Chargement du match…';e.style.cssText='position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:90;padding:12px 22px;border-radius:10px;background:#000d;color:#fff;font:600 18px Barlow,sans-serif;pointer-events:none';document.body.appendChild(e)}
function startGame(){
  /* match demandé avant l'arrivée des modèles : on patiente (8 s au plus après la fin du téléchargement de la page), un second appui ne lance rien de plus */
  if(startGame.w===1)return;
  if((MX.st==="loading"||HM.st==="loading")&&!startGame.w){startGame.w=1;audio();attente(true);let t0=Date.now();const wt=()=>{if(document.readyState==='loading')t0=Date.now();if((MX.st!=="loading"&&HM.st!=="loading")||Date.now()-t0>8000){attente(false);startGame.w=2;try{startGame()}finally{startGame.w=0}}else setTimeout(wt,80)};wt();return}
  audio();
  const TA=TEAMS[cfg.a],TB=TEAMS[cfg.b];
  const awayB=cfg.a===cfg.b||cd(TA.k[0],TB.k[0])<130;
  const shB=(awayB?TB.a:TB.k)[0];
  let gA=cd(TA.k[0],'#9be22d')<130?'#7d3cff':'#9be22d', gB=cd(shB,'#ff4fa3')<130?'#ff9e1b':'#ff4fa3';
  // PJ : postes humains d'un match de compétition à deux joueurs, {A:[postes],B:[postes]}, deux postes dans la même équipe = coopération ; sinon le mode du menu
  const pj=PJ||(cfg.mode==='coop'?{A:[1,2],B:[]}:null),hA=pj?pj.A[0]||0:1,hB=pj?pj.B[0]||0:cfg.mode==='pvp'?2:0,duel=!!(hA&&hB);
  const A=mkTeam(cfg.a,false,REFON&&!RUNM?0:hA,1,gA),B=mkTeam(cfg.b,awayB,hB,-1,gB);
  if(pj)for(const[t,L]of[[A,pj.A],[B,pj.B]])if(L.length>1){t.duo=1;t.p2={}}
  const wxw=cfg.wx==='rand'?pick(['beau','beau','pluie','chaud','froid']):cfg.wx,tod=cfg.tod==='rand'?(r=>r<.45?'nuit':r<.65?'crep':'jour')(rnd()):cfg.tod,night=tod==='nuit';
  const temp={beau:[17,24],pluie:[9,15],chaud:[29,36],froid:[-3,5]}[wxw];const WX={w:wxw,night,tod,temp:Math.round(temp[0]+rnd()*(temp[1]-temp[0]))};
  setKF({beau:.62,pluie:.5,chaud:.66,froid:.6}[wxw]);
  setG({stop:0,add1:null,add2:null,run:RUNM,runObj:RUNO,pj,wx:WX,fat:wxw==='chaud'?1.35:1,teams:[A,B],A,B,ball:{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,owner:null,kicker:null,kt:-9,target:null,shot:false,lastTeam:A,touch:null,roll:-1},
    time:0,t:0,dur:cfg.dur*120,half:1,phase:'play',phaseT:0,next:null,paused:false,diff:duel?1:cfg.diff,ban:null,first:A,acc:0,last:0,ex:0,lastCom:0,cm:{A:{m:0,pm:0,t0:-99,w:0},B:{m:0,pm:0,t0:-99,w:0},N:{m:0,pm:0,t0:-99,w:0}},tifoT:null,lastShot:-9,chantT:10,wave:null,cel:null,net:null,comUntil:0,hiMiss:false,flags:Array.from({length:14},(_,i)=>{const t=i%2?B:A;return{x:-8+i*9+rnd()*4,h:3+rnd()*5,c1:t.sh,c2:t.so}}),
    ctl:null});{const cm=ctlMaps(A,B,pj);G.ctl=cm.ctl;G.padTeam=cm.pt;G.padIx=cm.ix;G.padOk={};G.padT={}}
  G.rb={buf:[],PL:G.teams.flatMap(t=>t.pl.slice()),recT:-9};
  if(REFON&&!RUNM){G.diff=1;refInit()}else refHud();
  if(RUNM==='pc'&&PCV){const p=A.pl[PCV.i];if(p){G.meP=p;p.me=1;A.ctrl=p}}
  $('#fA').innerHTML=flag(TA);$('#fB').innerHTML=flag(TB);$('#nA').textContent=TA.c;$('#nB').textContent=TB.c;
  {const L=KL,mv=L('KeyW')+L('KeyA')+L('KeyS')+L('KeyD'),sh=MAC?'⇧ Maj':'Maj';
  $('#keys').innerHTML=(cfg.mode==='cpu'&&!pj?`${mv}/flèches courir · ${L('KeyC')} passe · ${L('KeyV')} lob · Espace tir · ${L('KeyF')} geste · ${sh} sprint · ${L('KeyE')} changer · défense : ${L('KeyC')} tacle, ${L('KeyV')} presser, Espace glissé · T tactique · Échap pause`
   :`<span style="color:var(--p1)">J1</span> ${mv} · ${L('KeyC')} passe · ${L('KeyV')} lob · Espace tir · ${L('KeyF')} geste · ${sh} sprint · ${L('KeyE')} changer &nbsp;|&nbsp; <span style="color:var(--p2)">J2</span> flèches · ${L('KeyK')} passe · ${L('KeyO')} lob · ${L('KeyL')} tir · ${L('KeyU')} geste · ${L('KeyJ')} sprint · ${L('KeyI')} changer`)+(PADN()?' · 🎮 manette connectée':'')}
  ['#menu','#home','#set','#cup','#car'].forEach(s=>$(s).classList.add('hidden'));syncSB();$('#match').classList.remove('hidden');$('#tc').classList.toggle('hidden',!TOUCH||!!(G&&G.ref));$('#rot').classList.toggle('show',TOUCH);TJ.on=false;TJ.x=TJ.y=0;setTbMode('');$('#ov').classList.add('hidden');
  /* bandeaux du match précédent : leur minuterie a disparu avec lui, personne d'autre ne les retirerait */
  $('#tick').classList.add('hidden');$('#ban').classList.add('hidden');
  if(document.activeElement)document.activeElement.blur();
  A.tac=cfg.tac||'eq';B.tac=B.human?(cfg.tac2||'eq'):'eq';tacLbl();
  setFX([]);hush();sonRaz();if(cfg.vox!==false)try{voxLoad()}catch(e){}libere3D();initR3();resize();if(R3.ok){const pr=prCap();G.perf={a:16,t:0,pr};R3.setPR(pr)}kickoff(A);if(R3.ok&&R3.warm)R3.warm();cam.x=52.5;cam.y=34;crowdOn(true);try{showLineups()}catch(e){}
  cancelAnimationFrame(raf);G.last=performance.now();setRaf(requestAnimationFrame(loop));
}
function toMenu(t){hush();setG(null);refHud();cancelAnimationFrame(raf);libere3D();crowdOn(false);carApply(false);if(t==='menu')openMenu();else showHome()}
function maxSpd(p){let s=(5.3+(p.team.T.s[3]-70)*.07)*(1-.14*(p.fat||0))*(p.inj?.82:1);if(p.me&&cfg.pc)s*=.95+(cfg.pc.ovr-60)*.004;if(p.role==='GK')s*=.92;if(G.ball.owner===p)s*=.95;if(!p.team.human)s*=[.9,1,1.06][G.diff];return s}
/* debout : ignore les joueurs au sol, en glissade ou sortis (choix du joueur tenu par une personne) */
function nearestOut(tm,x,y,excl,excl2,debout){let b=null,bd=1e9;for(const p of tm.pl){if(p.role==='GK'||p===excl||excl2&&p===excl2||debout&&(p.stun>0||p.slide>0||p.off))continue;const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;b=p}}return b}
function switchCtrl(tm,manual){if(G.meP&&tm===G.meP.team&&tm.pl.includes(G.meP)){tm.ctrl=G.meP;return}
  // coopération : appel général (hors du tour d'un poste), chaque poste choisit le sien
  if(tm.duo&&!tm.act){for(const s of[0,1])enPoste(tm,s,()=>switchCtrl(tm,manual));return}
  const b=G.ball,x=b.x+b.vx*.4,y=b.y+b.vy*.4;const res=tm.duo?tm.ctrl2:null;let n=nearestOut(tm,x,y,manual?tm.ctrl:null,res,true);
  // personne n'est disponible : le joueur courant est gardé, ou à défaut le plus proche est pris
  if(!n){if(tm.ctrl&&tm.pl.includes(tm.ctrl)){tm.ctrl.charge=0;return}n=nearestOut(tm,x,y,null,res);if(!n)return}
  if(manual||!tm.ctrl||dist(n,{x,y})<dist(tm.ctrl,{x,y})-2)tm.ctrl=n;tm.ctrl.charge=0}

function subCand(tm){
  if(!G||tm.subs>=5||!tm.bench||!tm.bench.length)return null;
  if(tm.subReq){const r=tm.subReq;if(tm.pl.includes(r)&&r!==G.ball.owner&&r.role!=='GK')return r;tm.subReq=null}
  if((tm.human&&cfg.subs==='off')||G.time-tm.lastSub<15)return null;const late=G.half===2||G.t>G.dur*.45;
  return tm.pl.filter(p=>p.role!=='GK'&&!p.me&&p!==G.ball.owner&&(p.inj>=2||p.inj&&late||(late&&(p.fat||0)>(tm.subTh??(tm.subTh=.36+rnd()*.16))))).sort((a,b)=>(b.inj?2*b.inj:0)+(b.fat||0)-(a.inj?2*a.inj:0)-(a.fat||0))[0]||null}
function subApply(tm,c){if(tm.subReq===c)tm.subReq=null;const num=tm.bench.shift(),old=c.name;Object.assign(c,{name:benchName(tm.T,num),num,ms:null,sv:0,fat:0,sta:1,inj:false,yc:0,hair:pick(HAIR),hairSet:0,anim:null,stun:0,slide:0,skill:null,dive:0,charge:0,near:0});tm.subs++;tm.lastSub=G.time;G.stop+=.3;
  if(R3.ok&&R3.rebuild)R3.rebuild(c);return{num,old}}
function autoSub(tm){const c=subCand(tm);if(!c)return;const on=c.num,r=subApply(tm,c);
  banner('Remplacement',`${r.old} sort, ${c.name} entre · ${tm.T.n} (${tm.subs}/5)`,1.8);try{tkSub(tm,r.old,on,c.name,r.num)}catch(_){}if(rnd()<.6)com('sub',{tm,p:c})}
/* séquence de remplacement : le 4e arbitre lève le panneau, le joueur sort vers son banc, le remplaçant entre */
function subHook(next){if(G.subNo)return false;if(R3.ok&&G.phase!=='end'){const L=[];
    if(G.time-(G.subSeqT??-99)<25&&!G.teams.some(t=>{const c=subCand(t);return c&&(c.inj||c===t.subReq)}))return false;
    {let best=null,bs=-1;for(const tm of G.teams){const c=subCand(tm);if(!c)continue;const sc=(c.inj?5:0)+(c===tm.subReq?3:0)+(c.fat||0)+rnd()*.05;if(sc>bs){bs=sc;best={tm,c}}}if(best)L.push({tm:best.tm,c:best.c,outN:best.c.num,outName:best.c.name,inN:best.tm.bench[0],st:0})}
    if(L.length){G.subSeqT=G.time;const b=G.ball;b.vx=b.vy=b.vz=0;L.forEach((e,k)=>{e.ex=52.5+(L.length>1?(k?1.6:-1.6):(e.tm===G.A?-1.4:1.4));e.ox=clamp(e.c.x,3,PW-3);e.oy=e.c.y<34?-.7:PH+.7;e.bx=e.tm===G.A?44:61;e.c.spr=false;e.c.slide=0;e.c.stun=0});
      G.subS={L,t0:G.time,k:0,kt:G.time};G.phase='sub';G.phaseT=16;
      G.next=()=>{G.subS=null;G.phase='play';G.subNo=true;try{next()}finally{G.subNo=false}const o=G.ball.owner;if(o&&o.locked){o.lockT=-1.8;G.skTxt={p:o,txt:'Reprise du jeu',t:G.time}}G.subRest=G.time+1.1;G.calmT=Math.max(G.calmT||0,G.time+2.5)};
      const e=L[0];banner('Remplacement',`${e.tm.T.n} · sort n°${e.outN} ${e.outName} · entre ${benchName(e.tm.T,e.inN)} (n°${e.inN})`+(L.length>1?` · ${L[1].tm.T.n} aussi`:''),3.2);
      try{claps()}catch(_){}com('sub',{tm:e.tm,p:e.c});return true}}
  for(const t of G.teams)autoSub(t);return false}
function subStep(dt){const S=G.subS;if(!S)return;let done=true;const el=G.time-S.t0;
  for(const e of S.L){const c=e.c;
    if(e.st===0){if(Math.hypot(e.ox-c.x,e.oy-c.y)<.9||el>7.5){e.st=1;e.t1=G.time;c.anim={n:'clap',t:G.time}}done=false}
    else if(e.st===1){if(G.time-e.t1>2.1||Math.hypot(e.bx-c.x,-3-c.y)<1){const r=subApply(e.tm,c);e.inName=c.name;try{tkSub(e.tm,e.outName,e.outN,c.name,r.num)}catch(_){}c.x=e.ex;c.y=-1.1;c.vx=c.vy=0;c.fx=0;c.fy=1;e.st=2;e.t2=G.time;
        G.skTxt={p:c,txt:`Entrée de ${c.name} (n°${c.num})`,t:G.time};try{claps()}catch(_){}}done=false}
    else if(e.st===2){if(G.time-e.t2<2.3)done=false;else e.st=3}}
  if(S.L.length>1&&G.time-S.kt>2.2){S.kt=G.time;S.k=(S.k+1)%S.L.length}
  if(done)G.phaseT=Math.min(G.phaseT,.25)}
function subPl(p){const S=G.subS;if(!S)return;const e=S.L.find(q=>q.c===p);if(!e){return}const c=p;
  if(e.st===0){if(G.time-S.t0>.7){const d=Math.hypot(e.ox-c.x,e.oy-c.y);steer(c,e.ox,e.oy,d>8?.8:d>2.5?.5:.32)}}
  else if(e.st===1){if(G.time-e.t1<1.3)steer(c,c.x,c.y,.05);else if(e.oy<0)steer(c,e.bx,-3,.3);else steer(c,c.x,PH+4,.3)}
  else if(e.st===2&&G.time-e.t2>.5){const h=homePos(c);steer(c,e.ex+(h[0]-e.ex)*.25,Math.min(9,Math.max(4,h[1]*.3)),.85)}}
// fin de période : l'arbitre ne siffle jamais en pleine action (corner, coup franc, penalty, attaque en cours)
// périodes 3 et 4 : prolongation de 2 x 15 minutes, seulement en élimination directe à deux joueurs (les parcours solo gardent leur fin de match)
const finP=()=>G.dur*[0,.5,1,7/6,4/3][G.half],addP=()=>G['add'+G.half];
const prolong=()=>{const R=G.runObj||cfg.run;return G.half<4&&!!G.pj&&!!G.run&&!!R&&!!R.ko&&G.A.score===G.B.score};
function timeUp(){return addP()!=null&&G.t>=finP()+addP()*G.dur/90}
function canEnd(){const b=G.ball,o=b.owner,lim=finP()+addP()*G.dur/90,over=G.t-lim;
  if(G.pen||G.adv||(o&&o.locked))return false;if(over>G.dur*4/90)return true;
  if(G.time-(G.lastSP||-99)<7||G.time-(G.lastShot||-99)<2.5||b.z>1.2)return false;
  if(o&&o.role==='GK'&&o.hand)return true;const dG=Math.min(b.x,PW-b.x);if(dG<32)return false;
  if(o){const fa=o.team.dir>0?b.x:PW-b.x,sp=Math.hypot(o.vx,o.vy);if(fa>55&&sp>5)return false}
  return true}
function endPeriod(){const b=G.ball;b.owner=null;G.pen=null;G.waitSaid=0;
  if(G.half===1){G.t=G.dur/2;G.half=2;G.phase='half';G.phaseT=3;banner('Mi-temps',`${G.A.T.n} ${G.A.score} - ${G.B.score} ${G.B.T.n}`,2.8);whistle(2,.3);G.goalsAtHalf=G.A.score+G.B.score;com('half');
    G.next=()=>{for(const t of G.teams)t.dir*=-1;kickoff(other(G.first))}}
  else if(G.half===3||prolong()){const d=G.half===2;G.t=finP();G.half++;G.phase='half';G.phaseT=3;const sc=`${G.A.T.n} ${G.A.score} - ${G.B.score} ${G.B.T.n}`;banner(d?'Prolongation':'Mi-temps de la prolongation',sc,2.8);whistle(2,.3);say(d?'Égalité à la fin du temps réglementaire, on va jouer la prolongation !':'On change de côté pour les quinze dernières minutes.',1,1);
    G.next=()=>{for(const t of G.teams)t.dir*=-1;kickoff(d?G.first:other(G.first))}}
  else{G.phase='end';whistle(3,.35);com('end');G.ex=.8;showEnd();finFoule()}}
function addT(){const n=clamp(Math.round(1+G.stop+rnd()*1.2),1,6);G.stop=0;banner('Temps additionnel',`+${n} min`,2);return n}
function clkS(){const m=G.t/G.dur*90,f=x=>{const s=Math.floor(x*60);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};if(G.half===1&&m>=45)return '45:00 +'+f(m-45).replace(/^0/,'');if(G.half>2){const e=finP()/G.dur*90;return m>=e?Math.round(e)+':00 +'+f(m-e).replace(/^0/,''):f(m)}if(m>=90)return '90:00 +'+f(m-90).replace(/^0/,'');return f(m)}
function clk(){const m=G.t/G.dur*90;if(G.half===1&&m>=45)return "45'+"+(Math.floor(m-45)+1);if(G.half>2){const e=finP()/G.dur*90;return m>=e?Math.round(e)+"'+"+(Math.floor(m-e)+1):Math.floor(m)+"'"}if(m>=90)return "90'+"+(Math.floor(m-90)+1);return Math.floor(m)+"'"}
const wxLabel=()=>{const w=G.wx;return `${{beau:'Beau temps',pluie:'Pluie',chaud:'Forte chaleur',froid:'Froid, neige légère'}[w.w]} · ${w.tod==='crep'?'Crépuscule':w.night?'Nuit':'Jour'} · ${w.temp} °C`};
function koSpot(t,tm,p){const ax=p.role==='GK'?4:Math.min(p.bx*.8,49);let x=t.dir>0?ax:PW-ax,y=p.by;if(t!==tm&&p.role!=='GK'){const d=Math.hypot(x-52.5,y-34);if(d<9.6){const k=9.6/(d||1);x=52.5+(x-52.5)*k;y=34+(y-34)*k}}return{x,y}}
function walkBack(tm){const b=G.ball;G.phase='walk';G.phaseT=4.5;G.walkT=G.time;G.celP=null;Object.assign(b,{owner:null,x:52.5,y:34,z:0,vx:0,vy:0,vz:0,target:null,shot:false});
  const st=tm.pl.find(q=>q.num===9)||tm.pl[9]||nearestOut(tm,52.5,34),m=tm.pl.find(q=>q.num===10&&q!==st)||(tm.pl[7]!==st&&tm.pl[7])||nearestOut(tm,52.5,40,st); // effectif réduit (expulsions) : pl[9] peut ne plus exister
  for(const t of G.teams)for(const p of t.pl){p.wk=koSpot(t,tm,p);p.wd=.1+rnd()*.6}st.wk={x:52.5-tm.dir*.7,y:34};m.wk={x:52.5-tm.dir*3,y:39};for(const t of G.teams)for(const p of t.pl){const d=Math.hypot(p.wk.x-p.x,p.wk.y-p.y);if(d>6){const k=Math.min(.7,(d-6)/d);p.x+=(p.wk.x-p.x)*k;p.y+=(p.wk.y-p.y)*k;p.vx=p.vy=0}}
  G.next=()=>kickoff(tm);consult('ctx',{tm},1.2)}
function walkStep(p){if(!p.wk||G.time-G.walkT<p.wd)return;const d=Math.hypot(p.wk.x-p.x,p.wk.y-p.y);if(d>.3)steer(p,p.wk.x,p.wk.y,d>10?.85:d>4?.6:.3)}
function kickoff(tm){G.koPass=null;G.spOn=null;if(subHook(()=>kickoff(tm)))return;
  const b=G.ball;
  for(const t of G.teams)for(const p of t.pl){
    const ax=p.role==='GK'?4:Math.min(p.bx*.8,49);let x=t.dir>0?ax:PW-ax,y=p.by;
    if(t!==tm&&p.role!=='GK'){const d=Math.hypot(x-52.5,y-34);if(d<9.6){const k=9.6/(d||1);x=52.5+(x-52.5)*k;y=34+(y-34)*k}}
    Object.assign(p,{x,y,vx:0,vy:0,dvx:0,dvy:0,fx:t.dir,fy:0,stun:0,locked:false,charge:0,hold:0,qs:0,sta:Math.max(p.sta,.85)});
  }
  const st=tm.pl.find(q=>q.num===9)||nearestOut(tm,52.5,34),m=tm.pl.find(q=>q.num===10&&q!==st)||nearestOut(tm,52.5,40,st);G.spType=null;clearPen();for(const t of G.teams)for(const q of t.pl){q.wall=null;q.slide=0}st.x=52.5-tm.dir*.7;st.y=34;m.x=52.5-tm.dir*3;m.y=39;
  Object.assign(b,{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,target:null,shot:false,kicker:null,lastTeam:tm,touch:null,owner:st});
  st.locked=true;st.lockT=0;G.ko=tm;
  for(const t of G.teams)if(t.human){t.ctrl=t===tm?st:nearestOut(t,52.5,34);if(t.duo){t.ctrl2=t===tm&&m!==st?m:nearestOut(t,52.5,34,t.ctrl);if(t.abs&1)[t.ctrl,t.ctrl2]=[t.ctrl2,t.ctrl]}}
  if(G.time<1||G.half===2&&!G.tifo2){G.tifoT=G.time-(G.time<1?0:0);if(G.half===2)G.tifo2=1}
  G.phase='play';banner("Coup d'envoi",G.time<1?`${tm.T.n} · ${wxLabel()}`:tm.T.n,G.time<1?2.4:1.4);whistle();G.cel=null;com(G.time<1?'start':G.half===2&&G.A.score+G.B.score===G.goalsAtHalf&&!G.saidSecond?(G.saidSecond=1,'second'):'kick',{tm});
}
/* écarte o à R mètres du point (x, y) sans jamais le sortir du terrain : dans sa direction s'il y a la place, sinon au plus près en tournant autour du point.
   Joueur exactement sur le point : il part vers le centre du terrain. Point sur le terrain ou sur une ligne : une position intérieure existe toujours */
function ecart(o,x,y,R){const m=.3,dx=o.x-x,dy=o.y-y,a=Math.hypot(dx,dy)>1e-3?Math.atan2(dy,dx):Math.atan2(34-y,52.5-x);
  for(let k=0;k<=36;k++)for(const s of k?[1,-1]:[1]){const t=a+s*k*Math.PI/36,X=x+Math.cos(t)*R,Y=y+Math.sin(t)*R;if(X>=m&&X<=PW-m&&Y>=m&&Y<=PH-m){o.x=X;o.y=Y;return}}}
/* six mètres : l'adversaire sort de la surface de tm par l'avant */
function horsSurface(tm,o){const l=tm.dir>0?16.8:PW-16.8;if(inBox(tm,o.x,o.y)&&(tm.dir>0?o.x<l:o.x>l)){o.x=l;o.vx=0}}
function setPiece(tm,type,x,y){if(type!=='pen'&&subHook(()=>setPiece(tm,type,x,y)))return;G.injP=null;if(type!=='throw'&&type!=='gk')G.lastSP=G.time;
  const b=G.ball,opp=other(tm);let tk,fx,fy;clearPen();G.koPass=null;b.offs=null;G.spType=type;for(const t of G.teams)for(const q of t.pl){q.wall=null;q.slide=0;q.stun=0}
  const gx=tm.dir>0?PW:0;
  if(type==='gk'){tk=tm.gk;x=tm.dir>0?5.5:PW-5.5;y=34;fx=tm.dir;fy=0}
  else if(type==='pen'){x=tm.dir>0?PW-11:11;y=34;tk=tm.pl.filter(q=>q.role!=='GK').sort((a,c)=>(c.num===9)-(a.num===9))[0];fx=tm.dir;fy=0;G.pen={team:tm}}
  else{tk=type==='throw'&&G.thrW&&G.thrW.p.team===tm&&!G.thrW.p.off?G.thrW.p:nearestOut(tm,x,y);G.thrW=null;
    if(type==='throw'){fx=tm.dir*.5;fy=y<1?1:-1}else if(type==='corner'){fx=(tm.dir>0?PW-11:11)-x;fy=34-y}
    else if(Math.hypot(gx-x,34-y)<38){fx=gx-x;fy=34-y}else{fx=tm.dir;fy=0}
    const m=Math.hypot(fx,fy);fx/=m;fy/=m}
  Object.assign(tk,{x:x-fx*.7,y:y-fy*.7,vx:0,vy:0,fx,fy,locked:true,lockT:0,hold:0});
  Object.assign(b,{x,y,z:0,vx:0,vy:0,vz:0,owner:tk,target:null,shot:false,lastTeam:tm,touch:tk});
  G.spOn={tm,type,x,y,tk};if(type==='corner')for(const t of G.teams)for(const q of t.pl){if(q===tk||q.role==='GK'||q.off)continue;const h=homePos(q),r=3+rnd()*6,a=rnd()*6.283;q.x=clamp(h[0]-tm.dir*Math.abs(Math.cos(a))*r,1,PW-1);q.y=clamp(h[1]+Math.sin(a)*r,2,PH-2);q.vx=q.vy=0}
  const Rr=type==='throw'?2.2:9.15;
  for(const t of G.teams)for(const o of t.pl)if(o!==tk){o.x=clamp(o.x,.3,PW-.3);o.y=clamp(o.y,.3,PH-.3)} // déjà sorti du terrain au coup de sifflet : ramené au bord
  for(const o of opp.pl){if(type==='gk'){horsSurface(tm,o);continue}
    if(Math.hypot(o.x-x,o.y-y)<Rr){if(o.role==='GK'&&type!=='throw'){o.x=opp.dir>0?.3:PW-.3;o.y=clamp(o.y,GY0,GY1)}else ecart(o,x,y,Rr)}} // gardien trop près d'un coup franc : sur sa ligne, entre les poteaux
  if(type==='pen'){for(const t of G.teams)for(const q of t.pl){if(q===tk||q===opp.gk)continue;if(inBox(opp,q.x,q.y)||Math.hypot(q.x-x,q.y-y)<9.5){const ax=18+rnd()*4;q.x=tm.dir>0?PW-ax:ax;q.y=clamp(q.y,14,54)}}
    Object.assign(opp.gk,{x:tm.dir>0?PW-.3:.3,y:34,vx:0,vy:0});for(const t of G.teams)crowdMood(t,1,1)}
  if(type==='free'&&Math.hypot(gx-x,34-y)<32){const wx=x+fx*9.15,wy=y+fy*9.15,n=Math.hypot(gx-x,34-y)<22?4:3;
    const ws=opp.pl.filter(q=>q.role!=='GK').sort((a,c)=>Math.hypot(a.x-wx,a.y-wy)-Math.hypot(c.x-wx,c.y-wy)).slice(0,n);
    ws.forEach((q,i)=>{const o=(i-(n-1)/2)*.75;q.wall={x:wx-fy*o,y:wy+fx*o};q.x=q.wall.x;q.y=q.wall.y;q.vx=q.vy=0})}
  if(tm.human&&tk.role!=='GK')donne(tm,tk);
  G.fkA=type==='free'&&isCtrl(tk)&&Math.hypot(gx-x,34-y)<36?{tm,y:(y>34?-1:1)*2.3,c:0}:null;
  if(opp.human)switchCtrl(opp,false);
  G.phase='play';
}
function dead(type,tm,x,y){if(G.adv){advBack();return}clearPen();G.ball.offs=null;if(type==='corner')com('corner',{tm});else if(type==='gk'&&G.time-G.lastShot<3){com(G.hiMiss?'high':'wide');ooh();crowdMood(other(tm),2)}penRate();G.phase='dead';G.phaseT=.9;G.thrW=null;if(type==='throw'){const tk=nearestOut(tm,x,y);if(tk){const sy=y<1?-.7:PH+.7,d=Math.hypot(tk.x-x,tk.y-sy);G.thrW={p:tk,x,y:sy};G.phaseT=clamp(.6+d/6.5,.9,2.6);for(const q of tm.pl){if(q===tk||q.role==='GK')continue;q.thrT=null}const mates=tm.pl.filter(q=>q!==tk&&q.role!=='GK').sort((a,c)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(c.x-x,c.y-y)).slice(0,3),inw=y<1?1:-1;mates.forEach((q,i)=>{const along=[tm.dir*(7+rnd()*4),-tm.dir*(5+rnd()*3),tm.dir*(15+rnd()*5)][i],dep=[3+rnd()*3,6+rnd()*4,8+rnd()*6][i];q.thrT={x:clamp(x+along,2,PW-2),y:clamp(y+inw*dep,2,PH-2),u:G.time+G.phaseT+3.5}})}}G.next=(type==='throw'||type==='gk')&&timeUp()?endPeriod:()=>setPiece(tm,type,x,y);banner({throw:'Touche',corner:'Corner',gk:'Six mètres'}[type],tm.T.n,1.2);if(type!=='throw')whistle(1,.18)}
function crowdMood(tm,m,force){if(!G||!G.cm||!tm)return;const c=G.cm[tm===G.A?'A':'B'];if(c.m===m&&!force)return;if(!force&&c.m>=2&&m<2&&G.time-c.t0<2.5)return;c.w=G.time-c.t0;c.pm=c.m;c.m=m;c.t0=G.time;crowdNeutre()}
/* spectateurs neutres : ni pour A ni pour B, ils suivent l'intensité du match. 6 = applaudir un but ou un penalty arrêté, quel que soit le camp */
function crowdNeutre(){const c=G.cm.N,a=G.cm.A.m,b=G.cm.B.m,y=v=>a===v||b===v,m=y(4)||y(3)&&(y(2)||c.m===6)?6:y(2)?2:y(1)||y(3)?1:0;if(c.m===m)return;
  if(c.t0!==G.time){c.w=G.time-c.t0;c.pm=c.m;c.t0=G.time}c.m=m}
/* penalty manqué ou arrêté : déception d'un côté, joie de l'autre */
function penRate(){const a=G.pk;G.pk=null;if(!a)return;crowdMood(a,2,1);crowdMood(other(a),3,1);G.ex=1;if(G.time-(G.lastSave??-9)>.5&&G.phase==='play')ooh()}
/* fin du match : le camp vainqueur fête, l'autre est abattu, les neutres applaudissent. L'image se fige derrière le panneau : la réaction est déjà lancée.
   À appeler après showEnd, qui tire la séance de tirs au but (G.runT) */
function finFoule(){const t=G.runT,d=G.A.score-G.B.score||(t?t[0]-t[1]:0);if(!d)return;const w=d>0?G.A:G.B;crowdMood(w,3,1);crowdMood(other(w),4,1);for(const k in G.cm)G.cm[k].t0-=2}
function crowdTick(){const b=G.ball,o=b.owner,pen=!!(G.pen&&o&&o.locked);
  if(pen)G.pk=G.pen.team;else if(G.pk){if(o&&o.team===G.pk)G.pk=null;else if(o||b.kicker&&b.kicker.team!==G.pk)penRate()}
  for(const tm of G.teams){const c=G.cm[tm===G.A?'A':'B'],el=G.time-c.t0;
  /* arrêt du gardien : son camp applaudit (l'autre est déjà déçu) */
  if(tm.svT!==c.sv){c.sv=tm.svT;if(c.m<2)crowdMood(tm,6,1)}
  if(c.m===6&&el>5||c.m===2&&el>3.8||c.m===5&&el>3.5||c.m===4&&el>8&&G.phase!=='goal'||c.m===3&&el>9&&G.phase!=='goal')crowdMood(tm,0,1);
  const ax=o&&o.team===tm?(tm.dir>0?o.x:PW-o.x):0;if(c.m===0&&ax>74&&G.phase==='play')crowdMood(tm,1);else if(c.m===1&&!pen&&!G.pk&&(ax<60||G.phase!=='play')&&el>1.5)crowdMood(tm,0)}}
function goal(tm){
  if(G.phase!=='play'||G.time-(G.goalT??-9)<2)return;if(G.adv&&tm!==G.adv.att){advBack();return}G.adv=null;
  {const b=G.ball;if(b.ind&&b.touch===b.ind){b.ind=null;b.owner=null;b.vx=b.vy=b.vz=0;banner('But refusé','Coup franc indirect : personne n\'a touché le ballon',2.2);whistle(1,.3);com('wide');dead('gk',other(tm),0,0);return}
  if(b.sv&&b.kicker&&b.kicker!==b.touch)b.touch=b.kicker} // tir seulement effleuré par le gardien : le but reste au tireur
  clearPen();tm.score++;if(G.ref&&(G.ref.role==='var'||G.ref.role==='main'))G.ref.pg=tm;{const t0=G.ball.touch,as=G.ball.ast;if(t0&&t0.team===tm){MS(t0).g++;if(as&&as.team===tm&&as!==t0)MS(as).a++}}(G.goals=G.goals||[]).push({tm:tm===G.A?'A':'B',m:clk(),p:G.ball.touch&&G.ball.touch.team===tm?G.ball.touch.name:null});G.stop+=.4;const tc=G.ball.touch;if(G.run==='car'&&tc&&tc.team===tm&&tm===G.A){(G.sc=G.sc||{})[tc.name]=(G.sc[tc.name]||0)+1}
  const who=tc?(tc.team===tm?`${tc.name} · ${tm.T.n}`:`${tm.T.n} · contre son camp`):tm.T.n;
  G.phase='goal';G.phaseT=5;G.goalT=G.time;G.rpGx=G.ball.x>52.5?PW:0;G.next=()=>startReplay(()=>walkBack(other(tm)));banner('BUT !',who,2.8);cheer(true);{const home=tm===G.A||G.B.human&&tm.human;sbPlay('cheer',home?.95:.5,{pan:tm===G.A?-.2:.3});const gt=G.goalT,fete=()=>G.goalT===gt&&(G.phase==='goal'||G.phase==='replay');apres(2.4,()=>fete()&&sbPlay('joy',home?.65:.3));apres(2.6,()=>fete()&&G.phase==='goal'&&chant('allez'))}horn();G.cel=tm;G.ex=1;G.pk=null;crowdMood(tm,3,1);crowdMood(other(tm),4,1);flares(tm);flashes(40);com(tc&&tc.team!==tm?'og':'goal',{tm,p:tc});
  {const b=G.ball,cp=tc&&tc.team===tm&&tc.role!=='GK'?tc:nearestOut(tm,b.x,b.y),gx=tm.dir>0?PW:0;G.celP=cp;G.celK=celSig(cp);
   const side=cp.y<34?1:-1,toFlag=rnd()<.55;G.celTg=toFlag?{x:gx-tm.dir*1.5,y:cp.y<34?1.5:66.5}:{x:clamp(cp.x-tm.dir*10,10,95),y:cp.y<34?1.2:66.8};
   for(const p of tm.pl)p.celD=.9+rnd()*1.4;for(const p of cp?tm.pl:[])p.cs=0}
}

/* ---------- règles : fautes, cartons, penalties, hors-jeu, tacles glissés ---------- */
function inBox(tm,x,y){const ax=tm.dir>0?x:PW-x;return ax<16.5&&Math.abs(y-34)<20.16}
/* lieu de l'infraction : point de contact, au bord du corps de la victime (0,35 m) côté fautif, et non le centre de la victime ni le ballon.
   Les lignes tracées (12 cm, axe à 16,5 m) font partie de la surface. */
function foulPt(f,v){const d=dist(f,v),k=d?Math.min(.35,d)/d:0;return{x:v.x+(f.x-v.x)*k,y:v.y+(f.y-v.y)*k}}
/* PEPS (un millionième de millimètre) absorbe l'arrondi flottant de PW-x et y-34 : même décision dans les deux camps, surface inchangée */
const PEPS=1e-9;
function foulPen(f,v){const c=foulPt(f,v),ax=f.team.dir>0?c.x:PW-c.x;return ax<=16.56+PEPS&&Math.abs(c.y-34)<=20.22+PEPS}
function updCards(){for(const[tm,id]of[[G.A,'#cA'],[G.B,'#cB']]){$(id).innerHTML='<i class="rc"></i>'.repeat(tm.st.rc)}}
function clearPen(){G.pen=null;G.penDive=null;G.penSel=null}
/* blessures : 1 = légère (le joueur boite), 2 = grave (il reste au sol, arrêt de jeu, changement obligatoire) */
function injure(p,lvl,why){if(!G||!p||p.role==='GK'&&lvl<2||(p.inj||0)>=lvl)return;p.inj=lvl;p.injT=G.time;p.injW=why||'';const tm=p.team;
  p.stun=Math.max(p.stun||0,lvl===2?3.5:1.6);p.anim={n:'fallen',t:G.time,hold:()=>G&&p.stun>.15};
  if(G.ball.owner===p){const b=G.ball;b.owner=null;b.vx=p.fx*2;b.vy=p.fy*2}
  if(lvl===2){tm.subReq=p;if(G.phase==='play')G.injP=p}
  G.skTxt={p,txt:lvl===2?'Blessé, il reste au sol':'Touché, il boite',t:G.time};
  try{setTimeout(()=>{if(G&&tm.pl.includes(p))banner(lvl===2?'Blessure':'Joueur touché',`${p.name} · ${tm.T.n}${lvl===2?' · doit sortir':''}`,2.2)},lvl===2?700:300);
    if(voiceOn&&snd&&!comBusy())apres(.9,()=>say(pick(lvl===2?[`Oh, ${p.name} est au sol, ça a l'air sérieux.`,`${p.name} se tient la jambe, il va falloir sortir.`,`Mauvaise nouvelle pour ${tm.T.n}, ${p.name} est blessé.`]:[`${p.name} accuse le coup, il boite un peu.`,`${p.name} est touché, mais il continue.`]),1))}catch(e){}}
function injTick(dt){const p=G.injP,b=G.ball;if(!p)return;if(!p.team.pl.includes(p)||p.inj!==2){G.injP=null;return}
  if(G.phase==='play'&&G.time-p.injT>1.6&&!(b.owner&&b.owner.locked)){const tm=b.owner?b.owner.team:b.lastTeam||other(p.team),x=clamp(b.x,3,PW-3),y=clamp(b.y,3,PH-3);
    G.injP=null;if(G.adv){advBack();return}whistle(1,.2);G.phase='dead';G.phaseT=3.2;G.thrW=null;clearPen();b.offs=null;Object.assign(b,{owner:null,vx:0,vy:0,vz:0,z:0,shot:false,target:null});
    banner('Arrêt de jeu',`Blessure de ${p.name} · ${p.team.T.n}`,2.6);G.next=()=>setPiece(tm,'ifree',x,y)}
  else if(G.phase!=='play'&&G.phase!=='dead')G.injP=null}
/* occasion de but manifeste (Loi 12) : à moins de 30 m du but, ballon contrôlé ou à portée (2 m), progression vers le but (moins de 60°),
   gardien pas en mesure de prendre le ballon dans les 3 premiers mètres, et aucun défenseur capable de couper la course avant la zone de tir.
   joue : le fautif pouvait jouer le ballon (à 2 m au plus), ce qui réduit la sanction à un jaune dans la surface. */
function dogso(f,v){const b=G.ball,tm=f.team,att=v.team,gx=att.dir>0?PW:0,dx=gx-v.x,dy=34-v.y,dG=Math.hypot(dx,dy)||1,ux=dx/dG,uy=dy/dG,joue=dist(f,b)<=2;
  if(dG>=30||(b.owner&&b.owner!==v&&b.owner.team===att)||dist(v,b)>2)return{ok:false,joue};
  const sp=Math.hypot(v.vx,v.vy),hx=sp>1?v.vx/sp:v.fx,hy=sp>1?v.vy/sp:v.fy;if(hx*ux+hy*uy<.5)return{ok:false,joue};
  const va=Math.max(sp,maxSpd(v)*.95),coupe=(o,S)=>{const vo=maxSpd(o);for(let s=2;s<=S;s+=.5)if(Math.hypot(v.x+ux*s-o.x,v.y+uy*s-o.y)-.8<=vo*s/va)return true;return false};
  for(const o of tm.pl)if(o!==f&&!(o.stun>0)&&coupe(o,o.role==='GK'?3:Math.max(2,dG-11)))return{ok:false,joue};
  return{ok:true,joue}}
/* avantage (Loi 5) : la faute reste en mémoire quelques secondes. L'équipe lésée la solde en gardant le ballon ADVC s ou en tirant ;
   si elle le perd avant (adversaire, sortie, hors-jeu, blessure), le jeu revient au lieu de la faute, sans nouvelle faute ni nouveau carton.
   Le carton jaune compte tout de suite (deuxième jaune) mais se montre au premier arrêt de jeu. */
const ADVW=3,ADVC=1.5;
function advTick(dt){const A=G.adv,b=G.ball,o=b.owner;if(!A)return;if(G.phase!=='play'){G.adv=null;return}
  if(o&&o.team!==A.att){advBack();return}if(o)A.ct+=dt;
  if(A.ct>=ADVC)G.adv=null;
  else if(G.time-A.t>=ADVW){if(o||b.lastTeam===A.att)G.adv=null;else advBack()}}
/* un tir solde l'avantage : à lire avant ballPhys(), car un arrêt dans le même pas efface b.shot */
function advShot(){const A=G.adv,b=G.ball;if(A&&b.shot&&b.kicker&&b.kicker.team===A.att&&b.kt>A.t)G.adv=null}
function advBack(){const A=G.adv,b=G.ball;G.adv=null;if(b.owner){b.owner.hand=false;b.owner.wu=null}Object.assign(b,{owner:null,vx:0,vy:0,vz:0,offs:null,target:null,shot:false});clearPen();G.thrW=null;
  whistle(1,.45);G.phase='dead';G.phaseT=1.5;banner('Faute rappelée',`Pas d'avantage · coup franc pour ${A.att.T.n}`,1.6);com('foul',{tm:A.att,p:A.f,ft:A.f.team});
  G.next=()=>setPiece(A.att,'free',clamp(A.x,.5,PW-.5),clamp(A.y,.5,PH-.5))}
function dueCards(){const L=G.yDue;if(!L||!L.length||!/^(dead|walk|half)$/.test(G.phase)||G.cardShow&&G.time-G.cardShow.t<1.4)return;const f=L.shift();if(!f.team.pl.includes(f))return;
  G.cardShow={c:'#ffd400',t:G.time};banner('Carton jaune',`${f.name} · ${f.team.T.n}`,1.8);G.phaseT=Math.max(G.phaseT,1.4)}
function foul(f,v,sev){
  if(G.phase!=='play')return;
  {const R=G.ref;if(R&&!R.apply){if(R.role==='main'){const dp=dist(f,v),bh=(v.fx*(f.x-v.x)+v.fy*(f.y-v.y))/(dp||1)<-.3;if(refInc(f,v,{type:v.role==='GK'?'gk':f.slide>0||f.slideHit?'slide':'stand',ball:false,behind:bh},true))return}
    else if(R.role==='var'&&!R.fake&&foulPen(f,v)&&rnd()<.35){R.miss.push({type:'pen',t:G.time,tm:v.team,f,v});v.stun=.5;v.anim={n:'fallen',t:G.time};G.skTxt={p:v,txt:'L\'arbitre laisse jouer',t:G.time};return}}}
  const tm=f.team,att=v.team,x=clamp(v.x,.5,PW-.5),y=clamp(v.y,.5,PH-.5);tm.st.fo++;G.adv=null;
  const pen=foulPen(f,v),pt=foulPt(f,v),va=att.dir>0?x:PW-x;
  let card=null;const r=rnd(),D=dogso(f,v);
  if(sev>=1&&D.ok&&rnd()<.5)card=pen&&D.joue?'yellow':'red';else if(sev>=2&&r<.12)card='red';else if(r<[.04,.25,.5][sev])card='yellow';
  if(G.ref&&G.ref.apply)card=G.ref.apply.card;if(card==='yellow'){f.yc=(f.yc||0)+1;tm.st.yc++;if(f.yc>=2)card='red'}
  G.stop+=card?.45:.2;if(sev>=2&&rnd()<.22)injure(v,rnd()<.4?2:1,'faute');else if(sev>=1&&rnd()<.04)injure(v,1,'faute')
  {const b0=G.ball;if(!(G.ref&&(G.ref.apply||G.ref.role==='main'))&&!pen&&card!=='red'&&va>58&&sev<2&&!(b0.owner&&b0.owner.team===tm)&&rnd()<.65&&att.pl.some(q=>q!==v&&dist(q,v)<16)){
    v.stun=0;for(const q of[f,v])q.slide=0;G.advT=G.time;G.adv={f,att,t:G.time,x:pt.x,y:pt.y,ct:0};whistle(1,.08);if(card){(G.yDue=G.yDue||[]).push(f);banner('Avantage',`Carton jaune à suivre pour ${f.name} · ${tm.T.n}`,1.8)}else banner('Avantage',`Pour ${att.T.n}`,1.3);com('adv',{tm:att,p:f});return}}
  const b=G.ball;b.owner=null;b.vx=b.vy=b.vz=0;b.offs=null;clearPen();
  for(const p of [f,v])p.slide=0;
  whistle(1,.45);G.ex=Math.max(G.ex,.55);if(pen){crowdMood(att,3,1);crowdMood(tm,5,1)}else crowdMood(att,5);if(tm===G.B||card)boo();
  G.phase='dead';G.phaseT=card?2.6:1.5;
  G.cardShow=card?{c:card==='yellow'?'#ffd400':'#e0161b',t:G.time}:null;
  banner(pen?'Penalty !':card==='yellow'?'Carton jaune':card?'Carton rouge':'Faute',card?`${f.name} · ${tm.T.n}${f.yc>=2?' (2e jaune)':''}`:pen?`Pour ${att.T.n}`:`Coup franc pour ${att.T.n}`,card?2.4:1.4);
  com(card==='red'?'red':pen?'pen':card?'yellow':'foul',{tm:att,p:f,ft:tm});
  v.anim={n:'fallen',t:G.time,hold:()=>G.phase==='dead'};
  G.next=()=>{if(card==='red'&&sendOff(f))return;setPiece(att,pen?'pen':'free',clamp(pt.x,.5,PW-.5),clamp(pt.y,.5,PH-.5))};refReact(tm,card==='red'||pen?3:card?2:1);
  if(pen&&G.ref&&G.ref.role==='var'){const nx=G.next,tr=G.ref.fake?'cancel':'confirm',t0=G.time;G.next=()=>refVarPen(tr,t0,att,tm,x,y,nx,card,f)}
}
/* exclusion : le joueur quitte l'effectif une seule fois. Gardien exclu : un joueur de champ sort pour le gardien remplaçant, ou met les gants
   s'il n'y a plus de changement. Moins de sept joueurs (Loi 3) : match arrêté ; rend true quand il n'y a plus de reprise à jouer. */
const PLMIN=7;
function sendOff(p){const tm=p.team;if(!tm.pl.includes(p))return G.phase==='end';tm.pl=tm.pl.filter(q=>q!==p);tm.st.rc++;if(p.m3)p.m3.g.visible=false;if(G.ball.owner===p)G.ball.owner=null;if(tm.subReq===p)tm.subReq=null;if(tm.ctrl2===p)tm.ctrl2=null;if(tm.ctrl===p){tm.ctrl=null;switchCtrl(tm,false)}updCards();
  if(tm.pl.length<PLMIN){abandon(tm);return true}if(p===tm.gk)newGK(tm,p);return false}
function newGK(tm,old){const L=tm.pl.filter(q=>q!==G.meP),c=(tm.subReq&&L.includes(tm.subReq)&&tm.subReq)||L.sort((a,b)=>b.bx-a.bx)[0],nm=c.name,on=c.num,sub=tm.subs<5&&tm.bench.length>0; // l'attaquant le plus avancé
  Object.assign(c,{role:'GK',bx:old.bx,by:old.by,x:tm.dir>0?1:PW-1,y:34,vx:0,vy:0,fx:tm.dir,fy:0,wall:null,hand:false,stun:0,slide:0,skill:null,thrT:null,wgo:null});tm.gk=c;tm.pl=[c,...tm.pl.filter(q=>q!==c)];
  if(sub){const r=subApply(tm,c);banner('Remplacement',`${nm} sort, le gardien ${c.name} entre · ${tm.T.n} (${tm.subs}/5)`,2.2);try{tkSub(tm,nm,on,c.name,r.num)}catch(_){}}
  else{if(R3.ok&&R3.rebuild)R3.rebuild(c);banner('Gardien exclu',`${nm} met les gants · ${tm.T.n}`,2.2)}
  if(tm.ctrl2===c)tm.ctrl2=null;if(tm.ctrl===c){tm.ctrl=null;switchCtrl(tm,false)}}
/* match arrêté : défaite sur tapis vert 3-0, sauf écart déjà supérieur en faveur de l'adversaire */
function abandon(tm){const o=other(tm),b=G.ball;if(o.score-tm.score<3){o.score=3;tm.score=0}G.forf=tm;b.owner=null;b.vx=b.vy=b.vz=0;clearPen();G.next=null;G.phase='end';whistle(3,.35);com('end');showEnd();finFoule()}
function offsideSet(p){const tm=p.team,opp=other(tm),d=tm.dir,b=G.ball,xs=opp.pl.map(o=>d>0?o.x:PW-o.x).sort((a,c)=>c-a),line=xs.length>1?xs[1]:0,bA=d>0?b.x:PW-b.x;
  return tm.pl.filter(m=>{if(m===p)return false;const a=d>0?m.x:PW-m.x;return a>52.5&&a>bA+.3&&a>line+.3})}
function offside(p){{const R=G.ref;if(R&&!R.apply){if(R.role==='line'&&R.kk&&refAskOff(p,true))return;if((R.role==='var'&&rnd()<.45||R.role==='main'&&rnd()<.3)&&R.kk){const m=R.kk.mg.get(p);if(m!=null&&m<1.6){R.miss.push({type:'off',t:R.kk.t,tm:p.team,p,mg:m,line:R.kk.line,x:p.x,y:p.y});R.kk=null;G.ball.offs=null;return'go'}}}}
  if(G.adv&&G.adv.att===p.team){advBack();return}
  const b=G.ball,tm=other(p.team);{const o=tm,d=p.team.dir,xs=o.pl.map(q=>d>0?q.x:PW-q.x).sort((a,c)=>c-a),ax=xs.length>1?xs[1]:0;G.offL={x:d>0?ax:PW-ax,px:p.x,py:p.y,t:G.time}}b.owner=null;b.vx=b.vy=b.vz=0;b.offs=null;clearPen();G.flagT=G.time;whistle(1,.3);
  refReact(p.team,1);G.phase='dead';G.phaseT=1.5;banner('Hors-jeu',`${p.name} · ${p.team.T.n}`,1.4);com('off',{tm:p.team,p});G.next=()=>setPiece(tm,'ifree',clamp(p.x,1,PW-1),clamp(p.y,1,PH-1))}
function startSlide(p,dx,dy){
  if(G.koPass||p.slide>0||p.stun>0||p.cool>0||p.role==='GK')return;const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;
  const v=Math.max(Math.hypot(p.vx,p.vy)+1.5,7.5);p.slide=.6;p.slideHit=false;p.anim={n:'tackle',t:G.time};p.vx=dx*v;p.vy=dy*v;p.fx=dx;p.fy=dy;p.cool=1.4;p.charge=0;sfxKick(.25);
  if(rnd()<.3)com('slide',{tm:p.team,p});
}
function slideStep(p,dt){
  p.slide-=dt;const f=Math.exp(-2.4*dt);p.vx*=f;p.vy*=f;p.x=clamp(p.x+p.vx*dt,-3,PW+3);p.y=clamp(p.y+p.vy*dt,-3,PH+3);/* bloqué à 3 m hors du terrain : on annule la vitesse vers l'extérieur, sinon il court sur place */if((p.x<=-3&&p.vx<0)||(p.x>=PW+3&&p.vx>0))p.vx=0;if((p.y<=-3&&p.vy<0)||(p.y>=PH+3&&p.vy>0))p.vy=0;
  if(p.slide<=0){p.slide=0;p.stun=.45;return}
  if(p.slideHit||G.phase!=='play')return;
  const b=G.ball,c=b.owner,k=b.kicker;
  // tacle en retard : le ballon est parti depuis moins d'1 s, hors de portée, et la glissade percute celui qui l'a joué (0,6 m entre les corps : les jambes
  // se touchent vraiment, voir test_tacle_tardif.js). Mêmes probabilités que le contact sans ballon sur un porteur, plus bas.
  if(k&&k!==c&&k.team!==p.team&&k.role!=='GK'&&!k.locked&&G.time-b.kt<1&&dist(p,b)>=1&&dist(p,k)<.6){const d=dist(p,k),behind=(k.fx*(p.x-k.x)+k.fy*(p.y-k.y))/(d||1)<-.3;p.slideHit=true;if(rnd()<(behind?.6:.3))foul(p,k,behind?2:1);return}
  if(c&&c.team!==p.team&&!c.locked&&c.role!=='GK'){
    const db=dist(p,b),dp=dist(p,c),behind=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(dp||1)<-.3;
    if(db<1){p.slideHit=true;let ch=.55+(p.team.T.s[2]-c.team.T.s[1])*.02;if(!p.team.human)ch+=[-.12,0,.06][G.diff];
      if(rnd()<clamp(ch,.2,.85)){Object.assign(b,{owner:null,vx:p.vx*.9+(rnd()-.5)*3,vy:p.vy*.9+(rnd()-.5)*3,vz:0,z:0,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:null,offs:null});c.stun=.8;MS(p).tk++;c.anim={n:'fallen',t:G.time};p.anim={n:'tackleS',t:G.time};sfxKick(.6);
        if(G.ref&&G.ref.role==='main'&&refInc(p,c,{type:'slide',ball:true,behind})){}else if(rnd()<(behind?.4:.02))foul(p,c,behind?2:1);else if(rnd()<.4)com('tackle',{tm:p.team,p})}
      else if(rnd()<(behind?.55:.12))foul(p,c,behind?2:1)}
    else if(dp<.95){p.slideHit=true;if(rnd()<(behind?.6:.3))foul(p,c,behind?2:1)}
  }else if(!c&&b.z<.8&&dist(p,b)<1){p.slideHit=true;Object.assign(b,{vx:p.vx*1.2,vy:p.vy*1.2,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:null,offs:null,shot:false});sfxKick(.5)}
}
const MS=p=>p.ms||(p.ms={g:0,a:0,sh:0,pa:0,tk:0});
/* célébration « signature » : chaque joueur a la sienne (tirée de son nom), parfois une autre */
const CELS=['avion','genoux','poing','ciel','salut','chut','oreille','coeur','bras','saut','calme','tourne','pointe'],CELPOSE={salut:1,chut:1,oreille:1,coeur:1,bras:1,calme:1,pointe:1,saut:1};
function celSig(p){if(!p)return pick(CELS);let h=7;for(const c of (p.name||'x'))h=(h*31+c.charCodeAt(0))%9973;const sig=CELS[h%CELS.length];let k=rnd()<.35?sig:pick(CELS);for(let i=0;i<5&&k===G.celLastK;i++)k=pick(CELS);G.celLastK=k;return k}
function celStep(p,tm,dt){const cp=G.celP;if(!cp)return;const since=G.time-G.goalT;
  if(tm===G.cel){if(p.role==='GK'){return}
    if(p===cp){const T=G.celTg,d=Math.hypot(T.x-p.x,T.y-p.y);if(G.celK==='genoux'&&d<7&&!p.cs){p.cs=1}if(p.cs){p.dvx=p.dvy=0;if(CELPOSE[G.celK]){const k=Math.min(1,dt*3);p.fx+=(0-p.fx)*k;p.fy+=(1-p.fy)*k;const n=Math.hypot(p.fx,p.fy)||1;p.fx/=n;p.fy/=n}return}if(d>1.2)steer(p,T.x,T.y,d>6?1.3:.7);else p.cs=2;return}
    if(since<p.celD)return;const a=p.i*1.9,r=1.35+(p.i%3)*.45,tx=cp.x+Math.cos(a)*r,ty=cp.y+Math.sin(a)*r;if(Math.hypot(tx-p.x,ty-p.y)>.6)steer(p,tx,ty,Math.hypot(tx-p.x,ty-p.y)>8?1.25:.8)}
  else{if(since<.8||p.role==='GK')return;const hx=tm.dir>0?Math.min(p.x,48):Math.max(p.x,57);steer(p,hx,p.y,.32)}}
function step(dt,first){
  G.time+=dt;const b=G.ball;if(G.rb&&(G.phase==='play'||G.phase==='goal'&&G.time-G.goalT<1.2))refRec();if(G.ref){refStep();if(G.ref.q)return}
  if(G.phase!=='play'){G.live=0;G.adv=null;dueCards();G.phaseT-=dt;if(G.phase==='sub')subStep(dt);coachTick(dt);if(G.prot&&G.time>G.prot.until){for(const q of G.prot.S)q.protA=0;G.prot=null}for(const tm of G.teams)for(const p of tm.pl){p.dvx=p.dvy=0;if(G.prot&&G.prot.S.has(p)&&G.phase==='dead')protStep(p);else if(G.phase==='goal')celStep(p,tm,dt);else if(G.phase==='walk')walkStep(p);else if(G.phase==='sub')subPl(p);else if(G.phase==='dead'&&G.thrW){if(p===G.thrW.p)steer(p,G.thrW.x,G.thrW.y,Math.hypot(p.x-G.thrW.x,p.y-G.thrW.y)>4?1.05:.5);else if(p.thrT)steer(p,p.thrT.x,p.thrT.y,.7)}movePl(p,dt)}ballPhys(dt,false);
    if(G.phase==='walk'&&G.time-G.walkT>1.5&&G.phaseT>.5&&G.teams.every(t=>t.pl.every(p=>!p.wk||Math.hypot(p.wk.x-p.x,p.wk.y-p.y)<3)))G.phaseT=.5;
    if(G.phase==='walk'&&first&&G.time-G.walkT>1&&G.ctl.some(([,m])=>edge(m.pass)||edge(m.shoot)))G.phaseT=Math.min(G.phaseT,.15);
    if(G.phase==='sub'&&first&&G.subS){const pp=padPressed();if(pp&&!G.subPb)G.subSkip=1;G.subPb=pp}
    if(G.phase==='sub'&&first&&G.subS&&G.time-G.subS.t0>1&&(G.subSkip||G.ctl.some(([,m])=>edge(m.pass)||edge(m.shoot)))){G.subSkip=0;for(const e of G.subS.L){if(e.st<2){const r=subApply(e.tm,e.c);e.c.x=e.ex;e.c.y=1;e.st=3}}G.phaseT=Math.min(G.phaseT,.1)}
    if(G.phase==='goal'&&first&&G.time-G.goalT>2.2&&G.ctl.some(([,m])=>edge(m.pass)||edge(m.shoot)))G.phaseT=Math.min(G.phaseT,.15);
    if(G.phaseT<=0&&G.next){const f=G.next;G.next=null;f()}return}
  G.t+=dt;G.live=(G.live||0)+dt;injTick(dt);if(G.ko&&!(b.owner&&b.owner.locked))G.ko=null;if(G.koPass&&G.time-G.koT>4)G.koPass=null;
  if(G.spOn&&!(b.owner&&b.owner.locked))G.spOn=null;
  /* remise en jeu : pas tant qu'un joueur est encore dans un but ; les joueurs dans le but en sortent (4 m/s), le tireur attend (4 s max par reprise, comptées dès la première attente : S.w vit avec G.spOn, recréé par setPiece()) */
  if(G.spOn&&b.owner&&b.owner.locked){const tk=b.owner;let wait=false;
    for(const t of G.teams)for(const q of t.pl){if(q===tk||q.off)continue;if(Math.abs(q.y-PH/2)<GW/2+1&&(q.x<-.3||q.x>PW+.3)){wait=true;q.x+=(q.x<0?1:-1)*4*dt;q.vx=0}}
    const S=G.spOn;if(wait||S.w)S.w=(S.w||0)+dt;if(wait&&S.w<4){tk.lockT=Math.min(tk.lockT,0);tk.spHold=true}else tk.spHold=false}
  if(G.spOn){const S=G.spOn,opp=other(S.tm);for(const o of opp.pl){if(o.role==='GK'&&S.type!=='gk')continue;
    if(S.type==='gk'){horsSurface(S.tm,o);continue}
    const R0=S.type==='throw'?2:S.type==='pen'?0:9.15;if(!R0||Math.hypot(o.x-S.x,o.y-S.y)>=R0-.01)continue;ecart(o,S.x,S.y,R0);o.vx*=.3;o.vy*=.3}}
  {const go=b.owner;if(go&&go.role==='GK'&&go.hand)for(const o of other(go.team).pl)if(Math.hypot(o.x-go.x,o.y-go.y)<4){ecart(o,go.x,go.y,4);o.vx*=.3;o.vy*=.3}}
  const KT=G.ko||G.koPass;if(KT)for(const t of G.teams)for(const p of t.pl){if(p.role==='GK'||p===b.owner)continue;const lim=t.dir>0?52.2:52.8;if(G.ko&&(t.dir>0?p.x>lim:p.x<lim)){p.x=lim;if(p.vx*t.dir>0)p.vx=0}
    if(t!==KT){const dx=p.x-52.5,dy=p.y-34,d=Math.hypot(dx,dy);if(d<9.15){const k=9.15/(d||1);p.x=52.5+(dx||-t.dir*.01)*k;p.y=34+dy*k;p.vx*=.3;p.vy*=.3}}}
if(b.owner)b.owner.team.st.po+=dt;
  if(G.half===1&&G.t>=G.dur/2&&G.add1==null)G.add1=addT();
  if(timeUp()){if(canEnd()){endPeriod();return}if(!G.waitSaid){G.waitSaid=1;say(pick([`Le temps est écoulé, mais l'arbitre laisse aller l'action jusqu'au bout.`,`On joue les dernières secondes, l'arbitre attend la fin de l'action.`,`L'arbitre a le sifflet à la bouche, mais il laisse jouer.`]),1,1)}}
  if(G.half===2&&G.t>=G.dur&&G.add2==null)G.add2=addT();else if(G.half>2&&G.t>=finP()&&addP()==null)G['add'+G.half]=addT();

  crowdTick();G.ex*=Math.exp(-dt*.35);if(Math.min(b.x,PW-b.x)<22&&Math.abs(b.y-34)<25)G.ex=Math.max(G.ex,.4);
  attackSwell(dt);
  G.chantT-=dt;if(G.chantT<=0){G.chantT=10+rnd()*7;const r=rnd();if(r<.16)G.wave=-14;else if(r<.7)chant();else if(r<.85)drums();else if(G.ex<.4)claps()}
  if(first){G.shT=(G.shT||3)-dt;if(G.shT<=0){G.shT=.6+rnd()*(2.6-G.ex*1.8);shout()}}
  if(first&&b.owner&&G.time-G.lastCom>9){const o=b.owner,ax=o.team.dir>0?o.x:PW-o.x;com(ax>72?'box':'idle',{tm:o.team,p:o})}
  if((G.tacT=(G.tacT||0)-dt)<=0){G.tacT=2;for(const tm of G.teams)aiTac(tm)}
  const tp=PERF.on?performance.now():0;think();
  for(const tm of G.teams)for(const p of tm.pl)if(!isCtrl(p))aiPlayer(p,dt);if(PERF.on)PERF.add('ia',tp);
  for(const[tm,map,,s=0]of G.ctl)if(!(tm.abs&(s+1)))poste(tm,map,dt,first,s);
  autoSteal(dt);
  for(const tm of G.teams)for(const p of tm.pl)movePl(p,dt);
  advShot();ballPhys(dt,true);advShot();
  advTick(dt);
}
function loop(ts){
  if(!G)return;if(G.lastTs===ts)return;G.lastTs=ts;const p0=PERF.on?performance.now():0,ms=ts-G.last;/* la 1re image peut être datée d'avant la fin du chargement : jamais de temps négatif, il projetait la caméra hors du stade */let dt=clamp(ms/1000,0,.1),pas=0;G.last=ts;pollPads();
  if(G.ref)refTick(dt);
  if(G.rpS)replayTick(dt);if(G.lu)luTick();
  const joue=!G.paused&&G.phase!=='end'&&!(G.ref&&G.ref.q)&&!G.rpS&&!G.lu;if(joue){G.acc+=dt;let first=true;const h=1/120,tp=PERF.on?performance.now():0;while(G.acc>=h){step(h,first);first=false;pas++;G.acc-=h;if(!G||G.phase==='end')break}if(PERF.on)PERF.add('sim',tp)}
  /* écran à plus de 120 Hz : une image sans aucun pas garde les appuis pour l'image suivante, sinon le moteur ne les verrait jamais */
  if(pas||!joue){for(const k in E)delete E[k];for(const k in U)delete U[k];for(const k in BREF)delete BREF[k]}
  /* résolution adaptative : décidée avant le dessin, jamais sur l'image figée de fin de match */
  if(G&&G.phase!=='end'){if(R3.ok&&R3.setPR&&dt>0){let q=G.perf;if(!q){q=G.perf={a:16,t:0,pr:prCap()};R3.setPR(q.pr)}q.a+=(Math.min(dt,.1)*1000-q.a)*.05;q.t+=dt;if(q.t>2){q.t=0;const mx=prCap();if(R3.tv){/* profil Télé : 30 images/s visées, 720 lignes au départ, 630 puis 540 au plus bas ; une seule remontée pour ne pas osciller */const e=q.a>36?-1:q.a<24&&!q.up?1:0,v=clamp(q.pr+e*mx*.125,mx*.75,mx);if(Math.abs(v-q.pr)>.001){if(e>0&&v>=mx-.001)q.up=1;q.pr=v;R3.setPR(v)}}else if(q.a>19.5&&q.pr>.75){q.pr=Math.max(.75,q.pr-.25);q.dn=(q.dn||0)+1;R3.setPR(q.pr)}else if(q.a>26&&q.pr<=.76&&cfg.gfx!=='eco'&&cfg.gfxA!=='eco'&&G.phase==='play'){q.slow=(q.slow||0)+1;if(q.slow>=2){cfg.gfxA='eco';save();if(R3.sun)R3.sun.castShadow=false;try{ticker('Graphismes','Mode économie activé : le jeu était trop lent sur cet écran',4)}catch(e){}}}else if(q.pr>mx+.01){q.pr=mx;R3.setPR(q.pr)}else if(q.a<12.5&&q.pr<mx-.01&&!q.dn){q.pr=Math.min(mx,q.pr+.25);R3.setPR(q.pr)}}}}
  if(G){sonTick(dt);crowdUpd();{const sd=G.rpS?dt*G.rpS.segs[G.rpS.k].sp:G.ref&&G.ref.q&&G.ref.q.rp?dt*(G.ref.q.slow||.45):dt;if(sd!==dt&&!G.paused)G.time+=sd;/* fin de match : on fige la 3D (2 dernières images) derrière le panneau, sinon le GPU saturé (post-traitement, pluie) retarde l'affichage du panneau */if(G.phase!=='end'||(G.endFr=(G.endFr||0)+1)<3||R3.attente)draw(sd)}if(PERF.on)PERF.fin(ms,dt,p0,pas);setRaf(requestAnimationFrame(loop))}
}
if(cfg.snd===false)setSnd(false);if(cfg.voice===false)setVoiceOn(false);if(cfg.vox!==false||cfg.voxV!==4){cfg.vox=false;cfg.voxV=4;try{save()}catch(e){}}try{loadMX()}catch(e){}try{loadHM()}catch(e){}
homeRub();rubRender();

try{logoIcon();document.fonts&&document.fonts.ready.then(logoIcon)}catch(e){}
showHome();introStart();
export const FC_API={get G(){return G},startGame,cfg};

export { startGame, toMenu, maxSpd, nearestOut, switchCtrl, subCand, subApply, autoSub, subHook, subStep, subPl, timeUp, canEnd, endPeriod, addT, clkS, clk, wxLabel, koSpot, walkBack, walkStep, kickoff, setPiece, dead, crowdMood, crowdTick, goal, inBox, foulPt, foulPen, updCards, clearPen, injure, injTick, dogso, foul, sendOff, abandon, offsideSet, offside, startSlide, slideStep, MS, CELS, CELPOSE, celSig, celStep, step, loop };
