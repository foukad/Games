/* Rendu : Three.js (R3 / initR3 : stade, pelouse, éclairage, météo, foule, caméra de match) et rendu 2D de secours. */
import { hooks, provideHooks } from '../core/state.js';
import { $, clamp, dist, rnd } from '../core/utils.js';
import { GY0, GY1, PH, PW } from '../config/constants.js';
import { G, cfg, ctlP } from '../core/state.js';
import { FLG, cd, hx } from '../data/teams.js';
import { gkBras, hmAnchor, hmIK } from '../animation/ik.js';
import { ADBG, HM, MX, b64buf, mxAim, mxPlay, mxUpdate } from '../animation/mixer.js';
import { PERF } from '../core/perf.js';
import { BDBG } from '../physics/ball.js';
import { fuseDecor, hmBuild, hmLibere } from './playerMesh.js';
import { goalFx } from './goalFx.js';
import { refCam, rpCam, bcastAim, bcastZoom, bcastZoomStep, bcastSpring, bcastPose, cornerCadre, applyShake, restoreShake, shakeWatch } from './camera.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get R3() { return R3; },
  get draw() { return draw; },
  get flashes() { return flashes; }
});

/* ---------- render ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');let S=24,DPR=1,CW=0,CH=0,noiseP=null,crowdP=null;const cam={x:52.5,y:34};
const TY=.6,ZK=.9;
const SKIN=['#f1c9a5','#e0ac69','#c68642','#8d5524','#5c3a21','#d9a27a','#3b2414'];
const FANC=['#e8e2d6','#c0392b','#2c6fbb','#f1c40f','#27ae60','#ffffff','#8e44ad','#e67e22','#30343a','#ffd23f'];
const FANS=Array.from({length:260},()=>({x:-14+rnd()*133,h:.6+rnd()*8.8,c:FANC[(rnd()*FANC.length)|0],ph:rnd()*6.3,s:rnd()}));
FANS.sort((a,b)=>b.h-a.h);
let FX=[];
function mkPat(w,h,m,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const p=ctx.createPattern(c,'repeat');try{p.setTransform(new DOMMatrix().scale(m/w))}catch(e){}return p}
function resize(){
  const r=$('#wrap').getBoundingClientRect();if(!r.width||!r.height)return;DPR=Math.min(2,devicePixelRatio||1);CW=r.width;CH=r.height;
  {const w=Math.round(CW*DPR),h=Math.round(CH*DPR);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}if(R3.ok)R3.resize();
  let vw=hooks.TOUCH||CW<900?30:46;S=CW/vw;if(CH/(S*TY)<22)S=CH/(22*TY);
  if(!noiseP){
    noiseP=mkPat(128,128,5,(c,w,h)=>{const d=c.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){const v=rnd()<.5;d.data[i]=v?0:200;d.data[i+1]=v?30:255;d.data[i+2]=v?0:150;d.data[i+3]=rnd()*26}c.putImageData(d,0,0)});
    crowdP=mkPat(80,80,7,(c,w,h)=>{c.fillStyle='#1b2027';c.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=10){c.fillStyle='#2b313a';c.fillRect(0,y+8,w,2);for(let x=0;x<w;x+=5){c.fillStyle=FANC[(rnd()*FANC.length)|0];c.beginPath();c.arc(x+2.5,y+4+rnd()*1.5,2.2,0,7);c.fill()}}});
  }
}
new ResizeObserver(()=>requestAnimationFrame(()=>{if(G)resize()})).observe($('#wrap'));
const SX=x=>CW/2+(x-cam.x)*S, SY=(y,z)=>CH/2+(y-cam.y)*S*TY-(z||0)*S*ZK;
function worldT(){ctx.setTransform(DPR*S,0,0,DPR*S*TY,DPR*(CW/2-cam.x*S),DPR*(CH/2-cam.y*S*TY))}
function facadeT(){ctx.setTransform(DPR*S,0,0,DPR*S*ZK,DPR*SX(0),DPR*SY(-10.5,0))}
function drawWorld(){
  worldT();
  ctx.fillStyle=crowdP;ctx.fillRect(-30,-11,165,110);
  ctx.fillStyle='#0d1117';ctx.fillRect(-9.5,-9.5,124,1.2);ctx.fillRect(-9.5,76.3,124,1.2);ctx.fillRect(-9.5,-9.5,1.2,87);ctx.fillRect(113.3,-9.5,1.2,87);
  ctx.fillStyle='#226b38';ctx.fillRect(-8.3,-8.3,121.6,84.6);
  for(let i=0;i<20;i++){ctx.fillStyle=i%2?'#2f914b':'#298443';ctx.fillRect(i*PW/20,-3,PW/20+.02,PH+6)}
  ctx.fillStyle=noiseP;ctx.fillRect(-8.3,-8.3,121.6,84.6);
  ctx.strokeStyle='#ffffffe6';ctx.lineWidth=.14;ctx.fillStyle='#ffffffe6';
  ctx.strokeRect(0,0,PW,PH);ctx.beginPath();ctx.moveTo(52.5,0);ctx.lineTo(52.5,PH);ctx.stroke();
  ctx.beginPath();ctx.arc(52.5,34,9.15,0,7);ctx.stroke();ctx.beginPath();ctx.arc(52.5,34,.25,0,7);ctx.fill();
  for(const[x,s]of[[0,1],[PW,-1]]){
    ctx.strokeRect(s>0?0:PW-16.5,34-20.16,16.5,40.32);ctx.strokeRect(s>0?0:PW-5.5,34-9.16,5.5,18.32);
    ctx.beginPath();ctx.arc(x+s*11,34,.25,0,7);ctx.fill();
    ctx.beginPath();if(s>0)ctx.arc(11,34,9.15,-.927,.927);else ctx.arc(94,34,9.15,Math.PI-.927,Math.PI+.927);ctx.stroke();
  }
  for(const[x,y,a]of[[0,0,0],[PW,0,Math.PI/2],[PW,PH,Math.PI],[0,PH,-Math.PI/2]]){ctx.beginPath();ctx.arc(x,y,1,a,a+Math.PI/2);ctx.stroke()}
  // panneaux pub côté proche (à plat) et côtés
  ctx.fillStyle='#0b2236';ctx.fillRect(0,PH+5.2,PW,1.1);ctx.fillRect(-7.2,4,1,60);ctx.fillRect(PW+6.2,4,1,60);
  // tribune du fond, debout
  facadeT();
  ctx.fillStyle=crowdP;ctx.fillRect(-30,-11,165,11);
  const t=G.time,ex=G.ex||0,x0=cam.x-CW/S/2-2,x1=cam.x+CW/S/2+2;
  for(const f of FANS){if(f.x<x0||f.x>x1)continue;
    const wave=G.wave!=null&&Math.abs(f.x-G.wave)<3?.5:0;
    const j=Math.max(wave,(ex*.45+.02)*Math.abs(Math.sin(t*(7+f.s*3)+f.ph)));const y=-f.h-j;
    ctx.fillStyle=f.c;ctx.fillRect(f.x-.2,y-.1,.4,.5);ctx.fillStyle='#e0ac69';ctx.beginPath();ctx.arc(f.x,y-.32,.17,0,7);ctx.fill();
    if(ex>.45||wave){ctx.strokeStyle=f.c;ctx.lineWidth=.1;ctx.beginPath();ctx.moveTo(f.x-.2,y);ctx.lineTo(f.x-.35,y-.75);ctx.moveTo(f.x+.2,y);ctx.lineTo(f.x+.35,y-.75);ctx.stroke()}}
  for(const g of G.flags||[]){if(g.x<x0-6||g.x>x1+6)continue;const w=Math.sin(t*4+g.x)*.4;ctx.fillStyle=g.c1;ctx.beginPath();ctx.moveTo(g.x,-g.h);ctx.quadraticCurveTo(g.x+1.5,-g.h-1.3+w,g.x+3,-g.h-.6);ctx.lineTo(g.x+3,-g.h+.9);ctx.quadraticCurveTo(g.x+1.5,-g.h+.3+w,g.x,-g.h+1.4);ctx.fill();ctx.fillStyle=g.c2;ctx.fillRect(g.x+1.1,-g.h-.35+w*.5,.8,1.2)}
  for(const p of FX){if(p.k==='smoke'){ctx.fillStyle=`rgba(200,200,205,${Math.min(.35,p.l*.12)})`;ctx.beginPath();ctx.arc(p.x,-p.h,p.r,0,7);ctx.fill()}
    else if(p.k==='flare'){const r=.5+rnd()*.35;const g=ctx.createRadialGradient(p.x,-p.h,0,p.x,-p.h,r*2.2);g.addColorStop(0,'#fff6d0');g.addColorStop(.3,p.c);g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,-p.h,r*2.2,0,7);ctx.fill()}
    else if(p.k==='flash'){ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,-p.h,.22,0,7);ctx.fill()}}
  ctx.fillStyle='#0b2236';ctx.fillRect(-12,-1.1,129,1.1);ctx.font='800 .8px "Saira Condensed",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(let x=7;x<PW;x+=15){ctx.fillStyle=(x/15|0)%2?'#ffd23f':'#ffffff';ctx.fillText('F2A FOOTBALL ARENA 27',x,-.55,13)}
  ctx.fillStyle='#00000099';ctx.fillRect(-30,-11.6,165,.8);
}
function goalNet(s,front){
  const x=s>0?0:PW,d=2.2,hb=1.9,H=2.44,n=G.net&&G.net.s===s?G.net:null,age=n?G.time-n.t:9,amp=n&&age<1.4?.55*Math.exp(-age*2.5)*Math.cos(age*14):0;
  const P=(xx,y,z)=>[SX(xx)+(SX(xx)-CW/2)*z*.09,SY(y,z)];
  const back=(y,z)=>{let dx=d;if(amp){const k=Math.exp(-((y-n.y)**2)/3-((z-Math.min(n.z,2))**2)/1.5);dx+=amp*k}return P(x-s*dx,y,z*(hb/H))};
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.lineWidth=Math.max(.6,S*.03);
  if(!front){
    ctx.fillStyle='#ffffff12';ctx.beginPath();let q=back(GY0,0);ctx.moveTo(...q);for(const[y,z]of[[GY1,0],[GY1,H],[GY0,H]]){q=back(y,z);ctx.lineTo(...q)}ctx.fill();
    ctx.strokeStyle='#ffffff55';ctx.beginPath();
    for(let y=GY0;y<=GY1+.01;y+=.45){for(let z=0;z<=H;z+=.3){const q=back(y,z);z?ctx.lineTo(...q):ctx.moveTo(...q)}}
    for(let z=0;z<=H+.01;z+=.4){for(let y=GY0;y<=GY1+.01;y+=.3){const q=back(y,z);y===GY0?ctx.moveTo(...q):ctx.lineTo(...q)}}
    ctx.stroke();
    // côté du fond (y=GY0)
    ctx.beginPath();for(let k=0;k<=d+.01;k+=.4){ctx.moveTo(...P(x-s*k,GY0,0));ctx.lineTo(...P(x-s*k,GY0,H-(H-hb)*k/d))}ctx.stroke();
    // poteau lointain
    post(x,GY0);
  }else{
    ctx.strokeStyle='#ffffff55';ctx.beginPath();for(let k=0;k<=d+.01;k+=.4){ctx.moveTo(...P(x-s*k,GY1,0));ctx.lineTo(...P(x-s*k,GY1,H-(H-hb)*k/d))}
    for(let y=GY0;y<=GY1+.01;y+=.45){ctx.moveTo(...P(x,y,H));ctx.lineTo(...back(y,H))}ctx.stroke();
    ctx.strokeStyle='#ffffffaa';ctx.beginPath();ctx.moveTo(...P(x,GY0,H));ctx.lineTo(...back(GY0,H));ctx.lineTo(...back(GY1,H));ctx.lineTo(...P(x,GY1,H));ctx.stroke();
    post(x,GY1);
    ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(2.5,S*.15);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...P(x,GY0,H));ctx.lineTo(...P(x,GY1,H));ctx.stroke();ctx.lineCap='butt';
  }
}
function post(x,y){const a=[SX(x),SY(y,0)],b=[SX(x)+(SX(x)-CW/2)*2.44*.09,SY(y,2.44)];ctx.strokeStyle='#00000044';ctx.lineWidth=Math.max(2,S*.12);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(a[0]+S*1.6,a[1]+S*TY*.6);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2.5,S*.15);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.lineCap='butt'}
function shadowPl(p){ctx.fillStyle='#00000038';ctx.beginPath();ctx.ellipse(p.x+.75,p.y+.35,1.05,.32,.35,0,7);ctx.fill();ctx.fillStyle='#0000001c';ctx.beginPath();ctx.ellipse(p.x-.7,p.y+.4,.95,.3,-.35,0,7);ctx.fill()}
function limb(x1,y1,x2,y2,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function drawPl(p,dt){
  const tm=p.team,gk=p.role==='GK',sh=gk?tm.gkc:tm.sh,so=gk?'#1a1a1a':tm.so,sk=SKIN[(p.i*5+tm.T.c.charCodeAt(0))%SKIN.length];
  const sp=Math.hypot(p.vx,p.vy);p.ph=(p.ph||0)+sp*dt*2.4;const sw=Math.sin(p.ph)*Math.min(1,sp/2.5);
  let jump=0;if(G.cel===tm&&G.phase==='goal')jump=Math.abs(Math.sin(G.time*6+p.i))*.5;
  const side=Math.abs(p.fx)>.55,dir=p.fx<0?-1:1,back=!side&&p.fy<0;
  ctx.setTransform(DPR*S*1.12,0,0,DPR*S*ZK*1.12,DPR*SX(p.x),DPR*SY(p.y,jump));
  ctx.lineCap='round';
  if(p.stun>0||p.slide>0){ctx.translate(0,-.15);ctx.rotate(dir*1.35);ctx.globalAlpha=.85}
  const sock=gk?'#222':sh;
  if(side){
    for(const s of[-1,1]){const fx=sw*s*.34*dir,lift=Math.max(0,sw*s)*.1,kx=(fx*.5)+dir*.07;const shade=s<0?.75:1;ctx.globalAlpha*=1;
      limb(0,-.9,kx,-.48-lift*.5,.15,s<0?shadeC(sk):sk);limb(kx,-.48-lift*.5,fx,-.1-lift,.13,s<0?shadeC(sock):sock);
      ctx.fillStyle='#111';ctx.beginPath();ctx.ellipse(fx+dir*.06,-.06-lift,.12,.06,0,0,7);ctx.fill()}
    limb(0,-1.38,-sw*.24*dir,-1.0,.11,shadeC(sk));
    ctx.fillStyle=so;rr(-.13,-1.02,.26,.26,.05);
    ctx.fillStyle=sh;rr(-.15,-1.5,.3,.54,.1);pattern(tm,gk,-.15,-1.5,.3,.54);
    limb(0,-1.38,sw*.24*dir,-1.0,.11,sk);ctx.fillStyle=sh;ctx.beginPath();ctx.arc(sw*.06*dir,-1.36,.09,0,7);ctx.fill();
    if(gk){ctx.fillStyle='#eee';ctx.beginPath();ctx.arc(sw*.24*dir,-1,.07,0,7);ctx.fill()}
    ctx.fillStyle=sk;ctx.beginPath();ctx.arc(dir*.02,-1.66,.13,0,7);ctx.fill();
    ctx.fillStyle=p.hair;ctx.beginPath();ctx.arc(-dir*.015,-1.69,.13,dir>0?Math.PI*.55:-Math.PI*.45,dir>0?Math.PI*1.95:Math.PI*.95);ctx.fill();
  }else{
    for(const s of[-1,1]){const lift=Math.max(0,sw*s)*.16;limb(s*.09,-.9,s*.1,-.48-lift*.5,.14,sk);limb(s*.1,-.48-lift*.5,s*.1,-.1-lift,.13,sock);
      ctx.fillStyle='#111';ctx.beginPath();ctx.ellipse(s*.1,-.06-lift,.08,.06,0,0,7);ctx.fill()}
    ctx.fillStyle=so;rr(-.19,-1.02,.38,.26,.05);
    for(const s of[-1,1]){const sw2=sw*s*.08;limb(s*.24,-1.38,s*.29+sw2,-1.0,.1,sk);ctx.fillStyle=sh;ctx.beginPath();ctx.arc(s*.23,-1.38,.09,0,7);ctx.fill();if(gk){ctx.fillStyle='#eee';ctx.beginPath();ctx.arc(s*.29+sw2,-.98,.07,0,7);ctx.fill()}}
    ctx.fillStyle=sh;rr(-.22,-1.5,.44,.54,.1);pattern(tm,gk,-.22,-1.5,.44,.54);
    if(back){ctx.fillStyle=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';ctx.font='800 .3px "Saira Condensed",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.num,0,-1.22)}
    else{ctx.fillStyle=so;ctx.beginPath();ctx.arc(-.1,-1.38,.035,0,7);ctx.fill()}
    ctx.fillStyle=sk;ctx.beginPath();ctx.arc(0,-1.66,.13,0,7);ctx.fill();
    ctx.fillStyle=p.hair;ctx.beginPath();if(back)ctx.arc(0,-1.67,.135,0,7);else ctx.arc(0,-1.69,.135,Math.PI*1.05,Math.PI*1.95);ctx.fill();
  }
  ctx.globalAlpha=1;ctx.lineCap='butt';
}
const shadeC=c=>{const h=hx(c);return`rgb(${h.map(v=>v*.78|0).join(',')})`};
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.fill()}
function pattern(tm,gk,x,y,w,h){if(!tm.pat||gk)return;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();if(tm.pat==='str'){ctx.fillStyle=tm.pc;for(let k=x+.04;k<x+w;k+=.12)ctx.fillRect(k,y,.05,h)}else{ctx.fillStyle='#e21d2a';for(let i=0;i*.08<w;i++)for(let j=0;j*.08<h;j++)if((i+j)%2===0)ctx.fillRect(x+i*.08,y+j*.08,.08,.08)}ctx.restore()}
function drawBall(b,dt){
  const sp=Math.hypot(b.vx,b.vy);b.rot=(b.rot||0)+sp*dt/.22;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const x=SX(b.x),y=SY(b.y,b.z+.3),r=Math.max(3,S*.3);
  if(!b.owner&&sp>15){ctx.strokeStyle='#ffffff40';ctx.lineWidth=r*1.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-b.vx*.04*S,y-b.vy*.04*S*TY+b.vz*.04*S*ZK);ctx.stroke();ctx.lineCap='butt'}
  const g=ctx.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#bfc3c9');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
  const ang=Math.atan2(b.vy,b.vx);ctx.fillStyle='#22262b';
  for(let k=0;k<3;k++){const o=Math.sin(b.rot+k*2.1)*r*.55;if(Math.cos(b.rot+k*2.1)<-.2)continue;ctx.beginPath();ctx.arc(x+Math.cos(ang)*o+Math.cos(ang+1.57)*(k-1)*r*.45,y+Math.sin(ang)*o*TY+Math.sin(ang+1.57)*(k-1)*r*.45,r*.22,0,7);ctx.fill()}
}
function drawMini(){
  const mw=document.documentElement.classList.contains('tv')?Math.round(CW<1200?150:Math.max(170,CW*.15)):CW<520?Math.max(76,Math.round(CW*.22)):hooks.TOUCH||CW<700?112:CW>1600?200:160,mh=mw*68/105,x0=CW-mw-10,y0=10,k=mw/105;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='#03100acc';ctx.fillRect(x0-4,y0-4,mw+8,mh+8);ctx.strokeStyle='#ffffff99';ctx.lineWidth=1;ctx.strokeRect(x0,y0,mw,mh);
  ctx.beginPath();ctx.moveTo(x0+mw/2,y0);ctx.lineTo(x0+mw/2,y0+mh);ctx.stroke();ctx.strokeRect(x0,y0+(34-20.16)*k,16.5*k,40.32*k);ctx.strokeRect(x0+mw-16.5*k,y0+(34-20.16)*k,16.5*k,40.32*k);
  for(const tm of G.teams){for(const p of tm.pl){ctx.fillStyle=p.role==='GK'?tm.gkc:tm.sh;ctx.beginPath();ctx.arc(x0+p.x*k,y0+p.y*k,2.6,0,7);ctx.fill();ctx.strokeStyle='#000a';ctx.stroke()}}
  for(const[tm,,j,s=0]of G.ctl){const c=ctlP(tm,s);if(c){ctx.strokeStyle=j===1?'#3ad0ff':'#ff6b5a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x0+c.x*k,y0+c.y*k,4.5,0,7);ctx.stroke()}}
  const b=G.ball;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x0+b.x*k,y0+b.y*k,2.4,0,7);ctx.fill();
  if(R3.ok)return;const vw=CW/S,vh=CH/(S*TY);ctx.strokeStyle='#ffd23f';ctx.lineWidth=1;ctx.strokeRect(x0+(cam.x-vw/2)*k,y0+(cam.y-vh/2)*k,vw*k,vh*k);
}
function updFX(dt){
  for(const p of FX){p.l-=dt;if(p.k==='smoke'){p.h+=dt*1.2;p.x+=dt*.6;p.r+=dt*.5}else if(p.k==='flare'&&rnd()<dt*6)FX.push({k:'smoke',x:p.x,h:p.h+.5,r:.6,l:3})}
  FX=FX.filter(p=>p.l>0);if(FX.length>400)FX.splice(0,FX.length-400);
  if(G.wave!=null){G.wave+=dt*14;if(G.wave>125)G.wave=null}
}
function flashes(n){if(R3.ok)return R3.flash(n);for(let i=0;i<n;i++)FX.push({k:'flash',x:cam.x+(rnd()-.5)*CW/S,h:1+rnd()*8.5,l:.05+rnd()*.12})}
function flares(tm){if(R3.ok)return R3.flare(tm);for(let i=0;i<6;i++)FX.push({k:'flare',x:cam.x+(rnd()-.5)*CW/S*1.2,h:1+rnd()*7,l:4+rnd()*2,c:rnd()<.5?'#ff3b1f':'#ffb300'})}
/* ---------- rendu 3D (Three.js) ---------- */
const R3={ok:false};let BALL3D=null;
/* libère le rendu du match (match suivant ou retour aux menus) ; les fonctions de R3 gardent toute la scène, on les retire aussi */
function libere3D(){if(!R3.ok)return;R3.dispose();for(const k in R3)if(k!=='noGL')delete R3[k];R3.ok=false}
function initR3(){
  if(R3.ok)return true;if(!window.THREE)return false;
  try{
  const T=THREE,tv=R3.tv=TV();
  const old=$('#gl'),gl=old.cloneNode();old.replaceWith(gl);
  /* diagnostic seulement : Three.js gère déjà la perte et le retour du contexte */
  for(const k of['lost','restored','creationerror'])gl.addEventListener('webglcontext'+k,e=>{if(k==='lost'&&gl.jete)return;PERF.ctx.push({t:G?+G.time.toFixed(1):0,k,m:e.statusMessage||''});if(PERF.ctx.length>20)PERF.ctx.shift();console.warn('WebGL',k,e.statusMessage||'')});
 
  const rd=new T.WebGLRenderer({canvas:gl,antialias:!ECO(),powerPreference:'high-performance'});
  rd.setPixelRatio(Math.min(2,devicePixelRatio||1));rd.outputColorSpace=T.SRGBColorSpace;rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.1;rd.shadowMap.enabled=!tv;rd.shadowMap.type=ECO()?T.BasicShadowMap:T.PCFSoftShadowMap;
  const sc=new T.Scene();R3.sc=sc;sc.background=new T.Color(0x060a14);sc.fog=new T.Fog(0x060a14,110,260);
  const cam=new T.PerspectiveCamera(32,1,.5,500);R3.cam=cam;
  /* r170 : post-traitement (sauf mode Éco, qui garde le rendu direct pour la télé) : rendu HDR anti-crénelé (MSAA x4),
     halo très léger sur ce qui dépasse le blanc (projecteurs, reflets forts), puis tone mapping + sRGB (OutputPass). */
  let fx=null;if(!ECO()){try{const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4});fx=new T.EffectComposer(rd,rt);fx.addPass(new T.RenderPass(sc,cam));
    const bl=new T.UnrealBloomPass(new T.Vector2(256,256),.28,.35,.92);fx.addPass(bl);fx.addPass(new T.OutputPass());R3.fx=fx;R3.bloom=bl}catch(e){console.warn('postfx',e);fx=null}}
  {const rc=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),v=new T.Vector3(),n=new T.Vector2();R3.pick=(cx,cy)=>{const el=document.getElementById('gl'),r=el.getBoundingClientRect();n.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);rc.setFromCamera(n,cam);if(!rc.ray.intersectPlane(pl,v))return null;return{x:v.x+52.5,y:v.z+34}}}
  const W=(x,y,z=0)=>new T.Vector3(x-52.5,z,y-34);
  const MATS=new Map();const lam=(c,o)=>{const k=c+(o?JSON.stringify(o):'');if(!MATS.has(k))MATS.set(k,new T.MeshLambertMaterial(Object.assign({color:c},o||{})));return MATS.get(k)};
  const ctex=(w,h,fn,rx,ry)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=tv?2:rd.capabilities.getMaxAnisotropy();if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry||1)}t.canvas=c;return t};
  const glow=ctex(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,250,225,.7)');g.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
  const soft=ctex(64,64,(c,w,h)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});
  // lumières
  const hemi=new T.HemisphereLight(0xc8d8ff,0x203a20,.62*T.LI);sc.add(hemi);
  const sun=new T.DirectionalLight(0xfff6e8,.85*T.LI);sun.castShadow=!tv;R3.sun=sun;const sm=ECO()?1024:!hooks.TOUCH&&rd.capabilities.maxTextureSize>=8192?4096:2048;sun.shadow.mapSize.set(sm,sm);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:10,far:140});sun.shadow.bias=-.0003;sun.shadow.normalBias=.02;sc.add(sun);sc.add(sun.target);R3.sunOff=new T.Vector3(22,55,18);R3.sunDir=new T.Vector3();
  const fill=new T.DirectionalLight(0xdde6ff,.35*T.LI);fill.position.set(-40,50,-30);sc.add(fill);
  /* projecteurs des 3 autres pylônes (sans ombre), éteints le jour ; pas en mode Éco (télé) */
  const flood=ECO()?[]:[[PW+14,-16],[-14,PH+16],[PW+14,PH+16]].map(([x,y])=>{const l=new T.DirectionalLight(0xfff4e0,0);l.position.copy(W(x,y,41));l.target.position.copy(W(52.5,34,0));sc.add(l);sc.add(l.target);return l});
  // pelouse
  const grass=ctex(tv?1024:2048,tv?695:1390,(c,w,h)=>{const k=w/115,k0=k;c.fillStyle='#1e5e32';c.fillRect(0,0,w,h);
    for(let i=0;i<20;i++){c.fillStyle=i%2?'#2e8a46':'#277a3e';c.fillRect((5+i*PW/20)*k,0,PW/20*k+1,h)}
    for(let i=0;i<9;i++){c.fillStyle=i%2?'#ffffff08':'#00000008';c.fillRect(0,(5+i*PH/9)*k,w,PH/9*k)}
    const d=c.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){const n=(rnd()-.5)*22;a[i]+=n*.6;a[i+1]+=n;a[i+2]+=n*.4}c.putImageData(d,0,0);
    for(let k=0;k<900;k++){const gx=rnd()<.5?5+rnd()*6:5+PW-rnd()*6,gy=5+34+(rnd()-.5)*(k%3?10:18);c.fillStyle=`rgba(${110+rnd()*30|0},${95+rnd()*20|0},55,${.08+rnd()*.12})`;c.beginPath();c.arc(gx*k0,gy*k0,(.15+rnd()*.5)*k0,0,7);c.fill()}
    for(const[x,y,r]of[[5+3,5+34,6],[5+PW-3,5+34,6],[5+11,5+34,3],[5+PW-11,5+34,3],[5+52.5,5+34,4]]){const g=c.createRadialGradient(x*k,y*k,0,x*k,y*k,r*k);g.addColorStop(0,'rgba(120,105,60,.45)');g.addColorStop(1,'rgba(120,105,60,0)');c.fillStyle=g;c.fillRect((x-r)*k,(y-r)*k,2*r*k,2*r*k)}});
  const gpm=new T.MeshLambertMaterial({map:grass});if(!tv)gpm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}')
    .replace('#include <map_fragment>','#include <map_fragment>\n{vec2 q=vWp.xz;float n=gn(q*.08)*.5+gn(q*.35)*.3+gn(q*2.2)*.2;float fine=gn(q*9.)*.5+gn(q*23.)*.5;diffuseColor.rgb*=.9+.18*n+.07*(fine-.5);float st=mod(floor((vWp.x+60.)/5.25),2.);vec3 vd=normalize(cameraPosition-vWp);diffuseColor.rgb*=1.+(st-.5)*.16*clamp(vd.x*1.6,-1.,1.);float d=length(cameraPosition-vWp);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,1.,.95),clamp(d/90.,0.,.5));}');};
  /* G3 (hors Éco) : pelouse PBR procédurale. Même texture, mais MeshStandardMaterial modifié par onBeforeCompile
     (ombres Three.js conservées) : bandes de tonte qui changent la teinte ET la rugosité selon le sens des brins
     et l'angle de vue, grain haute fréquence (couleur + normale), usure terreuse devant les buts, aux points de
     penalty et au rond central, humidité (rugosité basse, reflets) quand il pleut (uWet). */
  const GU={uWet:{value:0}};R3.grassU=GU;
  const gpS=ECO()?null:new T.MeshStandardMaterial({map:grass,roughness:.9,metalness:0,envMapIntensity:.15});
  if(gpS){gpS.onBeforeCompile=sh=>{sh.uniforms.uWet=GU.uWet;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWp;uniform float uWet;float gST,gWear,gFine;
float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float gSpot(vec2 q,vec2 c,vec2 r){vec2 d=(q-c)/r;return 1.-smoothstep(.35,1.,length(d));}`)
    .replace('#include <map_fragment>',`#include <map_fragment>
{vec2 q=vWp.xz;float n=gn(q*.08)*.5+gn(q*.35)*.3+gn(q*2.2)*.2;gFine=gn(q*9.)*.5+gn(q*23.)*.3+gn(q*61.)*.2;
 diffuseColor.rgb*=(.9+.18*n+.1*(gFine-.5))*.86;{float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=max(mix(vec3(l),diffuseColor.rgb,1.1),0.);}
 gST=mod(floor((vWp.x+60.)/5.25),2.);vec3 vd=normalize(cameraPosition-vWp);float lean=(gST*2.-1.)*clamp(vd.x*1.6,-1.,1.);
 diffuseColor.rgb*=1.+lean*.09;
 float ax=abs(q.x),wn=gn(q*1.7)*.6+gn(q*6.)*.4;
 gWear=max(max(gSpot(vec2(ax,q.y),vec2(51.,0.),vec2(4.5,3.2)),gSpot(vec2(ax,q.y),vec2(41.5,0.),vec2(1.6,1.6))*.8),gSpot(q,vec2(0.),vec2(1.4,1.4))*.55);
 gWear=clamp(gWear*(.55+wn*.9)-.15,0.,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.24,.15)*(.8+.4*wn),gWear*.75);
 diffuseColor.rgb*=1.-.22*uWet*(1.-gWear*.5);
 float dd=length(cameraPosition-vWp);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,1.,.95),clamp(dd/90.,0.,.5));
 gST=lean;}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor-gST*.1+(gFine-.5)*.08,0.,1.);roughnessFactor=mix(roughnessFactor,.98,gWear);
