/* IA du gardien : placement, plongeons, sorties, relances. */
import { hooks, provideHooks } from '../core/state.js';
import { clamp, dist, rnd } from '../core/utils.js';
import { GY0, GY1, PH, PW } from '../config/constants.js';
import { G, KF, any, cfg, edge, other } from '../core/state.js';
import { ballStep, gkReach, kick, passTo, possess, predict } from '../physics/ball.js';
import { sprM, steer } from '../physics/movement.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get protGK() { return protGK; }
});

/* relance du gardien : toujours vers un coéquipier (main courte ou dégagement au pied long) */
function gkLongT(p){const tm=p.team,opp=other(tm);let best=null,bs=-1e9;
  for(const m of tm.pl){if(m===p||m.off||m.stun>0)continue;const D=dist(p,m),prog=(m.x-p.x)*tm.dir;if(D<20||D>64||prog<12)continue;
    const op=Math.min(...opp.pl.map(o=>Math.hypot(o.x-m.x,o.y-m.y)),30),sc=Math.min(op,9)*1.3+prog*.06-Math.abs(D-42)*.04+(m.role==='FW'?.8:m.role==='MF'?.5:0)+(Math.abs(m.y-34)>18?.6:0)+rnd()*1.2;
    if(sc>bs){bs=sc;best=m}}return best}
function gkRelease(p,hand){if(p.wu)return;p.team.gkRelT=G.time;const tm=p.team,opp=other(tm);
  if(hand){const s=gkShortT(p,tm.dir,0,32),L=gkLongT(p),u=rnd();
    if(s&&(u<.65||!L)){passTo(p,s,dist(p,s)>20?'lob':undefined);G.skTxt={p,txt:'Relance à la main vers '+(s.name||'un coéquipier'),t:G.time};return}
    if(s&&u<.85){p.hand=false;passTo(p,s,dist(p,s)>30?'lob':'ground');G.skTxt={p,txt:'Relance au pied vers '+(s.name||'un coéquipier'),t:G.time};return}
    if(L){passTo(p,L,'lob');G.skTxt={p,txt:'Dégagement de volée vers '+(L.name||'un coéquipier'),t:G.time};return}}
  const r=hooks.pickPass(p,tm.dir,0,false);
  const shortOk=r&&dist(p,r.m)<(hand?34:28)&&r.m.role!=='FW'&&Math.min(...opp.pl.map(o=>dist(o,r.m)))>4;
  const L=gkLongT(p),long=!shortOk||(rnd()<(hand?.3:.45)&&L);
  if(long&&L){passTo(p,L,'lob');G.skTxt={p,txt:(hand?'Dégagement au pied vers ':'Long dégagement vers ')+(L.name||'un coéquipier'),t:G.time};return}
  if(r){passTo(p,r.m,hand&&dist(p,r.m)>20?'lob':undefined);if(hand)G.skTxt={p,txt:'Relance à la main vers '+(r.m.name||'un coéquipier'),t:G.time};return}
  const m=tm.pl.filter(q=>q!==p).sort((a,c)=>dist(p,a)-dist(p,c))[0];if(m)passTo(p,m,'lob')}
/* le gardien ne sort sur un ballon libre que s'il y arrive avant tout adversaire et peut le prendre à la main */
/* relance courte du gardien : coéquipier démarqué dans la direction visée, à portée de main (ou de passe au sol) */
function gkShortT(gk,dx,dy,maxD){const tm=gk.team,opp=other(tm);let best=null,bs=-1e9;for(const m of tm.pl){if(m===gk||m.off)continue;const vx=m.x-gk.x,vy=m.y-gk.y,d=Math.hypot(vx,vy);if(d<6||d>maxD)continue;const al=(vx*dx+vy*dy)/d;if(al<.2)continue;let fr=99;for(const o of opp.pl)fr=Math.min(fr,dist(o,m),hooks.segD(o,gk,m)*1.6);if(fr<1.8)continue;const sc=al*12+Math.min(fr,9)*2-Math.abs(d-18)*.25;if(sc>bs){bs=sc;best=m}}return best}
/* gardien du joueur : Passe / Geste = relance courte ; Tir ou Lob = dégagement. Appui court : vers un coéquipier dans l'axe visé ;
   appui maintenu : la jauge fixe la longueur (22 à 65 m) et le ballon part exactement là où il vise, même sans coéquipier */
