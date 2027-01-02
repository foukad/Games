/* État vivant partagé : match en cours (G), entrées clavier (K/E/U), réglages sauvegardés (cfg), frottement du terrain (KF).
   Les variables réassignées s'écrivent depuis les autres modules par leur setter (setG, setKF...). */
let KF=0.62;

/* ---------- menu ---------- */
let padSeen=false,MM='quick',SETFROM='#home';
let cfg={mode:'cpu',a:0,b:1,dur:5,diff:1,comp:'nat',cam:'near',assist:1,tac:'eq',d2:'auto',subs:'auto',wx:'rand',tod:'rand'};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('fcstar27')||'{}'))}catch(e){}
if(!['nat','l1','liga','sa','pl','bl','ldc','uel','cdf','cdr','cit','fac','dfb','euro','can','copa','wc','my'].includes(cfg.comp))cfg.comp='nat';
// une sauvegarde par compétition (cfg.runs), cfg.run = compétition en cours
if(!cfg.runs||typeof cfg.runs!=='object')cfg.runs={};if(cfg.run&&cfg.run.comp&&!cfg.runs[cfg.run.comp])cfg.runs[cfg.run.comp]=cfg.run;
const save=()=>{try{if(cfg.run&&cfg.run.comp&&cfg.runs)cfg.runs[cfg.run.comp]=cfg.run;localStorage.setItem('fcstar27',JSON.stringify(cfg))}catch(e){}};

/* ---------- game ---------- */
let G=null,raf=0;
const K={},E={},U={};
/* appui complet entre deux images : BREF garde sa durée (s), sinon le moteur verrait un relâchement sans jamais avoir vu la touche tenue.
   T : instant de l'appui, daté par l'événement et non par l'image */
const T={},BREF={};
const appui=(k,t)=>{if(!K[k]){E[k]=true;T[k]=t}K[k]=true};
const relache=(k,t)=>{if(K[k]&&E[k])BREF[k]=Math.max(1/120,(t-T[k])/1000||0);K[k]=false;U[k]=true};
const oublie=k=>{for(const o of[K,E,U,BREF])delete o[k]};
const bref=a=>a.reduce((m,k)=>Math.max(m,BREF[k]||0),0);
const any=a=>a.some(k=>K[k]),edge=a=>a.some(k=>E[k]),rel=a=>a.some(k=>U[k]);
const other=tm=>G.teams[0]===tm?G.teams[1]:G.teams[0];

/* postes humains d'une équipe. Poste 1 : tm.ctrl ; coopération (tm.duo), poste 2 : tm.ctrl2, jamais le même joueur.
   tm.gkO : dernier instant où un poste a demandé la sortie du gardien (gkSortie() dans goalkeeper.js) ; le gardien, lui, reste à l'IA, sauf dernier joueur à deux adversaires humains (tm.gkM).
   tm.abs (bit 1 ou 2) : manette perdue et match repris sans elle, l'IA joue à la place de ce poste.
   tm.act : poste en cours de traitement ; pendant celui du poste 2, ctrl et ctrl2 sont échangés (poste() dans input.js). */
const libreP=(t,n)=>!(t.abs&n);
/* match à deux adversaires humains : tm.gkM = le joueur a pris son gardien, dernier joueur (Changer) ; son joueur de champ passe à l'IA. gkS : stick [x, y, sprint, instant], gkT : instant du Tacle */
const gkTenu=t=>!!t.gkM&&G.phase==='play';
const isCtrl=p=>{const t=p.team;if(!t.human||gkTenu(t))return false;const n=t.act===2?2:1;return p===t.ctrl&&libreP(t,n)||!!t.duo&&p===t.ctrl2&&libreP(t,3-n)};
/* joueur tenu par un poste (s = 0 ou 1) */
const ctlP=(tm,s=0)=>s?tm.ctrl2:gkTenu(tm)?tm.gk:tm.ctrl;
/* un poste prend le joueur p : personne ne change si un poste actif le tient déjà ; sinon le poste du passeur (de), à défaut le plus proche */
function donne(tm,p,de){if(!tm.duo){tm.ctrl=p;return}const n=tm.act===2?2:1,a=libreP(tm,n),b=libreP(tm,3-n);
  // joueur déjà tenu : rien à changer, sauf si ce poste est inactif (manette perdue) ; le poste actif le reprend alors, par échange
  if(p===tm.ctrl||p===tm.ctrl2){if(a!==b&&(p===tm.ctrl?b:a)){const c=tm.ctrl;tm.ctrl=tm.ctrl2;tm.ctrl2=c}return}
  const d=q=>q?Math.hypot(q.x-p.x,q.y-p.y):1e9;
  const deux=a!==b?b:de&&de===tm.ctrl2?true:de&&de===tm.ctrl?false:d(tm.ctrl2)<d(tm.ctrl);if(deux)tm.ctrl2=p;else tm.ctrl=p}

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setKF(v){ KF = v; return v; }
export function setPadSeen(v){ padSeen = v; return v; }
export function setMM(v){ MM = v; return v; }
export function setSETFROM(v){ SETFROM = v; return v; }
export function setG(v){ G = v; return v; }
export function setRaf(v){ raf = v; return v; }

export { KF, padSeen, MM, SETFROM, cfg, save, G, raf, K, E, U, BREF, appui, relache, oublie, bref, any, edge, rel, other, isCtrl, ctlP, gkTenu, donne };

/* state.hooks : appels vers les couches supérieures (son, HUD, règles, rendu...).
   Chaque module propriétaire y déclare ses fonctions avec provideHooks({ get nom() {...} }) à son chargement ;
   un module bas niveau appelle hooks.nom(...) au moment de l'exécution, sans importer le module du dessus (aucun cycle). */
export const hooks = {};

export function provideHooks(obj) {
  Object.defineProperties(hooks, Object.getOwnPropertyDescriptors(obj));
}
