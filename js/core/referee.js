/* Mode arbitre (décisions, VAR), enregistrement et ralentis. */
import { hooks, provideHooks } from './state.js';
import { $, clamp, dist, rnd } from './utils.js';
import { PH, PW } from '../config/constants.js';
import { G, cfg, other } from './state.js';
import { possess } from '../physics/ball.js';
import { R3 } from '../rendering/scene.js';
import { boo, com, hush, whistle } from '../audio/soundEngine.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get endReplay() { return endReplay; },
  get refAskOff() { return refAskOff; },
  get refInc() { return refInc; },
  get refKick() { return refKick; },
  get refPosAt() { return refPosAt; }
});

/* ---------- mode arbitre : principal, assistant (touche) ou arbitre vidéo ---------- */
var REFON=false;
const REFR={main:'Arbitre principal',line:'Arbitre assistant',var:'Arbitre vidéo (VAR)'};
const RCH={var:'VAR demandée',drop:'Balle à terre',resume:'Jeu repris',calm:'Pas de sanction',cyel:'Avertissement',cred:'Expulsion',none:'Pas de faute',adv:'Avantage',foul:'Faute',yellow:'Carton jaune',red:'Carton rouge',flag:'Drapeau levé (hors-jeu)',on:'Pas de hors-jeu',valid:'But accordé',annul:'But refusé',pen:'Penalty',nopen:'Pas de penalty',confirm:'Penalty confirmé',cancel:'Penalty annulé'};
const RKEY={var:'📺 Demander la VAR',drop:'Balle à terre',resume:'Reprendre le jeu',calm:'Le calmer, rien de plus',cyel:'🟨 Avertir',cred:'🟥 Expulser',none:'Laisser jouer',adv:'Avantage',foul:'Faute',yellow:'🟨 Jaune',red:'🟥 Rouge',flag:'🚩 Hors-jeu',on:'Laisser jouer',valid:'✔ But valable',annul:'✖ Refuser le but',pen:'Siffler penalty',nopen:'Rien à signaler',confirm:'✔ Confirmer',cancel:'✖ Annuler'};
function refInit(){G.ref={role:cfg.refRole||'main',q:null,buf:G.rb.buf,PL:G.rb.PL,recT:-9,n:0,pts:0,log:[],miss:[],pov:true,kk:null,lastPh:G.phase,pb:[],lastInc:-9,apply:null};G.ctl=[];refHud()}
function refHud(){const w=$('#wrap');let h=$('#refb');if(!G||!G.ref){if(h)h.remove();const q=$('#refq');if(q)q.remove();return}
  if(!h){h=document.createElement('div');h.id='refb';w.appendChild(h);h.addEventListener('click',e=>{if(!G||!G.ref)return;if(e.target.closest('#refPov')){G.ref.pov=!G.ref.pov;refHud()}else if(e.target.closest('#refWh'))refWhistle();else if(e.target.closest('#refBn'))refBench()})}
  const R=G.ref;h.innerHTML=`<b>${REFR[R.role]}</b><span>${R.n?`Décisions justes : ${R.log.filter(l=>l.ok===2).length}/${R.n}`:'Aucune décision pour l\'instant'}</span>${R.role!=='var'?`<button id="refPov" aria-pressed="${R.pov}">🎥<span class="lb"> ${R.pov?'Vue arbitre':'Vue TV'}</span></button>`:''}${R.role==='main'?'<button id="refWh">📣 Siffler</button><button id="refBn">🧑‍💼 Banc</button>':''}`}
