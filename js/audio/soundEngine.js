/* Son : ambiance du stade, chants, bruitages, voix des commentateurs (speechSynthesis). */
import { hooks, provideHooks } from '../core/state.js';
import { clamp, rnd } from '../core/utils.js';
import { PW } from '../config/constants.js';
import { G, cfg, other } from '../core/state.js';

/* noms lus par des modules de couche inférieure via state.hooks (accès paresseux : pas de dépendance circulaire) */
provideHooks({
  get com() { return com; },
  get comNarr() { return comNarr; },
  get comPass() { return comPass; },
  get ooh() { return ooh; },
  get pick() { return pick; },
  get sfxKick() { return sfxKick; },
  get sfxPost() { return sfxPost; },
  get skillReact() { return skillReact; }
});

/* ---------- audio ---------- */
/* AC : sons du jeu (événements, chants, voix), gelés pendant la pause. AA : ambiance du stade, qui continue en sourdine. */
let AC=null,AA=null,snd=true,crowd=null,NB=null,EV=null,gele=false;
function audio(){try{if(AC&&!SB.st)loadSB();if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;AA=new (window.AudioContext||window.webkitAudioContext)()}if(AC.state!=='running'&&!gele)AC.resume();if(AA.state!=='running')AA.resume()}catch(e){AC=AA=null}}
/* sortie commune des sons du jeu : la couper arrête d'un coup tout ce qui joue ou reste programmé */
function sortie(){if(!EV){EV=AC.createGain();EV.connect(AC.destination)}return EV}
/* retardateur compté avec les images du match : il s'arrête avec la pause et meurt avec le match */
let FILE=[];
function apres(s,f){if(G)FILE.push({g:G,r:s,f})}
function sonTick(dt){if(!G||G.paused||!FILE.length)return;
  const pret=[];FILE=FILE.filter(e=>{if(e.g!==G)return false;if((e.r-=dt)>0)return true;pret.push(e);return false});for(const e of pret)try{e.f()}catch(x){}}
/* pause : fondu de quelques millisecondes puis gel ; à la reprise chaque son repart d'où il en était, sans être rejoué */
function sonPause(on){gele=on;if(!AC)return;try{const t=AC.currentTime,g=sortie().gain;g.cancelScheduledValues(t);g.setTargetAtTime(on?0:1,t,.012);
    if(on)setTimeout(()=>{if(gele&&AC)AC.suspend()},60);else if(AC.state!=='running')AC.resume();
    if(crowd&&crowd.out)crowd.out.gain.setTargetAtTime(on?.25:1,AA.currentTime,.3)}catch(e){}}
/* changement de match, sortie vers les menus ou son coupé : plus rien de l'ancien match ne joue ni ne reste en attente */
function sonRaz(){FILE=[];gele=!!(G&&G.paused);DYN.ten=DYN.boost=0;DYN.goalT=DYN.nm=null;if(!AC)return;try{if(EV)EV.disconnect();if(!gele&&AC.state!=='running')AC.resume()}catch(e){}EV=REV=null}
let REV=null,REVA=null,IRB=null; // réverbération des sons du jeu, celle de l'ambiance, et leur réponse commune (calculée une fois)
function bus(C=AC){if(!C)return null;const amb=C===AA,fin=amb?C.destination:sortie();let R=amb?REVA:REV;if(!R){try{if(!IRB){const L=AC.sampleRate*2.6|0;IRB=AC.createBuffer(2,L,AC.sampleRate);for(let c=0;c<2;c++){const d=IRB.getChannelData(c);for(let i=0;i<L;i++)d[i]=(rnd()*2-1)*Math.pow(1-i/L,3.2)*(i<AC.sampleRate*.02?0:1)}}
  const cv=C.createConvolver();cv.buffer=IRB;const wet=C.createGain();wet.gain.value=.55;const inp=C.createGain();const dry=C.createGain();dry.gain.value=.8;inp.connect(dry);dry.connect(fin);inp.connect(cv);cv.connect(wet);wet.connect(fin);R=inp}catch(e){R=fin}if(amb)REVA=R;else REV=R}return R}
function noise(t0,dur,freq,q,g0,type,dst){if(!AC||!snd)return null;const s=AC.createBufferSource();s.buffer=NB;s.loop=true;s.loopStart=rnd();const f=AC.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(dst||bus());s.start(t0,rnd()*1.5);if(dur)s.stop(t0+dur);return g}
/* voix de foule : choeur à formants (chants originaux, synthétisés) */
const VOW={a:[800,1150,2900],o:[450,800,2830],e:[400,2000,2550],i:[300,2300,3000],u:[330,700,2500],é:[480,1800,2600]};
function choir(seq,t0,vol,nv){if(!AC||!snd)return;const out=AC.createGain();out.gain.value=vol*.8;out.connect(bus());const lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2500;lp.connect(out);
  const fm=[0,1,2].map(i=>{const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=[6,8,9][i];const g=AC.createGain();g.gain.value=[1,.55,.2][i];f.connect(g);g.connect(lp);return f});
  let t=t0;for(const[fr,d,v]of seq){if(fr&&v){const F=VOW[v]||VOW.a;fm.forEach((f,i)=>f.frequency.setTargetAtTime(F[i],t,.03));
      for(let k=0;k<(nv||12);k++){const o=AC.createOscillator(),g=AC.createGain(),vb=AC.createOscillator(),vg=AC.createGain();o.type='sawtooth';const oct=k%4===0?.5:1;o.frequency.value=fr*oct*Math.pow(2,(rnd()-.5)*.09);vb.frequency.value=4.5+rnd()*2;vg.gain.value=fr*.012;vb.connect(vg);vg.connect(o.frequency);
        const st=t+rnd()*.07,en=t+d*(.82+rnd()*.12);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.09,st+.06);g.gain.setValueAtTime(.09,Math.max(st+.07,en-.08));g.gain.linearRampToValueAtTime(0,en);o.connect(g);g.connect(fm[0]);g.connect(fm[1]);g.connect(fm[2]);o.start(st);vb.start(st);o.stop(en+.05);vb.stop(en+.05)}
      const n=noise(t,d,F[0],1.2,0,'bandpass');if(n){n.gain.linearRampToValueAtTime(.05*vol*14,t+.05);n.gain.setValueAtTime(.05*vol*14,t+d*.8);n.gain.linearRampToValueAtTime(0,t+d*.95)}}
    t+=d}return t}
