/* HUD du match, bandeaux, ticker, compositions, boîte de fin, pause, boutons, affichage télé. */
import { hooks, provideHooks } from '../core/state.js';
import { $, clamp, rnd } from '../core/utils.js';
import { PH, PW } from '../config/constants.js';
import { BREF, E, G, K, U, appui, cfg, ctlP, other, padSeen, raf, relache, setG } from '../core/state.js';
import { benchName, cd, flag } from '../data/teams.js';
import { fkSim } from '../physics/ball.js';
import { cycleTac } from '../ai/tactical.js';
import { CH, CW, DPR, R3, ctx, cv, libere3D, resize } from '../rendering/scene.js';
import { AC, audio, audioWake, crowd, crowdOn, hush, pick, setSnd, setVoiceOn, snd, voiceOn } from '../audio/soundEngine.js';
import { padPressed, refSummary } from '../core/referee.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get GP() { return GP; },
  get HBL() { return HBL; },
  get SHK() { return SHK; },
  get ambTick() { return ambTick; },
  get banner() { return banner; },
  get chBar() { return chBar; },
  get endLineups() { return endLineups; },
  get hud3d() { return hud3d; },
  get hudText() { return hudText; },
  get pwBar() { return pwBar; },
  get tkTick() { return tkTick; }
});

function tvOn(){const d=cfg.disp||'auto';if(d==='tv')return true;if(d==='std')return false;return hooks.TVUA||(!hooks.TOUCH&&padSeen&&innerWidth>=1500)}
function tvApply(){const on=tvOn(),D=document.documentElement;D.classList.toggle('tv',on);if(on){D.style.setProperty('--tvz',Math.max(innerWidth<1200?1.1:1.25,Math.min(2,innerHeight/720)).toFixed(2));D.style.setProperty('--tvm',Math.max(1,Math.min(1.5,innerWidth/1320)).toFixed(2))}}
addEventListener('resize',()=>{try{tvApply()}catch(e){}});

/* ---------- habillage TV : bande défilante, rappel du score, compositions, homme du match ---------- */
const tkE=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ticker(label,html,dur,col){if(!G)return;const el=$('#tick');if(!el)return;el.innerHTML=`<span class="tl" style="background:${col||'#ffd400'}">${label}</span><span class="tw"><span class="tt">${html}</span></span>`;el.classList.remove('hidden');el.style.animation='none';void el.offsetWidth;el.style.animation='';G.tk={until:G.time+dur};
  const tw=el.querySelector('.tw'),tt=el.querySelector('.tt');requestAnimationFrame(()=>{try{const W=tw.clientWidth,T=tt.scrollWidth,end=T>W?W-T-10:0,ms=Math.min(dur*.7,1.2+(W-end)/160)*1000;tt.animate([{transform:`translateX(${W}px)`},{transform:`translateX(${end}px)`}],{duration:ms,fill:'forwards',easing:'cubic-bezier(.2,.7,.3,1)'})}catch(e){}})}
function tkScore(){const A=G.A,B=G.B,gl=G.goals||[],sc=t=>gl.filter(g=>g.tm===t).map(g=>`${g.p?tkE(g.p):'c.s.c.'} ${g.m}`).join(', ');
  let h=`${flag(A.T)}<b>${tkE(A.T.n)} ${A.score} - ${B.score} ${tkE(B.T.n)}</b>${flag(B.T)}<span class="sep">|</span>${hooks.clk()}`;
  h+=gl.length?`<span class="sep">|</span>⚽ ${tkE(A.T.c||A.T.n)} : ${sc('A')||'—'}<span class="sep">·</span>${tkE(B.T.c||B.T.n)} : ${sc('B')||'—'}`:'<span class="sep">|</span>Pas encore de but';ticker('Score',h,6.5,'#ffd400')}
function tkSub(tm,outName,outN,inName,inN){ticker('Changement',`${flag(tm.T)}<b>${tkE(tm.T.n)}</b><span class="sep">|</span><span class="out">▼ ${tkE(outName)} (n°${outN})</span><span class="sep">·</span><span class="in">▲ ${tkE(inName)} (n°${inN})</span><span class="sep">|</span>${tm.subs}/5`,6.5,'#36d07a')}
function ambTick(){const el=$('#amb');if(!el||!G)return;const tg=clamp(.12+(G.ex||0)*.88,0,1);G.amb=(G.amb??.15)+(tg-(G.amb??.15))*.06;const a=G.amb;
  if(Math.abs(a-(G.ambS||0))>.01){G.ambS=a;el.querySelector('i').style.width=Math.round(a*100)+'%';const L=a<.3?'Calme':a<.55?'Animé':a<.8?'Bouillant':'En fusion';const v=el.querySelector('.av');if(v.textContent!==L)v.textContent=L;el.classList.toggle('hot',a>=.8)}}
function tkTick(){if(!G||G.phase==='end')return;if(G.tk&&G.time>G.tk.until){G.tk=null;$('#tick').classList.add('hidden')}
  if(G.phase!=='play'||G.tk||G.ban||G.rpS||G.lu)return;const gl=(G.goals||[]).length;if(G.tkG==null)G.tkG=0;
  if(gl!==G.tkG&&G.time-(G.goalT||0)>3){G.tkG=gl;tkScore();return}
  const m=G.t/G.dur*90;if(G.tkN==null)G.tkN=14;if(m>=G.tkN){G.tkN=m+13+rnd()*6;tkScore()}}
