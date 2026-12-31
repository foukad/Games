/* Animation des joueurs : clips Mixamo (Ch38, Y Bot), calibration HM.kc / HM.kf, miroirs hmMirror,
   mélange de locomotion, transitions, debug F8 (ADBG) et API de test window.__anim (ANIM_API). */
import { hooks } from '../core/state.js';
import { clamp, dist, rnd } from '../core/utils.js';
import { E, G, raf, setG } from '../core/state.js';
import { HMANC, HMIK, hmIK, setHMANC, setHMIK } from './ik.js';

/* ---------- joueurs Mixamo (Y Bot) : modèle skinné + animations, recoloré par équipe ---------- */
const MX={ok:false,st:'none'};
function loadMX(){if(MX.st!=='none'||!window.THREE||!THREE.GLTFLoader||!THREE.SkeletonUtils)return;MX.st='loading';
  new Promise(r=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',r):r()).then(()=>{const buf=b64buf('ybot');if(!buf)throw new Error('no model');return buf}).then(buf=>new THREE.GLTFLoader().parse(buf,'',g=>{try{prepMX(g);MX.ok=true;MX.st='ok'}catch(e){MX.err=e.message;MX.st='fail'}},e=>{MX.err=''+(e&&e.message||e);MX.st='fail'})).catch(e=>{MX.err=''+(e&&e.message||e);MX.st='fail'})}
function prepMX(g){const T=THREE,sc=g.scene;sc.updateMatrixWorld(true);const B={};sc.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});
  const wp=n=>B[n].getWorldPosition(new T.Vector3());const head=wp('Head'),top=wp('HeadTop_End'),hips=wp('Hips');MX.H=top.y;
  const seg=(a,b,v)=>{const A=wp(a),Bv=wp(b),d=Bv.clone().sub(A),l=d.lengthSq()||1;return v.clone().sub(A).dot(d)/l};
  let mi=0,backZ=0,frontZ=0;const v=new T.Vector3();
  sc.traverse(o=>{if(!o.isSkinnedMesh)return;o.userData.mi=mi;const ge=o.geometry,P=ge.attributes.position,SI=ge.attributes.skinIndex,SW=ge.attributes.skinWeight,bones=o.skeleton.bones,n=P.count,R=new Uint8Array(n);
    for(let i=0;i<n;i++){let j=0,w=-1;for(let k=0;k<4;k++){const ww=SW.getComponent?SW.array[i*4+k]:0;if(ww>w){w=ww;j=SI.array[i*4+k]}}
      const nm=bones[j].name.replace('mixamorig','');v.set(P.getX(i),P.getY(i),P.getZ(i)).applyMatrix4(o.matrixWorld);let r=0;
      if(/^(Head|Neck|HeadTop_End|LeftEye|RightEye)$/.test(nm))r=nm!=='Neck'&&v.y>head.y+(top.y-head.y)*.42&&v.z<head.z+6?5:3;
      else if(/Hand/.test(nm))r=6;else if(/ForeArm/.test(nm))r=7;
      else if(/^(Left|Right)Arm$/.test(nm))r=seg(nm,nm.replace('Arm','ForeArm'),v)<.5?0:7;
      else if(/Spine|Shoulder/.test(nm)){r=0;if(/Spine[12]/.test(nm)){backZ=Math.min(backZ,v.z);frontZ=Math.max(frontZ,v.z)}}
      else if(nm==='Hips')r=v.y>hips.y+4?0:1;
      else if(/UpLeg/.test(nm))r=seg(nm,nm.replace('UpLeg','Leg'),v)<.52?1:3;
      else if(/^(Left|Right)Leg$/.test(nm))r=seg(nm,nm.replace('Leg','Foot'),v)<.16?3:2;
      else if(/Foot|Toe/.test(nm))r=4;R[i]=r}
    (MX.reg=MX.reg||[])[mi]=R;mi++});
  MX.backZ=backZ;MX.frontZ=frontZ;MX.chestY=wp('Spine2').y;MX.tpl=sc;MX.clips={};for(const c of g.animations)MX.clips[c.name]=c;
  MX.mat=new T.MeshLambertMaterial({vertexColors:true});}
const MXV1=window.THREE?new THREE.Vector3():null,MXV2=window.THREE?new THREE.Vector3():null,MXQ1=window.THREE?new THREE.Quaternion():null,MXQ2=window.THREE?new THREE.Quaternion():null,MXQ3=window.THREE?new THREE.Quaternion():null;
// gardien : tient le ballon contre la poitrine, à deux mains, quand il marche avec
function gkHold(p,m){if(p.role!=='GK'||!p.hand||G.ball.owner!==p||!m.B||!m.B.LeftArm)return;if(m.one)return;
  const B=m.B,fx=p.fx,fy=p.fy,Lx=fy,Lz=-fx;m.g.updateMatrixWorld(true);
  for(const s of[1,-1]){const A=s>0?'Left':'Right';mxAim(B[A+'Arm'],B[A+'ForeArm'],fx*.5+Lx*s*.12,-.85,fy*.5+Lz*s*.12);mxAim(B[A+'ForeArm'],B[A+'Hand'],fx*.75-Lx*s*.55,.25,fy*.75-Lz*s*.55)}}
// touche : ballon tenu à deux mains au-dessus de la tête, avant le lancer
function thrHold(p,m){if(!p.locked||G.spType!=='throw'||G.ball.owner!==p||p.role==='GK'||!m.B||!m.B.LeftArm||m.one)return;
  const B=m.B,fx=p.fx,fy=p.fy,Lx=fy,Lz=-fx;m.g.updateMatrixWorld(true);
  for(const s of[1,-1]){const A=s>0?'Left':'Right';mxAim(B[A+'Arm'],B[A+'ForeArm'],Lx*s*.35+fx*.1,.9,Lz*s*.35+fy*.1);mxAim(B[A+'ForeArm'],B[A+'Hand'],-fx*.55-Lx*s*.35,.6,-fy*.55-Lz*s*.35)}}
function mxAim(bone,child,x,y,z){bone.updateWorldMatrix(true,false);child.updateWorldMatrix(false,false);const bp=bone.getWorldPosition(MXV1),cur=child.getWorldPosition(MXV2).sub(bp).normalize();const d=MXV1.set(x,y,z).normalize();
  const q=MXQ1.setFromUnitVectors(cur,d),wq=bone.getWorldQuaternion(MXQ2);q.multiply(wq);const pq=bone.parent.getWorldQuaternion(MXQ3).invert();bone.quaternion.copy(pq.multiply(q));bone.updateMatrixWorld(true)}
/* ---------- joueurs humains (personnage Mixamo « Ch38 » + 47 animations) ---------- */
const HM={ok:false,st:'none'};
const HMC={strike:[['strike',.04],['strike2',.03],['strikeO',.33],['powerK',.8]],pass:[['pass',.3],['sideK',.32]],throwIn:[['throwIn',1.15]],receive:[['receive',.55]],head:[['head',1.28],['head2',.08]],tackle:[['tackle',0],['defLA',.25],['defLB',.3]],tackleS:[['tackleS',.18],['tackle2',.45],['slideR',.12]],clap:[['clap',0]],stumble:[['stumble',0]],fallen:[['fallen',0]],
  gkcatch:[['gkcatchO',.55],['gkscoop',1.05]],gkcatchH:[['gkcatch',1.0,1.8],['gkHigh',.35]],gkscoop:[['gkscoop',1.05],['gkLow',.5]],gksmother:[['gkLow',.75],['gkscoop',.9]],gkhigh:[['gkHigh',.35]],gkblock:[['diveL',1.0]],gkbody:[['gkblock',.25]],gkmiss:[['gkmiss',.1]],gkplace:[['gkplace',0]],gkthrow:[['gkthrow',1.5]],gkdrop:[['gkdrop',1.8]],gkthrowW:[['gkthrow',1.08]],gkkick:[['powerK',.8],['strikeO',.33]],gkdropW:[['gkdrop',1.3]],pen:[['pen',.55],['penA',1.0],['penB',.73]],scissor:[['scissor',.55]],spin:[['spin',0]],skill:[['skill',.9],['dribA',0],['dribB',.5],['dribC',.3]],headc:[['head2',.05]],chestc:[['receive2',.2]],thighc:[['knee',.2]]};
