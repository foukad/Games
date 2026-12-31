/* Ballon : frappes (kick, passTo, shoot), maintien au pied jusqu'au contact, conduite libre (dribFree),
   physique (ballStep pas fixe, rebonds, effet Magnus), prise de balle (possess), debug F9 (BDBG) et API window.__ball (BALL_API). */
import { PLDT, PLONGEONS, PLT0 } from '../data/plongeons.js';
import { hooks } from '../core/state.js';
import { clamp, dist, rnd } from '../core/utils.js';
import { GY0, GY1, PH, PW } from '../config/constants.js';
import { G, KF, cfg, donne, isCtrl, other, setKF } from '../core/state.js';
import { ADBG, HM, HMDRP, KFS, kickFoot, pFoot, setHMDRP, shotFoot } from '../animation/mixer.js';

/* debug du ballon (F9, ou ?ball=1 dans l'adresse) : traînée jaune (2 dernières secondes), trajectoire prévue en pointillés bleus
   (ballon libre, 2 s simulées avec ballStep), flèche de vitesse (1 m pour 10 m/s), points de contact colorés (vert touche, cyan
   virage, orange touche sous pression, rouge ballon perdu, blanc contrôle/réception, magenta frappe), panneau : vitesse, hauteur,
   effet, état, dernier contact. */
const BDBG={on:/[?&]ball=1/.test(location.search),el:null,tr:null,pr:null,ar:null,mk:null,ev:[],last:null,t:0,
  COL:{'touche':0x33ff77,'virage':0x33ddff,'touche sous pression':0xffa030,'ballon perdu':0xff3030,'contrôle':0xffffff,'réception':0xffffff,'frappe':0xff40ff},
  contact(b,k){this.last={k,t:G?G.time:0};if(this.on)this.ev.push({x:b.x,y:b.y,z:b.z,k,t:this.last.t})},
  toggle(){this.on=!this.on;if(this.el)this.el.style.display=this.on?'block':'none';for(const o of [this.tr,this.pr,this.ar,...(this.mk||[])])if(o)o.visible=false;this.ev=[]},
  tick(dt){if(!this.on||!G||!hooks.R3.ok||!hooks.R3.sc)return;const T=THREE,b=G.ball,H=.115;
    if(!this.el){const e=document.createElement('pre');e.id='balldbg';e.style.cssText='position:fixed;left:8px;bottom:8px;z-index:60;margin:0;padding:8px 10px;background:#000c;color:#ffe9a8;font:11px/1.35 ui-monospace,Menlo,monospace;border-radius:8px;pointer-events:none;white-space:pre';document.body.appendChild(e);this.el=e}
    if(!this.tr){const mkL=(n,c,dash)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setDrawRange(0,0);const m=dash?new T.LineDashedMaterial({color:c,dashSize:.3,gapSize:.2,depthTest:false,transparent:true}):new T.LineBasicMaterial({color:c,depthTest:false,transparent:true});const l=new T.Line(g,m);l.renderOrder=998;l.frustumCulled=false;hooks.R3.sc.add(l);return l};
      this.tr=mkL(120,0xffe040);this.pr=mkL(80,0x40a0ff,true);this.ar=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),1,0xff5050,.25,.15);this.ar.renderOrder=999;this.ar.line.material.depthTest=false;this.ar.cone.material.depthTest=false;hooks.R3.sc.add(this.ar);
      const rg=new T.RingGeometry(.12,.2,20);rg.rotateX(-Math.PI/2);this.mk=Array.from({length:14},()=>{const k=new T.Mesh(rg,new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));k.renderOrder=999;k.visible=false;hooks.R3.sc.add(k);return k});this.mi=0}
    // traînée : décalage d'un point à chaque image (~60 i/s, 2 s)
    {const P=this.tr.geometry.attributes.position,a=P.array,n=Math.min(119,this.tr.geometry.drawRange.count);a.copyWithin(3,0,n*3);a[0]=b.x-52.5;a[1]=b.z+H;a[2]=b.y-34;this.tr.geometry.setDrawRange(0,n+1);P.needsUpdate=true;this.tr.visible=true}
    // trajectoire prévue (ballon libre seulement)
    if(!b.owner&&!G.kq&&Math.hypot(b.vx,b.vy,b.vz||0)>.5){const q={x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz||0,spin:b.spin||0},a=this.pr.geometry.attributes.position.array;let n=0;for(let i=0;i<240&&n<80;i++){ballStep(q,1/120);if(i%3===0){a[n*3]=q.x-52.5;a[n*3+1]=q.z+H;a[n*3+2]=q.y-34;n++}}this.pr.geometry.setDrawRange(0,n);this.pr.geometry.attributes.position.needsUpdate=true;this.pr.computeLineDistances();this.pr.visible=true}else this.pr.visible=false;
    // flèche de vitesse
    {const v=Math.hypot(b.vx,b.vy,b.vz||0);this.ar.visible=v>.3;if(v>.3){this.ar.position.set(b.x-52.5,b.z+H,b.y-34);this.ar.setDirection(new T.Vector3(b.vx/v,(b.vz||0)/v,b.vy/v));this.ar.setLength(Math.max(.4,v*.1),.25,.15)}}
    // points de contact
    for(const e of this.ev.splice(0)){const k=this.mk[this.mi++%this.mk.length];k.position.set(e.x-52.5,.03+Math.max(0,e.z),e.y-34);k.material.color.set(this.COL[e.k]||0xffffff);k.userData.t=e.t;k.visible=true}
    for(const k of this.mk)if(k.visible){const a=G.time-k.userData.t;if(a>2.5||a<0)k.visible=false;else k.material.opacity=1-a/2.5}
    if((this.t+=dt)<.1)return;this.t=0;const o=b.owner,hs=Math.hypot(b.vx,b.vy),L=this.last;
    this.el.textContent=`BALLON  ${o?'conduit par '+(o.name||'?')+(b.dtO===o?' (libre entre les touches)':' (tenu au pied)'):G.kq?'élan de frappe':'libre'}\nvitesse ${Math.hypot(hs,b.vz||0).toFixed(1)} m/s  (sol ${hs.toFixed(1)}, vertical ${(b.vz||0).toFixed(1)})\nhauteur ${b.z.toFixed(2)} m\neffet ${(b.spin||0).toFixed(2)} ${b.spin>.02?'(courbe vers la droite du tireur)':b.spin<-.02?'(courbe vers la gauche du tireur)':''}\n`+(o?`écart au joueur ${dist(o,b).toFixed(2)} m\n`:'')+`dernier contact ${L?L.k+(L.f?(L.f==='L'?' du gauche':' du droit'):'')+' il y a '+(G.time-L.t).toFixed(1)+' s':'-'}\nF9 : fermer`}};
addEventListener('keydown',e=>{if(e.code==='F9'&&!e.repeat){e.preventDefault();BDBG.toggle()}});
export const BALL_API={passTo,possess,feet:()=>G?G.teams.flatMap(t=>t.pl.map(pFoot)).join(''):'',get KFS(){return KFS},shotFoot,pFoot,BDBG,get DRS(){return DRS},get KST(){return KST},set lead(v){DRLEAD=v},set drp(v){setHMDRP(v)},step:(b,dt)=>ballStep(b,dt),set free(v){if(G)G.bfOff=!v},
  // simulation pure d'un ballon (pas 1/120 s) : renvoie position finale, hauteur max, rebonds, durée de vol, distance d'arrêt
  sim(o={}){const b={x:0,y:0,z:o.z||0,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,spin:o.spin||0},kf0=KF;if(o.kf)setKF(o.kf);let zmax=b.z,reb=0,land=null,stop=null,lvz=b.vz,pk=[];const dt=1/120;
    try{for(let i=1;i<=(o.sec||10)/dt;i++){ballStep(b,dt);zmax=Math.max(zmax,b.z);if(lvz<0&&b.vz>0){reb++;pk.push(0)}if(reb&&b.vz>0)pk[pk.length-1]=Math.max(pk[pk.length-1],b.z);if(land==null&&b.z<=0&&i>1&&(o.vz||0)>0)land=i*dt;if(b.vz>0||b.z>0)pk.length&&(pk[pk.length-1]=Math.max(pk[pk.length-1],b.z));lvz=b.vz;if(stop==null&&!b.vx&&!b.vy&&!b.vz&&b.z<=0)stop=i*dt}}finally{setKF(kf0)}
    return{x:b.x,y:b.y,z:b.z,dist:Math.hypot(b.x,b.y),zmax,rebonds:reb,pics:pk,vol:land,arret:stop,spin:b.spin}}};