const REFF=['Julien','Marco','Daniel','Tomás','Henrik','Luca','Antoine','Pedro','Stefan','Karim','Nicolas','Bruno','Mathieu','Yann','Rui','Pablo','Anders','Félix'],REFL=['Morvan','Varga','Lindqvist','Ferrer','Castagnet','Dubreuil','Navarre','Kessler','Brandal','Ostrow','Lemarié','Rinaldo','Vasselin','Holmberg','Delacour','Mercadier','Pauwels','Ilic'];
function refNames(){if(G.refN)return G.refN;const u=new Set(),one=()=>{let n;do{n=pick(REFF)+' '+pick(REFL)}while(u.has(n));u.add(n);return n};return G.refN={main:one(),a1:one(),a2:one(),fo:one(),var:one()}}
function showLineups(){if(!G||G.ref&&G.ref.q)return;const el=document.createElement('div');el.id='lu';const RO={GK:'Gardien',DF:'Défenseur',MF:'Milieu',FW:'Attaquant'},R=refNames(),me=G.ref&&G.ref.role,you=' (vous)';
  const col=tm=>`<div class="lu-t" style="--c:${tm.sh};--c2:${cd(tm.sh,'#0b1020')<90?'#ffd400':tm.sh}"><div class="lu-h">${flag(tm.T)}<span>${tkE(tm.T.n)}</span><small>4-3-3</small></div>${tm.pl.map(p=>`<div class="lu-p"><b>${p.num}</b><span>${tkE(p.name)}</span><i>${RO[p.role]||''}</i></div>`).join('')}</div>`;
  el.innerHTML=`<div class="lu-b"><h2>Compositions officielles</h2><div class="lu-s">${typeof hooks.wxLabel==='function'?hooks.wxLabel():''}</div><div class="lu-c">${col(G.A)}${col(G.B)}</div>
  <div class="lu-r"><span><b>Arbitre :</b> ${tkE(R.main)}${me==='main'?you:''}</span><span><b>Assistants :</b> ${tkE(R.a1)}${me==='line'?you:''}, ${tkE(R.a2)}</span><span><b>4e arbitre :</b> ${tkE(R.fo)}</span><span><b>VAR :</b> ${tkE(R.var)}${me==='var'?you:''}</span></div>
  <div class="lu-g">${hooks.TOUCH?'Touchez pour commencer':'Une touche pour commencer'}</div></div>`;
  $('#wrap').appendChild(el);document.body.classList.add('luon');G.lu={t0:performance.now(),pb:padPressed(),el};el.addEventListener('pointerdown',e=>{e.stopPropagation();endLineups()})}
function endLineups(){if(!G||!G.lu)return;const el=G.lu.el;G.lu=null;if(el)el.remove();document.body.classList.remove('luon');G.last=performance.now()}
function luTick(){const L=G&&G.lu;if(!L)return;const pp=padPressed();if(pp&&!L.pb&&performance.now()-L.t0>400){endLineups();return}L.pb=pp;if(performance.now()-L.t0>12000)endLineups()}
document.addEventListener('keydown',e=>{if(G&&G.lu&&performance.now()-G.lu.t0>300){e.preventDefault();e.stopPropagation();endLineups()}},true);
function motm(){let best=null,br=-1;for(const tm of G.teams){const gf=tm.score,ga=other(tm).score;for(const p of tm.pl){const m=hooks.MS(p);let r=hooks.pcRating(m,gf,ga,p.role==='DF'?'DF':'X');if(p.role==='GK')r+=(p.sv||0)*.45+(ga===0?.9:0)-ga*.25;if(p.rc)r-=2;r+=rnd()*.05;if(r>br){br=r;best=p}}}
  if(!best)return '';const m=hooks.MS(best),r=Math.round(clamp(br,3,10)*10)/10,d=[];if(m.g)d.push(`${m.g} but${m.g>1?'s':''}`);if(m.a)d.push(`${m.a} passe${m.a>1?'s':''} déc.`);if(best.role==='GK'&&best.sv)d.push(`${best.sv} arrêt${best.sv>1?'s':''}`);if(m.tk)d.push(`${m.tk} tacle${m.tk>1?'s':''} réussi${m.tk>1?'s':''}`);if(!d.length&&m.pa)d.push(`${m.pa} passes`);
  return `<div id="end-motm">⭐ Homme du match : <b>${tkE(best.name)}</b> (${tkE(best.team.T.n)}, n°${best.num}) · note ${r}${d.length?' · '+d.join(' · '):''}</div>`}
