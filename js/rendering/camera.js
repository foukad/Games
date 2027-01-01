/* Caméras des ralentis et du mode arbitre (la caméra de match est dans scene.js, R3). */
import { hooks, provideHooks } from '../core/state.js';
import { PH } from '../config/constants.js';
import { G } from '../core/state.js';

/* tmpV n'était déclaré que dans initR3 : refCam (caméra du mode arbitre) levait une ReferenceError */ const tmpV=typeof THREE!=='undefined'?new THREE.Vector3():null;function refCam(cam,dt){const R=G.ref,q=R.q,b=G.ball;if(!q&&(G.phase==='goal'||G.phase==='sub'||G.phase==='walk'))return;
  const W=(x,y,h)=>tmpV.set(x-52.5,h,y-34);let pos=null,look=null;
  if(q&&q.cam==='top'){pos=[b.x,b.y+7,32];look=[b.x,b.y,0]}
  else if(q&&q.cam==='line'&&q.line!=null){const pp=q.hl?hooks.refPosAt(q.hl,q.lineT):{y:34},cy=Math.max(-6,pp.y-16);pos=[q.line,cy,R.role==='var'?7:3.2];look=[q.line,pp.y+4,0]}
  else if(R.role==='main'&&R.pov){const r=hooks.R3.refs&&hooks.R3.refs[0];if(r){const dx=b.x-r.x,dy=b.y-r.y,d=Math.hypot(dx,dy)||1;pos=[r.x-dx/d*2.6,r.y-dy/d*2.6,2.1];look=[b.x,b.y,.5]}}
  else if(R.role==='line'&&R.pov){const nr=b.x<52.5,r=hooks.R3.refs&&hooks.R3.refs[nr?2:1];if(r){pos=[r.x,nr?PH+3.4:-3.4,1.9];look=[r.x*.5+b.x*.5,b.y*.75+34*.25,.4]}}
  if(!pos){R.cp=null;return}
  const P=new THREE.Vector3(pos[0]-52.5,pos[2],pos[1]-34),L=new THREE.Vector3(look[0]-52.5,look[2],look[1]-34);
  if(!R.cp||q&&q.snapC!==q.cam){R.cp=P.clone();R.cl=L.clone();if(q)q.snapC=q.cam}else{const k=Math.min(1,dt*(q?6:3.5));R.cp.lerp(P,k);R.cl.lerp(L,k)}
  cam.position.copy(R.cp);cam.lookAt(R.cl)}
/* TV2 : angles de ralenti. 'low' = caméra basse (1 m) dans le dos / côté du buteur, qui reste où elle était au moment
   de la frappe et suit le ballon qui part ; 'post' = caméra poteau, juste derrière la ligne de but, à l'extérieur du montant
   du côté où entre le ballon (2,4 m à l'extérieur du montant, 0,95 m de haut), cadrée sur la bouche du but et le filet. Coupure franche à chaque segment (S.cp remis à null). */
function rpCamTV(cam,dt,S,b,g,sg){let P,L;const V=(x,y,h)=>new THREE.Vector3(x-52.5,h,y-34);
  if(g.cam==='low'){const p=S.sh&&S.sh.x!=null?S.sh:b,gdx=S.gx-p.x,gdy=34-p.y,d=Math.hypot(gdx,gdy)||1,ux=gdx/d,uy=gdy/d,side=p.y<34?-1:1;
    if(S.cur<S.kt||!S.kp){if(S.cur<S.kt+.02)S.kp=[p.x-ux*4.2-uy*side*1.8,p.y-uy*4.2+ux*side*1.8]}
    P=V(S.kp?S.kp[0]:p.x-ux*4.2,S.kp?S.kp[1]:p.y-uy*4.2,1.05);
    L=S.cur<S.kt?V(p.x*.55+b.x*.45+ux*1.5,p.y*.55+b.y*.45+uy*1.5,.75):V(b.x,b.y,Math.max(.4,b.z*.8))}
  else{const sd=S.gy<34?-1:1,py=34+sd*(3.66+2.4);P=V(S.gx+sg*.35,py,.95);L=V(S.gx+sg*.5+(b.x-S.gx)*.3,b.y*.5+34*.5,Math.max(.8,b.z*.85))}
  if(!S.cp){S.cp=P.clone();S.cl=L.clone()}else{S.cp.lerp(P,Math.min(1,dt*(g.cam==='post'?1.5:3)));S.cl.lerp(L,Math.min(1,dt*(g.cam==='post'?5:6)))}
  cam.position.copy(S.cp);cam.lookAt(S.cl)}