/* chaque ressource n'est décodée qu'une fois : son texte base64 est aussitôt retiré de la page (5,8 Mo au total) */
function b64buf(id){const el=document.getElementById(id);if(!el)return null;const s=atob(el.textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);el.remove();return u.buffer}

/* tête en l'air : certaines animations (course, réception) relèvent la tête. On corrige image par image le cou et la tête pour garder le regard vers le jeu */
const HMLO={};
function hmHeadFix(){const T=THREE,root=T.SkeletonUtils.clone(HM.tpl),B={};root.traverse(o=>{if(o.isBone||/^mixamorig/.test(o.name))B[o.name.replace(/^mixamorig\d*:?/,'')]=o});if(!B.Head)return;
  const mx=new T.AnimationMixer(root),q=new T.Quaternion(),v=new T.Vector3(),ax=new T.Vector3(1,0,0),r=new T.Quaternion(),t=new T.Quaternion();
  const LIM={runStd:-14,run0:-14,run2:-14,runB:-14,sprint:-16,strafeRL:-10,strafeRR:-10,stop:-8,cut:-12,run:-13,receive:-10,transition:-12,def:-6,dribble:-14,walk:-4,jog:-12,jogFL:-12,jogFR:-12,receive2:-10,stall:-12,head2:99,victory:99};
  for(const n of ['run','receive','transition','def','walk','jogFL','jogFR','receive2','stall',...HM2RUN]){const c=HM.clips[n];if(!c)continue;const L=LIM[n];
    const tr=c.tracks.filter(k=>/(Neck|Head)\.quaternion$/.test(k.name));if(!tr.length)continue;const act=mx.clipAction(c);act.reset().play();
    const times=tr[0].times,fixA=[];for(let i=0;i<times.length;i++){mx.setTime(times[i]);root.updateMatrixWorld(true);B.Head.getWorldQuaternion(q);v.set(0,0,1).applyQuaternion(q);const p=Math.asin(Math.max(-1,Math.min(1,v.y)))*57.3;const lo=HMLO[n];fixA.push(p>L?(p-L)/114:lo!=null&&p<lo?(p-lo)/114:0)}
    act.stop();mx.uncacheAction(c);
    for(const k of tr){if(k.times.length!==times.length)continue;const vv=k.values;for(let i=0;i<times.length;i++){if(!fixA[i])continue;r.setFromAxisAngle(ax,fixA[i]);t.fromArray(vv,i*4).multiply(r).toArray(vv,i*4)}}}}
function loadHM(){if(HM.st!=='none'||!window.THREE||!THREE.GLTFLoader||!THREE.SkeletonUtils)return;HM.st='loading';
  new Promise(r=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',r):r()).then(()=>{const buf=b64buf('ch38');if(!buf)throw new Error('no model');
    const tex=id=>{const el=document.getElementById(id);const t=new THREE.TextureLoader().load('data:image/'+(id.endsWith('hair')?'jpeg':'jpeg')+';base64,'+el.textContent.trim());el.remove();t.flipY=true;t.colorSpace=id.endsWith('hair')?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=4;return t};
    HM.tBody=tex('ch38-body');HM.tHair=tex('ch38-hair');
    new THREE.GLTFLoader().parse(buf,'',g=>{try{prepHM(g)}catch(e){HM.err=e.message;HM.st='fail';return}
      const fin=()=>{try{hmHeadFix()}catch(e){console.warn('headfix',e)}try{for(const n of HMKM)if(HM.clips[n]&&!HM.clips[n+'M'])HM.clips[n+'M']=hmMirror(HM.clips[n],n+'M')}catch(e){console.warn('mirror',e)}try{hmCalib()}catch(e){console.warn('calib',e)}HM.ok=true;HM.st='ok'};
      const more=(ids)=>{if(!ids.length)return fin();const b2=b64buf(ids[0]);if(!b2)return more(ids.slice(1));
      new THREE.GLTFLoader().parse(b2,'',g2=>{try{const FG=/Hand(Thumb|Index|Middle|Ring|Pinky)/;for(const c of g2.animations){c.tracks=c.tracks.filter(t=>!FG.test(t.name));if(!HM.clips[c.name])HM.clips[c.name]=c}}catch(e){console.warn('anim',e)}more(ids.slice(1))},()=>more(ids.slice(1)))};more(['ch38-anim2','ch38-anim3'])},e=>{HM.err=''+(e&&e.message||e);HM.st='fail'})}).catch(e=>{HM.err=''+(e&&e.message||e);HM.st='fail'})}
