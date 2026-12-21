#!/usr/bin/env node
/* Tests déterministes de gkCross() (prédiction du tir par le gardien) : précision et cache.
   Usage : node outils/tests/test_gardien.mjs   (Node 22, sans navigateur : modules du jeu chargés avec un DOM minimal) */
Object.assign(globalThis,{location:{search:'',href:'',hostname:''},localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},
  document:{querySelector:()=>null,addEventListener(){},createElement:()=>({getContext:()=>null,style:{}})}});globalThis.window=globalThis;Math.random=()=>.1; // rnd() fixé (tirages déterministes)

const J=new URL('../../js/',import.meta.url).href;
const S=await import(J+'core/state.js'),B=await import(J+'physics/ball.js'),{gkCross,gkAI}=await import(J+'ai/goalkeeper.js');
S.setG({time:0,teams:[]});const G=S.G,X=gkCross.X,h=1/120,LX=104;let fails=0;
const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
const truth=b0=>{const c={...b0};for(let i=0;i<400;i++){const x0=c.x,y0=c.y;B.ballStep(c,h);if(c.x>=LX){const u=(LX-x0)/(c.x-x0);return y0+(c.y-y0)*u}}return null};
const shot=()=>({x:84,y:28,z:0,vx:24,vy:2,vz:2.5,spin:1,owner:null});
// trajectoire réelle pas à pas, gkCross appelé à chaque pas ; dev(b) modifie le ballon au pas 30
function run(dev){const b=shot();G.time=0;X.key=null;const n0=X.n||0,h0=X.hit||0;let err=0;
  for(let i=0;i<60;i++){if(i===30&&dev)dev(b);const r=gkCross(b,LX);if(i>=30&&!b.owner&&r){const T=truth(b);err=Math.max(err,Math.abs(r.y-T))}B.ballStep(b,h);G.time+=h}
  return{sims:(X.n||0)-n0,hits:(X.hit||0)-h0,err}}
{const r=run();ok(r.sims===1&&r.hits===59&&r.err<1e-9,'trajectoire normale : une seule simulation, cache utilisé ensuite',`${r.sims} simulation, ${r.hits} lectures du cache, erreur ${r.err.toExponential(1)} m`)}
for(const[l,dev]of[['déviation latérale (vy = -3)',b=>{b.vy=-3}],['changement d\'effet (spin = 0)',b=>{b.spin=0}],['changement de vitesse (vx = -23)',b=>{b.vx=-23}]]){
  const r=run(dev);ok(r.sims===2&&r.err<1e-9,l+' : cache invalidé au pas de la déviation',`${r.sims} simulations, erreur ${r.err.toExponential(1)} m`)}
{const r=run(b=>{b.owner={}});ok(r.sims===31&&r.hits===29,'changement de possession : cache jamais relu tant que le ballon a un porteur',`${r.sims} simulations, ${r.hits} lectures`)}
// temps restant : état reconnu au pas k-1, k ou k+1 de l'estimation (ordre IA/physique), et appel une image sur 4/2/1 (30/60/120 FPS)
const tT=b0=>{const c={...b0};for(let i=0;i<400;i++){const x0=c.x;B.ballStep(c,h);if(c.x>=LX)return (i+(LX-x0)/(c.x-x0))*h}return null};
for(const o of[-1,0,1]){const b=shot();G.time=0;X.key=null;gkCross(b,LX);for(let i=0;i<20;i++)B.ballStep(b,h);G.time=(20+o)*h;const h0=X.hit||0,r=gkCross(b,LX),e=Math.abs(r.t-tT(b));
  ok((X.hit||0)>h0&&e<1e-9,`temps restant, état reconnu au pas k${o<0?'-1':o>0?'+1':''}`,`erreur ${(e*1000).toFixed(3)} ms`)}
for(const fps of[30,60,120]){const b=shot(),ev=120/fps;G.time=0;X.key=null;let e=0,n=0;for(let i=0;i<90;i++){if(i%ev===0){const r=gkCross(b,LX),T=tT(b);if(r&&T!=null){e=Math.max(e,Math.abs(r.t-T));n++}}B.ballStep(b,h);G.time+=h}
  ok(e<1e-9,`temps restant à ${fps} FPS`,`${n} appels, erreur max ${(e*1000).toFixed(3)} ms`)}
// P0.4.2 contact gardien-ballon : présélection par rayon (ancienne règle seule) puis volumes orientés (gkReach)
{const tm={dir:1},R=g=>1.5+(g.dive>0?.9:0),cas=[
  ['derrière le gardien',{x:5,y:34,dive:0},{x:4.11,y:35.04,z:0},false],
  ['ballon bas latéral hors de portée',{x:5,y:34,dive:0},{x:5.2,y:34.9,z:.1},false],
  ['contact proche du corps',{x:5,y:34,dive:0},{x:4.8,y:34.2,z:1},true],
  ['contact de la jambe au sol',{x:5,y:34,dive:0},{x:5.4,y:34.5,z:0},true],
  ['bras à hauteur de poitrine',{x:5,y:34,dive:0},{x:5.4,y:33.05,z:1.3},true],
  ['arrêt debout à portée',{x:5,y:34,dive:0},{x:5.3,y:34.8,z:1},true],
  ['ballon hors de portée (2,3 m de côté, plongeon)',{x:5,y:34,dive:.3,dvT:.6,dvs:1,dvh:.5},{x:5,y:36.3,z:.5},false],
  ['plongeon du bon côté',{x:5,y:34,dive:.3,dvT:.6,dvs:1,dvh:.5},{x:5.2,y:35.6,z:.6},true],
  ['plongeon du mauvais côté',{x:5,y:34,dive:.3,dvT:.6,dvs:1,dvh:.5},{x:5.2,y:32.4,z:.6},false],
  ['ballon haut hors de portée (2,05 m, 1,45 m de côté)',{x:5,y:34,dive:0},{x:5,y:35.45,z:2.05},false]];
 for(const[l,g,b,exp]of cas){const av=Math.hypot(b.x-g.x,b.y-g.y)<R(g),ap=av&&B.gkReach(g,b,tm);ok(ap===exp,'contact gardien : '+l,`avant ${av?'arrêt':'rien'}, après ${ap?'arrêt':'rien'}`)}}
