/* IK analytique des jambes (verrouillage du pied d'appui) et ancrage des orteils au sol. */
import { hooks } from '../core/state.js';
import { clamp } from '../core/utils.js';
import { G } from '../core/state.js';

/* verrouillage des pieds par IK (deux os : cuisse, jambe) : quand un pied se pose, sa position au sol est retenue ; tant qu'il reste
   posé, la jambe est pliée ou tendue pour que le pied reste à cet endroit, tant que l'écart avec l'animation reste sous HMIKR.
   Au-delà, ou quand le pied se lève, l'écart est relâché en douceur (0,06 s), le pied en l'air ne se voit pas glisser.
   L'orientation du pied reste celle de l'animation. */
let HMIK=1,HMIKR=.26,HMIKR1=.4;const IKV={};
function ikInit(){const T=THREE;for(const k of['h','k','a','t','u','v','w','n'])IKV[k]=new T.Vector3();for(const k of['q','q1','pq','fq'])IKV[k]=new T.Quaternion()}
function ikRot(b,q){/* applique la rotation monde q à l'os b */const V=IKV;b.parent.getWorldQuaternion(V.pq);b.getWorldQuaternion(V.q1);V.q1.premultiply(q);b.quaternion.copy(V.pq.invert().multiply(V.q1))}
function ikLeg(up,lo,ft,ox,oz,oy=0){const V=IKV;if(!V.h)ikInit();const H=up.getWorldPosition(V.h),Kn=lo.getWorldPosition(V.k),A=ft.getWorldPosition(V.a);ft.getWorldQuaternion(V.fq);
  const T=V.t.set(A.x+ox,A.y+oy,A.z+oz),a=H.distanceTo(Kn),b=Kn.distanceTo(A),d0=H.distanceTo(A),c=clamp(H.distanceTo(T),Math.abs(a-b)+.01,a+b-.005);
  // 1) angle du genou pour que la distance hanche-cheville vaille c
  const th0=Math.acos(clamp((a*a+b*b-d0*d0)/(2*a*b),-1,1)),th=Math.acos(clamp((a*a+b*b-c*c)/(2*a*b),-1,1));
  V.u.subVectors(H,Kn);V.v.subVectors(A,Kn);V.n.crossVectors(V.u,V.v);if(V.n.lengthSq()<1e-8)return;V.n.normalize();
  if(Math.abs(th-th0)>1e-4){V.q.setFromAxisAngle(V.n,th-th0);ikRot(lo,V.q)}
  // 2) toute la jambe pivote à la hanche pour viser la cible
  lo.updateMatrixWorld(true);ft.getWorldPosition(V.a);V.u.subVectors(V.a,H).normalize();V.v.subVectors(T,H).normalize();V.q.setFromUnitVectors(V.u,V.v);ikRot(up,V.q);
  // 3) le pied garde son orientation animée
  up.updateMatrixWorld(true);lo.getWorldQuaternion(V.q1);ft.quaternion.copy(V.q1.invert().multiply(V.fq));ft.updateMatrixWorld(true)}
/* pied qui arme une frappe (élan en cours, G.kq) : jamais un pied d'appui, sinon l'IK le retient au sol et il arrive en retard au ballon */
function piedArme(p){const K=G.kq;return K&&K.p===p&&K.f?(K.f==='L'?'Left':'Right'):null}
function hmIK(p,m,dt){if(!HMIK||!m.hm||!(dt>0)||!m.B||!m.B.LeftUpLeg)return;const g=m.g.position;
  const S=m.ik||(m.ik=[{s:'Left',lk:false,x:0,z:0,ox:0,oz:0,mn:9},{s:'Right',lk:false,x:0,z:0,ox:0,oz:0,mn:9}]);
  const off=p.dive>0||g.y>.01||p.slide||G.phase==='replay'||m.one&&m.one.n==='celA';if(!IKV.h)ikInit();
  // joueurs loin de la caméra : pas d'IK (économie de calcul, le glissement ne s'y voit pas)
  if(hooks.R3.tgt&&Math.abs(p.x-52.5-hooks.R3.tgt.x)>34&&G.phase!=='test'){for(const L of S){L.lk=false;L.ox=L.oz=0}return}
  const ks=piedArme(p),vp=Math.hypot(p.vx,p.vy);
  for(const L of S){const B=m.B,toe=B[L.s+'ToeBase'];if(!toe)continue;const P=toe.getWorldPosition(IKV.w);L.mn=Math.min(L.mn+dt*.05,P.y);
    // posé = orteil au plus bas ET quasi immobile dans l'animation (le pied qui frappe rase le sol mais va vite : jamais verrouillé)
    const av=L.px==null?0:Math.hypot(P.x-L.px,P.z-L.pz)/dt;L.px=P.x;L.pz=P.z;const pl=!off&&P.y<L.mn+.025&&L.s!==ks;
    if(pl&&!L.lk&&av<2.5){L.lk=true;L.x=P.x+L.ox;L.z=P.z+L.oz}else if(!pl)L.lk=false;
    if(L.lk){const ox=L.x-P.x,oz=L.z-P.z;const R=m.one?HMIKR1:HMIKR;if(ox*ox+oz*oz>R*R)L.lk=false;else{L.ox=ox;L.oz=oz}}
    // pied qui avance (plus vite que le corps) : il passe à 6 cm du sol, sinon certains clips le font racler le gazon comme un pied d'appui qui glisse
    const up=!off&&!m.one&&!L.lk&&L.s!==ks&&vp>.3&&vp<5.5&&av>1.4*vp?Math.max(0,.06-(P.y-L.mn)):0;L.oy=(L.oy||0)+(up-(L.oy||0))*(1-Math.exp(-dt/.012));
    if(!L.lk){const k=Math.exp(-dt/.06);L.ox*=k;L.oz*=k}
    if(Math.abs(L.ox)+Math.abs(L.oz)+L.oy>.002)ikLeg(B[L.s+'UpLeg'],B[L.s+'Leg'],B[L.s+'Foot'],L.ox,L.oz,L.oy)}}