function prepHM(g){const T=THREE,sc=g.scene;sc.updateMatrixWorld(true);const B={};sc.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace('mixamorig','')]=o});
  const wp=n=>B[n].getWorldPosition(new T.Vector3());HM.H=wp('HeadTop_End').y;HM.chestY=wp('Spine2').y;
  const ms=[];sc.traverse(o=>{if(o.isSkinnedMesh)ms.push(o)});
  // identifier chaque pièce par sa boîte englobante (position de repos)
  const v=new T.Vector3();let backZ=0,frontZ=0;
  for(const o of ms){const P=o.geometry.attributes.position;let y0=1e9,y1=-1e9,x0=1e9,x1=-1e9;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x)}
    const H=HM.H,hair=o.material&&o.material.name==='hair';let k=ms.length===7?['shorts','shirt','socks','body','shoes','lash','hair'][ms.indexOf(o)]:null;if(!k)
    if(hair)k=y1-y0<H*.03?'lash':'hair';else if(y1<H*.1)k='shoes';else if(y1<H*.25)k='socks';else if(y0>H*.27&&y1<H*.6)k='shorts';else if(y0>H*.45&&y1<H*.9)k='shirt';else k='body';
    o.userData.part=k;if(k==='shirt'){for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(Math.abs(v.y-HM.chestY)<H*.05&&Math.abs(v.x)<H*.06){backZ=Math.min(backZ,v.z);frontZ=Math.max(frontZ,v.z)}}}
    if(k==='body'){const SI=o.geometry.attributes.skinIndex,SW=o.geometry.attributes.skinWeight,R=new Uint8Array(P.count);for(let i=0;i<P.count;i++){let j=0,w=-1;for(let q=0;q<4;q++){const ww=SW.array[i*4+q];if(ww>w){w=ww;j=SI.array[i*4+q]}}const bn=o.skeleton.bones[j].name;R[i]=/Hand/.test(bn)?1:/(Fore)?Arm$/.test(bn)?2:0}HM.R=R}}
  HM.backZ=backZ;HM.frontZ=frontZ;HM.tpl=sc;HM.clips={};const FG=/Hand(Thumb|Index|Middle|Ring|Pinky)/;
  {const id=g.animations.find(c=>c.name==='idle');if(id)for(const t of id.tracks){const nm=t.name.split('.')[0];if(FG.test(nm)&&t.name.endsWith('quaternion')){const o=sc.getObjectByName(nm);if(o)o.quaternion.fromArray(t.values,0)}}}
  for(const c of g.animations){c.tracks=c.tracks.filter(t=>!FG.test(t.name));HM.clips[c.name]=c}HM.parts=ms.map(o=>o.userData.part).join(',');for(const o of ms){const ge=o.geometry;ge.boundingSphere=new T.Sphere(new T.Vector3(0,HM.H*.5,0).applyMatrix4(o.matrixWorld.clone().invert()),HM.H*.9/Math.max(.0001,o.matrixWorld.getMaxScaleOnAxis()))}
  const T0=new T.Color('#b59079');HM.base=T0;HM.mats={};
  HM.mBody=new T.MeshLambertMaterial({map:HM.tBody,vertexColors:true});
  HM.kit=c=>{const k='k'+c;if(HM.mats[k])return HM.mats[k];const m=new T.MeshLambertMaterial({map:HM.tBody,color:new T.Color(c)});
    m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vMapUv);float lu=dot(tx.rgb,vec3(.299,.587,.114));diffuseColor.rgb*=clamp(lu/.78,0.,1.3);')};return HM.mats[k]=m};
  HM.shirtN=(c,nt)=>{const m=new T.MeshLambertMaterial({map:HM.tBody,color:new T.Color(c)});m.userData.nt=nt;
    m.onBeforeCompile=s=>{s.uniforms.numMap={value:m.userData.nt};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D numMap;').replace('#include <map_fragment>','vec4 tx=texture2D(map,vMapUv);float lu=dot(tx.rgb,vec3(.299,.587,.114));diffuseColor.rgb*=clamp(lu/.78,0.,1.3);vec2 nq=(vMapUv-vec2(.497,.16))/vec2(.112,.162);if(nq.x>0.&&nq.x<1.&&nq.y>0.&&nq.y<1.){vec4 nn=texture2D(numMap,nq);diffuseColor.rgb=mix(diffuseColor.rgb,nn.rgb*clamp(lu/.78,.6,1.1),nn.a);}')};
    m.customProgramCacheKey=()=>'hmShirtN';return m};
  HM.hairM=c=>{const k='h'+c;if(HM.mats[k])return HM.mats[k];return HM.mats[k]=new T.MeshLambertMaterial({color:new T.Color(c||'#2a1c12'),alphaMap:HM.tHair,alphaTest:.42,side:T.DoubleSide})}}
const LOCO=['idle','walk','run','jog','jogB','jogFL','jogFR','jogBL','jogBR','jogBLM','strafeL','strafeR','dribble','gkidle','stance','def','runStd','run0','run2','runB','sprint','strafeRL','strafeRR','injH','gkRdy','jockB'];
// nouvelles courses Mixamo : chaque joueur a sa foulée, sprint à pleine vitesse, pas chassés rapides
const HM2RUN=['runStd','run0','run2','runB','sprint','strafeRL','strafeRR','stop','cut','jockB','gkRdy'],RUNV=['runStd','run2','run0','runB'],RUNNOM={runStd:5.2,run2:5.2,run0:4.6,runB:4.8,run:5.5};
/* ---------- calibration de la locomotion (anti-patinage) ----------
   Chaque clip de déplacement est « sur place » : le pied d'appui recule dans le clip à une vitesse propre au clip.
   Pour que le pied reste planté, il faut lire le clip à timeScale = vitesse du joueur / vitesse naturelle du clip.
   hmCalib() mesure cette vitesse naturelle au chargement (pied d'appui = orteil à moins de 2,5 cm de son point bas). */
const LOCOCAL=['walk','jog','jogB','jogFL','jogFR','jogBL','jogBR','jogBLM','strafeL','strafeR','strafeRL','strafeRR','run','runStd','run2','run0','runB','sprint','dribble'];
let HMTS0=.5,HMTS1=1.7,HMRUNMIN=3,HMDRP=.12;const HMST=3.2;
/* miroir d'un clip (gauche <-> droite) : pistes Left/Right échangées, rotations symétrisées par le plan sagittal.
   Sert à frapper du pied gauche avec les clips enregistrés du pied droit, et inversement ; les plongeons gkDiveJ et diveR et la course
   arrière en biais jogBL servent aussi de l'autre côté. */
const GKRAM=.62; // gkscoop : instant du clip juste avant que les mains touchent le sol (0,75 s)
const HMKM=['pass','sideK','strike','strike2','strikeO','powerK','gkDiveJ','diveR','jogBL'];
function hmMirror(c,name){const sw=s=>s.replace(/Left|Right/g,w=>w==='Left'?'Right':'Left');
  return new THREE.AnimationClip(name,c.duration,c.tracks.map(t=>{const u=t.clone();u.name=sw(t.name);const v=u.values;if(/\.quaternion$/.test(t.name))for(let i=0;i<v.length;i+=4){v[i+1]=-v[i+1];v[i+2]=-v[i+2]}else if(/\.position$/.test(t.name))for(let i=0;i<v.length;i+=3)v[i]=-v[i];return u}))}