function rpCam(cam,dt){const S=G.rpS,b=G.ball,g=S.segs[S.k],sg=S.gx>52.5?1:-1;let P,L;
  if(g.cam==='low'||g.cam==='post'){rpCamTV(cam,dt,S,b,g,sg);return}
  if(g.cam==='goal'){P=[S.gx+sg*7,34+(b.y-34)*.35,3.4];L=[b.x,b.y,.9]}
  else{const vx=b.x-(S.lx??b.x),vy=b.y-(S.ly??b.y);S.lx=b.x;S.ly=b.y;P=[b.x-sg*6.5,b.y+(b.y<34?-7:7),3.2];L=[b.x+sg*2,b.y,.8]}
  const Pv=new THREE.Vector3(P[0]-52.5,P[2],P[1]-34),Lv=new THREE.Vector3(L[0]-52.5,L[2],L[1]-34);
  if(!S.cp){S.cp=Pv.clone();S.cl=Lv.clone()}else{const k=Math.min(1,dt*(g.cam==='goal'?2.5:4));S.cp.lerp(Pv,k);S.cl.lerp(Lv,k)}
  cam.position.copy(S.cp);cam.lookAt(S.cl)}


/* ---------- TV1 : caméra broadcast (ressort amorti, anticipation, zoom dynamique, secousses) ----------
   Le cadrage par phase de jeu (célébration, corner, touche...) reste dans scene.js (R3.render) ; ce module fournit
   la visée en jeu courant, le zoom, le ressort et les secousses. Unités : mètres du terrain (x 0..105, y 0..68). */
const BC={kt:null},SEEN=new WeakSet();
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ressort critique exact (solution analytique) : même trajectoire quel que soit le framerate. Renvoie [position, vitesse]. */
function spring(x0,v0,target,w,dt){const x=x0-target,e=Math.exp(-w*dt),q=(v0+w*x)*dt;return[target+(x+q)*e,(v0-w*q)*e]}
/* tgt : point visé (Vector3, plan x/z) ; cs : vitesses du ressort {vx,vz} ; w : raideur (rad/s) */
function bcastSpring(tgt,cs,tx,tz,w,dt){let r=spring(tgt.x,cs.vx,tx,w,dt);tgt.x=r[0];cs.vx=r[1];r=spring(tgt.z,cs.vz,tz,w,dt);tgt.z=r[0];cs.vz=r[1]}

/* anticipation : le point visé part devant le ballon (vitesse du ballon, ou course + orientation du porteur) */
function bcastAim(b){const o=b.owner;let lx,lz;
  if(o){lx=o.vx*.55+(o.fx||0)*1.6;lz=o.vy*.35+(o.fy||0)*.9}
  else{const lead=b.z>1.5?.5:.38;lx=b.vx*lead;lz=b.vy*lead*.7}
  const l=Math.hypot(lx,lz),mx=9;if(l>mx){lx*=mx/l;lz*=mx/l}
  return[clamp(b.x+lx-52.5,-50,50),clamp(b.y+lz-34,-33,35)]}

/* zoom (1 = plan large habituel ; plus grand = recul) : recul sur passe longue / dégagement pour voir le receveur,
   resserrement progressif dans le dernier tiers offensif de l'équipe qui a le ballon */
function bcastZoom(b){const bs=Math.hypot(b.vx,b.vy),tm=b.owner?b.owner.team:b.lastTeam;let z=.88;
  if(!b.owner&&b.kt!=null&&G.time-b.kt<1.8&&bs>15&&(b.z>1.2||bs>21))z+=.2*clamp((bs-15)/10,0,1);
  if(tm){const gx=tm.dir>0?105:0,dg=Math.abs(b.x-gx);if(dg<35)z-=.09*clamp((35-dg)/20,0,1)}
  return z}
/* lissage du zoom : on recule vite (on ne doit pas rater le receveur), on resserre lentement */
function bcastZoomStep(cur,zt,dt,fast){if(cur==null)return zt;const r=zt>cur?(fast?1.6:1.9):(fast?1.6:.75);return cur+(zt-cur)*(1-Math.exp(-r*dt))}

/* place la caméra de match pour un point visé (tx, tz) et un zoom zm ; near : vue proche, dm : recul des écrans étroits, zb : recul des touches */
function bcastPose(cam,tx,tz,zm,dm,near,zb){const dh=dm>1.05?dm*1.4:dm;
  if(near){cam.position.set(tx*.92,10.5*dh*(.35+.65*zm),tz*(.5+.4*(1-zm))+29*dm*zm+zb);cam.lookAt(tx,.8,tz-(tz<-20?3:1))}
  else{const k=.5+.5*zm;cam.position.set(tx*.9,14.5*dh*k,tz*.45+42*dm*k);cam.lookAt(tx,.8,tz-(tz<-20?4:1.5))}}

/* corner : cadre le plus serré qui contient le tireur, le ballon et la zone de réception (de la ligne de but à 12 m, 7 m de part et d'autre de l'axe).
   Au tactile, le tireur reste près du milieu, hors des boutons posés dans le coin de l'écran. Rend [tx, tz, zoom]. Calculé une fois par corner et par format d'écran, sur une caméra à part. */