function banner(t,s,d){G.ban={t,s,until:G.time+d};const b=$('#ban');b.textContent=t;if(s){const m=document.createElement('small');m.textContent=s;b.appendChild(m)}b.classList.remove('hidden')}
function pwBar(ctx,x,y,c){const w=84;ctx.fillStyle='#000000b0';ctx.fillRect(x-w/2-2,y-2,w+4,10);const cl=c<.33?'#7ee0ff':c<.7?'#3aa0ff':'#7a5cff';ctx.fillStyle=cl;ctx.fillRect(x-w/2,y,w*c,6);ctx.fillStyle='#ffffffcc';for(const t of [.33,.7])ctx.fillRect(x-w/2+w*t-1,y-2,2,10);ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000a';const L=c<.33?'Passe courte':c<.7?'Passe appuyée':'Passe longue';ctx.strokeText(L,x,y-5);ctx.fillStyle=cl;ctx.fillText(L,x,y-5)}
const SHK={place:'Frappe placée',power:'Frappe puissante',low:'Ras de terre',chip:'Piqué',long:'Frappe de loin',head:'Tête',volley:'Reprise de volée',rebound:'Reprise',one:'Face à face',free:'Coup franc',pen:'Penalty'};
const HBL=['Ras du sol','Mi-hauteur','Lucarne','Trop appuyé'];
function chBar(ctx,x,y,c,lb){const w=84;ctx.fillStyle='#000000b0';ctx.fillRect(x-w/2-2,y-2,w+4,10);const cl=c<.3?'#7ee081':c<.6?'#ffd23f':c<.88?'#ff9b3a':'#ff4b3a';ctx.fillStyle=cl;ctx.fillRect(x-w/2,y,w*c,6);ctx.fillStyle='#ffffffcc';for(const t of [.3,.6,.88])ctx.fillRect(x-w/2+w*t-1,y-2,2,10);ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000a';if(!lb)return;const L=HBL[c<.3?0:c<.6?1:c<.88?2:3];ctx.strokeText(L,x,y-5);ctx.fillStyle=cl;ctx.fillText(L,x,y-5)}
function fkHud(){const A=G.fkA,b=G.ball,c=A&&(A.tm.duo?b.owner:A.tm.ctrl);if(!A||!R3.ok||!c||b.owner!==c||!c.locked||G.phase!=='play')return;
  const ch=c.charge>0?c.charge:.55,S=fkSim(c,ch);ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);
  const col=c.charge>.86?'#ff4b3a':c.charge>0?'#ffd23f':'#ffffffb0';ctx.fillStyle=col;ctx.shadowColor='#000c';ctx.shadowBlur=3;
  S.pts.forEach((p,i)=>{const[x,y,ok]=R3.proj(p[0],p[1],p[2]+.11);if(!ok)return;ctx.globalAlpha=Math.max(.25,1-i/S.pts.length*.7);ctx.beginPath();ctx.arc(x,y,c.charge>0?3.2:2.4,0,7);ctx.fill()});
  ctx.globalAlpha=1;{const[x,y,ok]=R3.proj(S.gx,S.ty,Math.min(2.3,S.F.H));if(ok){ctx.strokeStyle='#ffd23f';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.moveTo(x-14,y);ctx.lineTo(x+14,y);ctx.moveTo(x,y-14);ctx.lineTo(x,y+14);ctx.stroke()}}
  const w=Math.min(260,CW*.5),x0=CW/2-w/2,y0=CH-(hooks.TOUCH?62:58);ctx.shadowBlur=0;ctx.fillStyle='#000000b8';ctx.fillRect(x0-10,y0-18,w+20,64);
  ctx.font='800 13px "Saira Condensed",Impact,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#ffd23f';ctx.fillText('COUP FRANC · PUISSANCE',x0,y0-8);
  ctx.textAlign='right';ctx.fillStyle='#fff';ctx.fillText(c.charge>0?(c.charge<.3?'Rasant':c.charge<.6?'Enroulé':c.charge<.86?'Lucarne':'Trop fort'):'Maintiens Tir',x0+w,y0-8);
  const g=ctx.createLinearGradient(x0,0,x0+w,0);g.addColorStop(0,'#7ee081');g.addColorStop(.6,'#ffd23f');g.addColorStop(.86,'#ff9b3a');g.addColorStop(.87,'#ff4b3a');ctx.fillStyle='#ffffff22';ctx.fillRect(x0,y0,w,9);ctx.fillStyle=g;ctx.fillRect(x0,y0,w*(c.charge||0),9);
  ctx.fillStyle='#fff';ctx.fillRect(x0+w*.86-1,y0-2,2,13);
  ctx.textAlign='left';ctx.fillStyle='#cfe';ctx.font='700 11px Barlow,sans-serif';ctx.fillText('EFFET',x0,y0+24);const ex=x0+48,ew=w-48;ctx.fillStyle='#ffffff22';ctx.fillRect(ex,y0+21,ew,6);ctx.fillStyle='#3ad0ff';ctx.fillRect(ex+ew/2+Math.min(0,A.c)*ew/2,y0+21,Math.abs(A.c)*ew/2,6);ctx.fillStyle='#fff';ctx.fillRect(ex+ew/2-1,y0+18,2,12);
  ctx.textAlign='center';ctx.fillStyle='#ffffffe0';ctx.font='600 11px Barlow,sans-serif';ctx.fillText(hooks.TOUCH?'Joystick : viser (haut/bas), effet (gauche/droite) · Tir maintenu : puissance':'Haut/bas : viser · gauche/droite : effet · Tir maintenu : puissance · Passe : jouer court (Changer : autre receveur)',CW/2,y0+37);
  ctx.restore()}
function hud3d(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
  for(const[tm,,j,s=0]of G.ctl){const c=ctlP(tm,s);if(!c||tm.abs&(s+1))continue;const[x,y,ok]=R3.proj(c.x,c.y,2.9);if(!ok)continue;const col=j===1?'#3ad0ff':'#ff6b5a';
    ctx.font='700 12px Barlow,sans-serif';ctx.fillStyle=col;ctx.fillText((G.ctl.length>1||j===2?`J${j} · `:'')+c.name,x,y-6);
    if(c.charge>0){ctx.save();chBar(ctx,x,y-24,c.charge,!c.locked);ctx.restore()}else if(c.pch!=null&&G.time-c.pch>.15){ctx.save();pwBar(ctx,x,y-24,Math.min(1,(G.time-c.pch-.12)/.9));ctx.restore()}
    if(c.sta<.98){const[x2,y2]=R3.proj(c.x,c.y,0);ctx.fillStyle='#00000088';ctx.fillRect(x2-16,y2+10,32,4);ctx.fillStyle=c.sta>.5?'#7cf29a':c.sta>.25?'#f5c542':'#ff5a4a';ctx.fillRect(x2-16,y2+10,32*c.sta,4)}}
}
function offHud(){const L=G.offL;if(!L||!R3.ok||G.time-L.t>2.6)return;const a=R3.proj(L.x,0,0),c=R3.proj(L.x,PH,0),q=R3.proj(L.px,L.py,0);ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.lineWidth=3;ctx.strokeStyle='#ffd23f';ctx.shadowColor='#000a';ctx.shadowBlur=4;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();ctx.fillStyle='#ff5a4a';ctx.beginPath();ctx.arc(q[0],q[1],7,0,7);ctx.fill();ctx.font='700 15px Barlow,sans-serif';ctx.fillStyle='#ffd23f';ctx.fillText('Ligne du hors-jeu',Math.min(a[0],c[0])+8,Math.min(a[1],c[1])+18);ctx.restore()}
function penHud(){const S=G.penSel,b=G.ball;if(!G.pen||G.penDive||!R3.ok||!b.owner||!b.owner.locked)return;const tm=other(G.pen.team);if(!tm.human)return;const gx=tm.dir>0?0:PW,y=S&&S.tm===tm?S.y:0;
  ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);for(const k of[-1,0,1]){const[x,yy,ok]=R3.proj(gx,34+k*2.7,1.1);if(!ok)continue;ctx.globalAlpha=k===y?1:.45;ctx.fillStyle=k===y?'#ffd23f':'#ffffff';ctx.beginPath();ctx.arc(x,yy,k===y?11:7,0,7);ctx.fill()}
  ctx.globalAlpha=1;const w=Math.min(330,CW*.8),x0=CW/2-w/2,y0=CH-(hooks.TOUCH?64:56);ctx.fillStyle='#000000b8';ctx.fillRect(x0,y0-16,w,34);ctx.font='800 13px "Saira Condensed",Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffd23f';ctx.fillText('PENALTY · TON GARDIEN : '+(y<0?'PLONGE EN HAUT':y>0?'PLONGE EN BAS':'RESTE AU CENTRE'),CW/2,y0-5);
  ctx.fillStyle='#fff';ctx.font='600 11px Barlow,sans-serif';ctx.fillText(hooks.TOUCH?'Joystick haut ou bas pour choisir · Tacle = rester au centre':'Haut ou bas pour choisir le côté · Tacle = rester au centre',CW/2,y0+10);ctx.restore()}
