/* Entrées : clavier, manettes (Gamepad API), tactile, contrôle du joueur humain, remappage des touches. */
import { hooks, provideHooks } from '../core/state.js';
import { $, clamp, dist, rnd } from '../core/utils.js';
import { GAMEKEYS, KACT, KB, KDEF, PBN, PDEF, PH, PW, mkMap } from '../config/constants.js';
import { BREF, E, G, K, U, any, appui, bref, cfg, edge, oublie, other, padSeen, rel, relache, save, setPadSeen } from '../core/state.js';
import { pool } from '../data/teams.js';
import { intercept, kick, passTo, powPass, shoot } from '../physics/ball.js';
import { sprM, steer, tackle } from '../physics/movement.js';
import { gkDernier, gkHuman } from '../ai/goalkeeper.js';
import { cycleTac, passType, pickPass, skill, skillStep, spGo, spRun, thruCand } from '../ai/tactical.js';
import { R3 } from '../rendering/scene.js';
import { FIELDS, isField, pickClose, pickField, pickOpen } from './padFields.js';
import { GP, PADPREV, banner, padNavT, padUIprev, setPadNavT, setPadUIprev, togglePause } from './hud.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get annuleTous() { return annuleTous; },
  get annuleTouche() { return annuleTouche; },
  get PADN() { return PADN; },
  get TJ() { return TJ; },
  get TOUCH() { return TOUCH; },
  get TVUA() { return TVUA; }
});

/* plan : quel appareil pour chaque joueur, selon ce qui est branché et le choix (cfg.inA / cfg.inB) */
function ctlPlan(pv=cfg.mode!=='cpu'){const np=Math.min(2,padList().length),want=s=>{const v=cfg['in'+s.toUpperCase()];return v?v==='pad':np>0&&(s==='a'||np>1)};
  const R={a:{dev:'kb'},b:pv?{dev:'kb'}:null,np};let nx=0;
  for(const sd of pv?['a','b']:['a']){if(np>nx&&(want(sd)||!KBOK)){R[sd]={dev:'pad',pad:nx++}}}
  if(pv&&R.a.dev==='kb'&&R.b.dev==='kb'){R.a.keys='L';R.b.keys='R'}else{if(R.a.dev==='kb')R.a.keys='A';if(R.b&&R.b.dev==='kb')R.b.keys='A'}
  return R}
/* pj (match de compétition à deux joueurs) : chacun garde son appareil toute la compétition, même quand l'autre est spectateur.
   ctl : [équipe, commandes, joueur 1 ou 2, rang dans l'équipe (1 : partenaire)] ; ix : manettes réservées à une place, par numéro physique (pollPads) */
function ctlMaps(A,B,pj){const P=pj?ctlPlan(true):ctlPlan(),used=[P.a,P.b].filter(r=>r&&r.dev==='pad').map(r=>r.pad),free=[0,1].filter(i=>!used.includes(i)),ctl=[],pt={},L=padList(),ix={};for(const i of used)if(L[i])ix[i]=L[i].index;
  /* un joueur au clavier reçoit aussi une manette libre (même branchée ou détectée après le coup d'envoi) */
  for(const[sd,j]of[['a',1],['b',2]]){const r=P[sd];if(!r)continue;const tm=pj?(pj.A.includes(j)?A:pj.B.includes(j)?B:null):j===1?A:B,tc=TOUCH&&(j===1||!!pj&&!pj.A.includes(1)&&!pj.B.includes(1)),
      m=r.dev==='pad'?mkMap(null,r.pad,tc):mkMap(r.keys,free.length?free.shift():null,tc);if(!tm)continue;ctl.push([tm,m,j,ctl.some(e=>e[0]===tm)?1:0]);if(m.pad!=null)pt[m.pad]=tm}
  return{ctl,pt,ix}}
const TOUCH=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;if(TOUCH)document.documentElement.classList.add('touch');
const TVUA=/smart-?tv|tizen|web0s|webos|netcast|bravia|hbbtv|viera|aquos|philipstv|crkey|googletv|android tv|aft[a-z]|vidaa|roku/i.test(navigator.userAgent);
const KBOK=!TOUCH||matchMedia('(hover:hover)').matches;
const TJ={on:false,x:0,y:0,id:null,ox:0,oy:0};
const MAC=/Mac/i.test(navigator.platform||navigator.userAgent)&&!TOUCH;
let KLM=null;const AZ={KeyW:'Z',KeyA:'Q',KeyQ:'A',KeyZ:'W',KeySemicolon:'M'};
const AZERTY0=/^fr/i.test(navigator.language||'')&&!/^fr-CH/i.test(navigator.language||'');
function KL(c){if(KLM&&KLM.get(c))return KLM.get(c).toUpperCase();return(AZERTY0&&AZ[c])||c.replace('Key','')}
try{navigator.keyboard&&navigator.keyboard.getLayoutMap&&navigator.keyboard.getLayoutMap().then(m=>{KLM=m}).catch(()=>{})}catch(e){}
function PADN(){try{return[...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean).length}catch(e){return 0}}
addEventListener('keydown',e=>{if(!G)return;const ovOn=!$('#ov').classList.contains('hidden');if(ovOn){const c=e.code,D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyQ:[-1,0],KeyZ:[0,-1]}[c];
    if(D){e.preventDefault();padMove(D[0],D[1]);return}if(c==='Enter'||c==='Space'||c==='NumpadEnter'){e.preventDefault();const a=document.activeElement;if(a&&a.tagName==='BUTTON'&&padVisible(a))a.click();else padMove(0,1);return}if((c==='Escape'||c==='KeyP')&&G.paused&&!e.repeat){e.preventDefault();togglePause()}return}
  if((e.code==='KeyT'||e.code==='KeyH')&&!e.repeat){const ks=e.code==='KeyH'?'R':'L',hit=G.ctl.find(([,m])=>m.lob&&m.lob.some(c=>KB[ks].lob.includes(c))),tm=hit?decide(hit)?hit[0]:null:G.pj?null:G.A;if(tm&&tm.human)cycleTac(tm);return}if(GAMEKEYS.has(e.code)||e.code==='Escape'||e.code==='KeyP')e.preventDefault();if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)togglePause();return}appui(e.code,e.__t||e.timeStamp)});
addEventListener('keyup',e=>relache(e.code,e.__t||e.timeStamp));
/* focus perdu : touches du clavier relâchées ; pause seulement si un joueur a besoin du clavier et que le focus ne revient pas en 1 s.
   Au tactile et à la manette le jeu continue ; page cachée = pause immédiate (visibilitychange, hud.js) */