function clapAt(t,v){const g=noise(t,.09,1900,.6,0,'bandpass');if(g){g.gain.setValueAtTime(.3*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.08)}}
function shout(){if(!AC||!snd)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),pn=AC.createStereoPanner?AC.createStereoPanner():null,F=VOW[pick(['a','o','e','é'])],fr=150+rnd()*170;o.type='sawtooth';o.frequency.setValueAtTime(fr,t);o.frequency.linearRampToValueAtTime(fr*(rnd()<.5?1.25:.8),t+.4);
  const f1=AC.createBiquadFilter(),f2=AC.createBiquadFilter();f1.type=f2.type='bandpass';f1.frequency.value=F[0];f2.frequency.value=F[1];f1.Q.value=f2.Q.value=7;const d=.25+rnd()*.5;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.025,t+.04);g.gain.setValueAtTime(.025,t+d);g.gain.linearRampToValueAtTime(0,t+d+.1);
  o.connect(f1);o.connect(f2);f1.connect(g);f2.connect(g);let last=g;if(pn){pn.pan.value=rnd()*1.6-.8;g.connect(pn);last=pn}last.connect(bus());o.start(t);o.stop(t+d+.15)}
function sfxKick(p){if(!AC||!snd)return;const id=p>.68?'k3':p>.34?'k1':'k2';if(SB[id]){sbPlay(id,.18+.55*p,{rate:.92+rnd()*.16,dry:1});return}const t=AC.currentTime,g=noise(t,.12,700,.8,0,'lowpass');g.gain.setValueAtTime(.5*p,t);g.gain.exponentialRampToValueAtTime(.001,t+.1)}
function sfxPost(){/* TV1 : impact sur le poteau = secousse caméra + vibration manette (même son coupé) */try{hooks.triggerCameraShake&&hooks.triggerCameraShake(.55,.35)}catch(e){}crowdBoost(.6);if(!AC||!snd)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.frequency.value=1250;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g);g.connect(sortie());o.start(t);o.stop(t+.5)}
function whistle(n=1,len=.32){if(!AC||!snd)return;let t=AC.currentTime;for(let i=0;i<n;i++){const o=AC.createOscillator(),l=AC.createOscillator(),lg=AC.createGain(),g=AC.createGain();o.frequency.value=2900;l.frequency.value=38;lg.gain.value=140;l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.02);g.gain.setValueAtTime(.12,t+len);g.gain.linearRampToValueAtTime(0,t+len+.05);o.connect(g);g.connect(sortie());o.start(t);l.start(t);o.stop(t+len+.1);l.stop(t+len+.1);t+=len+.18}}
function cheer(big){if(!AC||!snd)return;const t=AC.currentTime,L=big?6:3.2;for(const[fq,q,v]of[[350,.6,.3],[900,.6,.35],[2200,.9,.14]]){const g=noise(t,L,fq,q);if(g){g.gain.linearRampToValueAtTime(v,t+.3);g.gain.setValueAtTime(v*.85,t+L*.45);g.gain.exponentialRampToValueAtTime(.001,t+L)}}
  if(big){for(let i=0;i<14;i++)apres(rnd()*3.5,shout);const tt=t+.15;choir([[330,1.6,'a'],[0,.1],[294,1.3,'o']],tt,.035,16)}}
function crowdOn(on){if(crowd){try{crowd.s.stop();crowd.s2&&crowd.s2.stop();crowd.l&&crowd.l.stop();crowd.r&&crowd.r.stop()}catch(e){}crowd=null}if(!on||!AA||!snd)return;
  const g=AA.createGain();g.gain.value=.05;g.connect(bus(AA));const mk=(fq,q,v)=>{const s=AA.createBufferSource();s.buffer=NB;s.loop=true;const f=AA.createBiquadFilter();f.type='bandpass';f.frequency.value=fq;f.Q.value=q;const gg=AA.createGain();gg.gain.value=v;s.connect(f);f.connect(gg);gg.connect(g);s.start(0,rnd()*1.5);return[s,gg]};
  const[s,]=mk(320,.7,.9),[s2,g2]=mk(850,.9,.6);const l=AA.createOscillator(),lg=AA.createGain();l.frequency.value=.13;lg.gain.value=.25;l.connect(lg);lg.connect(g2.gain);l.start();crowd={s,s2,l,g};
  if(G&&G.wx&&G.wx.w==='pluie'){const r=AA.createBufferSource();r.buffer=NB;r.loop=true;const hf=AA.createBiquadFilter();hf.type='highpass';hf.frequency.value=2500;const rg=AA.createGain();rg.gain.value=.045;r.connect(hf);hf.connect(rg);rg.connect(AA.destination);r.start();crowd.r=r}}

/* sons réels (Mixkit, licence libre) décodés depuis la page + couches synthétisées */
const SB={st:0};
function loadSB(){if(!AC||SB.st||document.readyState==='loading')return; // page incomplète : les sons ne sont pas tous arrivés, prochain appel
  SB.st=1;const ids=['amb','yell','joy','cheer','k1','k2','k3'];let n=0;
  for(const id of ids){const el=document.getElementById('snd-'+id);if(!el){n++;continue}try{const s=atob(el.textContent.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);el.remove();
    AC.decodeAudioData(u.buffer,b=>{SB[id]=b;if(++n===ids.length)sbReady()},()=>{if(++n===ids.length)sbReady()})}catch(e){if(++n===ids.length)sbReady()}}}
function sbReady(){SB.st=2;if(G&&snd&&crowd&&crowd.synth&&SB.amb)crowdOn(true)}
function sbPlay(id,vol,o={}){if(!AC||!snd||!SB[id])return null;const s=AC.createBufferSource();s.buffer=SB[id];s.playbackRate.value=o.rate||1;const g=AC.createGain();g.gain.value=vol;let last=g;s.connect(g);
  if(o.pan!=null&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=o.pan;g.connect(p);last=p}last.connect(o.dry?sortie():(o.wet?bus():sortie()));s.start(AC.currentTime+(o.delay||0),o.off||0);if(o.dur)s.stop(AC.currentTime+(o.delay||0)+o.dur);return{s,g}}
