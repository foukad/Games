#!/usr/bin/env node
/* Public et effets de but dans Chrome : silhouettes et gestes de l'atlas (écran simple et Retina), torches chez les supporters du buteur, confettis du bon côté,
   rien pendant le ralenti, budget par profil.   Usage : node outils/tests/test_public.mjs [racine]   (Node 22 et Chrome, variable CHROME) */
import{ouvre}from'./page.mjs';
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
/* pixels couverts par case de l'atlas ; haut : part couverte au-dessus des épaules pendant que les bras se lèvent */
const ATLAS=`(()=>{const R=V.R3,t=R.fanRT[0],w=t.width,h=t.height,b=new Uint8Array(w*h*4);R.rd.readRenderTargetPixels(t,0,0,w,h,b);const cw=w/32,ch=cw*2,nr=h/ch,a=[];
  const M=(r,c)=>{const o=new Uint8Array(cw*ch);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)o[y*cw+x]=b[((r*ch+y)*w+c*cw+x)*4+3]>127?1:0;return o},S=m=>m.reduce((p,v)=>p+v,0)/m.length,E=(m,n)=>m.reduce((p,v,i)=>p+(v!==n[i]),0)/m.length;
  for(let r=0;r<nr;r++){a.push([]);for(let c=0;c<32;c++)a[r].push(S(M(r,c)))}
  return{nr,cw,min:Math.min(...a.flat()),max:Math.max(...a.flat()),sil:[1,2,3].map(r=>E(M(0,0),M(r,0))),haut:[21,22,23,24,25,26].map(c=>{const m=M(0,c);return S(m.slice(Math.round(ch*.76)*cw))})}})()`;
const un=async({gfx,dpr=1})=>{const n=gfx+(dpr>1?', écran Retina':''),P=await ouvre({racine:process.argv[2],taille:[960,540],reglages:{gfx,tod:'nuit'},dpr});await P.ev(`__match('MAR','FRA')`);
  const a=await P.ev(ATLAS);ok(a.nr===4&&a.min>.08&&a.max<.6,`${n} : 4 silhouettes, 32 poses, aucune case vide`,`${a.min.toFixed(2)} à ${a.max.toFixed(2)}`);ok(a.sil.every(v=>v>.01),`${n} : silhouettes différentes`,a.sil.map(v=>v.toFixed(3)));{const d=a.haut.slice(1).map((v,i)=>v-a.haut[i]),t=a.haut[5]-a.haut[0];ok(t>.02&&d.every(v=>v>-.01&&v<t*.7),`${n} : les bras se lèvent par étapes`,a.haut.map(v=>v.toFixed(3)))};
  if(dpr===1)for(const[c,x]of[['A',104],['B',1]]){const r=await P.ev(`(()=>{const G=S.G,F=V.R3.butFx;G.phase='play';G.goalT=null;G.rpS=null;G.ball.x=${x};G.ball.touch=G.${c}.pl[9];L.goal(G.${c});const X=F.torches.map(f=>[f.p.x,f.p.z]);let m=0;for(let i=0;i<50;i++){F.maj(.1);m=Math.max(m,F.etat().fumee+F.etat().torches)}
      const e=F.etat();G.rpS={};F.maj(.01,true);const cache=!F.etat().confettis;G.rpS=null;for(let i=0;i<200;i++)F.maj(.1);return{X,m,e,cache,fin:F.etat()}})()`);
    const sien=r.X.filter(([x,z])=>c==='A'?x<-60:x>60).length;ok(r.X.length>3&&sien>=r.X.length/2&&!r.X.some(([x])=>c==='A'?x>62:x<-62),`${n}, but de ${c} : torches chez ses supporters`,`${sien} sur ${r.X.length} derrière le but`);
    ok(r.e.confettis&&r.cache,`${n}, but de ${c} : confettis, masqués pendant le ralenti`);ok(r.e.fumee>5&&r.m<=r.e.max,`${n}, but de ${c} : fumée dans son budget`,`${r.m} sur ${r.e.max}`);ok(!r.fin.fumee&&!r.fin.torches&&!r.fin.confettis,`${n}, but de ${c} : tout s'éteint`)}
  const e=await P.ev('[...__errs,...(V.R3.fanErr?[V.R3.fanErr]:[])]');ok(!e.length,n+' : aucune erreur',e.join(';'));P.fin()};
await Promise.all([{gfx:'auto'},{gfx:'auto',dpr:2},{gfx:'tv'}].map(un));
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