function hmCalib(){const T=THREE,root=T.SkeletonUtils.clone(HM.tpl),s0=1.8/HM.H;root.scale.setScalar(s0);const B={};root.traverse(o=>{if(/^mixamorig/.test(o.name))B[o.name.replace(/^mixamorig\d*:?/,'')]=o});if(!B.LeftToeBase||!B.RightToeBase)return;
  const mx=new T.AnimationMixer(root),V=new T.Vector3(),nat={},cyc={},cdir={},dt=1/120,t0=performance.now();
  for(const n of LOCOCAL){const c=HM.clips[n];if(!c)continue;const a=mx.clipAction(c);a.reset().play();a.setEffectiveWeight(1);const N=Math.ceil(c.duration/dt),S={L:[],R:[]},pv={};
    for(let i=0;i<=N;i++){mx.update(i?dt:0);root.updateMatrixWorld(true);for(const f of['L','R']){B[f==='L'?'LeftToeBase':'RightToeBase'].getWorldPosition(V);const q=pv[f];if(q){const sp=Math.hypot(V.x-q[0],V.z-q[2])/dt;if(sp<15)S[f].push([V.y,sp,i*dt,V.x-q[0],V.z-q[2]])}pv[f]=[V.x,V.y,V.z]}}
    a.stop();mx.uncacheAction(c);const vs=[];
    for(const f of['L','R']){const R=S[f];if(!R.length)continue;const mn=Math.min(...R.map(e=>e[0]));const C=R.filter(e=>e[0]<mn+.025).map(e=>e[1]).sort((x,y)=>x-y);if(C.length)vs.push(C[C.length>>1])}
    if(vs.length){const v=vs.reduce((x,y)=>x+y,0)/vs.length;if(v>.3&&v<12)nat[n]=v}
    // sens réel du déplacement (pieds posés, en sens inverse) : un clip dont les appuis partent dans tous les sens a une vitesse nette faible
    {let sx=0,sz=0,k=0;for(const f of['L','R']){const R=S[f];if(!R.length)continue;const mn=Math.min(...R.map(e=>e[0]));for(const e of R)if(e[0]<mn+.025){sx+=e[3];sz+=e[4];k++}}if(k)cdir[n]={v:Math.hypot(sx,sz)/k/dt,deg:Math.round(Math.atan2(-sx,-sz)*180/Math.PI)}}
    // phase du cycle : instants où l'orteil gauche se pose (début de contact) -> nombre de foulées dans le clip et décalage
    {const R=S.L;if(R.length>8){const mn=Math.min(...R.map(e=>e[0])),on=R.map(e=>e[0]<mn+.025),L=on.length,ent=[];for(let i=0;i<L;i++){let g=0;while(g<4&&!on[(i-1-g+L)%L])g++;let h=0;while(h<3&&on[(i+h)%L])h++;if(on[i]&&g>=4&&h>=3)ent.push(R[i][2])}const k=Math.max(1,Math.min(3,ent.length));if(ent.length)cyc[n]={c:k,t0:ent[0],d:c.duration,P:c.duration/k}}}}
  HM.nat=nat;HM.cyc=cyc;HM.cdir=cdir;
  // instant de contact des clips de frappe : pied le plus rapide sous 35 cm, dans les 0,6 s après le départ utilisé par HMC
  {const kc={},kf={},seen=new Set(),KL=[];for(const q of ['pass','strike','pen'])for(const e of HMC[q]||[]){KL.push(e);if(HM.clips[e[0]+'M'])KL.push([e[0]+'M',e[1]])}for(const e of KL){const n=e[0],c=HM.clips[n];if(!c||seen.has(n))continue;seen.add(n);const a=mx.clipAction(c);a.reset().play();a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;const st=e[1]||0;let pv=null,best=-1,bt=null,bf=null,bp=null,sp0=null;mx.update(0);a.time=st;
    for(let i=0;i<=72;i++){if(i)mx.update(dt);else mx.update(0);root.updateMatrixWorld(true);const P=['LeftFoot','RightFoot'].map(f=>{B[f].getWorldPosition(V);return[V.x,V.y,V.z]});if(pv)for(let j=0;j<2;j++){const sp=Math.hypot(P[j][0]-pv[j][0],P[j][1]-pv[j][1],P[j][2]-pv[j][2])/dt;const fw=(P[j][2]-pv[j][2])/dt;if(P[j][1]<.35&&sp<25&&fw>.3*sp&&sp>best){best=sp;bt=st+i*dt;bf=j;bp=P[j].slice();sp0=P[1-j].slice();B[j?'RightToeBase':'LeftToeBase'].getWorldPosition(V);bp.push(V.x,V.y,V.z)}}pv=P}
    a.stop();mx.uncacheAction(c);if(bt!=null&&best>2){kc[n]=bt;kf[n]={f:bf?'R':'L',x:bp[0],y:bp[1],z:bp[2],tx:bp[3],ty:bp[4],tz:bp[5],sx:sp0[0],sz:sp0[2],v:best}}}HM.kc=kc;HM.kf=kf}HM.calMs=Math.round(performance.now()-t0);
  // une course trop lente pour courir vite patinerait : on ne la donne pas aux joueurs
  const ok=RUNV.filter(n=>nat[n]==null||nat[n]>=HMRUNMIN);if(ok.length)HM.runv=ok}
/* vitesse de lecture d'un clip de locomotion calibré (null = pas de calibration : ancien réglage) */
function hmTS(m,n,v){const N=HM.nat;if(!N||N[n]==null)return null;const sk=m.sk||(m.sk=Math.abs(m.root.scale.y)/(1.8/HM.H)||1);return clamp(v/(N[n]*sk),HMTS0,HMTS1)}

/* ---------- outil de debug d'animation ----------
   Activer : touche F8, ou ?anim=1 dans l'adresse. Affiche pour le joueur suivi : vitesse, clips actifs (poids, vitesse de lecture),
   clip ponctuel, et le contact des pieds (anneau vert = pied planté sans glisser, rouge = pied planté qui glisse).
   En bas : glissement moyen de tous les joueurs qui courent (m/s), la mesure à faire baisser.
   window.__anim.selfTest() rejoue un joueur seul à vitesse imposée et renvoie un rapport chiffré (utilisé par les tests). */
