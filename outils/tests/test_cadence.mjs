/* Boucle de jeu à différentes cadences d'écran (P2, lot 5) : temps simulé, retard, interruptions, trajectoires, touches.   node outils/tests/test_cadence.mjs
   Horloge simulée : ces cadences vérifient la logique de loop(), pas la vitesse d'une machine réelle. */
import{L,S,graine,ok,fin,calme,porte,libre,vide} from './banc.mjs';
const{K,E}=S;let ts=1000;const img=ms=>{ts+=ms;L.loop(ts)};
const neuf=()=>{graine(7);L.startGame();calme();S.G.rb=null;S.G.last=ts;S.G.acc=0;return S.G};
/* 1. temps simulé et trajectoire du ballon libre, identiques à toutes les cadences */
const ref={};for(const f of[240,144,120,60,30,20,10]){const G=neuf(),t0=G.time;libre({x:30,y:30,vx:16,vy:3,vz:7,spin:.5});const n=Math.round(f*2);let mx=0;for(let i=0;i<n;i++){const a=G.time;img(1000/f);mx=Math.max(mx,Math.round((G.time-a)*120))}
  const b=G.ball,d=G.time-t0;while(Math.round((G.time-t0)*120)<240)L.step(1/120,false);const p=[b.x,b.y,b.z].map(v=>+v.toFixed(6)).join();ref[f]=p;
  ok(Math.abs(d-2)<.02&&mx<=Math.ceil(120/f)+1,f+' images/s : 2 s simulées en 2 s',`${d.toFixed(3)} s, ${mx} pas au plus par image`);ok(p===ref[240],f+' images/s : même trajectoire du ballon',p)}
/* 2. interruption : le jeu ralentit de l'excédent au-delà de 100 ms, sans rattrapage ensuite */
for(const c of[100,250,500]){const G=neuf();for(let i=0;i<30;i++)img(1000/60);let a=G.time;img(c);const s1=G.time-a;a=G.time;img(1000/60);const s2=G.time-a;
  ok(s1<.11&&s1>.09&&s2<.027&&G.acc<1/120,`coupure de ${c} ms : pas de rattrapage`,`${Math.round(s1*1000)} ms simulées, puis ${Math.round(s2*1000)} ms à l'image suivante, ${Math.max(0,c-100)} ms de retard assumé`)}
/* première image datée d'avant le démarrage (chargement long) : ni temps négatif, ni simulation bloquée ensuite */
{const G=neuf();G.last=ts+3000;const a=G.time;img(16);const s0=G.time-a,ac=G.acc;for(let i=0;i<30;i++)img(1000/60);ok(s0===0&&ac>=0&&G.time-a>.45,'image datée 3 s avant le démarrage : le match part normalement',`acc ${ac}, ${(G.time-a).toFixed(2)} s simulées ensuite`)}
/* 3. une touche pressée doit toujours arriver au moteur, même si l'image ne contient aucun pas (écrans au-delà de 120 Hz) */
for(const f of[240,144,120,60,30,10]){let vus=0;const N=40,G=neuf();for(let i=0;i<N;i++){calme();const c=G.A.ctrl;Object.assign(c,{x:52,y:34,stun:0,cool:0,pch:null});porte(c);for(let k=0;k<1+i%5;k++)img(1000/f);K.KeyC=E.KeyC=true;for(let k=0;k<4;k++)img(1000/f);if(c.pch!=null||G.ball.owner!==c)vus++;K.KeyC=false;vide()}
  ok(vus===N,f+' images/s : passes prises en compte',vus+'/'+N)}
/* 4. en pause, une touche n'est pas gardée pour la reprise */
{const G=neuf();G.paused=true;E.KeyC=true;img(16);ok(!E.KeyC,'pause : la touche ne reste pas en attente')}
fin();