const gkLong=(dx,dy,D)=>{const b=G.ball;let k=D;if(dx)k=Math.min(k,((dx>0?PW-3:3)-b.x)/dx);if(dy)k=Math.min(k,((dy>0?PH-3:3)-b.y)/dy);return Math.max(k,4)}; // longueur réelle : raccourcie avant les lignes
function gkSpace(gk,dx,dy,D){const b=G.ball,k=gkLong(dx,dy,D);
  const x=b.x+dx*k,y=b.y+dy*k;let m=null,bd=5;for(const q of gk.team.pl){if(q===gk||q.off||q.stun>0)continue;const d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;m=q}}
  passTo(gk,m||{x,y,vx:0,vy:0,libre:true},'lob');G.skTxt={p:gk,txt:m?'Dégagement vers '+(m.name||'un coéquipier'):"Dégagement dans l'espace",t:G.time}}
function gkHuman(tm,gk,map,first){if(gk.wu)return;
  // nouvelle possession (hold repart de 0) : la visée et la jauge précédentes ne comptent plus
  if(!(gk.hold>=tm.gkH)){tm.gkAim=null;tm.gkCh=tm.gkPre=null}tm.gkH=gk.hold;
  let ix=(any(map.r)?1:0)-(any(map.l)?1:0),iy=(any(map.d)?1:0)-(any(map.u)?1:0);if(map.touch&&hooks.TJ.on&&(hooks.TJ.x||hooks.TJ.y)){ix=hooks.TJ.x;iy=hooks.TJ.y}if(map.pad!=null&&hooks.GP[map.pad]&&(hooks.GP[map.pad].x||hooks.GP[map.pad].y)){ix=hooks.GP[map.pad].x;iy=hooks.GP[map.pad].y}
  const im=Math.hypot(ix,iy);if(im){ix/=im;iy/=im;tm.gkAim=[ix,iy];tm.gkAimT=G.time}
  // retour au neutre : la visée tient pendant la charge (ou l'attente d'un appui), sinon elle s'efface et le dégagement repart vers l'avant
  else if(tm.gkCh==null&&!tm.gkPre&&G.time-tm.gkAimT>.3)tm.gkAim=null;
  const A=tm.gkAim||[tm.dir,0],dx=A[0],dy=A[1];
  if(!tm.gkTip||G.time-tm.gkTip>40){tm.gkTip=G.time;G.skTxt={p:gk,txt:gk.hand?'Gardien : Passe = à la main · Geste = passe au pied · Tir ou Lob = dégagement (maintenir : plus loin)':'Gardien : Passe = relance courte · Tir ou Lob = dégagement long (maintenir : plus loin)',t:G.time}}
  if(G.time-(tm.hintT||0)>.12){tm.hintT=G.time;const r=hooks.pickPass(gk,dx,dy,false);tm.hint=r?r.m:null}
  if(!first)return;
  let short=edge(map.pass),foot=edge(map.skill),fin=G.time;const long=edge(map.lob)||edge(map.shoot)||edge(map.thru),tenu=any(map.lob)||any(map.shoot)||any(map.thru);
  // appui trop tôt (ballon à peine capté, gardien au sol) : gardé avec sa durée et joué dès que possible, oublié 1 s après le relâchement. Avant .15 s, c'est encore l'appui de l'arrêt
  if(gk.stun>0||(gk.hold||0)<.45){if((gk.hold||0)<.15)return;const Q=tm.gkPre;if(short||foot||long)tm.gkPre={k:short?'pass':foot?'foot':'long',t:G.time,f:null};else if(Q&&Q.f==null&&!(Q.k==='long'&&tenu))Q.f=G.time;return}
  {const Q=tm.gkPre;tm.gkPre=null;if(Q&&!short&&!foot&&!long&&(Q.f==null||G.time-Q.f<1)){short=Q.k==='pass';foot=Q.k==='foot';if(Q.k==='long'){tm.gkCh=Q.t;fin=Q.f??G.time}}}
  if(long)tm.gkCh=G.time;
  if(!short&&!foot){if(tm.gkCh==null)return;const h=fin-tm.gkCh,D=22+43*clamp((h-.12)/.9,0,1);
    if(tenu&&fin===G.time&&h<=1.15){if(h>=.15)G.skTxt={p:gk,txt:'Dégagement : '+Math.round(gkLong(dx,dy,D))+' m'+(dx*tm.dir<-.3?' vers l’arrière':Math.abs(dy)>.3?dy<0?' ↑':' ↓':''),t:G.time};return}
    tm.gkCh=null;tm.gkRelT=G.time;if(h>=.15){gkSpace(gk,dx,dy,D);return}}
  tm.gkCh=null;tm.gkRelT=G.time;
  if(foot){const r0=gkShortT(gk,dx,dy,36),r=r0?{m:r0}:hooks.pickPass(gk,dx,dy,false);gk.hand=false;if(r){passTo(gk,r.m,dist(gk,r.m)>30?'lob':'ground');G.skTxt={p:gk,txt:'Relance au pied vers '+(r.m.name||'un coéquipier'),t:G.time}}else kick(gk,dx*16,dy*16,0);return}
  if(short){const r0=gkShortT(gk,dx,dy,gk.hand?32:30),r=r0?{m:r0}:hooks.pickPass(gk,dx,dy,false);if(r){passTo(gk,r.m,gk.hand&&dist(gk,r.m)>20?'lob':undefined);G.skTxt={p:gk,txt:(gk.hand?'Relance à la main vers ':'Relance courte vers ')+(r.m.name||'un coéquipier'),t:G.time}}else kick(gk,dx*15,dy*15,gk.hand?1.5:0);return}
  let best=null,bs=-1e9;for(const m of tm.pl){if(m===gk)continue;const vx=m.x-gk.x,vy=m.y-gk.y,d=Math.hypot(vx,vy);if(d<18)continue;const al=(vx*dx+vy*dy)/d;if(al<.9)continue;let fr=99;for(const o of other(tm).pl)fr=Math.min(fr,dist(o,m));const sc=al*30+Math.min(fr,8)*2+Math.min(d,60)*.15;if(sc>bs){bs=sc;best=m}}
  if(best){passTo(gk,best,'lob');G.skTxt={p:gk,txt:'Dégagement long vers '+(best.name||'un coéquipier'),t:G.time}}else gkSpace(gk,dx,dy,48)}