/* bras du gardien en plongeon : les mains vont au point d'interception prévu (b : position et délai, fixés par gkPlonge), dans la limite
   du bras tendu, puis reviennent au clip en 0,2 s. Affichage seulement : la physique utilise la même portée (gkEcart). */
function gkBras(p,m,dt){const o=m.one,b=o&&o.b;if(!b||!(dt>0)||!m.B.LeftForeArm)return;const s=G.time-o.t0,k=s<b.t?s/b.t:1-(s-b.t-.08)/.2,w=clamp(k,0,1)*clamp(k,0,1)*(3-2*clamp(k,0,1));if(w<=.01)return;if(!IKV.h)ikInit();const V=IKV;m.g.updateMatrixWorld(true);
  const sh=['Left','Right'].map(n=>m.B[n+'Arm'].getWorldPosition(new THREE.Vector3())),T=new THREE.Vector3(b.x-52.5,b.z,b.y-34),D=sh.map(h=>h.distanceTo(T)),nr=D[0]<D[1]?0:1,ux=sh[1].x-sh[0].x,uz=sh[1].z-sh[0].z,un=Math.hypot(ux,uz)||1;
  for(const i of[0,1]){if(i!==nr&&D[i]>.95)continue;const n=i?'Right':'Left',up=m.B[n+'Arm'],lo=m.B[n+'ForeArm'],ha=m.B[n+'Hand'],q0=up.quaternion.clone(),q1=lo.quaternion.clone();
    // poignets de part et d'autre du ballon, 9 cm en deçà (la paume touche le ballon)
    const e=i?.07:-.07,A=ha.getWorldPosition(new THREE.Vector3()),C=T.clone();C.x+=ux/un*e;C.z+=uz/un*e;C.addScaledVector(V.u.subVectors(C,sh[i]).normalize(),-.16);
    ikLeg(up,lo,ha,C.x-A.x,C.z-A.z,C.y-A.y);const r0=up.quaternion.clone(),r1=lo.quaternion.clone();up.quaternion.copy(q0).slerp(r0,w);lo.quaternion.copy(q1).slerp(r1,w);up.updateMatrixWorld(true)}}
/* ancrage du pied d'appui : quand un pied est posé, le corps entier est décalé (quelques cm, borné) pour que ce pied reste fixe au sol
   pendant les virages, les gestes ponctuels joués sur place et les images où l'animation est mise à jour à mi-cadence. Le décalage
   revient vers la position de jeu surtout pendant les phases de vol (aucun pied posé), là où il ne se voit pas.
   Actif aussi pendant la célébration (sauf la glissade à genoux, qui doit glisser). */
let HMANC=1,HMANCMAX=.18;const HAV={a:null,b:null};
function hmAnchor(p,m,dt){if(!HMANC||!m.hm||!(dt>0)||!m.B||!m.B.LeftToeBase)return;const F=m.fo||(m.fo={x:0,z:0,f:-1,lx:0,lz:0,m0:9,m1:9}),g=m.g.position;
  if(p.dive>0||g.y>.01||p.slide||G.phase==='replay'||m.one&&m.one.n==='celA'){F.x=F.z=0;F.f=-1;return}
  if(!HAV.a){HAV.a=new THREE.Vector3();HAV.b=new THREE.Vector3()}
  const k=Math.exp(-dt/(F.f>=0?.5:.09));F.x*=k;F.z*=k;const bx=g.x,bz=g.z;g.x=bx+F.x;g.z=bz+F.z;
  const L=m.B.LeftToeBase.getWorldPosition(HAV.a),R=m.B.RightToeBase.getWorldPosition(HAV.b);F.m0=Math.min(F.m0+dt*.05,L.y);F.m1=Math.min(F.m1+dt*.05,R.y);
  const ks=piedArme(p),pl=L.y<F.m0+.025&&ks!=='Left',pr=R.y<F.m1+.025&&ks!=='Right';let f=F.f===0&&pl?0:F.f===1&&pr?1:pl&&pr?(L.y<=R.y?0:1):pl?0:pr?1:-1;const T=f===0?L:f===1?R:null;
  if(T&&f===F.f){const dx=F.lx-T.x,dz=F.lz-T.z;if(dx*dx+dz*dz<.09){F.x+=dx;F.z+=dz}}
  const mxo=G.ball.owner===p?.05:HMANCMAX,d=Math.hypot(F.x,F.z);if(d>mxo){F.x*=mxo/d;F.z*=mxo/d}
  if(T){T.x+=bx+F.x-g.x;T.z+=bz+F.z-g.z;F.lx=T.x;F.lz=T.z}g.x=bx+F.x;g.z=bz+F.z;F.f=f}

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setHMIK(v){ HMIK = v; return v; }
export function setHMANC(v){ HMANC = v; return v; }

export { HMIK, HMIKR, HMIKR1, IKV, ikInit, ikRot, ikLeg, gkBras, hmIK, HMANC, HMANCMAX, HAV, hmAnchor };