const clavierSeul=()=>KBOK&&!matchMedia('(pointer:coarse)').matches&&(G.ref?!padList().length:G.ctl.some(([,m])=>m.kb&&(m.pad==null||!G.padOk[m.pad])));
/* action en cours annulée (rien ne part tout seul) ; s : rang du joueur dans l'équipe */
const annule=(tm,s)=>{tm.gkCh=tm.gkPre=tm.gkAim=null;const q=s?tm.ctrl2:tm.ctrl;if(q){q.charge=0;q.pch=null;q.qs=0}};
const annuleTous=()=>{for(const[tm,,,s=0]of G.ctl||[])annule(tm,s)};
/* doigt annulé par le système (pointercancel, capture perdue) : bouton oublié sans relâchement, et seule l'action de ce bouton est annulée */
function annuleTouche(k){oublie(k);const e=G&&G.ctl&&G.ctl.find(([,m])=>m.touch);if(!e)return;const[tm,m,,s=0]=e,q=s?tm.ctrl2:tm.ctrl,Q=tm.gkPre,est=a=>!!m[a]&&m[a].includes(k);
  if(est('pass')){if(q)q.pch=null;if(Q&&Q.k==='pass')tm.gkPre=null}
  if(est('shoot')&&q){q.charge=0;q.qs=0}
  if(est('shoot')||est('lob')||est('thru')){tm.gkCh=null;if(Q&&Q.k==='long')tm.gkPre=null}
  if(est('skill')){tm.secT=null;if(Q&&Q.k==='foot')tm.gkPre=null}}
const auClavier=k=>!/^(Pad\d|Touch)/.test(k);
let blurT=0;
addEventListener('blur',()=>{if(G&&G.ctl)for(const[tm,m,,s=0]of G.ctl)if(Object.values(m).some(a=>Array.isArray(a)&&a.some(k=>K[k]&&auClavier(k))))annule(tm,s);
  for(const o of[K,E,U,BREF])for(const k in o)if(auClavier(k))delete o[k];clearTimeout(blurT);blurT=setTimeout(()=>{if(G&&!G.paused&&G.phase!=='end'&&!document.hasFocus()&&clavierSeul())togglePause()},1000)});
addEventListener('pointerdown',e=>{if(!G||G.paused||!G.spC||!R3.pick)return;const w=R3.pick(e.clientX,e.clientY);if(!w)return;let best=null,bd=3.2;for(const q of G.spC.L){const d=Math.hypot(q.x-w.x,q.y-w.y);if(d<bd){bd=d;best=q}}
  if(best){e.preventDefault();e.stopPropagation();spGo(best,false)}},true);
/* tour d'un poste. Coopération : pour le poste 2, sa sélection et ses états prennent la place de ceux du poste 1 le temps du traitement ;
   passes, changement de joueur, gestes et coups de pied arrêtés suivent ainsi le même code pour les deux. */
const P2K=['sec','secT','asT','hint','hintT','thru'];
function enPoste(tm,s,f){const ech=()=>{const c=tm.ctrl;tm.ctrl=tm.ctrl2;tm.ctrl2=c;for(const k of P2K){const v=tm[k];tm[k]=tm.p2[k];tm.p2[k]=v}};
  if(s)ech();tm.act=s+1;try{f()}finally{tm.act=0;if(s)ech()}}
function poste(tm,map,dt,first,s=0){if(!tm.duo){human(tm,map,dt,first,0);return}
  // joueur exclu, devenu gardien, ou même joueur pour les deux postes : le plus proche du ballon le remplace
  const b=G.ball,pres=q=>hooks.nearestOut(tm,b.x,b.y,q,null,true)||hooks.nearestOut(tm,b.x,b.y,q),bon=p=>p&&p.role!=='GK'&&tm.pl.includes(p);if(!bon(tm.ctrl))tm.ctrl=pres(tm.ctrl2);if(!bon(tm.ctrl2)||tm.ctrl2===tm.ctrl)tm.ctrl2=pres(tm.ctrl);
  enPoste(tm,s,()=>human(tm,map,dt,first,s))}
/* poste qui joue la relance du gardien et choisit le côté sur penalty : le premier présent */
const gkQui=tm=>tm.abs&1?2:1;
/* tactique commune en coopération : un seul décideur, le premier poste présent */
const decide=e=>!e[3]||!!(e[0].abs&1);
/* prise du gardien à deux adversaires humains (gkMain dans goalkeeper.js). Vrai si le joueur tient son gardien ou vient d'en changer */
function gkPris(tm,map,first){const bref=first&&rel(map.skill)&&tm.secT!=null&&G.time-tm.secT<.28,dern=gkDernier(tm);
  if(dern&&!tm.gkD&&!tm.gkM&&G.time-(tm.gkDT??-99)>20){tm.gkDT=G.time;G.skTxt={p:tm.gk,txt:'Changer : prendre le gardien',t:G.time}}tm.gkD=dern;
  if(first&&(edge(map.sw)||bref)&&(tm.gkM||dern)){tm.gkM=!tm.gkM;tm.secT=null;tm.sec=false;tm.gkS=null;tm.gkT=-9;if(tm.ctrl){tm.ctrl.charge=0;tm.ctrl.pch=null}G.skTxt={p:tm.gkM?tm.gk:tm.ctrl,txt:tm.gkM?'Gardien : Tacle = plonger dans les pieds':'Joueur de champ',t:G.time};return true}
  if(!tm.gkM)return false;
  let ix=(any(map.r)?1:0)-(any(map.l)?1:0),iy=(any(map.d)?1:0)-(any(map.u)?1:0);if(map.touch&&TJ.on&&(TJ.x||TJ.y)){ix=TJ.x;iy=TJ.y}if(map.pad!=null&&GP[map.pad]&&(GP[map.pad].x||GP[map.pad].y)){ix=GP[map.pad].x;iy=GP[map.pad].y}
  const m=Math.max(1,Math.hypot(ix,iy));tm.gkS=[ix/m,iy/m,any(map.sprint),G.time];tm.hint=null;tm.sec=false;
  if(first){if(edge(map.skill))tm.secT=G.time;if(edge(map.pass)||edge(map.shoot))tm.gkT=G.time}return true}