const CCAD=typeof THREE!=='undefined'?{cam:new THREE.PerspectiveCamera(),v:new THREE.Vector3(),s:null,k:'',r:null}:null;
function cornerCadre(S,fov,aspect,dm,near){const k=[fov,aspect,dm,near].join();if(CCAD.s===S&&CCAD.k===k)return CCAD.r;
  const{cam,v}=CCAD,sg=S.x>52.5?1:-1,sy=S.y>34?1:-1,gx=sg*52.5,bz=S.y-34;cam.fov=fov;cam.aspect=aspect;cam.updateProjectionMatrix();
  const P=[];for(const h of[0,1.9])P.push([gx+sg*.7,h,bz+sy*.7],[gx,h,-7],[gx,h,7],[gx-sg*12,h,-7],[gx-sg*12,h,7]);
  const ecart=(tx,tz,z)=>{bcastPose(cam,tx,tz,z,dm,near,0);cam.updateMatrixWorld();let m=0;for(const[i,p]of P.entries()){v.set(p[0],p[1],p[2]).applyMatrix4(cam.matrixWorldInverse);if(v.z>-1)return 9;v.applyMatrix4(cam.projectionMatrix);m=Math.max(m,Math.abs(v.x)/(hooks.TOUCH&&i%5===0?.45:.9),v.y>0?v.y/.8:-v.y/.86)}return m};
  let r=null,best=9;for(let z=.88;z<2.01&&best>1;z+=.06)for(let tx=34;tx<=52;tx+=2)for(let tz=-34;tz<=34;tz+=2){const e=ecart(sg*tx,tz,z);if(e<best){best=e;r=[sg*tx,tz,z]}}
  CCAD.s=S;CCAD.k=k;return CCAD.r=r}

/* ---------- secousses ---------- */
const SH={a:0,d:1,t:1,ph:[0,0,0,0]},SV=typeof THREE!=='undefined'?{p:new THREE.Vector3(),q:new THREE.Quaternion(),on:false}:null;
function triggerCameraShake(intensity,duration){const I=clamp(+intensity||0,0,1),d=Math.max(.05,+duration||.3);
  const left=SH.t<SH.d?SH.a*(1-SH.t/SH.d)**2:0;if(I>=left){SH.a=I;SH.d=d;SH.t=0;SH.ph=[Math.random()*9,Math.random()*9,Math.random()*9,Math.random()*9]}
  try{const P=navigator.getGamepads?navigator.getGamepads():[];for(const g of P){const va=g&&g.vibrationActuator;if(va&&va.playEffect)va.playEffect('dual-rumble',{startDelay:0,duration:Math.round(d*1000),strongMagnitude:I,weakMagnitude:Math.min(1,I*.6)}).catch(()=>{})}}catch(e){}}
/* applique la secousse juste avant le rendu, puis restoreShake la retire (les états des caméras ne sont jamais pollués) */
function applyShake(cam,dt){if(!SV||SH.t>=SH.d)return;SH.t+=dt;const k=Math.max(0,1-SH.t/SH.d),a=SH.a*k*k,t=SH.t*31,f=SH.ph;
  SV.p.copy(cam.position);SV.q.copy(cam.quaternion);SV.on=true;
  cam.position.x+=a*.32*Math.sin(t+f[0]);cam.position.y+=a*.22*Math.sin(t*1.3+f[1]);cam.position.z+=a*.18*Math.sin(t*.9+f[2]);cam.rotateZ(a*.014*Math.sin(t*1.7+f[3]))}
function restoreShake(cam){if(SV&&SV.on){cam.position.copy(SV.p);cam.quaternion.copy(SV.q);SV.on=false}}
/* détection des chocs à l'image (sans toucher physics/ ni ai/) : frappe lourde (nouveau tir rapide), tacle qui fait tomber
   un joueur près du ballon. Le poteau passe par sfxPost (soundEngine). */
function shakeWatch(){const b=G.ball;if(!b)return;
  if(b.kt!==BC.kt){BC.kt=b.kt;if(b.shot&&b.kt!=null&&G.time-b.kt<.15){const I=clamp((Math.hypot(b.vx,b.vy,b.vz||0)-24)/10,0,1);if(I>0)triggerCameraShake(.2+.35*I,.3)}}
  for(const tm of G.teams)for(const p of tm.pl){const a=p.anim;if(!a||SEEN.has(a))continue;SEEN.add(a);
    if(a.n==='fallen'&&G.time-(a.t||0)<.15&&Math.hypot(p.x-b.x,p.y-b.y)<4)triggerCameraShake(.32,.32)}}

provideHooks({ get triggerCameraShake() { return triggerCameraShake; } });

export { tmpV, refCam, rpCam, spring, bcastSpring, bcastAim, bcastZoom, bcastZoomStep, bcastPose, cornerCadre, triggerCameraShake, applyShake, restoreShake, shakeWatch };