const crowdOnSynth=crowdOn;
crowdOn=function(on){if(!on)sonRaz();if(crowd){if(!crowd.stop){crowdOnSynth(false)}else{try{crowd.stop()}catch(e){}crowd=null}}if(!on||!AA||!snd)return;loadSB();
  if(!SB.amb){crowdOnSynth(true);if(crowd)crowd.synth=1;return}
  const out=AA.createGain();out.gain.value=0;out.connect(AA.destination);out.gain.setTargetAtTime(gele?.25:1,AA.currentTime,.8);
  /* TV3 : foule -> filtre passe-bas -> gain dynamiques -> sortie (pilotés par crowdDyn à chaque image) */
  const dlp=AA.createBiquadFilter();dlp.type='lowpass';dlp.frequency.value=2200;dlp.Q.value=.5;const dg=AA.createGain();dg.gain.value=1;dlp.connect(dg);dg.connect(out);
  const loop=(b,v,o)=>{const s=AA.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.06;s.loopEnd=b.duration-.06;const g=AA.createGain();g.gain.value=v;let last=g;s.connect(g);if(o&&o.pan!=null&&AA.createStereoPanner){const p=AA.createStereoPanner();p.pan.value=o.pan;g.connect(p);last=p}last.connect(dlp);s.start(0,(o&&o.off)||rnd()*b.duration*.8);if(o&&o.rate)s.playbackRate.value=o.rate;return{s,g}};
  const bed=loop(SB.amb,.55),bed2=loop(SB.amb,.22,{rate:.94,off:20,pan:.3});
  const ten=SB.yell?loop(SB.yell,0,{rate:.97}):null;
  const lp=AA.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;const fz=SB.yell?(()=>{const s=AA.createBufferSource();s.buffer=SB.yell;s.loop=true;s.playbackRate.value=.8;const g=AA.createGain();g.gain.value=.0;s.connect(lp);lp.connect(g);g.connect(out);s.start(0,2);return{s,g}})():null;
  let rain=null;if(G&&G.wx&&G.wx.w==='pluie'){const r=AA.createBufferSource();r.buffer=NB;r.loop=true;const hf=AA.createBiquadFilter();hf.type='highpass';hf.frequency.value=2500;const rg=AA.createGain();rg.gain.value=.045;r.connect(hf);hf.connect(rg);rg.connect(AA.destination);r.start();rain=r}
  crowd={out,g:out,dlp,dg,stop:()=>{for(const x of[bed,bed2,ten,fz])x&&x.s.stop();rain&&rain.stop()},
    upd:ex=>{const t=AA.currentTime;bed.g.gain.setTargetAtTime(.5+.25*ex,t,.4);if(ten)ten.g.gain.setTargetAtTime(Math.max(0,ex-.25)*.55,t,.35);if(fz)fz.g.gain.setTargetAtTime(.12+ex*.15,t,.5)}}};
/* réveil du son après une pause, un changement d'appli ou une coupure (iPhone : contexte audio « interrompu ») */
function audioWake(full){try{audio();if(!AC)return;const go=()=>{if(!G||!snd)return;if(!crowd)crowdOn(true);else if(crowd.out)crowd.out.gain.setTargetAtTime(gele?.25:1,AA.currentTime,.3)};
  if(AA.state!=='running'){AA.resume().then(()=>{if(full&&crowd&&crowd.out&&G&&!G.paused){crowdOn(true)}go()}).catch(()=>{})}else go()}catch(e){}}
const sonDort=()=>!!AC&&(AA.state!=='running'||!gele&&AC.state!=='running');
function crowdUpd(){if(!crowd||!AA||!G)return;try{const d=crowdDyn();if(crowd.upd)crowd.upd(G.ex||0);else crowd.g.gain.setTargetAtTime(.035+.15*Math.max(G.ex||0,d.ten,d.boost),AA.currentTime,.25)}catch(e){}}

/* ---------- TV3 : moteur de foule dynamique ----------
   ten   : tension offensive, monte quand le ballon approche puis entre dans la surface adverse (0..1, lissée)
   boost : pic d'émotion qui retombe (frisson 0,6 sur un tir qui frôle les montants ou un poteau ; 1 sur un but)
   Le filtre passe-bas s'ouvre (900 Hz -> 12 kHz) et le gain monte avec ten et boost : la foule « se rapproche ». */
const DYN={ten:0,boost:0,t:0,kt:null,goalT:null,nm:null};
function crowdBoost(v){DYN.boost=Math.max(DYN.boost,v)}
function crowdDyn(){const now=AA.currentTime,dt=G.paused?0:Math.min(.2,Math.max(0,now-(DYN.t||now)));DYN.t=now;const b=G.ball;let tt=0;
  if(b&&G.phase==='play'){const tm=b.owner?b.owner.team:b.lastTeam;if(tm){const gx=tm.dir>0?PW:0,dg=Math.abs(b.x-gx),dy=Math.abs(b.y-34);
      tt=clamp((32-dg)/15.5,0,1)*.6*(dy<26?1:.5);if(dg<16.5&&dy<20.16)tt=.75+.25*clamp((16.5-dg)/11,0,1)}
    /* frisson : tir qui sort à moins de 1,5 m des montants ou de la barre (une fois par frappe) */
    if(b.shot&&b.kt!=null&&DYN.nm!==b.kt&&(b.x<0||b.x>PW)){const dy=Math.abs(b.y-34),wide=dy>3.66&&dy<3.66+1.5&&b.z<2.44+1.5,over=dy<=3.66&&b.z>2.44&&b.z<2.44+1.5;if(wide||over){DYN.nm=b.kt;crowdBoost(.6);try{ooh()}catch(e){}}}}
  /* explosion au but (franchissement de ligne : G.goalT posé par goal()) */
  if(G.phase==='goal'&&G.goalT!=null&&DYN.goalT!==G.goalT){DYN.goalT=G.goalT;crowdBoost(1)}
  DYN.ten+=(tt-DYN.ten)*(1-Math.exp(-dt*(tt>DYN.ten?1.6:.7)));DYN.boost*=Math.exp(-dt/(G.phase==='goal'?3:1.4));
  if(crowd&&crowd.dlp){const e=Math.max(DYN.ten*.8,DYN.boost),f=900*Math.pow(12000/900,clamp(.25+.75*e,0,1));crowd.dlp.frequency.setTargetAtTime(f,now,.15);crowd.dg.gain.setTargetAtTime(.8+.45*DYN.ten+.9*DYN.boost,now,DYN.boost>.5?.05:.25)}
  return DYN}