function protGK(){const b=G.ball;if(b.owner||b.z>2.4)return false;for(const tm of G.teams){const gk=tm.gk;if(!gk||gk.stun>0||G.time-(gk.claim||-9)>.9)continue;const bA=tm.dir>0?b.x:PW-b.x;if(bA>6.5||Math.abs(b.y-34)>10)continue;
  for(const o of other(tm).pl){if(o.stun>0||dist(o,b)>.95||dist(o,gk)>1.7||!(dist(gk,b)<1.9))continue;G.skTxt={p:gk,txt:'Faute sur le gardien',t:G.time};hooks.foul(o,gk,1);return true}}return false}
function gkClaim(p){const tm=p.team,b=G.ball,gx=tm.dir>0?0:PW,opp=other(tm),sg=hooks.maxSpd(p)*1.15;let tG=null,q=null;
  for(let t=.05;t<2.4;t+=.08){const z=b.z+b.vz*t-4.9*t*t,pp=predict(t),zz=b.z>.05||b.vz>0?Math.max(0,z):0;if(zz>2.5)continue;if(!hooks.inBox(tm,pp.x,pp.y))continue;if(Math.hypot(pp.x-p.x,pp.y-p.y)<=sg*t+.7){tG=t;q=pp;break}}
  if(tG==null)return null;let tO=9;
  for(const o of opp.pl){if(o.stun>0||o.role==='GK')continue;const so=hooks.maxSpd(o)*1.1;for(let t=.05;t<tO&&t<2.4;t+=.08){const z=b.z+b.vz*t-4.9*t*t;if(z>2.2)continue;const pp=predict(t);if(Math.hypot(pp.x-o.x,pp.y-o.y)<=so*t+.9){tO=t;break}}}
  const mate=tm.pl.some(m=>m!==p&&dist(m,b)<2.5&&dist(m,b)<dist(p,b));
  if(mate&&tO>1)return null;return tG<tO-.12||(Math.abs(q.x-gx)<5.5&&tG<tO+.05)?q:null}
