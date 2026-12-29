/* Diagnostic de performances (P2), inactif par défaut : touche F7, ou ?perf=1 dans l'adresse. API : window.__perf (rapport(), reset(), start(), stop()).
   Éteint, il ne coûte qu'un test de booléen par section mesurée. Les temps sont du JavaScript (processeur) : le temps de la carte
   graphique est affiché à part, seulement si le navigateur sait le mesurer (EXT_disjoint_timer_query_webgl2, absent de Safari). */
import { hooks } from './state.js';

const N=600,NOMS={img:'Intervalle entre images',js:'JavaScript par image',sim:'Simulation (pas 1/120 s)',ia:'dont IA',mix:'Animation Mixamo',ik:'IK et ancrage',prep:'Préparation du rendu',gl:'Envoi WebGL',gpu:'Carte graphique',cmd:'Commande à l\'image'};
const S={};for(const k in NOMS)S[k]={b:new Float32Array(N),n:0,v:0};
const PERF={on:false,noms:NOMS,cmdT:0,perdu:0,pas:0,sauts:0,ctx:[],
  /* section : const t=PERF.on?performance.now():0; ...; if(PERF.on)PERF.add('sim',t); les durées d'une même image s'additionnent */
  add(k,t){S[k].v+=performance.now()-t},
  push(k,v){const s=S[k];s.b[s.n++%N]=v},
  /* fin d'image : ms = intervalle réel, dt = durée simulée (plafonnée), t0 = début du JavaScript */
  fin(ms,dt,t0,pas){if(ms<=0||ms>5000)return;PERF.push('img',ms);PERF.push('js',performance.now()-t0);PERF.pas=pas;
    if(ms>dt*1000+.5){PERF.perdu+=ms-dt*1000;PERF.sauts++}
    for(const k of['sim','ia','mix','ik','prep','gl']){PERF.push(k,S[k].v);S[k].v=0}
    if(PERF.cmdT){PERF.push('cmd',performance.now()-PERF.cmdT);PERF.cmdT=0}
    const t=performance.now();if(t-PERF.vu>500){PERF.vu=t;PERF.affiche()}},
  vu:0,
  stat(k){const s=S[k],n=Math.min(s.n,N);if(!n)return null;const a=Array.from(s.b.subarray(0,n)).sort((x,y)=>x-y),q=p=>a[Math.min(n-1,Math.floor(p*n))];return{moy:a.reduce((x,y)=>x+y,0)/n,med:q(.5),p95:q(.95),max:a[n-1],n}},
  reset(){for(const k in S){S[k].n=0;S[k].v=0}PERF.perdu=PERF.sauts=0},
  rapport(){const o={ms:{},ctx:PERF.ctx.slice()};for(const k in S){const s=PERF.stat(k);if(s){for(const i in s)s[i]=+s[i].toFixed(2);o.ms[k]=s}}
    const f=o.ms.img;if(f){const s=S.img;o.fps={instantane:+(1000/s.b[(s.n-1)%N]).toFixed(1),moyen:+(1000/f.moy).toFixed(1),mini:+(1000/f.max).toFixed(1)}}
    o.retard={perduMs:Math.round(PERF.perdu),images:PERF.sauts,pas:PERF.pas};
    const r=hooks.R3;if(r&&r.ok&&r.info)o.rendu=r.info();const m=performance.memory;o.memoireJSMo=m?Math.round(m.usedJSHeapSize/1048576):null;return o},
  el:null,
  affiche(){if(!PERF.el){const e=PERF.el=document.createElement('pre');e.id='perfdbg';e.style.cssText='position:fixed;left:6px;top:60px;z-index:99;margin:0;padding:6px 8px;background:#000c;color:#d8ffe0;font:10px/1.35 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre;border-radius:6px';document.body.appendChild(e)}
    const o=PERF.rapport(),f=o.fps||{},r=o.rendu||{},L=[`FPS ${f.instantane??'-'}  moyen ${f.moyen??'-'}  mini ${f.mini??'-'}`,'ms'.padEnd(26)+' moy   méd   p95   max'];
    for(const k in NOMS){const s=o.ms[k];L.push(NOMS[k].padEnd(26)+(s?[s.moy,s.med,s.p95,s.max].map(v=>v.toFixed(1).padStart(5)).join(' '):'  non mesuré'))}
    L.push(`Profil ${r.profil}  toile ${r.toile}  ratio ${r.ratio}`,`Appels ${r.appels}  triangles ${r.triangles}`,`Géométries ${r.geometries}  textures ${r.textures}  mémoire JS ${o.memoireJSMo==null?'non mesurable':o.memoireJSMo+' Mo'}`,`Retard de simulation ${o.retard.perduMs} ms sur ${o.retard.images} image(s)  pas ${o.retard.pas}`);
    if(PERF.ctx.length)L.push('WebGL : '+PERF.ctx.slice(-3).map(e=>e.t+'s '+e.k).join(' | '));PERF.el.textContent=L.join('\n')},
  start(){PERF.reset();PERF.on=true;PERF.vu=0},stop(){PERF.on=false;if(PERF.el){PERF.el.remove();PERF.el=null}}};
/* réactivité : de l'appui (clavier ou écran tactile) à la fin de l'image suivante ; la manette est lue à chaque image, son appui n'est pas daté */
for(const e of['keydown','touchstart'])addEventListener(e,ev=>{if(PERF.on&&!ev.repeat&&!PERF.cmdT)PERF.cmdT=ev.timeStamp||performance.now()},{capture:true,passive:true});
addEventListener('keydown',e=>{if(e.code==='F7'&&!e.repeat){e.preventDefault();PERF.on?PERF.stop():PERF.start()}});
if(/[?&]perf=1/.test(location.search))PERF.on=true;

export { PERF };
