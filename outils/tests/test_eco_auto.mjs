/* Repli automatique en Éco (P7) : après la bascule, l'image suit le même chemin de rendu qu'un match lancé en Éco (une seule passe vers l'écran),
   la mémoire du composer et de l'ombre est rendue, et le profil choisi revient au match suivant. Fin de match : cibles de rendu et textures
   des effets libérées. Chrome, rendu logiciel : comportement seulement, pas des images par seconde.   node outils/tests/test_eco_auto.mjs [racine] */
import{ouvre}from'./page.mjs';
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
/* dessins comptés par cible de rendu (null = écran) */
const avant=`{const P=WebGL2RenderingContext.prototype,b=P.bindFramebuffer;window.__c=new Map();P.bindFramebuffer=function(t,o){if(t!==this.READ_FRAMEBUFFER)this.__fb=o;return b.call(this,t,o)};
for(const k of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=P[k];P[k]=function(...a){const o=this.__fb||null;__c.set(o,(__c.get(o)||0)+1);return f.apply(this,a)}}
window.__image=()=>{__c.clear();V.draw(1/60);const g=document.querySelector('#gl'),x=g.getContext('webgl2'),p=new Uint8Array(4);let s=0;for(const[u,v]of[[.3,.3],[.5,.4],[.7,.2]]){x.readPixels(g.width*u|0,g.height*v|0,1,1,x.RGBA,x.UNSIGNED_BYTE,p);s+=p[0]+p[1]+p[2]}
  return{cibles:__c.size,ecran:__c.get(null)||0,fx:!!V.R3.fx,ombre:!!V.R3.sun.shadow.map,toile:g.width+'x'+g.height,profil:V.R3.info().profil,vide:!s}};
/* vraie boucle d'images, horloge simulée à 20 images/s, sans dessin */
window.__lent=(n,stop)=>{const G=S.G;let ts=Math.max(G.last||0,performance.now())+50;G.last=ts-50;const pr=[G.perf.pr];V.R3.noGL=true;for(let i=0;i<n&&!stop();i++){if(!G.paused&&G.phase!=='play'){G.phase='play';G.spOn=null}L.loop(ts+=50);if(pr.at(-1)!==G.perf.pr)pr.push(G.perf.pr)}V.R3.noGL=false;return pr}}`;
const P=await ouvre({racine:process.argv[2],taille:[640,360],avant,reglages:{tod:'nuit'}}),J=e=>P.ev(e);
const match=g=>J(`__match('FRA','GER',${JSON.stringify(g||{})})`),menu=()=>J('L.toMenu()');
try{
  await match({gfx:'auto',gfxA:null});const n=await J('__image()');ok(n.fx&&n.cibles>3&&n.ombre&&n.profil==='Normal','Normal : composer et ombre actifs',JSON.stringify(n));
  await J(`window.__mort=[];V.R3.fx.renderTarget1.addEventListener('dispose',()=>__mort.push('composer'));V.R3.sun.shadow.map.addEventListener('dispose',()=>__mort.push('ombre'));1`);
  const pr=await J(`__lent(400,()=>S.cfg.gfxA==='eco')`);ok(await J(`S.cfg.gfxA==='eco'`)&&pr.at(-1)===.75,'machine lente : résolution baissée puis bascule en Éco',pr.join(' → '));
  const a=await J('__image()');ok(a.cibles===1&&a.ecran>10&&!a.fx,'après la bascule : une seule passe, directe à l\'écran',JSON.stringify(a));
  ok(!a.ombre&&!a.vide,'sans carte d\'ombre, première image non vide');ok(await J(`[...new Set(__mort)].sort().join()`)==='composer,ombre','mémoire du composer et de l\'ombre rendue');
  for(const r of[.5,1,.75]){const o=await J(`V.R3.setPR(${r}),__image()`);ok(o.cibles===1&&!o.vide&&o.toile.startsWith(Math.floor(parseInt(n.toile)*r)+'x'),'changement de résolution '+r,o.toile)}
  await P.ecran(800,450);await J('new Promise(r=>setTimeout(r,300))');const t=await J('V.resize(),__image()');ok(t.cibles===1&&!t.vide&&t.toile.startsWith(Math.floor(await J('V.CW')*.75)+'x')&&t.toile!==a.toile,'écran redimensionné',t.toile);
  const p=await J(`(()=>{const G=S.G;G.paused=true;const t=G.time;__lent(60,()=>false);const fige=G.time===t;G.paused=false;__lent(5,()=>false);return{fige,repris:G.time>t,...__image()}})()`);ok(p.fige&&p.repris&&p.cibles===1&&!p.vide,'pause puis reprise');
  await menu();await match();const e=await J('__image()');ok(e.profil==='Éco'&&!e.fx&&e.ecran>10&&!e.vide,'match suivant : construit en Éco, sans composer',JSON.stringify(e));
  await menu();await J(`document.querySelector('#gfxv button[data-v="auto"]').click()`);await match();const r=await J('__image()');ok(r.profil==='Normal'&&r.fx&&r.ombre&&!r.vide,'Auto choisi de nouveau : rendu Normal complet',JSON.stringify(r));
  /* fin de match : ce que le parcours de la scène ne voit pas */
  await J(`window.__mort=[];for(const[k,o]of Object.entries({stade0:V.R3.fanRT[0],stade1:V.R3.fanRT[1],drapeaux:V.R3.flagU.uM.value,ombre:V.R3.sun.shadow.map}))o.addEventListener('dispose',()=>__mort.push(k));1`);await menu();
  const m=await J('__mort.slice().sort().join()');ok(m==='drapeaux,ombre,stade0,stade1','fin de match : atlas du public, drapeaux et ombre libérés',m||'rien');
  await match({gfx:'tv'});const v=await J(`(()=>{const pr=__lent(200,()=>false);return{pr,eco:S.cfg.gfxA||null,...__image()}})()`);ok(v.profil==='Télé'&&!v.eco&&!v.fx&&!v.vide&&Math.abs(v.pr.at(-1)/v.pr[0]-.75)<.02,'Télé : ses paliers de résolution, pas de repli Éco',v.pr.map(x=>x.toFixed(2)).join(' → '));
  const er=await J('__errs.join()');ok(!er,'aucune erreur',er);
}finally{P.fin()}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