roughnessFactor=mix(roughnessFactor,.42+gFine*.12+gWear*.3,uWet);`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
reflectedLight.directSpecular*=mix(.18,1.,uWet);reflectedLight.indirectSpecular*=mix(.3,1.,uWet);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec2 q=vWp.xz*14.;float e=.3*(1.-gWear*.5)*(1.-.6*uWet)*clamp(1.-length(cameraPosition-vWp)/45.,0.,1.);vec3 pw=vec3(gn(q+3.1)-.5,0.,gn(q.yx+7.7)-.5)*e;normal=normalize(normal+(viewMatrix*vec4(pw,0.)).xyz);}`)}}
  const gp=new T.Mesh(new T.PlaneGeometry(115,78),gpS||gpm);R3.gp=gp;R3.gpL=gpm;gp.rotation.x=-Math.PI/2;gp.receiveShadow=true;sc.add(gp);
  const det=ctex(256,256,(c,w,h)=>{const d=c.createImageData(w,h),a=d.data;for(let i=0;i<a.length;i+=4){const v=rnd();a[i]=v<.5?8:130;a[i+1]=v<.5?38:175;a[i+2]=v<.5?8:70;a[i+3]=rnd()*70}c.putImageData(d,0,0)},46,31);
  const dpl=new T.Mesh(new T.PlaneGeometry(115,78),new T.MeshBasicMaterial({map:det,transparent:true,depthWrite:false,opacity:.5}));dpl.rotation.x=-Math.PI/2;dpl.position.y=.005;if(ECO()&&!tv)sc.add(dpl);
  const sur=new T.Mesh(new T.PlaneGeometry(300,240),lam('#173b24'));sur.rotation.x=-Math.PI/2;sur.position.y=-.02;sur.receiveShadow=true;sc.add(sur);
  const track=new T.Mesh(new T.PlaneGeometry(131,94),lam('#1b4a2b'));track.rotation.x=-Math.PI/2;track.position.y=-.015;sc.add(track);
  // lignes
  const lm=new T.MeshBasicMaterial({color:0xf2f2ee,polygonOffset:true,polygonOffsetFactor:-2});const LW=.12;
  const strip=(x1,y1,x2,y2)=>{const l=Math.hypot(x2-x1,y2-y1),m=new T.Mesh(new T.PlaneGeometry(l+LW,LW),lm);m.rotation.x=-Math.PI/2;m.rotation.z=-Math.atan2(y2-y1,x2-x1);const c=W((x1+x2)/2,(y1+y2)/2,.012);m.position.copy(c);sc.add(m)};
  const arc=(x,y,r,a0,al)=>{const m=new T.Mesh(new T.RingGeometry(r-LW/2,r+LW/2,64,1,a0,al),lm);m.rotation.x=-Math.PI/2;m.position.copy(W(x,y,.012));sc.add(m)};
  const rect=(x,y,w,h)=>{strip(x,y,x+w,y);strip(x,y+h,x+w,y+h);strip(x,y,x,y+h);strip(x+w,y,x+w,y+h)};
  rect(0,0,PW,PH);strip(52.5,0,52.5,PH);arc(52.5,34,9.15,0,7);arc(52.5,34,.01,0,7);
  const spot=(x,y)=>{const m=new T.Mesh(new T.CircleGeometry(.2,16),lm);m.rotation.x=-Math.PI/2;m.position.copy(W(x,y,.012));sc.add(m)};spot(52.5,34);spot(11,34);spot(94,34);
  rect(0,34-20.16,16.5,40.32);rect(PW-16.5,34-20.16,16.5,40.32);rect(0,34-9.16,5.5,18.32);rect(PW-5.5,34-9.16,5.5,18.32);
  arc(11,34,9.15,-.927,1.854);arc(94,34,9.15,Math.PI-.927,1.854);
  for(const[x,y]of[[0,0],[PW,0],[0,PH],[PW,PH]]){const sx=x?-1:1,sz=y?1:-1;arc(x,y,1,Math.atan2(-(y?-1:1),sx)-Math.PI/4,Math.PI/2);
    const fl=new T.Mesh(new T.CylinderGeometry(.025,.025,1.5,6),lam('#dddddd'));fl.position.copy(W(x,y,.75));sc.add(fl);
    const fg=new T.Mesh(new T.PlaneGeometry(.45,.32),new T.MeshLambertMaterial({color:'#ffd23f',side:T.DoubleSide}));fg.position.copy(W(x,y,1.33));fg.position.x+=.23*sx;sc.add(fg)}
  // panneaux LED
  const led=ctex(1024,64,(c,w,h)=>{c.fillStyle='#05070d';c.fillRect(0,0,w,h);c.font='800 44px "Saira Condensed",Impact,sans-serif';c.textBaseline='middle';for(let i=0;i<4;i++){c.fillStyle=i%2?'#ffd23f':'#ffffff';c.fillText('F2A FOOTBALL ARENA 27',i*256+16,34,224)}},6,1);
  const ledM=new T.MeshBasicMaterial({map:led});
  const board=(x,y,len,rot)=>{const m=new T.Mesh(new T.BoxGeometry(len,.9,.12),ledM);m.position.copy(W(x,y,.45));m.rotation.y=rot;sc.add(m)};
  board(52.5,-4.5,104,0);board(52.5,PH+4.5,104,0);board(-4.5,34,44,Math.PI/2);board(PW+4.5,34,44,Math.PI/2);
  // tribunes
  const seat=ctex(64,64,(c,w,h)=>{c.fillStyle='#1d2530';c.fillRect(0,0,w,h);c.fillStyle='#2c3644';for(let y=0;y<h;y+=16)c.fillRect(0,y,w,7)},30,12);
  const conc=lam('#3a3f47'),roofM=lam('#14181f',{side:T.DoubleSide}),wallM=lam('#262c35');
  const headTex=ctex(32,32,(c)=>{c.fillStyle='#fff';c.beginPath();c.arc(16,16,14,0,7);c.fill()});
  // ---- public : supporters individuels (tenues, tailles, humeurs, désynchronisés) ----
  const fanPos=[],fanCol=[],fanBase=[],fanX=[],fanSk=[],fanHr=[],fanSc=[],fanCl=[],fanPn=[],fanFx=[],fanR=[],fanTf=[],fanZ=[],ultras={A:[],B:[],fA:[],fB:[]};
  const SKC=['#f1c7a5','#e0ac83','#c68a5e','#9b6a43','#6e4a2e','#4a3020'].map(c=>new T.Color(c)),HRC=['#1a1410','#2b1d14','#4a3322','#7a5a36','#c9a46a','#8a8a8a'].map(c=>new T.Color(c));
  const neutral=['#e8e2d6','#30343a','#ffffff','#2c3e50','#7f8c8d','#c0392b','#2c6fbb','#e0e0e0','#556b2f','#4a4a52','#d9cbb0','#1f1f24'].map(c=>new T.Color(c));
  const JK=['#1c1f26','#2b2f38','#3b3f46','#20304a','#4a3b2c','#5a5f66','#111111','#6b2b2b'].map(c=>new T.Color(c)),PN=['#1f2a44','#2a3550','#1c1c1f','#3a3a40','#4b4136','#2f3d5c','#5d6a7a'].map(c=>new T.Color(c));
  const COLD=G.wx&&(G.wx.w==='froid'||G.wx.w==='pluie'),HOT=G.wx&&G.wx.w==='chaud';
  const DESK=!hooks.TOUCH&&innerWidth>=900&&cfg.stad!=='simple'&&!ECO();let standTeam=null,curStand=0,fanTeam=0,stCorner=0;const cA=new T.Color(G.A.sh),cB=new T.Color(G.B.sh),cA2=new T.Color(G.A.so||G.A.sh),cB2=new T.Color(G.B.so||G.B.sh);
  /* finale : terrain neutre, les deux camps se partagent les tribunes mixtes. Un maillot n'a jamais tout à fait la même teinte que celui du voisin */
  const FIN=(r=>!!(r&&r.ko&&r.sched&&(r.sched[r.round]||[]).length===1))(G.runObj),PA=FIN?.42:.7,PB=FIN?.72:.6,TN=new T.Color(),teinte=c=>TN.copy(c).multiplyScalar(.7+.45*rnd());
  const fanColor=(x,ultra)=>{const k=standTeam||(rnd()<PA?'A':rnd()<PB?'B':null);const r=rnd();fanTeam=k==='A'?1:k==='B'?2:0;
    if(k){const tm=k==='A'?cA:cB,t2=k==='A'?cA2:cB2;if(!standTeam&&r<.25){fanTeam=0;return neutral[(rnd()*neutral.length)|0]}return ultra?(r<.74?teinte(tm):r<.88?teinte(t2):JK[(rnd()*JK.length)|0]):(r<.48?teinte(tm):r<.62?teinte(t2):neutral[(rnd()*neutral.length)|0])}return neutral[(rnd()*neutral.length)|0]};
  // tifos : mosaïque de cartons par supporter, échantillonnée sur un dessin
  const tifoPix=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const d=x.getImageData(0,0,w,h).data;return(u,v)=>{const i=((Math.min(h-1,Math.max(0,v*h|0)))*w+Math.min(w-1,Math.max(0,u*w|0)))*4;return[d[i]/255,d[i+1]/255,d[i+2]/255]}};
  const nameUp=s=>(s||'').toUpperCase();
  const tifoFar=tifoPix(248,64,(c,w,h)=>{c.fillStyle=G.A.sh;c.fillRect(0,0,w,h);c.fillStyle=G.A.so||'#fff';for(let i=-4;i<w/12+4;i++){c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24+12,0);c.lineTo(i*24-8,h);c.lineTo(i*24-20,h);c.fill()}
    c.fillStyle=G.A.sh;c.fillRect(0,h*.18,w,h*.64);c.fillStyle=G.A.so&&G.A.so!==G.A.sh?G.A.so:'#ffffff';c.font='bold '+(h*.52|0)+'px Arial Black,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('ALLEZ '+nameUp(G.A.T.n),w/2,h*.52,w*.94)});
  const tifoEnd=tm=>tifoPix(160,60,(c,w,h)=>{const a=tm.sh,b=tm.so&&tm.so!==tm.sh?tm.so:'#ffffff';for(let i=0;i<8;i++){c.fillStyle=i%2?b:a;c.fillRect(i*w/8,0,w/8+1,h)}c.fillStyle=a;c.beginPath();c.arc(w/2,h/2,h*.46,0,7);c.fill();c.strokeStyle=b;c.lineWidth=4;c.stroke();
    c.fillStyle=b;c.font='bold '+(h*.36|0)+'px Arial Black,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(tm.T.c,w/2,h*.52)});
  const TIF={far:tifoFar,A:tifoEnd(G.A),B:tifoEnd(G.B)};
  const flagSpots=[];let flagDu=0; // un drapeau est porté par un vrai supporter : tiré chez un neutre, il passe au supporter suivant
  function stand(cx,cy,rotY,L){
    const g=new T.Group();g.position.copy(W(cx,cy,0));g.rotation.y=rotY;sc.add(g);const sk=standTeam||'far',tif=TIF[sk];
    const tier=(d0,d1,y0,y1)=>{const D=d1-d0,H=y1-y0,len=Math.hypot(D,H);const m=new T.Mesh(new T.PlaneGeometry(L,len),new T.MeshLambertMaterial({map:seat}));m.rotation.x=-Math.atan2(D,H);m.position.set(0,(y0+y1)/2,-(d0+d1)/2);m.receiveShadow=true;g.add(m);
      if(!R3.aisM)R3.aisM=new T.MeshLambertMaterial({color:'#8a8d92'});for(let xa=-L/2+6.5;xa<L/2;xa+=13){if(standTeam&&d0<2&&Math.abs(xa)<L*.24)continue;const a=new T.Mesh(new T.PlaneGeometry(1.05,len),R3.aisM);a.position.set(xa,0,.03);m.add(a)}
      const fw=new T.Mesh(new T.BoxGeometry(L,1.3,.4),wallM);fw.position.set(0,y0-.1,-d0);g.add(fw);
      for(let d=d0+.5;d<d1;d+=.8){const y=y0+(d-d0)/D*H;for(let x=-L/2+.4;x<L/2;x+=.52){if(Math.abs(((x+L/2)%13)-6.5)<.55&&!(standTeam&&d0<2&&Math.abs(x)<L*.24))continue;const ultra=standTeam&&d0<2&&Math.abs(x)<L*.24?1:0;if(rnd()<(ultra?.02:.07))continue;
        const v=new T.Vector3(x+(rnd()-.5)*.18,y+.55,-d);fanPos.push(v.x,v.y,v.z);fanZ.push(v.z);fanBase.push(v.y);fanX.push(g);
        const c=fanColor(x,ultra);fanCol.push(c.r,c.g,c.b);const k=SKC[(rnd()*SKC.length)|0];fanSk.push(k.r,k.g,k.b);
        const hat=rnd()<(COLD?.45:.12),h=hat?(rnd()<.5&&fanTeam?(fanTeam===1?cA:cB):JK[(rnd()*JK.length)|0]):rnd()<.1?k:HRC[(rnd()*HRC.length)|0];fanHr.push(h.r,h.g,h.b);
        const jr=rnd(),sl=jr<(COLD?.6:HOT?.05:.25)?JK[(rnd()*JK.length)|0]:jr<(COLD?.8:HOT?.15:.45)?c:k;fanCl.push(sl.r,sl.g,sl.b);
        const pn=PN[(rnd()*PN.length)|0];fanPn.push(pn.r,pn.g,pn.b);fanSc.push(rnd()<(ultra?.6:COLD?.35:.2)?1:0);
        const sz=rnd()<.06?.78+rnd()*.08:.9+rnd()*.2;if(fanTeam&&(ultra||!standTeam&&!stCorner&&d0<2))ultras[(ultra?'':'f')+(fanTeam===1?'A':'B')].push(fanR.length/4);fanFx.push(fanTeam,ultra,rnd()<(ultra?.22:standTeam?.55:.75)?1:0,sz);
        fanR.push(rnd(),rnd(),rnd(),rnd());
        const tu=(x+L/2)/L,tv=(d-1)/30,tc=tif(sk==='B'?1-tu:tu,1-tv);fanTf.push(tc[0],tc[1],tc[2],1);
        if(ultra&&rnd()<.035)flagSpots.push({g,x:v.x,y:v.y,z:v.z,t:fanTeam,u:1,i:fanSc.length-1});else if(!standTeam){if(rnd()<.0035)flagDu++;if(flagDu&&fanTeam){flagDu--;flagSpots.push({g,x:v.x,y:v.y,z:v.z,t:fanTeam,u:0,i:fanSc.length-1})}}}}};
    tier(1,15,1.2,9.5);
    const walk=new T.Mesh(new T.BoxGeometry(L,.3,2.5),conc);walk.position.set(0,9.6,-16.2);g.add(walk);
    const band=new T.Mesh(new T.BoxGeometry(L,1.6,.5),new T.MeshBasicMaterial({map:led}));band.position.set(0,11,-17.4);g.add(band);
    tier(17.5,31,12,23);
    const T3=DESK&&!stCorner;if(T3){const w2=new T.Mesh(new T.BoxGeometry(L,.3,2.2),conc);w2.position.set(0,23.6,-32);g.add(w2);const b2=new T.Mesh(new T.BoxGeometry(L,1.2,.4),new T.MeshBasicMaterial({map:led}));b2.position.set(0,24.6,-33.1);g.add(b2);tier(33.5,44,25.2,33)}
    const RH=T3?37:28.5,BK=T3?45:32,RD=T3?44:30;g.userData.toit=[RH-1.6,-BK+RD+1.2];
    const back=new T.Mesh(new T.PlaneGeometry(L,RH+2),wallM);back.position.set(0,(RH+2)/2,-BK);g.add(back);
    const roof=new T.Mesh(new T.PlaneGeometry(L,RD),roofM);roof.rotation.x=-Math.PI/2+.12;roof.position.set(0,RH,-BK+RD/2+2);g.add(roof);
    const edge=new T.Mesh(new T.BoxGeometry(L,.35,.35),new T.MeshBasicMaterial({color:0xfff3d0}));edge.position.set(0,RH-1.6,-BK+RD+1.2);g.add(edge);
    for(let x=-L/2+6;x<L/2;x+=12){const p=new T.Mesh(new T.BoxGeometry(.5,RH+2,.5),conc);p.position.set(x,(RH+2)/2-1,-BK+.5);g.add(p)}
    if(DESK){// charpente métallique sous le toit (poutres en treillis + rampe lumineuse)
      const stl=lam('#9aa3ad'),zf=-BK+RD+1.2,yf=RH-1.6,zb=-BK+1,yb=RH+1.6,ln=Math.hypot(zf-zb,yf-yb),an=Math.atan2(yf-yb,zf-zb);
      for(let x=-L/2+6;x<=L/2-5;x+=12){const bm=new T.Mesh(new T.BoxGeometry(.35,.9,ln),stl);bm.position.set(x,(yf+yb)/2-.6,(zf+zb)/2);bm.rotation.x=-an;g.add(bm);
        for(let k=1;k<6;k++){const t=k/6,d=new T.Mesh(new T.BoxGeometry(.12,1.6,.12),stl);d.position.set(x,yb+(yf-yb)*t-1.3,zb+(zf-zb)*t);d.rotation.x=(k%2?.6:-.6);g.add(d)}}
      const ch=new T.Mesh(new T.BoxGeometry(L,.5,.5),stl);ch.position.set(0,yf-1.1,zf-.2);g.add(ch);
      const lb=new T.Mesh(new T.BoxGeometry(L*.96,.28,.5),new T.MeshBasicMaterial({color:0xfffbe8}));lb.position.set(0,yf-1.55,zf-1.5);g.add(lb);
      const fac=new T.Mesh(new T.BoxGeometry(L,2.2,.3),new T.MeshLambertMaterial({color:'#e9edf2'}));fac.position.set(0,yf+.5,zf+.15);g.add(fac)}
    // banderoles sur le muret
    const tms=standTeam?[standTeam==='A'?G.A:G.B]:[G.A,G.B,G.A];const nb=stCorner?0:standTeam?3:5;
    for(let i=0;i<nb;i++){const tm=tms[i%tms.length],txt=standTeam?(i===1?'ULTRAS '+nameUp(tm.T.c):i===0?'ALLEZ '+nameUp(tm.T.n):'ON CHANTE POUR TOI'):(i%2?'FIERS DE NOS COULEURS':'ALLEZ '+nameUp(tm.T.n));
      const tx=ctex(512,64,(c,w,h)=>{c.fillStyle=i%2&&tm.so?tm.so:tm.sh;c.fillRect(0,0,w,h);c.fillStyle=i%2?tm.sh:(tm.so&&tm.so!==tm.sh?tm.so:'#fff');c.font='bold 40px Arial Black,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h/2+2,w*.94);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=4;c.strokeRect(2,2,w-4,h-4)},1,1);
      const bw=Math.min(18,L/(nb+1)),m=new T.Mesh(new T.PlaneGeometry(bw,bw/8),new T.MeshLambertMaterial({map:tx}));m.position.set((i-(nb-1)/2)*L/(nb+.4),1.15,-.78);m.rotation.x=-.05;g.add(m)}
    return g;
  }
  const fstand=stand(52.5,-9,0,124);
  standTeam='A';stand(-10,34,Math.PI/2,80);standTeam='B';stand(PW+10,34,-Math.PI/2,80);standTeam=null;
  if(DESK){stCorner=1;stand(-13.5,-12.5,Math.PI/4,26);stand(PW+13.5,-12.5,-Math.PI/4,26);stand(-13.5,PH+12.5,3*Math.PI/4,26);stand(PW+13.5,PH+12.5,-3*Math.PI/4,26);stCorner=0;stand(52.5,PH+16,Math.PI,118)}
  const nb=new T.Mesh(new T.BoxGeometry(124,3,8),wallM);nb.position.copy(W(52.5,PH+13,1.5));sc.add(nb);
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fanPos,3));fg.setAttribute('color',new T.Float32BufferAttribute(fanCol,3));
  {const p=fg.attributes.position.array,v=new T.Vector3();for(let i=0;i<p.length/3;i++){const gr=fanX[i];v.set(p[i*3],p[i*3+1],p[i*3+2]);gr.updateMatrixWorld();v.applyMatrix4(gr.matrixWorld);p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z;fanBase[i]=v.y}}
  for(const s of flagSpots)fanTf[s.i*4+3]=2; // porteur de drapeau : debout, mains sur le mât
  const FA=(n,a,k)=>fg.setAttribute(n,new T.Float32BufferAttribute(a,k));FA('skin',fanSk,3);FA('hair',fanHr,3);FA('scarf',fanSc,1);FA('cl',fanCl,3);FA('pn',fanPn,3);FA('fx',fanFx,4);FA('rr',fanR,4);FA('tf',fanTf,4);FA('lum',new Float32Array(fanZ.length*2),2);
  // drapeaux agités dans les tribunes
  /* sélections : le vrai drapeau du pays (SVG de teams.js) ; clubs : fanion aux couleurs du maillot. Une seule toile pour les deux camps, une case de FW x FH par camp.
     Le tissu n'occupe que le haut de sa case, à ses proportions (rectangle w x h) ; il est bordé de FB pixels de sa propre couleur pour que les versions réduites de la texture ne mélangent rien.
     Les SVG sont tous en 4:3 : on coupe en haut et en bas sans rien étirer (emblèmes intacts), sauf les bandes horizontales sans emblème, étirées pour rester égales. */
  {const FW=tv||ECO()?256:512,FH=FW*3/4,FB=8,FL=FW*2+FB*4,X0=k=>FB+k*(FW+FB*2),nat=[G.A,G.B].map(tm=>!tm.T.club&&FLG[tm.T.c]);
    const RAP={BRA:10/7,SUI:1},BANDES=['GER','NED','AUT','POL','COL'],F=[G.A,G.B].map((tm,k)=>{const q=nat[k]?RAP[tm.T.c]||1.5:2.2/1.4,w=Math.min(FW,Math.round((FH-FB)*q));return{q,w,h:Math.round(w/q),etire:BANDES.includes(tm.T.c)}});
    const borde=(c,k)=>{const{w,h}=F[k],x0=X0(k),t=tex.canvas;c.drawImage(t,x0,0,1,h,x0-FB,0,FB,h);c.drawImage(t,x0+w-1,0,1,h,x0+w,0,FB,h);c.drawImage(t,x0-FB,h-1,w+FB*2,1,x0-FB,h,w+FB*2,FH-h)};
    const fanion=(c,k)=>{const tm=k?G.B:G.A,a=tm.sh,b=tm.so&&tm.so!==tm.sh?tm.so:'#ffffff',x0=X0(k),{w,h}=F[k];c.fillStyle=a;c.fillRect(x0,0,w,h);c.fillStyle=b;c.fillRect(x0+w/3,0,w/3,h);c.fillStyle=a;c.beginPath();c.arc(x0+w/2,h/2,h*.2,0,7);c.fill();borde(c,k)};
    const fl=[],uv=[],ph=[],ax=[],idx=[],tex=ctex(FL,FH,()=>{});{const c=tex.canvas.getContext('2d');for(const k of[0,1])if(!nat[k])fanion(c,k)}
    /* taille, hauteur et place du porteur : variations tirées de la position, pas du hasard du jeu. Le mât va des mains (1,05 m) au haut du tissu ; les mètres sont comptés depuis le gradin (s.y - 0,55) */
    const v=new T.Vector3(),R=new T.Vector3(),hz=(s,n)=>{const q=Math.sin(s.x*12.9898+s.y*37.719+s.z*78.233+n*41.17)*43758.5453;return q-Math.floor(q)};let n=0;
    for(const s of flagSpots){s.g.updateMatrixWorld();R.set(1,0,0).applyQuaternion(s.g.quaternion);v.set(s.x,s.y-.55,s.z+.3).applyMatrix4(s.g.matrixWorld);
      const k=s.t===2?1:0,{q:RF,w,h}=F[k],W2=s.u&&hz(s,1)<.05?1.1+.2*hz(s,2):.75+.3*hz(s,2),H2=W2/RF,top=v.y+2.35+.15*hz(s,3)+Math.max(0,H2-.62),p0=rnd()*6.3,u0=X0(k)/FL,pt=(d,y,e)=>{fl.push(v.x+R.x*d,y,v.z+R.z*d);ax.push(R.x,R.z,W2,k);ph.push(p0,e)};
      for(let j=0;j<=4;j++)for(let i=0;i<=8;i++){const a=i/8,b=j/4;pt(a*W2,top-b*H2,a);uv.push(u0+a*w/FL,1-b*h/FH)}
      for(let j=0;j<4;j++)for(let i=0;i<8;i++){const q=n+j*9+i;idx.push(q,q+9,q+1,q+1,q+9,q+10)}n+=45;
      for(const[d,y]of[[-.025,v.y+1.05],[0,v.y+1.05],[0,top+.05],[-.025,top+.05]]){pt(d,y,-1);uv.push(0,0)}idx.push(n,n+1,n+2,n,n+2,n+3);n+=4}
    if(n){const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(fl,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setAttribute('ph',new T.Float32BufferAttribute(ph,2));ge.setAttribute('ax',new T.Float32BufferAttribute(ax,4));ge.setIndex(idx);
      R3.flagU={uT:{value:0},uM:{value:tex},uEx:{value:new T.Vector2()}};
      const fm=new T.ShaderMaterial({uniforms:R3.flagU,side:T.DoubleSide,vertexShader:`attribute vec2 ph;attribute vec4 ax;uniform float uT;uniform vec2 uEx;varying vec2 vU;varying float vP,vS;
        /* repère de la toile : ax.xy = sa longueur (horizontale), N = sa normale, ax.z = sa largeur, ax.w = son camp. Le bord du mât (a = 0) ne bouge pas.
           Débattement borné à 7,5 % de la largeur au calme et 17 % au but ; vitesses fixes, sinon la phase saute quand l'ambiance change */
        void main(){vec3 p=position,R=vec3(ax.x,0.,ax.y),N=vec3(-ax.y,0.,ax.x);vU=uv;vP=ph.y;float a=max(ph.y,0.),e=ax.w<.5?uEx.x:uEx.y;
        float w1=sin(uT*(1.9+.12*ph.x)+ph.x),f=uT*(3.6+.15*ph.x)+ph.x*1.7-a*5.,w2=sin(f);
        p+=ax.z*a*(N*mix(.075,.17,e)*(.45*w1+.55*w2)-R*a*(.004+.02*e)*(.5+.5*w2));p.y+=ax.z*a*(e*.04*sin(uT*2.7+ph.x)-(1.-e)*.05*a);
        vS=1.-(.16+.2*e)*(.5-.5*cos(f));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader:`uniform sampler2D uM;varying vec2 vU;varying float vP,vS;void main(){if(vP<0.){gl_FragColor=vec4(.25,.25,.25,1.);return;}gl_FragColor=vec4(texture2D(uM,vU).rgb*vS*.9,1.);
#include <colorspace_fragment>
}`});
      const mesh=new T.Mesh(ge,fm),U=R3.flagU;mesh.frustumCulled=false;sc.add(mesh);
      // le navigateur dessine un SVG en différé : les drapeaux apparaissent quand les deux sont prêts
      let att=nat.filter(Boolean).length;mesh.visible=!att;nat.forEach((svg,k)=>{if(!svg)return;const im=new Image(),fini=bon=>{if(R3.flagU!==U)return;const c=tex.canvas.getContext('2d'),x0=X0(k);
          if(bon){c.drawImage(im,x0,0,F[k].w,F[k].h);borde(c,k)}else fanion(c,k);if(!--att){tex.needsUpdate=true;mesh.visible=true}};
        im.onload=()=>fini(true);im.onerror=()=>fini(false);im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="'+F[k].w+'" height="'+F[k].h+'" preserveAspectRatio="'+(F[k].etire?'none':'xMidYMid slice')+'" '))})}}
  /* atlas des poses : rendu du modèle humain (marqueurs de couleur + ombrage). Une ligne par silhouette (homme, femme, enfant, forte carrure).
     Colonnes 0 à 15 : poses tenues ; 16 à 20 : applaudir ; 21 à 26 : lever les bras ; 27 à 31 : bras levés qui balancent (images successives d'un même geste) */
  const NC=32,NR=4,CW1=ECO()?64:hooks.TOUCH?96:128;let fanAtlas=null,fanShade=null;
  if(MX.ok){try{const mkRT=()=>{const r=new T.WebGLRenderTarget(NC*CW1,NR*CW1*2);r.texture.generateMipmaps=true;r.texture.minFilter=T.LinearMipmapLinearFilter;r.texture.anisotropy=4;return r};const RT=mkRT(),RS=mkRT();const s2=new T.Scene(),cam2=new T.OrthographicCamera(-.6,.6,2,-.4,-10,10);
    const root=T.SkeletonUtils.clone(MX.tpl),k=1.75/MX.H;root.scale.setScalar(k);const mk=[[1,0,0],[0,0,.55],[0,0,.35],[0,1,0],[0,0,.2],[0,0,1],[0,1,0],[0,0,.8]];
    const mats=[],shMat=new T.MeshLambertMaterial({color:0xffffff});
    root.traverse(o=>{if(!o.isSkinnedMesh)return;const R=MX.reg[o.userData.mi],src=o.geometry,ge=new T.BufferGeometry();for(const n in src.attributes)ge.setAttribute(n,src.attributes[n]);ge.setIndex(src.index);const ca=new Float32Array(R.length*3);for(let i=0;i<R.length;i++){const c=mk[R[i]];ca[i*3]=c[0];ca[i*3+1]=c[1];ca[i*3+2]=c[2]}ge.setAttribute('color',new T.BufferAttribute(ca,3));o.geometry=ge;o.material=new T.MeshBasicMaterial({vertexColors:true});mats.push(o);o.frustumCulled=false});
    s2.add(root);const dl=new T.DirectionalLight(0xffffff,.85*T.LI);dl.position.set(-1.5,2.5,3);s2.add(dl);s2.add(new T.AmbientLight(0xffffff,.35*T.LI));
    const bn=n=>root.getObjectByName('mixamorig'+n);const mx=new T.AnimationMixer(root);
    const arm=(s,a,f)=>{const S=s==='L'?1:-1,P=s==='L'?'Left':'Right';if(a){mxAim(bn(P+'Arm'),bn(P+'ForeArm'),a[0]*S,a[1],a[2])}if(f){mxAim(bn(P+'ForeArm'),bn(P+'Hand'),f[0]*S,f[1],f[2])}};
    const both=(a,f)=>{arm('L',a,f);arm('R',a,f)};
    const POSES=[
      ['idle',.3,null],['idle',1.4,()=>{bn('Spine').rotation.z+=.05}],
      ['idle',.3,()=>both([.15,-.9,.35],[-.95,.1,.4])],
      ['idle',.3,()=>both([.28,-.72,.62],[-.28,.3,.9])],['idle',.3,()=>both([.24,-.68,.68],[-.78,.3,.55])],
      ['idle',.3,()=>both([.85,-.05,.35],[.05,1,.15])],['idle',.3,()=>both([.42,1,.12],[.35,1,.1])],['victory',1.6,null],
      ['idle',.3,()=>{both([.85,.5,.18],[-.9,.42,.05]);const h=bn('Head');h.rotation.x+=.25}],
      ['idle',.3,()=>both([.72,-.55,.45],[.5,.12,.85])],['idle',.3,()=>{arm('R',[-.25,.8,.6],[-.25,.8,.6])}],
      ['idle',.3,()=>both([.62,-.75,-.12],[-.63,-.78,0])],
      ['idle',.3,()=>{arm('R',[-.25,-.2,.95],[.1,.95,.3])}],['idle',.3,()=>both([.3,-.85,.45],[-.45,.65,.6])],['idle',2.2,null],['victory',.45,null],
      ...[0,1,2,3,4].map(i=>['idle',.3,()=>{const k=i/4;both([.24+.06*k,-.72+.06*k,.62],[-.72+.62*k,.3,.62+.1*k])}]),
      ...[0,1,2,3,4,5].map(i=>['idle',.3,()=>{const a=-1.25+i/5*2.45,c=Math.cos(a),z=.45*Math.sin(i/5*Math.PI);both([.3+.28*c,Math.sin(a),z],[.16+.1*c,Math.sin(Math.min(1.4,a+.75)),z+.12])}]),
      ...[-2,-1,0,1,2].map(i=>['idle',.3,()=>{const k=i*.24;arm('L',[.34+k,1,.1],[.18+k*1.3,1,.1]);arm('R',[.34-k,1,.1],[.18-k*1.3,1,.1]);bn('Spine').rotation.z-=k*.22}])];
    /* silhouettes : [angle de vue, largeur du buste, épaisseur, tête, cheveux longs] */
    const SIL=[[.12,1,1,1,0],[-.3,.86,.9,1.02,1],[.25,.9,.92,1.28,0],[-.15,1.24,1.35,1,0]];
    const chv=new T.Mesh(new T.SphereGeometry(1,14,10),new T.MeshBasicMaterial({color:new T.Color(0,0,1)}));chv.scale.set(.125,.215,.085);s2.add(chv);mats.push(chv);const hp=new T.Vector3();
    const pose=(n,t,f,[,l,e,h])=>{mx.stopAllAction();const a=mx.clipAction(MX.clips[n]);a.reset();a.play();mx.setTime(t);bn('Spine').scale.set(l,1,e);bn('Neck').scale.set(1/l,1,1/e);bn('Head').scale.setScalar(h);root.updateMatrixWorld(true);if(f){f();root.updateMatrixWorld(true)}};
    /* cadre posé sur la cible elle-même : setViewport suivrait la résolution de l'écran (×2 sur un écran Retina) et décalerait les poses */
    const ac=rd.autoClear;rd.autoClear=false;rd.setClearColor(0x000000,0);for(const r of[RT,RS]){rd.setRenderTarget(r);rd.clear();r.scissorTest=true}
    SIL.forEach((S,j)=>{cam2.position.set(Math.sin(S[0])*5,0,Math.cos(S[0])*5);cam2.rotation.y=S[0];chv.visible=!!S[4];
      POSES.forEach(([n,t,f],i)=>{pose(n,t,f,S);bn('Head').getWorldPosition(hp);chv.position.set(hp.x,hp.y+.01,hp.z-.055);
        for(const[r,shade]of[[RT,0],[RS,1]]){for(const o of mats)o.material=shade?shMat:o.userData.mm||(o.userData.mm=o.material);r.viewport.set(i*CW1,j*CW1*2,CW1,CW1*2);r.scissor.copy(r.viewport);rd.setRenderTarget(r);rd.render(s2,cam2)}})});
    rd.setRenderTarget(null);rd.autoClear=ac;
    fanAtlas=RT.texture;fanShade=RS.texture;R3.fanRT=[RT,RS];R3.rd=rd;R3.fanOk=1}catch(e){fanAtlas=null;R3.fanErr=e.message}}
  // humeur des tribunes : 0 calme 1 tension 2 occasion manquée 3 joie 4 abattement 5 colère 6 applaudissements des neutres
  const fanU={uT:{value:0},uEx:{value:0},uWave:{value:-999},uH:{value:800},uSz:{value:fanAtlas?2.05:1.05},uB:{value:.8},uA:{value:fanAtlas},uS:{value:fanShade},uMA:{value:new T.Vector4(0,0,99,0)},uMB:{value:new T.Vector4(0,0,99,0)},uMN:{value:new T.Vector4(0,0,99,0)},uTifo:{value:0},uBeat:{value:0},uL1:{value:new T.Color(1,1,1)},uL2:{value:new T.Color(.6,.6,.7)},uNuit:{value:0},uFla:{value:0},uTo:{value:[0,1,2].map(()=>new T.Vector4(0,-99,0,0))},uToC:{value:new T.Color(1,1,1)}};
  const fanM=new T.ShaderMaterial({uniforms:fanU,transparent:false,
    vertexShader:`attribute vec3 color,skin,hair,cl,pn;attribute float scarf;attribute vec4 fx,rr,tf;attribute vec2 lum;uniform float uT,uEx,uWave,uH,uSz,uTifo,uBeat,uNuit,uFla;uniform vec4 uMA,uMB,uMN,uTo[3];uniform vec3 uL1,uL2,uToC;
    varying vec3 vC,vS,vH,vL,vP,vTf,vLu;varying vec3 vQ;varying float vCell,vSc,vD,vCut,vLean,vTif;
    float h1(float n){return fract(sin(n*91.7)*43758.5);}
    /* gestes : suites d'images de l'atlas (ou, sans atlas, l'ancienne pose la plus proche) */
    ${fanAtlas?`float CL(float c){return 16.+floor(abs(c*2.-1.)*4.99);}float LF(float a){return 21.+floor(clamp(a,0.,1.)*5.99);}float BL(float a){return 27.+floor((.5+.5*sin(a))*4.99);}`
      :`float CL(float c){return c<.5?3.:4.;}float LF(float a){return a<.3?0.:a<.8?5.:6.;}float BL(float a){return 6.;}`}
    void main(){vec3 p=position;float team=fx.x,ultra=fx.y,seatF=fx.z,sz=fx.w;
      vec4 M=team>1.5?uMB:team>.5?uMA:uMN;float neut=team<.5?.6:1.;
      /* groupes de quelques sièges : chacun alterne un repos de 3 à 8 s et un moment animé de 2 à 5 s, et réagit avec son propre retard */
      vec2 blk=floor(p.xz/3.6);float gi=h1(blk.x*.173+blk.y*.319),g2=h1(gi*7.1+.3),rep=3.+5.*g2,cyc=rep+2.+3.*gi,gt=uT+gi*53.-rr.x*1.2,gk=mod(gt,cyc);
      float act=smoothstep(rep,rep+.6,gk)*(1.-smoothstep(cyc-.6,cyc,gk));float ex=uEx*(team<.5?.6:1.);
      float dl=rr.x*.9+(1.-rr.y)*.5+gi*.8;float el=M.z-dl;float mood=el>0.?M.x:M.y;float tt=el>0.?el:M.z+M.w;
      float temper=.35+.65*rr.y;float ph=rr.z*6.283;float t=uT+rr.z*40.;
      float pz=rr.y<.3?fract(rr.z+floor(gt/cyc)*.37):rr.z;/* certains changent de posture à chaque cycle de leur groupe */
      float cell=pz<.3?0.:pz<.58?1.:pz<.82?14.:pz<.92?2.:11.;if(seatF>.5&&pz>.5&&pz<.58)cell=13.;if(fract(rr.x*13.7)<.05)cell=12.;
      float stand=1.-seatF;float jump=0.;
      float amp=.3+.4*act;float sway=(sin(t*(.35+rr.w*.45))*.05+sin(t*1.7+ph)*.012*act)*amp;float lean=sin(t*(.25+rr.x*.3)+ph)*.05*amp;
      if(mood<.5){
        float clapOn=step(.965,fract(uT*.031+rr.z))*step(.5,act)+step(.55,ex)*step(.5,rr.y);
        if(clapOn>.5){float c=fract(t*2.1);cell=CL(c);}
        stand=max(stand,smoothstep(.5+rr.y*.4,.7+rr.y*.4,ex));
        /* ultras : ils chantent par groupes, tapent dans leurs mains, et ne sautent que si le match s'emballe */
        if(ultra>.5&&seatF<.5&&act>.5&&rr.y>.3-ex*.3){float beat=fract(uT*1.6+rr.x*.3+gi*.4);jump=(1.-abs(beat*2.-1.))*.14*temper*smoothstep(.5,.9,ex);cell=rr.w<.15+.35*ex?LF(1.-.5*abs(beat*2.-1.)):rr.w>.85?BL(uT*2.6+rr.x+gi*6.):CL(beat);}
      }else if(mood<1.5){stand=max(stand,smoothstep(.3,1.2,tt+rr.y*.4)*step(.85-.6*ex,rr.y));float c=fract(t*2.);cell=rr.w<.3*act+.2*ex?CL(c):rr.w>.94?5.:rr.w>.72?13.:cell;
        if(ultra>.5&&stand>.5&&rr.w<.3+.4*ex){float beat=fract(uT*1.8+rr.x*.3+gi*.4);jump=(1.-abs(beat*2.-1.))*.16*temper*smoothstep(.5,.9,ex);cell=LF(1.-.5*abs(beat*2.-1.));}
      }else if(mood<2.5){stand=max(stand,smoothstep(0.,.35,tt)*step(.2,rr.y)*(1.-smoothstep(2.4+rr.x*1.2,3.+rr.x*1.2,tt)));
        float mo=(tt-rr.x*.2)/.3;float up=mo<1.5?LF(mo):mo<2.?LF(1.-(mo-1.5)*.7):8.;cell=rr.w<.7*neut?up:rr.w<.85?9.:cell;
        if(tt>2.2+rr.y*1.2){float c=fract(t*2.4);cell=rr.w<.5?CL(c):rr.w<.8?0.:9.;}
        jump=tt<.5?.06*temper*(1.-tt*2.):0.;
      }else if(mood<3.5){stand=max(stand,smoothstep(0.,.25,tt));float f=1.5+rr.w*.5,j=abs(sin((t)*f*1.5708));/* un supporter sur trois fête sans sauter */float fade=1.-smoothstep(4.5,7.,tt-rr.y*2.);
        float mo=(tt-rr.x*.25)/.35;if(mo<1.)cell=LF(mo);else{cell=rr.w<.12?10.:rr.w<.2?7.:rr.w<.27?15.:rr.w<.34+.12*uNuit?12.:rr.w<.6?BL(t*(2.6+rr.x)):rr.w<.75?CL(fract(t*2.3)):LF(.45+.55*j);jump=rr.y<.33?0.:j*(.1+.24*temper)*fade;}
        if(fade<.4){float c=fract(t*2.2);cell=CL(c);}
      }else if(mood<4.5){float s2=1.-smoothstep(1.5+rr.x*2.,3.5+rr.x*3.,tt);stand=max(1.-seatF,s2);
        cell=tt<4.+rr.y*3.?(rr.w<.4?8.:rr.w<.7?11.:rr.w<.8?2.:cell):(rr.w<.2?2.:cell);
      }else if(mood<5.5){stand=max(stand,smoothstep(0.,.4,tt));cell=tt<3.+rr.y*2.?(rr.w<.45?9.:rr.w<.7?10.:rr.w<.85?11.:cell):cell;
      }else{float f6=1.-smoothstep(3.5+rr.x*2.,4.5+rr.x*3.,tt);if(rr.y>.25)stand=max(stand,f6*smoothstep(0.,.5,tt));
        if(f6>.1){float c=fract(t*2.2);cell=tt<.35+rr.x*.3&&rr.w<.45?LF(tt*2.5):rr.w<.88?CL(c):cell;}}
      float w=exp(-pow((p.x+52.5-uWave-rr.x*1.5)/3.2,2.));if(w>.05){stand=1.;cell=LF(w*1.4);jump=max(jump,w*.45);}
      vTif=0.;if(uTifo>.01){float a=smoothstep(rr.x*.4,rr.x*.4+.15,uTifo);if(a>.5){vTif=1.;stand=1.;}}
      if(tf.w>1.5&&vTif<.5){cell=3.;stand=1.;jump=sway=lean=0.;}
      p.y+=jump+(uSz>1.5?.48:0.)-(1.-stand)*.42;p.x+=sway*.6;
      /* silhouette, miroir, téléphone ; lumière : soleil ou projecteurs, ombre du toit, lueur des torches */
      float k4=fract(rr.x*7.31+rr.z*3.7);float tel=0.;if(vTif<.5&&abs(cell-12.)<.5){tel=uNuit*step(.45,rr.x);tel+=uFla*step(.975,h1(floor(uT*9.+rr.y*9.)*.37+rr.x*13.+rr.z*7.))*4.;}
      vQ=vec3(sz<.87?2.:k4<.38?1.:k4>.84?3.:0.,step(.5,fract(rr.y*17.3))+2.*step(${HOT?'.75':COLD?'.03':'.22'},fract(rr.x*23.1)),tel);
      vLu=mix(uL2,uL1,lum.x)*lum.y;for(int i=0;i<3;i++){vec3 d=p-uTo[i].xyz;vLu+=uToC*uTo[i].w*exp(-dot(d,d)*.03);}
      vCut=1.-(1.-stand)*.3;vLean=lean+sway*.25;vCell=cell;vSc=scarf;vC=color;vS=skin;vH=hair;vL=cl;vP=pn;vTf=tf.rgb;
      vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=uSz*sz*projectionMatrix[1][1]*uH*.5/-mv.z;}`,
    fragmentShader:`uniform float uB;varying vec3 vC,vS,vH,vL,vP,vTf,vLu,vQ;varying float vCell,vSc,vD,vCut,vLean,vTif;
    float box(vec2 p,vec2 a,vec2 b){return step(a.x,p.x)*step(p.x,b.x)*step(a.y,p.y)*step(p.y,b.y);}
    void main(){vec2 q=gl_PointCoord;float dim=uB*(1.-clamp((vD-60.)/220.,0.,.45));
      if(vTif>.5){if(q.x<.22||q.x>.78||q.y>.5)discard;gl_FragColor=vec4(vTf*vLu*dim*.95,1.);return;}
      if(q.y>vCut)discard;float arm=step(4.5,vCell)*step(vCell,7.5)+step(9.5,vCell)*step(vCell,10.5);
      vec2 hd=q-vec2(.5,.27);float head=step(length(hd*vec2(1.,.9)),.105);
      float tor=box(q,vec2(.33,.4),vec2(.67,1.));float neck=box(q,vec2(.46,.34),vec2(.54,.42));
      float armUp=arm*(box(q,vec2(.25,.08),vec2(.33,.48))+box(q,vec2(.67,.08),vec2(.75,.48)));
      float armDn=(1.-arm)*(box(q,vec2(.26,.45),vec2(.33,.85))+box(q,vec2(.67,.45),vec2(.74,.85)));
      if(head+tor+neck+armUp+armDn<.5)discard;vec3 c=vC*(1.-.35*smoothstep(.45,1.,q.y));if(armUp+armDn>.5)c=vL*.85;if(head>.5){c=vS;if(hd.y<-.02)c=vH;}
      gl_FragColor=vec4(c*vLu*dim,1.);}`});
  if(fanAtlas){fanM.fragmentShader=`uniform float uB,uT;uniform sampler2D uA,uS;varying vec3 vC,vS,vH,vL,vP,vTf,vLu,vQ;varying float vCell,vSc,vD,vCut,vLean,vTif;
    void main(){vec2 q=gl_PointCoord;float dim=uB*(1.-clamp((vD-60.)/220.,0.,.45));
      if(vTif>.5){if(q.x<.2||q.x>.8||q.y>.52)discard;float e=step(.24,q.x)*step(q.x,.76)*step(.04,q.y);gl_FragColor=vec4(vTf*vLu*dim*(.8+.15*e),1.);
#include <colorspace_fragment>
return;}
      if(q.y>vCut)discard;
      float x=(q.x-.25)*2.+(1.-q.y)*vLean;if(x<0.||x>1.)discard;float pt=step(1.5,vQ.y);x=mix(x,1.-x,vQ.y-2.*pt);if(vQ.z>.01){float l=length(vec2(x-.29,(q.y-.13)*2.)),R=vQ.z>1.5?.08:.035;if(l<R){gl_FragColor=vec4(vec3(1.,.98,.92)*(vQ.z>1.5?2.6:1.5),1.);return;}}
      vec2 uv=vec2((floor(vCell+.5)+x)/${NC}.,(vQ.x+1.-q.y)/${NR}.);
      vec4 t=texture2D(uA,uv);if(t.a<.4)discard;float sh=texture2D(uS,uv).r;float b=t.b;
      /* jambes : pantalon long pour la plupart (le modèle est en short) */if(pt>.5&&q.y>.49&&q.y<.8&&abs(x-.5)<.24){t.r=t.g=0.;b=.55;}
      vec3 c=vC*t.r+vS*t.g*.95;c+=b>.9?vH:b>.67?vL:b>.45?vP:b>.27?vec3(.12):b>.1?vec3(.07):vec3(0.);
      if(vSc>.5&&(vCell>5.5&&vCell<6.5)&&q.y<.13&&q.y>.05&&q.x>.33&&q.x<.67)c=mix(vC,vec3(1.),step(.5,fract(q.x*14.)));
      c*=(.5+.62*sh)*dim*vLu;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;fanM.needsUpdate=true}
  const fans=new T.Points(fg,fanM);fans.frustumCulled=false;sc.add(fans);
  // pylônes
  const halos=[];
  for(const[x,y]of[[-14,-16],[PW+14,-16],[-14,PH+16],[PW+14,PH+16]]){
    const pole=new T.Mesh(new T.CylinderGeometry(.5,.9,40,8),conc);pole.position.copy(W(x,y,20));sc.add(pole);
    const head=new T.Mesh(new T.BoxGeometry(9,4.5,.8),new T.MeshBasicMaterial({color:0xfffbe8}));head.position.copy(W(x,y,41));head.lookAt(W(52.5,34,0));sc.add(head);
    const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff4d8,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9}));s.scale.set(26,26,1);s.position.copy(W(x,y,41));sc.add(s);halos.push(s);
  }
  // écran géant
  const scr=ctex(512,256,()=>{});const scrM=new T.MeshBasicMaterial({map:scr});
  for(const[x,r]of[[PW+16,-Math.PI/2],[-16,Math.PI/2]]){const fr=new T.Mesh(new T.BoxGeometry(14.5,7.5,.6),lam('#111'));fr.position.copy(W(x,34,34));fr.rotation.y=r;sc.add(fr);const m=new T.Mesh(new T.PlaneGeometry(13.5,6.75),scrM);m.position.copy(W(x+(x>0?-.35:.35),34,34));m.rotation.y=r;sc.add(m)}
  // bancs de touche
  for(const x of[44,61]){const g=new T.Group();g.position.copy(W(x,-3.4,0));sc.add(g);
    const bk=new T.Mesh(new T.BoxGeometry(6,2.2,.15),lam('#1c2b3a'));bk.position.set(0,1.1,-.9);g.add(bk);
    const rf=new T.Mesh(new T.BoxGeometry(6,.08,1.9),new T.MeshLambertMaterial({color:'#9fc3e6',transparent:true,opacity:.45}));rf.position.set(0,2.2,0);g.add(rf);
    const st=new T.Mesh(new T.BoxGeometry(5.6,.45,.6),lam('#b3261e'));st.position.set(0,.5,-.5);g.add(st)}
  // personnages
  const decor=sc.children.slice();
  const CY=(rt,rb,h,seg)=>new T.CylinderGeometry(rt,rb,h,seg||10);
  const LA=(pts,seg)=>{const g=new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),seg||12);g.computeVertexNormals();return g};
  const GEO={torso:LA([[.001,-.29],[.158,-.29],[.162,-.2],[.178,-.05],[.205,.08],[.222,.17],[.215,.24],[.17,.285],[.08,.3],[.001,.3]],16),shoulder:new T.SphereGeometry(.082,12,10),shorts:LA([[.001,.135],[.18,.135],[.19,.05],[.205,-.08],[.215,-.135],[.001,-.135]],16),
    thigh:LA([[.001,.23],[.083,.23],[.094,.13],[.09,.0],[.074,-.14],[.058,-.22],[.001,-.22]],12),shin:LA([[.001,.21],[.056,.21],[.064,.11],[.058,.0],[.046,-.12],[.039,-.21],[.001,-.21]],12),boot:new T.BoxGeometry(.105,.085,.27),
    upArm:CY(.072,.06,.17,12),arm:LA([[.001,.06],[.047,.06],[.052,.0],[.043,-.06],[.001,-.06]],10),fore:LA([[.001,.13],[.044,.13],[.047,.06],[.038,-.06],[.031,-.13],[.001,-.13]],10),hand:new T.SphereGeometry(.046,8,6),glove:new T.SphereGeometry(.078,8,6),neck:CY(.05,.056,.12),
    head:LA([[.001,-.125],[.045,-.122],[.08,-.095],[.1,-.05],[.112,.0],[.113,.04],[.1,.085],[.07,.115],[.001,.128]],18),jaw:new T.SphereGeometry(.07,12,8),hair:new T.SphereGeometry(.118,14,10,0,Math.PI*2,0,Math.PI*.55),afro:new T.SphereGeometry(.15,12,10),bun:new T.SphereGeometry(.055,8,6),ear:new T.SphereGeometry(.026,6,4),eye:new T.SphereGeometry(.015,6,4),brow:new T.BoxGeometry(.05,.012,.012),beard:new T.SphereGeometry(.104,12,8,0,Math.PI*2,Math.PI*.52,Math.PI*.4),collar:new T.TorusGeometry(.068,.017,6,16),front:new T.PlaneGeometry(.3,.22),sockTop:CY(.064,.064,.05),nose:new T.BoxGeometry(.032,.045,.045),back:new T.PlaneGeometry(.34,.36)};
  const BOOTS=['#111111','#f2f2f2','#ff5a1f','#21d4fd','#c6ff3d','#ff3e8a','#ffd400'];
  function human(sh,so,sock,sk,hair,num,gloves,name,style,boot,stripe){
    const g=new T.Group();g.rotation.order='YXZ';
    const add=(geo,m,x,y,z,par,sh2)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);if(sh2)o.castShadow=true;(par||g).add(o);return o};
    const body=new T.Group();g.add(body);const shM=new T.MeshPhongMaterial({color:sh,shininess:18});
    let tM=shM;if(stripe){const cv=document.createElement('canvas');cv.width=128;cv.height=16;const c=cv.getContext('2d');c.fillStyle=sh;c.fillRect(0,0,128,16);c.fillStyle=stripe;for(let x=0;x<128;x+=16)c.fillRect(x,0,7,16);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tM=new T.MeshPhongMaterial({map:tx,shininess:18})}
    add(GEO.torso,tM,0,1.23,0,body,1).scale.set(1,1,.6);
    const col=add(GEO.collar,lam(cd(sh,so)<60?(cd(sh,'#ffffff')<200?'#14213d':'#ffffff'):so),0,1.53,0,body);col.rotation.x=Math.PI/2;col.scale.set(1,.75,1);
    for(const s of[-1,1])add(GEO.shoulder,shM,s*.2,1.46,0,body).scale.set(1,.8,.85);
    add(GEO.shorts,lam(so),0,.9,0,body,1).scale.z=.72;
    const hips=[],knees=[],arms=[],elbows=[];
    for(const s of[-1,1]){
      const hp=new T.Group();hp.position.set(s*.1,.92,0);body.add(hp);add(GEO.thigh,lam(sk),0,-.22,0,hp,1);
      const kn=new T.Group();kn.position.set(0,-.44,0);hp.add(kn);add(GEO.shin,lam(sock),0,-.21,0,kn,1);add(GEO.sockTop,lam(cd(sock,'#ffffff')<200?'#14213d':'#ffffff'),0,-.03,0,kn);add(GEO.boot,lam(boot||'#111111'),0,-.44,.06,kn);
      hips.push(hp);knees.push(kn);
      const ap=new T.Group();ap.position.set(s*.255,1.45,0);body.add(ap);add(GEO.upArm,shM,0,-.085,0,ap);add(GEO.arm,lam(sk),0,-.21,0,ap);
      const el=new T.Group();el.position.set(0,-.27,0);ap.add(el);add(GEO.fore,lam(sk),0,-.13,0,el);add(gloves?GEO.glove:GEO.hand,lam(gloves?'#f0f0f0':sk),0,-.28,0,el);
      arms.push(ap);elbows.push(el)}
    add(GEO.neck,lam(sk),0,1.57,0,body);
    const head=new T.Group();head.position.set(0,1.69,0);body.add(head);
    add(GEO.head,lam(sk),0,0,0,head,1).scale.set(.9,1,1);add(GEO.jaw,lam(sk),0,-.068,.035,head).scale.set(1,.75,.9);
    for(const s of[-1,1])add(GEO.ear,lam(sk),s*.105,0,0,head);add(GEO.nose,lam(sk),0,-.01,.105,head);
    const eyeM=lam('#1a1410'),brM=lam(hair);for(const s of[-1,1]){add(GEO.eye,eyeM,s*.038,.022,.095,head);add(GEO.brow,brM,s*.04,.05,.098,head).rotation.z=-s*.12}
    if(style%5===1||style%7===3){add(GEO.beard,lam(hair),0,-.004,.004,head).scale.set(.95,1.05,1.02)}
    const st=style%4;
    if(st===0){const h=add(GEO.hair,lam(hair),0,.025,-.01,head);h.rotation.x=-.3}
    else if(st===2){const h=add(GEO.afro,lam(hair),0,.04,-.02,head);h.scale.set(1,.82,1)}
    else if(st===3){const h=add(GEO.hair,lam(hair),0,.025,-.01,head);h.rotation.x=-.3;add(GEO.bun,lam(hair),0,.09,-.1,head)}
    else{const h=add(GEO.hair,lam(hair),0,.04,-.01,head);h.rotation.x=-.5;h.scale.set(.98,.6,.98)}
    if(num!=null){const t=ctex(128,128,(c)=>{c.fillStyle=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';c.textAlign='center';c.textBaseline='middle';
        if(name){let fs=24;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;const up=name.toUpperCase();while(c.measureText(up).width>118&&fs>12){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,20)}
        c.font='800 86px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,82)});
      const n=new T.Mesh(GEO.back,new T.MeshBasicMaterial({map:t,transparent:true}));n.position.set(0,1.26,-.122);n.rotation.y=Math.PI;body.add(n);
      const ft=ctex(128,96,(c)=>{const ink=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';c.fillStyle=so===sh?ink:so;c.beginPath();c.moveTo(14,14);c.lineTo(46,14);c.lineTo(46,40);c.quadraticCurveTo(46,56,30,64);c.quadraticCurveTo(14,56,14,40);c.closePath();c.fill();c.fillStyle=ink;c.globalAlpha=.85;c.fillRect(76,22,30,6);c.globalAlpha=1;c.font='800 40px "Saira Condensed",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(num,64,80)});
      const fr=new T.Mesh(GEO.front,new T.MeshBasicMaterial({map:ft,transparent:true}));fr.position.set(0,1.3,.122);body.add(fr)}
    g.scale.setScalar(.95+rnd()*.1);
    sc.add(g);return{g,body,legs:hips,hips,knees,arms,elbows,head,ph:rnd()*6};
  }
  function mxCel(p,m,tm,sp,t){const B=m.B,fx=p.fx,fy=p.fy,lx=fy,lz=-fx;m.g.updateMatrixWorld(true);
    if(G.cel===tm){const cp=G.celP,inG=()=>G&&G.phase==='goal';
      if(!m.cel1&&p.role!=='GK'&&((p===cp&&(p.cs||sp<1.2))||(p!==cp&&cp&&dist(p,cp)<3.6&&sp<2))){m.cel1=1;if(p===cp){const K=G.celK;if(hooks.CELPOSE[K]){m.cel1=2;m.celT=G.time;return}const CV={genoux:'celA',ciel:'celB',poing:'celC',tourne:'spin'}[K];let cn=CV&&m.act[CV]?CV:hooks.pick(['spin','celB','celC'].filter(n=>m.act[n]));mxPlay(m,cn,0,cn==='spin'?1.1:1,cn==='celA'?inG:null);m.celQ=cn==='celA'?null:'victory'}else mxPlay(m,'victory',rnd()*.6,1,inG);return}
      if(m.cel1===2&&p===cp){celHM(p,m,B,G.celK,t,fx,fy,lx,lz);return}
      if(m.cel1)return;
      if(p===cp&&G.celK==='avion'&&sp>.5){mxAim(B.LeftArm,B.LeftForeArm,lx,.1,lz);mxAim(B.LeftForeArm,B.LeftHand,lx,.1,lz);mxAim(B.RightArm,B.RightForeArm,-lx,.1,-lz);mxAim(B.RightForeArm,B.RightHand,-lx,.1,-lz);m.g.rotation.z=Math.sin(t*2.5)*.25}
      else if(p===cp||p.role==='GK'||(cp&&dist(p,cp)<3.4&&sp<2.5)){if(sp<1.5)m.g.position.y=Math.abs(Math.sin(t*6+p.i))*.4;const one=p===cp&&G.celK==='poing';
        mxAim(B.RightArm,B.RightForeArm,-lx*.3,1,-lz*.3);mxAim(B.RightForeArm,B.RightHand,-lx*.15,1,-lz*.15);if(!one){mxAim(B.LeftArm,B.LeftForeArm,lx*.3,1,lz*.3);mxAim(B.LeftForeArm,B.LeftHand,lx*.15,1,lz*.15)}}}
    else if(sp<1.2&&p.role!=='GK'){mxAim(B.LeftArm,B.LeftForeArm,lx*.75+fx*.15,.65,lz*.75+fy*.15);mxAim(B.LeftForeArm,B.LeftHand,-lx*.8,.45,-lz*.8);mxAim(B.RightArm,B.RightForeArm,-lx*.75+fx*.15,.65,-lz*.75+fy*.15);mxAim(B.RightForeArm,B.RightHand,lx*.8,.45,lz*.8)}}
  // poses de célébration sur le squelette Mixamo (directions monde : F = devant, L = gauche du joueur)
  function celHM(p,m,B,K,t,fx,fy,lx,lz){const e=G.time-(m.celT||G.time),w=Math.min(1,e/.35),A=(b,c,x,y,z)=>{if(b&&c)mxAim(b,c,x,y,z)};
    const v=(f,l,u)=>[fx*f+lx*l,u,fy*f+lz*l];
    const RA=(a,b)=>{const p1=v(...a),p2=v(...b);A(B.RightArm,B.RightForeArm,...p1);A(B.RightForeArm,B.RightHand,...p2)},LA=(a,b)=>{const p1=v(...a),p2=v(...b);A(B.LeftArm,B.LeftForeArm,...p1);A(B.LeftForeArm,B.LeftHand,...p2)};
    if(w<1)return;
    if(K==='chut'){RA([.55,-.15,-.7],[.2,.3,1])}
    else if(K==='oreille'){RA([.1,-1,.15],[.05,.9,.6]);LA([.3,.6,.1],[.6,.3,.5])}
    else if(K==='coeur'){RA([.8,-.3,-.2],[.35,.75,.7]);LA([.8,.3,-.2],[.35,-.75,.7])}
    else if(K==='bras'){RA([.45,-.35,-.8],[.3,1,.2]);LA([.45,.35,-.8],[.35,-1,.3])}
    else if(K==='calme'){const o=Math.sin(t*4)*.3;RA([.6,-.35,-.6],[1,-.25,.05+o]);LA([.6,.35,-.6],[1,.25,.05+o])}
    else if(K==='pointe'){RA([.15,-.3,1],[.1,-.1,1]);LA([.15,.3,1],[.1,.1,1])}
    else if(K==='salut'){RA([.35,-.75,.35],[.15,.65,.8])}
    else if(K==='saut'){m.g.position.y+=Math.abs(Math.sin(t*4.2))*.5;RA([0,-.25,1],[0,-.1,1]);LA([.5,.3,-.2],[.3,.1,.9])}}
  function celPose(p,m,tm,sp,t){const cp=G.celP;
    if(G.cel===tm){
      if(p===cp){const k=G.celK,arr=p.cs||sp<1;
        if(k==='avion'){m.arms[0].rotation.x=m.arms[1].rotation.x=0;m.arms[0].rotation.z=-1.45;m.arms[1].rotation.z=1.45;m.elbows[0].rotation.x=m.elbows[1].rotation.x=0;m.g.rotation.z=Math.sin(t*2.5)*.28;if(arr){m.g.position.y=0}}
        else if(k==='genoux'&&p.cs){m.hips[0].rotation.x=m.hips[1].rotation.x=0;m.knees[0].rotation.x=m.knees[1].rotation.x=1.55;m.g.position.y=-.44;m.g.rotation.x=-.22;m.arms[0].rotation.x=m.arms[1].rotation.x=-2.7;m.arms[0].rotation.z=-.45;m.arms[1].rotation.z=.45;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.15;m.head&&(m.head.rotation.x=-.4)}
        else if(k==='poing'&&arr){m.g.position.y=Math.abs(Math.sin(t*5))*.55;m.arms[1].rotation.x=-2.95;m.elbows[1].rotation.x=-.35;m.arms[0].rotation.x=-.9+Math.sin(t*10)*.3;m.elbows[0].rotation.x=-1.6;m.hips[0].rotation.x=-.3;m.knees[0].rotation.x=.9}
        else if(k==='ciel'&&arr){m.arms[0].rotation.x=m.arms[1].rotation.x=-2.9;m.arms[0].rotation.z=-.12;m.arms[1].rotation.z=.12;m.elbows[0].rotation.x=m.elbows[1].rotation.x=0;m.head&&(m.head.rotation.x=-.5)}
        else if(k==='salut'&&arr){m.arms[1].rotation.x=-1.25;m.arms[1].rotation.z=1.15;m.elbows[1].rotation.x=-2.3;m.arms[0].rotation.x=0;m.arms[0].rotation.z=-.1;m.elbows[0].rotation.x=-.1}
        else if(!arr){m.arms[0].rotation.x=m.arms[1].rotation.x=-2.6+Math.sin(t*9)*.25;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.3}
      }else if(p.role==='GK'||(cp&&dist(p,cp)<3.2&&sp<2.5)){m.g.position.y=Math.abs(Math.sin(t*6+p.i))*.42;m.arms[0].rotation.x=m.arms[1].rotation.x=-2.8;m.arms[0].rotation.z=-.3;m.arms[1].rotation.z=.3;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.2}
    }else if(sp<1.2){// déception : mains sur la tête
      m.arms[0].rotation.x=m.arms[1].rotation.x=-2.5;m.arms[0].rotation.z=-.75;m.arms[1].rotation.z=.75;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-2.2;m.head&&(m.head.rotation.x=.35);if(p.role==='GK'&&(p.i+G.A.score+G.B.score)%2){m.hips[0].rotation.x=m.hips[1].rotation.x=-1.5;m.knees[0].rotation.x=m.knees[1].rotation.x=.2;m.g.position.y=-.5}}
  }
  // cycles de marche/course issus de capture de mouvement (squelette humanoïde), rejoués sur nos joueurs
  const MOC={"idle":[[0.07,0.21,0.07,0.17,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.0,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.2,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.2,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.17,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.18,-0.01,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.08,0.18,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.08,0.21,0.07,0.18,-0.0,0.19,0.02,0.13,-0.01,1.03],[0.07,0.21,0.07,0.18,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.03,0.13,-0.01,1.03],[0.07,0.21,0.07,0.17,-0.0,0.19,0.02,0.13,-0.01,1.03]],"run":[[0.89,2.36,0.25,0.84,-0.92,1.43,0.1,1.02,0.17,0.93],[1.01,2.22,0.06,0.68,-0.95,1.42,0.38,0.93,0.18,0.95],[1.05,1.99,-0.13,0.5,-1.04,1.48,0.56,0.87,0.2,0.97],[1.04,1.7,-0.26,0.4,-1.15,1.61,0.66,0.89,0.21,0.98],[0.99,1.38,-0.31,0.46,-1.23,1.76,0.72,0.95,0.22,0.99],[0.9,1.01,-0.29,0.64,-1.25,1.85,0.75,1.04,0.23,1.0],[0.75,0.62,-0.24,0.89,-1.21,1.89,0.73,1.08,0.22,1.01],[0.59,0.29,-0.18,1.17,-1.13,1.89,0.67,1.06,0.2,1.0],[0.52,0.29,-0.11,1.46,-1.02,1.87,0.59,0.91,0.17,0.98],[0.61,0.69,-0.02,1.69,-0.85,1.76,0.48,0.73,0.16,0.95],[0.6,0.91,0.09,1.86,-0.64,1.61,0.33,0.67,0.15,0.93],[0.52,1.0,0.25,1.96,-0.41,1.46,0.16,0.7,0.16,0.92],[0.36,0.96,0.42,1.96,-0.2,1.34,-0.02,0.81,0.16,0.92],[0.19,0.86,0.57,1.84,-0.05,1.27,-0.23,1.0,0.16,0.94],[0.04,0.75,0.67,1.61,0.03,1.25,-0.45,1.27,0.17,0.96],[-0.02,0.72,0.7,1.3,0.06,1.29,-0.65,1.52,0.18,0.99],[-0.03,0.86,0.67,0.97,0.07,1.37,-0.84,1.75,0.2,1.01],[-0.04,1.06,0.64,0.68,0.12,1.44,-1.02,1.96,0.2,1.01],[-0.03,1.3,0.61,0.47,0.16,1.49,-1.1,2.1,0.2,1.0],[0.01,1.57,0.6,0.43,0.14,1.56,-1.08,2.13,0.18,0.98],[0.08,1.84,0.61,0.56,0.01,1.64,-0.99,2.06,0.16,0.96],[0.19,2.07,0.62,0.76,-0.22,1.7,-0.81,1.86,0.15,0.94],[0.37,2.26,0.56,0.9,-0.5,1.68,-0.53,1.56,0.15,0.93],[0.62,2.38,0.44,0.93,-0.74,1.54,-0.2,1.27,0.16,0.93]],"walk":[[0.4,1.2,0.18,0.38,-0.12,0.62,-0.35,0.57,-0.05,1.02],[0.49,1.05,0.11,0.37,-0.2,0.57,-0.22,0.58,-0.04,1.02],[0.54,0.82,0.04,0.38,-0.3,0.57,-0.1,0.58,-0.02,1.02],[0.56,0.58,-0.04,0.37,-0.39,0.55,0.0,0.57,-0.01,1.01],[0.59,0.41,-0.13,0.33,-0.45,0.47,0.08,0.56,-0.01,1.0],[0.64,0.39,-0.22,0.31,-0.52,0.44,0.13,0.6,-0.02,0.99],[0.64,0.41,-0.27,0.34,-0.58,0.45,0.17,0.63,-0.03,0.98],[0.56,0.38,-0.28,0.43,-0.59,0.42,0.23,0.61,-0.03,0.98],[0.5,0.4,-0.22,0.64,-0.59,0.45,0.25,0.63,-0.04,0.98],[0.45,0.44,-0.09,0.9,-0.56,0.48,0.21,0.69,-0.04,0.99],[0.38,0.45,0.07,1.09,-0.48,0.49,0.14,0.74,-0.04,1],[0.29,0.42,0.24,1.17,-0.38,0.48,0.06,0.77,-0.03,1.01],[0.21,0.4,0.37,1.13,-0.27,0.47,-0.01,0.75,-0.03,1.02],[0.13,0.38,0.48,0.98,-0.18,0.48,-0.08,0.72,-0.02,1.02],[0.06,0.38,0.56,0.77,-0.09,0.5,-0.16,0.67,-0.02,1.02],[-0.0,0.39,0.62,0.52,-0.02,0.56,-0.25,0.63,-0.02,1.01],[-0.06,0.43,0.65,0.39,0.02,0.65,-0.38,0.62,-0.03,1.0],[-0.1,0.5,0.69,0.46,0.03,0.78,-0.51,0.63,-0.03,0.98],[-0.14,0.53,0.65,0.5,0.03,0.88,-0.58,0.6,-0.04,0.98],[-0.16,0.59,0.59,0.52,0.01,0.96,-0.61,0.56,-0.05,0.98],[-0.11,0.77,0.53,0.5,-0.05,1.05,-0.62,0.54,-0.06,0.98],[0.02,1.03,0.47,0.56,-0.11,1.08,-0.58,0.52,-0.06,0.99],[0.15,1.2,0.39,0.53,-0.14,1.01,-0.51,0.5,-0.05,1.0],[0.28,1.24,0.28,0.45,-0.15,0.84,-0.43,0.51,-0.05,1.01]]};
  const MS=(cl,ph)=>{const f=MOC[cl],n=f.length,x=(ph-Math.floor(ph))*n,i=x|0,t=x-i,a=f[i],b=f[(i+1)%n];return a.map((v,k)=>v+(b[k]-v)*t)};
  function anim(m,sp,dt){
    m.ss=(m.ss??0)+(sp-(m.ss??0))*Math.min(1,dt*7);const v0=m.ss;
    m.ph=(m.ph||0)+dt*(v0<.25?.4:v0<2.2?v0/1.35:v0/2.6*(1+Math.max(0,v0-5)*.04));
    const wI=clamp(1-v0/1.1,0,1),wR=clamp((v0-1.7)/1.7,0,1),wW=Math.max(0,1-wI-wR),r=clamp((v0-5)/2.5,0,1);
    const I=MS('idle',G.time*.4+(m.k0??(m.k0=rnd()))),W=MS('walk',m.ph),R=MS('run',m.ph),q=I.map((x,k)=>x*wI+W[k]*wW+R[k]*wR);
    const amp=1+.15*r;
    m.g.rotation.x=0;m.g.position.y=0;
    m.hips[0].rotation.x=-q[2]*amp;m.knees[0].rotation.x=q[3]*amp;m.hips[1].rotation.x=-q[0]*amp;m.knees[1].rotation.x=q[1]*amp;
    m.hips[0].rotation.z=m.hips[1].rotation.z=0;
    m.arms[0].rotation.x=-q[6]*amp;m.elbows[0].rotation.x=-q[7];m.arms[1].rotation.x=-q[4]*amp;m.elbows[1].rotation.x=-q[5];
    m.arms[0].rotation.z=-.1-.05*r;m.arms[1].rotation.z=.1+.05*r;
    m.body.rotation.x=q[8]*.9+.06*r;m.body.position.y=(q[9]-1.028)*.85;
    if(m.head)m.head.rotation.x=-m.body.rotation.x*.6;
  }

  function mxHuman(pal,num,name){if(HM.ok)return hmBuild(T,sc,pal,num,name,ctex,GEO,cd,{eco:ECO(),tv,hi:!hooks.TOUCH,rd});const root=T.SkeletonUtils.clone(MX.tpl),s=1.8/MX.H*(.95+rnd()*.1);root.scale.setScalar(s);const cols=pal.map(c=>new T.Color(c));
    root.traverse(o=>{if(!o.isSkinnedMesh)return;const R=MX.reg[o.userData.mi],src=o.geometry,ge=new T.BufferGeometry();for(const k in src.attributes)ge.setAttribute(k,src.attributes[k]);ge.setIndex(src.index);
      const ca=new Float32Array(R.length*3);for(let i=0;i<R.length;i++){const c=cols[R[i]];ca[i*3]=c.r;ca[i*3+1]=c.g;ca[i*3+2]=c.b}ge.setAttribute('color',new T.BufferAttribute(ca,3));o.geometry=ge;o.material=MX.mat;o.castShadow=true;o.frustumCulled=false});
    const g=new T.Group();g.rotation.order='YXZ';g.add(root);sc.add(g);const mixer=new T.AnimationMixer(root),act={};for(const n in MX.clips)act[n]=mixer.clipAction(MX.clips[n]);
    for(const n of['idle','walk','run','strafeL','strafeR']){act[n].play();act[n].setEffectiveWeight(0)}act.idle.setEffectiveWeight(1);act.idle.time=rnd()*2;act.run.time=rnd()*.7;act.walk.time=rnd();
    const B={};root.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});g.updateMatrixWorld(true);
    if(num!=null){const sh=pal[0],so=pal[1],ink=cd(sh,'#ffffff')<200?'#14213d':'#ffffff';
      const t=ctex(128,128,c=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';if(name){let fs=24;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`;const up=name.toUpperCase();while(c.measureText(up).width>118&&fs>12){fs--;c.font=`800 ${fs}px "Saira Condensed",Impact,sans-serif`}c.fillText(up,64,20)}c.font='800 86px "Saira Condensed",Impact,sans-serif';c.fillText(num,64,82)});
      const n=new T.Mesh(GEO.back,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));n.scale.set(.85,.85,1);n.position.set(0,MX.chestY*s-.04,MX.backZ*s-.015);n.rotation.y=Math.PI;sc.add(n);B.Spine2.attach(n);
      const ft=ctex(128,96,c=>{c.fillStyle=so===sh?ink:so;c.beginPath();c.moveTo(14,14);c.lineTo(46,14);c.lineTo(46,40);c.quadraticCurveTo(46,56,30,64);c.quadraticCurveTo(14,56,14,40);c.closePath();c.fill();c.fillStyle=ink;c.font='800 40px "Saira Condensed",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(num,64,80)});
      const fr=new T.Mesh(GEO.front,new T.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false}));fr.scale.set(.8,.8,1);fr.position.set(0,MX.chestY*s,MX.frontZ*s+.015);sc.add(fr);B.Spine2.attach(fr)}
    return{mx:true,g,root,mixer,act,B,ph:0}}
  R3.mxHuman=mxHuman;
  const mkP=p=>{const tm=p.team;const gk=p.role==='GK';if(MX.ok){const h=(p.i*7+tm.T.c.charCodeAt(1))%13,st=hooks.pskin(tm.T.c,p.i),sk=hooks.SKT[st-1],sh=gk?tm.gkc:tm.sh;if(st>=4&&!p.hairSet){p.hair=['#111111','#1b120c','#2c1b10'][p.i%3];p.hairSet=1}const tp=G.wx?G.wx.temp:20,ls=gk||tp<11||(tp<16&&(p.i*5+tm.T.c.charCodeAt(0))%3===0);p.m3=mxHuman([sh,gk?'#1a1a1a':tm.so,gk?'#222':(tm.pat==='str'?tm.so:tm.sh),sk,BOOTS[h%BOOTS.length],p.hair,gk?'#f0f0f0':sk,gk?sh:sk,ls,gk?'':tm.pat,tm.pc],p.num,p.name);return}const h=(p.i*7+tm.T.c.charCodeAt(1))%13;p.m3=human(gk?tm.gkc:tm.sh,gk?'#1a1a1a':tm.so,gk?'#222':(tm.pat==='str'?tm.so:tm.sh),hooks.SKT[hooks.pskin(tm.T.c,p.i)-1],p.hair,p.num,gk,p.name,h,BOOTS[h%BOOTS.length],!gk&&tm.pat==='str'?tm.pc:null)};
  for(const tm of G.teams)for(const p of tm.pl)mkP(p);/* remplaçant : le maillot du sortant (textures propres à lui) est rendu à la carte graphique */R3.rebuild=p=>{if(p.m3){sc.remove(p.m3.g);p.m3.g.traverse(o=>{const m=o.material,k=m&&m.userData&&(m.userData.kit||m.userData.nt);if(k){k.dispose();m.dispose()}if(o.skeleton)o.skeleton.dispose()})}mkP(p)};
  const refC=[G.A.sh,G.B.sh].some(c=>cd(c,'#d7ff3a')<140)?'#151515':'#d7ff3a';
  const RH=(c,sk,hr)=>MX.ok?mxHuman([c,'#111','#111',sk,'#111',hr,sk,sk],null):human(c,'#111','#111',sk,hr,null);
  const refs=[{m:RH(refC,'#c68642','#1b120c'),x:45,y:40,k:'ref'},{m:RH(refC,'#e0ac69','#3b2416'),x:70,y:-.6,k:'l1'},{m:RH(refC,'#8d5524','#111'),x:35,y:PH+.6,k:'l2'}];R3.refs=refs;
  const handAt=(m,o,dx,dy,dz)=>{if(!m.mx){o.position.set(dx,dy,dz);m.elbows[1].add(o);return}m.g.updateMatrixWorld(true);const hp=m.B.RightHand.getWorldPosition(new T.Vector3());o.position.set(hp.x+dx*.3,hp.y-.05,hp.z+dz*.5);sc.add(o);m.B.RightHand.attach(o)};
  for(const r of refs.slice(1)){const f=new T.Mesh(new T.PlaneGeometry(.35,.25),new T.MeshLambertMaterial({color:'#ff3b1f',side:T.DoubleSide}));handAt(r.m,f,.05,-.3,.2)}
  {const cm=new T.Mesh(new T.PlaneGeometry(.11,.15),new T.MeshBasicMaterial({color:'#ffd400',side:T.DoubleSide}));cm.visible=false;const rm=refs[0].m;if(rm.mx&&rm.act&&rm.act.refY&&rm.B.LeftHand){rm.g.updateMatrixWorld(true);const hp=rm.B.LeftHand.getWorldPosition(new T.Vector3());cm.position.set(hp.x,hp.y+.1,hp.z);sc.add(cm);rm.B.LeftHand.attach(cm)}else handAt(rm,cm,0,-.36,.06);refs[0].card=cm}
  // sélectionneurs : même modèle humain que les joueurs (costume sombre), animés
  const coaches=MX.ok?[RH('#20252d','#e0ac69','#555'),RH('#20252d','#8d5524','#222')]:[human('#20252d','#20252d','#111','#e0ac69','#555',null),human('#20252d','#20252d','#111','#8d5524','#222',null)];
  const coachS=coaches.map((m,i)=>({m,x:i?57:48,y:-2,fx:0,fy:1,vx:0,vy:0,vx0:0,k:'coach',role:'coach'}));
  coaches[0].g.position.copy(W(48,-2,0));coaches[1].g.position.copy(W(57,-2,0));R3.coaches=coaches;
  {const fo={m:RH(refC,'#e0ac69','#2a1a10'),x:52.5,y:-1.5,fx:0,fy:1,vx0:0,vx:0,vy:0};fo.m.g.position.copy(W(52.5,-1.5,0));fo.m.g.rotation.y=0;
    const bc=document.createElement('canvas');bc.width=256;bc.height=224;const bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;
    const bd=new T.Group(),fr=new T.Mesh(new T.BoxGeometry(.78,.7,.06),lam('#111')),fc=new T.Mesh(new T.PlaneGeometry(.72,.63),new T.MeshBasicMaterial({map:bt,toneMapped:false}));fc.position.z=.035;bd.add(fr);bd.add(fc);
    const bk=fc.clone();bk.rotation.y=Math.PI;bk.position.z=-.035;bd.add(bk);sc.add(bd);bd.visible=false;let key='',up=0;
    const draw=(o,i,col)=>{const x=bc.getContext('2d');x.fillStyle='#050505';x.fillRect(0,0,256,224);x.fillStyle=col||'#444';x.fillRect(0,0,256,10);x.textAlign='center';x.textBaseline='middle';
      x.font='800 92px "Saira Condensed",Impact,sans-serif';x.shadowBlur=14;x.shadowColor='#ff2a2a';x.fillStyle='#ff3b3b';x.fillText(String(o),150,62);x.shadowColor='#2aff6a';x.fillStyle='#34ff78';x.fillText(String(i),150,166);
      x.shadowBlur=0;x.font='800 40px sans-serif';x.fillStyle='#ff3b3b';x.fillText('◀',52,62);x.fillStyle='#34ff78';x.fillText('▶',52,166);bt.needsUpdate=true};
    R3.foUpd=dt=>{const S=G.phase==='sub'?G.subS:null,on=!!S&&G.time-S.t0>.35;up+=((on?1:0)-up)*Math.min(1,dt*4);
      if(S){const e=S.L[S.k%S.L.length],k=e.outN+'/'+e.inN+'/'+e.tm.T.c;if(k!==key){key=k;draw(e.outN,e.inN,e.tm.sh)}}
      bd.visible=up>.03;fo.vx0=0;if(fo.m.mx)mxUpdate(fo,fo.m,0,dt,0);
      if(fo.m.mx&&up>.03){fo.m.g.updateMatrixWorld(true);const a=up;mxAim(fo.m.B.RightArm,fo.m.B.RightForeArm,.25,a*1.6-.6,.35);mxAim(fo.m.B.LeftArm,fo.m.B.LeftForeArm,-.25,a*1.6-.6,.35);
        const hp=fo.m.B.RightHand.getWorldPosition(new T.Vector3()),hq=fo.m.B.LeftHand.getWorldPosition(new T.Vector3());bd.position.set((hp.x+hq.x)/2,(hp.y+hq.y)/2+.32,(hp.z+hq.z)/2+.05)}
      else bd.position.copy(W(52.5,-1.2,1.1+up*1.25));bd.rotation.set(0,0,0)};R3.fo=fo}
  // ballon
  const btex=ctex(256,128,(c,w,h)=>{c.fillStyle='#f4f4f4';c.fillRect(0,0,w,h);c.fillStyle='#1d2126';for(let i=0;i<12;i++){const x=(i%6)*w/6+(i>5?w/12:0),y=i>5?h*.7:h*.3;c.beginPath();for(let k=0;k<5;k++){const a=k*1.2566;c.lineTo(x+14*Math.cos(a),y+14*Math.sin(a))}c.fill()}});
  let prise=null; // ballon qui rejoint les mains du gardien
  const BRAD=.115,ball=new T.Mesh(new T.SphereGeometry(BRAD,24,16),new T.MeshLambertMaterial({map:btex}));ball.castShadow=true;sc.add(ball);
  /* modèle du ballon décodé et analysé une seule fois, puis cloné à chaque match (géométries et texture communes) */
  try{const bb=BALL3D||!T.GLTFLoader?null:b64buf('ball3d');if(bb)BALL3D=new Promise((ok,ko)=>new T.GLTFLoader().parse(bb,'',g=>ok(g.scene),ko));if(BALL3D)BALL3D.then(src=>{const o=src.clone(),bx=new T.Box3().setFromObject(o),c=bx.getCenter(new T.Vector3()),sz=bx.getSize(new T.Vector3()).x||1,k=2*BRAD/sz;
    o.traverse(m=>{if(m.isMesh){const mt=m.material;m.material=ECO()?new T.MeshPhongMaterial({map:mt.map,shininess:40,specular:0x222222}):new T.MeshStandardMaterial({map:mt.map,roughness:.36,metalness:0});m.castShadow=true}});
    const pv=new T.Group();o.position.sub(c);pv.add(o);pv.scale.setScalar(k);ball.add(pv);ball.material.visible=false}).catch(e=>{BALLERR.v=''+e})}catch(e){BALLERR.v=e.message}
  const bsh=new T.Mesh(new T.CircleGeometry(BRAD,16),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false}));bsh.rotation.x=-Math.PI/2;sc.add(bsh);
  // buts
  const postM=ECO()?new T.MeshLambertMaterial({color:0xffffff,emissive:0x333333}):new T.MeshStandardMaterial({color:0xffffff,emissive:0x222222,roughness:.25,metalness:.35});const netM=new T.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.42});
  const bar=(a,b,r,m)=>{const d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());o.castShadow=true;sc.add(o);decor.push(o);return o};
  const grid=(p0,pu,pv,nu,nv)=>{const g=new T.PlaneGeometry(1,1,nu,nv),pa=g.attributes.position;for(let i=0;i<pa.count;i++){const u=pa.getX(i)+.5,v=pa.getY(i)+.5;pa.setXYZ(i,p0.x+u*pu.x+v*pv.x,p0.y+u*pu.y+v*pv.y,p0.z+u*pu.z+v*pv.z)}const m=new T.Mesh(g,netM);sc.add(m);return m};
  const nets=[];
  for(const s of[1,-1]){const x=s>0?0:PW,H=2.44,d=2.1,hb=1.8;
    const A0=W(x,GY0,0),A1=W(x,GY1,0),T0=W(x,GY0,H),T1=W(x,GY1,H),B0=W(x-s*d,GY0,0),B1=W(x-s*d,GY1,0),C0=W(x-s*d,GY0,hb),C1=W(x-s*d,GY1,hb);
    bar(A0,T0,.065,postM);bar(A1,T1,.065,postM);bar(T0.clone().add(new T.Vector3(0,0,-.06)),T1.clone().add(new T.Vector3(0,0,.06)),.065,postM);
    const sm=lam('#cfcfcf');bar(T0,C0,.03,sm);bar(T1,C1,.03,sm);bar(C0,C1,.03,sm);bar(B0,C0,.03,sm);bar(B1,C1,.03,sm);bar(B0,B1,.025,sm);
    const back=grid(B0,B1.clone().sub(B0),C0.clone().sub(B0),24,6);
    grid(A0,B0.clone().sub(A0),T0.clone().sub(A0),7,8);grid(A1,B1.clone().sub(A1),T1.clone().sub(A1),7,8);
    const roof=grid(T0,T1.clone().sub(T0),C0.clone().sub(T0),24,6);nets.push({s,back,roof,base:Float32Array.from(back.geometry.attributes.position.array),rbase:Float32Array.from(roof.geometry.attributes.position.array)});
  }
  // effets
  const pool=[];for(let i=0;i<48;i++){const s=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.visible=false;sc.add(s);pool.push({s,l:0})}
  const spawn=(k,pos,l,scale,color,add=true)=>{const p=pool.find(q=>q.l<=0);if(!p)return;p.l=l;p.L=l;p.k=k;p.s.visible=true;p.s.position.copy(pos);p.s.scale.set(scale,scale,1);p.s.material.color.set(color);p.s.material.blending=add?T.AdditiveBlending:T.NormalBlending;p.s.material.opacity=1;p.s.material.needsUpdate=true};
  const standPt=()=>{const i=(rnd()*fanBase.length)|0,a=fg.attributes.position.array;return new T.Vector3(a[i*3],fanBase[i]+.4,a[i*3+2])};
  R3.flash=n=>{for(let i=0;i<n;i++)spawn('flash',standPt(),.06+rnd()*.1,.9,'#ffffff')};
  /* but : torches groupées chez les ultras du buteur (et quelques-unes parmi ses supporters de la grande tribune, près du but, dans le champ de la caméra), fumée, confettis derrière le but */
  const GF=goalFx(T,sc,{ctex,eco:ECO(),touch:hooks.TOUCH,lum:G.wx&&G.wx.tod==='jour'?1:G.wx&&G.wx.tod==='crep'?.75:.6});R3.butFx=GF;
  R3.flare=tm=>{if(!tm)return;const a=fg.attributes.position.array,c=tm===G.A?'A':'B',L=[],pt=i=>new T.Vector3(a[i*3],fanBase[i]+1.75,a[i*3+2]);
    const grp=(src,ng,n)=>{for(let k=0;k<ng&&src.length;k++){const o=pt(src[(rnd()*src.length)|0]),pr=src.filter(i=>Math.hypot(a[i*3]-o.x,a[i*3+2]-o.z)<4.5);if(fanU.uTo.value[L.g|0])fanU.uTo.value[L.g|0].set(o.x,o.y,o.z,0);L.g=(L.g|0)+1;for(let m=0;m<n&&pr.length;m++)L.push(pt(pr.splice((rnd()*pr.length)|0,1)[0]))}};
    grp(ultras[c],ECO()?1:2,3);{const gx=G.rpGx?1:-1,f=ultras['f'+c],pr=f.filter(i=>a[i*3]*gx>12&&a[i*3]*gx<46);grp(pr.length?pr:f,1,ECO()?1:3)}const q=new T.Color(tm.sh);fanU.uToC.value.setRGB(.9+q.r*.6,.35+q.g*.8,.2+q.b*.9);GF.but(tm,L,G.rpGx?1:-1)};
  // ring & flèche du joueur contrôlé
  const ctrlM=G.ctl.map(([tm,,j,s=0])=>{const col=j===1?'#3ad0ff':'#ff6b5a';const r=new T.Mesh(new T.RingGeometry(.85,1.05,32),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.9,depthWrite:false}));r.rotation.x=-Math.PI/2;sc.add(r);
    const c=new T.Mesh(new T.ConeGeometry(.22,.4,12),new T.MeshBasicMaterial({color:col}));c.rotation.x=Math.PI;sc.add(c);const h=new T.Mesh(new T.RingGeometry(.6,.78,28),new T.MeshBasicMaterial({color:'#ffe14d',transparent:true,opacity:.8,depthWrite:false}));h.rotation.x=-Math.PI/2;h.visible=false;sc.add(h);return{tm,s,r,c,h}});
  const tgt=new T.Vector3(0,0,0),tmpV=new T.Vector3();R3.tgt=tgt;let scrKey='';
  /* profil Télé : pas de carte d'ombre ; une ombre douce au sol par joueur, arbitre et ballon, en un seul appel de dessin */
  let omb=null;const oM=new T.Matrix4();if(tv){const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);omb=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0,map:soft,transparent:true,opacity:.6,depthWrite:false,fog:false}),40);omb.frustumCulled=false;omb.renderOrder=1;sc.add(omb)}
  const ombres=()=>{let n=0;const met=(x,z,r,k)=>{if(n<40){oM.makeScale(r*k,1,r);oM.setPosition(x,.02,z);omb.setMatrixAt(n++,oM)}};
    for(const tm of G.teams)for(const p of tm.pl)if(p.m3.g.visible){const q=p.m3.g.position,al=p.dive>0||p.slide>0;met(q.x,q.z,al?1.7:1.15,1)}for(const r of refs)if(r.m.g.visible)met(r.m.g.position.x,r.m.g.position.z,1.15,1);
    const b=G.ball;met(b.x-52.5,b.y-34,.42+Math.min(.5,b.z*.05),1);omb.count=n;omb.instanceMatrix.needsUpdate=true};
  if(tv)fuseDecor(T,sc,decor);
  /* écrire la taille de la toile efface son image : resize() et setPR() notent seulement la demande, R3.render l'applique juste avant de
     dessiner, en une seule écriture et seulement si la taille change (issue 58) */
  let prV=rd.getPixelRatio(),prS='';
  R3.setPR=pr=>{prV=pr;R3.attente=true};
  R3.resize=()=>{R3.attente=true};
  /* repli Éco en plein match (core/loop.js) : même chemin de rendu qu'un match lancé en Éco (rendu direct, sans composer, MSAA ni halo), sans ombre ;
     les cibles du composer et la carte d'ombre sont rendues à la carte graphique. Le profil choisi aux réglages est relu au match suivant (initR3). */
  R3.replieEco=()=>{if(fx){fx.passes.forEach(p=>p.dispose());fx.dispose();fx=null;delete R3.fx;delete R3.bloom}
    sun.castShadow=false;if(sun.shadow.map){sun.shadow.dispose();sun.shadow.map=null}};
  const taille=()=>{R3.attente=false;const s=CW+'x'+CH+'x'+prV;if(s!==prS){prS=s;rd.setDrawingBufferSize(CW,CH,prV);if(fx){fx.setPixelRatio(prV);fx.setSize(CW,CH)}}cam.aspect=CW/CH;{let vf=cfg.cam==='near'?(hooks.TOUCH||CW<900?31:33):(hooks.TOUCH||CW<900?29:31.5);const as=CW/CH;if(as<1.6){const hf=2*Math.atan(Math.tan(vf*Math.PI/360)*1.6);const need=2*Math.atan(Math.tan(hf/2)/as),cap=46*Math.PI/180;if(need>cap){R3.dm=Math.min(2.2,Math.tan(need/2)/Math.tan(cap/2));vf=46}else{R3.dm=1;vf=need*180/Math.PI}}else R3.dm=1;cam.fov=vf}cam.updateProjectionMatrix()};
  R3.proj=(x,y,z)=>{tmpV.copy(W(x,y,z)).project(cam);return[(tmpV.x+1)/2*CW,(1-tmpV.y)/2*CH,tmpV.z<1]};
  // météo et moment de la journée
  const WXo=G.wx||{w:'beau',night:true};let wxP=null,wxV=null,wxN=0,wxK=0;
  {const w=WXo.w,tod=WXo.tod||(WXo.night?'nuit':'jour'),day=tod==='jour',dusk=tod==='crep';R3.tod=tod;
    /* G2 : éclairage de stade selon le moment (Jour, Crépuscule, Nuit). sun = la lumière qui porte l'ombre :
       le soleil le jour (bas et chaud au crépuscule), le projecteur principal la nuit. flood = les 3 autres pylônes, sans ombre. */
    const rain=w==='pluie';GU.uWet.value=rain?1:0;
    if(day){const sky={beau:0x8db8ea,pluie:0x8e98a3,chaud:0xb8cde0,froid:0xc4d3e2}[w];sc.background=new T.Color(sky);sc.fog=new T.Fog(sky,rain?70:120,rain?220:320);
      hemi.intensity=(rain?.75:.9)*T.LI;hemi.color.set(w==='chaud'?0xfff0d8:0xdfeaff);hemi.groundColor.set(0x3c5a2c);sun.intensity=(rain?.45:w==='froid'?.85:1.15)*T.LI;sun.color.set(w==='chaud'?0xffdcae:0xfff6e8);fill.intensity=.45*T.LI;
      R3.sunOff.set(22,55,18);for(const h of halos)h.material.opacity=0;fanU.uB.value=1}
    else if(dusk){sc.background=new T.Color(0x3b3352);sc.fog=new T.Fog(rain?0x4a4250:0x6a5060,rain?70:110,rain?210:290);
      hemi.intensity=.6*T.LI;hemi.color.set(0xffb48a);hemi.groundColor.set(0x2a3a22);sun.intensity=(rain?.5:.95)*T.LI;sun.color.set(0xff9a5a);fill.intensity=.3*T.LI;fill.color.set(0x8c96ff);
      R3.sunOff.set(62,30,10);for(const f of flood)f.intensity=.22*T.LI;for(const h of halos)h.material.opacity=.45}
    else{if(rain){sc.background=new T.Color(0x05070b);sc.fog=new T.Fog(0x070a10,60,200)}if(w==='froid'){sc.fog=new T.Fog(0x0a1220,90,240)}
      hemi.intensity=.32*T.LI;hemi.color.set(0x9fb4ff);hemi.groundColor.set(0x1c3018);sun.intensity=(rain?.85:1.1)*T.LI;sun.color.set(w==='chaud'?0xffe6c0:0xfff1dc);fill.intensity=.15*T.LI;
      R3.sunOff.set(-38,48,-30);for(const f of flood)f.intensity=.3*T.LI}
    /* profil Télé : une seule lumière directionnelle, l'appoint passe dans la lumière d'ambiance */
    if(tv){hemi.intensity+=fill.intensity*.5;sc.remove(fill)}
    R3.sunDir.copy(R3.sunOff).normalize();
    /* tribunes : le soleil atteint ceux que le toit ne couvre pas ; la nuit, les projecteurs éclairent surtout les premiers rangs ; fond de gradin plus sombre sous l'étage */
    {const S=R3.sunDir,A=fg.attributes.lum.array,P=fg.attributes.position.array,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
      for(let i=0;i<fanZ.length;i++){const q=fanX[i],[yf,zf]=q.userData.toit,lz=S.x*Math.sin(q.rotation.y)+S.z*Math.cos(q.rotation.y),z=fanZ[i],y=P[i*3+1];
        A[i*2]=day||dusk?ss(zf-1,zf+1,z+lz*(yf-y)/S.y):1-.75*ss(4,34,-z);A[i*2+1]=(1-.35*ss(10,15,-z)*(z>-16?1:0))*(1-.25*ss(25,31,-z)*(z>-32?1:0))}
      fg.attributes.lum.needsUpdate=true;fanU.uNuit.value=day?0:dusk?.7:1;const a=fanU.uL1.value,b=fanU.uL2.value;
      if(day){if(rain){a.setRGB(.8,.84,.9);b.setRGB(.68,.72,.8)}else{a.setRGB(1.22,1.14,1);b.setRGB(.64,.7,.84)}}else if(dusk){a.setRGB(1.35,.92,.62);b.setRGB(.66,.58,.74)}else{a.setRGB(1.12,1.12,1.16);b.setRGB(.5,.54,.68)}}
    /* boîte d'ombre resserrée sur l'axe incliné : l'empreinte au sol reste de ±32 m quel que soit l'angle de la lumière */
    {const sh=R3.shS=R3.sunDir.y,c=sun.shadow.camera;c.top=32*sh;c.bottom=-32*sh;c.far=160;c.updateProjectionMatrix()}
    /* ciel en équirectangulaire : fond (hors Éco) + carte d'environnement PMREM pour les reflets (ballon, poteaux) */
    if(!ECO())try{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
      const st=day?(rain?['#6f7a86','#9aa4ae','#b8c0c6']:['#3f78c8','#8db8ea','#dfeaf6']):dusk?['#1d1c3c','#7a4a6a','#ff9a5a']:['#02040a','#060a14','#101624'];
      g.addColorStop(0,st[0]);g.addColorStop(.42,st[1]);g.addColorStop(.5,st[2]);g.addColorStop(.52,'#2a3a24');g.addColorStop(1,'#14200f');x.fillStyle=g;x.fillRect(0,0,512,256);
      if(!day)for(let i=0;i<4;i++){const px=64+i*128,py=88,r=x.createRadialGradient(px,py,0,px,py,22);r.addColorStop(0,'rgba(255,250,235,1)');r.addColorStop(1,'rgba(255,240,210,0)');x.fillStyle=r;x.fillRect(px-22,py-22,44,44)}
      if(day&&!rain){const r=x.createRadialGradient(150,60,0,150,60,30);r.addColorStop(0,'rgba(255,255,240,1)');r.addColorStop(1,'rgba(255,255,240,0)');x.fillStyle=r;x.fillRect(110,20,80,80)}
      const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.mapping=T.EquirectangularReflectionMapping;
      const pm=new T.PMREMGenerator(rd),env=pm.fromEquirectangular(tx);pm.dispose();sc.environment=env.texture;sc.environmentIntensity=day?.9:dusk?.7:.55;R3.envRT=env;
      if(!rain||!day)sc.background=tx}catch(e){console.warn('env',e)}
    if(w==='pluie'){gp.material.color.setRGB(.82,.86,.9);gp.material.needsUpdate=true}else if(w==='froid'){gp.material.color.setRGB(.9,.95,1)}else if(w==='chaud'){gp.material.color.setRGB(1,.96,.84)}
    if(w==='pluie'||w==='froid'){const rain=w==='pluie';wxN=rain?(hooks.TOUCH?900:1600):(hooks.TOUCH?600:1000);wxK=rain?1:0;const pos=new Float32Array(wxN*(rain?6:3));wxV=new Float32Array(wxN*3);
      for(let i=0;i<wxN;i++){const x=(rnd()-.5)*80,y=rnd()*28,z=(rnd()-.5)*60;wxV[i*3]=x;wxV[i*3+1]=y;wxV[i*3+2]=z}
      const gm=new T.BufferGeometry();gm.setAttribute('position',new T.BufferAttribute(pos,3));
      wxP=rain?new T.LineSegments(gm,new T.LineBasicMaterial({color:0xb8cce4,transparent:true,opacity:WXo.night?.45:.35,depthWrite:false})):new T.Points(gm,new T.PointsMaterial({color:0xffffff,size:.26,map:soft,transparent:true,depthWrite:false,opacity:.9}));wxP.frustumCulled=false;sc.add(wxP)}}
  R3.render=dt=>{const p0=PERF.on?performance.now():0;let pj=0;if(R3.attente)taille();
    if(wxP){const pa=wxP.geometry.attributes.position.array,ox=tgt.x,oz=tgt.z,t=G.time;
      for(let i=0;i<wxN;i++){let x=wxV[i*3],y=wxV[i*3+1],z=wxV[i*3+2];if(wxK){y-=24*dt;x-=3*dt}else{y-=1.4*dt;x+=Math.sin(t*.8+i)*.4*dt}if(y<0){y+=28;x=(rnd()-.5)*80;z=(rnd()-.5)*60}if(x<-40)x+=80;wxV[i*3]=x;wxV[i*3+1]=y;
        if(wxK){const j=i*6;pa[j]=x+ox;pa[j+1]=y;pa[j+2]=z+oz;pa[j+3]=x+ox+.12;pa[j+4]=y+.9;pa[j+5]=z+oz}else{const j=i*3;pa[j]=x+ox;pa[j+1]=y;pa[j+2]=z+oz}}
      wxP.geometry.attributes.position.needsUpdate=true}
    const b=G.ball,t=G.time;
    // caméra
    const cf=G.phase==='goal'&&G.celP&&G.time-G.goalT>.9?G.celP:null;let tx,tz,zc=null;
    if(cf){let sx=cf.x,sy=cf.y,n=1;for(const q of cf.team.pl)if(q!==cf&&dist(q,cf)<4.5){sx+=q.x;sy+=q.y;n++}tx=clamp(sx/n-52.5,-52,52);tz=clamp(sy/n-34,-30,33)}
    else if(G.spOn&&G.spOn.type==='corner'&&b.owner&&b.owner.locked)[tx,tz,zc]=cornerCadre(G.spOn,cam.fov,cam.aspect,R3.dm||1,cfg.cam==='near');
    else if(G.spOn&&G.spC&&b.owner&&b.owner.locked){const L=G.spC.L,fx2=L.reduce((a,q)=>a+q.x,0)/L.length,fy2=L.reduce((a,q)=>a+q.y,0)/L.length;
       tx=clamp(b.x*.45+fx2*.55-52.5,-50,50);tz=clamp(b.y*.45+fy2*.55-34,-33,35)}
     else if(G.thrW&&G.phase==='dead'||G.spType==='throw'&&b.owner&&b.owner.locked){const th=G.thrW&&G.phase==='dead'?G.thrW:{x:b.x,y:b.y},inw=th.y<34?1:-1;tx=clamp(th.x-52.5,-48,48);tz=clamp(th.y+inw*2.2-34,-31,33.5)}
     else{[tx,tz]=bcastAim(b)}
    {const thr=!cf&&(G.thrW&&G.phase==='dead'||G.spType==='throw'&&b.owner&&b.owner.locked),bs=Math.hypot(b.vx,b.vy),gx=Math.min(b.x,PW-b.x);let zt=thr?.6:zc||(G.spOn&&G.spOn.type==='corner'?1:bcastZoom(b));if(G.phase==='walk'||G.phase==='goal'||G.phase==='sub')zt=1;R3.zm=bcastZoomStep(R3.zm,zt,dt,thr);const zb=thr&&tz>10?7:0;R3.zb=(R3.zb||0)+(zb-(R3.zb||0))*Math.min(1,dt*1.6)}
    {const cs=R3.cs||(R3.cs={vx:0,vz:0}),w=cf?2:G.phase==='walk'?1.3:2.5;bcastSpring(tgt,cs,tx,tz,w,Math.min(dt,.1))}
    bcastPose(cam,tgt.x,tgt.z,R3.zm||1,R3.dm||1,cfg.cam==='near',R3.zb||0);
    if(cf&&G.time-G.goalT>1.1){const e=G.time-G.goalT-1.1;if(!G.ccp){G.ccp=cam.position.clone();G.cca=Math.atan2(cam.position.x-tgt.x,cam.position.z-tgt.z);G.ccs=tgt.x>0?-1:1;G.ccl=new T.Vector3(tgt.x,.8,tgt.z)}
      const r=Math.max(5.4,11-e*1.5),hh=Math.max(1.85,3.8-e*.42),a=G.cca+Math.min(e*.2,.85)*G.ccs,px=clamp(tgt.x+Math.sin(a)*r,-56,56),pz=clamp(tgt.z+Math.cos(a)*r,-36.5,37);const k=Math.min(1,dt*2);
      G.ccp.x+=(px-G.ccp.x)*k;G.ccp.y+=(hh-G.ccp.y)*k;G.ccp.z+=(pz-G.ccp.z)*k;const k2=Math.min(1,dt*3.5);G.ccl.x+=(tx+52.5-52.5-G.ccl.x)*k2;G.ccl.y+=(1.25-G.ccl.y)*k;G.ccl.z+=(tz-G.ccl.z)*k2;cam.position.copy(G.ccp);cam.lookAt(G.ccl)}
    else if(G.ccp){const k=Math.min(1,dt*1.4);G.ccp.lerp(cam.position,k);G.ccl.lerp(tmpV.set(tgt.x,.8,tgt.z),k);if(G.ccp.distanceTo(cam.position)<.3)G.ccp=null;else{cam.position.copy(G.ccp);cam.lookAt(G.ccl)}}
    if(R3.camOv)R3.camOv(cam);
    if(G.rpS)rpCam(cam,dt);else if(G.ref)refCam(cam,dt);
    if(R3.foUpd)R3.foUpd(dt);
    if(G.phase==='sub'&&G.subS){const S=G.subS,e=S.L[S.k%S.L.length],c=e.c,fx=(clamp(c.x,32,73)*.35+52.5*.65)-52.5,fz=clamp(c.y,-3,14)*.2-34+.6;
      if(!G.scp){G.scp=cam.position.clone();G.scl=new T.Vector3(tgt.x,.8,tgt.z)}const k=Math.min(1,dt*1.5);G.scp.lerp(tmpV.set(fx*.9,3.4,fz+10.5),k);G.scl.lerp(tmpV.set(fx,1.45,fz),k);cam.position.copy(G.scp);cam.lookAt(G.scl)}
    else if(G.scp){G.ccp=G.scp;G.ccl=G.scl;G.scp=null;cam.position.copy(G.ccp);cam.lookAt(G.ccl)}
    {/* la caméra d'ombre suit la zone filmée, calée sur la grille des texels (pas de scintillement des ombres) */
      const sd=R3.sunDir,sx=sd.z,sz=-sd.x,sn=Math.hypot(sx,sz)||1,ux=sx/sn,uz=sz/sn,vx=-sd.y*uz,vy=sd.x*uz-sd.z*ux,vz=sd.y*ux,te=64/sun.shadow.mapSize.x,tv=te*R3.shS;
      const cu=tgt.x*ux+tgt.z*uz,cv=tgt.x*vx+tgt.z*vz,du=Math.round(cu/te)*te-cu,dv=Math.round(cv/tv)*tv-cv;
      const ox=tgt.x+ux*du+vx*dv,oy=vy*dv,oz=tgt.z+uz*du+vz*dv;sun.target.position.set(ox,oy,oz);sun.position.set(ox+R3.sunOff.x,oy+R3.sunOff.y,oz+R3.sunOff.z)}
    // joueurs
    for(const tm of G.teams)for(const p of tm.pl){const m=p.m3,sp=Math.hypot(p.vx,p.vy);
      if(m.mx){m.g.position.copy(W(p.x,p.y,0));const h=Math.atan2(p.fx,p.fy);let dh=h-(m.h0??h);if(dh>Math.PI)dh-=2*Math.PI;if(dh<-Math.PI)dh+=2*Math.PI;m.h0=h;const lt=clamp(-dh/(dt||.016)*sp*.02,-.22,.22);m.lean=(m.lean||0)+(lt-(m.lean||0))*Math.min(1,dt*6);{if(m.yw==null||p.dive>0||G.phase==='replay'&&!dt)m.yw=h;let d=h-m.yw;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;const own=G.ball.owner===p,k=Math.min(1,dt*(sp>4?11:own?10:7)),st=d*k,mx=dt*(sp>4?8:own?10:8);m.yw+=Math.abs(st)>mx?Math.sign(st)*mx:st;if(Math.abs(d)<.002)m.yw=h}m.g.rotation.y=m.yw;m.g.rotation.z=m.one?0:m.lean;m.g.position.y=p.role==='GK'&&p.dive>0&&p.dvT?(p.dvh||0)*(m.hm?.3:.65)*Math.sin(Math.min(1,(1-p.dive/p.dvT)*1.7)*Math.PI):0;
        if(p.jmp&&G.time>=p.jmp&&G.time-p.jmp<.7)m.g.position.y+=.45*Math.sin((G.time-p.jmp)/.7*Math.PI);const p1=PERF.on?performance.now():0;mxUpdate(p,m,sp,dt,sp>.5?(p.vx*p.fy-p.vy*p.fx)/sp:0);const p2=PERF.on?performance.now():0;hmAnchor(p,m,dt);hmIK(p,m,dt);gkBras(p,m,dt);if(PERF.on){PERF.add('ik',p2);pj+=performance.now()-p1;PERF.add('mix',p1+performance.now()-p2)}if(p.skill&&p.skill.type!=='roulette'){const k=p.skill,q=Math.min(1,k.t/k.dur);m.g.rotation.z+=(k.type==='crochet'?.3:k.type==='passement'?.18*Math.sin(q*Math.PI*4):0)}
        if(G.phase==='goal')mxCel(p,m,tm,sp,t);continue}
      anim(m,sp,dt);
      m.g.position.copy(W(p.x,p.y,0));{const h=Math.atan2(p.fx,p.fy);let dh=h-(m.h0??h);if(dh>Math.PI)dh-=2*Math.PI;if(dh<-Math.PI)dh+=2*Math.PI;m.h0=h;const lt=clamp(-dh/(dt||.016)*sp*.03,-.32,.32);m.lean=(m.lean||0)+(lt-(m.lean||0))*Math.min(1,dt*6);m.g.rotation.y=h;m.g.rotation.z=m.lean}
      if(p.ka>0){p.ka-=dt;const k=1-Math.max(0,p.ka)/.32;if(k<.4){m.hips[1].rotation.x=.7*k/.4;m.knees[1].rotation.x=1.3}else{const q=(k-.4)/.6;m.hips[1].rotation.x=.7-2*q;m.knees[1].rotation.x=1.3*(1-q)}m.hips[0].rotation.x=.1;m.knees[0].rotation.x=.3;m.arms[0].rotation.z=-.7;m.arms[1].rotation.z=.5}
      if(p.skill){const k=p.skill,q=Math.min(1,k.t/k.dur);if(k.type==='roulette')m.g.rotation.y+=q*Math.PI*2*-k.side;else if(k.type==='passement'){m.hips[0].rotation.z=Math.sin(q*Math.PI*4)*.5;m.hips[1].rotation.z=-Math.sin(q*Math.PI*4+1)*.5;m.body.rotation.z=Math.sin(q*Math.PI*4)*.15}else if(k.type==='crochet'){m.body.rotation.z=.35*Math.sin(q*Math.PI);m.hips[1].rotation.x=-.6}else if(k.type==='demi'){m.hips[1].rotation.x=-.7;m.knees[1].rotation.x=.2}else{m.hips[1].rotation.x=-.9}}
      else{m.body.rotation.z=0;m.hips[0].rotation.z=m.hips[1].rotation.z=0}
      if(p.slide>0){m.g.rotation.x=-1.05;m.g.position.y=.35;m.hips[0].rotation.x=-1.25;m.knees[0].rotation.x=0;m.hips[1].rotation.x=-.5;m.knees[1].rotation.x=1;m.arms[0].rotation.x=-.4;m.arms[1].rotation.x=-.9}
      else if(p.stun>0){m.g.rotation.x=1.45;m.g.position.y=.25}
      if(G.phase==='goal')celPose(p,m,tm,sp,t);
      if(p.role==='GK'&&p.dive>0){const q=Math.min(1,(.8-p.dive)/.25),ls=Math.sign(-p.dvs*p.fx)||1;m.g.rotation.z=-ls*1.3*q;m.g.position.y=.25+.55*Math.sin(Math.min(1,(.8-p.dive)/.6)*Math.PI)*q;m.arms[0].rotation.x=m.arms[1].rotation.x=-2.9;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.1;m.hips[0].rotation.x=-.3;m.hips[1].rotation.x=.2;m.knees[0].rotation.x=m.knees[1].rotation.x=.4}
      else if(p.role==='GK'&&p.ready&&sp<2.5){m.hips[0].rotation.x=m.hips[1].rotation.x=-.45;m.knees[0].rotation.x=m.knees[1].rotation.x=.85;m.g.position.y-=.12;m.arms[0].rotation.x=m.arms[1].rotation.x=-.7;m.arms[0].rotation.z=-.5;m.arms[1].rotation.z=.5;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.6}
      if(p.role==='GK'&&b.owner===p){m.arms[0].rotation.x=m.arms[1].rotation.x=-1.2;m.elbows[0].rotation.x=m.elbows[1].rotation.x=-.5}}
    // arbitres
    for(const r of refs){let x,y;const att=(b.owner?b.owner.team:b.lastTeam)||G.A,ad=att.dir;
      if(r.k==='ref'){// système en diagonale : derrière l'action, décalé côté gauche de l'attaque, cible lissée
        const dy0=b.y-34;x=clamp(b.x-ad*(9+Math.abs(dy0)*.12),10,95);y=clamp(b.y-14*Math.tanh(dy0/12)+ad*3,5,63)}
      else{const tmL=r.k==='l1'?G.teams.find(t=>t.dir<0):G.teams.find(t=>t.dir>0),xs=tmL.pl.map(p=>p.x).sort((a,c)=>tmL.dir>0?a-c:c-a);x=r.k==='l1'?clamp(Math.max(xs[1],b.x),52.5,PW):clamp(Math.min(xs[1],b.x),0,52.5);y=r.y0??(r.y0=r.y)}
      if(r.tx==null){r.tx=x;r.ty=y;r.vx=0;r.vy=0;r.fa=0}
      const kT=1-Math.exp(-dt*(r.k==='ref'?1.1:2.2));r.tx+=(x-r.tx)*kT;r.ty+=(y-r.ty)*kT;
      const dx=r.tx-r.x,dy=r.k==='ref'?r.ty-r.y:0,d=Math.hypot(dx,dy),calm=G.phase!=='play',vmax=calm?2.6:r.k==='ref'?7:6.5,ds=d<.8?0:Math.min(vmax,(d-.8)*.9);
      const dvx=d>.01?dx/d*ds:0,dvy=d>.01?dy/d*ds:0,ac=(calm?2.2:4)*dt,ex=dvx-r.vx,ey=dvy-r.vy,el=Math.hypot(ex,ey);
      if(el>ac){r.vx+=ex/el*ac;r.vy+=ey/el*ac}else{r.vx=dvx;r.vy=dvy}
      r.x+=r.vx*dt;r.y+=r.vy*dt;if(r.k!=='ref')r.y=r.y0;
      const m=r.m,sp=Math.hypot(r.vx,r.vy);
      m.g.position.copy(W(r.x,r.y,0));
      {let fa0=r.k==='ref'?Math.atan2(b.x-r.x,b.y-r.y):Math.atan2((b.x-r.x)*.6,34-r.y);let da=fa0-r.fa;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;r.fa+=clamp(da,-4.5*dt,4.5*dt)}
      const fa=r.fa;m.g.rotation.y=fa;const up=r.k==='ref'?!!(G.cardShow&&G.time-G.cardShow.t<2.6):!!(G.flagT&&G.time-G.flagT<2.5);
      if(m.mx){const fx=Math.sin(fa),fy=Math.cos(fa),lt=sp>.5?(r.vx*fy-r.vy*fx)/sp:0;r.fx=fx;r.fy=fy;r.vx0=r.vx;
        const rc=r.k==='ref'&&up&&m.act&&m.act.refY;if(rc&&r.cardT!==G.cardShow.t){r.cardT=G.cardShow.t;const red=G.cardShow.c!=='#ffd400';mxPlay(m,red&&m.act.refYR?'refYR':'refY',red?2.7:.25,1.1,()=>G&&G.cardShow&&G.time-G.cardShow.t<2.4)}
        mxUpdate(r,m,sp,dt,lt);if(up&&!rc){m.g.updateMatrixWorld(true);mxAim(m.B.RightArm,m.B.RightForeArm,fy*.15,1,-fx*.15);mxAim(m.B.RightForeArm,m.B.RightHand,0,1,0)}}
      else{anim(m,sp,dt);if(up){m.arms[1].rotation.x=-2.9;m.elbows[1].rotation.x=0}else if(r.k!=='ref'){m.arms[1].rotation.x=-.3}}if(r.card){r.card.visible=up;if(up)r.card.material.color.set(G.cardShow.c)}}
    for(const[i,c]of coaches.entries()){const st=G.coach&&G.coach[i],a=st?st.a:0,bx=i?57:48;if(st&&st.out){c.g.visible=false;continue}const w=a>.35?Math.sin(G.time*1.6+i)*1.6*a:0;
      if(c.mx){const S=coachS[i],nx=bx+w+Math.sin(G.time*.23+i*2)*.8,ny=-2+(a>.35?Math.min(1.2,a*1.5):0);S.vx=(nx-S.x)/Math.max(dt,.001);S.vy=(ny-S.y)/Math.max(dt,.001);S.x=nx;S.y=ny;c.g.position.copy(W(S.x,S.y,0));const fa=Math.atan2(b.x-S.x,b.y-S.y);c.g.rotation.y=fa;S.fx=Math.sin(fa);S.fy=Math.cos(fa);const sp=Math.hypot(S.vx,S.vy),lt=sp>.3?(S.vx*S.fy-S.vy*S.fx)/sp:0;mxUpdate(S,c,sp,dt,lt);if(a>.6&&c.B&&c.B.RightArm){c.g.updateMatrixWorld(true);mxAim(c.B.RightArm,c.B.RightForeArm,S.fx*.4,.9+Math.sin(G.time*6)*.3,S.fy*.4)}continue}
      c.g.position.x=bx-52.5+w;c.g.position.z=-36+(a>.35?Math.min(1.2,a*1.5):0);c.g.position.y=a>.6?Math.abs(Math.sin(G.time*7))*.1:0;anim(c,a>.35?2.2:0,dt);c.g.rotation.y=Math.atan2(b.x-52.5-c.g.position.x,b.y-34-c.g.position.z)}
    // ballon
    const bs=Math.hypot(b.vx,b.vy),go=b.owner,gm=go&&go.role==='GK'&&go.hand&&go.m3&&go.m3.B&&go.m3.B.LeftHand?go.m3:null;if(gm){gm.g.updateMatrixWorld(true);const B=gm.B,l=B.LeftHand.getWorldPosition(tmpV),lx=l.x,ly=l.y,lz=l.z,r=B.RightHand.getWorldPosition(tmpV),prv=prise&&prise.g===go?null:ball.position.clone();ball.position.set((lx+r.x)/2+go.fx*.07,Math.max(BRAD,(ly+r.y)/2),(lz+r.z)/2+go.fy*.07);
      // prise : le ballon rejoint les mains en 0,18 s depuis le dernier point affiché, au lieu d'y sauter en une image
      if(prv){prise={g:go,t:G.time,d:prv.sub(ball.position).clone()};if(prise.d.length()>1.8)prise.d.set(0,0,0)}const k=G.time<prise.t?0:clamp(1-(G.time-prise.t)/.18,0,1);ball.position.addScaledVector(prise.d,k*k*(3-2*k));ball.position.y=Math.max(BRAD,ball.position.y)}else{prise=null;ball.position.copy(W(b.x,b.y,b.z+BRAD))}if(bs>.05){tmpV.set(b.vy,0,-b.vx).normalize();ball.rotateOnWorldAxis(tmpV,-bs*dt/BRAD)}
    bsh.position.copy(W(b.x,b.y,.015));bsh.scale.setScalar(1+b.z*.15);bsh.material.opacity=.35/(1+b.z*.4);
    // filets
    for(const n of nets){const pa=n.back.geometry.attributes.position,net=G.net&&G.net.s===n.s?G.net:null,age=net?t-net.t:9;
      const ra=n.roof.geometry.attributes.position;
      if(age>=0&&age<2.2){const A=(net.a||1)*.75*Math.exp(-age*2.1);for(let i=0;i<pa.count;i++){const yy=n.base[i*3+2]+34,zz=n.base[i*3+1],r=Math.hypot(yy-net.y,(zz-Math.min(net.z,1.8))*1.3);const k=Math.exp(-r*r/4.5),w=Math.cos(age*14-r*2.6)*Math.exp(-r*.35);pa.array[i*3]=n.base[i*3]-n.s*A*(k*(age<.12?age/.12:1)+.35*w*(1-k))}pa.needsUpdate=true;
        for(let i=0;i<ra.count;i++){const yy=n.rbase[i*3+2]+34,r=Math.abs(yy-net.y);ra.array[i*3+1]=n.rbase[i*3+1]+A*.28*Math.cos(age*12-r*2.2)*Math.exp(-r*.4)}ra.needsUpdate=true;n.dirty=true}
      else if(n.dirty){pa.array.set(n.base);pa.needsUpdate=true;ra.array.set(n.rbase);ra.needsUpdate=true;n.dirty=false}}
    if(omb)ombres();
    // foule
    fanU.uT.value=t;fanU.uEx.value=G.ex||0;if(G.cm){const a=G.cm.A,b2=G.cm.B;fanU.uMA.value.set(a.m,a.pm,t-a.t0,a.w);fanU.uMB.value.set(b2.m,b2.pm,t-b2.t0,b2.w);const n=G.cm.N;fanU.uMN.value.set(n.m,n.pm,t-n.t0,n.w)}{const k=G.tifoT!=null?t-G.tifoT:99;fanU.uTifo.value=k<0||k>12?0:Math.min(1,k/1.5,(12-k)/1.5)}if(R3.flagU){R3.flagU.uT.value=t;
      /* chaque camp agite ses drapeaux selon sa propre humeur : à fond pour une joie, presque au repos quand il encaisse */
      const u=R3.flagU.uEx.value,k=1-Math.exp(-Math.max(0,dt)*2.5),c=(q,v)=>{const m=q?q.m:0,x=Math.min(1,G.ex||0);return v+((m===3?Math.max(.6,x):m===1?x*.6:m===4?0:x*.3)-v)*k};u.set(c(G.cm&&G.cm.A,u.x),c(G.cm&&G.cm.B,u.y))}fanU.uWave.value=G.wave!=null?G.wave:-999;fanU.uH.value=rd.domElement.height;
    led.offset.x=(t*.04)%1;
    if(R3.tod!=='jour')for(const h of halos)h.material.opacity=(R3.tod==='crep'?.45:.8)+Math.sin(t*1.3+h.position.x)*.05;
    for(const p of pool){if(p.l<=0)continue;p.l-=dt;if(p.l<=0){p.s.visible=false;continue}}
    /* le ralenti remonte avant le but : ni confettis ni fumée à l'image */
    GF.maj(dt,!!G.rpS);{const n=GF.torches.length,e=t-(G.goalT??-99);for(const v of fanU.uTo.value)v.w=n&&!G.rpS?Math.min(1,n/3)*(.8+rnd()*.25):0;fanU.uFla.value=e>=0&&e<7?(R3.tod==='jour'?.5:1):0}
    {const C=G.spC;R3.spM=R3.spM||[];while(R3.spM.length<4){const g=new T.Group(),r=new T.Mesh(new T.RingGeometry(.7,.92,28),new T.MeshBasicMaterial({color:'#ffe14d',transparent:true,opacity:.9,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.04;g.add(r);
      const cv=document.createElement('canvas');cv.width=cv.height=64;const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),depthTest:false,transparent:true}));sp.scale.set(.7,.7,1);sp.position.y=2.55;g.add(sp);g.userData={r,sp,cv,n:-1};g.visible=false;sc.add(g);R3.spM.push(g)}
    R3.spM.forEach((g,i)=>{const q=C&&C.L[i];g.visible=!!q&&!G.paused;if(!q)return;g.position.copy(W(q.x,q.y,0));const on=i===C.sel;g.userData.r.material.color.set(on?'#ffe14d':'#ffffff');g.userData.r.material.opacity=on?.95:.55;g.scale.setScalar(on?1+.1*Math.sin(t*8):1);
      const key=i+(on?'s':'');if(g.userData.n!==key){g.userData.n=key;const c2=g.userData.cv.getContext('2d');c2.clearRect(0,0,64,64);c2.fillStyle=on?'#ffe14d':'rgba(255,255,255,.85)';c2.beginPath();c2.arc(32,32,26,0,7);c2.fill();c2.fillStyle='#14213d';c2.font='800 34px sans-serif';c2.textAlign='center';c2.textBaseline='middle';c2.fillText(String(i+1),32,34);g.userData.sp.material.map.needsUpdate=true}})}
    for(const c of ctrlM){const hp=c.s?c.tm.p2.hint:c.tm.hint,bo=G.ball.owner;c.h.visible=!!hp&&!!bo&&bo.team===c.tm&&G.phase==='play'&&hp!==bo;if(c.h.visible){c.h.position.copy(W(hp.x,hp.y,.035));c.h.scale.setScalar(1+.12*Math.sin(t*8));c.h.material.opacity=.55+.3*Math.sin(t*8)}const p=ctlP(c.tm,c.s);c.r.visible=c.c.visible=!!p&&G.phase!=='goal';if(!p)continue;c.r.position.copy(W(p.x,p.y,.03));c.c.position.copy(W(p.x,p.y,2.35+Math.sin(t*5)*.06))}
    // écran géant
    const key=`${G.A.score}-${G.B.score}-${Math.min(G.half>2?120:90,Math.floor(G.t/G.dur*90))}-${G.phase==='goal'}`;
    if(key!==scrKey){scrKey=key;const c=scr.canvas.getContext('2d');c.fillStyle='#05070d';c.fillRect(0,0,512,256);
      if(G.phase==='goal'){c.fillStyle='#ffd23f';c.font='800 120px "Saira Condensed",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BUT !',256,128)}
      else{c.textAlign='center';c.textBaseline='middle';c.font='800 64px "Saira Condensed",Impact,sans-serif';c.fillStyle='#fff';c.fillText(G.A.T.c,100,95);c.fillText(G.B.T.c,412,95);c.fillStyle='#ffd23f';c.font='800 96px "Saira Condensed",Impact,sans-serif';c.fillText(`${G.A.score} - ${G.B.score}`,256,100);
        c.fillStyle=G.A.sh;c.fillRect(40,150,120,14);c.fillStyle=G.B.sh;c.fillRect(352,150,120,14);c.fillStyle='#9fb8a7';c.font='600 44px Barlow,sans-serif';c.fillText(Math.min(G.half>2?120:90,Math.floor(G.t/G.dur*90))+"'",256,200)}
      scr.needsUpdate=true}
    if(!R3.noGL){if(G&&G.teams)shakeWatch();applyShake(cam,dt);const p3=PERF.on?performance.now():0;if(PERF.on){PERF.add('prep',p0+pj);rd.info.autoReset=false;rd.info.reset();R3.gpuT(1)}if(fx)fx.render(dt);else rd.render(sc,cam);if(PERF.on){R3.gpuT(0);PERF.add('gl',p3)}restoreShake(cam)}
  };
  /* diagnostic (core/perf.js) : compteurs du rendu, et temps de la carte graphique quand l'extension existe */
  R3.info=()=>({profil:R3.tv?'Télé':ECO()?'Éco':'Normal',toile:gl.width+'x'+gl.height,ratio:+rd.getPixelRatio().toFixed(2),appels:rd.info.render.calls,triangles:rd.info.render.triangles,geometries:rd.info.memory.geometries,textures:rd.info.memory.textures});
  {let ex,q=null,act=false;R3.gpuT=deb=>{const c=rd.getContext();if(ex===undefined)ex=c.getExtension('EXT_disjoint_timer_query_webgl2');if(!ex)return;
    if(!deb){if(act){c.endQuery(ex.TIME_ELAPSED_EXT);act=false}return}
    if(q){if(!c.getQueryParameter(q,c.QUERY_RESULT_AVAILABLE))return;if(!c.getParameter(ex.GPU_DISJOINT_EXT))PERF.push('gpu',c.getQueryParameter(q,c.QUERY_RESULT)/1e6);c.deleteQuery(q)}
    q=c.createQuery();c.beginQuery(ex.TIME_ELAPSED_EXT,q);act=true}}
  /* fin de match : tout objet partagé entre deux matchs (textures, matériaux et géométries Ch38) garde un écouteur vers ce rendu ;
     dispose() le retire, sinon l'ancien rendu, sa scène et ses canvas restent en mémoire. Le canvas #gl est remplacé pour la même raison. */
  R3.dispose=()=>{try{gl.jete=true;const vu=new Set(),jette=x=>{if(x&&x.dispose&&!vu.has(x)){vu.add(x);x.dispose()}},mat=m=>{for(const k in m)if(m[k]&&m[k].isTexture)jette(m[k]);for(const k in m.uniforms){const v=m.uniforms[k].value;if(v&&v.isTexture)jette(v)}jette(m.userData.kit);jette(m)};
      sc.traverse(o=>{jette(o.geometry);if(o.material)[].concat(o.material).forEach(mat)});hmLibere(mat);if(MX.mat)mat(MX.mat);jette(R3.envRT);
      /* hors de portée du parcours de la scène : carte d'ombre et atlas du public (cibles de rendu) */jette(sun);(R3.fanRT||[]).forEach(jette);
      /* triangle plein écran commun à toutes les passes de Three.js */if(fx){fx.passes.forEach(jette);jette(fx)}
      rd.dispose();rd.forceContextLoss()}catch(e){console.warn('dispose',e)}
    const n=gl.cloneNode();n.width=n.height=1;gl.replaceWith(n)};
  /* pré-chauffage (appelé à la fin de startGame, avant la 1re image jouable) : envoi au GPU de toutes les textures de la scène
     (maillots CanvasTexture compris) puis compilation de tous les shaders (pelouse onBeforeCompile, joueurs, maillots),
     et un rendu à blanc complet (R3.render : caméra et ombre déjà placées sur la scène du coup d'envoi, composer + bloom) pour compiler aussi les passes et les matériaux d'ombre des joueurs. */
  R3.warm=()=>{try{const seen=new Set(),up=t=>{if(t&&t.isTexture&&!seen.has(t)){seen.add(t);rd.initTexture(t)}};
      sc.traverse(o=>{if(!o.material)return;for(const m of [].concat(o.material)){for(const k in m)up(m[k]);if(m.userData)up(m.userData.kit)}});
      rd.compile(sc,cam);R3.render(0)}catch(e){console.warn('warm',e)}};
  R3.ok=true;return true;
  }catch(e){console.error(e);R3.err=e.message+" "+(e.stack||"").split("\n")[1];R3.ok=false;return false}
}
function draw(dt=1/60){
  if(R3.ok&&CW){R3.render(dt);if(ADBG.on)try{ADBG.tick(dt)}catch(e){console.warn('animdbg',e)}if(BDBG.on)try{BDBG.tick(dt)}catch(e){console.warn('balldbg',e)}hooks.hud3d();if(cfg.radar!==false)drawMini();hooks.hudText();hooks.logoHud();return}
  if(!crowdP||!CW)return;const b=G.ball;
  const vw=CW/S,vh=CH/(S*TY),tx=b.x+b.vx*.35,ty=b.y+b.vy*.25,f=Math.min(1,dt*3.5);
  cam.x+=(tx-cam.x)*f;cam.y+=(ty-cam.y)*f;
  cam.x=clamp(cam.x,-10+vw/2,115-vw/2);cam.y=clamp(cam.y,-14+vh/2,78-vh/2);
  updFX(dt);
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1b2027';ctx.fillRect(0,0,cv.width,cv.height);
  drawWorld();
  worldT();
  for(const[tm,,j,s=0]of G.ctl){const c=ctlP(tm,s);if(!c)continue;ctx.strokeStyle=j===1?'#3ad0ff':'#ff6b5a';ctx.lineWidth=.16;ctx.beginPath();ctx.ellipse(c.x,c.y,1.1,1.1,0,0,7);ctx.stroke()}
  const L=cam.x-vw/2-3,Rr=cam.x+vw/2+3,T=cam.y-vh/2-3,B=cam.y+vh/2+5;
  const all=G.teams.flatMap(t=>t.pl).filter(p=>p.x>L&&p.x<Rr&&p.y>T&&p.y<B);
  for(const p of all)shadowPl(p);
  ctx.fillStyle='#00000050';ctx.beginPath();ctx.ellipse(b.x+.3+b.z*.5,b.y+.15+b.z*.2,.3,.3,0,0,7);ctx.fill();
  goalNet(1,false);goalNet(-1,false);
  const ents=all.map(p=>({y:p.y,p})).concat([{y:b.y+.01,b}]).sort((a,c)=>a.y-c.y);
  for(const e of ents)e.p?drawPl(e.p,dt):drawBall(b,dt);
  goalNet(1,true);goalNet(-1,true);
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
  for(const[tm,,j,s=0]of G.ctl){const c=ctlP(tm,s);if(!c)continue;const col=j===1?'#3ad0ff':'#ff6b5a',x=SX(c.x),y=SY(c.y,2.3);
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-7,y-10);ctx.lineTo(x+7,y-10);ctx.lineTo(x,y);ctx.fill();
    ctx.font='700 12px Barlow,sans-serif';ctx.fillText((G.ctl.length>1||j===2?`J${j} · `:'')+c.name,x,y-18);
    if(c.charge>0){ctx.save();hooks.chBar(ctx,x,y-34,c.charge,!c.locked);ctx.restore()}else if(c.pch!=null&&G.time-c.pch>.15){ctx.save();hooks.pwBar(ctx,x,y-34,Math.min(1,(G.time-c.pch-.12)/.9));ctx.restore()}
    if(c.sta<.98){const yy=SY(c.y,0)+8;ctx.fillStyle='#00000088';ctx.fillRect(x-16,yy,32,4);ctx.fillStyle=c.sta>.5?'#7cf29a':c.sta>.25?'#f5c542':'#ff5a4a';ctx.fillRect(x-16,yy,32*c.sta,4)}}
  const vg=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.35,CW/2,CH/2,Math.max(CW,CH)*.75);vg.addColorStop(0,'#00000000');vg.addColorStop(1,'#00000066');ctx.fillStyle=vg;ctx.fillRect(0,0,CW,CH);
  if(cfg.radar!==false)drawMini();hooks.logoHud();
  $('#score').textContent=`${G.A.score} - ${G.B.score}`;
  $('#clock').textContent=hooks.clkS();
  if(G.ban&&G.time>G.ban.until){G.ban=null;$('#ban').classList.add('hidden')}try{hooks.tkTick();hooks.ambTick()}catch(e){}
  if(G.comUntil&&G.time>G.comUntil){G.comUntil=0;$('#com').classList.add('hidden')}
}
// ordinateur : grande fenêtre Retina = trop de pixels à calculer ; on plafonne à ~2,3 millions de pixels rendus
const ECO=()=>cfg.gfx==='eco'||cfg.gfx==='tv'||cfg.gfxA==='eco'||(hooks.TVUA&&cfg.gfx!=='hd');
/* profil Télé (ultra-éco) : choisi dans les réglages (cfg.gfx='tv'), ou par « Auto » sur un navigateur de télé reconnu ; construit sur Éco, il le prolonge */
const TV=()=>cfg.gfx==='tv'||(hooks.TVUA&&cfg.gfx!=='hd'&&cfg.gfx!=='eco');
function prCap(){const d=Math.min(2,devicePixelRatio||1);if(TV())return Math.min(d,720/Math.max(1,CH));if(ECO())return Math.min(d,hooks.TVUA&&cfg.gfx!=='hd'?.75:1);if(hooks.TOUCH)return d;return Math.max(1,Math.min(d,Math.sqrt(2.3e6/Math.max(1,CW*CH))))}

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setFX(v){ FX = v; return v; }

export { cv, ctx, S, DPR, CW, CH, noiseP, crowdP, cam, TY, ZK, SKIN, FANC, FANS, FX, mkPat, resize, SX, SY, worldT, facadeT, drawWorld, goalNet, post, shadowPl, limb, drawPl, shadeC, rr, pattern, drawBall, drawMini, updFX, flashes, flares, R3, initR3, libere3D, draw, ECO, TV, prCap };

/* erreur de chargement du modèle 3D du ballon, exposée par main.js sous window.__ballErr */
export const BALLERR = { v: undefined };