// enregistrement continu des 20 dernières secondes pour les ralentis
function refRec(){const R=G.rb;if(G.time-R.recT<1/30)return;R.recT=G.time;const P=new Float32Array(R.PL.length*4);R.PL.forEach((p,i)=>{P[i*4]=p.x;P[i*4+1]=p.y;P[i*4+2]=p.fx;P[i*4+3]=p.fy});const b=G.ball;R.buf.push({t:G.time,P,b:[b.x,b.y,b.z]});R.ev=R.ev||[];R.PL.forEach((p,i)=>{if(p.anim&&p.anim!==p._ra){p._ra=p.anim;R.ev.push({t:p.anim.t??G.time,i,a:Object.assign({},p.anim)})}});while(R.ev.length&&G.time-R.ev[0].t>20)R.ev.shift();while(R.buf.length&&G.time-R.buf[0].t>20)R.buf.shift()}
function refAt(t){const B=G.rb.buf;if(!B.length)return null;let i=B.findIndex(f=>f.t>=t);if(i<0)return[B[B.length-1],B[B.length-1],0];if(i===0)return[B[0],B[0],0];const a=B[i-1],c=B[i];return[a,c,(t-a.t)/((c.t-a.t)||1)]}
function refPosAt(p,t){const r=refAt(t),i=G.rb.PL.indexOf(p);if(!r||i<0)return{x:p.x,y:p.y};const[a,c,k]=r;return{x:a.P[i*4]+(c.P[i*4]-a.P[i*4])*k,y:a.P[i*4+1]+(c.P[i*4+1]-a.P[i*4+1])*k}}
function refSave(){return{P:G.rb.PL.map(p=>[p.x,p.y,p.fx,p.fy,p.vx,p.vy]),b:[G.ball.x,G.ball.y,G.ball.z],offL:G.offL}}
function refRestore(s){G.rb.PL.forEach((p,i)=>{const v=s.P[i];p.x=v[0];p.y=v[1];p.fx=v[2];p.fy=v[3];p.vx=v[4];p.vy=v[5]});[G.ball.x,G.ball.y,G.ball.z]=s.b;G.offL=s.offL}
// rejoue les gestes (frappes, contrôles, plongeons) enregistrés entre deux instants du ralenti
function rpEv(t0,t1){const R=G.rb;if(!R||!R.ev||t1<=t0)return;for(const e of R.ev){if(e.t>t0&&e.t<=t1){const p=R.PL[e.i];if(!p)continue;rpEv.n=(rpEv.n||0)+1;p.anim=Object.assign({},e.a,{t:G.time+rpEv.n*1e-6,hold:null});if(p.m3)p.m3.lastA=null}}}
function refShow(t,dt){const r=refAt(t);if(!r)return;const[a,c,k]=r;G.rb.PL.forEach((p,i)=>{const j=i*4,x=a.P[j]+(c.P[j]-a.P[j])*k,y=a.P[j+1]+(c.P[j+1]-a.P[j+1])*k;p.vx=dt>0?(x-p.x)/dt:0;p.vy=dt>0?(y-p.y)/dt:0;if(Math.hypot(p.vx,p.vy)>12){p.vx=p.vy=0}p.x=x;p.y=y;const fx=a.P[j+2]+(c.P[j+2]-a.P[j+2])*k,fy=a.P[j+3]+(c.P[j+3]-a.P[j+3])*k,m=Math.hypot(fx,fy)||1;p.fx=fx/m;p.fy=fy/m});
  const b=G.ball;b.x=a.b[0]+(c.b[0]-a.b[0])*k;b.y=a.b[1]+(c.b[1]-a.b[1])*k;b.z=a.b[2]+(c.b[2]-a.b[2])*k}
// question posée au joueur : le jeu est figé, le ralenti tourne en boucle
function refAsk(q){const R=G.ref;if(R.q){(R.qq=R.qq||[]).push(q);return true}R.q=q;q.el=0;q.cam=q.cam||'tv';if(q.rp){q.save=refSave();q.rp.cur=q.rp.t0}hush();
  let el=$('#refq');if(!el){el=document.createElement('div');el.id='refq';$('#wrap').appendChild(el);el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!G||!G.ref||!G.ref.q)return;if(b.dataset.rc)refChoose(b.dataset.rc);else if(b.dataset.rcam){G.ref.q.cam=b.dataset.rcam;refQUI()}})}
  refQUI();$('#wrap').classList.add('rq');return true}
function refQUI(){const q=G.ref.q,el=$('#refq');if(!q||!el)return;const pad=hooks.PADN&&hooks.PADN()?['✕','○','□','△','R1','R2']:null;
  el.innerHTML=`<h3>${q.title}</h3>${q.cue?`<p>${q.cue}</p>`:''}<div class="rbt">${q.opts.map((k,i)=>`<button data-rc="${k}"><kbd>${pad?pad[i]:i+1}</kbd> ${RKEY[k]}</button>`).join('')}</div>${q.cams?`<div class="rcam">${q.cams.map(c=>`<button data-rcam="${c[0]}" aria-pressed="${q.cam===c[0]}">${c[1]}</button>`).join('')}${pad?'<small>L1 : changer de caméra</small>':''}</div>`:''}${q.tl?'<div class="rtim"><i></i></div>':''}`;el.classList.remove('hidden')}
