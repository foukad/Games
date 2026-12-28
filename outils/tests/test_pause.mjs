/* Pauses involontaires : perte de focus et coupure brève de la manette.   node outils/tests/test_pause.mjs */
import{L,S,I,pads,ecoute,ok,fin,coupure} from './banc.mjs';
const pad=i=>({index:i,id:'pad'+i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
let minuteur=null,focus=true;globalThis.setTimeout=f=>{minuteur=f;return 1};globalThis.clearTimeout=()=>{minuteur=null};
const doc=globalThis.document;globalThis.document=new Proxy({},{get:(t,k)=>k==='hasFocus'?()=>focus:doc[k]});
const match=(...P)=>{pads.length=0;pads.push(...P);L.startGame();S.G.lu=null;I.pollPads();return S.G};
const flou=revient=>{focus=false;for(const f of ecoute.blur)f();const tout=S.G.paused;focus=revient;if(minuteur)minuteur();return tout};
{const G=match();ok(!flou(true)&&!G.paused,'clavier, focus revenu avant 1 s : pas de pause');S.K.KeyD=true;ok(!flou(false)&&G.paused,'clavier, focus perdu 1 s : pause');ok(!S.K.KeyD,'touches relâchées')}
{const G=match(pad(0));flou(false);ok(!G.paused,'manette, focus perdu : le jeu continue');
 pads.length=0;I.pollPads();I.pollPads();ok(!G.paused,'manette absente 2 images : pas de pause');pads.push(pad(0));I.pollPads();ok(!G.paused&&G.padOk[0]&&!G.padMsg,'manette revenue : le match continue');
 pads.length=0;coupure();ok(G.paused&&/débranchée/.test(G.padMsg),'manette absente plus de 1 s : pause et message')}
{const mm=globalThis.matchMedia,m2=q=>({matches:/coarse/.test(q),addEventListener(){}});globalThis.matchMedia=m2;if(globalThis.window)globalThis.window.matchMedia=m2;const G=match();flou(false);ok(!G.paused,'tactile, focus perdu : le jeu continue');globalThis.matchMedia=mm}
fin();