function kick(p,vx,vy,vz,spin){if(G.ref)hooks.refKick(p);if(p.locked||(p.role==='GK'&&p.hand))G.calmT=G.time+1.6;G.spOn=null;G.fkA=null;G.ball.bp=false;G.ball.spin=spin||0;if(G.ko&&p.team===G.ko){G.koPass=G.ko;G.koT=G.time}G.ko=null;const b=G.ball,spT=p.locked?G.spType:null;const offs=spT==='throw'||spT==='corner'||spT==='gk'?null:hooks.offsideSet(p);G.ball.sv=0;G.ball.ind=spT==='ifree'?p:null;G.spType=null;if((spT==='free'||spT==='ifree')&&vx*p.team.dir>0){const gd=Math.abs((p.team.dir>0?PW:0)-b.x);for(const t of G.teams)for(const q of t.pl)if(q.wall&&gd<36){const r=rnd();if(r<.72){q.wjP=G.time+.06+rnd()*.14;q.jmp=q.wjP}else q.wjP=0}}for(const t of G.teams)for(const q of t.pl)q.wall=null;if(spT){b.x=clamp(b.x,.15,PW-.15);b.y=clamp(b.y,.15,PH-.15)}Object.assign(b,{owner:null,vx,vy,vz:vz||0,z:vz?.1:0,kicker:p,kt:G.time,lastTeam:p.team,touch:p,target:null,shot:false,dtO:null});b.offs=offs;p.ka=.32;if(!p.wuF)p.anim={n:p.role==='GK'&&p.hand?(vz>2?'gkdrop':'gkthrow'):spT==='throw'?'throwIn':p.role==='GK'&&Math.hypot(vx,vy)>17?'gkkick':'pass',t:G.time};p.locked=false;p.hold=0;{const sv=clamp(Math.hypot(vx,vy)/25,.3,1);if(HM.ok&&HM.kc&&p.m3&&p.m3.hm){if(G.kq)KST.over++;const kf=G.kfo&&G.kfo.p===p?G.kfo.f:kickFoot(p);G.kq={p,t0:G.time,cap:0,rel:null,sv,f:kf,weak:kf!==pFoot(p)};KST.q++}else{G.kq=null;hooks.sfxKick(sv)}}G.kfo=null;
  const o=other(p.team);if(o.human)hooks.switchCtrl(o,false)}
/* passe dosée : appui court = passe assistée ; appui long = la jauge fixe la longueur et la force ;
   toujours au sol dans les deux cas (le bouton Lob sert aux passes lobées) */
function powPass(c,dx,dy,pw,tap,free,spr,AS){const tm=c.team;
  if(tap&&spr&&tm.thru&&tm.thru.m!==c){passTo(c,tm.thru.m,'through');tm.thru=null;return}
  if(tap){let r=hooks.pickPass(c,dx,dy,true,free);if(r){const ty=spr?'through':AS?hooks.passType(c,r.m):'ground';passTo(c,r.m,ty==='lob'?'ground':ty==='lobt'?'through':ty)}else kick(c,dx*15,dy*15,0);return}
  const dT=7+pw*36,dm=Math.hypot(dx,dy)||1;dx/=dm;dy/=dm;let best=null,bs=1e9;
  for(const q of tm.pl){if(q===c||q.off||q.role==='GK'&&pw>.3)continue;const vx=q.x-c.x,vy=q.y-c.y,d=Math.hypot(vx,vy)||1,a=Math.acos(clamp((vx*dx+vy*dy)/d,-1,1));if(a>.95)continue;
    const opp=other(tm).pl;let blk=0;for(const o of opp){const sd=hooks.segD(o,c,q);if(sd<1.4)blk+=1.4-sd}const sc=Math.abs(d-dT)*1.1+a*14+blk*6;if(sc<bs){bs=sc;best=q}}
  if(!best){kick(c,dx*(9+pw*16),dy*(9+pw*16),0);G.skTxt={p:c,txt:'Ballon dans l\'espace',t:G.time};return}
  const d=dist(c,best),k=clamp(.9+(pw-(d-7)/36)*.45,.82,1.22);G.pwK=k;try{passTo(c,best,spr?'through':'ground')}finally{G.pwK=null}
  G.skTxt={p:c,txt:pw<.33?'Passe courte':pw<.7?'Passe appuyée':'Passe longue',t:G.time}}
function passTo(p,m,type){
  // gardien ballon en main : il arme d'abord son geste (lancer ou dégagement), le ballon part au bon moment du mouvement
  if(p.role==='GK'&&p.hand&&G.ball.owner===p&&!p.wuF&&HM.ok&&p.m3&&p.m3.hm&&G.phase==='play'){if(p.wu)return;const dr=type==='lob'||type==='lobt'||type==='through';p.wu={m,type,t:G.time+(dr?.5:.42)};p.anim={n:dr?'gkdropW':'gkthrowW',t:G.time};return}
  const b=G.ball,tm=p.team;let D=dist(p,m);const T0=D/16;if(hooks.PTN[type]&&(tm.human||rnd()<.5))G.skTxt={p,txt:hooks.PTN[type],t:G.time};if(type==='lat')type='ground';
  let tx=m.x+m.vx*T0*.7,ty=m.y+m.vy*T0*.7;if(type==='through'||type==='lobt'){const gx=tm.dir>0?PW:0,ax=gx-m.x,ay=(34-m.y)*.35,al=Math.hypot(ax,ay)||1,L=Math.min(7,Math.abs(gx-m.x)-3);if(L>1){tx=m.x+ax/al*L;ty=m.y+ay/al*L}}
  let dx=tx-b.x,dy=ty-b.y;D=Math.hypot(dx,dy)||1;dx/=D;dy/=D;
  let err=(.02+(95-tm.T.s[1])*.003)*(rnd()*2-1);if(!tm.human)err*=[1.5,1,.8][G.diff];else err*=[1,.6,.3][cfg.assist??1];
  const c=Math.cos(err),s=Math.sin(err),ex=dx*c-dy*s,ey=dx*s+dy*c;
  if(p.locked&&G.spType==='throw'){const Dt=Math.min(D,p.team.human?24:19),vz=clamp(1.6+Dt*.13,1.8,4.6),zt=Dt<11?.12+rnd()*.3:Math.min(.95,.3+Dt*.025+rnd()*.15),T=(vz+Math.sqrt(vz*vz+19.6*(2.05-zt)))/9.8,v=Dt/(T*.96);kick(p,ex*v,ey*v,vz,0);b.z=2.05;b.target=m;b.thrw=G.time;tm.st.pa++;try{hooks.comNarr(p,m,type)}catch(e){}if(tm.human&&m.role!=='GK')donne(tm,m,p);return}
  const lob=type==='lob'||type==='lobt'||(!type&&D>26);
  if(lob){const vz=clamp(D*.27,4,11),T=2*vz/9.8,v=D*.72/(T*(1-.1*T));kick(p,ex*v,ey*v,vz,(rnd()-.5)*.2)}
  else{const v=Math.min(26,((type==='through'?6:4.5)+KF*D*1.08)*(G.pwK||1));kick(p,ex*v,ey*v,0)}
  if(lob&&p.m3)p.ka=.32;
  // dégagement du gardien dans l'espace : le coéquipier (pas hors-jeu) le plus proche du point visé devient le receveur
  if(m.libre){const X=m;m=null;for(const q of tm.pl)if(q!==p&&!q.off&&!(q.stun>0)&&!(b.offs&&b.offs.includes(q))&&(!m||dist(q,X)<dist(m,X)))m=q;if(!m)return}
  {const ax=tm.dir>0?p.x:PW-p.x,prog=(m.x-p.x)*tm.dir;if(!lob&&p.role!=='GK'&&!p.locked&&D<22&&prog>-4&&ax>30&&ax<88&&rnd()<.55){const sd=Math.sign(p.y-m.y)||(m.y<34?1:-1),ry=clamp(m.y+sd*(4+rnd()*4),5,63);p.wgo={t:G.time+3,x:clamp(m.x+tm.dir*(7+rnd()*6),2,PW-2),y:ry};m.retP={p,t:G.time+3.4}}}
  b.target=m;tm.st.pa++;try{hooks.comNarr(p,m,type)}catch(e){}if(tm.human&&m.role!=='GK')donne(tm,m,p);
}
/* coup franc direct du joueur : visée (côté du but), effet et puissance ; la même formule sert à la frappe et à l'aperçu de trajectoire */
function fkPw(ch,m,P,A){const pw=18+ch*12+P,H=.35+ch*2.1+Math.max(0,ch-.86)*7,t=m/pw*1.08;return{pw,vz:(H+4.9*t*t)/t,spin:A.c*.8,H}}
function fkSim(p,ch){const A=G.fkA,b=G.ball,tm=p.team,gx=tm.dir>0?PW:0,ty=34+A.y;let dx=gx-b.x,dy=ty-b.y;const m=Math.hypot(dx,dy);dx/=m;dy/=m;
  const att=p.me&&cfg.pc?40+cfg.pc.ovr*.6:tm.T.s[0],F=fkPw(ch,m,(att-75)*.12,A),t0=m/F.pw,er=-(.5*.24*F.spin*F.pw*t0*t0)/m,c=Math.cos(er),s=Math.sin(er);
  const q={x:b.x,y:b.y,z:.1,vx:(dx*c-dy*s)*F.pw,vy:(dx*s+dy*c)*F.pw,vz:F.vz,spin:F.spin},pts=[];let bn=0;
  for(let i=0;i<200;i++){const pz=q.z;ballStep(q,1/60);if(i%3===0)pts.push([q.x,q.y,q.z]);if((q.x-gx)*tm.dir>=0){pts.push([q.x,q.y,q.z]);break}if(pz>0&&q.z===0&&++bn>1)break}
  return{pts,F,ty,gx}}