/* ---------- commentaires et public ---------- */
let voiceOn=true,frVoice=null,frVoice2=null;
function pickVoice(){try{const vs=speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang));if(!vs.length)return;
  const sc=v=>(/premium|enhanced|natural|neural|améliorée|amelioree/i.test(v.name)?6:0)+(/^fr[-_]FR/i.test(v.lang)?3:0)+(/google|thomas|amélie|amelie|audrey|aurélie|aurelie|denise|henri|paul|daniel|jacques|marie|virginie/i.test(v.name)?2:0)+(v.localService?1:0);
  const s=vs.slice().sort((a,b)=>sc(b)-sc(a));frVoice=s[0];
  const male=/thomas|henri|paul|daniel|jacques|nicolas|guillaume|claude|antoine/i,fem=/amélie|amelie|audrey|aurélie|aurelie|denise|marie|virginie|julie|céline|celine|hortense/i;
  frVoice2=s.find(v=>v!==frVoice&&((male.test(frVoice.name)&&fem.test(v.name))||(fem.test(frVoice.name)&&male.test(v.name))))||s.find(v=>v!==frVoice&&/^fr[-_]FR/i.test(v.lang))||s.find(v=>v!==frVoice)||null}catch(e){}}
if(window.speechSynthesis){pickVoice();try{speechSynthesis.onvoiceschanged=pickVoice}catch(e){}}
const pick=a=>a[(rnd()*a.length)|0];
function hush(){try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}try{VOX.tok=(VOX.tok||0)+1;voxStop()}catch(e){}}
// who : 1 = commentateur (actions), 2 = consultant (analyse). prio : 0 remplissage, 2 important, 3 cri (but)

/* voix réalistes pré-enregistrées (Piper, modèle UPMC : Pierre = commentateur, Jessica = consultante), assemblées par morceaux ; voix du navigateur en secours */
const VOX={P:null,J:null,ld:0,cache:new Map(),src:[],until:0,pend:0};
function voxLoad(){if(VOX.ld)return;VOX.ld=1;[['P','pierre'],['J','jessica']].forEach(([k,f])=>{const sc=document.createElement('script');sc.src='voix/'+f+'.js';sc.async=true;sc.onload=()=>{try{const D=window.VOXD&&VOXD[k];if(!D)return;const bin=atob(D.d),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const B={};for(const key in D.i){const c=key[0];(B[c]||(B[c]=[])).push(key)}for(const c in B)B[c].sort((a,b)=>b.length-a.length);VOX[k]={i:D.i,u,B};D.d=null}catch(e){}};sc.onerror=()=>{};document.head.appendChild(sc)})}
const VXP={'.':.2,'!':.22,'?':.2,',':.09,';':.12,':':.12,'…':.18};
function voxSeg(txt,k){const V=VOX[k];if(!V)return null;const t=txt.replace(/\s+/g,' ').trim(),out=[];let i=0;const isW=c=>/[0-9A-Za-zÀ-ÿ']/.test(c||'');
  while(i<t.length){const c=t[i];if(c===' '){i++;continue}let hit=null;const L=V.B[c];if(L)for(const key of L){if(t.startsWith(key,i)&&!(isW(key[key.length-1])&&isW(t[i+key.length]))){hit=key;break}}
    if(hit){out.push(hit);i+=hit.length;continue}if(VXP[c]!=null){out.push(VXP[c]);i++;continue}if(c==='"'||c==='«'||c==='»'||c==='-'){i++;continue}return null}
  return out.length?out:null}
function voxBuf(k,key){const id=k+key;if(VOX.cache.has(id))return VOX.cache.get(id);const V=VOX[k],[o,l]=V.i[key];const pr=AC.decodeAudioData(V.u.slice(o,o+l).buffer).catch(()=>null);VOX.cache.set(id,pr);if(VOX.cache.size>400){const f=VOX.cache.keys().next().value;VOX.cache.delete(f)}return pr}
function voxStop(){for(const s of VOX.src){try{s.stop()}catch(e){}}VOX.src=[];VOX.until=0;VOX.pend=0}
function voxBusy(){return VOX.pend>performance.now()||(AC&&VOX.until>AC.currentTime)}
function comBusy(){return voxBusy()||!!(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending))}
function voxSay(txt,prio,who){if(!AC||cfg.vox===false)return false;const k=who===2?'J':'P',seq=voxSeg(txt,k);if(!seq)return false;const tok=(VOX.tok=(VOX.tok||0)+1);VOX.pend=performance.now()+600;
  Promise.all(seq.map(x=>typeof x==='number'?x:voxBuf(k,x))).then(bs=>{if(tok!==VOX.tok||!G||G.paused||!voiceOn||!snd)return;VOX.pend=0;let t=AC.currentTime+.03;const rate=who===2?1:prio>=3?1.07:1+(G.ex||0)*.04,g=AC.createGain();g.gain.value=prio>=3?1.15:1;g.connect(AC.destination);VOX.src=[];
    for(const b of bs){if(typeof b==='number'){t+=b;continue}if(!b)continue;const s=AC.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(g);s.start(t);VOX.src.push(s);t+=b.duration/rate-.02}VOX.until=t});
  return true}