/* franchissement de la ligne du gardien : simulation de ballStep (pas fixe 1/120 s) sur une copie du ballon, effet Magnus et
   rebonds compris, interpolée entre les deux pas qui encadrent la ligne. Cache : on garde l'état simulé à chaque pas et on le
   compare au ballon réel au même instant (pas k-1, k, k+1 selon l'ordre IA/physique dans le pas) ; tout écart sur x, y, z, vx,
   vy, vz, spin ou un porteur invalide le cache. Un ballon libre suit exactement ballStep (mêmes opérations), l'écart normal
   est donc nul : la tolérance de 1e-6 ne couvre que l'arrondi flottant, toute vraie déviation (poteau, contact) la dépasse. */
const GKX={},GKTOL=1e-6;gkCross.X=GKX;
function gkHit(b,k){const S=GKX.S;if(k<0||k*7>=S.length)return false;const o=k*7;
  return Math.abs(b.x-S[o])<GKTOL&&Math.abs(b.y-S[o+1])<GKTOL&&Math.abs(b.z-S[o+2])<GKTOL&&Math.abs(b.vx-S[o+3])<GKTOL&&Math.abs(b.vy-S[o+4])<GKTOL&&Math.abs((b.vz||0)-S[o+5])<GKTOL&&Math.abs((b.spin||0)-S[o+6])<GKTOL}
function gkCross(b,lx){const now=G.time,h=1/120,key=Math.round(lx*4);
  if(!b.owner&&GKX.key===key&&GKX.S){const k=Math.round((now-GKX.t0)/h);const m=gkHit(b,k)?k:gkHit(b,k-1)?k-1:gkHit(b,k+1)?k+1:-1;if(m>=0){GKX.hit=(GKX.hit||0)+1;return GKX.r?{...GKX.r,t:(GKX.r.I-m)*h}:null}}
  const c={x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz||0,spin:b.spin||0},S=[c.x,c.y,c.z,c.vx,c.vy,c.vz,c.spin];let r=null;
  for(let i=1;i<=192;i++){const x0=c.x,y0=c.y,z0=c.z;ballStep(c,h);S.push(c.x,c.y,c.z,c.vx,c.vy,c.vz,c.spin);if((x0-lx)*(c.x-lx)<=0&&c.x!==x0){const u=(lx-x0)/(c.x-x0);r={I:i-1+u,y:y0+(c.y-y0)*u,z:z0+(c.z-z0)*u,va:Math.abs(c.vx)};break}if(!c.vx&&!c.vy)break}
  GKX.key=b.owner?null:key;GKX.t0=now;GKX.S=S;GKX.r=r;GKX.n=(GKX.n||0)+1;return r?{...r,t:r.I*h}:null}
/* gestes communs à l'IA et au gardien pris en main : même vitesse, même durée, même hauteur, mêmes contacts (gkReach, ballPhys) */
function gkPlonge(p,dy,t,za,spd){const dur=clamp(Math.max(t/.7,.45+Math.abs(dy)*.05),.5,.9);p.dive=p.dvT=dur;p.dvs=Math.sign(dy);p.dvV=clamp((Math.abs(dy)-.35)/(.413*dur),2.5,8.6)*Math.min(1.08,spd);p.dvh=za>1.55?1:za<.55?0:.5;p.diveT=G.time;
  p.anim={n:'gkblock',t:G.time,left:-p.dvs*p.fx>0};p.vy=p.dvs*p.dvV*.55;p.dvy=p.vy;p.dvx=0}
function gkPieds(p,o,heavy){const b=G.ball,tm=p.team;if(!(dist(p,o)<1.9&&G.time-(p.smT||-9)>1.4&&gkReach(p,b,tm)))return false;
  p.smT=G.time;p.anim={n:'gksmother',t:G.time};if(rnd()<(heavy?.75:.5)+(tm.T.s[4]-75)*.015){possess(p);p.hand=true;hooks.sfxKick(.3)}else p.stun=.45;return true}
/* placement sur la ligne ballon-but */
function gkPoste(tm){const b=G.ball,gx=tm.dir>0?0:PW,bA=tm.dir>0?b.x:PW-b.x;
  let dx=b.x-gx,dy=b.y-34;const m=Math.hypot(dx,dy)||1,thr=b.owner&&b.owner.team!==tm||(!b.owner&&b.lastTeam!==tm);
  let k=bA>60?clamp(6+(bA-60)*.25,6,14):bA>30?clamp(2+(bA-30)*.13,2,6):clamp(1.2+(bA-6)*.035,1,2);if(!thr&&bA>45)k=Math.min(k+4,18);
  return{tx:gx+dx/m*k,ty:clamp(34+dy/m*k,k>4?20:GY0-.6,k>4?48:GY1+.6),thr,bA}}