function shoot(p,ch,ty,manual){
  const tm=p.team,gx=tm.dir>0?PW:0,b=G.ball,opp=other(tm),gk=opp.gk;
  const isPen=G.pen&&G.pen.team===tm,isFree=p.locked&&G.spType==='free';
  const ft=p.ftIn&&G.time-p.ftIn.t<.3?p.ftIn:null;p.ftIn=null;
  const m0=Math.hypot(gx-b.x,34-b.y),gkOut=Math.abs(gx-gk.x),press=Math.min(...opp.pl.filter(q=>q!==gk&&!q.off).map(q=>dist(q,p)),99);
  const blockers=opp.pl.filter(q=>q!==gk&&hooks.segD(q,p,{x:gx,y:34})<1.6&&Math.abs(q.x-gx)<Math.abs(p.x-gx)).length;
  const reb=G.lastSave!=null&&G.time-G.lastSave<1.8;const auto=!tm.human||!manual;
  let k;
  if(isPen)k='pen';else if(isFree)k='free';
  else if(ft&&ft.bz>1.05)k='head';else if(ft&&ft.bz>.4)k='volley';
  else if(reb&&m0<13)k='rebound';
  else if(m0>24)k='long';
  else if(gkOut>5.5&&m0<24&&m0>8&&press>2.5&&(tm.human?ch<.32:rnd()<.6))k='chip';
  else if(!blockers&&m0<19&&press>2.5)k='one';
  else if(!tm.human){const r=rnd();k=m0<21?(r<.36?'place':r<.62?'low':'power'):(r<.55?'power':'low')}
  else if(ch>.8)k='power';
  else if(ch<.55&&m0<21)k='place';
  else k=rnd()<.5?'low':'power';
  // cible : côté opposé au gardien, parfois premier poteau
  const side=gk.y>34.3?-1:gk.y<33.7?1:(rnd()<.5?-1:1),near=rnd()<.25&&k!=='chip';
  if(auto&&!isPen&&!isFree&&k==='low'){const r=rnd();ty=r<.45?34+side*(2.4+rnd()*.9):r<.7?34-side*(2.2+rnd()*1):r<.9?gk.y+(rnd()<.5?-1:1)*(1+rnd()*.7):gk.y+(rnd()-.5)*.3}
  else if(auto&&!isPen&&!isFree){const off={place:2.6+rnd()*.7,low:2.4+rnd()*.9,one:2.3+rnd()*.9,power:1.2+rnd()*2.1,long:1.5+rnd()*1.8,head:1.6+rnd()*1.7,volley:.8+rnd()*2.5,rebound:1.8+rnd()*1.5,chip:rnd()*1.4}[k];ty=34+(near?-side:side)*off}
  const FKA=isFree&&tm.human&&G.fkA&&G.fkA.tm===tm?G.fkA:null;if(FKA)ty=34+FKA.y;
  let dx=gx-b.x,dy=ty-b.y;const m=Math.hypot(dx,dy);dx/=m;dy/=m;
  const att=p.me&&cfg.pc?40+cfg.pc.ovr*.6:tm.T.s[0],P=(att-75)*.12;hooks.MS(p).sh++;
  let pw,vz,spin=0,ek;
  switch(k){
    case 'place':pw=17+ch*6+P;vz=1+rnd()*1.6;spin=(.32+rnd()*.3)*(ty>34?-1:1)*tm.dir;ek=.75;break;
    case 'power':pw=27+ch*5+P;vz=1.6+rnd()*3.4+Math.max(0,ch-.9)*10;spin=(rnd()-.5)*.12;ek=1.25;break;
    case 'low':pw=20+ch*5+P;vz=.1+rnd()*.3;spin=rnd()<.35?(.25+rnd()*.25)*(ty>34?-1:1)*tm.dir:(rnd()-.5)*.1;ek=.85;break;
    case 'chip':pw=8.5+m*.32;vz=5.2+m*.17;ek=.9;break;
    case 'long':pw=27+ch*4+P;vz=3+rnd()*2.6;spin=(.2+rnd()*.35)*(ty>34?-1:1)*tm.dir;ek=1.45;break;
    case 'head':pw=12+rnd()*5+P*.5;vz=-1.5+rnd()*2.2;ek=1.15;break;
    case 'volley':pw=23+rnd()*7+P;vz=.4+rnd()*2.6;spin=(rnd()-.5)*.2;ek=1.6;break;
    case 'rebound':pw=17+rnd()*6;vz=.2+rnd()*1.2;ek=.7;break;
    case 'one':pw=18+rnd()*4+P;vz=.3+rnd()*.9;spin=(.15+rnd()*.2)*(ty>34?-1:1)*tm.dir;ek=.8;break;
    case 'pen':pw=13+ch*17+P;vz=1+Math.max(0,ch-.72)*26;ek=.8;break;
    default:pw=13+ch*17+P;vz=1+Math.max(0,ch-.72)*26+3.2;spin=(.45+rnd()*.2)*(ty>34?-1:1)*tm.dir;ek=1}
  let FKV=null;if(FKA){FKV=fkPw(ch,m,P,FKA);pw=FKV.pw;vz=FKV.vz;spin=FKV.spin;ek=.8}
  // dosage du joueur humain ; face-à-face (one) : seulement le joueur commandé, le type reste one (geste, arrêt du gardien et commentaire inchangés)
  let hbl=null;if(tm.human&&!isPen&&!isFree&&(/^(place|power|low|long)$/.test(k)||k==='one'&&isCtrl(p))){const bi=ch<.3?0:ch<.6?1:ch<.88?2:3;hbl=hooks.HBL[bi];
    if(bi===0){if(k!=='one')k='low';pw=19+ch*14+P;vz=.1}else{if(k!=='long'&&k!=='one')k=bi===1&&m0<21?'place':'power';pw=[0,22+ch*8,25+ch*6,29+ch*4][bi]+P;const H=Math.max(.3,[0,1.05,1.95,2.55+(ch-.88)*10][bi]+(rnd()-.5)*(bi===3?.6:.5)),t=m/pw*1.08;vz=(H+4.9*t*t)/t}}
  const asf=tm.human?[1,.65,.4][cfg.assist??1]:1;
  const body=Math.acos(clamp(p.fx*dx+p.fy*dy,-1,1));
  const sft=shotFoot(p,spin,k),wk=sft.f!==pFoot(p);spin=sft.spin;G.kfo={p,f:sft.f};if(wk)pw*=.95;if(FKV){spin=FKV.spin;pw=FKV.pw}
  let err=(wk?1.3:1)*(.045+(95-att)*.0035+Math.max(0,m-11)*.003)*ek*(press<1.4?1.45:press<2.5?1.15:1)*(body>1.1?1.35:1)+(tm.human?Math.max(0,ch-.85)*.25*asf:0);
  err*=rnd()*2-1;if(!tm.human)err*=[1.4,1,.8][G.diff];else err*=asf;if(FKV)err*=.6;
  {const t0=m/pw,disp=.5*.24*spin*pw*t0*t0;err-=disp/m}
  const c=Math.cos(err),s=Math.sin(err),vx=(dx*c-dy*s)*pw,vy=(dx*s+dy*c)*pw;
  kick(p,vx,vy,vz,spin);
  if(k==='head'||k==='volley'){b.z=Math.min(ft.bz,2.3);if(k==='head')p.anim={n:'head',t:G.time};else p.anim={n:b.z>1.2?'scissor':'strike',t:G.time}}else p.anim={n:k==='pen'?'pen':'strike',t:G.time};
  if(k==='low'||k==='rebound'||k==='one')b.z=Math.min(b.z,.05);
  G.lastShotK=k;G.shotK={k,t:G.time};if(k!=='pen'&&k!=='free'&&(tm.human||rnd()<.5))G.skTxt={p,txt:hooks.SHK[k]+(hbl?' · '+hbl:''),t:G.time};
  if(isPen){const ok=rnd()<.33+(opp.T.s[4]-75)*.012;G.pen={team:tm};const PS=opp.human&&G.penSel&&G.penSel.tm===opp?G.penSel:null;G.penDive={y:PS?(PS.y?clamp(34+PS.y*2.7,GY0+.6,GY1-.6):34):ok?clamp(ty,GY0+.6,GY1-.6):hooks.pick([GY0+.9,34,GY1-.9])};G.penSel=null}
  b.shot=true;tm.st.sh++;G.lastShot=G.time;G.ex=Math.max(G.ex,.6);hooks.flashes(12);hooks.com('shot',{tm,p});
  const t=(gx-b.x)/vx;if(t>0){const yc=b.y+vy*t,z=b.z+vz*t-4.9*t*t;if(yc>GY0&&yc<GY1&&z<2.44)tm.st.on++}
}
function predict(t){const b=G.ball,k=b.z>.05?.2:KF,f=(1-Math.exp(-k*t))/k;return{x:b.x+b.vx*f,y:b.y+b.vy*f}}
function intercept(p){const sp=hooks.maxSpd(p)*1.15;const b=G.ball;for(let t=.05;t<2.5;t+=.1){const q=predict(t);if(b.z+b.vz*t-4.9*t*t>(b.thrw&&b.kt===b.thrw&&G.time-b.kt<2.5?.5:1.3))continue;if(Math.hypot(q.x-p.x,q.y-p.y)<=sp*t+.6)return q}return predict(2.5)}
function possess(p){p.hand=false;p.bpk=p.role==='GK'&&G.ball.bp;if(p.bpk){G.skTxt={p,txt:'Passe en retrait : pas de main',t:G.time}}G.ball.bp=false;if(G.koPass&&p.team===G.koPass)G.koPass=null;
  const b=G.ball,prev=b.lastTeam,pt=b.touch;
  {const R=G.ref,kk=R&&R.kk;if(R&&R.role==='line'&&!R.apply&&kk&&p.team===kk.tm&&G.time-kk.t<4&&b.touch&&b.touch.team===p.team&&!(b.offs&&b.offs.includes(p))){const m=kk.mg.get(p);if(m!=null&&m>-2.2&&m<=.3&&hooks.refAskOff(p,false))return}}
  if(b.offs&&b.offs.includes(p)&&b.touch&&(b.touch.team===p.team||b.sv)){if(hooks.offside(p)!=='go')return}
  b.offs=null;b.sv=0;if(b.ind&&b.ind!==p)b.ind=null;hooks.clearPen();
  const bz0=b.z,bs0=Math.hypot(b.vx,b.vy);
  {const ax=Math.abs((p.team.dir>0?PW:0)-p.x);if(p.role!=='GK'&&G.phase==='play'&&!p.locked&&bz0>.6&&bz0<2.4&&bs0>6&&!b.shot&&ax>14&&G.time-(p.ctlT||-9)>1.2&&!(p.qs>0)){p.ctlT=G.time;const k=bz0>1.55?0:bz0>1?1:2,q0=Math.min(1,clamp((p.team.T.s[1]||80)/100,.6,1)),e=(1-q0)*1.4;
    // contrôle orienté : le joueur amortit (tête, poitrine, cuisse) et pousse le ballon vers l'attaque, du côté opposé au défenseur ;
    // s'il a un défenseur collé dans le dos, il le garde dans ses pieds (protection). Joueur humain : vers où il pousse le stick.
    let oq=null,od=2;for(const q of other(p.team).pl){const dq=dist(q,p);if(dq<od){od=dq;oq=q}}
    const dir=p.team.dir,hs=isCtrl(p)&&p.stk&&G.time-p.stk[2]<.15,gs=oq&&(oq.x-p.x)*dir>0,shield=!hs&&oq&&od<1.3&&gs;
    let gx,gy,v;if(hs){gx=p.stk[0];gy=p.stk[1];v=[.9,1.1,1.1][k]}else if(shield){gx=p.x-oq.x;gy=p.y-oq.y;v=[.4,.3,.35][k]}else{const sd=oq?Math.sign(p.y-oq.y)||1:Math.sign(34-p.y)||1,side=oq&&gs&&od<2.6;gx=side?dir*.25:dir;gy=sd*(side?1:oq?.55:.25);v=side?[.9,1,1][k]:[1.1,1.3,1.3][k]}
    const gn=Math.hypot(gx,gy)||1,fx=gx/gn,fy=gy/gn;p.ctlD={x:fx,y:fy,t:G.time,m:hs?'s':shield?'p':'o'};
    // le receveur garde le ballon : il redescend à son pied (6 m/s) dans la direction du contrôle orienté, sans ballon libre que l'adversaire pourrait prendre
    {const er=(rnd()-.5)*e*.4,ox=fx+er*fy,oy=fy-er*fx;Object.assign(b,{owner:p,target:null,shot:false,vx:p.vx,vy:p.vy,vz:0,z:Math.min(bz0,1.9),spin:0,kicker:p,kt:G.time-.02,touch:p,lastTeam:p.team,ctlP:null,dtO:null,pT:G.time,x:p.x+ox*.35,y:p.y+oy*.35});if(!hs){const a=Math.hypot(ox,oy)||1;p.fx=ox/a;p.fy=oy/a}p.hold=0;p.dec=.35}
    p.anim={n:['headc','chestc','thighc'][k],t:G.time};G.skTxt={p,txt:['Contrôle de la tête','Amorti de la poitrine','Contrôle de la cuisse'][k],t:G.time};hooks.sfxKick(.22);
    if(p.team.human)donne(p.team,p,pt);if(pt&&pt!==p&&pt.team===p.team){hooks.MS(pt).pa++;hooks.comPass(pt,p)}return}}
  if(!(p.role!=='GK'&&G.time-(p.ctlT||-9)<1)){const bs=Math.hypot(b.vx,b.vy),bz=b.z;if(p.role==='GK'&&!p.bpk&&hooks.inBox(p.team,p.x,p.y)){if(!(p.anim&&G.time-p.anim.t<.05&&p.anim.n!=='gkcatch'))p.anim={n:bz>.45||bs>9?'gkcatch':'gkscoop',t:G.time,z:bz}}else if(p.role==='GK'&&(bs>9||bz>.5))p.anim={n:'gkcatch',t:G.time,z:bz};else if(bz>1.1)p.anim={n:'head',t:G.time};else if(bs>7&&rnd()<.7&&Math.hypot(p.vx,p.vy)<2.5)p.anim={n:'receive',t:G.time}}
  Object.assign(b,{owner:p,target:null,shot:false,z:p.role==='GK'?0:Math.min(Math.max(bz0,0),.9),vz:0,touch:p,lastTeam:p.team,dtO:null,pT:G.time});BDBG.contact(b,'réception');p.hold=0;p.dec=.12;p.charge=0;
  if(pt&&pt.role==='GK'&&pt.team===p.team&&p.role!=='GK'){const a=Math.hypot(p.team.dir,(34-p.y)*.15)||1;p.fx=p.team.dir/a;p.fy=(34-p.y)*.15/a;p.dec=.5}
  if(p.team.human&&p.role!=='GK')donne(p.team,p,pt);
  if(pt&&pt!==p&&pt.team===p.team&&p.role!=='GK'&&G.phase==='play')hooks.comPass(pt,p);
  p.ftIn={bz:bz0,bs:bs0,t:G.time};if(pt&&pt!==p&&pt.team===p.team){hooks.MS(pt).pa++;b.ast=pt}else b.ast=null;
  if(p.role!=='GK'&&G.phase==='play'&&!p.locked&&!isCtrl(p)&&pt&&pt.team===p.team&&pt!==p){const ax=Math.abs((p.team.dir>0?PW:0)-p.x);if(ax<16&&Math.abs(p.y-34)<14&&(bz0>.4?rnd()<.72:bs0>9&&ax<11&&rnd()<.3)){shoot(p,.55+rnd()*.3,34);return}}
  if(prev!==p.team&&other(p.team).human)hooks.switchCtrl(other(p.team),false);
  if(p.qs>0&&isCtrl(p)&&Math.abs((p.team.dir>0?PW:0)-p.x)<32){p.qs=0;shoot(p,.62,34+p.qy*2.9,!!p.qy)}
}
/* élan de frappe : le ballon part quand le pied le touche (instant de contact mesuré dans le clip, HM.kc),
   pas quand la décision est prise. Le ballon reste devant le pied pendant l'élan (0,05 à 0,22 s). */