function spHud(){try{penHud()}catch(e){}const S=G.spOn;if(!S||!R3.ok||S.type==='pen')return;ctx.save();ctx.setLineDash([6,6]);ctx.lineWidth=2;ctx.strokeStyle='#ffffffb0';ctx.beginPath();
  if(S.type==='gk'){const x0=S.tm.dir>0?0:PW,x1=S.tm.dir>0?16.5:PW-16.5;const pts=[[x0,13.84],[x1,13.84],[x1,54.16],[x0,54.16]];pts.forEach(([x,y],i)=>{const[a,c]=R3.proj(x,y,.05);i?ctx.lineTo(a,c):ctx.moveTo(a,c)})}
  else{const r=S.type==='throw'?2:9.15;let st=true;for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,x=S.x+Math.cos(a)*r,y=S.y+Math.sin(a)*r;if(x<-1||x>PW+1||y<-1||y>PH+1){st=true;continue}const[px,py,ok]=R3.proj(x,y,.05);if(!ok){st=true;continue}st?ctx.moveTo(px,py):ctx.lineTo(px,py);st=false}
    const[lx,ly,ok]=R3.proj(S.x,S.y,0);if(ok){ctx.setLineDash([]);ctx.font='700 12px Barlow,sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(S.type==='throw'?'2 m':'9,15 m',lx,ly+22)}}
  ctx.stroke();ctx.restore()}
function thruHud(){if(!R3.ok)return;for(const[tm,,,s=0]of G.ctl){const T=s?tm.p2.thru:tm.thru,c=s?tm.ctrl2:tm.ctrl,b=G.ball;if(!T||!c||b.owner!==c||G.phase!=='play'||c.locked)continue;const m=T.m;
  const a=R3.proj(m.x,m.y,.05),q=R3.proj(T.lp.x,T.lp.y,.05);if(!a[2]||!q[2])continue;const t=performance.now()/1000;ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.strokeStyle='#7ee081';ctx.fillStyle='#7ee081';ctx.lineWidth=3;ctx.setLineDash([7,6]);ctx.lineDashOffset=-t*30;ctx.shadowColor='#000b';ctx.shadowBlur=4;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();ctx.setLineDash([]);const an=Math.atan2(q[1]-a[1],q[0]-a[0]);ctx.beginPath();ctx.moveTo(q[0]+Math.cos(an)*9,q[1]+Math.sin(an)*9);ctx.lineTo(q[0]+Math.cos(an+2.5)*9,q[1]+Math.sin(an+2.5)*9);ctx.lineTo(q[0]+Math.cos(an-2.5)*9,q[1]+Math.sin(an-2.5)*9);ctx.fill();
  ctx.font='800 14px "Saira Condensed",Impact,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000c';const lb='Profondeur : Sprint + Passe';ctx.strokeText(lb,q[0],q[1]-14);ctx.fillText(lb,q[0],q[1]-14);ctx.restore()}}
function skHud(){spHud();offHud();try{thruHud()}catch(e){}try{fkHud()}catch(e){}const s=G.skTxt;if(!s||G.time-s.t>1.1||!R3.ok)return;const[x,y,ok]=R3.proj(s.p.x,s.p.y,3.3);if(!ok)return;ctx.save();ctx.globalAlpha=Math.min(1,(1.1-(G.time-s.t))*2);ctx.font='800 16px "Saira Condensed",Impact,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000a';ctx.strokeText(s.txt,x,y-22);ctx.fillStyle='#ffd23f';ctx.fillText(s.txt,x,y-22);ctx.restore()}
let tbMode='';function updTouch(){if(!hooks.TOUCH||!G)return;const tm=G.A,b=G.ball,att=b.owner?b.owner.team===tm:b.lastTeam===tm,m=att?'att':'def';if(m===tbMode)return;tbMode=m;const tb=$('#tb');tb.className=m+(G.meP?' me':'');if(att)K.TouchGK=false; // bouton Gardien caché avec le ballon : il ne reste pas enfoncé
  const L=att?{b1:'Passe',b2:'Lob',b3:'Tir',b4:'Geste'}:{b1:'Tacle',b2:'Presser',b3:'Glissé',b4:'Changer<small>maintenir : 2e déf.</small>'};for(const k in L)tb.querySelector('.'+k).innerHTML=L[k]}
function hudText(){skHud();updTouch();
  $('#score').textContent=`${G.A.score} - ${G.B.score}`;
  $('#clock').textContent=hooks.clkS();
  if(G.ban&&G.time>G.ban.until){G.ban=null;$('#ban').classList.add('hidden')}try{tkTick();ambTick()}catch(e){}
  if(G.comUntil&&G.time>G.comUntil){G.comUntil=0;$('#com').classList.add('hidden')}
}
/* le panneau s'ouvre toujours en haut de son contenu (scrollTop gardé d'un panneau précédent = fin de match tronquée),
   et on force le calcul de sa mise en page tout de suite, sans attendre un clic */
/* la fenêtre vit dans l'écran du match ; hors match (accueil, choix des équipes) cet écran est masqué et elle ne se verrait pas : elle passe alors dans la page */
function box(html){const bx=$('#box'),ov=$('#ov'),h=$('#match').classList.contains('hidden')?document.body:$('#wrap');if(ov.parentNode!==h)h.append(ov);bx.innerHTML=html;ov.classList.remove('hidden');bx.scrollTop=0;void ov.offsetHeight;for(const k in K)K[k]=false}
new MutationObserver(()=>document.body.classList.toggle('modal',!$('#ov').classList.contains('hidden'))).observe(document.getElementById('ov'),{attributes:true,attributeFilter:['class']});
function togglePause(){
  if(!G||G.phase==='end')return;G.paused=!G.paused;hooks.annuleTous(); // une action en cours ne part pas à la reprise
  if(G.paused){hush();try{if(crowd&&crowd.out)crowd.out.gain.setTargetAtTime(.25,AC.currentTime,.3)}catch(e){}box(`<h2>Pause</h2><p class="keys">${G.A.T.n} ${G.A.score} - ${G.B.score} ${G.B.T.n} · ${hooks.clk()}</p>${G.padMsg?`<p class="keys">🎮 ${G.padMsg}</p>`:''}<div class="btns"><button class="pri" data-a="resume">Reprendre</button><button data-a="restart">Recommencer</button>${G.teams.some(t=>t.human&&t.subs<5&&t.bench&&t.bench.length)?'<button data-a="subm">Changement</button>':''}<button data-a="quitq">Quitter le match</button></div>`);$('#box button').focus()}
  else{hooks.padReprise();audioWake(true);$('#ov').classList.add('hidden');if(document.activeElement)document.activeElement.blur();for(const k in K)K[k]=false;for(const k in E)E[k]=false;for(const o of[U,BREF])for(const k in o)delete o[k];G.padInit=0;if(G.rpS){G.rpS.pb=true;G.rpS.el=Math.min(G.rpS.el,.2)}}
}
function showEnd(){
  const A=G.A,B=G.B,po=A.st.po+B.st.po||1,pa=Math.round(A.st.po/po*100);
  const row=(l,a,b)=>`<tr><td>${a}</td><td>${l}</td><td>${b}</td></tr>`;
  let res=A.score===B.score?'Match nul':`Victoire ${A.score>B.score?A.T.n==='France'?'de la France':'de '+A.T.n:'de '+B.T.n}`;
  const ro=G.runObj||cfg.run;G.runT=null;if(G.run&&ro&&ro.ko&&A.score===B.score){G.runT=hooks.shootout(cfg.a,cfg.b);res=`Tirs au but : ${A.T.n} ${G.runT[0]} - ${G.runT[1]} ${B.T.n}`}
  if(G.forf)res=`${G.forf.T.n} n'a plus que ${G.forf.pl.length} joueurs : match arrêté, défaite sur tapis vert`;
  box(`<h2>${G.forf?'Match arrêté':G.half>2?'Fin de la prolongation':'Fin du match'}</h2><div class="fs">${flag(A.T)}<span>${A.score} - ${B.score}</span>${flag(B.T)}</div><p class="keys">${res}</p>${motm()}
  <table class="st">${row('Tirs',A.st.sh,B.st.sh)}${row('Tirs cadrés',A.st.on,B.st.on)}${row('Passes',A.st.pa,B.st.pa)}${row('Possession',pa+' %',(100-pa)+' %')}${row('Fautes',A.st.fo,B.st.fo)}${row('Cartons jaunes',A.st.yc,B.st.yc)}${row('Cartons rouges',A.st.rc,B.st.rc)}${row('Remplacements',A.subs,B.subs)}</table>
  ${G.ref?refSummary():''}
  ${G.meP?(()=>{const m=hooks.MS(G.meP),r=hooks.pcRating(m,A.score,B.score,hooks.pcRole(cfg.pc||{pos:'FW'}));return`<p class="keys"><b>${G.meP.name}</b> · note ${r} · ${m.g} but${m.g>1?'s':''} · ${m.a} passe${m.a>1?'s':''} déc. · ${m.sh} tir${m.sh>1?'s':''} · ${m.pa} passes</p>`})():''}
  ${G.run?`<div class="btns fin"><button class="pri" data-a="cont">${G.run==='car'||G.run==='pc'?'Continuer la carrière':'Continuer la compétition'}</button><button data-a="contq">Sauvegarder et quitter</button></div>`:'<div class="btns fin"><button class="pri" data-a="restart">Revanche</button><button data-a="teams">Changer d\'équipes</button><button data-a="menu">Quitter le match</button></div>'}`);
}
function subMenu(){const H=G.teams.filter(t=>t.human);let h='<h2>Changement</h2><p class="keys">Choisis le joueur qui sort. Le changement se fera au prochain arrêt de jeu (touche, corner, six mètres, coup franc, hors-jeu ou but).</p>';
  for(const tm of H){const ti=G.teams.indexOf(tm);h+=`<p class="keys"><b>${tm.T.n}</b> · ${tm.subs}/5 changements · entre : ${tm.bench.length?benchName(tm.T,tm.bench[0])+' (n°'+tm.bench[0]+')':'-'}${tm.subReq?` · demandé : ${tm.subReq.name}`:''}</p><div class="btns subl">`;
    if(tm.subs<5&&tm.bench.length)for(const p of tm.pl){if(p.role==='GK')continue;const f=Math.round((1-(p.fat||0))*100);h+=`<button data-a="subp" data-t="${ti}" data-p="${tm.pl.indexOf(p)}" class="${tm.subReq===p?'pri':''}">n°${p.num} ${p.name}<small> · forme ${f}%${p.inj?' · blessé':''}</small></button>`}
    if(tm.subReq)h+=`<button data-a="subx" data-t="${ti}">Annuler la demande</button>`;h+='</div>'}
  h+='<div class="btns"><button class="pri" data-a="resume">Reprendre</button></div>';box(h);$('#box button').focus()}
$('#box').addEventListener('click',e=>{const bt=e.target.closest('button'),a=bt?.dataset.a;if(a==='okb'){$('#ov').classList.add('hidden');return}if(a==='subm'){subMenu();return}
  if(a==='subp'&&G){const tm=G.teams[+bt.dataset.t],p=tm.pl[+bt.dataset.p];if(p){tm.subReq=p;G.skTxt={p,txt:`Changement demandé : ${p.name} sortira au prochain arrêt de jeu`,t:G.time}}subMenu();return}
  if(a==='subx'&&G){G.teams[+bt.dataset.t].subReq=null;subMenu();return}
  if(a==='quitq'&&G){box(`<h2>Quitter le match ?</h2><p class="keys">${G.run?'Le match ne sera pas comptabilisé : tu reviendras à la compétition.':'Tu reviendras au menu.'}</p><div class="btns"><button class="pri" data-a="pback">Continuer le match</button><button data-a="menu">Quitter</button></div>`);$('#box button').focus();return}
  if(a==='contq'){/* le match est joué : son résultat est enregistré comme avec « Continuer », puis retour à l'accueil */$('#box [data-a="cont"]').click();hooks.toMenu();return}
  // le match est quitté : la fenêtre se ferme, sinon elle reste ouverte sans être vue et garde la manette sur l'écran suivant
  if(a==='cont'||a==='menu'||a==='teams')$('#ov').classList.add('hidden');
  if(a==='pback'&&G){G.paused=false;togglePause();return}
  if(a==='resume')togglePause();else if(a==='restart'){hooks.RUNM=G&&G.run;hooks.RUNO=G&&G.runObj;hooks.PJ=G&&G.pj;hooks.startGame()}else if(a==='teams')hooks.toMenu('menu');else if(a==='menu'){const r=G&&G.run;if(r){hush();setG(null);cancelAnimationFrame(raf);libere3D();crowdOn(false);r==='car'?hooks.showCareer():r==='pc'?hooks.showPC():hooks.showCup()}else hooks.toMenu()}
  else if(a==='cont'&&G.run==='pc'){const sc=[G.A.score,G.B.score],ro=G.runObj,m=G.meP?Object.assign({},hooks.MS(G.meP)):{g:0,a:0,sh:0,pa:0,tk:0};hush();setG(null);cancelAnimationFrame(raf);libere3D();crowdOn(false);hooks.pcResult(cfg.pc,ro,sc,m);hooks.showPC()}
  else if(a==='cont'){const sc=[G.A.score,G.B.score,G.runT,G.half>2],car=G.run==='car',ro=G.runObj,pj=G.pj,nm=Object.entries(G.sc||{}).flatMap(([n,k])=>Array(k).fill(n));hush();setG(null);cancelAnimationFrame(raf);libere3D();crowdOn(false);if(car)hooks.careerResult(sc,ro,nm);else if(pj){hooks.duoRes(cfg.run,pj.k,sc,pj.a);hooks.showCup()}else{hooks.recordRound(cfg.run,sc);hooks.showCup()}}});
$('#pauseBtn').addEventListener('click',e=>{e.currentTarget.blur();togglePause()});
function toggleFS(){const d=document,el=d.documentElement;try{if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{const r=(el.requestFullscreen||el.webkitRequestFullscreen);if(r){const pr=r.call(el);if(pr&&pr.catch)pr.catch(()=>{})}}}catch(e){}}
$('#fsBtn').addEventListener('click',e=>{e.currentTarget.blur();toggleFS()});
if(!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)||/iPhone|iPod/.test(navigator.userAgent))$('#fsBtn').style.display='none';
/* iPhone : Safari n'accorde le plein écran qu'aux vidéos ; on explique l'ajout à l'écran d'accueil tant que le jeu tourne dans le navigateur */
if(/iPhone|iPod/.test(navigator.userAgent)&&!navigator.standalone&&!matchMedia('(display-mode:standalone)').matches&&window.top===window){let vu=null;try{vu=localStorage.getItem('f2a-a2hs')}catch(e){}
  if(!vu){$('#a2hs').classList.remove('hidden');$('#a2hs button').addEventListener('click',()=>{$('#a2hs').classList.add('hidden');try{localStorage.setItem('f2a-a2hs','1')}catch(e){}})}}
