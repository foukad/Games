/* Constantes : dimensions du terrain (m), touches clavier / manette / tactile par défaut. */

const PW=105,PH=68,MG=5,GW=7.32,GY0=PH/2-GW/2,GY1=PH/2+GW/2;
const P1={u:['KeyW'],d:['KeyS'],l:['KeyA'],r:['KeyD'],pass:['KeyC'],lob:['KeyV'],shoot:['Space'],skill:['KeyF'],sprint:['ShiftLeft'],sw:['KeyE'],gk:['KeyG']};
const P2={u:['ArrowUp'],d:['ArrowDown'],l:['ArrowLeft'],r:['ArrowRight'],pass:['KeyK'],lob:['KeyO'],shoot:['KeyL'],skill:['KeyU'],sprint:['KeyJ','ShiftRight'],sw:['KeyI'],gk:['KeyY']};
for(const[k,c]of[['pass','TouchA1'],['lob','TouchA2'],['shoot','TouchA3'],['skill','TouchA4'],['sprint','TouchSprint']])P1[k].push(c);
P1.thru=[];P2.thru=[];for(const[M,i]of[[P1,0],[P2,1]]){for(const k of['pass','lob','shoot','skill','sprint','sw','thru','gk'])M[k].push('Pad'+i+'_'+k);M.pad=i}
/* commandes par joueur : clavier (moitié gauche / droite / entier), manette n, tactile */
const KB={L:{},R:{}};for(const[n,M]of[['L',P1],['R',P2]])for(const k in M)if(Array.isArray(M[k]))KB[n][k]=M[k].filter(c=>!/^(Pad|Touch)/.test(c));
function mkMap(keys,pad,touch){const M={},TC={pass:'TouchA1',lob:'TouchA2',shoot:'TouchA3',skill:'TouchA4',sprint:'TouchSprint',gk:'TouchGK'};for(const k in KB.L){let a=[];if(keys==='L'||keys==='A')a=a.concat(KB.L[k]);if(keys==='R'||keys==='A')a=a.concat(KB.R[k]);if(pad!=null&&['pass','lob','shoot','skill','sprint','sw','thru','gk'].includes(k))a.push('Pad'+pad+'_'+k);if(touch&&TC[k])a.push(TC[k]);M[k]=a}if(pad!=null)M.pad=pad;if(touch)M.touch=true;M.kb=!!keys;return M}
const SOLO={};for(const k in P2)if(Array.isArray(P2[k]))SOLO[k]=P1[k].concat(P2[k]);SOLO.pad=0;P1.touch=SOLO.touch=true;
const GAMEKEYS=new Set(Object.values(P2).concat(Object.values(P1).filter(Array.isArray)).flat());
/* ---------- touches personnalisables (clavier J1/J2, manette) ---------- */
const KACT=[['u','Haut'],['d','Bas'],['l','Gauche'],['r','Droite'],['pass','Passe / tacle'],['lob','Passe lobée / presser'],['shoot','Tir / tacle glissé'],['skill','Geste technique'],['sprint','Sprint'],['sw','Changer de joueur'],['gk','Faire sortir le gardien (maintenir)']];
const KDEF={L:{},R:{}};
const PDEF={att:{pass:0,shoot:1,lob:2,thru:3,skill:5},def:{lob:0,pass:1,shoot:2,sw:3,skill:5},g:{sprint:7,sw:4,gk:11}};
const PBN=['✕','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3','↑','↓','←','→','PS'];

export { PW, PH, MG, GW, GY0, GY1, P1, P2, KB, mkMap, SOLO, GAMEKEYS, KACT, KDEF, PDEF, PBN };