function human(tm,map,dt,first,s=0){
  if(G.pen&&G.pen.team!==tm&&!G.penDive&&G.ball.owner&&G.ball.owner.locked){if(tm.duo&&gkQui(tm)!==s+1)return;let iy=(any(map.d)?1:0)-(any(map.u)?1:0);if(map.touch&&TJ.on&&(TJ.x||TJ.y))iy=Math.abs(TJ.y)>.35?Math.sign(TJ.y):0;if(map.pad!=null&&GP[map.pad]&&Math.abs(GP[map.pad].y)>.35)iy=Math.sign(GP[map.pad].y);if(!G.penSel||G.penSel.tm!==tm)G.penSel={tm,y:0};if(iy)G.penSel.y=iy;else if(first&&(edge(map.pass)||edge(map.shoot)))G.penSel.y=0;return}
  if(G.subRest&&G.time<G.subRest){const c=tm.ctrl;if(c){c.charge=0;c.pch=null;c.dvx=c.dvy=0}return}
  if(tm.ctrl&&tm.ctrl.locked&&tm.ctrl.spHold){const c=tm.ctrl;c.charge=0;c.pch=null;c.dvx=c.dvy=0;if(!G.skTxt||G.time-G.skTxt.t>1.5)G.skTxt={p:c,txt:'Attends : un joueur est encore dans le but',t:G.time};return}
  if(G.meP&&tm===G.meP.team&&tm.pl.includes(G.meP))tm.ctrl=G.meP;
  if(map.gk&&any(map.gk)&&!G.meP)tm.gkO=G.time; // bouton maintenu : le gardien sort (gkSortie)
  // gardien en possession : le joueur choisit la direction et le type de dégagement
  {const b=G.ball,gk=tm.gk;if(gk&&b.owner===gk&&(!tm.duo||gkQui(tm)===s+1)&&!G.meP&&!(G.spC&&G.spC.tm===tm)&&G.phase==='play'){gkHuman(tm,gk,map,first);return}}
  // dernier joueur : Changer donne le gardien, un autre appui rend le joueur de champ
  if(!tm.duo&&other(tm).human&&gkPris(tm,map,first))return;
  const c=tm.ctrl;if(!c||c.slide>0)return;const b=G.ball;
  let ix=(any(map.r)?1:0)-(any(map.l)?1:0),iy=(any(map.d)?1:0)-(any(map.u)?1:0),mg=1;if(map.touch&&TJ.on&&(TJ.x||TJ.y)){ix=TJ.x;iy=TJ.y;mg=Math.min(1,Math.hypot(ix,iy))}if(map.pad!=null&&GP[map.pad]&&(GP[map.pad].x||GP[map.pad].y)){ix=GP[map.pad].x;iy=GP[map.pad].y;mg=Math.min(1,Math.hypot(ix,iy))}const im=Math.hypot(ix,iy);if(im){ix/=im;iy/=im;if(tm.ctrl)tm.ctrl.stk=[ix,iy,G.time]}
  const own=b.owner===c,AS=cfg.assist??1;
  {const sec=!!(b.owner&&b.owner.team!==tm&&any(map.skill)&&tm.secT!=null&&G.time-tm.secT>.28);if(sec&&!tm.sec&&tm.d2!==undefined){G.skTxt={p:c,txt:'2e défenseur',t:G.time}}tm.sec=sec;if(!any(map.skill))tm.secT=null}
  // relance du gardien en vol : la sélection passe au receveur et y reste, sans revenir au joueur resté près du gardien (Changer reste possible)
  const rel1=!b.owner&&b.kicker===tm.gk&&b.target===c&&!c.off&&G.time-b.kt<3;
  if(AS&&!own&&!rel1&&!(b.owner&&b.owner.team===tm)){tm.asT=(tm.asT||0)-dt;if(tm.asT<=0){tm.asT=.35;if(!c.locked)hooks.switchCtrl(tm,false)}}
  if(first){
    const oppBall=b.owner&&b.owner.team!==tm;
    if(oppBall&&edge(map.skill)){tm.secT=G.time}
    if(oppBall&&rel(map.skill)&&tm.secT!=null&&G.time-tm.secT<.28){tm.secT=null;hooks.switchCtrl(tm,true);return}
    if((edge(map.sw)||(edge(map.skill)&&!own&&!oppBall))&&!own){hooks.switchCtrl(tm,true);return}
    if(own&&edge(map.skill)&&!c.locked){skill(c,im?ix:0,im?iy:0);return}
    spRun(tm);if(own&&G.spC&&G.spC.tm===tm){const C=G.spC,fkOn=G.fkA&&G.fkA.tm===tm;if(fkOn&&edge(map.sw)){C.sel=(C.sel+1)%C.L.length;C.selT=G.time}if(im&&!fkOn&&G.time-(C.selT||0)>.22){const a=Math.atan2(iy,ix);let bi=C.sel,bs=9;C.L.forEach((q,i)=>{let d=Math.abs(Math.atan2(q.y-c.y,q.x-c.x)-a);if(d>Math.PI)d=2*Math.PI-d;if(d<bs){bs=d;bi=i}});if(bi!==C.sel){C.sel=bi;C.selT=G.time}}
      if(edge(map.pass)||edge(map.lob)||edge(map.thru)||(G.spType!=='free'&&edge(map.shoot))){spGo(C.L[C.sel],edge(map.lob)||edge(map.shoot));return}tm.hint=null}
    else if(own){if(G.time-(tm.hintT||0)>.12){tm.thru=!c.locked&&!G.spC&&G.phase==='play'?thruCand(c):null;tm.hintT=G.time;const fr=!im&&!c.locked;let r=pickPass(c,im?ix:c.fx,im?iy:c.fy,true,fr);if(!r)r=pickPass(c,im?ix:c.fx,im?iy:c.fy,false);tm.hint=r?r.m:null}}else tm.hint=null;
    if(own&&!c.locked&&!G.spC){if(edge(map.pass))c.pch=G.time;if(c.pch!=null){const h=G.time-c.pch;if(!any(map.pass)||h>1.15){c.pch=null;powPass(c,im?ix:c.fx,im?iy:c.fy,clamp((h-.12)/.9,0,1),h<.15,!im,any(map.sprint),AS);return}}}else c.pch=null;
    if(own&&edge(map.thru)&&!c.locked&&tm.thru&&tm.thru.m!==c){passTo(c,tm.thru.m,'through');tm.thru=null;return}
    if((edge(map.pass)&&!(own&&!c.locked&&!G.spC))||(own&&(edge(map.lob)||edge(map.thru)))){if(own){const lob=edge(map.lob),dx=im?ix:c.fx,dy=im?iy:c.fy;let r=pickPass(c,dx,dy,true,!im&&!c.locked);if(!r&&c.locked)r=pickPass(c,dx,dy,false);
        if(r)passTo(c,r.m,lob?'lob':(any(map.sprint)||edge(map.thru))&&!c.locked?'through':AS&&!c.locked?passType(c,r.m):'ground');else if(lob)kick(c,dx*14,dy*14,7);else kick(c,dx*15,dy*15,0);return}
      else if(oppBall)tackle(c,b.owner,true);else if(G.meP===c&&b.owner&&b.owner.team===tm&&b.owner!==c&&!b.owner.locked){passTo(b.owner,c,'ground');G.skTxt={p:c,txt:'Ballon demandé',t:G.time}}}
    if(edge(map.shoot)&&!own){if(b.owner&&b.owner.team!==tm&&dist(c,b.owner)<4.5){const dx=im?ix:b.owner.x-c.x,dy=im?iy:b.owner.y-c.y;hooks.startSlide(c,dx,dy);return}c.qs=.45;c.qy=iy}
    const ch=c.charge||Math.min(1,bref(map.shoot)/.9); // appui bref entre deux images : la jauge n'a jamais bougé, sa durée réelle la remplace
    if(rel(map.shoot)&&own&&ch>0&&(!c.locked||/free|pen/.test(G.spType||''))){shoot(c,ch,iy?34+iy*2.9:34+(rnd()-.5)*2.5,!!iy);c.charge=0;return}
  }
  if(own&&any(map.shoot)&&(!c.locked||/free|pen/.test(G.spType||'')))c.charge=Math.min(1,c.charge+dt/.9);else if(!any(map.shoot))c.charge=0;
  if(c.locked&&G.fkA&&G.fkA.tm===tm&&G.spType==='free'){c.dvx=c.dvy=0;const A=G.fkA;if(im){A.y=clamp(A.y+iy*dt*2.4,-3.3,3.3);A.c=clamp(A.c+ix*dt*1.3,-1,1)}c.lockT+=dt;if(c.lockT>20&&!c.charge){const r=pickPass(c,c.fx,c.fy,false);if(r)passTo(c,r.m)}return}
  if(c.locked){c.dvx=c.dvy=0;if(im){const bx=c.x+ix*.7,by=c.y+iy*.7;if(bx>=-.05&&bx<=PW+.05&&by>=-.05&&by<=PH+.05){c.fx=ix;c.fy=iy}}
    c.lockT+=dt;if(c.lockT>6){const r=pickPass(c,c.fx,c.fy,false);if(r)passTo(c,r.m)}return}
  if(c.skill){skillStep(c,dt);return}
  if(AS&&!b.owner&&b.target===c&&G.time-b.kt<3.5&&!b.shot&&!(im&&G.time-(c.ctlT||-9)<.9)){const q=intercept(c);steer(c,q.x,q.y,any(map.sprint)?1.2:1);return}
  c.spr=any(map.sprint)&&c.sta>.03&&im>0;
  if(any(map.lob)&&b.owner&&b.owner.team!==tm&&!im){c.spr=c.sta>.1;steer(c,b.owner.x+b.owner.vx*.2,b.owner.y+b.owner.vy*.2,1.2);return}
  // après un amorti orienté, sans stick : le joueur se retourne et part avec le ballon dans le sens du contrôle
  if(!im&&own&&c.ctlD&&c.ctlD.m==='o'&&G.time-c.ctlD.t<1.3){c.dvx=c.ctlD.x*3.2;c.dvy=c.ctlD.y*3.2;return}
  if(im){const ms=hooks.maxSpd(c)*(c.spr?sprM(c,1.3):1)*(mg<1?Math.max(.45,mg):1)*(c.boost>0?1.15:1);c.dvx=ix*ms;c.dvy=iy*ms}
  else if(!b.owner&&(b.target===c||(AS&&dist(c,b)<9))){const q=intercept(c);steer(c,q.x,q.y,1)}
  else if(AS>1&&b.owner&&b.owner.team!==tm&&dist(c,b.owner)<14){const o=b.owner,gx=tm.dir>0?0:PW,dx=gx-o.x,dy=34-o.y,d=Math.hypot(dx,dy)||1;steer(c,o.x+dx/d*1.6,o.y+dy/d*1.6,.9)}
  else{c.dvx=0;c.dvy=0}
}
const padSet=(c,on)=>{if(on){if(!K[c])E[c]=true;K[c]=true}else if(K[c]){K[c]=false;U[c]=true}};
// manettes : vraies manettes d'abord (mapping standard, assez de boutons), télécommandes/capteurs ignorés ;
// mapping non standard (Firefox, navigateurs de télé) ramené au mapping standard
const PADNB=Array.from({length:17},()=>({pressed:false,value:0}));
function padNorm(g){if(g.mapping==='standard')return{id:g.id,index:g.index,mapping:'standard',connected:true,buttons:Array.from(g.buttons,b=>({pressed:!!(b&&(b.pressed||b.value>.5)),value:b?b.value:0})),axes:Array.from(g.axes||[])};const raw=g.buttons,ax=g.axes||[],sony=/054c|sony|wireless controller|dualshock|dualsense/i.test(g.id||'');
  const b=Array.from({length:17},(_,j)=>raw[j]?{pressed:!!(raw[j].pressed||raw[j].value>.5),value:raw[j].value}:PADNB[j]);if(sony&&raw.length>=13&&raw.length<17){b[0]=raw[1];b[1]=raw[2];b[2]=raw[0];b[3]=raw[3];b[12]=b[13]=b[14]=b[15]=PADNB[0]}
  let h=ax.length>=10?ax[9]:null;const P=v=>({pressed:v,value:v?1:0});if(h!=null&&Math.abs(h)<=1.05){const k=Math.round((h+1)*3.5);b[12]=P(k===0||k===1||k===7);b[14]=P(k>=5&&k<=7);b[13]=P(k>=3&&k<=5);b[15]=P(k>=1&&k<=3)}
  return{id:g.id,index:g.index,mapping:'standard',connected:true,buttons:b,axes:[ax[0]||0,ax[1]||0,ax[2]||0,(sony&&ax.length>5?ax[5]:ax[3])||0]}}