function refChoose(k){const R=G.ref,q=R.q;if(!q)return;if(q.save)refRestore(q.save);R.q=null;
  if(k==='var'){$('#refq').classList.add('hidden');$('#wrap').classList.remove('rq');const v=Object.assign({},q,{opts:q.opts.filter(o=>o!=='var'),tl:0,el:0,save:null,title:'📺 VAR · '+q.title,cue:'Revois l\'action avec les caméras, sans limite de temps, puis décide.',cams:q.cams||[['tv','TV'],['top','Vue du dessus']].concat(q.line!=null?[['line','Ligne de hors-jeu']]:[]),cam:'tv',rp:q.rp?{t0:q.rp.t0-1,t1:q.rp.t1}:null,slow:.4});hooks.banner('Vérification VAR','L\'arbitre consulte la vidéo',1.6);refAsk(v);return}$('#refq').classList.add('hidden');$('#wrap').classList.remove('rq');if(G.offL&&q.line!=null)G.offL=null;
  if(q.noscore){$('#refq').classList.add('hidden');$('#wrap').classList.remove('rq');try{q.done(k)}catch(e){console.error(e)}return}
  const sc=q.score?q.score(k):(k===q.truth?2:0);R.n++;R.pts+=sc;R.log.push({t:hooks.clk(),txt:q.title.replace(/<[^>]+>/g,''),me:RCH[k],good:RCH[q.truth],ok:sc,why:q.why||''});
  refFb(sc,q,k);refHud();try{q.done(k)}catch(e){console.error(e)}if(!R.q&&R.qq&&R.qq.length)refAsk(R.qq.shift())}
function refFb(sc,q,k){let el=$('#reff');if(!el){el=document.createElement('div');el.id='reff';$('#wrap').appendChild(el)}
  el.className=sc===2?'ok':sc===1?'mid':'ko';el.innerHTML=sc===2?`✔ Bonne décision${q.why?`<small>${q.why}</small>`:''}`:sc===1?`≈ Presque : il fallait « ${RCH[q.truth]} »<small>${q.why||''}</small>`:`✖ Il fallait : « ${RCH[q.truth]} »<small>${q.why||''}</small>`;
  clearTimeout(refFb.t);refFb.t=setTimeout(()=>el.className='hidden',sc===2?2200:4200)}
function refTick(dt){const R=G.ref,q=R.q;if(!q&&!G.paused&&R.role==='main'){const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).filter(Boolean)[0];if(gp){const x=gp.buttons[0]&&gp.buttons[0].pressed,t=gp.buttons[3]&&gp.buttons[3].pressed;if(x&&!R.pb[0])refWhistle();if(t&&!R.pb[3])refBench();R.pb[0]=x;R.pb[3]=t}}
  if(!q||G.paused)return;q.el+=dt;
  if(q.rp){const rp=q.rp,sp=q.slow||.45,c0=rp.cur;rp.cur+=dt*sp;rpEv(c0,Math.min(rp.cur,rp.t1));if(rp.cur>rp.t1+.9)rp.cur=rp.t0;refShow(Math.min(rp.cur,rp.t1),dt*sp);if(q.line!=null){const p=q.hl;const pp=p?refPosAt(p,q.lineT):null;G.offL=q.cam==='line'||R.role!=='var'?null:{x:q.line,px:pp?pp.x:q.line,py:pp?pp.y:34,t:G.time};if(R.role==='var'&&q.cam==='line'&&pp)G.offL={x:q.line,px:pp.x,py:pp.y,t:G.time}}}
  if(q.tl){const f=$('#refq .rtim i');if(f)f.style.width=Math.max(0,100-q.el/q.tl*100)+'%';if(q.el>q.tl){refChoose(q.def);return}}
  const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).filter(Boolean)[0];if(gp){const map=[0,1,2,3,5,7];map.forEach((bi,i)=>{const on=gp.buttons[bi]&&gp.buttons[bi].pressed;if(on&&!R.pb[bi]&&q.el>.35&&q.opts[i])refChoose(q.opts[i]);R.pb[bi]=on});const l1=gp.buttons[4]&&gp.buttons[4].pressed;if(l1&&!R.pb[4]&&q.cams){const i=q.cams.findIndex(c=>c[0]===q.cam);q.cam=q.cams[(i+1)%q.cams.length][0];refQUI()}R.pb[4]=l1}}