const ADBG={on:/[?&]anim=1/.test(location.search),el:null,mk:null,prev:new WeakMap(),acc:{n:0,s:0,bad:0},t:0,V:null,kev:[],tev:[],ks:{n:0,d:0,lag:0},ts:{n:0,d:0},
  // distance du pied le plus proche au ballon (m), pose de l'image courante
  fb(p,x,y,z,sd){const m=p.m3;if(!m||!m.B)return null;let d=9;for(const f of(sd==='L'?['LeftFoot','LeftToeBase']:sd==='R'?['RightFoot','RightToeBase']:['LeftFoot','RightFoot','LeftToeBase','RightToeBase'])){const q=this.foot(m,f);if(q)d=Math.min(d,Math.hypot(q[0]-(x-52.5),q[1]-(z+.115),q[2]-(y-34)))}return d},
  tgt(){if(!G)return null;const c=G.A&&G.A.human&&G.A.ctrl;return c||G.ball.owner||G.teams.flatMap(t=>t.pl).reduce((a,p)=>!a||dist(p,G.ball)<dist(a,G.ball)?p:a,null)},
  toggle(){this.on=!this.on;if(this.el)this.el.style.display=this.on?'block':'none';if(this.mk)for(const k of this.mk)k.visible=false;this.acc={n:0,s:0,bad:0};this.prev=new WeakMap();this.kev=[];this.tev=[];this.ks={n:0,d:0,lag:0};this.ts={n:0,d:0}},
  foot(m,f){const b=m.B&&m.B[f];if(!b)return null;b.getWorldPosition(this.V||(this.V=new THREE.Vector3()));return[this.V.x,this.V.y,this.V.z]},
  tick(dt){if(!this.on||!G||!hooks.R3.ok||!HM.ok||!(dt>0))return;const T=THREE;if(!this.V)this.V=new T.Vector3();
    if(!this.el){const e=document.createElement('pre');e.id='animdbg';e.style.cssText='position:fixed;right:8px;top:64px;z-index:60;margin:0;padding:8px 10px;background:#000c;color:#cfe;font:11px/1.35 ui-monospace,Menlo,monospace;border-radius:8px;pointer-events:none;max-width:46vw;white-space:pre';document.body.appendChild(e);this.el=e}
    if(!this.mk&&hooks.R3.sc){const g=new T.RingGeometry(.07,.11,20);g.rotateX(-Math.PI/2);this.mk=[0,1].map(()=>{const k=new T.Mesh(g,new T.MeshBasicMaterial({color:0x33ff77,depthTest:false,transparent:true}));k.renderOrder=999;hooks.R3.sc.add(k);return k})}
    // frappes : distance pied-ballon à l'instant où le ballon part ; touches de dribble : idem à chaque touche
    // image affichée la plus proche du départ : celle d'avant ou celle d'après
    for(const e of this.kev.splice(0)){const d1=this.fb(e.p,e.x,e.y,e.z),d=d1!=null&&e.d0!=null?Math.min(d1,e.d0):d1;if(d!=null&&d<3){this.ks.n++;this.ks.d+=d;this.ks.lag+=e.lag;this.lastK=d;if(e.f){const k1=this.fb(e.p,e.x,e.y,e.z,e.f),dk=e.k0!=null?Math.min(k1,e.k0):k1;this.ks.nk=(this.ks.nk||0)+1;this.ks.dk=(this.ks.dk||0)+dk}}}
    for(const e of this.tev.splice(0)){const b=G.ball;const d=this.fb(e.p,b.x,b.y,b.z);if(d!=null&&d<3){this.ts.n++;this.ts.d+=d}}
    // glissement de tous les joueurs qui courent : vitesse horizontale de l'orteil quand il est au sol
    let fs=null;const sel=this.tgt();
    for(const tm of G.teams)for(const p of tm.pl){const m=p.m3;if(!m||!m.hm||p.role==='GK')continue;const sp=Math.hypot(p.vx,p.vy);
      for(const f of['LeftToeBase','RightToeBase']){const q=this.foot(m,f);if(!q)continue;let pm=this.prev.get(p);if(!pm)this.prev.set(p,pm={});const o=pm[f],mk='m'+f;pm[mk]=Math.min((pm[mk]??q[1])+dt*.05,q[1]);pm[f]=q;if(!o||G.phase!=='play')continue;
        const pl=q[1]<pm[mk]+.025&&o[1]<pm[mk]+.025,s=Math.hypot(q[0]-o[0],q[2]-o[2])/dt;if(p===sel){(fs||(fs={}))[f]={pl,s,q}}if(pl&&sp>2.5&&s<15){this.acc.n++;this.acc.s+=s;if(s>.4)this.acc.bad++}}}
    if(this.mk)['LeftToeBase','RightToeBase'].forEach((f,i)=>{const k=this.mk[i],e=fs&&fs[f];k.visible=!!(e&&e.pl);if(e){k.position.set(e.q[0],.02,e.q[2]);k.material.color.set(e.s>.4?0xff4040:0x33ff77)}});
    if((this.t+=dt)<.12)return;this.t=0;if(!sel||!sel.m3||!sel.m3.act)return;const m=sel.m3,A=m.act,v=Math.hypot(sel.vx,sel.vy),L=[];
    const act=a=>m.mixer._isActiveAction?m.mixer._isActiveAction(a):a.isRunning();for(const n in A){const a=A[n];if(!act(a))continue;const w=a.getEffectiveWeight();if(w>.02)L.push([n,w,a.timeScale||(m.lts&&m.lts[n])||0])}L.sort((a,b)=>b[1]-a[1]);
    const ft=f=>{const e=fs&&fs[f];return !e?'-':e.pl?`au sol ${e.s.toFixed(2)} m/s${e.s>.4?' GLISSE':''}`:'en l\'air'};
    this.el.textContent=`ANIMATION  ${sel.name||''} (${sel.role})\nvitesse ${v.toFixed(2)} m/s  lissée ${(m.ss||0).toFixed(2)}  course ${m.rv||'-'}\ncadence ${(m.lf||0).toFixed(2)} foulées/s\nétat ${L.length?L[0][0]:'-'}  ponctuel ${m.one?m.one.n+' '+(m.owv||0).toFixed(2):'-'}\nIK pieds ${HMIK&&m.ik?m.ik.map(L=>(L.s==='Left'?'G ':'D ')+(L.lk?'verrouillé ':'libre ')+(Math.hypot(L.ox,L.oz)*100).toFixed(0)+' cm').join(', '):'-'}\nancrage ${HMANC?(m.fo?(Math.hypot(m.fo.x,m.fo.z)*100).toFixed(0)+' cm, pied '+(['gauche','droit'][m.fo.f]||'en l\'air'):'-'):'coupé'}\n`+
      L.slice(0,8).map(([n,w,t])=>`  ${n.padEnd(9)} poids ${w.toFixed(2)}  x${t.toFixed(2)}${HM.nat&&HM.nat[n]?'  nat '+HM.nat[n].toFixed(2):''}`).join('\n')+
      `\npied G ${ft('LeftToeBase')}\npied D ${ft('RightToeBase')}\n— tous les joueurs (> 2,5 m/s) —\nglissement moyen ${(this.acc.n?this.acc.s/this.acc.n:0).toFixed(2)} m/s  pieds qui glissent ${(this.acc.n?this.acc.bad/this.acc.n*100:0).toFixed(0)} %\nfrappes : pied-ballon au départ ${this.ks.n?(this.ks.d/this.ks.n).toFixed(2):'-'} m, élan ${this.ks.n?(this.ks.lag/this.ks.n*1000).toFixed(0):'-'} ms (${this.ks.n})\ndribble : pied-ballon à la touche ${this.ts.n?(this.ts.d/this.ts.n).toFixed(2):'-'} m (${this.ts.n})\ncalibration ${HM.nat?Object.keys(HM.nat).length+' clips en '+HM.calMs+' ms':'absente'}`},
  // banc d'essai : un joueur seul, vitesse imposée en ligne droite, mesure glissement / clip dominant / sauts de poids
  selfTest(opt={}){if(!HM.ok)return{err:'modèle non chargé'};const T=THREE,G0=G,sc=new T.Scene();let rep;
    try{if(!G)setG({ball:{x:0,y:0,owner:null},time:0,phase:'test',A:null,teams:[]});const t00=G.time,ph0=G.phase;G.phase='test';
      const m=hooks.hmBuild(T,sc,['#c0392b','#ffffff','#c0392b','#c68642','#111111','#2a1c12'],null,null,null,null,null),team={dir:1,pl:[]};m.root.scale.setScalar(1.8/HM.H);m.sk=1;
      const p={x:0,y:0,vx:0,vy:0,fx:1,fy:0,role:'MF',team,num:opt.num??7,name:opt.name||'Test',uid:-1};m.rv=opt.rv||null;const dt=1/120,V=new T.Vector3();
      let X=0,Z=0;const ca=Math.cos(opt.ang||0),sa=Math.sin(opt.ang||0);m.yw=Math.PI/2;p.x=hooks.R3.tgt?hooks.R3.tgt.x+52.5:52.5;const run=(v,sec)=>{let n=0,s=0,bad=0;const pv={},dom={},smp=[];for(let i=0;i<Math.round(sec/dt);i++){p.vx=v*ca;p.vy=v*sa;X+=v*ca*dt;Z+=v*sa*dt;G.time+=dt;mxUpdate(p,m,v,dt,0);m.g.position.set(X,0,Z);m.g.rotation.y=Math.PI/2;m.g.updateMatrixWorld(true);if(opt.ik)hmIK(p,m,dt);
          if(i>sec/dt*.5){for(const f of['LeftToeBase','RightToeBase']){m.B[f].getWorldPosition(V);const q=pv[f];if(q){const sp=Math.hypot(V.x-q[0],V.z-q[2])/dt;if(sp<15)smp.push([f,V.y,sp])}pv[f]=[V.x,V.y,V.z]}
            let bn=null,bw=0;for(const k in m.act){const a=m.act[k];if(!m.mixer._isActiveAction(a))continue;const w=a.getEffectiveWeight();if(w>bw){bw=w;bn=k}}dom[bn]=(dom[bn]||0)+1}}
        for(const f of['LeftToeBase','RightToeBase']){const F=smp.filter(e=>e[0]===f);if(!F.length)continue;const mn=Math.min(...F.map(e=>e[1]));for(const e of F)if(e[1]<mn+.025&&mn<.08){n++;s+=e[2];if(e[2]>.4)bad++}}
        const d=Object.entries(dom).sort((a,b)=>b[1]-a[1])[0];return{v,glissement:+(n?s/n:0).toFixed(3),pctGlisse:+(n?bad/n*100:0).toFixed(1),dominant:d?d[0]:null}};
      const speeds=opt.speeds||[0,1.2,2,3,4,5,6,7,8];rep={rv:null,vitesses:speeds.map(v=>run(v,1.6))};rep.rv=m.rv;
      // rampe 0 -> 8 -> 0 m/s : plus grand saut de poids d'une image à l'autre (une transition franche se voit comme un « pop »)
      let pop=0,last=null;const rampT=4;for(let i=0;i<rampT/dt;i++){const u=i*dt/rampT,v=8*(u<.5?u*2:(1-u)*2);p.vx=v*ca;p.vy=v*sa;G.time+=dt;mxUpdate(p,m,v,dt,0);const w={};for(const k in m.act){const a=m.act[k];w[k]=m.mixer._isActiveAction(a)?a.getEffectiveWeight():0}if(last)for(const k in w)pop=Math.max(pop,Math.abs(w[k]-(last[k]||0)));last=w}
      rep.sautMaxPoids=+pop.toFixed(3);rep.cycles=HM.cyc?Object.fromEntries(Object.entries(HM.cyc).map(([k,c])=>[k,c.c])):null;rep.calibration=HM.nat?Object.fromEntries(Object.entries(HM.nat).map(([k,v])=>[k,+v.toFixed(2)])):null;
      if(G0){G.time=t00;G.phase=ph0}m.mixer.stopAllAction();sc.remove(m.g)}catch(e){rep={err:''+(e&&e.stack||e)}}finally{setG(G0)}return rep}};