const gkSol=p=>{const mo=p.m3&&p.m3.one;return !!mo&&/^(dive[LR]|gkblock|gkDiveJ|gkLow|gkmiss)$/.test(mo.n)&&G.time<mo.end-.2};
/* gardien pris en main (P1.7) : le joueur décide du placement, du moment et du côté du plongeon ; l'IA ne déclenche plus rien.
   Elle garde les gestes déjà lancés, le relevé, la relance au bout de 6 s et les penalties (chemin existant, penSel). */
function gkPrise(tm,s=0){if(G.meP){G.skTxt={p:G.meP,txt:'Gardien indisponible en carrière joueur',t:G.time};return}
  if(tm.gkS&&tm.gkS!==s+1){G.skTxt={p:tm.gk,txt:'Gardien déjà pris par ton partenaire',t:G.time};return}
  tm.gkC=0;tm.gkS=tm.gkS?0:s+1;tm.sec=false;tm.secT=null;tm.hint=tm.thru=null;if(G.spC&&G.spC.tm===tm)G.spC=null;if(G.fkA&&G.fkA.tm===tm)G.fkA=null;
  if(tm.ctrl){tm.ctrl.charge=0;tm.ctrl.pch=null}if(!tm.gkS)hooks.switchCtrl(tm,false);
  G.skTxt={p:tm.gk,txt:tm.gkS?'Gardien pris en main ('+['assisté','semi-assisté','manuel'][cfg.gkl||0]+')':'Gardien rendu à l’IA',t:G.time}}
function gkPilote(tm,p,map,dt,first){
  if(p.stun>0||p.dive>0||p.locked||gkSol(p)||G.pen&&G.pen.team!==tm)return;
  let ix=(any(map.r)?1:0)-(any(map.l)?1:0),iy=(any(map.d)?1:0)-(any(map.u)?1:0);const TJ=hooks.TJ,gp=map.pad!=null&&hooks.GP[map.pad];if(map.touch&&TJ.on&&(TJ.x||TJ.y)){ix=TJ.x;iy=TJ.y}if(gp&&(gp.x||gp.y)){ix=gp.x;iy=gp.y}
  let im=Math.hypot(ix,iy);const mg=Math.min(1,im);if(im){ix/=im;iy/=im}
  const b=G.ball,lv=cfg.gkl||0,spd=1+(tm.T.s[4]-75)*.012,P=gkPoste(tm);p.faceB=1;p.ready=P.thr&&P.bA<32?1:0;
  if(!b.owner&&dist(p,b)<3&&hooks.inBox(tm,p.x,p.y))p.claim=G.time; // sortie volontaire : même protection que l'IA (protGK)
  if(first&&(edge(map.pass)||edge(map.shoot))){const o=b.owner;
    if(o&&o.team!==tm&&hooks.inBox(tm,b.x,b.y)&&gkPieds(p,o,dist(o,b)>.9))return; // à la main : seulement si le ballon est dans sa surface
    // côté : celui du stick ; sans direction, l'aide lit la trajectoire (sauf en manuel). Hauteur, détente et durée suivent le ballon s'il arrive de ce côté.
    const X=!o&&b.vx*-tm.dir>3?gkCross(b,p.x):null,dy=X?X.y-p.y:0;let s=Math.abs(iy)>.35?Math.sign(iy):0;if(!s&&X&&lv<2&&Math.abs(dy)>.6)s=Math.sign(dy);
    if(s){const bon=X&&dy*s>0;gkPlonge(p,s*(bon?clamp(Math.abs(dy),1,5.2):2.4),bon?X.t:.45,bon?X.z:.9,spd);return}
    p.blT=G.time+.45;p.anim={n:'gkbody',t:G.time};G.skTxt={p,txt:'Blocage axial',t:G.time}}
  if(G.time<(p.blT||0)){p.dvx=p.dvy=0;p.spr=false;p.ready=1;return} // blocage axial : planté sur ses appuis, bras et corps devant le ballon
  if(im){const sp=any(map.sprint)&&p.sta>.03,v=hooks.maxSpd(p)*spd*(sp?sprM(p,1.25):1)*Math.max(.45,mg);p.spr=sp;p.dvx=ix*v;p.dvy=iy*v;
    if(!lv){const ex=P.tx-p.x,ey=P.ty-p.y,e=Math.hypot(ex,ey);if(e>.4){p.dvx+=ex/e*v*.18;p.dvy+=ey/e*v*.18}}return} // légère correction vers l'axe ballon-but
  const e=Math.hypot(P.tx-p.x,P.ty-p.y);if(lv>1||e<.25){p.dvx=p.dvy=0;p.spr=false}else steer(p,P.tx,P.ty,lv?.4:.8)}
