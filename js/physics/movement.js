/* Déplacement des joueurs (inertie, virages, sprint, séparation) et duels (tacles, récupérations). */
import { hooks } from '../core/state.js';
import { clamp, dist, rnd } from '../core/utils.js';
import { PH, PW } from '../config/constants.js';
import { G, cfg, ctlP, isCtrl } from '../core/state.js';
import { possess } from './ball.js';

function tackle(p,c,human){
  if(G.koPass||p.cool>0||p.stun>0||c.locked||c.role==='GK')return;p.cool=human?.6:[1.6,1.2,.9][G.diff]*(p.team.human?1.4:1);
  const d=dist(p,c),ez=human&&!c.team.human?[.6,.25,0][G.diff]:0;if(d>(human?2+ez:1.95)){if(human)p.stun=.25;return}p.anim={n:'tackle',t:G.time};
  let ch=.42+(p.team.T.s[2]-c.team.T.s[1])*.02+(human?.04+.04*(cfg.assist??1):0)-(c.skill?.25:0);
  if(!p.team.human)ch+=[-.15,0,.08][G.diff];if(!c.team.human)ch+=[.1,0,-.06][G.diff];if(human&&!c.team.human)ch+=[.18,.06,0][G.diff];
  if((c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3)ch-=.15;
  {const b0=G.ball,lo=Math.hypot(b0.x-c.x,b0.y-c.y)>(b0.dtO===c?1.25:.85);if(lo)ch+=.15;if(d>1.6)ch-=.08}
  if(rnd()<clamp(ch,.15,.85)){const b=G.ball,ax=(c.x-p.x)/(d||1),ay=(c.y-p.y)/(d||1),r=rnd(),sd=rnd()<.5?-1:1;let vx,vy,vz=0,tx,st=.35;
    const rR=p.team.human?.7:.55;if(r<rR+ez*.3){vx=p.fx*1.6+p.vx*.55;vy=p.fy*1.6+p.vy*.55;b.x=p.x+p.fx*.55;b.y=p.y+p.fy*.55;tx='Ballon récupéré'}
    else if(r<.9){const s2=2+rnd()*1.6;vx=-ay*sd*s2+ax*1.2+c.vx*.3;vy=ax*sd*s2+ay*1.2+c.vy*.3;tx='Ballon poussé';st=.45}
    else{vx=(rnd()-.5)*5+(ax+c.vx*.1)*2;vy=(rnd()-.5)*5+(ay+c.vy*.1)*2;vz=1.6+rnd()*2.4;tx='Contré, ballon en l\'air';st=.55}
    Object.assign(b,{owner:null,vx,vy,vz,z:vz?.15:0,kicker:c,kt:G.time,lastTeam:p.team,touch:p,target:null});
    b.offs=null;c.stun=st;c.charge=0;if(tx==='Ballon récupéré'){possess(p);p.anim={n:'tackle',t:G.time}}if(r>=rR||rnd()<.35)c.anim={n:'stumble',t:G.time};G.skTxt={p,txt:tx,t:G.time};hooks.sfxKick(.5);if(G.ref&&!G.ref.q){const R=G.ref,bk=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3;if(R.role==='main'&&rnd()<.3){if(hooks.refInc(p,c,{type:'stand',ball:true,behind:bk}))return}else if(R.role==='var'&&hooks.foulPen(p,c)){if(rnd()<.3){R.fake=1;try{hooks.foul(p,c,0)}finally{R.fake=0}return}if(rnd()<.45)R.miss.push({type:'nopen',t:G.time,tm:c.team,f:p,v:c})}}const bh=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3;if(bh&&rnd()<.08){hooks.foul(p,c,1);return}if(rnd()<.35)hooks.com('tackle',{tm:p.team,p})}
  else{p.stun=human&&!c.team.human?[.25,.4,.5][G.diff]:.5;const bh=(c.fx*(p.x-c.x)+c.fy*(p.y-c.y))/(d||1)<-.3;if(d<1.4&&rnd()<(bh?.25:.03))hooks.foul(p,c,bh?1:0)}
}
// contact : en facile/normal, coller le porteur adverse (IA) suffit parfois à lui prendre le ballon
function autoSteal(dt){const b=G.ball,c=b.owner;if(!c||c.team.human||c.role==='GK'||c.locked||G.koPass||G.phase!=='play')return;const rate=[1.1,.45,0][G.diff];if(!rate)return;
  for(const[tm,,,s=0]of G.ctl){const p=ctlP(tm,s);if(!p||tm.abs&(s+1)||p.role==='GK'||p.team===c.team||p.stun>0||p.slide>0||p.cool>0)continue;const d=dist(p,b);if(d>1.05)continue;const fa=(p.fx*(b.x-p.x)+p.fy*(b.y-p.y))/(d||1);if(fa<.2)continue;
    if(rnd()<rate*dt*(c.skill?.3:1)){possess(p);p.anim={n:'tackle',t:G.time};c.stun=.4;c.anim={n:'stumble',t:G.time};p.cool=.5;G.skTxt={p,txt:'Ballon chipé',t:G.time};hooks.sfxKick(.4);return}}}
function sprM(p,k){return 1+(k-1)*Math.min(1,.4+p.sta*2)*(p.inj?.35:1)}
function steer(p,tx,ty,f){const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);p.spr=f>1&&p.sta>.04;const ms=hooks.maxSpd(p)*(p.spr?sprM(p,1.3):Math.min(f,1)),s=d<.25?0:Math.min(ms,d*2.5);p.dvx=d?dx/d*s:0;p.dvy=d?dy/d*s:0}
function separate(p){for(const q of p.team.pl){if(q===p)continue;const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d<2&&d>.01){p.dvx+=dx/d*(2-d)*1.5;p.dvy+=dy/d*(2-d)*1.5}}}
function movePl(p,dt){
  if(p.wjP&&G.time>=p.wjP){p.wjP=0;p.anim={n:'head',t:G.time}}
  if(p.slide>0){if(p.cool>0)p.cool-=dt;hooks.slideStep(p,dt);return}
  if(p.stun>0){p.stun-=dt;p.dvx=p.dvy=0}
  if(p.cool>0)p.cool-=dt;if(p.qs>0)p.qs-=dt;if(p.boost>0)p.boost-=dt;if(p.skill&&G.ball.owner!==p&&p.skill.type!=='pont')p.skill=null;
  const sp0=Math.hypot(p.vx,p.vy);
  if(p.role!=='GK'&&!p.skill&&!p.locked&&sp0>=.6&&G.phase!=='walk'){const dsp=Math.hypot(p.dvx,p.dvy),own=G.ball.owner===p,hum=isCtrl(p);
    // course réaliste : le joueur tourne en arc, freine avant un demi-tour, accélère progressivement
    let h=Math.atan2(p.vy,p.vx);const ht=dsp>.2?Math.atan2(p.dvy,p.dvx):h;let dh=ht-h;dh-=Math.round(dh/(2*Math.PI))*2*Math.PI;
    const om=clamp(15/(1+sp0*.5),2.6,12)*(hum?1.3:1)*(own?.85:1);h+=clamp(dh,-om*dt,om*dt);
    const st=Math.abs(dh)>1.8&&sp0>2.5?0:dsp*Math.max(0,Math.cos(Math.min(Math.abs(dh),1.45)));const vm=hooks.maxSpd(p)*1.3;
    const up=(own?5.2:6.4)*(1-.55*Math.min(1,sp0/vm))+1.3,dn=(hum?9:7.6)*(Math.abs(dh)>1.8?1.25:1);let s2=sp0;if(st>s2)s2=Math.min(st,s2+up*dt);else s2=Math.max(st,s2-dn*dt);
    p.vx=Math.cos(h)*s2;p.vy=Math.sin(h)*s2}
  else{const turn=sp0>1&&(p.dvx*p.vx+p.dvy*p.vy)<0;const acc=(turn?(sp0>5?11:15):G.ball.owner===p?7:8.2)*(p.role==='GK'?1.4:1)*(G.phase==='walk'?.6:1)*dt;let ax=p.dvx-p.vx,ay=p.dvy-p.vy;const am=Math.hypot(ax,ay);if(am>acc){ax*=acc/am;ay*=acc/am}
  p.vx+=ax;p.vy+=ay}const sp=Math.hypot(p.vx,p.vy);
  p.fat=Math.min(1,(p.fat||0)+dt*(.3+sp/7)*.8/G.dur*G.fat);{const en=1-((p.team.T.s[3]||75)-75)*.012;if(p.spr&&sp>5&&G.phase==='play'&&!p.inj&&rnd()<dt*.00002*(1+4*(p.fat||0)))hooks.injure(p,rnd()<.3?2:1,'muscle');if(p.spr&&sp>1)p.sta=Math.max(0,p.sta-dt*.08*G.fat*en*(.55+.45*p.sta)*(1+.5*(p.fat||0)));else p.sta=Math.min(1,p.sta+dt*(sp<2.5?.16:sp<5?.1:.05)/G.fat*(1-.35*(p.fat||0)))}
  if(p.faceB&&!p.locked&&p.role==='GK'&&!p.dive){const dx=G.ball.x-p.x,dy=G.ball.y-p.y,d=Math.hypot(dx,dy)||1,t=Math.min(1,dt*8);p.fx+=(dx/d-p.fx)*t;p.fy+=(dy/d-p.fy)*t;const m=Math.hypot(p.fx,p.fy)||1;p.fx/=m;p.fy/=m}
  else if(!p.locked&&p.role!=='GK'&&G.phase==='play'&&G.ball.owner!==p&&!(isCtrl(p)&&sp>1)&&(p.jock||sp<1.4||(sp<3.3&&!(G.ball.owner&&G.ball.owner.team===p.team)))){const b=G.ball,dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)||1;let wx=dx/d,wy=dy/d;
    if(sp>.4&&!p.jock){const c=(wx*p.vx+wy*p.vy)/sp;if(c<-.35){wx=wx*.5+p.vx/sp*.5;wy=wy*.5+p.vy/sp*.5}}const t=Math.min(1,dt*(p.jock?9:5));p.fx+=(wx-p.fx)*t;p.fy+=(wy-p.fy)*t;const m=Math.hypot(p.fx,p.fy)||1;p.fx/=m;p.fy/=m}
  else if(sp>.4&&!p.locked&&!(p.role==='GK'&&p.dive>0)){/* en plongeon, le gardien reste face au jeu : les clips partent sur le côté */const t=Math.min(1,dt*(G.ball.owner===p?7.5:9)*(sp>6?.75:1));p.fx+=(p.vx/sp-p.fx)*t;p.fy+=(p.vy/sp-p.fy)*t;const m=Math.hypot(p.fx,p.fy)||1;p.fx/=m;p.fy/=m}
  p.x=clamp(p.x+p.vx*dt,-3,PW+3);p.y=clamp(p.y+p.vy*dt,-3,PH+3);/* bloqué à 3 m hors du terrain : on annule la vitesse vers l'extérieur, sinon il court sur place */if((p.x<=-3&&p.vx<0)||(p.x>=PW+3&&p.vx>0))p.vx=0;if((p.y<=-3&&p.vy<0)||(p.y>=PH+3&&p.vy>0))p.vy=0;
}

export { tackle, autoSteal, sprM, steer, separate, movePl };