addEventListener('keydown',e=>{if(e.code==='F8'&&!e.repeat){e.preventDefault();ADBG.toggle()}});
export const ANIM_API={get HM(){return HM},setAnchor:v=>{setHMANC(v?1:0)},setIK:v=>{setHMIK(v?1:0)},setDrp:v=>{HMDRP=v},set noGL(v){hooks.R3.noGL=!!v},ADBG,stats:()=>({kick:ADBG.ks.n?{n:ADBG.ks.n,pied:ADBG.ks.d/ADBG.ks.n,piedFrappe:ADBG.ks.nk?ADBG.ks.dk/ADBG.ks.nk:null,elanMs:ADBG.ks.lag/ADBG.ks.n*1000}:null,KFS:{...KFS},touche:ADBG.ts.n?{n:ADBG.ts.n,pied:ADBG.ts.d/ADBG.ts.n}:null,glisse:ADBG.acc.n?ADBG.acc.s/ADBG.acc.n:null}),
  // fait tourner le match image par image (rAF arrêté) : sec secondes à fps images/s, pour mesurer sans dépendre de la machine
  run(sec,fps=60){if(!G)return null;cancelAnimationFrame(raf);const dt=1/fps;for(let i=0;i<sec*fps&&G&&G.phase!=='end';i++){if(G.rpS)hooks.endReplay();if(G.lu)hooks.endLineups();if(!G.paused){G.acc+=dt;let first=true;while(G.acc>=1/120){hooks.step(1/120,first);first=false;G.acc-=1/120;if(!G||G.phase==='end')break}}for(const k in E)delete E[k];hooks.draw(dt)}return G&&G.phase},selfTest:o=>ADBG.selfTest(o),calibrate:()=>{hmCalib();return HM.nat}};

// locomotion 8 directions synchronisée + postures (gardien, défenseur au marquage, porteur du ballon)
function hmLoco(p,m,v,dt,ow){const A=m.act,k=1-ow,b=G.ball,own=b.owner===p,gk=p.role==='GK';
  // direction de course mesurée par rapport au corps tel qu'il est affiché (m.yw, qui tourne à vitesse limitée), pas par rapport
  // à l'orientation visée p.fx/p.fy : sinon, pendant un virage, le mélange 8 directions joue un clip qui ne va pas dans le bon sens
  const bfx=m.yw!=null?Math.sin(m.yw):p.fx,bfy=m.yw!=null?Math.cos(m.yw):p.fy;let lon=1,lat=0;if(v>.3){lon=(p.vx*bfx+p.vy*bfy)/v;lat=(p.vx*bfy-p.vy*bfx)/v}
  const opp=b.owner&&b.owner.team!==p.team,near=opp&&dist(p,b.owner)<5.5,mark=!gk&&near&&v<3.2;
  const W={};for(const n of LOCO)W[n]=0;
  if(!m.rv){const RV=HM.runv||RUNV,h=((p.num||7)*13+(p.team===G.A?3:0)+(p.name||'').length*5)%RV.length;m.rv=A[RV[h]]?RV[h]:'run'}const rv=m.rv,NT=HM.nat,vs0=NT&&NT[rv]?Math.min(6.1,NT[rv]*(m.sk||1)*HMTS1*.85):6.1,wSp=A.sprint&&!own?clamp((v-vs0)/.9,0,1):0;
  const wI=clamp(1-v/1.0,0,1);W[gk&&dist(p,b)<35?(A.gkRdy&&dist(p,b)<24?'gkRdy':'gkidle'):p.inj&&A.injH?'injH':mark?'stance':'idle']+=wI;let rest=1-wI;
  if(rest>0){const a=Math.atan2(lat,lon),wR=lon>.85?clamp((v-4.3)/1.6,0,1):0,wWk=clamp((2.1-v)/1.1,0,1)*clamp((lon-.8)/.15,0,1);
    if(!own){W[rv]+=rest*wR*(1-wSp);W.sprint+=rest*wR*wSp}else if(A[rv]){W[rv]+=rest*wR*.65;W.dribble-=rest*wR*.65}if(own)W.dribble+=rest*wR;rest*=1-wR;W.walk+=rest*wWk;rest*=1-wWk;
    const S=['jog','jogFL','strafeL','jogBL','jogB','jogBR','strafeR','jogFR'],f=((a/(Math.PI/4))%8+8)%8,i0=Math.floor(f),i1=(i0+1)%8,t=f-i0;
    let n0=S[i0],n1=S[i1];if(own){if(n0==='jog')n0='dribble';if(n1==='jog')n1='dribble'}const wDf=mark?clamp((1.5-v)/.9,0,1):0;if(wDf&&(n0==='strafeL'||n0==='strafeR')){W.def+=rest*(1-t)*wDf;W[n0]+=rest*(1-t)*(1-wDf)}else W[n0]+=rest*(1-t);W[n1]+=rest*t;
    // clip arrière-droit trop lent (≈0,9 m/s mesuré) : remplacé par le miroir de l'arrière-gauche, sinon par arrière + côté droit
    if(HM.cdir&&HM.cdir.jogBR&&HM.cdir.jogBR.v<1.5&&W.jogBR){if(A.jogBLM)W.jogBLM+=W.jogBR;else{W.jogB+=W.jogBR*.5;W.strafeR+=W.jogBR*.5}W.jogBR=0}
    if(A.jockB&&(mark||p.jock)&&!own&&v<2){const jk=.85*clamp((2-v)/1,0,1);for(const n of['jogB','jogBL','jogBR','jogBLM']){W.jockB+=W[n]*jk;W[n]*=1-jk}}
    // pas chassés rapides : l'un ou l'autre (bascule à 3,2 m/s, retour à 2,8), jamais un mélange durable : leurs foulées ne se superposent pas, le pied glissait
    m.wSt=v>(m.wSt?HMST-.4:HMST);const wS=A.strafeRL&&!mark&&m.wSt?1:0;if(wS){W.strafeRL+=W.strafeL*wS;W.strafeL*=1-wS;W.strafeRR+=W.strafeR*wS;W.strafeR*=1-wS}}
  // cadence commune : un cycle de course ≈ 0,78 s à 2,4 m/s
  const cyc=clamp(.78*2.4/Math.max(v,1.4),.42,1.1);
  const WS=m.WS||(m.WS={}),wr=Math.min(1,dt*9);let wsum=0;for(const n of LOCO){if(!A[n])continue;WS[n]=(WS[n]??W[n])+(Math.max(0,W[n])-(WS[n]??W[n]))*wr;wsum+=WS[n]}const wn=wsum>.001?1/wsum:1;
  for(const n of LOCO){const a=A[n];if(!a)continue;a.setEffectiveWeight(WS[n]*wn*k);const d=a.getClip().duration;
    if(/^jog|strafe|dribble/.test(n))a.timeScale=d/cyc;}
  A.walk.timeScale=clamp(v/1.4,.5,1.6);A.run.timeScale=clamp(v/3.7,.8,1.9);if(A[rv]&&rv!=='run')A[rv].timeScale=clamp(v/RUNNOM[rv],.85,1.35);if(A.sprint)A.sprint.timeScale=clamp(v/7,.85,1.2);for(const n of ['strafeRL','strafeRR'])if(A[n])A[n].timeScale=clamp(v/5,.8,1.3);
  // freinage net et demi-tour en pleine course : animations dédiées
  if(!m.one&&!gk&&G.phase==='play'&&(!p.anim||G.time-p.anim.t>1.2)&&!p.slide&&!p.stun&&G.time>(m.osT||0)){const pv=m.vm||0;
    if(A.stop&&pv>4.6&&v<2.3&&!own){mxPlay(m,'stop',.12,1.25);m.osT=G.time+2}
    else if(A.cut&&v>3.2&&m.vdx!=null&&(p.vx*m.vdx+p.vy*m.vdy)/v<-.25){mxPlay(m,'cut',.5,1.7);m.osT=G.time+2.2}}
  m.vm=Math.max(v,(m.vm||0)-dt*2.5);if((m.vt=(m.vt||0)+dt)>.3){m.vt=0;if(v>2){m.vdx=p.vx/v;m.vdy=p.vy/v}else m.vdx=null}if(A.dribble)A.dribble.timeScale=(A.dribble.getClip().duration/2)/cyc;
  if(A.def)A.def.timeScale=clamp(v/1.6,.6,1.4);if(A.jockB)A.jockB.timeScale=clamp(v/1.2,.7,1.6);
  // foulées synchronisées : tous les clips de locomotion partagent la même phase (pied gauche posé au même instant),
  // la cadence commune est la moyenne pondérée des cadences qui annulent le glissement de chaque clip
  // cadence sur la vitesse réelle du corps (pas la vitesse lissée des poids) : sinon le pied glisse pendant chaque accélération
  if(NT){const CY=HM.cyc||{},LT=m.lts||(m.lts={}),vr=m.vr??v;let f=0,ws=0;for(const n of LOCOCAL){const a=A[n];if(!a)continue;const ts=hmTS(m,n,vr);if(ts==null)continue;LT[n]=ts;const C=CY[n],w=WS[n]||0;if(!C){a.timeScale=ts;continue}if(w>.001){f+=w*ts/C.P;ws+=w}}
    if(ws>.001){m.lph=((m.lph||0)+f/ws*dt)%6;m.lf=f/ws}
    for(const n of LOCOCAL){const a=A[n],C=CY[n];if(!a||!C)continue;a.timeScale=0;a.time=(C.t0+((m.lph||0)%C.c)*C.P)%C.d}}}

