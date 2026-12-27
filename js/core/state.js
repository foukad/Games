/* État vivant partagé : match en cours (G), entrées clavier (K/E/U), réglages sauvegardés (cfg), frottement du terrain (KF).
   Les variables réassignées s'écrivent depuis les autres modules par leur setter (setG, setKF...). */
let KF=0.62;

/* ---------- menu ---------- */
let padSeen=false,MM='quick',SETFROM='#home';
let cfg={mode:'cpu',a:0,b:1,dur:5,diff:1,comp:'nat',cam:'near',assist:1,tac:'eq',d2:'auto',subs:'auto',wx:'rand',tod:'rand',gkl:0};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('fcstar27')||'{}'))}catch(e){}
if(!['nat','l1','liga','sa','pl','bl','ldc','uel','cdf','cdr','cit','fac','dfb','euro','can','copa','wc','my'].includes(cfg.comp))cfg.comp='nat';
// une sauvegarde par compétition (cfg.runs), cfg.run = compétition en cours
if(!cfg.runs||typeof cfg.runs!=='object')cfg.runs={};if(cfg.run&&cfg.run.comp&&!cfg.runs[cfg.run.comp])cfg.runs[cfg.run.comp]=cfg.run;
const save=()=>{try{if(cfg.run&&cfg.run.comp&&cfg.runs)cfg.runs[cfg.run.comp]=cfg.run;localStorage.setItem('fcstar27',JSON.stringify(cfg))}catch(e){}};

/* ---------- game ---------- */
let G=null,raf=0;
const K={},E={},U={};
const any=a=>a.some(k=>K[k]),edge=a=>a.some(k=>E[k]),rel=a=>a.some(k=>U[k]);
const other=tm=>G.teams[0]===tm?G.teams[1]:G.teams[0];

/* joueur dirigé par un humain. tm.gkS : poste qui a pris le gardien (0 = aucun) ; le joueur de champ tm.ctrl revient alors à l'IA.
   tm.abs : manette perdue et match repris sans elle, l'IA joue à sa place */
const isCtrl=p=>{const t=p.team;return !!t.human&&p===t.ctrl&&!t.gkS&&!t.abs};
/* joueur tenu par un poste, gardien compris */
const ctlP=tm=>tm.gkS?tm.gk:tm.ctrl;

/* écritures depuis les autres modules (une liaison importée est en lecture seule) */
export function setKF(v){ KF = v; return v; }
export function setPadSeen(v){ padSeen = v; return v; }
export function setMM(v){ MM = v; return v; }
export function setSETFROM(v){ SETFROM = v; return v; }
export function setG(v){ G = v; return v; }
export function setRaf(v){ raf = v; return v; }

export { KF, padSeen, MM, SETFROM, cfg, save, G, raf, K, E, U, any, edge, rel, other, isCtrl, ctlP };

/* state.hooks : appels vers les couches supérieures (son, HUD, règles, rendu...).
   Chaque module propriétaire y déclare ses fonctions avec provideHooks({ get nom() {...} }) à son chargement ;
   un module bas niveau appelle hooks.nom(...) au moment de l'exécution, sans importer le module du dessus (aucun cycle). */
export const hooks = {};

export function provideHooks(obj) {
  Object.defineProperties(hooks, Object.getOwnPropertyDescriptors(obj));
}