function say(txt,prio,who){
  G.lastCom=G.time;
  if(!voiceOn||!snd)return;
  if(cfg.vox!==false&&(VOX.P||VOX.J)){if(comBusy()){if(prio>=2||(prio>=1&&who!==2&&G&&G.time-(G.cmT||-9)>1.2)){voxStop();VOX.tok=(VOX.tok||0)+1;try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}else return}if(voxSay(txt,prio,who)){if(G)G.cmT=G.time;return}}
  if(!window.speechSynthesis)return;
  try{const busy=speechSynthesis.speaking||speechSynthesis.pending;
    if(busy){if(prio>=2||(prio>=1&&who!==2&&G&&G.time-(G.cmT||-9)>1.2))speechSynthesis.cancel();else return}if(G)G.cmT=G.time;
    const u=new SpeechSynthesisUtterance(txt);u.lang='fr-FR';const v2=who===2;u.voice=(v2?frVoice2:frVoice)||frVoice||null;
    const ex=G?G.ex||0:0;u.rate=v2?.98+rnd()*.05:prio>=3?1.2:1.04+ex*.12+rnd()*.05;u.pitch=v2?(frVoice2?1:.82):prio>=3?1.18:.98+ex*.12;u.volume=1;speechSynthesis.speak(u)}catch(e){}
}
const COMLAST={};
function pickN(ev,a){if(a.length<2)return a[0];let i;do{i=(rnd()*a.length)|0}while(i===COMLAST[ev]&&a.length>1);COMLAST[ev]=i;return a[i]}
const NUMW=['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix'];
function scoreLine(){const A=G.A,B=G.B,a=A.score,b=B.score,n=x=>NUMW[x]||x;if(a===b)return a?`${n(a)} partout`:'toujours zéro à zéro';const L=a>b?A:B,W=a>b?B:A;return `${L.T.n} mène ${n(Math.max(a,b))} à ${n(Math.min(a,b))}`}
function minute(){if(G.half>2)return'prolongation';const m=Math.min(90,Math.floor(G.t/G.dur*90));return m<1?'tout début de match':m+'e minute'}
function consult(ev,o,d){if(!G)return;const T=o.tm?o.tm.T.n:'',n=o.p?o.p.name:'';const st=G.lastShotK||'';
  const L={
    goal:{place:[`Quelle finition ! Il ne frappe pas fort, il place, le gardien est battu.`,`C'est tout en justesse, en plaçant le ballon, il prend le gardien à contre-pied.`],
      power:[`Une frappe lourde, le gardien ne peut rien faire.`,`Il a mis toute sa puissance, une frappe sèche, imparable.`],
      chip:[`Le piqué ! Quel sang-froid face au gardien.`,`Il a vu le gardien avancé et il l'a lobé, superbe.`],
      low:[`Frappe rasante, au ras du poteau, c'est parfait.`,`Ras de terre, croisé, le gardien est trop court.`],
      head:[`Un très bon centre et une tête parfaite, rien à dire.`,`Le jeu de tête est impeccable, il attaque le ballon au premier poteau.`],
      volley:[`Une reprise de volée ! Le geste technique est magnifique.`,`En pleine course, de volée, c'est un but exceptionnel.`],
      rebound:[`Il a bien suivi, le renard des surfaces, il était au bon endroit.`,`Le gardien repousse mal et il est là pour pousser au fond.`],
      long:[`De loin ! Une frappe de plus de vingt-cinq mètres, quel but !`,`Il a tenté de loin et c'est récompensé, magnifique.`],
      one:[`Il se retrouve seul face au gardien et il ne tremble pas.`,`Un face à face parfaitement négocié.`],
      pen:[`Le tireur est resté calme, le gardien partait du mauvais côté.`],
      '':[`Belle action collective, ça mérite ce but.`,`Ils l'ont bien construit, ce but.`]},
    save:[`Le gardien a parfaitement lu la trajectoire.`,`Très bon placement du gardien, c'est ça qui fait la différence.`,`Il fallait mieux cadrer, mais il faut saluer la parade.`],
    miss:[`Il doit faire mieux, il avait le temps de cadrer.`,`C'était la bonne idée, mais l'exécution n'est pas là.`,`Il manque de précision, dommage, l'action était belle.`],
    foul:[`Il arrive en retard, l'arbitre a raison de siffler.`,`C'est une faute d'anticipation, il ne pouvait pas faire autrement.`,`Il y a contact, c'est logique.`],
    yellow:[`Le carton est mérité, c'est un geste dangereux.`,`Attention, il devra jouer avec le frein à main maintenant.`],
    red:[`C'est un tournant du match, ils vont devoir finir à dix.`],
    ctx:[`On joue la ${minute()}, et ${scoreLine()}.`,`${scoreLine()}, à la ${minute()}. Le match est ouvert.`,`On est à la ${minute()}. ${T} a la possession en ce moment.`],
    post:[`Le poteau ! À quelques centimètres près, c'était le but de l'année.`,`Ça tient à rien, le montant sauve le gardien.`]};
  let a=L[ev];if(!a)return;if(!Array.isArray(a))a=a[st]||a[''];const txt=pick(a),e0=G.evT;apres((d||1.8)*(ev==='goal'?.75:.6),()=>{if(ev!=='goal'&&G.evT!==e0)return;if(ev==='goal'&&G.phase!=='goal'&&G.phase!=='walk')return;say(txt,1,2)})}