function mxPlay(m,n,start,speed,hold,stop){const a=m.act[n];if(!a)return;const c=a.getClip();a.reset();a.time=start||0;a.timeScale=speed||1;a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.enabled=true;a.setEffectiveWeight(0);a.play();
  if(m.one&&m.one.a!==a){if(m.prv&&m.prv.a!==a)m.prv.a.stop();m.prv={a:m.one.a,w:m.owv||m.one.a.getEffectiveWeight(),t0:G.time}}m.one={a,n,t0:G.time,end:G.time+((stop||c.duration)-(start||0))/(speed||1),hold}}
/* correction de posture : les clips de course penchent le buste en arrière, tête en l'air -> buste en avant, regard devant */
const HLQ={q:null,a:null,w:null,pq:null};
function hmBend(m,name,ang){const b=m.B[name];if(!b||!b.parent)return;const T=THREE;if(!HLQ.q){HLQ.q=new T.Quaternion();HLQ.a=new T.Vector3();HLQ.pq=new T.Quaternion();HLQ.rq=new T.Quaternion()}
  m.root.getWorldQuaternion(HLQ.rq);HLQ.a.set(1,0,0).applyQuaternion(HLQ.rq);b.parent.getWorldQuaternion(HLQ.pq);HLQ.a.applyQuaternion(HLQ.pq.invert());HLQ.q.setFromAxisAngle(HLQ.a.normalize(),ang);b.quaternion.premultiply(HLQ.q)}
function hmPosture(p,m){const A=m.act;if(!A)return;{const dw=(A.dribble?A.dribble.getEffectiveWeight():0)*(1-(m.owv||0));if(dw>.02){hmBend(m,'Spine',.16*dw);hmBend(m,'Spine1',.12*dw);hmBend(m,'Neck',.06*dw);hmBend(m,'Head',.14*dw)}}const v=m.ss||0,ow=1-(m.owv||0),rw=((A.run?A.run.getEffectiveWeight():0)+(A.dribble?A.dribble.getEffectiveWeight():0))*ow,w=clamp((v-1.2)/3.6,0,1)*ow;if(w<.02&&rw<.02)return;
  let nw=0;for(const n of HM2RUN)if(A[n])nw+=A[n].getEffectiveWeight();const k=(HMLEAN*w+HMRUN*Math.min(1,rw))*(1-Math.min(1,nw*ow));hmBend(m,'Spine',k*.45);hmBend(m,'Spine1',k*.35);hmBend(m,'Spine2',k*.2);hmBend(m,'Neck',-k*.08);hmBend(m,'Head',k*.05)}
let HMLEAN=.22,HMRUN=.08;
/* pied de frappe : le pied fort du joueur (environ 1 sur 5 est gaucher), sauf si le ballon est nettement du côté
   de l'autre pied. Le clip est joué en miroir si son pied enregistré n'est pas le bon. Le point de contact du pied
   (mesuré dans le clip, HM.kf) dit à kickHold où amener le ballon pendant l'élan. */
function pFoot(p){if(p.pfoot)return p.pfoot;let h=7;for(const c of String(p.name||p.num||''))h=(h*31+c.charCodeAt(0))>>>0;return p.pfoot=h%100<22?'L':'R'}
const KFS={L:0,R:0,weak:0,mir:0,side:0};
function kickFoot(p){const b=G.ball,lf=(b.x-p.x)*p.fy-(b.y-p.y)*p.fx,pf=pFoot(p);if(Math.abs(lf)>.12&&(lf>0?'L':'R')!==pf&&rnd()<.75){KFS.side++;return lf>0?'L':'R'}return pf}
/* frappe enroulée : un droitier enroule de l'intérieur vers sa gauche (effet < 0), un gaucher vers sa droite.
   Si l'effet voulu n'est pas celui du pied fort, il frappe de l'extérieur du pied fort, avec moins d'effet. */
function shotFoot(p,spin,k){const pf=pFoot(p),sf=kickFoot(p);if(k==='head'||k==='pen')return{f:pf,spin};
  if(Math.abs(spin)>.15){const nf=spin<0?'R':'L';if(nf===pf||sf===nf)return{f:nf,spin};KFS.ext=(KFS.ext||0)+1;return{f:pf,spin:spin*.6}}return{f:sf,spin}}
function hmKickFoot(p,m,cn){const K=G.kq,own=K&&K.p===p&&K.t0===p.anim.t,f=own&&K.f?K.f:pFoot(p);
  if(HM.kf[cn].f!==f&&m.act[cn+'M']&&HM.kf[cn+'M']){cn+='M';KFS.mir++}
  const c=HM.kf[cn];KFS[c.f]++;if(c.f!==pFoot(p))KFS.weak++;
  if(own)K.cp={lat:c.tx*.9,fw:clamp(c.tz+.04,.22,.48)};return cn}