document.addEventListener('keydown',e=>{if(!G||!G.ref)return;const q=G.ref.q;if(q&&!G.paused){const n=parseInt(e.key,10);if(n>=1&&n<=q.opts.length&&q.el>.3){refChoose(q.opts[n-1]);e.preventDefault()}else if(e.code==='KeyC'&&q.cams){const i=q.cams.findIndex(c=>c[0]===q.cam);q.cam=q.cams[(i+1)%q.cams.length][0];refQUI()}}else if(!q&&e.code==='KeyV'&&G.ref.role!=='var'){G.ref.pov=!G.ref.pov;refHud()}else if(!q&&!G.paused&&G.ref.role==='main'&&(e.code==='Space'||e.code==='KeyB')){e.preventDefault();e.code==='Space'?refWhistle():refBench()}});
// appelé à chaque pas de simulation
function refStep(){const R=G.ref;
  if(R.role==='var'){
    if(G.phase==='goal'&&R.pg&&G.time-G.goalT>1.3){const tm=R.pg;R.pg=null;refVarGoal(tm)}
    else if(R.lastPh==='play'&&G.phase!=='play'&&G.phase!=='goal'){const m=R.miss.find(x=>(x.type==='pen'||x.type==='nopen')&&G.time-x.t<40);R.miss=R.miss.filter(x=>x.type==='off'&&G.time-x.t<15);if(m)refVarPen2(m)}}
  if(R.role==='main'&&G.phase==='goal'&&R.pg&&G.time-G.goalT>1){const tm=R.pg;R.pg=null;refVarGoal(tm,true)}
  R.lastPh=G.phase}
// ----- arbitre principal -----
function refTruth(f,v,c){const tm=f.team,att=v.team,pen=hooks.foulPen(f,v),gx=att.dir>0?PW:0,dG=Math.hypot(gx-v.x,34-v.y),va=att.dir>0?v.x:PW-v.x;let between=0;for(const o of tm.pl){if(o===f||o.role==='GK')continue;if((att.dir>0?o.x:PW-o.x)>va)between++}
  let t,why;
  if(c.type==='gk'){t='foul';why='Charge sur le gardien qui va prendre le ballon : faute.'}
  else if(c.type==='slide'){if(c.ball&&!c.behind){t='none';why='Tacle glissé qui prend le ballon en premier, de face ou de côté : pas de faute.'}else if(c.ball){t='yellow';why='Ballon touché, mais tacle glissé par derrière : imprudent, carton jaune.'}else if(c.behind){t='red';why='Tacle glissé par derrière sans toucher le ballon : jeu dangereux, carton rouge.'}else{t='yellow';why='Tacle glissé qui manque le ballon et fauche le joueur : carton jaune.'}}
  else{if(c.ball&&!c.behind){t='none';why='Le défenseur joue le ballon, contact normal : pas de faute.'}else if(c.ball){t='foul';why='Il touche le ballon mais pousse par derrière : faute.'}else if(c.behind){t='yellow';why='Tacle par derrière sans jouer le ballon : carton jaune.'}else{t='foul';why='Le défenseur manque le ballon et accroche le joueur : faute.'}}
  const dogso=t!=='none'&&dG<30&&between===0&&va>60;
  if(dogso&&!pen&&t!=='red'){t='red';why+=' Mais c\'était le dernier défenseur devant une occasion nette : carton rouge.'}
  else if(dogso&&pen&&t==='foul'){t='yellow';why+=' Dernier défenseur dans la surface : penalty et carton jaune.'}
  if(pen&&t!=='none')why+=' Faute dans la surface : penalty.';
  const b=G.ball,mates=att.pl.filter(q=>q!==v&&dist(q,b)<4).length,adv=t!=='none'&&t!=='red'&&!pen&&va>52&&(b.owner?b.owner.team===att:mates>0);
  return{t,why,pen,adv,dogso}}
function refInc(f,v,c,force){const R=G.ref;if(!R||R.role!=='main'||R.apply||R.q||G.phase!=='play'||v.role==='GK'&&c.type!=='gk')return false;
  if(!force&&G.time-R.lastInc<7)return false;R.lastInc=G.time;
  const T=refTruth(f,v,c),cues=[c.type==='slide'?'Tacle glissé':c.type==='gk'?'Contact avec le gardien':'Tacle debout',c.behind?'par derrière':'de face ou de côté',c.type==='gk'?'':c.ball?'ballon touché':'ballon manqué'];if(T.pen)cues.push('dans la surface');if(T.dogso)cues.push('dernier défenseur');
  v.anim={n:'fallen',t:G.time,hold:()=>G&&G.ref&&G.ref.q};
  const opts=T.pen?['none','foul','yellow','red','var']:['none','adv','foul','yellow','red','var'];
  return refAsk({kind:'foul',title:`${f.name} sur ${v.name}`,cue:cues.filter(Boolean).join(' · '),opts,truth:T.t,def:'none',tl:8,why:T.why,rp:{t0:G.time-2.4,t1:G.time+.05},
    score:k=>{if(k===T.t)return 2;if(k==='adv')return T.adv?(T.t==='foul'?2:1):0;if(T.t==='none'||k==='none')return 0;if(k==='red'||T.t==='red')return 0;return 1},
    done:k=>{if(k==='none'){v.stun=Math.min(v.stun,.3);v.anim=null;return}
      if(k==='adv'){v.stun=0;v.anim=null;G.advT=G.time;whistle(1,.08);hooks.banner('Avantage',`Pour ${v.team.T.n}`,1.3);com('adv',{tm:v.team,p:f});return}
      R.apply={card:k==='foul'?null:k};try{hooks.foul(f,v,k==='red'?2:k==='yellow'?1:0)}finally{R.apply=null}}})}
