#!/usr/bin/env node
/* Tests déterministes du dosage des tirs humains en face-à-face (type « one », issue 37, P1.5) : la jauge règle vitesse et hauteur.
   Usage : node outils/tests/test_tirs.mjs   (Node 22, sans navigateur : vraies fonctions human(), shoot() et ballStep())
   MESURES=1 affiche le tableau des 20 cases ; JS=/chemin/js/ mesure une autre version du jeu. */
let graine=1;Math.random=()=>{graine=(Math.imul(1664525,graine)+1013904223)>>>0;return graine/4294967296}; // avant l'import : rnd = Math.random
// DOM neutre : n'importe quel élément accepte tout (rendu, menus et sons absents)
const el=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?h=>h==='number'?0:'':k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='length'?0:k in t&&k!=='name'?t[k]:el,set:(t,k,v)=>{t[k]=v;return true},apply:()=>el,construct:()=>el});
for(const[k,v]of Object.entries({location:{search:'',href:'',hostname:''},localStorage:{getItem:()=>null,setItem(){}},navigator:{userAgent:'',platform:'',getGamepads:()=>[],maxTouchPoints:0},window:globalThis,addEventListener(){},
  matchMedia:()=>({matches:false,addEventListener(){}}),document:{querySelector:()=>el,getElementById:()=>el,querySelectorAll:()=>[],addEventListener(){},createElement:()=>el,body:el,documentElement:el},MutationObserver:function(){return el},ResizeObserver:function(){return el},requestAnimationFrame:()=>0,innerWidth:1280,innerHeight:720,devicePixelRatio:1}))
  Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
const J=process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href;
const S=await import(J+'core/state.js'),B=await import(J+'physics/ball.js'),{human}=await import(J+'ui/input.js');
const h=1/120,PW=105;let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
S.provideHooks({MS:()=>({sh:0,on:0}),segD:(p,a,b)=>{const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t)},
  HBL:['Ras du sol','Mi-hauteur','Lucarne','Trop appuyé'],SHK:{},flashes(){},com(){},sfxKick(){},comNarr(){},switchCtrl(){},offsideSet:()=>[],maxSpd:()=>7,pick:a=>a[0]});
// tireur à d mètres du but, dans l'axe, gardien à 1 m de sa ligne ; marqueur : adversaire à 1,5 m sur le côté (le tir n'est plus « one »)
function tir({d,ch,dir=1,g=1,hum=true,marqueur=false,ctrl=true}){
  const X=x=>dir>0?x:PW-x,eq=(dr,hm)=>({dir:dr,human:hm,T:{s:[88,85,85,85,85],c:'A',n:''},pl:[],st:{sh:0,on:0,pa:0}}),A=eq(dir,hum),D=eq(-dir,false);
  const pl=(tm,role,x,y)=>{const p={team:tm,role,i:tm.pl.length,num:9,name:'',x:X(x),y,vx:0,vy:0,dvx:0,dvy:0,fx:tm.dir,fy:0,sta:1,near:0,cool:0,stun:0,slide:0,charge:0,qs:0,lockT:0};tm.pl.push(p);if(role==='GK')tm.gk=p;return p};
  pl(A,'GK',3,34);const c=pl(A,'FW',PW-d-.5,34);pl(D,'GK',PW-1,34);pl(D,'DF',40,5);if(marqueur)pl(D,'DF',PW-d-.5,35.5);if(ctrl)A.ctrl=c;
  S.setG({time:50,t:50,live:50,dur:600,fat:1,diff:1,half:1,phase:'play',spType:null,teams:[A,D],A,B:D,ex:0,ball:{owner:c,x:X(PW-d),y:34,z:0,vx:0,vy:0,vz:0,spin:0,kt:-9,lastTeam:A,touch:c}});
  graine=g;const b=S.G.ball;
  if(hum&&ctrl){ // vraie commande : touche Tir tenue puis relâchée
    const map={l:[],r:[],u:[],d:[],pass:[],shoot:['T'],sw:[],sprint:[],lob:[],skill:[],thru:[]};S.K.T=true;const n=Math.round(ch*.9/h);for(let i=0;i<n;i++){human(A,map,h,false);b.owner=c;b.x=X(PW-d);b.y=34}
    c.fx=dir;c.fy=0;graine=g;delete S.K.T;S.U.T=true;human(A,map,h,true);delete S.U.T}
  else B.shoot(c,ch,34,false);
  const r={k:S.G.lastShotK,v:Math.hypot(b.vx,b.vy,b.vz),vz:b.vz,vx:b.vx,vy:b.vy,spin:b.spin,zmax:0,z:null,y:null},q={x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,spin:b.spin},gx=X(PW);
  for(let i=0;i<900;i++){const x0=q.x,z0=q.z,y0=q.y;B.ballStep(q,h);if((q.x-gx)*dir>=0){const f=(gx-x0)/(q.x-x0);r.z=z0+(q.z-z0)*f;r.y=y0+(q.y-y0)*f;r.zmax=Math.max(r.zmax,r.z);break}r.zmax=Math.max(r.zmax,q.z)}
  r.cadre=r.z!=null&&r.z<2.44&&Math.abs(r.y-34)<3.66;return r}