// P0.4.3 sorties du gardien (issue 24) : prise dans les pieds (gkAI) et reprise générique (ballPhys) soumises à gkReach
{S.provideHooks({clearPen(){},foul(){},inBox:(tm,x,y)=>{const a=tm.dir>0?x:105-x;return a<16.5&&Math.abs(y-34)<20.16},maxSpd:()=>6,sfxKick(){},protGK:()=>null,com(){},ooh(){},crowdMood(){},flashes(){},segD:()=>9,pickPass:()=>null,GP:{},TJ:{}});
 const mk=dir=>{const T={T:{s:[75,75,75,75,75]},dir,pl:[],human:false};return T};
 const pl=(tm,role)=>{const p={team:tm,role,i:0,x:0,y:0,vx:0,vy:0,dvx:0,dvy:0,fx:tm.dir,fy:0,stun:0,dive:0,hold:0,charge:0,num:role==='GK'?1:9};tm.pl.push(p);if(role==='GK')tm.gk=p;return p};
 const sortie=(dir,cas)=>{const A=mk(dir),Bt=mk(-dir),gk=pl(A,'GK'),o=pl(Bt,'ST'),m=v=>dir>0?v:105-v,b={x:0,y:34,z:0,vx:-5*dir,vy:0,vz:0,owner:o,spin:0,kt:-9};
   S.setG({time:10,teams:[A,Bt],A,B:Bt,ball:b,diff:1,phase:'play',lastShot:-9});
   for(let i=0;i<=40;i++){const t=i/120;G.time=10+t;gk.x=m(5+3*t);gk.y=34;gk.vx=3*dir;gk.vy=0;gk.fx=dir;gk.stun=0;const[ax,ay,bx,by]=cas(t);o.x=gk.x+ax*dir;o.y=34+ay;b.x=o.x+bx*dir;b.y=o.y+by;b.z=0;b.owner=o;
     const d=Math.hypot(b.x-gk.x,b.y-gk.y),r=B.gkReach(gk,b,A);gkAI(gk,1/120);if(b.owner===gk)return{pris:true,d,r,t};}
   return{pris:false}};
 const CAS=[['frontal (1,317 m)',t=>[3-8*t,0,-.55,0],false],['latéral (1,440 m)',t=>[.4,3-7*t,0,-.45],false],['changement de direction (2,037 m)',t=>[3-8*t,4*Math.max(0,t-.1),0,.65],false],
   ['gardien en retard (2,008 m)',t=>[.9-9*t,2.1-2*t,-.65,0],false],['touche longue (0,417 m)',t=>[3-8*t,0,-1.45,0],true]];
 for(const dir of[1,-1])for(const[l,f,exp]of CAS){const r=sortie(dir,f);ok(exp?r.pris&&r.r:!r.pris||(r.r&&r.d<.9),`sortie ${l}${dir<0?' (miroir)':''} : ${exp?'acceptée':'refusée hors portée, prise seulement au contact'}`,r.pris?`prise à ${r.d.toFixed(3)} m, ${(r.t*1000).toFixed(0)} ms, gkReach ${r.r}`:'pas de prise')}
 for(const dir of[1,-1]){const A=mk(dir),Bt=mk(-dir),gk=pl(A,'GK'),g2=pl(Bt,'GK'),x=dir>0?5:100,b={x:x-.8*dir,y:34,z:0,vx:-3*dir,vy:0,vz:0,owner:null,spin:0,kt:-9,target:null};gk.x=x;gk.y=34;g2.x=105-x;g2.y=34;
   S.setG({time:10,teams:[A,Bt],A,B:Bt,ball:b,diff:1,phase:'play',lastShot:-9});B.ballPhys(1/120,true);ok(b.owner!==gk,`ballon libre à 0,80 m derrière le gardien${dir<0?' (miroir)':''} : refus`,b.owner===gk?'pris':'pas de prise')}}
S.setG({time:0,teams:[]});
{const b=shot();G.time=0;X.key=null;const t0=performance.now();for(let i=0;i<2000;i++){X.key=null;gkCross(b,LX)}const miss=(performance.now()-t0)/2;gkCross(b,LX);const t1=performance.now();for(let i=0;i<2000;i++)gkCross(b,LX);
  console.log(`performance : simulation ${miss.toFixed(1)} µs, lecture du cache ${((performance.now()-t1)/2).toFixed(2)} µs`)}
console.log(fails?`${fails} échec(s)`:'tous les tests réussis');process.exit(fails?1:0)