// ----- arbitre assistant -----
function refKick(p){const R=G.ref;if(!R)return;const spT=p.locked?G.spType:null;if(spT==='throw'||spT==='corner'||spT==='gk'){R.kk=null;return}
  const tm=p.team,d=tm.dir,opp=other(tm),xs=opp.pl.map(o=>d>0?o.x:PW-o.x).sort((a,c)=>c-a),line=xs.length>1?xs[1]:0,bA=d>0?G.ball.x:PW-G.ball.x,mg=new Map();
  for(const m of tm.pl){if(m===p)continue;const a=d>0?m.x:PW-m.x;if(a>52.5)mg.set(m,a-Math.max(line,bA))}
  R.kk={t:G.time,tm,p,line:d>0?Math.max(line,bA):PW-Math.max(line,bA),mg}}
function refAskOff(p,isOff){const R=G.ref,kk=R.kk;if(!kk)return false;const t=kk.t,m=kk.mg.get(p)||0;R.kk=null;
  const why=isOff?`Au moment de la passe, ${p.name} était devant l'avant-dernier défenseur (${m.toFixed(1)} m) : hors-jeu.`:`Au moment de la passe, ${p.name} était ${m>0?'au niveau':'en retrait'} de l'avant-dernier défenseur : pas de hors-jeu.`;
  return refAsk({kind:'off',title:`Hors-jeu de ${p.name} ?`,cue:`Passe de ${kk.p.name}. Regarde le moment de la passe : l'attaquant est-il plus près du but que l'avant-dernier défenseur ?`,opts:['flag','on'],truth:isOff?'flag':'on',def:'on',tl:9,why,line:kk.line,lineT:t,hl:p,slow:.6,rp:{t0:t-1.4,t1:t},cam:'line',
    done:k=>{if(k==='flag'){R.apply=1;try{hooks.offside(p)}finally{R.apply=null}}else{G.ball.offs=null;possess(p)}}})}
// ----- arbitre vidéo -----
function refVarGoal(tm,main){const R=G.ref,m=R.miss.find(x=>x.type==='off'&&x.tm===tm&&G.time-x.t<16);R.miss=[];
  const why=m?`${m.p.name} était hors-jeu de ${m.mg.toFixed(1)} m au départ de l'action : le but doit être refusé.`:'Rien d\'irrégulier dans l\'action : le but est valable.';
  refAsk({kind:'goal',title:main?`But de ${tm.T.n} : tu l'accordes ?`:'Vérification VAR : but',cue:main?'Regarde l\'action : y avait-il hors-jeu au départ ? Tu peux aussi demander la VAR.':'Repasse l\'action (caméras ci-dessous) : hors-jeu au départ de l\'action ?',opts:main?['valid','annul','var']:['valid','annul'],tl:main?12:0,def:'valid',truth:m?'annul':'valid',why,line:m?m.line:null,lineT:m?m.t:null,hl:m?m.p:null,slow:.5,
    rp:m?{t0:m.t-2,t1:m.t+.4}:{t0:G.goalT-6,t1:G.goalT},cams:main?null:[['tv','TV'],['top','Vue du dessus'],['line','Ligne de hors-jeu']],
    done:k=>{if(k!=='annul')return;const op=other(tm);tm.score--;if(G.goals)G.goals.pop();G.cel=null;G.celP=null;G.ccp=null;G.phase='dead';G.phaseT=1.6;whistle(1,.3);hooks.crowdMood(op,3);hooks.crowdMood(tm,5);
      hooks.banner('But refusé',`${main?'Décision de l\'arbitre':'Décision VAR'} · ${m?'hors-jeu':'faute'}`,2.4);refReact(tm,3);const x=m?m.x:(tm.dir>0?PW-11:11),y=m?m.y:34;G.next=()=>hooks.setPiece(op,m?'ifree':'free',clamp(x,1,PW-1),clamp(y,1,PH-1))}})}
