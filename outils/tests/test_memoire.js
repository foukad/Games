#!/usr/bin/env node
/* Chargement et mémoire (P3.2) dans Chrome : rien d'un match ne reste après lui, chaque ressource n'est décodée qu'une fois,
   le menu répond avant l'arrivée des modèles. Les objets vivants sont comptés par Chrome après ramasse-miettes (outils/perf/banc_memoire.js).
   Usage : node outils/tests/test_memoire.js [racine]   (Node 22 et Chrome, variable CHROME) */
const {mesure}=require('../perf/banc_memoire.js'),racine=process.argv[2];
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
(async()=>{
  for(const profil of['auto','tv']){const r=await mesure({racine,profil,matchs:3,taille:'640x360'}),M=r.matchs,a=M[0],z=M[2],s=k=>M.map(m=>m[k]).join(', ');
    ok(r.chargement.etat==='ok'&&r.erreurs.length===0,profil+' : modèles chargés, aucune erreur',r.erreurs.join(';')||r.chargement.etat);
    for(const k of['contextes','scenes'])ok(M.every(m=>m[k]===a[k]),`${profil} : ${k} vivants stables sur trois matchs`,s(k));
    for(const k of['textures','materiaux','canvas'])ok(z[k]<=a[k]*1.05+2,`${profil} : ${k} vivants stables sur trois matchs`,s(k));
    ok(z.canvasMo<=a.canvasMo*1.05+1,profil+' : mémoire des canvas stable',s('canvasMo')+' Mo');
    ok(z.tasMo-a.tasMo<5,profil+' : tas JavaScript stable',s('tasMo')+' Mo');
    ok(r.menu.scenes===r.accueil.scenes&&r.menu.contextes===r.accueil.contextes,profil+' : retour au menu, rendu du match libéré',`scènes ${r.menu.scenes}, contextes ${r.menu.contextes}`);
    ok(M.every(m=>m.reperes&&m.reperesVus===2),profil+' : repères des coups de pied arrêtés dans la scène à chaque match');
    ok(M.every(m=>m.remplacements<=0),profil+' : les remplacements n\'accumulent pas de textures',s('remplacements'));
    ok(M.every(m=>m.ballon),profil+' : ballon 3D présent à chaque match');
    ok(z.b64===0&&r.menu.donneesMo===0,profil+' : ressources décodées une seule fois, texte libéré',`décodages au 3e match ${z.b64}, reste ${r.menu.donneesMo} Mo`)}
  const t=(await mesure({racine,retard:3000,matchs:0,taille:'640x360'})).tot;
  ok(t.menuPendant,'le menu répond avant la fin du téléchargement');
  ok(t.attend,'match demandé trop tôt : il attend et le dit');
  ok(t.joueurs===22&&!t.message,'puis démarre avec les 22 joueurs animés',t.joueurs);
  ok(t.contextes===2&&t.scenes===2,'un double appui ne lance qu\'un match',`contextes ${t.contextes}`);
  ok(t.sonsDecodes===7,'les 7 sons sont décodés, une fois',t.sonsDecodes);
  console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