function mxUpdate(p,m,sp,dt,lat){
  if(m.hm&&p.anim&&p.anim.t!==m.lastA){m.lastA=p.anim.t;let q=p.anim.n;if(q==='gkcatch'&&(p.anim.z??G.ball.z)<.45&&rnd()<.6)q='gkscoop';if(q==='gkcatch'&&(p.anim.z??G.ball.z)>1.5&&!(p.dive>0))q='gkcatchH';const skipD=(q==='gkcatch'||q==='gkscoop'||q==='gkhigh'||q==='gkcatchH')&&p.dive>0&&m.one&&/^dive|gkDive/.test(m.one.n);const L0=skipD?null:HMC[q],L=L0&&L0.filter(e=>m.act[e[0]]);if(L&&L.length){let e=L[(rnd()*L.length)|0];let cn=e[0];if(q==='skill'&&p.anim.c&&m.act[p.anim.c[0]]){e=p.anim.c;cn=e[0]}if(q==='gkblock'){const c=p.anim.c;cn=p.anim.left?'diveL':'diveR';if(c&&m.act[c[0]+(c[2]?'M':'')]){cn=c[0]+(c[2]?'M':'');e=[cn,c[1],undefined,c[3]]}}/* ballon au sol pris debout : le ramassage part des mains au gazon, pas une fois le ballon déjà remonté */if(L0&&/^gk(catch|scoop)$/.test(q)&&p.hand&&G.ball.owner===p&&p.anim.z<.3&&m.act.gkscoop){cn='gkscoop';e=[cn,GKRAM]}if((q==='pass'||q==='strike')&&HM.kf&&HM.kf[cn])cn=hmKickFoot(p,m,cn);const spd=e[3]||(q==='gkblock'?1+rnd()*.3:1.05);mxPlay(m,cn,e[1],spd,p.anim.hold,e[2]);if(q==='gkblock'&&p.anim.b&&m.one){m.one.b=p.anim.b;/* clip pris plus tôt pour l'envol : le gardien n'est pas au sol plus longtemps pour autant */m.one.end=Math.min(m.one.end,G.time+(m.one.a.getClip().duration-(/^gkDive/.test(cn)?.45:1))/spd)}
    {const K=G.kq;if(K&&K.p===p&&K.t0===p.anim.t&&!G.kwOff&&HM.kc&&HM.kc[cn]!=null)K.rel=Math.max(K.t0,G.time-.004)+clamp((HM.kc[cn]-(e[1]||0))/spd,.04,.22)}}}
  if(!m.hm&&p.anim&&p.anim.t!==m.lastA){m.lastA=p.anim.t;const n=p.anim.n,S={strike:[.36,1.1],pass:[.36,1.15],receive:[.25,1.3],spin:[0,1.25],head:[.25,1.1],tackle:[.35,1.25],fallen:[0,1],gkcatch:[.55,1.2],gkblock:[.75,1.5],gkplace:[0,1]}[n]||[0,1];
    if(n==='gkblock')m.root.scale.x=Math.abs(m.root.scale.x)*(p.anim.left?1:-1);mxPlay(m,n,S[0],S[1],p.anim.hold)}
  if(m.one&&!(m.one.n==='gkblock'&&p.dive>0)&&m.root.scale.x<0)m.root.scale.x*=-1;
  m.ss=(m.ss??0)+(sp-(m.ss??0))*Math.min(1,dt*7);const v=m.ss,A=m.act;
  if(G.phase!=='goal'){m.cel1=0;m.celQ=null}
  let ow=0;if(m.one){const o=m.one;if((o.n==='receive'||o.n==='receive2'||o.n==='knee'||o.n==='head2'&&!(p.anim&&p.anim.n==='head'))&&(v>2.6&&G.time-o.t0>.22||v>4.2&&G.time-o.t0>.1))o.end=Math.min(o.end,G.time+.12);
    // frappe terminée et joueur reparti en course : on rend la main à la course (sinon il glisse en pose de frappe, saccades au sprint)
    if((/^(pass|sideK|strike2?|strikeO|powerK)M?$/.test(o.n)&&G.time-o.t0>.3||/^gk(throw|drop)$/.test(o.n)&&!p.wu&&G.time-o.t0>.75)&&v>3)o.end=Math.min(o.end,G.time+.12);if(o.hold&&o.hold())o.end=Math.max(o.end,G.time+.15);{const tw=Math.max(0,Math.min(1,(G.time-o.t0)/.16,(o.end-G.time)/.22)),pw=m.owS??0;ow=tw<pw?Math.max(tw,pw-dt/.2):tw;if(G.time>o.end&&ow>.02&&!m.celQ){o.end=G.time+ow*.2}}if(m.celQ&&G.time>o.end-.2){const q=m.celQ;m.celQ=null;mxPlay(m,q,0,1,()=>G&&G.phase==='goal');ow=1}else if(G.time>o.end){o.a.stop();m.one=null;ow=0}else o.a.setEffectiveWeight(ow)}m.owS=ow;
  if(m.prv){const P=m.prv,w=P.w*(1-(G.time-P.t0)/.18);if(w<=0||P.a===(m.one&&m.one.a)){if(P.a!==(m.one&&m.one.a))P.a.stop();m.prv=null}else{P.a.setEffectiveWeight(w);ow=Math.min(1,ow+w*(1-ow))}}
  if(m.hm){m.owv=ow;m.vr=sp;hmLoco(p,m,v,dt,ow);const far=hooks.R3.tgt&&!m.one&&Math.abs(p.x-52.5-hooks.R3.tgt.x)>30;if(far){m.acc=(m.acc||0)+dt;if((m.fc=(m.fc||0)+1)%2)return;m.mixer.update(m.acc);m.acc=0}else{if(m.acc){dt+=m.acc;m.acc=0}m.mixer.update(dt)}hmPosture(p,m);gkHold(p,m);thrHold(p,m);return}
  const wI=clamp(1-v/1.1,0,1),wR=clamp((v-1.7)/1.7,0,1),wW=Math.max(0,1-wI-wR),ws=v>1&&v<5.5&&Math.abs(lat)>.55?Math.min(1,(Math.abs(lat)-.55)*3):0,k=(1-ow);
  A.idle.setEffectiveWeight(wI*k*(1-ws));A.walk.setEffectiveWeight(wW*k*(1-ws));A.run.setEffectiveWeight(wR*k*(1-ws));A.strafeL.setEffectiveWeight(lat>0?ws*k:0);A.strafeR.setEffectiveWeight(lat<0?ws*k:0);
  A.walk.timeScale=clamp(v/1.4,.5,1.6);A.run.timeScale=clamp(v/3.7,.7,1.9);A.strafeL.timeScale=A.strafeR.timeScale=clamp(v/3,.7,1.5);
  m.mixer.update(dt)}

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setHMDRP(v){ HMDRP = v; return v; }

export { MX, loadMX, prepMX, MXV1, MXV2, MXQ1, MXQ2, MXQ3, gkHold, thrHold, mxAim, HM, HMC, b64buf, HMLO, hmHeadFix, loadHM, prepHM, LOCO, HM2RUN, RUNV, RUNNOM, LOCOCAL, HMTS0, HMTS1, HMRUNMIN, HMDRP, HMKM, hmMirror, hmCalib, hmTS, ADBG, hmLoco, mxPlay, HLQ, hmBend, hmPosture, HMLEAN, HMRUN, pFoot, KFS, kickFoot, shotFoot, hmKickFoot, mxUpdate };
