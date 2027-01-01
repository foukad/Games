#!/usr/bin/env node
/* Sons et pause (P6, lot 2) dans Chrome, avec la vraie boucle et le vrai moteur audio : rien ne démarre ni ne s'entend pendant la pause,
   chaque son différé d'un but part une seule fois, et rien d'un match ne passe dans le suivant.
   Usage : node outils/tests/test_audio_pause.mjs [racine]   (Node 22 et Chrome, variable CHROME) */
import{ouvre}from'./page.mjs';
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
const P=await ouvre({racine:process.argv[2],taille:[640,360],reglages:{gfx:'eco',snd:true},avant:`
  window.__dep=[];for(const C of[AudioBufferSourceNode,OscillatorNode]){const f=C.prototype.start;C.prototype.start=function(...a){const G=window.S&&S.G;__dep.push({c:this.context,b:this.buffer||null,f:this.frequency?Math.round(this.frequency.value):0,p:!!(G&&G.paused),g:G,t:G&&G.time,ph:G&&G.phase});return f.apply(this,a)}}
  window.__an=[];{const f=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(d===this.context.destination&&!this.__an){const n=this.__an=this.context.createAnalyser();n.fftSize=32768;f.call(this,n);__an.push(n)}return f.call(this,d,...a)}}`});
await P.ev(`(async()=>{const at=ms=>new Promise(r=>setTimeout(r,ms));window.__at=at;
  window.__jeu=async()=>{await __match('MAR','FRA');window.requestAnimationFrame=__raf;S.G.lu=null;S.G.last=performance.now();S.setRaf(requestAnimationFrame(L.loop));for(let i=0;i<100&&!(A.SB.joy&&A.crowd&&A.crowd.out);i++)await at(100);S.G.chantT=99;S.G.shT=99;
    __dep.length=0};
  window.__but=c=>{const G=S.G;Object.assign(G,{phase:'play',spOn:null,adv:null,goalT:null});Object.assign(G.ball,{owner:null,x:c==='A'?104:1,y:34,touch:G[c].pl[9]});L.goal(G[c]);G.cel0=G.goalT};
  /* attend t secondes de match */window.__jusqua=async t=>{for(let i=0;i<600&&S.G.time-S.G.cel0<t&&S.G.phase==='goal';i++)await at(20)};
  window.__n=()=>({joie:__dep.filter(d=>d.b&&d.b===A.SB.joy).length,clameur:__dep.filter(d=>d.b&&d.b===A.SB.cheer).length,chant:__dep.filter(d=>d.b===null&&d.p===false&&d.t-S.G.cel0>2.45&&d.ph==='goal'&&d.f<20&&d.f>3).length,enPause:__dep.filter(d=>d.p&&(!A.AA||d.c===A.AC)).length});
  /* crête de tout ce qui n'est pas l'ambiance, sur les 0,7 dernières secondes */window.__crete=()=>{let m=0;for(const n of __an){if(n.context!==A.AC)continue;const a=new Float32Array(n.fftSize);n.getFloatTimeDomainData(a);for(const v of a)m=Math.max(m,Math.abs(v))}return m}})()`);
const ref={};
for(const c of['A','B']){
  await P.ev(`__jeu()`);const sans=await P.ev(`(async()=>{__but('${c}');await __jusqua(3.2);return __n()})()`);ref[c]=sans;
  ok(sans.joie===1&&sans.clameur===1&&sans.chant>20,`but de ${c}, sans pause : clameur, joie et chant une fois chacun`,JSON.stringify(sans));
  await P.ev(`__jeu()`);const r=await P.ev(`(async()=>{__but('${c}');await __jusqua(.5);H.togglePause();await __at(3000);const p=__n(),t0=A.AC.currentTime;await __at(400);const o={pause:p,avance:A.AC.currentTime-t0,amb:A.AA?A.AA.state:'?'};H.togglePause();await __jusqua(3.2);o.apres=__n();return o})()`);
  ok(r.pause.joie===0&&r.pause.enPause===0,`but de ${c}, pause à 0,5 s : aucun son ne démarre pendant 3 s de pause`,JSON.stringify(r.pause));
  ok(r.avance===0&&r.amb==='running',`but de ${c} : sons du jeu gelés, ambiance du stade conservée`,`avance ${r.avance} s, ambiance ${r.amb}`);
  ok(r.apres.joie===1&&r.apres.clameur===1&&r.apres.chant===sans.chant,`but de ${c}, reprise : joie et chant partent une seule fois`,JSON.stringify(r.apres))}
/* pause au milieu du chant déjà programmé, deux fois de suite */
await P.ev(`__jeu()`);{const r=await P.ev(`(async()=>{__but('A');await __jusqua(3.4);const o={avant:__n().chant};for(let k=0;k<2;k++){H.togglePause();await __at(300);o['t'+k]=A.AC.currentTime;await __at(900);o['d'+k]=A.AC.currentTime-o['t'+k];H.togglePause();await __at(900);o['s'+k]=__crete()}o.fin=__n();return o})()`);
  ok(r.d0===0&&r.d1===0,'pause pendant le chant : il s\'arrête avec le jeu',`${r.d0}, ${r.d1}`);ok(r.s0>.01&&r.s1>.01&&r.fin.chant===r.avant&&r.fin.joie===1,'reprise : le chant continue, sans être relancé',`crêtes ${r.s0.toFixed(2)} et ${r.s1.toFixed(2)}`)}
/* ralenti : rien n'est relancé pendant ni après */
await P.ev(`__jeu()`);{const r=await P.ev(`(async()=>{const G=S.G;await __at(1500);__but('A');for(let i=0;i<900&&G.phase!=='replay';i++)await __at(20);const o={ph:G.phase};__dep.length=0;await __at(600);H.togglePause();await __at(700);o.p=__n();H.togglePause();await __at(300);document.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));for(let i=0;i<300&&G.phase==='replay';i++)await __at(20);await __at(1500);o.n=__n();return o})()`);
  ok(r.ph==='replay'&&r.p.enPause===0,'ralenti mis en pause : aucun son ne démarre',r.ph);ok(r.n.joie===0&&r.n.clameur===0,'ralenti passé : joie et clameur ne sont pas rejouées',JSON.stringify(r.n))}
/* changement de match : but puis pause puis match suivant, et but puis menu */
await P.ev(`__jeu()`);{const r=await P.ev(`(async()=>{__but('A');await __jusqua(.5);const vieux=S.G;H.togglePause();await __at(300);const n=__an.length;await __jeu();await __at(300);__an.splice(0,n);const o={c:0,etat:A.AC.state};await __at(3500);o.n=__n();o.vieux=__dep.filter(d=>d.g===vieux).length;__but('B');await __jusqua(3.2);o.b=__n();L.toMenu();await __at(200);__dep.length=0;await __at(3000);o.menu=__dep.length;o.etat2=A.AC.state;return o})()`);
  ok(r.n.joie===0&&r.n.clameur===0&&r.vieux===0,'match suivant lancé depuis la pause : aucun son de l\'ancien but',JSON.stringify(r.n));ok(r.etat==='running'&&r.b.joie===1&&r.b.chant===ref.B.chant,'deuxième match : ses propres sons, une fois chacun',JSON.stringify(r.b));
  ok(r.menu===0&&r.etat2==='running','retour au menu : plus aucun son programmé',r.menu)}
const e=await P.ev('__errs');ok(e.length===0,'aucune erreur',e.join(';'));P.fin();console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
