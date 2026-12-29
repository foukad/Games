/* Pauses involontaires : perte de focus et coupure brève de la manette.   node outils/tests/test_pause.mjs */
import{L,S,I,pads,ecoute,ok,fin,coupure,calme,porte,pas,vide} from './banc.mjs';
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
/* une action chargée ne part pas toute seule quand le focus est perdu */
const charge=(k,...P)=>{const G=match(...P);calme();const c=G.A.ctrl;Object.assign(c,{x:52,y:34,stun:0});porte(c);G.A.sec=false;S.E[k]=S.K[k]=true;pas(30);const pret=c.charge>0||c.pch!=null;for(const f of ecoute.blur)f();return{G,c,pret,sh:G.A.st.sh}};
for(const[k,n]of[['KeyC','passe'],['Space','tir']]){const{G,c,pret,sh}=charge(k);pas(20);ok(pret&&G.ball.owner===c&&c.pch==null&&!c.charge&&G.A.st.sh===sh,'clavier, '+n+' chargé(e) puis focus perdu : le ballon ne part pas');vide()}
for(const[k,P]of[['TouchA3',[]],['Pad0_shoot',[pad(0)]]]){const m0=globalThis.matchMedia;const{G,c,pret}=charge(k,...P);pas(3);ok(S.K[k]&&G.ball.owner===c,k+' tenu pendant la perte de focus : reste tenu, rien ne part');vide()}
fin();