function com(ev,o={}){
  if(!G)return;if(ev!=='idle'&&ev!=='ctx')G.evT=G.time;const T=o.tm?o.tm.T.n:'',n=o.p?o.p.name:'',A=G.A,B=G.B;
  const gls=o.p&&ev==='goal'?(G.goals||[]).filter(g=>g.p===n).length:0;
  const L={
    start:[`Bonsoir à tous, et bienvenue pour ce ${A.T.n} contre ${B.T.n}. L'arbitre siffle... c'est parti !`,`Une ambiance électrique pour ce ${A.T.n}, ${B.T.n}. Coup d'envoi !`,`Les deux équipes sont prêtes. ${A.T.n} face à ${B.T.n}, place au jeu !`],
    kick:[`${T} remet en jeu.`,`On repart. Engagement pour ${T}.`,`${T} relance la machine.`],
    second:[`Et c'est reparti pour la deuxième période !`,`Deuxième mi-temps, on reprend, ${scoreLine()}.`],
    goal:gls>=3?[`BUT ! Et c'est le triplé de ${n} ! Incroyable !`]:gls===2?[`BUT ! ${n}, encore lui ! C'est un doublé !`]:gctx(T,n)||[`BUT ! BUT ! ${n} ! ${T} fait trembler les filets !`,`Ouiii ! ${n} ! C'est au fond ! ${scoreLine()} !`,`Il l'a fait ! ${n} ! Quel but pour ${T} !`,`Et c'est le but ! ${n} ne laisse aucune chance au gardien !`],
    og:[`Oh non ! Contre son camp ! Quelle malchance, ${T} en profite !`],
    shot:[`${n}... frappe !`,`${n} arme !`,`Tentative de ${n} !`,`${n}, la frappe !`,`Il tente sa chance, ${n} !`],
    save:[`Arrêt ! Le gardien de ${T} s'interpose !`,`Oh, quelle parade !`,`Superbe arrêt, le portier de ${T} sauve les siens !`,`Il s'envole, il la sort !`],
    catch:[`Le gardien de ${T} capte sans trembler.`,`Bien sorti, le gardien de ${T}.`,`Le gardien bloque, c'est propre.`],
    post:[`Poteau ! Oh là là !`,`Sur le montant ! Quelle occasion !`],
    high:[`Au-dessus ! Trop d'élan dans cette frappe.`,`Ça passe au-dessus de la barre.`,`Non, c'est trop haut.`],
    wide:[`À côté ! Pas loin du cadre.`,`Ça frôle le poteau, mais c'est à côté.`,`Non, c'est à côté.`],
    corner:[`Corner pour ${T}.`,`${T} va tirer un corner.`,`Ce sera un corner.`],
    tackle:[`Beau tacle de ${n} !`,`Récupération de ${n}.`,`Bien vu, ${T} récupère le ballon.`],
    half:[`C'est la mi-temps. ${scoreLine()}.`],
    end:[`Coup de sifflet final ! ${A.T.n} ${A.score}, ${B.T.n} ${B.score}. Quel match !`],
    idle:[`${T} fait circuler.`,`Le bloc adverse est bien en place, ${T} doit être patient.`,`${n} demande le ballon, il veut accélérer le jeu.`,`On sent ${T} plus entreprenant depuis quelques minutes.`,`Écoutez ce public, ça pousse fort dans les tribunes !`,`${T} cherche la faille.`,`Le public pousse derrière ${T} !`,`${n} temporise.`,`${n}, il lève la tête...`,`${T} patiente, ça tourne autour de la surface.`],
    box:[`${n} entre dans la surface... attention !`,`Ça chauffe devant le but !`,`${n} se présente, il a de l'espace...`,`Danger ! ${T} arrive aux abords de la surface !`,`${n}, il accélère !`],
    foul:[`Faute de ${n}. Coup franc pour ${T}.`,`L'arbitre siffle. Coup franc pour ${T}.`,`Coup de sifflet, ${n} est en retard.`],
    pen:[`Penalty ! L'arbitre désigne le point de penalty pour ${T} !`,`Faute dans la surface... penalty pour ${T} !`],
    yellow:[`Carton jaune pour ${n}${o.ft?', de '+o.ft.T.n:''}.`,`L'arbitre sort le jaune. ${n} est averti.`],
    red:[`Carton rouge ! ${n}${o.ft?', de '+o.ft.T.n:''}, est expulsé !`,`Expulsion ! ${o.ft?o.ft.T.n:''} va finir à dix !`],
    off:[`Hors-jeu. Le drapeau se lève, ${n} était trop avancé.`,`${n} est signalé hors-jeu.`],
    adv:[`L'arbitre laisse l'avantage !`,`Avantage, on continue !`],
    sub:[`Changement pour ${T}.`,`${T} procède à un remplacement.`],
    slide:[`Tacle glissé de ${n} !`,`Il se jette !`],
    skill:[`Quel geste de ${n} !`,`${n} efface son adversaire !`,`Oh, la technique de ${n} !`]
  };
  const PR={goal:3,og:3,start:3,half:3,end:3,second:3,pen:3,red:3,yellow:2,foul:2,off:2,save:2,post:2,high:2,wide:2,shot:2}[ev]||0;
  say(pickN(ev,L[ev]),PR,1);
  const cs={goal:'goal',save:'save',high:'miss',wide:'miss',foul:'foul',yellow:'yellow',red:'red',post:'post'}[ev];
  if(cs&&rnd()<(ev==='goal'?1:ev==='foul'?.35:.55))consult(cs,o,ev==='goal'?4.2:1.6);
  if(ev==='idle'&&rnd()<.25&&G.time-(G.ctxT||-99)>40){G.ctxT=G.time;consult('ctx',o,2.2)}
}
function gctx(T,n){const A=G.A,B=G.B,d=Math.abs(A.score-B.score),m=G.t/G.dur;const sc=G.cel?G.cel.score:0,os=G.cel?other(G.cel).score:0;
  if(m>.88)return d===0?[`BUT ! ${n} ! À la dernière minute ! ${T} égalise, c'est la folie !`,`Égalisation au bout du temps ! ${n} ! Incroyable scénario !`]:[`BUT ! ${n} ! Dans les dernières minutes ! ${T} arrache tout !`,`C'est fou ! ${n}, en fin de match ! Le stade explose !`];
  if(sc===os)return[`BUT ! ${n} égalise ! ${T} recolle au score, ${scoreLine()} !`,`Et c'est l'égalisation ! ${n} ! Tout est à refaire !`];
  if(sc===os+1&&sc>1)return[`BUT ! ${n} ! ${T} reprend l'avantage !`,`${n} ! ${T} repasse devant ! ${scoreLine()} !`];
  if(sc===1&&os===0)return[`BUT ! ${n} ouvre le score pour ${T} !`,`Ouverture du score ! ${n} ! ${T} prend les devants !`];
  if(sc>=os+2)return[`BUT ! ${n} ! ${T} fait le break !`,`${n} ! ${T} se met à l'abri, ${scoreLine()} !`];
  return null}
function statLine(){const A=G.A,B=G.B,po=A.st.po+B.st.po||1,pa=Math.round(A.st.po/po*100),pb=100-pa,dom=pa>=pb?A:B,dp=Math.max(pa,pb);
  return pick([`${dom.T.n} a ${dp} pour cent de possession pour l'instant.`,`Côté statistiques : ${A.st.sh} tirs pour ${A.T.n}, ${B.st.sh} pour ${B.T.n}.`,dp>58?`${dom.T.n} confisque le ballon, mais il faut se montrer plus tranchant.`:`C'est très équilibré dans la possession, on se rend coup pour coup.`,A.st.fo+B.st.fo>4?`Beaucoup de fautes dans ce match, l'arbitre a du travail.`:`Un match plutôt propre jusqu'ici.`])}