(function(){const KC={37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',13:'Enter',32:'Space',27:'Escape',8:'Escape',461:'Escape',10009:'Escape',415:'Enter',19:'Escape'};
  for(const t of['keydown','keyup'])addEventListener(t,e=>{if(e.code||e.__fx)return;const c=KC[e.keyCode]||(e.key&&/^Arrow|^Enter$|^Escape$/.test(e.key)?e.key:null);if(!c)return;e.stopImmediatePropagation();const n=new KeyboardEvent(t,{code:c,key:c==='Space'?' ':c,bubbles:true,cancelable:true});n.__fx=1;n.__t=e.timeStamp;(e.target||window).dispatchEvent(n)},true)})();
const PADORD=[];
function padList(){try{const A=Array.from(navigator.getGamepads?navigator.getGamepads():[]).filter(g=>g&&g.connected!==false&&g.buttons&&g.buttons.length>=8);
  for(const g of A)if(!PADORD.includes(g.index)&&Array.from(g.buttons).some(b=>b&&(b.pressed||b.value>.5)))PADORD.push(g.index);
  const o=g=>{const k=PADORD.indexOf(g.index);return k<0?99:k};
  return A.sort((a,b)=>o(a)-o(b)||(b.mapping==='standard')-(a.mapping==='standard')||a.index-b.index).map(padNorm)}catch(e){return[]}}
/* pendant un match, chaque place garde sa manette (numéro physique) : si l'une se débranche, l'autre ne change pas de joueur.
   Une manette nouvelle ou rebranchée prend la place vide ; une place sans manette réservée reçoit la première manette libre */
function padSlots(L){if(!G||!G.padIx)return L;const X=G.padIx,R=[null,null],pris=[];
  for(const i of[0,1])if(X[i]!=null&&(R[i]=L.find(g=>g.index===X[i])||null))pris.push(X[i]);
  for(const i of[0,1])if(!R[i]){const g=L.find(q=>!pris.includes(q.index)&&!Object.values(X).includes(q.index));if(g){R[i]=g;pris.push(g.index);if(X[i]!=null)X[i]=g.index}}
  return R}
/* manette perdue pendant le match : touches et jauges annulées tout de suite (pas de tir fantôme), pause si elle manque encore après 1 s ; au retour, le poste est annoncé */
function padVeille(R){if(!G||!G.padTeam)return;for(const i of[0,1]){const tm=G.padTeam[i];if(!tm)continue;const c=G.ctl.find(([,m])=>m.pad===i),j=c&&c[2]||(tm===G.A?1:2),s=c&&c[3]||0,bit=s+1;
    if(R[i]){G.padT[i]=0;if(G.padOk[i]===false){tm.abs&=~bit;G.padMsg=null;banner('Manette rebranchée','Joueur '+j,2)}G.padOk[i]=true}
    else if(G.padOk[i]){const t=performance.now();if(!G.padT[i]){G.padT[i]=t;for(const o of[K,E,U])for(const k in o)if(k.startsWith('Pad'+i+'_'))delete o[k];annule(tm,s)}
      if(t-G.padT[i]<1000)continue;
      G.padOk[i]=false;G.padMsg='Manette du joueur '+j+' débranchée. Rebranche-la, elle reprendra sa place. Si tu reprends sans elle, '+(padSecours(c)?'le clavier la remplace.':"l'IA joue à sa place.");if(!G.paused&&G.phase!=='end')togglePause()}}}
/* clavier de secours : seulement si aucun autre joueur ne s'en sert */
const padSecours=c=>KBOK&&!G.ctl.some(e=>e!==c&&e[1].kb);
/* reprise du match alors qu'une manette manque encore */
function padReprise(){for(const c of G.ctl){const[tm,m,,s=0]=c;if(m.pad==null||m.kb||m.touch||G.padOk[m.pad]!==false)continue;if(padSecours(c))c[1]=mkMap('A',m.pad,m.touch);else tm.abs|=s+1}G.padMsg=null}
provideHooks({ get padReprise() { return padReprise; } });
function pollPads(){
  const L=padSlots(padList());padVeille(L);
  for(let i=0;i<2;i++){const g=L[i],pre='Pad'+i+'_';const S=['pass','lob','shoot','skill','sprint','sw','thru','gk'];
    if(!g){GP[i].x=GP[i].y=0;for(const k of S)padSet(pre+k,false);continue}
    const B=j=>!!(g.buttons[j]&&(g.buttons[j].pressed||g.buttons[j].value>.5));
    let x=g.axes[0]||0,y=g.axes[1]||0;if(Math.hypot(x,y)<.22){x=0;y=0}
    if(B(14))x=-1;if(B(15))x=1;if(B(12))y=-1;if(B(13))y=1;GP[i].x=x;GP[i].y=y;
    let att=true;if(G){const tm=(G.padTeam&&G.padTeam[i])||G.A,b=G.ball;att=b.owner?b.owner.team===tm:b.lastTeam===tm}
    const M=PADM(),on={sprint:B(M.g.sprint)||B(10),sw:B(M.g.sw),gk:B(M.g.gk)};
    for(const[k,j]of Object.entries(att?M.att:M.def))on[k]=on[k]||B(j);
    if(G&&!G.padInit)for(const k in on)on[k]=false;
    for(const k of S)padSet(pre+k,!!on[k]);
    const p=PADPREV[i];if(B(9)&&!p[9]&&G&&G.padInit)togglePause();if(B(6)&&!p[6]&&G&&G.padInit&&G.phase!=='end'){const e=G.ctl.find(([,m])=>m.pad===i),tm=e?decide(e)?e[0]:null:G.pj?null:G.A;if(tm&&tm.human)cycleTac(tm)}PADPREV[i]=g.buttons.map((_,j)=>B(j));
  }
  if(G&&!G.padInit&&!L.some(g=>g&&g.buttons.some(b=>b.pressed)))G.padInit=1;
}
/* sélection simultanée à deux : chaque joueur déplace son propre curseur dans sa grille */
function selMove(sd,dx,dy){const P=pool(),g=[...document.querySelectorAll('#tp'+sd+' .grid .ch')];if(!g.length)return;let cols=1;const t0=g[0].offsetTop;while(cols<g.length&&g[cols].offsetTop===t0)cols++;
  let k=P.indexOf(cfg[sd]);if(k<0)k=0;k=clamp(k+dx+dy*cols,0,P.length-1);if(P[k]===cfg[sd==='a'?'b':'a']&&(dx||dy))k=clamp(k+((dx||dy)>0?1:-1),0,P.length-1);cfg[sd]=P[k];hooks.SELR[sd]=false;hooks.upd(sd);hooks.updIn();const el=document.querySelector(`#tp${sd} .ch[data-i="${cfg[sd]}"]`);if(el)el.scrollIntoView({block:'nearest'})}
function selReady(sd){hooks.SELR[sd]=!hooks.SELR[sd];hooks.updIn();if(hooks.SELR.a&&hooks.SELR.b){setTimeout(()=>{if(hooks.SELR.a&&hooks.SELR.b&&!G&&!$('#menu').classList.contains('hidden')){hooks.SELR.a=hooks.SELR.b=false;const gb=[$('#go'),$('#goC')].find(padVisible);gb&&gb.click()}},600)}}
const selOn=()=>!G&&cfg.mode!=='cpu'&&!$('#menu').classList.contains('hidden');
addEventListener('keydown',e=>{if(!selOn())return;const t=e.target;if(t&&/INPUT|SELECT|TEXTAREA/.test(t.tagName))return;const P=ctlPlan(),c=e.code;
  const sideFor=half=>['a','b'].find(sd=>P[sd]&&P[sd].dev==='kb'&&(P[sd].keys===half||P[sd].keys==='A'));
  let D=null;for(const h of['L','R'])for(const[k,dx,dy]of[['u',0,-1],['d',0,1],['l',-1,0],['r',1,0]])if(KB[h][k].includes(c))D=[h,dx,dy];
  if(D){const sd=sideFor(D[0]);if(sd){e.preventDefault();selMove(sd,D[1],D[2])}return}
  const R=KB.L.pass.includes(c)||KB.L.shoot.includes(c)?'L':KB.R.pass.includes(c)||KB.R.shoot.includes(c)||c==='Enter'?'R':null;if(R&&!e.repeat){const sd=sideFor(R);if(sd){e.preventDefault();selReady(sd)}}},true);
/* direction d'une manette pour les menus : un seul axe à la fois, et un seuil plus bas au relâchement pour qu'un stick qui tremble ne compte pas deux fois */
function padDir(g,S){const B=j=>!!(g.buttons[j]&&g.buttons[j].pressed);let x=g.axes[0]||0,y=g.axes[1]||0;const s=S.on?.35:.55;
  if(Math.abs(x)>=Math.abs(y))y=0;else x=0;x=Math.abs(x)<s?0:Math.sign(x);y=Math.abs(y)<s?0:Math.sign(y);
  if(B(14)||B(15)){x=B(15)?1:-1;y=0}else if(B(12)||B(13)){y=B(13)?1:-1;x=0}S.on=!!(x||y);return[x,y]}
/* page des équipes : de haut en bas, carrousel du mode, carrousel des compétitions, puis les équipes */
const menuRows=()=>[...document.querySelectorAll('#menu .mrub')].filter(padVisible);
const menuRow=()=>{const a=document.activeElement;return a&&a.closest&&padVisible(a)?a.closest('#menu .mrub'):null};
function menuFocus(R){const b=R.querySelector('.rtrack>button[aria-pressed="true"]')||R.querySelector('.rtrack>button');b&&b.focus({preventScroll:true});R.scrollIntoView({block:'nearest'})}
/* en 2 joueurs à la manette, chaque joueur a son curseur : aucun bouton ne garde le focus */
function menuTeams(){const a=document.activeElement;a&&a.blur();const P=ctlPlan();if(cfg.mode==='cpu'||![P.a,P.b].some(r=>r&&r.dev==='pad')){const c=document.querySelector('#tpa .ch[aria-pressed="true"]');c&&c.focus({preventScroll:true})}
  // écran bas (téléphone) : les grilles d'abord, sinon les fiches complètes des équipes
  $(innerHeight<500?'#tpa .grid':'#menu .teams').scrollIntoView({block:innerHeight<700?'start':'nearest'})}
/* à l'ouverture : le mode en match rapide, sinon directement les équipes */
function menuStart(){const L=menuRows();if(L.length&&cfg.mode==='cpu')menuFocus(L[0]);else menuTeams()}
function menuStep(R,d){const L=menuRows(),k=L.indexOf(R)+d;if(k<0){const h=$('#menu .hset');h&&h.focus();return}if(k<L.length)menuFocus(L[k]);else menuTeams()}
const SELPAD=[{t:0,p:[]},{t:0,p:[]}];
function selPads(L){const P=ctlPlan();let used=false;if(menuRow()||document.activeElement===$('#menu .hset'))return false;L.slice(0,2).forEach((g,i)=>{const sd=['a','b'].find(x=>P[x]&&P[x].dev==='pad'&&P[x].pad===i);if(!sd)return;used=true;const S=SELPAD[i],B=j=>!!(g.buttons[j]&&g.buttons[j].pressed);
  const[x,y]=padDir(g,S),now=performance.now();if((x||y)&&now>S.t){const neuf=!S.t;S.t=now+(S.t&&now-S.t<80?150:260);
    // haut depuis la première ligne d'équipes : retour aux carrousels (pas en laissant appuyé)
    const c=[...document.querySelectorAll('#tp'+sd+' .grid .ch')],cur=c.find(b=>+b.dataset.i===cfg[sd]);
    if(y<0&&cur&&cur.offsetTop===c[0].offsetTop){const R=menuRows().pop();if(neuf&&R){hooks.SELR.a=hooks.SELR.b=false;hooks.updIn();menuFocus(R)}}else selMove(sd,x,y)}if(!x&&!y)S.t=0;
  if(B(0)&&!S.p[0])selReady(sd);if(B(1)&&!S.p[1]){if(hooks.SELR[sd])selReady(sd);else padBack()}if(B(9)&&!S.p[9]){const gb=[$('#go'),$('#goC')].find(padVisible);gb&&gb.click()}
  if((B(4)&&!S.p[4])||(B(5)&&!S.p[5])){const bs=[...document.querySelectorAll('#comp button')].filter(padVisible);if(bs.length){let k=bs.findIndex(b=>b.dataset.v===cfg.comp);k=(k+(B(5)?1:-1)+bs.length)%bs.length;bs[k].click()}}
  S.p=g.buttons.map(b=>b.pressed)});return used}
function padUI(){try{padUI1()}catch(e){console.warn('padUI',e)}requestAnimationFrame(padUI)}
function padHelpUpd(){let el=$('#padHelp');const on=padSeen&&!G&&!$('#menu').classList.contains('hidden');if(!on){el&&el.classList.add('hidden');return}
  if(!el){el=document.createElement('div');el.id='padHelp';document.body.appendChild(el)}
  let h;if(menuRow())h='<b>◀ ▶</b> changer · <b>▼</b> ou <b>✕</b> : suite · <b>▲</b> : remonter · <b>○</b> : retour';
  else if(cfg.mode==='cpu'){const a=document.activeElement,st=a&&a.closest&&a.closest('#tpb')?2:a&&(a.id==='go'||a.id==='goC')?3:1;
    h=['<b>1.</b> ✕ sur ton équipe','<b>2.</b> ✕ sur l\'adversaire','<b>3.</b> ✕ sur « Coup d\'envoi »'].map((t,i)=>i+1===st?'<span style="background:#ffd40033;border-radius:6px;padding:0 6px">'+t+'</span>':t).join(' → ')+'<br><b>Options</b> : lancer tout de suite · <b>○</b> : retour'}
  else h='<b>J1</b> '+(hooks.SELR.a?'✅ prêt':'choisis ton équipe puis ✕')+' · <b>J2</b> '+(hooks.SELR.b?'✅ prêt':'choisis ton équipe puis ✕')+'<br>Le match démarre quand les deux sont prêts · <b>▲</b> tout en haut : mode et compétition · <b>Options</b> : lancer · <b>○</b> : retour';
  if(el.innerHTML!==h)el.innerHTML=h;el.classList.remove('hidden')}
const UIDIR={on:false};
function padUI1(){
  try{padHelpUpd()}catch(e){}
  const L=padList();if(L.length){if(!padSeen){setPadSeen(true);document.documentElement.classList.add('pad');hooks.help&&hooks.help()}}
  const ui=!G||G.paused||G.phase==='end';const g=L.length>1?{buttons:Array.from({length:17},(_,j)=>({pressed:L.some(q=>q.buttons[j]&&q.buttons[j].pressed)})),axes:[0,1].map(a=>L.map(q=>q.axes[a]||0).reduce((m,v)=>Math.abs(v)>Math.abs(m)?v:m,0))}:L[0];
  // pendant le générique, ✕ sert seulement à le lancer/passer : ne rien cliquer derrière
  const ie=$('#intro');if(ie&&!ie.classList.contains('hidden')){setPadUIprev(g?g.buttons.map(b=>b.pressed):[]);return}
  if(typeof kPadCap==='function'&&kPadCap())return;
  if(selOn()&&L.length&&selPads(L)){setPadUIprev(g.buttons.map(b=>b.pressed));return}
  // boutons déjà enfoncés en arrivant sur la sélection : ils ne valident pas l'équipe
  L.slice(0,2).forEach((q,i)=>{SELPAD[i].p=q.buttons.map(b=>b.pressed);SELPAD[i].t=performance.now()+260});
  if(ui&&g){const B=j=>!!(g.buttons[j]&&g.buttons[j].pressed),P=padUIprev;
    const[x,y]=padDir(g,UIDIR),now=performance.now();if((x||y)&&now>padNavT){setPadNavT(now+(padNavT&&now-padNavT<80?140:260));padMove(x,y)}if(!x&&!y)setPadNavT(0);
    if(B(0)&&!P[0]){const a=document.activeElement;const R=!G&&menuRow();if(R)menuStep(R,1);else if(a&&a.tagName==='BUTTON'&&padVisible(a)){a.click();
      // choix d'équipe à la manette : ✕ sur ton équipe -> l'adversaire, ✕ sur l'adversaire -> bouton « Jouer »
      const gr=a.closest('#tpa .grid,#tpb .grid');if(gr&&!G){setTimeout(()=>{const nx=gr.closest('#tpa')?document.querySelector('#tpb .ch[data-i="'+cfg.b+'"]'):[$('#go'),$('#goC')].find(padVisible);if(nx&&padVisible(nx)){nx.focus();nx.scrollIntoView({block:'nearest'})}},60)}}else if(isField(a)&&padVisible(a))pickField(a);else padMove(0,1)}
    if(B(1)&&!P[1]&&!G)padBack();
    if(B(9)&&!P[9]&&!G&&!$('#menu').classList.contains('hidden')){const gb=[$('#go'),$('#goC')].find(padVisible);gb&&gb.click()}
    setPadUIprev(g.buttons.map(b=>b.pressed))}
}
function padBack(){if(pickOpen()){pickClose();return}const ov=$('#ov');if(ov&&!ov.classList.contains('hidden')){const c=[...ov.querySelectorAll('button')].filter(padVisible).pop();c&&c.click();return}
  const bs=[...document.querySelectorAll('button')].filter(b=>padVisible(b)&&!b.closest('#tc')&&(b.dataset.h==='back'||b.dataset.h==='home'||b.dataset.x==='home'||b.dataset.k==='back'||b.dataset.c==='menu'||b.dataset.k==='menu'||/^\s*(←|‹\s*(Retour|Accueil))/.test(b.textContent)));bs.length&&bs[0].click()}
function padVisible(el){const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&!el.disabled&&!el.closest('.hidden')}
function padMove(dx,dy){
  if($('#ov').classList.contains('hidden')&&typeof hooks.homeOn==='function'&&hooks.homeOn()&&hooks.homeNav(dx,dy))return; // fenêtre ouverte : l'accueil derrière ne bouge pas
  const ov=pickOpen()?$('#pick'):$('#ov'),bx=ov&&!ov.classList.contains('hidden'),R=!bx&&!G&&menuRow();
  if(R){if(dx){hooks.mcarStep(R,dx);menuFocus(R)}else menuStep(R,dy);return}
  if(dy>0&&!bx&&!G&&document.activeElement===$('#menu .hset')&&menuRows().length){menuFocus(menuRows()[0]);return}
  // dans un carrousel, seule la carte choisie est une cible ; une fenêtre ouverte garde le focus
  const els=[...(bx?ov:document).querySelectorAll('button,'+FIELDS)].filter(e=>padVisible(e)&&!e.closest('#tc')&&!e.closest('.sb')&&(!e.closest('#menu .mrub')||e.matches('.rtrack>[aria-pressed="true"]')));if(!els.length)return;
  const a=document.activeElement;if(!a||!els.includes(a)){const pr=[...document.querySelectorAll('#menu .ch[aria-pressed="true"],#box button.pri')].find(e=>els.includes(e));(pr||els[0]).focus();return}
  const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=1e9;
  for(const e of els){if(e===a)continue;const q=e.getBoundingClientRect(),ex=q.left+q.width/2,ey=q.top+q.height/2,vx=ex-cx,vy=ey-cy;const along=vx*dx+vy*dy;if(along<=4)continue;const perp=Math.abs(vx*dy-vy*dx);const sc=along+perp*2.2;if(sc<bs){bs=sc;best=e}}
  // rien à atteindre dans ce sens (tableaux, résultats) : la page défile
  if(!best&&dy&&!bx)scrollBy({top:dy*innerHeight*.4,behavior:'smooth'});
  if(best){const m=best.closest('#menu .mrub');if(m){menuFocus(m);return}best.focus();best.scrollIntoView({block:'nearest'})}
}
/* diagnostic manettes : la fenêtre intégrée peut bloquer l'API Gamepad */
const INFRAME=(()=>{try{return window.top!==window}catch(e){return true}})();
const PADBLK=(()=>{try{const fp=document.permissionsPolicy||document.featurePolicy;if(fp&&fp.allowsFeature&&!fp.allowsFeature('gamepad'))return 'policy';if(!navigator.getGamepads)return 'api';navigator.getGamepads();return ''}catch(e){return 'err'}})();
function padDiag(){const el=$('#padBlk');if(!el)return;const n=padList().length;let t='';
  if(PADBLK){t='🎮 Les manettes sont bloquées dans cette fenêtre intégrée. Ouvre le jeu dans son propre onglet (version GitHub Pages : https://foukad.github.io/Games/) pour jouer à la manette.'}
  else if(!n&&!TOUCH)t='🎮 Aucune manette détectée par le navigateur. Branche-la, puis appuie sur un de ses boutons (✕) avec la fenêtre du jeu active.'+(INFRAME?' Si elle marche ailleurs, c\'est la page claude.ai qui la bloque : lance le jeu dans son propre onglet (GitHub Pages ou version hors ligne).':'');
  else if(n)t='🎮 '+n+' manette'+(n>1?'s':'')+' détectée'+(n>1?'s':'')+'. Croix ou stick : choisir · ✕ : valider · ○ : retour'+(n>1?' · J1 = la première manette qui a appuyé sur un bouton':'')+'.';
  if(TVUA||DIAG){let raw=[];try{raw=Array.from(navigator.getGamepads?navigator.getGamepads():[]).filter(Boolean)}catch(e){}
    t+=' | Appareils : '+(raw.length?raw.map(g=>(g.id||'?').slice(0,28)+' ['+(g.mapping||'non standard')+', '+g.buttons.length+' boutons, '+g.axes.length+' axes]').join(' ; '):'aucun')+' | Dernier bouton : '+(DIAGB||'—')+' | Dernière touche : '+(DIAGK||'—')}
  el.textContent=t;el.classList.toggle('hidden',!t)}
let DIAGB='',DIAGK='';const DIAG=/[?&]diag=1/.test(location.search);
addEventListener('keydown',e=>{DIAGK=(e.key||'')+' / '+(e.code||'sans code')+' / '+e.keyCode},true);
setInterval(()=>{if(!(TVUA||DIAG))return;try{for(const g of navigator.getGamepads()){if(!g)continue;g.buttons.forEach((b,j)=>{if(b&&(b.pressed||b.value>.5))DIAGB='manette '+g.index+' bouton '+j});g.axes.forEach((a,j)=>{if(Math.abs(a)>.6&&Math.abs(a)<1.05)DIAGB='manette '+g.index+' axe '+j+' = '+a.toFixed(2)})}}catch(e){}},100);
setInterval(()=>{if(!G)try{padDiag()}catch(e){}},1000);
addEventListener('gamepadconnected',e=>{if(G)banner('Manette connectée',`Manette ${e.gamepad.index+1}`,1.6);else try{hooks.updIn()}catch(_){}});addEventListener('gamepaddisconnected',()=>{if(!G)try{hooks.updIn()}catch(_){}});
requestAnimationFrame(padUI);for(const sd of['L','R'])for(const[k]of KACT)KDEF[sd][k]=(KB[sd][k]||[]).slice();
function PADM(){const m=cfg.pmap||{},R={att:Object.assign({},PDEF.att,m.att),def:Object.assign({},PDEF.def,m.def),g:Object.assign({},PDEF.g,m.g)};
  // bouton du gardien (ajouté après coup) : jamais en double avec un bouton déjà personnalisé
  if(cfg.pmap&&!(m.g&&m.g.gk!=null)&&[R.att,R.def,{...R.g,gk:-1}].some(o=>Object.values(o).includes(R.g.gk)))R.g.gk=-1;return R}
function kApply(){const km=cfg.kmap||{};for(const sd of['L','R'])for(const[k]of KACT){const c=km[sd]&&km[sd][k];KB[sd][k]=c?[c]:KDEF[sd][k].slice();for(const x of KB[sd][k])GAMEKEYS.add(x)}
  // touche du gardien (ajoutée après coup) : jamais en double avec une touche déjà personnalisée
  for(const sd of['L','R'])if(!(km[sd]&&km[sd].gk)&&['L','R'].some(s=>KACT.some(([k])=>k!=='gk'&&KB[s][k].includes(KB[sd].gk[0]))))KB[sd].gk=[]}
const kName=c=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Espace',ShiftLeft:'Maj gauche',ShiftRight:'Maj droite',ControlLeft:'Ctrl gauche',ControlRight:'Ctrl droite',AltLeft:'Alt gauche',AltRight:'Alt droite',Enter:'Entrée',Tab:'Tab',Backspace:'Retour'})[c]||(/^Digit/.test(c)?c.slice(5):/^Numpad/.test(c)?'Pavé '+c.slice(6):KL(c));
let KCAP=null;
const PACT={att:[['pass','Passe'],['shoot','Tir'],['lob','Passe lobée'],['thru','Passe en profondeur'],['skill','Geste technique']],def:[['pass','Tacle'],['lob','Presser'],['shoot','Tacle glissé'],['sw','Changer de joueur'],['skill','Geste / 2e défenseur']],g:[['sprint','Sprint'],['sw','Changer de joueur'],['gk','Faire sortir le gardien (maintenir)']]};
function showKeys(){hooks.show1('#keyp');const M=PADM(),cap=(t,a,b)=>KCAP&&KCAP.t===t&&KCAP.a===a&&KCAP.b===b;
  const kc=(sd,nm)=>`<div class="kcol"><h3>${nm}</h3>${KACT.map(([k,l])=>`<div class="krow"><span>${l}</span><button data-kk="${sd}" data-ka="${k}" class="${cap('kb',sd,k)?'cap':''}">${cap('kb',sd,k)?'…':KB[sd][k].map(kName).join(' / ')||'—'}</button></div>`).join('')}</div>`;
  const pc=(g,nm)=>`<div class="kcol"><h3>${nm}</h3>${PACT[g].map(([k,l])=>`<div class="krow"><span>${l}</span><button data-pg="${g}" data-pa="${k}" class="${cap('pad',g,k)?'cap':''}">${cap('pad',g,k)?'…':M[g][k]<0?'—':PBN[M[g][k]]||('B'+M[g][k])}</button></div>`).join('')}</div>`;
  $('#keyc').innerHTML=`<div class="kgrid">${kc('L','⌨ Clavier · joueur 1 (ou seul)')}${kc('R','⌨ Clavier · joueur 2')}${pc('att','🎮 Manette · avec le ballon')}${pc('def','🎮 Manette · en défense')}${pc('g','🎮 Manette · toujours')}</div>
  <p class="note">Contre l'ordinateur, un joueur seul au clavier utilise les deux colonnes. Options met en pause, L2 change la tactique, le stick et la croix servent à courir.</p>
  <div class="opts"><button class="go2b" data-kr="1">Rétablir les touches d'origine</button></div>`}
function kSet(sd,k,code){cfg.kmap=cfg.kmap||{};const m=cfg.kmap[sd]=cfg.kmap[sd]||{};const old=KB[sd][k][0];for(const[o]of KACT)if(o!==k&&KB[sd][o].includes(code)){m[o]=old}m[k]=code;kApply();save()}
function pSet(g,k,j){cfg.pmap=cfg.pmap||{};const M=PADM(),old=M[g][k];for(const h of g==='g'?['att','def','g']:[g,'g']){const mh=cfg.pmap[h]=cfg.pmap[h]||{};for(const o in M[h])if(!(h===g&&o===k)&&M[h][o]===j)mh[o]=old}cfg.pmap[g][k]=j;save()}
$('#keyp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.k==='back'){KCAP=null;hooks.showSet();return}
  if(b.dataset.kr){delete cfg.kmap;delete cfg.pmap;save();kApply();KCAP=null;showKeys();return}
  if(b.dataset.kk){KCAP={t:'kb',a:b.dataset.kk,b:b.dataset.ka};showKeys();return}
  if(b.dataset.pg){KCAP={t:'pad',a:b.dataset.pg,b:b.dataset.pa,t0:performance.now(),pv:null};showKeys()}});
