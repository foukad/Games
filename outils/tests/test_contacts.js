#!/usr/bin/env node
/* Contacts et appuis des animations (P3.2) : gardien-ballon, pied-ballon, glissement des pieds, à 30, 60 et 120 poses/s.
   Usage : node outils/tests/test_contacts.js [racine d'une autre version du jeu]   (Node 22 et Chrome, variable CHROME) */
const path=require('path'),fs=require('fs'),{ouvre}=require('./banc_contacts.js'),ROOT=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
(async()=>{const o=await ouvre(ROOT),J=e=>o.ev(e);
 const t=path.join(ROOT,'js/data/plongeons.js');if(fs.existsSync(t)){const a=await J(require('../anim/enveloppes_gardien.js'));ok(fs.readFileSync(t,'utf8').includes(a),'gardien : la table des plongeons correspond aux clips embarqués')}
 for(const e of[0,1]){let ref;for(const pps of[120,60,30]){const R=await J(`X.tirs(${e},${pps})`),I=R.filter(r=>/prise|dév/.test(r.res)),h=I.filter(r=>r.z),loin=I.filter(r=>r.d>.3),m=L=>(100*L.reduce((a,r)=>a+r.d,0)/L.length).toFixed(1);
   ok(h.length>=18&&!h.some(r=>r.d>.3),`gardien ${e+1}, ${pps} poses/s : aucun arrêt haut à plus de 30 cm du corps`,`${h.length} arrêts hauts, ${m(h)} cm en moyenne, ${(100*Math.max(...h.map(r=>r.d))).toFixed(0)} au plus`);
   ok(I.length>=40&&loin.length<=1,`gardien ${e+1}, ${pps} poses/s : 48 tirs, au plus un contact lointain`,`${I.length} interventions, ${loin.length} à plus de 30 cm`);
   const s=JSON.stringify(R.map(r=>[r.res,r.i,r.dy]));if(ref)ok(s===ref,`gardien ${e+1}, ${pps} poses/s : mêmes décisions qu'à 120 poses/s`);else ref=s}}
 for(const fps of[120,60,30]){const R=(await J(`[0,1].flatMap(e=>[1,-1].flatMap(s=>[1,4,8,12].flatMap(j=>[12,20].map(v=>X.ramasse(e,s,j,v,${fps})))))`)).filter(Boolean),S=Math.max(...R.map(r=>r.saut)),l=Math.max(...R.map(r=>r.leve??9)),bas=R.filter(r=>r.bas<.1149);
   ok(R.length>=8&&S<.4,`gardien debout, ballon au sol, ${fps} images/s : le ballon affiché ne saute pas dans les mains`,`${R.length} prises, ${S} m au plus en une image`);ok(!bas.length,`gardien debout, ballon au sol, ${fps} images/s : il ne s'enfonce pas dans le gazon`,`${bas.length} prises sur ${R.length}, centre à ${Math.min(...R.map(r=>r.bas))} m au plus bas`);ok(l<.3,`gardien debout, ballon au sol, ${fps} images/s : il quitte le gazon dans les mains`,`écart ${l} m au plus`)}
 for(const pps of[120,60,30]){const r=await J(`X.resF(${pps})`);
   ok(r.far===0,`frappes, ${pps} poses/s : aucun départ à plus de 30 cm du pied`,`${r.d} cm en moyenne, ${r.max} au plus, élan ${r.lag} ms, ${r.lagMax} au plus`);ok(r.imp==='1',`frappes, ${pps} poses/s : une seule impulsion par frappe`,r.imp)}
 for(const pps of[120,60,30])for(const[l,v,a,s]of[['marche 1,2 m/s',1.2,0,.1],['côté droit 4 m/s',4,90,.1],['côté gauche 4 m/s',4,-90,.1],['arrière droit 4 m/s',4,135,.1],['course 5 m/s',5,0,.05],['sprint 8 m/s',8,0,.05]]){
   const r=await J(`X.pas(${v},${a},${pps})`);ok(r.g<s,`${l}, ${pps} poses/s : glissement < ${s} m/s`,r.g+' m/s')}
 const e=await J('__errs');ok(!e.length,'aucune erreur dans la page',e.join(' | ')||null);
 o.fin();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