function comNarr(a,b,type){if(!G||G.phase!=='play')return false;const tm=a.team,bx=G.ball.x,by=G.ball.y,fa=tm.dir>0?bx:PW-bx,fb=tm.dir>0?b.x:PW-b.x;
  const turn=G.lpTm&&G.lpTm!==tm&&G.time-(G.lpT||0)<5;G.lpTm=tm;G.lpT=G.time;if(G.time-G.lastCom<1.6)return false;
  if(comBusy())return false;let txt=null,who=1;
  if(turn&&fb-fa>15&&fa<62&&rnd()<.7)txt=pickN('ctr',[`Contre-attaque de ${tm.T.n} ! ${b.name} est lancé !`,`Ils partent en contre ! Attention, il y a de l'espace !`,`Récupération et projection immédiate, ${b.name} !`]);
  else if((type==='through'||type==='lobt')&&rnd()<.7)txt=pickN('thr',[`Le ballon en profondeur pour ${b.name} !`,`Superbe passe dans le dos de la défense, ${b.name} !`,`${a.name} trouve ${b.name} dans la course !`,`Quelle ouverture de ${a.name} !`]);
  else if(fb>80&&(by<16||by>52)&&Math.abs(b.y-34)<14&&rnd()<.75)txt=pickN('crs',[`${a.name} centre... ${b.name} est là !`,`Le centre de ${a.name} !`,`Centre dans la surface... ${b.name} au rendez-vous ?`]);
  else if(Math.abs(b.y-by)>28&&rnd()<.6)txt=pickN('swc',[`Changement d'aile, ${a.name} renverse le jeu vers ${b.name}.`,`Belle transversale de ${a.name}.`,`Le jeu est renversé, ${b.name} a de l'air sur ce côté.`]);
  else if(G.time-(G.statT||-99)>55&&G.t>G.dur*.2&&rnd()<.08){G.statT=G.time;txt=statLine();who=2}
  if(!txt)return false;say(txt,who===2?0:1,who);return true}
function comPass(a,b){if(!G||G.time-G.lastCom<2.2||rnd()<.45)return;if(comBusy())return;
  const r=rnd();say(r<.45?`${b.name}.`:r<.8?`${a.name}... pour ${b.name}.`:`${b.name}, ${pick(['il contrôle','il se retourne','bien trouvé','en appui'])}.`,0,1)}
function ooh(){if(!AC||!snd)return;if(SB.yell){const r=sbPlay('yell',0,{rate:.8+rnd()*.06,off:.5+rnd()*2,dur:3.2}),t=AC.currentTime;if(r){r.g.gain.setValueAtTime(0,t);r.g.gain.linearRampToValueAtTime(.55,t+.35);r.g.gain.exponentialRampToValueAtTime(.001,t+3.1)}}const t=AC.currentTime,s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(380,t);f.frequency.linearRampToValueAtTime(680,t+.5);f.frequency.linearRampToValueAtTime(420,t+1.6);const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+.3);g.gain.exponentialRampToValueAtTime(.001,t+1.8);s.connect(f);f.connect(g);g.connect(sortie());s.start(t);s.stop(t+1.9)}
function drum(t,v){if(!AC||!snd)return;const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(48,t+.16);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5*v,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(sortie());o.start(t);o.stop(t+.32);const n=noise(t,.06,180,.8,0,'lowpass');if(n){n.gain.setValueAtTime(.25*v,t);n.gain.exponentialRampToValueAtTime(.001,t+.06)}}
function drums(){if(!AC||!snd)return;const t0=AC.currentTime+.05;for(let k=0;k<4;k++)[0,.5,.75,1].forEach(d=>drum(t0+k*1.5+d,d===0?1:.7))}
const CHANTS={
  allez:()=>{let t=AC.currentTime+.05;for(let r=0;r<3;r++){t=choir([[392,.28,'a'],[523,.55,'é'],[0,.15]],t,.03);}for(let r=0;r<2;r++){t=choir([[392,.28,'a'],[523,.5,'é']],t,.03);[0,.3,.6].forEach(d=>clapAt(t+d,1));drum(t,1);drum(t+.3,.8);drum(t+.6,.8);t+=.95}},
  oho:()=>{let t=AC.currentTime+.05;const m=[[330,.45,'o'],[392,.25,'o'],[440,.5,'o'],[392,.45,'o'],[330,.8,'o'],[0,.2],[294,.45,'o'],[330,.25,'o'],[392,.5,'o'],[330,.45,'o'],[294,.9,'o']];for(let r=0;r<2;r++){const t0=t;t=choir(m,t,.028);for(let k=t0;k<t;k+=.6)drum(k,.8)}},
  rythme:()=>{let t=AC.currentTime+.05;for(let r=0;r<4;r++){t=choir([[349,.3,'a'],[440,.45,'o']],t,.03);[0,.28,.56].forEach(d=>{clapAt(t+d,1);drum(t+d,.9)});t+=.9}},
  echarpe:()=>{let t=AC.currentTime+.05;t=choir([[262,.9,'a'],[330,.9,'a'],[392,1.3,'o'],[349,.6,'a'],[330,.6,'a'],[294,1.4,'o'],[0,.2],[262,.9,'a'],[330,.9,'a'],[392,.9,'o'],[440,.6,'a'],[392,.6,'é'],[330,1.6,'o']],t,.026,14)},
  tapes:()=>{const t0=AC.currentTime+.1;for(let i=0;i<7;i++){const t=t0+i*(2.2-i*.22);clapAt(t,1.2);drum(t,1);const n=noise(t+.05,.5,600,1.2);if(n){n.gain.linearRampToValueAtTime(.18,t+.1);n.gain.exponentialRampToValueAtTime(.001,t+.5)}}}};