const KWN=new Set(['pass','strike','pen']);
function kickHold(dt){const q=G.kq,b=G.ball,p=q.p;
  if(!q.cap){q.cap=1;const n=p.anim&&p.anim.t===q.t0?p.anim.n:'';if(!KWN.has(n)||b.owner||b.z>.3||G.phase!=='play'){G.kq=null;KST.i++;hooks.sfxKick(q.sv);return false}q.n=n;
    q.S={vx:b.vx,vy:b.vy,vz:b.vz,z:b.z,spin:b.spin};b.vx=b.vy=b.vz=0;b.spin=0;if(G.kwOff)q.rel=q.t0}
  // départ au contact réel : l'orteil du pied de frappe (pose affichée) touche le ballon, ou passe au plus près ;
  // sinon à l'instant mesuré dans le clip (+70 ms au plus). Avant l'instant mesuré (q.rel), seul un vrai contact compte :
  // un premier minimum de distance pendant l'armé du pied n'est pas la frappe.
  let hit=false;const m3=p.m3;if(q.f&&q.rel!=null&&!G.kwOff&&m3&&m3.B&&m3.B.LeftToeBase&&G.time>q.t0+.05){const V=DRV||(DRV=new THREE.Vector3());m3.B[q.f==='L'?'LeftToeBase':'RightToeBase'].getWorldPosition(V);const P=[V.x+52.5,V.y,V.z+34],T=q.tp;if(!T||P[0]!==T[0]||P[2]!==T[2]){if(T&&G.time>T[3])q.tv=[0,1,2].map(i=>(P[i]-T[i])/(G.time-T[3]));q.tp=[...P,G.time]}
    // la pose affichée a jusqu'à une image de retard : on prolonge le mouvement de l'orteil jusqu'à maintenant
    const e=G.time-q.tp[3],W=q.tv?[0,1,2].map(i=>q.tp[i]+q.tv[i]*Math.min(e,.034)):P,d=Math.hypot(W[0]-b.x,W[1]-(b.z+.11),W[2]-b.y);if(G.time>q.rel-.05&&d<.12||G.time>=q.rel&&d>(q.dl??9))hit=true;q.dl=d;if(window.__klog){const L=(X,Y)=>{const dx=X-p.x,dy=Y-p.y;return[+(dx*p.fx+dy*p.fy).toFixed(2),+(dx*p.fy-dy*p.fx).toFixed(2)]};q.lg=[m3.one&&m3.one.n,...L(V.x+52.5,V.z+34),+V.y.toFixed(2),...L(b.x,b.y),+d.toFixed(2)]}}
  if(b.owner||b.kicker!==p||G.phase!=='play'||hit||G.time>=(q.rel!=null?q.rel+(q.f&&!G.kwOff?.07:0):q.t0+.3)){const S=q.S;G.kq=null;if(!b.owner&&b.kicker===p){if(q.weak&&q.n==='pass'){const n=q.n==='strike'?.06:.035,an=(rnd()+rnd()+rnd()-1.5)*n*1.4,c=Math.cos(an),s=Math.sin(an),vx=S.vx;S.vx=(vx*c-S.vy*s)*.96;S.vy=(vx*s+S.vy*c)*.96;KFS.wk=(KFS.wk||0)+1}Object.assign(b,{vx:S.vx,vy:S.vy,vz:S.vz,z:S.z,spin:S.spin,kt:G.time})}hooks.sfxKick(q.sv);if(q.dl!=null){if(q.lg)window.__klog.push(q.lg);KST.fn++;KST.fd+=q.dl;if(q.dl>.3)KST.far++;if(hit)KST.hit++}kickRel(p,b,G.time-q.t0,q.f);return false}
  const c=q.cp,fw=c?c.fw:.42,lt=c?c.lat:0,k=Math.min(1,dt*14),tx=p.x+p.vx*dt+p.fx*fw+p.fy*lt,ty=p.y+p.vy*dt+p.fy*fw-p.fx*lt;b.x+=p.vx*dt+(tx-p.vx*dt-b.x)*k;b.y+=p.vy*dt+(ty-p.vy*dt-b.y)*k;return true}