const moy=(o,dirs=[1,-1])=>{const L=dirs.flatMap(dir=>Array.from({length:20},(_,i)=>tir({...o,dir,g:i+1}))),m=f=>L.reduce((s,r)=>s+f(r),0)/L.length;
  return{k:[...new Set(L.map(r=>r.k))].join('/'),v:m(r=>r.v),vz:m(r=>r.vz),z:m(r=>r.z),zmax:m(r=>r.zmax),ras:L.filter(r=>r.zmax<=.15).length,cad:L.filter(r=>r.cadre).length,ec:m(r=>Math.abs(r.y-34)),n:L.length}};
const DS=[6,11,16,22,30],CH=[.25,.5,.75,1],f=x=>x.toFixed(2);
if(process.env.MESURES){for(const d of DS)for(const ch of CH){const r=moy({d,ch});console.log([d,ch*100,r.k,f(r.v),f(r.vz),f(r.z),f(r.zmax),r.ras+'/40',r.cad+'/40',f(r.ec)].join(' | '))}process.exit(0)}
const eq=(a,b)=>['v','vz','vx','vy','spin','zmax'].every(n=>Math.abs(a[n]-b[n])<1e-9);
for(const d of DS){const R=CH.map(ch=>moy({d,ch})),l=g=>R.map(r=>f(g(r))).join(' / ');
  if(d<19)ok(R.every(r=>r.k==='one'),`${d} m : face-à-face, le type reste « one »`,R.map(r=>r.k).join(' / '));
  ok(R.every((r,i)=>!i||r.v>R[i-1].v+1)&&R[0].v>21,`${d} m : la vitesse monte avec la jauge, jamais sous l'ancienne (21 m/s)`,l(r=>r.v)+' m/s');
  ok(R[0].ras===40&&R.slice(1).every(r=>r.ras===0),`${d} m : tir ras de terre à 25 %, tir levé dès 50 %`,l(r=>r.zmax)+' m au plus haut');
  ok(R[1].z>.6&&R[1].z<1.5&&R[2].z>1.6&&R[2].z<2.44&&R[3].z>2.44,`${d} m : hauteur au but, mi-hauteur à 50 %, lucarne à 75 %, trop appuyé à 100 %`,l(r=>r.z)+' m');
  if(d<19)ok(R.slice(0,3).every(r=>r.cad>=36)&&R.every(r=>r.ec<3.2),`${d} m : précision gardée jusqu'à 75 % (au moins 36 tirs cadrés sur 40)`,R.map(r=>r.cad).join(' / '))}
// deux sens : même tir, en miroir (tir placé par la touche haut/bas exclu, hasard identique)
for(const d of DS){const m=[1,-1].map(dir=>CH.map(ch=>moy({d,ch},[dir])));ok(CH.every((_,i)=>Math.abs(m[0][i].v-m[1][i].v)<.8&&Math.abs(m[0][i].z-m[1][i].z)<.15),`${d} m : mêmes vitesses et hauteurs dans les deux sens`,m.map(L=>L.map(r=>f(r.v)+' m/s '+f(r.z)+' m').join(', ')).join(' | '))}
// paliers de la jauge (30, 60, 88 %)
{const z=[.28,.32,.58,.62,.86,.9].map(ch=>moy({d:11,ch}).z);ok(z[0]===0&&z[1]>.6&&z[2]<1.5&&z[3]>1.6&&z[4]<2.44&&z[5]>2.3,'11 m : changement de hauteur à 30, 60 et 88 % de la jauge',z.map(f).join(' / ')+' m')}
// CPU, adverse ou coéquipier du joueur humain : face-à-face inchangé (18 à 22 m/s + niveau, ras de terre, sans effet de la charge)
for(const[nom,o]of[['CPU',{hum:false}],['coéquipier joué par le CPU',{ctrl:false}]])for(const d of[11,16]){let id=true,vmin=99,vmax=0,zm=0;
  for(const dir of[1,-1])for(let g=1;g<=20;g++){const T=CH.map(ch=>tir({...o,d,dir,g,ch}));if(!T.every(t=>t.k==='one'||t.k==='chip'))id=false;for(const t of T){vmin=Math.min(vmin,t.v);vmax=Math.max(vmax,t.v);zm=Math.max(zm,t.zmax)}if(o.hum===false&&!T.every(t=>eq(t,T[0])))id=false}
  ok(id&&vmin>16.5&&vmax<24&&zm<.15,`${nom}, ${d} m : face-à-face inchangé, sans effet de la jauge`,`${f(vmin)} à ${f(vmax)} m/s, ${f(zm)} m au plus haut`)}
// marqueur proche : le tir n'est pas « one », dosage existant conservé
{const R=CH.map(ch=>moy({d:11,ch,marqueur:true}));ok(R.every(r=>!/one/.test(r.k))&&R[0].z===0&&R[1].z>.6&&R[2].z>1.6&&R[3].z>2.44,'11 m, adversaire à 1,5 m : dosage existant conservé',R.map(r=>r.k+' '+f(r.z)).join(' / '))}
console.log(fails?`${fails} échec(s)`:'tous les tests réussis');process.exit(fails?1:0)
