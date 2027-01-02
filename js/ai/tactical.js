/* IA des joueurs : choix de passe, tactique, placement (homePos), porteur, joueurs sans ballon, gestes, coups de pied arrêtés. */
import { hooks, provideHooks } from '../core/state.js';
import { $, clamp, dist, rnd } from '../core/utils.js';
import { PW } from '../config/constants.js';
import { G, cfg, isCtrl, other, save } from '../core/state.js';
import { intercept, kick, passTo, shoot } from '../physics/ball.js';
import { separate, sprM, steer, tackle } from '../physics/movement.js';
import { gkAI, gkRelease, gkVeille } from './goalkeeper.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get PTN() { return PTN; },
  get passType() { return passType; },
  get pickPass() { return pickPass; },
  get segD() { return segD; }
});

function segD(o,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/l,0,1);return Math.hypot(a.x+dx*t-o.x,a.y+dy*t-o.y)}
/* porteur dirigé par le CPU : les coéquipiers hors-jeu ne sont jamais choisis (issue 31), sauf sur les remises en jeu exemptées, comme dans kick().
   Équipe humaine : assistance inchangée ; en carrière (G.meP), les coéquipiers sont joués par le CPU. */
function pickPass(p,dx,dy,human,free){if(free){dx=p.team.dir;dy=0}
  let best=null,bs=-1e9;const opp=other(p.team),AS=human?(cfg.assist??1):0,
    cpu=!human&&(!p.team.human||!!G.meP&&p!==G.meP||!!p.team.abs&&p.role!=='GK')&&!(p.locked&&/^(throw|corner|gk)$/.test(G.spType||'')),offL=AS||cpu?hooks.offsideSet(p):[];
  const fromGK=G.time-(p.team.gkRelT||-99)<6&&p.role!=='GK';
  for(const m of p.team.pl){if(m===p||(cpu&&offL.includes(m))||(fromGK&&!human&&(m.role==='GK'||(m.x-p.x)*p.team.dir<-2)))continue;
    const ox=m.x-p.x,oy=m.y-p.y,d=Math.hypot(ox,oy);if(d<3||d>55)continue;
    const ang=Math.acos(clamp((ox*dx+oy*dy)/d,-1,1));if(human&&!free&&ang>1.1+.25*(cfg.assist??1))continue;
    let open=8,blk=0;for(const o of opp.pl){open=Math.min(open,dist(o,m));if(segD(o,p,m)<1.5)blk++}
    if(d>26)blk*=.3;
    const prog=(m.x-p.x)*p.team.dir;
    const tight=open<1.8?2.2:0,gkP=m.role==='GK'?(free?8:human&&ang>.35?6:3):0;const s=free?-ang*.45-d*.012+Math.min(open,6)*.34-blk*1.6+prog*.06-(d>38?1.2:0)-gkP-tight-(offL.includes(m)?3:0):human?(AS?-ang*1.5-d*.012+Math.min(open,6)*.32-blk*1.5+prog*.045-(d>38?1.2:0)-gkP-tight-(offL.includes(m)?3:0):-ang*3-d*.02+open*.08-blk*.5-(m.role==='GK'&&ang>.35?3:0)):-ang*.5+prog*.08+open*.25-blk*1.6-Math.abs(d-18)*.03-(d>26?.9:0)-gkP-tight;
    if(s>bs){bs=s;best=m}}
  return best?{m:best,s:bs}:null;
}
/* passe en profondeur proposée : coéquipier en position de hors-jeu évitée, près de la ligne adverse, avec de l'espace devant lui */
function thruCand(c){const tm=c.team,opp=other(tm),dir=tm.dir,gx=dir>0?PW:0,offL=hooks.offsideSet(c),line=tm.line||60;let best=null,bs=-1e9;
  for(const m of tm.pl){if(m===c||m.role==='GK'||m.off||offL.includes(m))continue;const d=dist(c,m),prog=(m.x-c.x)*dir,mA=dir>0?m.x:PW-m.x;if(d<8||d>40||prog<4||mA<40||mA>92||line-mA>9)continue;
    let sp=12;for(const o of opp.pl){if(o.role==='GK')continue;const ah=(o.x-m.x)*dir;if(ah>-1&&Math.abs(o.y-m.y)<7)sp=Math.min(sp,Math.max(0,ah))}if(sp<5)continue;
    const L=Math.min(7,Math.abs(gx-m.x)-3);if(L<2)continue;const ax=gx-m.x,ay=(34-m.y)*.35,al=Math.hypot(ax,ay)||1,lp={x:m.x+ax/al*L,y:m.y+ay/al*L};
    let blk=0;for(const o of opp.pl)if(o.role!=='GK'&&segD(o,c,lp)<1.6)blk++;if(blk>1)continue;
    const sc=sp*1.2+prog*.15-blk*4-Math.abs(d-22)*.1+(m.role==='FW'?3:0);if(sc>bs){bs=sc;best={m,lp}}}return best}