function kickRel(p,b,lag,f){BDBG.contact(b,'frappe');if(f)BDBG.last.f=f;KST.r++;if(ADBG.on)ADBG.kev.push({p,t:G.time,x:b.x,y:b.y,z:b.z,lag,f,d0:ADBG.fb(p,b.x,b.y,b.z),k0:f?ADBG.fb(p,b.x,b.y,b.z,f):null})}
/* physique du ballon libre, pas fixe (1/120 s) : gravité, rebond (restitution verticale 0,35, perte horizontale 25 %),
   effet latéral (Magnus : la vitesse tourne de 0,24 x effet rad/s, l'effet s'amortit), frottement de l'air (en vol) ou de roulement
   (au sol, KF selon la météo), arrêt sous 0,35 m/s. Fonction pure sur b : utilisée par le jeu et par les tests (__ball.sim). */
function ballStep(b,dt){
  if(b.z>0||b.vz>0){b.vz-=9.8*dt;b.z+=b.vz*dt;if(b.z<=0){b.z=0;if(b.vz<-2){b.vz=-b.vz*.35;b.vx*=.75;b.vy*=.75}else b.vz=0}}
  if(b.spin){const k=.24*b.spin*dt,vx=b.vx;b.vx-=b.vy*k;b.vy+=vx*k;b.spin*=Math.exp(-(b.z>.05?.9:3.5)*dt);if(Math.abs(b.spin)<.01)b.spin=0}
  const f=Math.exp(-(b.z>.05?.2:KF)*dt);b.vx*=f;b.vy*=f;
  if(b.z<=.05&&Math.hypot(b.vx,b.vy)<.35){b.vx=b.vy=0}
  b.x+=b.vx*dt;b.y+=b.vy*dt}
/* conduite de balle physique : le ballon n'est plus collé au joueur. Il roule librement (frottement du gazon) entre deux touches ;
   chaque touche (au rythme des foulées, au moment où le pied passe au ballon) lui donne la vitesse exacte pour se retrouver
   devant le pied à la touche suivante. Une touche par foulée en conduite serrée, une toutes les deux foulées au-delà de 5,5 m/s
   (le ballon est poussé plus loin). Virage ou arrêt : touche de correction quand le pied est près du ballon. Sous la pression
   d'un adversaire, la touche est moins précise ; un ballon parti à plus de 2,6 m du joueur est perdu (touche trop longue). */