function refVarPen(tr,t0,att,def,x,y,nx,card,f){refAsk({kind:'pen',title:'Vérification VAR : penalty',cue:'L\'arbitre a sifflé penalty. Repasse l\'action : y a-t-il vraiment faute ?',opts:['confirm','cancel'],truth:tr,slow:.5,
    why:tr==='confirm'?'Le défenseur fauche l\'attaquant dans la surface : penalty.':'L\'attaquant se laisse tomber, le défenseur joue le ballon : pas de penalty.',rp:{t0:t0-2.4,t1:t0+.2},cams:[['tv','TV'],['top','Vue du dessus']],
    done:k=>{if(k==='confirm'){nx();return}if((card==='yellow'||f.yc>=2)&&f.yc){f.yc--;def.st.yc--}G.cardShow=null;hooks.banner('Penalty annulé','Décision VAR',2);hooks.setPiece(def,'free',clamp(x,1,PW-1),clamp(y,1,PH-1))}})}
function refVarPen2(m){refAsk({kind:'pen2',title:'Vérification VAR : action dans la surface',cue:`Contact entre ${m.f.name} et ${m.v.name} dans la surface, l'arbitre n'a rien sifflé. Faut-il un penalty ?`,opts:['pen','nopen'],truth:m.type==='pen'?'pen':'nopen',slow:.5,
    why:m.type==='pen'?'Le défenseur ne touche pas le ballon et fauche l\'attaquant : penalty oublié.':'Le défenseur joue le ballon proprement : pas de penalty.',rp:{t0:m.t-2.4,t1:m.t+.3},cams:[['tv','TV'],['top','Vue du dessus']],
    done:k=>{if(k!=='pen')return;hooks.banner('Penalty !','Décision VAR',2);whistle(1,.4);G.phase='dead';G.phaseT=1.2;G.next=()=>hooks.setPiece(m.tm,'pen')}})}
function refSummary(){const R=G.ref;if(!R)return'';const note=R.n?Math.round(R.pts/(R.n*2)*100)/10:null;
  return`<h3 style="margin:.6em 0 .2em">${REFR[R.role]} · note ${note==null?'—':note+'/10'}</h3><p class="keys">${R.n?`${R.log.filter(l=>l.ok===2).length} bonnes décisions sur ${R.n}`:'Aucune décision à prendre pendant ce match.'}</p>${R.log.length?`<table class="st reflog">${R.log.slice(-12).map(l=>`<tr><td>${l.t}</td><td>${l.txt}<small>Toi : ${l.me}${l.ok===2?'':` · juste : ${l.good}`}</small></td><td>${l.ok===2?'✔':l.ok?'≈':'✖'}</td></tr>`).join('')}</table>`:''}`}

// coup de sifflet libre de l'arbitre principal
function refWhistle(){const R=G.ref;if(!R||R.q||G.phase!=='play'||G.paused)return;whistle(1,.3);const o=G.ball.owner;
  if(o){let best=null,bd=1.9;for(const q of other(o.team).pl){const d=dist(q,o);if(d<bd&&q.role!=='GK'){bd=d;best=q}}
    if(best){const bh=(o.fx*(best.x-o.x)+o.fy*(best.y-o.y))/(bd||1)<-.3;R.lastInc=-9;if(refInc(best,o,{type:best.slide>0?'slide':'stand',ball:!bh,behind:bh},true))return}}
  refAsk({kind:'stop',title:'Coup de sifflet',cue:'Aucun contact près du ballon. Tu arrêtes le jeu ou tu le laisses repartir ?',opts:['resume','drop'],truth:'resume',def:'resume',tl:8,noscore:1,
    done:k=>{if(k!=='drop')return;const tm=G.ball.owner?G.ball.owner.team:(G.ball.lastTeam||G.A),b=G.ball;b.owner=null;b.vx=b.vy=b.vz=0;G.phase='dead';G.phaseT=1.2;hooks.banner('Balle à terre',`Pour ${tm.T.n}`,1.4);G.next=()=>hooks.setPiece(tm,'ifree',clamp(b.x,2,PW-2),clamp(b.y,2,PH-2))}})}