/* gardien contextuel (P1-FINITION, lot 3) : sur un danger réel, le poste désigné reçoit le gardien (tm.gkC), puis retrouve son joueur de champ.
   Rien à voir avec le verrou gkS : gkAI() reste le seul décideur du pas et tient compte de la commande humaine (gkCmd) ; sans commande, elle joue comme d'habitude.
   Danger : tir vers le cadre, face-à-face, sortie que l'IA jugerait gagnée. Seuils plus larges pour garder que pour prendre. */
function gkDanger(tm,p,pris){const b=G.ball,o=b.owner,gx=tm.dir>0?0:PW,bA=tm.dir>0?b.x:PW-b.x,lat=Math.abs(b.y-34);
  if(o){if(o.team===tm||o.locked||bA>(pris?26:20)||lat>(pris?20:15))return null;
    for(const d of tm.pl)if(d!==p&&!(d.stun>0)&&(d.x-b.x)*tm.dir<-.3&&hooks.segD(d,b,{x:gx,y:34})<(pris?1.5:3))return null;return'duel'} // un défenseur couvre encore le but
  if(b.target&&b.target.team===tm)return null;
  if(b.vx*-tm.dir>3){const X=gkCross(b,p.x);if(X&&X.t<1.6&&X.va>6.5&&X.z<3&&X.y>GY0-1.2&&X.y<GY1+1.2)return'tir'}
  return bA<(pris?26:20)&&lat<24&&b.lastTeam!==tm&&gkClaim(p)?'sortie':null}
function gkContexte(tm,first){const p=tm.gk,b=G.ball,t=G.time,c=tm.gkC;
  const s=tm.abs&1?tm.duo&&!(tm.abs&2)?2:0:1,e=s&&G.ctl.find(([q,,,n=0])=>q===tm&&n===s-1);
  // verrou manuel, arrêt de jeu, penalty, carrière joueur, manette perdue, gardien remplacé : jamais, ou fin immédiate
  if(!e||!p||tm.gkS||G.meP||G.phase!=='play'||G.pen||b.owner&&b.owner.locked||c&&(c!==s||tm.gkP!==p)){tm.gkC=0;return}
  if(!c&&(p.dive>0||p.stun>0||p.slide>0||p.locked||p.wu||gkSol(p)||b.owner===p))return; // déjà dans un geste : on ne le confie pas en route
  const ch=s===2?tm.ctrl2:tm.ctrl;let D=null;
  if(c&&b.owner===p)tm.gkV=t;                         // ballon capté : le poste garde le gardien pour relancer
  else if(t>=(tm.gkN||0)||b.shot&&!c){D=gkDanger(tm,p,!!c);if(!D)tm.gkN=t+.05} // rien à signaler : on regarde de nouveau 50 ms plus tard
  if(c){if(D||p.dive>0)tm.gkV=t;
    if(b.owner&&b.owner.team===tm&&b.owner!==p||b.target&&b.target.team===tm||t-tm.gkV>.35&&t-tm.gkT>.6){tm.gkC=0;tm.gkF=t;(s===2?tm.p2:tm).asT=0}} // l'appel automatique choisit le joueur de champ utile
  else if(D&&(D==='tir'||t-(tm.gkF??-9)>.6&&!(ch&&(ch.slide>0||dist(ch,b)<3)))){ // son joueur dispute déjà le ballon : on ne le lui retire pas
    tm.gkC=s;tm.gkP=p;tm.gkT=tm.gkV=t;const i=gkStick(e[1]);tm.gkD0=i[2]?i:null;if(ch){ch.charge=0;ch.pch=null}tm.sec=false;tm.secT=null;tm.hint=tm.thru=null}
  if(tm.gkC){const i=gkStick(e[1]),d=tm.gkD0;if(d&&(!i[2]||i[0]*d[0]+i[1]*d[1]<.8||t-tm.gkT>.7))tm.gkD0=null; // direction déjà tenue pour le joueur de champ : elle ne compte pas encore
    tm.gkI={m:e[1],first,x:i[0],y:i[1],dir:!!i[2]&&!tm.gkD0,bt:first&&t-tm.gkT>.15&&(edge(e[1].pass)||edge(e[1].shoot))}}}