let DRN=7,DRLOSS=2.6,DRLEAD=.25,DRV=null;const DRS={c:0,f:0,v:0,p:0},KST={q:0,r:0,i:0,over:0,fn:0,fd:0,far:0,hit:0};
function dribFree(o,b,dt,sp,tch,m3){
  const ux=o.vx/sp,uy=o.vy/sp,cad=Math.max(.8,m3.lf||1.4),N=sp>DRN?2:1;
  const rx=b.x-o.x,ry=b.y-o.y,d=Math.hypot(rx,ry),bsp=Math.hypot(b.vx,b.vy),fwd=rx*ux+ry*uy,lat=Math.abs(-rx*uy+ry*ux),first=b.dtO!==o;
  // contact réel : la touche part quand un pied (orteil de la pose affichée) arrive au ballon ; sinon touche forcée si le ballon
  // n'a pas été touché depuis 1,4 période prévue (le pied ne l'a pas rejoint)
  tch=false;const since=G.time-(b.dtT||0);let fd=9;
  if(!first&&since>.16&&m3.B&&m3.B.LeftToeBase){const V=DRV||(DRV=new THREE.Vector3());for(const fn of['LeftToeBase','RightToeBase']){m3.B[fn].getWorldPosition(V);fd=Math.min(fd,Math.hypot(V.x+52.5-b.x,V.z+34-b.y))}if(fd<(d>.85?.4:.26)&&fwd>-.1)tch=true}
  const forced=!first&&!tch&&since>1.4*N/cad;if(forced)tch=true;
  const turn=!tch&&!first&&G.time-(b.dtT||0)>.12&&d<1.8&&(lat>.45||fwd<.05||(bsp>.6&&(b.vx*ux+b.vy*uy)/bsp<.8));
  // réception / récupération : le ballon garde sa course jusqu'à ce qu'un pied le touche vraiment
  // (orteil à moins de 0,28 m ou ballon contre le joueur), au plus 0,45 s après la prise de balle
  if(first){let f1=9;if(m3.B&&m3.B.LeftToeBase){const V=DRV||(DRV=new THREE.Vector3());for(const fn of['LeftToeBase','RightToeBase']){m3.B[fn].getWorldPosition(V);f1=Math.min(f1,Math.hypot(V.x+52.5-b.x,V.z+34-b.y))}}
    const app=-(rx*b.vx+ry*b.vy)/(d||1),past=fwd<-.25&&app<0;
    if(!isCtrl(o)&&f1>.28&&d>.42&&d<1.2&&!past&&!(G.time-(b.pT??-9)>=.45&&app<-1)){const f=Math.exp(-KF*dt);b.vx*=f;b.vy*=f;b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(G.time-(b.pT??-9)<.45){DRS.w=(DRS.w||0)+dt;return}
      // pas encore touché : le joueur l'a dans sa course, la conduite normale prend le relais (touche quand le pied arrive)
      b.dtO=o;b.dtT=G.time-.1;DRS.a=(DRS.a||0)+1;return}
    if(window.__fpl)window.__fpl.push([+f1.toFixed(2),+d.toFixed(2),+bsp.toFixed(1),+(G.time-(b.pT??0)).toFixed(2)])}
  // contrôle : au premier contact (réception, ballon récupéré, tacle gagné) le joueur amortit le ballon et le garde
  // dans son pied pendant 0,35 s (il suit le joueur), puis la conduite reprend avec des touches au contact du pied
  if(first){b.stl=o;b.stT=G.time;b.dtO=o;DRS.p++;BDBG.contact(b,'contrôle')}
  if(b.stl===o&&(G.time-b.stT<.35||(G.time-b.stT<.7&&d>.6))){const gx=sp>.6?ux:o.fx,gy=sp>.6?uy:o.fy,ex=o.x+gx*.45-b.x,ey=o.y+gy*.45-b.y,el=Math.hypot(ex,ey);
    // le ballon rejoint le pied en roulant (au plus 3,5 m/s plus vite que le joueur), sans glisser d'un coup quand la prise a eu lieu à distance
    let rv=el*10;if(rv>3.5)rv=3.5;const rx2=el>1e-3?ex/el*rv:0,ry2=el>1e-3?ey/el*rv:0;b.vx=o.vx+rx2;b.vy=o.vy+ry2;b.x+=b.vx*dt;b.y+=b.vy*dt;b.dtT=G.time;return}
  if(tch||first||turn){const T=N/cad*(turn||first?.6:1),tx=o.x+o.vx*T+ux*DRLEAD,ty=o.y+o.vy*T+uy*DRLEAD,k=KF/(1-Math.exp(-KF*T));let vx=(tx-b.x)*k,vy=(ty-b.y)*k;
    // pression : un adversaire à moins de 1,6 m rend la touche moins précise (direction et dosage)
    let pr=0;for(const q of other(o.team).pl)if(q.role!=='GK'){const e=dist(q,b);if(e<1.6)pr=Math.max(pr,1-e/1.6)}
    if(pr>0){const sk=clamp(((o.team.T.s[1]||75)-60)/35,0,1),er=pr*(.35-.25*sk)*(rnd()*2-1),c=Math.cos(er),s2=Math.sin(er),w=1+pr*(.3-.2*sk)*rnd();[vx,vy]=[(vx*c-vy*s2)*w,(vx*s2+vy*c)*w]}
    b.vx=vx;b.vy=vy;b.dtT=G.time;b.dtO=o;if(ADBG.on&&tch)ADBG.tev.push({p:o,t:G.time,forced});DRS[forced?'f':tch?'c':turn?'v':'p']++;BDBG.contact(b,first?'contrôle':turn?'virage':pr>.3?'touche sous pression':'touche')}
  // conduite serrée : ballon écarté à plus de 0,85 m : pas d'attraction à distance, le pied va le chercher
  // (portée de touche élargie à 0,4 m ci-dessus) ; à défaut, la touche forcée le ramène
  {const f=Math.exp(-KF*dt);b.vx*=f;b.vy*=f;b.x+=b.vx*dt;b.y+=b.vy*dt}
  if(d>DRLOSS){Object.assign(b,{owner:null,kicker:o,kt:G.time,touch:o,lastTeam:o.team,target:null,shot:false,lost:G.time});b.lk=null;b.dtO=null;G.skTxt={p:o,txt:'Touche trop longue',t:G.time};BDBG.contact(b,'ballon perdu')}}
const BRAD=.115; // rayon du ballon affiché (scene.js)
/* plongeon : écart (m) entre le ballon et le corps du gardien, t secondes après le départ du clip C=[nom, départ, miroir, vitesse].
   av, lat, z : centre du ballon dans le repère du gardien. Volumes : segments de la table PLONGEONS (bras, tête, buste, jambes ; rayon =
   ballon + membre + 8 cm de tolérance), et portée des bras tendus vers le ballon depuis chaque épaule (l'affichage tend les bras jusque-là,
   gkBras), atteinte en 0,12 s et jamais dans le dos. Négatif ou nul : contact. */