addEventListener('keydown',e=>{if(!KCAP||$('#keyp').classList.contains('hidden'))return;e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){KCAP=null;showKeys();return}if(KCAP.t==='kb'){kSet(KCAP.a,KCAP.b,e.code);KCAP=null;showKeys()}},true);
function kPadCap(){if(!KCAP||KCAP.t!=='pad'||$('#keyp').classList.contains('hidden'))return false;const L=padList();const pr=[];for(const g of L)g.buttons.forEach((b,j)=>{if(b.pressed)pr.push(j)});
  if(KCAP.pv===null){if(!pr.length)KCAP.pv=[];return true}const nj=pr.find(j=>!KCAP.pv.includes(j));KCAP.pv=pr;
  if(nj!=null&&performance.now()-KCAP.t0>250){if(nj===9||nj>=12){return true}pSet(KCAP.a,KCAP.b,nj);KCAP=null;setTimeout(showKeys,0);setPadUIprev(L[0]?L[0].buttons.map(b=>b.pressed):[])}return true}
$('#kmapBtn').addEventListener('click',()=>{KCAP=null;showKeys()});
kApply();

export { ctlPlan, ctlMaps, padSlots, padReprise, TOUCH, TVUA, KBOK, TJ, MAC, KLM, AZ, AZERTY0, KL, PADN, human, poste, enPoste, padSet, PADNB, padNorm, PADORD, padList, pollPads, selMove, selReady, selOn, SELPAD, selPads, padUI, padHelpUpd, padUI1, padBack, padVisible, padMove, menuStart, INFRAME, PADBLK, padDiag, DIAGB, DIAGK, DIAG, PADM, kApply, kName, KCAP, PACT, showKeys, kSet, pSet, kPadCap };