function passType(p,m){const tm=p.team,opp=other(tm),dir=tm.dir,d=dist(p,m);let blk=0;for(const o of opp.pl)if(o.role!=='GK'&&segD(o,p,m)<1.4&&dist(o,p)>1.2)blk++;
  const mA=dir>0?m.x:PW-m.x,line=tm.line||60,prog=(m.x-p.x)*dir;let space=true;for(const o of opp.pl){if(o.role==='GK')continue;const ah=(o.x-m.x)*dir;if(ah>-.5&&ah<9&&Math.abs(o.y-m.y)<6){space=false;break}}
  if(prog>4&&mA>38&&mA<90&&line-mA<6&&space&&m.role!=='GK'&&!hooks.offsideSet(p).includes(m))return blk&&d>14?'lobt':'through';
  const lat=Math.abs(m.y-p.y)>Math.abs(m.x-p.x)*1.6&&d>20;
  if(blk&&d>10||d>30||lat&&d>26)return 'lob';
  return lat?'lat':'ground'}
const PTN={through:'Passe en profondeur',lobt:'Ballon par-dessus',lob:'Passe lobée',lat:'Transversale'};
const TACN={def:'Défensive',eq:'Équilibrée',off:'Offensive'};
function tacLbl(){const b=$('#tacBtn');if(b&&G)b.innerHTML=({def:'🛡<span class="lb"> Déf.</span>',eq:'⚖<span class="lb"> Équil.</span>',off:'⚔<span class="lb"> Off.</span>'})[G.A.tac||'eq']}
function cycleTac(tm){const o=['def','eq','off'];tm.tac=o[(o.indexOf(tm.tac||'eq')+1)%3];if(tm===G.A){cfg.tac=tm.tac}else cfg.tac2=tm.tac;try{save()}catch(e){}tacLbl();hooks.banner('Stratégie '+TACN[tm.tac],tm.T.n,1.3)}
function aiTac(tm){if(tm.human)return;const df=tm.score-other(tm).score,late=G.half===2&&G.t>G.dur*.72;tm.tac=df<0&&(late||df<-1)?'off':df>0&&late?'def':'eq'}
function homePos(p){
  const tm=p.team,b=G.ball,d=tm.dir,bA=d>0?b.x:PW-b.x,own=b.owner,poss=own?own.team===tm:b.lastTeam===tm,tc=tm.tac||'eq',push={off:5,eq:0,def:-6}[tc];
  let tx,ty;
  if(G.spOn&&G.spOn.type==='corner'&&p.role!=='GK'){const S=G.spOn,sd=S.y<34?-1:1,att=S.tm===tm,w=Math.sin(G.time*1.3+p.i*2.3)*.7;
    const L=tm.pl.filter(q=>q.role!=='GK'&&q!==S.tk&&!q.off).sort((a,c)=>({FW:0,MF:1,DF:2}[a.role]-{FW:0,MF:1,DF:2}[c.role])||(a.i-c.i)),k=L.indexOf(p);
    const SL=att?[[99,-4],[98,3],[94.5,0],[95,6.5],[93,-7],[88,1],[85,-13]]:[[5.5,-3],[5.5,3],[6.5,-7],[6.5,8],[10,0],[11,-5],[11,5],[16,-9],[17,3]];
    let ax,oy;if(k>=0&&k<SL.length){[ax,oy]=SL[k];ax+=w;oy+=w*1.4}else{ax=att?54:36;oy=(p.by-34)*.5}
    return[d>0?ax:PW-ax,clamp(34-oy*sd,3,65)]}
  if(poss){tx=p.bx+(bA-52.5)*.55+9+push*.6;ty=p.by+(b.y-34)*.32;if(tc==='off'&&p.role!=='DF')ty=34+(p.by-34)*1.12+(b.y-34)*.3}
  else{// bloc défensif : compact, coulisse côté ballon, ligne selon la stratégie
    const cmp={off:.92,eq:.86,def:.76}[tc],ln=clamp(Math.min(bA-4,{off:42,eq:37,def:29}[tc]+(bA-52.5)*.45),9,52);
    tx=p.bx+(bA-52.5)*.55-3+push;ty=34+(p.by-34)*cmp+(b.y-34)*.42;
    if(p.role==='DF')tx=ln+(p.bx-18.5)*.3;
    else if(p.role==='MF')tx=clamp(tx,ln+6,ln+{off:20,eq:16,def:12}[tc]);
    else if(p.role==='FW')tx=clamp(tx,ln+12,ln+{off:38,eq:30,def:22}[tc]);
  }
  if(poss&&own&&own.team===tm&&bA>60&&p.role!=='DF'){// soutien offensif : présence dans la surface et en appui
    const sd=b.y<34?-1:1,ln=Math.max(tm.line||70,bA)+(p.misT>G.time?1.6:-.6),w=Math.sin(G.time*.9+p.i*2.1);
    if(p.role==='FW'){const fws=tm.pl.filter(q=>q.role==='FW'&&q!==own).sort((a,c)=>(c.y-a.y)*sd),k=fws.indexOf(p),S=[[93,34+sd*4.5],[89,34+w*1.5],[92,34-sd*5.5]][Math.max(0,k)%3];
      return[d>0?Math.min(S[0]+w*.8,ln):PW-Math.min(S[0]+w*.8,ln),clamp(S[1],3,65)]}
    if(p.role==='MF'&&bA>66){const c=Math.abs(p.by-34)<6,S=c?[Math.min(bA-4,83),34+sd*-3+w*2]:(Math.sign(p.by-34)===sd?[bA-7,b.y-sd*8]:[Math.min(bA-2,86),34-sd*9+w*2]);
      const ax2=Math.min(S[0],ln);return[d>0?ax2:PW-ax2,clamp(S[1],3,65)]}}
  if(poss){if(p.role==='DF')tx=Math.max(Math.min(tx,60+push),8);
  if(p.role==='MF')tx=Math.min(tx,Math.max(tm.line,bA)-1);
  if(p.role==='FW'){if(!p.misN||G.time>p.misN){p.misN=G.time+10+rnd()*22;if(rnd()<.4)p.misT=G.time+1.8}const ov=p.misT>G.time?1.6:-.6;tx+=4*Math.sin(G.time*.6+p.i*1.7);ty+=3*Math.cos(G.time*.5+p.i);tx=Math.min(tx,Math.max(tm.line,bA)+ov)}}
  tx=clamp(tx,6,99);ty=clamp(ty,3,65);return[d>0?tx:PW-tx,ty];
}
function carrierAI(p,dt){
  const tm=p.team,d=tm.dir,gx=d>0?PW:0,opp=other(tm);
  if(p.locked){p.dvx=p.dvy=0;p.lockT+=dt;if(p.lockT>(G.spType==='pen'?(other(tm).human?3.4:2.2):G.spType==='free'?2.2:1.5)){const dG0=Math.hypot(gx-p.x,34-p.y),sd=rnd()<.5?-1:1;
    if(G.spType==='pen'){shoot(p,.68,34+sd*(1.8+rnd()*1.4));return}
    if(G.spType==='free'&&dG0<30&&rnd()<.75){shoot(p,.8,34+sd*(1.8+rnd()*1.3));return}
    if(p.role==='GK'){gkRelease(p,false);return}if(G.spType==='free'||G.spType==='ifree'||G.spType==='throw'){const L=spCands(tm,p,true);if(L[0]){passTo(p,L[0],dist(p,L[0])>24?'lob':'ground');return}}const r=pickPass(p,d,0,false);if(r)passTo(p,r.m);else kick(p,d*14,0,0)}return}
  if(p.skill){skillStep(p,dt);return}
  p.dec-=dt;const dG=Math.hypot(gx-p.x,34-p.y);
  if(p.dec<=0){
    p.dec=[.75,.55,.42][G.diff]+rnd()*.25;
    let press=99;for(const o of opp.pl)press=Math.min(press,dist(o,p));
    if(press<2.8&&rnd()<[.15,.23,.3][G.diff]*(tm.human?0:1)*((d>0?p.x:PW-p.x)>45?1.3:.6)){const r=rnd(),a=r<.35?[0,0]:r<.7?[-p.fy,p.fx]:r<.85?[p.fx,p.fy]:[-p.fx,-p.fy];skill(p,a[0],a[1]);if(p.skill)return}
    if(dG<30&&Math.abs(p.y-34)<22&&(dG<13?rnd()<.8:dG<19?rnd()<.55:dG<25?rnd()<.2:rnd()<.07)){const gk=opp.gk,sd=gk.y>34?-1:1;shoot(p,clamp(.45+dG/45+(rnd()-.5)*.15,.4,.92),34+sd*(1.6+rnd()*1.9));return}
    const ax=d>0?p.x:PW-p.x;
    if(ax>78&&Math.abs(p.y-34)>15&&rnd()<.55){const offL=hooks.offsideSet(p),tg=tm.pl.filter(m=>m!==p&&m.role!=='GK'&&!offL.includes(m)&&Math.abs((d>0?PW:0)-m.x)<16&&Math.abs(m.y-34)<12).sort((a,c)=>Math.abs(a.y-34)-Math.abs(c.y-34))[0];if(tg){passTo(p,tg,rnd()<.6?'lob':'ground');return}}
    if(p.retP&&G.time<p.retP.t){const q=p.retP.p,W=q.wgo&&G.time<q.wgo.t?q.wgo:null,ah=(q.x-p.x)*d,aw=W?(W.x-p.x)*d:ah;let cl=true;const T={x:W?q.x+(W.x-q.x)*.5:q.x,y:W?q.y+(W.y-q.y)*.5:q.y};for(const o of opp.pl)if(segD(o,p,T)<1.4){cl=false;break}if(ah>-4&&aw>3&&cl&&!q.off&&!hooks.offsideSet(p).includes(q)&&rnd()<.7){p.retP=null;passTo(p,q,'through');G.skTxt={p,txt:'Une-deux !',t:G.time};return}}
    const r=pickPass(p,d,0,false),hT=G.time-(G.ball.pT||G.time);
    if(r&&hT>1.8&&r.s>-.5&&rnd()<.5){passTo(p,r.m,passType(p,r.m));return}
    if(r){const ty=passType(p,r.m);if((ty==='through'||ty==='lobt')&&rnd()<.6){passTo(p,r.m,ty);return}
      if((press<2.6&&rnd()<(ax>52?.5:.7))||(r.s>1.2&&rnd()<.35)||(ax<35&&rnd()<.3)){passTo(p,r.m,ty);return}}
    let vx=gx-p.x,vy=(34-p.y)*.6,m=Math.hypot(vx,vy)||1;vx/=m;vy/=m;
    for(const o of opp.pl){const ox=p.x-o.x,oy=p.y-o.y,q=Math.hypot(ox,oy);if(q<5&&q>.01&&(o.x-p.x)*d>-1){const w=(5-q)/5;vx+=ox/q*w;vy+=oy/q*w}}
    if(p.y<5)vy+=.8;if(p.y>63)vy-=.8;
    m=Math.hypot(vx,vy)||1;p.ddx=vx/m;p.ddy=vy/m;p.sprAI=press>4;
  }
  p.spr=p.sprAI&&p.sta>.2;const ms=hooks.maxSpd(p)*(p.spr?sprM(p,1.25):.95);p.dvx=p.ddx*ms;p.dvy=p.ddy*ms;
}
function aiPlayer(p,dt){
  const tm=p.team,b=G.ball,own=b.owner;p.jock=false;
  if(p.role==='GK'){gkAI(p,dt);return}
  if(own===p){carrierAI(p,dt);return}
  if(p.wgo){if(G.time<p.wgo.t&&(!own||own.team===tm)&&G.phase==='play'){steer(p,p.wgo.x,p.wgo.y,1.15);p.spr=p.sta>.25;return}p.wgo=null}
  if(p.wall){if(own&&own.locked){steer(p,p.wall.x,p.wall.y,1);return}p.wall=null}
  if(G.pen&&own&&own.locked){const h=homePos(p);steer(p,clamp(h[0],18,PW-18),h[1],.8);return}
  let t,f=.8;
  if(p.thrT&&own&&own.locked&&own.team===tm&&G.spType==='throw'&&G.time<p.thrT.u){t=p.thrT;f=Math.hypot(p.x-t.x,p.y-t.y)>3?.9:.4}
  else if(!own&&(b.target===p||tm.chaser===p)){t=intercept(p);f=1.3}
  else if(own&&own.team!==tm&&tm.d2===p&&tm.presser!==p&&!own.hand){const gx=tm.dir>0?0:PW,dx=gx-own.x,dy=34-own.y,dd=Math.hypot(dx,dy)||1,sd=((p.x-own.x)*-dy+(p.y-own.y)*dx)>0?1:-1;t={x:own.x+dx/dd*.9+(-dy/dd)*sd*1.1,y:own.y+dy/dd*.9+(dx/dd)*sd*1.1};f=1.2;
    if(dist(p,own)<1.5&&G.live>2){p.near+=dt;if(p.near>[.8,.55,.4][G.diff]*(tm.human?1.3:1)){p.near=0;tackle(p,own,false)}}else p.near=0}
  else if(own&&own.team!==tm&&tm.presser===p&&tm.tac==='def'&&(tm.dir>0?own.x:PW-own.x)>58&&!own.hand){const gx=tm.dir>0?0:PW,dx=gx-own.x,dy=34-own.y,dd=Math.hypot(dx,dy)||1;t={x:own.x+dx/dd*4,y:own.y+dy/dd*4};f=.95}
  else if(own&&own.team!==tm&&tm.presser===p&&G.time>(G.calmT||0)&&!own.hand){const dd0=dist(p,own),gx=tm.dir>0?0:PW,gdx=gx-own.x,gdy=34-own.y,gd=Math.hypot(gdx,gdy)||1,lo=Math.hypot(b.x-own.x,b.y-own.y)>.85;
    const k=dd0>6||lo?.2:1.55;t={x:own.x+own.vx*.3+gdx/gd*k,y:own.y+own.vy*.3+gdy/gd*k};p.jock=dd0<5&&!lo;
    f=dd0>6?(tm.tac==='off'?1.3:1.2):lo?1.25:clamp(Math.hypot(own.vx,own.vy)/hooks.maxSpd(p)+.15,.45,1);if(lo&&dd0<2.6&&p.near<2)p.near+=dt*1.5;
    {const dd=dist(p,own);const fr=(own.fx*(p.x-own.x)+own.fy*(p.y-own.y))/(dd||1)>.2,oh=(tm.dir>0?own.x:PW-own.x)<55;if(G.live>10&&fr&&oh&&dd>1.6&&dd<3&&p.cool<=0&&!own.locked&&own.role!=='GK'&&rnd()<dt*(tm.human?.03:[.04,.07,.1][G.diff])){const q={x:own.x+own.vx*.3,y:own.y+own.vy*.3};hooks.startSlide(p,q.x-p.x,q.y-p.y);return}}
    if(dist(p,own)<1.9&&G.live>2){p.near+=dt;if(p.near>[.75,.5,.34][G.diff]*(tm.human?1.5:1)){p.near=0;tackle(p,own,false)}}else if(dist(p,own)>2.8)p.near=0}
  else if(own&&own.team!==tm&&tm.cover===p){const gx=tm.dir>0?0:PW,dx=gx-own.x,dy=34-own.y,d=Math.hypot(dx,dy)||1,k=Math.min(6,d*.5);t={x:own.x+dx/d*k,y:own.y+dy/d*k};f=1}
  else if(p.mark&&own&&own.team!==tm){const q=p.mark,gx=tm.dir>0?0:PW,dx=gx-q.x,dy=34-q.y,dd=Math.hypot(dx,dy)||1,k=Math.min(2.2,dd*.3),h=homePos(p),mx=q.x+dx/dd*k+(own.x-q.x)*.08,my=q.y+dy/dd*k+(own.y-q.y)*.08;t={x:mx*.45+h[0]*.55,y:my*.45+h[1]*.55};f=Math.hypot(t.x-p.x,t.y-p.y)>4?1.05:.85}
  else{const h=homePos(p);t={x:h[0],y:h[1]};f=Math.hypot(h[0]-p.x,h[1]-p.y)>9?1:.75}
  {const urg=b.target===p||tm.chaser===p||tm.presser===p||tm.d2===p,rk=urg?11:(p.rk||(p.rk=1.8+((p.i*37+tm.T.c.charCodeAt(0))%10)*.25));if(p.tsx==null||G.live<.2){p.tsx=t.x;p.tsy=t.y}const kk=Math.min(1,dt*rk);p.tsx+=(t.x-p.tsx)*kk;p.tsy+=(t.y-p.tsy)*kk}
  steer(p,p.tsx,p.tsy,f);separate(p);
}
function think(){for(const tm of G.teams)gkVeille(tm);
  const b=G.ball;
  // joueurs disponibles seulement (ni immobilisé, ni en glissade, ni exclu) ; sans candidat, les rôles restent à null
  const dispo=p=>!(p.stun>0||p.slide>0||p.off);
  for(const tm of G.teams){
    const opp=other(tm),xs=opp.pl.map(o=>tm.dir>0?o.x:PW-o.x).sort((a,c)=>c-a);tm.line=xs[1];
    tm.chaser=tm.presser=tm.cover=tm.d2=null;
    const out=tm.pl.filter(p=>p.role!=='GK');for(const p of out)p.mark=null;
    if(!b.owner){let bt=1e9;for(const p of out){if(!dispo(p))continue;const d=Math.hypot(p.x-b.x,p.y-b.y)/hooks.maxSpd(p);if(d<bt){bt=d;tm.chaser=p}}if(tm.chaser&&isCtrl(tm.chaser))tm.chaser=null}
    else if(b.owner.team!==tm){
      const o=b.owner,tc=tm.tac||'eq',bA=tm.dir>0?o.x:PW-o.x,s=out.filter(p=>dispo(p)&&!isCtrl(p)).sort((a,c)=>dist(a,o)-dist(c,o));
      const near=tm.human&&out.some(p=>isCtrl(p)&&dispo(p)&&dist(p,o)<7);
      const want2=G.time>(G.calmT||0)&&!o.locked&&(tm.human?(tm.sec||tm.duo&&tm.p2.sec||(cfg.d2!=='man'&&bA<42&&near)):(bA<{off:40,eq:28,def:24}[tc]&&s[0]&&dist(s[0],o)<3.5));
      if(near){if(want2){tm.presser=tm.d2=s[0]||null;tm.cover=s[1]||null}else tm.cover=s[0]||null}
      else{tm.presser=s[0]||null;if(want2&&s[1]&&dist(s[1],o)<15){tm.d2=s[1];tm.cover=s[2]||null}else tm.cover=s[1]||null}
      // marquage individuel des attaquants dans notre moitié
      if(bA<30){const busy=new Set([tm.presser,tm.cover,tm.d2,...out.filter(isCtrl)]),th=other(tm).pl.filter(q=>q!==o&&q.role!=='GK'&&(tm.dir>0?q.x:PW-q.x)<Math.min(24,bA+6)).sort((a,c)=>Math.abs((tm.dir>0?0:PW)-a.x)-Math.abs((tm.dir>0?0:PW)-c.x));
        let n={off:1,eq:1,def:2}[tc];for(const q of th){if(n<=0)break;let bp=null,bd=14;for(const p of out){if(busy.has(p)||!dispo(p)||p.mark||p.role==='FW')continue;const dd=dist(p,q);if(dd<bd){bd=dd;bp=p}}if(bp){bp.mark=q;n--}}}
    }
  }
}
const SKN={roulette:'Roulette',crochet:'Crochet',passement:'Passement de jambes',pont:'Petit pont',demi:'Râteau'};
function skill(p,ix,iy){
  const b=G.ball;if(p.skill||b.owner!==p||p.locked||p.stun>0)return;const opp=other(p.team);let o=null,od=3.6;
  for(const q of opp.pl){const d=dist(p,q);if(d<od&&((q.x-p.x)*p.fx+(q.y-p.y)*p.fy)/(d||1)>-.2){od=d;o=q}}
  let type='roulette',sx=0,sy=0;
  if(ix||iy){const c=ix*p.fx+iy*p.fy;if(c>.6)type=o&&od<2.6?'pont':'passement';else if(c<-.6)type='demi';else{type='crochet';sx=ix;sy=iy}}
  const ok=rnd()<clamp(.62+(p.team.T.s[0]-opp.T.s[2])*.02+(p.team.human?.06*(cfg.assist??1):0),.3,.9);
  // deux adversaires humains : le gardien ne se laisse prendre qu'une fois sur deux par un geste réussi, et seulement de près
  const gkOk=!(o&&o.role==='GK'&&p.team.human&&opp.human)||ok&&od<3.3&&rnd()<.5;
  const side=o?Math.sign((o.x-p.x)*-p.fy+(o.y-p.y)*p.fx)||1:(rnd()<.5?-1:1);
  {const C={roulette:['dribA',.15,1.25,1.5],demi:['dribA',.3,1.1,1.6],passement:['dribC',.3,1.3,1.6],crochet:['dribB',.5,1.2,1.7],pont:['skill',.9,1.33,1.4]}[type];p.anim=type==='roulette'&&rnd()<.5?{n:'spin',t:G.time}:{n:'skill',t:G.time,c:C}}
  p.skill={type,t:0,dur:{roulette:.6,crochet:.32,passement:.5,pont:.25,demi:.4}[type],ok,o,sx,sy,side};
  if(type==='crochet'){const m=Math.hypot(sx,sy)||1;p.fx=sx/m;p.fy=sy/m}
  if(type==='demi'){p.fx=-p.fx;p.fy=-p.fy;p.vx*=.2;p.vy*=.2}
  if(type==='pont'){const v=9;b.owner=null;Object.assign(b,{vx:p.fx*v,vy:p.fy*v,vz:0,z:0,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:p,shot:false,spin:0});if(o&&ok&&gkOk)o.stun=.7}
  if(o&&ok&&gkOk&&type!=='pont')o.stun=Math.max(o.stun,{roulette:.45,crochet:.5,passement:.45,demi:.3}[type]);
  G.skTxt={p,txt:SKN[type],t:G.time};if(rnd()<.5)hooks.com('skill',{tm:p.team,p});hooks.sfxKick(.2);if(o&&od<3.2)setTimeout(()=>hooks.skillReact(p,ok),p.skill.dur*1000);
}
function skillStep(p,dt){const k=p.skill;k.t+=dt;const ms=hooks.maxSpd(p);
  if(k.type==='roulette'){const px=-p.fy*k.side*-1,py=p.fx*k.side*-1;p.dvx=(p.fx*.6+px*.8)*ms*.8;p.dvy=(p.fy*.6+py*.8)*ms*.8}
  else if(k.type==='crochet'){p.dvx=p.fx*ms*1.15;p.dvy=p.fy*ms*1.15}
  else if(k.type==='passement'){const q=k.t<k.dur*.6?.35:1.25;p.dvx=p.fx*ms*q;p.dvy=p.fy*ms*q}
  else if(k.type==='pont'){p.dvx=p.fx*ms*1.25;p.dvy=p.fy*ms*1.25;if(k.o&&k.t<.25){const ox=-p.fy*k.side,oy=p.fx*k.side;p.dvx+=ox*3;p.dvy+=oy*3}}
  else{p.dvx=p.fx*ms*.5;p.dvy=p.fy*ms*.5}
  if(k.t>=k.dur){p.skill=null;if(k.type==='passement'||k.type==='crochet')p.boost=.6}}