// sélectionneurs : colère qui monte après les décisions contraires
function coachSt(tm){G.coach=G.coach||[{a:0,w:0,out:0},{a:0,w:0,out:0}];return G.coach[tm===G.A?0:1]}
function refBench(){const R=G.ref;if(!R||R.q||G.paused)return;const L=G.teams.map(t=>[t,coachSt(t)]).filter(x=>!x[1].out).sort((a,c)=>c[1].a-a[1].a);if(!L.length)return;const[tm,c]=L[0];
  const truth=c.a>.72&&c.w?'cred':c.a>.45?'cyel':'calm',why=truth==='cred'?'Il continue de protester alors qu\'il a déjà été averti : expulsion.':truth==='cyel'?'Il proteste de façon répétée contre tes décisions : avertissement.':'Il est calme, aucune raison de le sanctionner.';
  refAsk({kind:'bench',title:`Sélectionneur de ${tm.T.n}`,cue:c.a>.45?'Il gesticule au bord de sa zone technique et conteste tes décisions.':'Il suit le match depuis sa zone technique.',opts:c.w?['calm','cred']:['calm','cyel','cred'],truth,def:'calm',tl:8,why,
    done:k=>{if(k==='cyel'){c.w=1;c.a*=.4;G.cardShow={c:'#ffd400',t:G.time};hooks.banner('Avertissement',`Sélectionneur de ${tm.T.n}`,1.8)}else if(k==='cred'){c.out=1;c.a=0;G.cardShow={c:'#e0161b',t:G.time};hooks.banner('Sélectionneur expulsé',`${tm.T.n} · il part en tribune`,2.2);boo()}}})}
// réactions aux décisions : joueurs qui protestent, banc, public
function refReact(tm,lvl){if(!G||!tm)return;const c=coachSt(tm);if(!c.out){c.a=Math.min(1,c.a+[0,.12,.25,.4][lvl]);if(c.a>.45&&rnd()<.5)G.skTxt={p:tm.pl[0],txt:`Le banc de ${tm.T.n} proteste`,t:G.time}}
  if(tm===G.A||tm===G.B&&!G.A.human)try{if(lvl>=2||rnd()<.4)boo()}catch(e){}
  if(lvl>=2||rnd()<.35){const r=R3.refs&&R3.refs[0],rx=r?r.x:G.ball.x,ry=r?r.y:G.ball.y;const L=tm.pl.filter(p=>p.role!=='GK').sort((a,b)=>Math.hypot(a.x-rx,a.y-ry)-Math.hypot(b.x-rx,b.y-ry)).slice(0,lvl>=2?3:1);G.prot={S:new Set(L),until:G.time+(lvl>=2?2.6:1.6),rx,ry}}}
function protStep(p){const P=G.prot,dx=P.rx-p.x,dy=P.ry-p.y,d=Math.hypot(dx,dy)||1;if(d>1.7){const v=Math.min(3.2,(d-1.7)*2);p.dvx=dx/d*v;p.dvy=dy/d*v}p.fx=dx/d;p.fy=dy/d;if(d<2.4&&!p.protA){p.protA=1;p.anim={n:'clap',t:G.time}}}
function coachTick(dt){if(!G.coach)return;for(const[i,c]of G.coach.entries()){c.a=Math.max(0,c.a-dt*.025);if(!(G.ref&&G.ref.role==='main')&&!c.out&&c.a>.9){const tm=G.teams[i];if(!c.w){c.w=1;c.a=.4;hooks.banner('Avertissement',`Sélectionneur de ${tm.T.n}`,1.6)}else{c.out=1;hooks.banner('Sélectionneur expulsé',tm.T.n,2)}}}}

/* ---------- TV2 : ralenti de but cinématique, deux angles, passable ----------
   Angle 1 (0,45x) : caméra basse au ras de la pelouse dans le dos / côté du buteur, de la prise d'élan au départ du ballon.
   Angle 2 (0,25x) : coupure 0,8 s avant l'entrée du ballon vers une caméra poteau juste à côté du but (filets qui gonflent).
   Temps en secondes de jeu (G.time) : gt = but, kt = dernière frappe (b.kt), bornée si inconnue ou trop ancienne. */
/* TV4 : entrée du ralenti derrière un volet aux couleurs de l'équipe qui a marqué (la coupure se fait écran couvert) */
function startReplay(nx){const B=G.rb&&G.rb.buf;if(!B||B.length<30||!R3.ok){nx();return}
  if(hooks.tvWipe){G.phaseT=99;const g0=G;hooks.tvWipe(G.cel,()=>{if(G===g0&&G.phase==='goal')startReplayNow(nx)},'RALENTI');return}startReplayNow(nx)}