const PLSEG=[[3,0,.34],[4,1,.34],[3,2,.32],[4,2,.32],[3,5,.33],[4,5,.33],[5,6,.29],[5,7,.29]],PLBRAS=.8;
function gkEcart(C,t,av,lat,z){const L=PLONGEONS[C[0]],f=clamp((C[1]+t*C[3]-PLT0)/PLDT,0,L.length-1.001),i=Math.floor(f),u=f-i,A=L[i],B=L[i+1],s=C[2]?-1:1,P=k=>(A[k]+(B[k]-A[k])*u)/100;let r=9;
  for(const[a,b,R]of PLSEG){const x=P(a*3),y=P(a*3+1)*s,h=P(a*3+2),dx=P(b*3)-x,dy=P(b*3+1)*s-y,dz=P(b*3+2)-h,q=clamp(((av-x)*dx+(lat-y)*dy+(z-h)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1);r=Math.min(r,Math.hypot(av-x-dx*q,lat-y-dy*q,z-h-dz*q)-R)}
  const R=PLBRAS*Math.min(1,.4+t*5);for(const a of[3,4]){const x=av-P(a*3);if(x>-.1)r=Math.min(r,Math.hypot(x,lat-P(a*3+1)*s,z-P(a*3+2))-R)}return r}
/* élévation du corps pendant un plongeon haut (même formule que l'affichage, scene.js) */
function gkSaut(h,q){return(h||0)*.3*Math.sin(Math.min(1,q*1.7)*Math.PI)}
/* contact gardien-ballon (après la présélection par rayon) : volumes du corps orientés dans le repère du gardien
   (av = vers son camp adverse, lat = sur le côté, z = hauteur). Debout : corps ± 0,35 m, bras jusqu'à 1,05 m de côté
   entre 0,55 et 2 m, mains levées jusqu'à 2,45 m près de l'axe. Plongeon : le corps s'allonge du côté du plongeon (p.dvs)
   jusqu'à 1,9 m selon la progression, dans une bande de hauteur fixée par p.dvh ; de l'autre côté, seul le corps (0,4 m).
   Dès que le clip du plongeon est connu (p.dvC, choisi par gkPlonge), c'est l'enveloppe de ce clip qui décide. */
function gkReach(gk,b,tm){const av=(b.x-gk.x)*tm.dir,ly=b.y-gk.y,z=b.z;
  if(gk.dive>0&&gk.dvT&&gk.dvC){const E=s=>{const X=b.x-gk.x+(b.vx-gk.vx)*s,Y=ly+(b.vy-gk.vy)*s;return gkEcart(gk.dvC,G.time-gk.diveT+s,X*gk.fx+Y*gk.fy,Y*gk.fx-X*gk.fy,Math.max(0,z+(b.vz||0)*s)+BRAD-gkSaut(gk.dvh,1-(gk.dive-s)/gk.dvT))},e=E(0);
    return e<=0&&(e<-.12||E(1/120)>=e)} // le ballon est touché au plus près du corps, pas dès l'entrée dans le volume
  if(Math.abs(av)>.9)return false;
  if(gk.dive>0&&gk.dvT){const q=1-gk.dive/gk.dvT,ext=.5+1.4*Math.min(1,q/.4),s=ly*gk.dvs,h=gk.dvh||0;
    return s>-.4&&s<ext&&z<.9+h*1.5&&z>=(h>=1?.4:0)}
  const a=Math.abs(ly);
  if(av<-.25||z<0)return false;
  if(a<.35&&av<=.35&&z<1.95)return true; // corps
  if(z<.55)return av>=-.15&&av<=.6&&a<.55; // jambes et pieds
  if(av<-.1)return false; // bras et mains devant le corps
  return z<2?a<1.05:z<2.45&&a<.6}
function ballPhys(dt,live){
  const b=G.ball,x0=b.x,y0=b.y;{const o=b.owner;if(o&&o.wu){if(G.phase!=='play'||!o.hand)o.wu=null;else{o.vx*=.85;o.vy*=.85;if(G.time>=o.wu.t){const w=o.wu;o.wu=null;o.wuF=1;try{passTo(o,w.m,w.type)}finally{o.wuF=0}}}}}if(G.kq&&live&&kickHold(dt))return;
  if(b.owner){b.spin=0;const o=b.owner,sp=Math.hypot(o.vx,o.vy),m3=o.m3,syn=m3&&m3.hm&&m3.lph!=null&&HM.cyc&&sp>.6&&!o.locked&&!o.hand&&!G.drOff;const dr0=o.dr||0;if(syn){let f=m3.lph+HMDRP;o.dr=Math.floor(dr0)+(f-Math.floor(f));if(o.dr<dr0-.5)o.dr+=1}else o.dr=dr0+dt*(sp>.6?1.3+sp*.13:0);const tch=Math.floor(o.dr)>Math.floor(dr0)&&sp>.6;
    if(syn&&!G.bfOff){b.lk=o;dribFree(o,b,dt,sp,tch,m3)}
    else if(!G.bfOff&&!o.locked&&!o.hand&&!isCtrl(o)&&G.time-(b.pT??-9)<.45&&Math.hypot(b.x-o.x,b.y-o.y)>.5&&-((b.x-o.x)*b.vx+(b.y-o.y)*b.vy)/Math.hypot(b.x-o.x,b.y-o.y)>1){const f=Math.exp(-KF*dt);b.vx*=f;b.vy*=f;b.x+=b.vx*dt;b.y+=b.vy*dt}
    else{if(ADBG.on&&tch)ADBG.tev.push({p:o,t:G.time});b.dtO=null;const ph=o.dr%1,off=o.locked||o.hand?.55:.5+(sp>.6?(1-ph)*Math.min(.75,sp*.1):.05),tx=o.x+o.fx*off,ty=o.y+o.fy*off,k=Math.min(1,dt*16);b.lk=o;let mx=(tx-b.x)*k,my=(ty-b.y)*k;{const ml=Math.hypot(mx,my),cap=(3.5+Math.hypot(o.vx,o.vy))*dt;if(ml>cap&&G.time-(b.pT??-9)<.8){mx*=cap/ml;my*=cap/ml}}b.x+=mx;b.y+=my;b.vx=o.vx;b.vy=o.vy}
    if(b.owner){if(o.locked&&G.spType==='throw'&&G.phase==='play'&&o.role!=='GK'){b.z=2.2;b.x=o.x-o.fx*.1;b.y=o.y-o.fy*.1}else b.z=b.z>0?Math.max(0,b.z-dt*6):0;b.vz=0}}
  else{b.lk=null;ballStep(b,dt);if(Math.hypot(b.vx,b.vy)<9)b.shot=false}
  if(!live){if(G.phase==='goal'&&(b.x<0||b.x>PW)){if(b.x<-1.9||b.x>PW+1.9){if(Math.abs(b.vx)>2&&G.net&&G.time<G.net.t+.05){G.net.t=G.time;G.net.y=b.y;G.net.z=b.z}b.x=clamp(b.x,-1.9,PW+1.9);b.vx=0}b.y=clamp(b.y,GY0+.3,GY1-.3);b.vy*=.9;if(b.z>2.2){b.z=2.2;b.vz=Math.min(b.vz,0)}}return}
  if(!b.owner){
    const sp=Math.hypot(b.vx,b.vy);
    for(const tm of G.teams){const gk=tm.gk,bA=tm.dir>0?b.x:PW-b.x;
      if((G.koPass&&tm!==G.koPass)||gk.stun>0||(b.kicker===gk&&G.time-b.kt<.3)||bA>16.5||Math.abs(b.y-34)>20.2||b.z>2.6)continue;
      if(dist(gk,b)<1.5+(tm.T.s[4]-75)*.02+(gk.dive>0?.9:0)&&gkReach(gk,b,tm)){
        if(b.kicker&&b.kicker.team===tm&&b.kicker!==gk&&!b.shot&&b.touch&&b.touch.team===tm){b.bp=true;continue}
        if(sp<13){if(G.time-G.lastShot<2)hooks.com('catch',{tm});possess(gk);gk.hand=true;gk.locked=false;return}
        if(b.roll!==b.kt){b.roll=b.kt;const lat=Math.abs(b.y-gk.y),K=G.shotK&&G.time-G.shotK.t<2.5?G.shotK.k:'',rb=G.time-(tm.svT||-9)<4;
          let ps=.68+(tm.T.s[4]-75)*.022-(sp-20)*.022-Math.max(0,lat-.6)*.08-(b.z>1.75?.1:0)+(b.z<.5&&lat<1?.16:0)+({place:-.05,low:-.04,chip:-.22,head:.03,volley:-.03,rebound:-.1,one:-.06,long:.08}[K]||0)+(rb?.2:0);// gardien de l'IA. Contre un joueur, l'écart et le plafond fixent la part des tirs cadrés, seul face à lui, qui font but : environ 60 % en Facile, 40 % en Normal, 15 % en Difficile (test_arrets.mjs)
          const hm=!tm.human&&other(tm).human;if(!tm.human)ps+=(hm?[-.46,-.22,.12]:[-.07,0,.08])[G.diff];
          if(rnd()<clamp(ps,hm?.04:.12,hm?[.5,.78,.95][G.diff]:.92)){hooks.com('save',{tm});hooks.ooh();hooks.crowdMood(other(tm),2);G.ex=Math.max(G.ex,.8);hooks.flashes(15);G.lastSave=G.time;tm.svT=G.time;gk.sv=(gk.sv||0)+1;
            if(!rb&&b.z<1.6&&lat<.75&&sp>26&&gk.dive<=0&&rnd()<.15){gk.anim={n:'gkbody',t:G.time};Object.assign(b,{sv:1,vx:-b.vx*(.02+rnd()*.04),vy:(Math.sign(b.y-34)||1)*(8+rnd()*4),vz:.5+rnd(),z:.3,kicker:gk,kt:G.time-.1,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:rnd()<.5?'Arrêt de la poitrine':'Repoussé devant lui',t:G.time};hooks.sfxKick(.5);return}
            if(b.z<1.6&&lat<(rb?1.3:.9)&&rnd()<(rb?.97:.88)){gk.anim={n:'gkcatch',t:G.time};possess(gk);gk.hand=true;hooks.com('catch',{tm});return}
            if(b.z<.5&&lat>=.9&&lat<1.7&&gk.dive<=0&&rnd()<(rb?.25:.6)){const ft=rnd()<.06;gk.anim=ft?{n:'gkblock',t:G.time,left:-Math.sign(b.y-gk.y)*gk.fx>0}:{n:'gkscoop',t:G.time,z:0};const sd2=Math.sign(b.y-34)||1;Object.assign(b,{sv:1,vx:-b.vx*(.02+rnd()*.05),vy:sd2*(9+rnd()*5),vz:.4+rnd()*1.2,z:.1,kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:ft?'Parade du pied':'Repoussé de la main',t:G.time};hooks.sfxKick(.55);return}
            if(b.z<.5&&lat>1.7&&rnd()<(rb?.8:.55)){const sd3=Math.sign(b.y-34)||1;Object.assign(b,{sv:1,vx:b.vx*(.05+rnd()*.04),vy:sd3*(7+rnd()*3),vz:.3+rnd()*.6,z:.1,kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:'Détourné en corner',t:G.time};hooks.sfxKick(.5);return}
            if(sp<25&&lat<(rb?1.9:1.5)&&b.z<2.4&&(gk.dive<=0||lat<(rb?1.3:.7))&&rnd()<.72+(rb?.2:0)+(tm.T.s[4]-75)*.02){gk.anim={n:'gkcatch',t:G.time};if(b.z>1.55&&gk.dive<=0){gk.jmp=G.time;G.skTxt={p:gk,txt:'Capté en l\'air',t:G.time}}possess(gk);gk.hand=true;return}
            const sd=Math.sign(b.y-34)||(rnd()<.5?-1:1),tip=b.z>1.6&&rnd()<.5||rnd()<.18;if(gk.dive<=0){if(lat>1.1)gk.anim={n:'gkblock',t:G.time,left:-Math.sign(b.y-gk.y)*gk.fx>0};else{gk.anim={n:'gkcatch',t:G.time};if(b.z>1.4)gk.jmp=G.time}}
            if(b.z>1.9&&rnd()<.6){Object.assign(b,{sv:1,vx:b.vx*.25,vy:b.vy*.3+sd*rnd()*2,vz:4+rnd()*2,z:Math.max(b.z,2),kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});G.skTxt={p:gk,txt:'Claquée au-dessus !',t:G.time};hooks.sfxKick(.45);return}
            if(tip)Object.assign(b,{sv:1,vx:b.vx*.12,vy:sd*(4+rnd()*4),vz:3+rnd()*2,z:Math.max(b.z,.3),kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});
            else Object.assign(b,{sv:1,vx:-b.vx*(rb?0:.02+rnd()*.06),vy:sd*((rb?12:9)+rnd()*6)+b.vy*.15,vz:1.5+rnd()*2.5,z:.2,kicker:gk,kt:G.time,lastTeam:tm,touch:gk,shot:false});hooks.sfxKick(.6);return}
          if(lat<.45&&b.z<.3&&rnd()<.25){G.skTxt={p:gk,txt:'Entre les jambes !',t:G.time}}else if(lat<2.6&&rnd()<.4){b.vx*=.82;b.vy=b.vy*.6+(rnd()-.5)*2;b.vz=Math.max(b.vz,.6+rnd());b.touch=gk;b.lastTeam=tm;b.sv=1;G.skTxt={p:gk,txt:'Effleuré par le gardien',t:G.time};hooks.sfxKick(.3)}if(gk.dive<=0&&lat<3.5)gk.anim={n:'gkmiss',t:G.time};gk.stun=.6}}}
    let best=null,bd=.95;const lt=b.sv&&b.kicker?b.kicker.team:b.lastTeam; // tir effleuré : pour les joueurs, le ballon reste celui du tireur (contacts et hors-jeu inchangés)
    {const pr=hooks.protGK();if(pr)return}
    for(const tm of G.teams)for(const p of tm.pl){if(p.role==='GK'&&!gkReach(p,b,tm))continue;const jh=p.jmp&&G.time>=p.jmp&&G.time-p.jmp<.7?.45*Math.sin((G.time-p.jmp)/.7*Math.PI):0;if(jh>.12&&b.z<jh-.05&&b.z<.4)continue;if(jh>.08&&b.z<1.3+jh+.5&&b.z>.4&&p.team!==lt&&dist(p,b)<.8&&sp>8&&b.roll3!==b.kt&&(b.roll3=b.kt,rnd()<.5)){Object.assign(b,{vx:-b.vx*.2+(rnd()-.5)*5,vy:-b.vy*.2+(rnd()-.5)*5,vz:1.5+rnd()*2.5,kicker:p,kt:G.time,touch:p,lastTeam:p.team,shot:false,target:null,offs:null});G.skTxt={p,txt:'Contré par le mur !',t:G.time};hooks.sfxKick(.4);return}if((G.koPass&&tm!==G.koPass)||p.stun>0||p.slide>0||b.z>(p.team===lt&&p.role!=='GK'&&Math.abs((p.team.dir>0?PW:0)-p.x)<17&&Math.abs(p.y-34)<20?2.5:b.target===p?1.8:1.3)||(p===b.kicker&&G.time-b.kt<.3)||(p!==b.target&&b.kicker===tm.gk&&G.time-tm.gkDg<.6)/* coéquipier collé au gardien qui dégage (gkDegage) : il laisse partir le ballon */||(b.ctlP&&b.ctlKt===b.kt&&G.time-b.kt<1.2&&(p.team===b.ctlP.team?(p!==b.ctlP||b.z>.9||b.vz>0||G.time-b.kt<.18):b.z>.9)))continue;if(b.kicker&&p.team!==b.kicker.team&&G.time-b.kt<.4&&sp>5&&b.z<1){const ah=((p.x-b.x)*b.vx+(p.y-b.y)*b.vy)/sp,la=Math.abs((p.x-b.x)*b.vy-(p.y-b.y)*b.vx)/sp;if(ah<0||la>.6)continue}const d=dist(p,b)-(b.target===p?(p.team.human?.2+.25*(cfg.assist??1):.2):isCtrl(p)&&sp<7&&b.z<.6?.3:0);if(d<bd){bd=d;best=p}}
    if(best&&b.target!==best&&best.role!=='GK'&&b.roll2!==b.kt&&sp>8){b.roll2=b.kt;const inc=-(b.vx*best.fx+b.vy*best.fy)/(sp||1);const mate=b.kicker&&b.kicker.team===best.team;let pd=clamp((sp-10)/18,0,.42)+(inc<.2?.1:0)+(bd>.7?.1:0);if(mate)pd=sp>12?pd*.15:0;
      if(rnd()<pd){const k=.25+rnd()*.3;Object.assign(b,{vx:-b.vx*k*.4+best.fx*sp*k*.5+(rnd()-.5)*4,vy:-b.vy*k*.4+best.fy*sp*k*.5+(rnd()-.5)*4,vz:rnd()<.35?1+rnd()*2:0,kicker:best,kt:G.time,touch:best,lastTeam:best.team,shot:false,target:null});if(best.team!==b.lastTeam)b.offs=null;
        best.anim={n:'receive',t:G.time};G.skTxt={p:best,txt:mate?'Contrôle manqué':G.time-b.kt<.3?'Passe contrée':'Contré !',t:G.time};hooks.sfxKick(.35);best=null}}
    if(best){if(sp>20&&b.target!==best&&rnd()<.45){if(best.team!==lt)b.offs=null;Object.assign(b,{vx:-b.vx*.25+(rnd()-.5)*6,vy:-b.vy*.25+(rnd()-.5)*6,kicker:best,kt:G.time,touch:best,lastTeam:best.team,shot:false});hooks.sfxKick(.4)}else possess(best)}
  }
  if(b.owner&&b.owner.locked)return;
  // limites : le ballon sort quand il a franchi la ligne en entier. gl garde l'endroit où son centre a passé la ligne de but
  // (poteau, but ou sortie se jugent là), repris si le ballon est rejoué sur la ligne et oublié s'il revient en jeu
  if(b.x<0||b.x>PW){
    const left=b.x<0;
    if(!b.gl||b.gl.kt!==b.kt||b.owner){b.gl={y:b.y,z:b.z,kt:b.kt};
      if(b.z<2.44&&(left?b.vx<0:b.vx>0)&&(Math.abs(b.y-GY0)<.22||Math.abs(b.y-GY1)<.22)){b.gl=null;b.owner=null;b.x=left?.05:PW-.05;b.vx*=-.55;b.vy+=(rnd()-.5)*3;hooks.sfxPost();G.net={s:left?1:-1,t:G.time+.04,y:clamp(b.y,GY0+.3,GY1-.3),z:b.z,a:.45};hooks.ooh();hooks.crowdMood(G.ball.lastTeam||G.A,2);G.ex=Math.max(G.ex,.8);hooks.com('post');return}}
  }else b.gl=null;
  const ox=b.x<-BRAD||b.x>PW+BRAD,oy=b.y<-BRAD||b.y>PH+BRAD;if(!ox&&!oy)return;
  // les deux lignes franchies pendant le même pas : la première sur le trajet du pas compte (part du pas parcourue au franchissement ; égalité : ligne de but)
  const part=(a,c,L)=>{const l=c<0?-BRAD:L+BRAD;return(c<0?a<=l:a>=l)?0:(l-a)/(c-a)};
  if(ox&&!(oy&&part(y0,b.y,PH)<part(x0,b.x,PW)-1e-9)){
    const left=b.x<0,def=G.teams.find(t=>(t.dir>0)===left),att=other(def),{y,z}=b.gl;b.gl=null;
    if(y>GY0&&y<GY1&&z<2.44){b.owner=null;const bs=Math.hypot(b.vx,b.vy,b.vz||0);G.net={s:left?1:-1,t:G.time+1.9/Math.max(Math.abs(b.vx),3),y:b.y,z:b.z,a:clamp(bs/17,.55,1.35)};hooks.goal(att);return}
    b.owner=null;b.vx=b.vy=0;
    G.hiMiss=z>=2.44&&y>GY0-1.5&&y<GY1+1.5;if(b.lastTeam===def)hooks.dead('corner',att,left?.5:PW-.5,b.y<34?.5:PH-.5);else hooks.dead('gk',def,0,0);
  }else{b.gl=null;b.owner=null;const tm=other(b.lastTeam),x=clamp(b.x,1,PW-1),y=b.y<0?0:PH;b.vx=b.vy=0;hooks.dead('throw',tm,x,y)}
}

export { gkReach, gkEcart, gkSaut, BDBG, kick, powPass, passTo, fkPw, fkSim, shoot, predict, intercept, possess, KWN, kickHold, kickRel, ballStep, DRN, DRLOSS, DRLEAD, DRV, DRS, KST, dribFree, ballPhys };