const gkStick=map=>{let x=(any(map.r)?1:0)-(any(map.l)?1:0),y=(any(map.d)?1:0)-(any(map.u)?1:0);const T=hooks.TJ,g=map.pad!=null&&hooks.GP[map.pad];if(map.touch&&T.on&&(T.x||T.y)){x=T.x;y=T.y}if(g&&(g.x||g.y)){x=g.x;y=g.y}const m=Math.hypot(x,y)||1;return[x/m,y/m,x||y?1:0]};
/* commande humaine du gardien contextuel ; vrai si elle décide de ce pas. Le bouton plonge ou sort dans les pieds ; la direction déplace, et l'IA garde
   le réflexe tant qu'il ne contredit pas le côté choisi */
function gkCmd(tm,p,dt,spd){const I=tm.gkI,b=G.ball,o=b.owner;if(!I)return false;
  const utile=o?o.team!==tm&&dist(p,o)<(Math.abs(I.y)>.35&&I.dir?12:4):b.vx*-tm.dir>3; // un appui de tacle loin de tout danger ne fait pas plonger
  const bt=I.bt&&utile;if(!bt&&!I.dir&&!(G.time<(p.blT||0)))return false;
  if(!bt&&I.dir&&!(G.time<(p.blT||0))){const X=!o&&b.vx*-tm.dir>3?gkCross(b,p.x):null;if(X&&(Math.abs(I.y)<.35||(X.y-p.y)*I.y>0)&&gkReflexe(p,X,spd))return true}
  gkPilote(tm,p,I.m,dt,bt);return true}
function gkReflexe(p,X,spd){const b=G.ball,dy=clamp(X.y,GY0-1.5,GY1+1.5)-p.y,a=Math.abs(dy),t=X.t;
  if(b.shot&&!(G.time-G.lastShot>clamp(.22-(p.team.T.s[4]-75)*.006,.1,.28))||!(t>0)||!(X.va>6.5&&(X.va>10||a>1.3)&&t<Math.min(.5,.3+a*.05)&&a>1&&a<5.2&&X.z<2.7))return false;
  gkPlonge(p,dy,t,X.z,spd);return true}