// coups de pied arrêtés : receveurs proposés (corner, coup franc, touche)
// cpu : tireur joué par le CPU, cibles hors-jeu écartées sur coup franc avant le classement (touche et corner exemptés)
function spCands(tm,tk,cpu){const gx=tm.dir>0?PW:0,ty=G.spType,offL=cpu&&(ty==='free'||ty==='ifree')?hooks.offsideSet(tk):[];let L=tm.pl.filter(q=>q!==tk&&q.role!=='GK'&&!q.off&&!offL.includes(q));if(ty==='throw'){const N=L.filter(q=>dist(q,tk)<(tm.human?22:18));if(N.length>=2)L=N}
  const sc=q=>{const opp=other(tm).pl,open=Math.min(...opp.map(o=>dist(o,q)),20),dG=Math.hypot(gx-q.x,34-q.y),d=dist(q,tk);
    if(ty==='corner')return (dG<20?30:0)-dG*.8+open*2;if(ty==='throw')return -Math.abs(d-9)*2+open*2.5-(d>22?50:0);const fw=(q.x-tk.x)*tm.dir;return open*2.2-Math.abs(d-16)*.6-dG*.25-(d>38?50:0)+fw*.7-(fw<-2?30:0)};
  return L.map(q=>[q,sc(q)]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(a=>a[0])}
function spRun(tm){const tk=G.ball.owner;if(!tk||!tk.locked||tk.team!==tm||!tm.human||!['corner','free','ifree','throw'].includes(G.spType)){if(G.spC&&G.spC.tm===tm)G.spC=null;return}
  if(!G.spC||G.spC.tk!==tk){const L=spCands(tm,tk);G.spC={tm,tk,L,sel:0,rT:G.time};G.skTxt={p:tk,txt:hooks.TOUCH?'Touche un joueur pour lui passer':'Choisis le receveur (direction) puis passe',t:G.time}}
  else if(G.time-G.spC.rT>.4){const C=G.spC;C.rT=G.time;const N=spCands(tm,tk),keep=C.L.filter(q=>N.includes(q)),add=N.filter(q=>!keep.includes(q)),s=C.L[C.sel];C.L=C.L.map(q=>keep.includes(q)?q:add.shift()).filter(Boolean);if(!C.L.length)C.L=N;C.sel=Math.max(0,C.L.indexOf(s))}}
function spGo(m,lob){const C=G.spC;if(!C)return;const tk=C.tk;G.spC=null;passTo(tk,m,lob||G.spType==='corner'||dist(tk,m)>24?'lob':'ground');tm_hintClear(tk.team)}
function tm_hintClear(tm){tm.hint=null}

export { segD, pickPass, thruCand, passType, PTN, TACN, tacLbl, cycleTac, aiTac, homePos, carrierAI, aiPlayer, think, SKN, skill, skillStep, spCands, spRun, spGo, tm_hintClear };