addEventListener('keydown',()=>{try{audio()}catch(e){}},true);addEventListener('mousedown',()=>{try{audio()}catch(e){}},true);
addEventListener('fullscreenchange',()=>setTimeout(()=>{try{resize()}catch(e){}},60));addEventListener('webkitfullscreenchange',()=>setTimeout(()=>{try{resize()}catch(e){}},60));
$('#tacBtn').addEventListener('click',e=>{e.currentTarget.blur();if(G)cycleTac(G.A)});
$('#vBtn').addEventListener('click',e=>{setVoiceOn(!voiceOn);e.currentTarget.setAttribute('aria-pressed',voiceOn);e.currentTarget.innerHTML=voiceOn?'🎙<span class="lb"> Voix</span>':'🤐<span class="lb"> Sans voix</span>';e.currentTarget.blur();if(!voiceOn)hush()});
$('#sndBtn').addEventListener('click',e=>{setSnd(!snd);e.currentTarget.setAttribute('aria-pressed',snd);e.currentTarget.innerHTML=snd?'🔊<span class="lb"> Son</span>':'🔇<span class="lb"> Muet</span>';e.currentTarget.blur();audio();crowdOn(snd&&G&&G.phase!=='end')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.paused&&G.phase!=='end')togglePause()});
for(const ev of['pointerdown','touchend','keydown'])addEventListener(ev,()=>{if(G&&AC&&AC.state!=='running')audioWake(true)},true);
{
  // iOS : seul preventDefault() sur touchstart empêche la loupe et le zoom d'un appui long (pointerdown ne suffit pas)
  $('#match').addEventListener('touchstart',e=>{if(e.cancelable&&e.target.closest('#tc,#wrap>canvas'))e.preventDefault()},{passive:false});
  const jz=$('#jz'),jb=$('#jb'),jk=$('#jk'),R=50;
  const mv=e=>{let dx=e.clientX-hooks.TJ.ox,dy=e.clientY-hooks.TJ.oy;const m=Math.hypot(dx,dy);if(m>R){dx*=R/m;dy*=R/m}jk.style.transform=`translate(${dx}px,${dy}px)`;const n=Math.hypot(dx,dy)/R;hooks.TJ.x=n<.15?0:dx/R;hooks.TJ.y=n<.15?0:dy/R};
  jz.addEventListener('pointerdown',e=>{e.preventDefault();audio();hooks.TJ.id=e.pointerId;hooks.TJ.on=true;hooks.TJ.ox=e.clientX;hooks.TJ.oy=e.clientY;const r=jz.getBoundingClientRect();jb.style.left=(e.clientX-r.left)+'px';jb.style.top=(e.clientY-r.top)+'px';jb.style.display='block';$('#jh').style.display='none';try{jz.setPointerCapture(e.pointerId)}catch(_){}mv(e)});
  jz.addEventListener('pointermove',e=>{if(e.pointerId===hooks.TJ.id)mv(e)});
  const end=e=>{if(e.pointerId!==hooks.TJ.id)return;hooks.TJ.on=false;hooks.TJ.x=hooks.TJ.y=0;hooks.TJ.id=null;jb.style.display='none';jk.style.transform=''};
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>jz.addEventListener(t,end));
  document.querySelectorAll('#tb button').forEach(b=>{const k=b.dataset.k;
    // doigt qui tient le bouton (le dernier posé). Seul son pointerup est un relâchement ; la capture perdue juste après n'a plus d'effet
    let doigt=null;
    b.addEventListener('pointerdown',e=>{e.preventDefault();audio();doigt=e.pointerId;appui(k,e.timeStamp);b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const fin=f=>e=>{if(e.pointerId!==doigt)return;doigt=null;f(e);b.classList.remove('on')},annule=fin(()=>hooks.annuleTouche(k));
    b.addEventListener('pointerup',fin(e=>{if(K[k])relache(k,e.timeStamp)}));
    b.addEventListener('pointercancel',annule);b.addEventListener('lostpointercapture',annule);
    b.addEventListener('contextmenu',e=>e.preventDefault())});
}
/* ---------- manettes (Gamepad API, PS4) ---------- */
const GP=[{x:0,y:0},{x:0,y:0}],PADPREV=[[],[]];let padUIprev=[],padNavT=0;

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setTbMode(v){ tbMode = v; return v; }
export function setPadUIprev(v){ padUIprev = v; return v; }
export function setPadNavT(v){ padNavT = v; return v; }

/* ---------- TV4 : volet TV (« wipe ») aux couleurs de l'équipe ----------
   Trois bandes obliques (couleur du maillot, jaune F2A, bandeau sombre avec le logo) balaient l'image de gauche à droite.
   L'écran est entièrement couvert à mi-course : mid() y fait la coupure (entrée du ralenti, retour au coup d'envoi).
   Mouvement réduit demandé par le système, ou pas de #wrap : coupure immédiate sans animation. */
let TVW_CSS=false;
function tvWipe(tm,mid,label){const w=document.getElementById('wrap'),go=()=>{try{mid&&mid()}catch(e){console.warn('tvWipe',e)}};
  if(!w||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){go();return}
  if(!TVW_CSS){TVW_CSS=true;const st=document.createElement('style');st.textContent=`.tvw{position:absolute;inset:0;z-index:27;pointer-events:none;overflow:hidden}
.tvw i{position:absolute;top:-20%;bottom:-20%;left:0;width:150%;transform:translateX(-160%) skewX(-18deg);animation:tvw .5s cubic-bezier(.7,0,.3,1) forwards}
.tvw i:nth-child(1){left:16%}.tvw i:nth-child(2){left:8%;animation-delay:.04s}.tvw i:nth-child(3){animation-delay:.08s;display:flex;align-items:center;justify-content:center}
.tvw b{transform:skewX(18deg);font:900 clamp(22px,5vw,54px)/1 "Saira Condensed",Impact,sans-serif;letter-spacing:.06em;color:#fff}.tvw b em{color:#ffd400;font-style:normal}
@keyframes tvw{0%{transform:translateX(-160%) skewX(-18deg)}46%,54%{transform:translateX(-25%) skewX(-18deg)}100%{transform:translateX(130%) skewX(-18deg)}}`;document.head.appendChild(st)}
  const c=(tm&&tm.sh)||'#e0161b',el=document.createElement('div');el.className='tvw';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<i style="background:${c}"></i><i style="background:#ffd400"></i><i style="background:#0b1020"><b><em>F2A</em> ${label?tkE(label):'ARENA'}</b></i>`;
  w.appendChild(el);setTimeout(go,300);setTimeout(()=>el.remove(),720)}
provideHooks({ get tvWipe() { return tvWipe; } });

export { tvWipe, tvOn, tvApply, tkE, ticker, tkScore, tkSub, ambTick, tkTick, REFF, REFL, refNames, showLineups, endLineups, luTick, motm, banner, pwBar, SHK, HBL, chBar, fkHud, hud3d, offHud, penHud, spHud, thruHud, skHud, tbMode, updTouch, hudText, box, togglePause, showEnd, subMenu, toggleFS, GP, PADPREV, padUIprev, padNavT };