function startReplayNow(nx){const gt=G.goalT,B=G.rb&&G.rb.buf;
  const gx=G.rpGx,b=G.ball;let kt=b.kt;if(kt==null||kt>gt-.05||gt-kt>3.5)kt=gt-1;
  const cut=Math.max(kt+.12,gt-.8),t0=Math.max(kt-1.7,B[0]&&B[0].t!=null?B[0].t:kt-1.7),sh=b.touch||b.kicker||null;
  G.rpS={segs:[{t0,t1:cut,sp:.45,cam:'low'},{t0:cut,t1:gt+.7,sp:.25,cam:'post'}],k:0,cur:t0,save:refSave(),nx,gx,el:0,cp:null,cl:null,kt,sh,gy:clamp(b.y,30.4,37.6)};
  G.phase='replay';G.phaseT=99;rpClr();$('#ban').classList.add('hidden');let el=$('#rpb');if(!el){el=document.createElement('div');el.id='rpb';$('#wrap').appendChild(el);el.addEventListener('click',e=>{e.stopPropagation();if(G&&!G.paused&&!document.body.classList.contains('modal'))endReplay()})}
  el.innerHTML='<b>RALENTI</b><span>'+(hooks.TOUCH?'Touche pour passer':'Passe, Tir ou Start pour passer')+'</span>';el.classList.remove('hidden');G.rpS.pb=padPressed();
  /* habillage : le badge LIVE du logo F2A en coin devient RALENTI le temps du replay */const lv=$('#mlogo .live');if(lv){G.rpS.lv=lv.innerHTML;lv.innerHTML='<i></i>RALENTI'}}
function rpClr(){for(const tm of G.teams)for(const p of tm.pl){const m=p.m3;if(m&&m.one){try{m.one.a.stop()}catch(e){}m.one=null}if(m)m.celQ=null}}
function padPressed(){const gp=(navigator.getGamepads?[...navigator.getGamepads()]:[]).filter(Boolean);return gp.some(g=>g.buttons.some(b=>b&&b.pressed))}
/* TV4 : retour au jeu (vers le coup d'envoi) derrière un volet ; S.out évite un double déclenchement pendant le volet */
function endReplay(){const S=G&&G.rpS;if(!S||S.out)return;if(hooks.tvWipe){S.out=1;const g0=G;hooks.tvWipe(G.cel,()=>{if(G===g0&&G.rpS===S)endReplayNow()},'LIVE');return}endReplayNow()}
function endReplayNow(){const S=G&&G.rpS;if(!S)return;G.rpS=null;{const lv=$('#mlogo .live');if(lv&&S.lv!=null)lv.innerHTML=S.lv}refRestore(S.save);rpClr();const el=$('#rpb');if(el)el.classList.add('hidden');G.phase='goal';S.nx()}
function replayTick(dt){const S=G.rpS;if(!S||G.paused||S.out)return;S.el+=dt;const g=S.segs[S.k],c0=S.cur;S.cur+=dt*g.sp;rpEv(c0,Math.min(S.cur,g.t1));
  {const pp=padPressed();if(pp&&!S.pb&&S.el>.4){endReplay();return}S.pb=pp}
  if(S.cur>g.t1){S.k++;if(S.k>=S.segs.length){S.k=S.segs.length-1;S.cur=S.segs[S.k].t1;endReplay();return}S.cur=S.segs[S.k].t0;S.cp=null}
  refShow(Math.min(S.cur,S.segs[S.k].t1),dt*g.sp)}
document.addEventListener('keydown',e=>{if(G&&G.rpS&&!G.paused&&!document.body.classList.contains('modal')&&e.code!=='Escape'){e.preventDefault();endReplay()}},true);
{const subK=e=>{if(G&&G.phase==='sub'&&G.subS&&!G.paused&&!document.body.classList.contains('modal')&&G.time-G.subS.t0>1){if(e.type==='keydown'&&(e.code==='Escape'||e.code==='KeyP'))return;if(e.type==='pointerdown'&&!(e.target.closest&&e.target.closest('#wrap')))return;G.subSkip=1}};document.addEventListener('keydown',subK,true);document.addEventListener('pointerdown',subK)}
document.addEventListener('pointerdown',e=>{if(G&&G.rpS&&!G.paused&&!document.body.classList.contains('modal')&&!(e.target.closest&&e.target.closest('#ov'))&&e.target.closest&&e.target.closest('#wrap'))endReplay()});

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setREFON(v){ REFON = v; return v; }

export { REFON, REFR, RCH, RKEY, refInit, refHud, refRec, refAt, refPosAt, refSave, refRestore, rpEv, refShow, refAsk, refQUI, refChoose, refFb, refTick, refStep, refTruth, refInc, refKick, refAskOff, refVarGoal, refVarPen, refVarPen2, refSummary, refWhistle, coachSt, refBench, refReact, protStep, coachTick, startReplay, rpClr, padPressed, endReplay, replayTick };
