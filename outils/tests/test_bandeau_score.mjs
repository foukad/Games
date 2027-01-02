#!/usr/bin/env node
/* Bandeaux du match précédent, dans Chrome : Coupe du monde, 1er match joué, 2e simulé, 3e lancé ; rien du 1er match ne doit rester à l'écran.
   Usage : node outils/tests/test_bandeau_score.mjs [racine]   (Node 22 et Chrome, variable CHROME) */
import{ouvre}from'./page.mjs';
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
const P=await ouvre({racine:process.argv[2],taille:[960,540],reglages:{comp:'wc',gfx:'eco'}});
await P.ev(`(async()=>{window.M=await import('/js/ui/menus.js');window.requestAnimationFrame=()=>0;
  window.__clic=q=>{const b=document.querySelector(q);if(!b)throw new Error('bouton absent : '+q);b.click()};
  window.__joue=async()=>{__clic('#cup [data-c="play"]');for(let i=0;i<240&&!(S.G&&S.G.lu);i++)await new Promise(r=>setTimeout(r,250));cancelAnimationFrame(S.raf);H.endLineups()};
  window.__vu=q=>{const e=document.querySelector(q);return e.getClientRects().length?e.textContent:''};
  M.startRun();M.showCup()})()`);
await P.ev('__joue()');
ok(await P.ev(`!__vu('#tick')`),'1er match : aucun bandeau de score au lancement');
const avant=await P.ev(`(()=>{const G=S.G;G.A.score=2;G.B.score=1;H.tkScore();H.banner('But !','2 - 1',3);const t=[__vu('#tick'),__vu('#ban')];G.phase='end';H.showEnd();return t})()`);
ok(/2 - 1/.test(avant[0])&&avant[1],'1er match : score affiché au coup de sifflet final',avant[0]);
await P.ev(`__clic('#box [data-a="cont"]')`);
await P.ev(`__clic('#cup [data-c="sim"]')`);
ok(await P.ev('S.cfg.run.round===2'),'2e match simulé, 3e journée à jouer');
await P.ev('__joue()');
const apres=await P.ev(`[__vu('#tick'),__vu('#ban'),S.G.A.score+'-'+S.G.B.score]`);
ok(!apres[0],"3e match : pas de bandeau de score du 1er match",apres[0]||'rien');
ok(!/But/.test(apres[1]),"3e match : pas d'annonce du 1er match",apres[1]||'rien');
await P.ev('H.tkScore()');const neuf=await P.ev(`__vu('#tick')`);
ok(/0 - 0/.test(neuf),'3e match : le rappel du score fonctionne toujours',neuf);
const errs=await P.ev('__errs');ok(!errs.length,'aucune erreur dans la page',errs.join(' ; ')||null);
P.fin();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