function chant(k){if(!AC||!snd)return;try{(CHANTS[k]||CHANTS[pick(['allez','oho','rythme','echarpe','tapes','allez'])])()}catch(e){}}
function chantOld(){if(!AC||!snd)return;const t0=AC.currentTime+.05,mel=[[392,.35],[330,.35],[392,.35],[330,.7],[392,.35],[330,.35],[440,.35],[392,.7]],out=AC.createGain();out.gain.value=.05;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=.7;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;f.connect(lp);lp.connect(out);out.connect(sortie());
  for(let r=0;r<2;r++){let t=t0+r*3.3;for(const[fr,d]of mel){for(let v=0;v<7;v++){const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=fr*(v%3===0?.5:1)*Math.pow(2,(rnd()-.5)*.06);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.05+rnd()*.04);g.gain.setValueAtTime(.2,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d*.98);o.connect(g);g.connect(f);o.start(t);o.stop(t+d)}drum(t,.8);t+=d}}
  const n=noise(t0,6.6,700,.5,0);if(n){n.gain.linearRampToValueAtTime(.06,t0+.3);n.gain.setValueAtTime(.06,t0+6.2);n.gain.linearRampToValueAtTime(.001,t0+6.6)}}
function horn(){if(!AC||!snd)return;const t=AC.currentTime;for(const fr of[233,293]){const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=fr;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.04,t+.05);g.gain.setValueAtTime(.04,t+1.1);g.gain.linearRampToValueAtTime(0,t+1.3);o.connect(g);g.connect(sortie());o.start(t);o.stop(t+1.35)}}
function boo(){if(!AC||!snd)return;const t=AC.currentTime;for(let i=0;i<5;i++){const o=AC.createOscillator(),g=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();o.frequency.value=2200+rnd()*1400;l.frequency.value=5+rnd()*5;lg.gain.value=120;l.connect(lg);lg.connect(o.frequency);const st=t+rnd()*.4;g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.012,st+.1);g.gain.linearRampToValueAtTime(0,st+1.2+rnd()*.6);o.connect(g);g.connect(sortie());o.start(st);l.start(st);o.stop(st+2);l.stop(st+2)}}
// public : la pression monte quand son équipe approche du but adverse
function attackSwell(dt){const b=G.ball,o=b.owner||(b.lastTeam&&!b.shot&&b.target&&b.target.team===b.lastTeam?b.target:null);if(!o||G.phase!=='play')return;
  const tm=o.team,ax=tm.dir>0?o.x:PW-o.x,home=tm===G.A||(tm.human&&!G.A.human);if(ax<55)return;
  const k=clamp((ax-55)/45,0,1),cen=1-clamp(Math.abs(o.y-34)/34,0,1)*.4;G.ex=Math.max(G.ex,(.18+k*k*.7*cen)*(home?1:.78));
  const c=G.cm&&G.cm[tm===G.A?'A':'B'];if(c&&c.m===0&&ax>66)hooks.crowdMood(tm,1);
  if(ax>80&&G.time-(G.swT||-9)>6){G.swT=G.time;swell(home?1:.65,tm===G.A?-.25:.3)}}
function swell(v,pan){if(!AC||!snd)return;const t=AC.currentTime;if(SB.yell){const r=sbPlay('yell',0,{rate:.9+rnd()*.08,off:rnd()*2,dur:3.4,pan});if(r){r.g.gain.setValueAtTime(0,t);r.g.gain.linearRampToValueAtTime(.18*v,t+.6);r.g.gain.linearRampToValueAtTime(.42*v,t+1.8);r.g.gain.exponentialRampToValueAtTime(.001,t+3.3)}}
  for(let i=0;i<Math.round(4*v);i++)apres(.3+rnd()*1.6,shout)}
// public : réaction aux gestes techniques (olé pour son équipe, sifflets en face)
function skillReact(p,ok){if(!G||!G.teams.includes(p.team)||G.paused||G.phase!=='play'||!AC||!snd)return;const tm=p.team,home=tm===G.A||(tm.human&&!G.A.human),t=AC.currentTime;
  if(ok){hooks.crowdMood(tm,2);G.ex=Math.max(G.ex,.6);if(SB.cheer){const r=sbPlay('cheer',0,{rate:1.05+rnd()*.1,off:.4+rnd(),dur:2,pan:tm===G.A?-.25:.3});if(r){r.g.gain.setValueAtTime(0,t);r.g.gain.linearRampToValueAtTime(home?.4:.22,t+.15);r.g.gain.exponentialRampToValueAtTime(.001,t+1.9)}}
    for(let i=0;i<(home?5:3);i++)apres(rnd()*.7,shout);if(rnd()<.5)apres(.5,()=>G.phase==='play'&&boo());if(G.skTxt&&G.skTxt.p===p)G.skTxt.txt+=home?' · Olé !':' · Olé';}
  else{hooks.crowdMood(other(tm),2);if(rnd()<.6)claps()}}
function claps(){if(!AC||!snd)return;const t0=AC.currentTime;[0,.45,.9,1.12,1.34,2.2,2.65,3.1,3.32,3.54].forEach(d=>{const g=noise(t0+d,.08,2200,.7,0,'highpass');if(g){g.gain.setValueAtTime(.22,t0+d);g.gain.exponentialRampToValueAtTime(.001,t0+d+.07)}});
  [1.6,3.8].forEach(d=>{const g=noise(t0+d,.35,320,1.5);if(g){g.gain.setValueAtTime(0,t0+d);g.gain.linearRampToValueAtTime(.25,t0+d+.05);g.gain.exponentialRampToValueAtTime(.001,t0+d+.32)}})}

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setSnd(v){ snd = v; return v; }
export function setVoiceOn(v){ voiceOn = v; return v; }

export { AA, apres, sonTick, sonPause, sonRaz, sonDort, crowdBoost, crowdDyn, AC, snd, crowd, NB, audio, REV, bus, noise, VOW, choir, clapAt, shout, sfxKick, sfxPost, whistle, cheer, crowdOn, SB, loadSB, sbReady, sbPlay, crowdOnSynth, audioWake, crowdUpd, voiceOn, frVoice, frVoice2, pickVoice, pick, hush, VOX, voxLoad, VXP, voxSeg, voxBuf, voxStop, voxBusy, comBusy, voxSay, say, COMLAST, pickN, NUMW, scoreLine, minute, consult, com, gctx, statLine, comNarr, comPass, ooh, drum, drums, CHANTS, chant, chantOld, horn, boo, attackSwell, swell, skillReact, claps };