function gkAI(p,dt){
  const tm=p.team,b=G.ball,gx=tm.dir>0?0:PW,S4=tm.T.s[4];p.faceB=0;
  if(b.owner===p){{const mo=p.m3&&p.m3.one;if(mo&&/^(dive[LR]|gkblock|gkDiveJ|gkLow|gkmiss)$/.test(mo.n)&&G.time<mo.end-.2){p.dvx=p.dvy=0;p.vx*=.7;p.vy*=.7;if(G.time-mo.t0>.9)mo.a.timeScale=Math.max(mo.a.timeScale,1.5);return}}p.hold+=dt;const h=p.hold;
    if(!p.hand){p.dvx=p.dvy=0;if(h>(tm.human&&!G.meP?6:1.1+(p.i%3)*.2))gkRelease(p,false);return}
    if(h<.15)p.gkRel=tm.human&&!G.meP?7:2.6+rnd()*1.4;const up=p.stun>0||h<.85;
    const fx=gx+tm.dir*(10.5+(p.i%3)),fy=clamp(34+(p.y-34)*.45,24,44),d=Math.hypot(fx-p.x,fy-p.y);
    if(up||d<.6){p.dvx*=.5;p.dvy*=.5;if(!up){p.fx+=(tm.dir-p.fx)*.1;p.fy*=.9}}else steer(p,fx,fy,d>3?.34:.22);
    if(h>p.gkRel||(d<.6&&h>(tm.human&&!G.meP?7:2.2)))gkRelease(p,true);
    return}
  const bA=tm.dir>0?b.x:PW-b.x,spd=1+(S4-75)*.012;
  if(G.pen&&G.pen.team!==tm){if(G.penDive&&G.time-G.lastShot>.12)steer(p,gx+(tm.dir>0?.4:-.4),G.penDive.y,2*spd);else{p.dvx=p.dvy=0;p.vx=p.vy=0;p.x=gx+(tm.dir>0?.3:-.3);p.y=34;p.ready=1;{const k=G.ball,dx=k.x-p.x,dy=k.y-p.y,d=Math.hypot(dx,dy)||1;p.fx=dx/d;p.fy=dy/d}}return}
  // au sol après un plongeon : il se relève d'abord (geste accéléré), sans courir pendant qu'il est encore par terre
  {const mo=p.m3&&p.m3.one;if(!(p.dive>0)&&mo&&/^(dive[LR]|gkblock|gkDiveJ|gkLow|gkmiss)$/.test(mo.n)&&G.time<mo.end-.2&&b.owner!==p){p.dvx=p.dvy=0;p.vx*=.7;p.vy*=.7;mo.a.timeScale=Math.max(mo.a.timeScale,1.6);return}}
  if(p.dive>0){p.dive-=dt;const q=1-Math.max(0,p.dive)/p.dvT,v=p.dvV*(q<.14?.55+q/.14*.45:Math.pow(Math.max(0,1-(q-.14)/.7),1.3));p.dvx=0;p.dvy=p.dvs*v;p.vy=p.dvy;p.vx*=.9;p.ready=0;if(p.dive<=0){p.dive=0;p.stun=(p.m3&&p.m3.hm?.85:.55)+rnd()*.25}return}
  if(tm.gkS)return; // pris en main : gkPilote() décide
  if(tm.gkC&&!(p.stun>0)&&gkCmd(tm,p,dt,spd))return; // gardien contextuel : la commande humaine d'abord, l'IA sinon
  p.ready=0;p.faceB=1;
  if(!b.owner&&b.vx*-tm.dir>3){const X=gkCross(b,p.x),t=X?X.t:-1;if(t>0&&t<1.6){const py=clamp(X.y,GY0-1.5,GY1+1.5);
    const rt=clamp(.22-(S4-75)*.006,.1,.28),react=G.time-G.lastShot>rt||!b.shot;
    if(!react){p.dvx=p.dvy=0;p.ready=1;return}
    if(gkReflexe(p,X,spd))return;
    steer(p,p.x,py,(t<.5?1.6:1.15)*spd);p.ready=1;return}}
  if(!b.owner&&bA<26&&Math.abs(b.y-34)<24){const c=gkClaim(p);if(c){p.faceB=0;p.claim=G.time;steer(p,c.x,c.y,1.25*spd);return}}
  if(b.owner&&b.owner.team!==tm&&bA<14&&Math.abs(b.y-34)<12&&dist(p,b)<9){const o=b.owner,d=dist(p,o);
    const heavy=dist(o,b)>.9,oa=(gx-o.x)*tm.dir;// sortie dans les pieds seulement si l'attaquant est seul et proche ou si sa touche est trop longue
    if(gkPieds(p,o,heavy))return;
    if(d<4.5||heavy){steer(p,heavy?b.x:o.x,heavy?b.y:o.y,(d<4?1.05:1.2)*spd);p.ready=1;return}
    {const gl=Math.hypot(o.x-gx,o.y-34)||1,k=Math.min(gl*.45,5.5),tx=gx+(o.x-gx)/gl*k,ty=34+(o.y-34)/gl*k;steer(p,tx,ty,1.05*spd);p.ready=1;return}}
  const {tx,ty,thr}=gkPoste(tm),dd=Math.hypot(tx-p.x,ty-p.y);
  // petits pas chassés quand le danger est proche, course quand il est loin
  if(dd<.25){p.dvx*=.6;p.dvy*=.6}else steer(p,tx,ty,thr&&bA<40?(dd>3?1.2:.72)*spd:.9);p.ready=thr&&bA<32?1:0;
}

export { gkCross, gkLongT, gkRelease, gkShortT, gkHuman, protGK, gkClaim, gkAI, gkPrise, gkPilote, gkContexte };
