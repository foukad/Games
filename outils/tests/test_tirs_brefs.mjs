/* Tirs brefs et longs à toutes les cadences (P4, lot 1) : vraies touches (keydown, keyup) et vraie boucle d'images.
   node outils/tests/test_tirs_brefs.mjs   (JS=/chemin/js/ : autre version du jeu) */
import{L,S,I,B,ecoute,graine,ok,fin,calme,met,porte,coffre} from './banc.mjs';
const PAS=1000/120,FPS=[10,20,30,60,120],F=globalThis.__frappes=[];
let T=1e6;const touche=(t,code)=>{for(const f of ecoute[t])f({code,timeStamp:T,preventDefault(){},stopImmediatePropagation(){},key:code,keyCode:0,repeat:false})};
/* joue une suite d'événements [ms, type, touche ou fonction] à la cadence demandée ; phase : décalage du premier par rapport à l'image */
function joue(fps,phase,evs,duree=900){const d=1000/fps,t0=T;let n=0;evs=evs.map(e=>[t0+phase+e[0],...e.slice(1)]);
  for(let im=1;im*d<=duree+phase;im++){for(;n<evs.length&&evs[n][0]<=t0+im*d+1e-6;n++){T=evs[n][0];if(typeof evs[n][1]==='function')evs[n][1]();else touche(evs[n][1],evs[n][2])}
    T=t0+im*d;if(!S.G)break;L.loop(T)}T+=1000}
function scene(mode,camp,seed,qui='A',coop){graine(seed);S.cfg.mode=mode;L.startGame();if(S.G.lu)S.G.lu=null;const G=calme();const tm=G[qui];if(tm.dir!==camp)for(const t of G.teams)t.dir*=-1;calme();
  const c=tm.ctrl;met(tm,c,88,34,{fx:tm.dir,fy:0});porte(c);G.last=T;G.acc=0;G.lastTs=null;return{G,tm,c}}
/* un tir du joueur : compté par les statistiques de son équipe et par le nombre de ballons partis de son pied */
const tirs=tm=>tm.st.sh;
const phases=fps=>{const n=120/fps,L=[];for(let i=0;i<n;i++)L.push((i+.5)*PAS);return L};
const mesure=(mode,qui,code,ms)=>{const R={};for(const fps of FPS){let perdus=0,doubles=0,n=0,ch=[];for(const camp of[1,-1])for(const seed of[401,402])for(const ph of phases(fps)){const{G,tm,c}=scene(mode,camp,seed,qui);let mx=0;
      const suit=[];joue(fps,ph,[[0,'keydown',code],[ms-.01,()=>{mx=c.charge}],[ms,'keyup',code]]);n++;const t=tirs(tm);if(!t)perdus++;if(t>1)doubles++;ch.push(mx)}
    R[fps]={perdus,doubles,n,ch:ch.reduce((a,b)=>a+b,0)/ch.length}}return R};
const texte=R=>FPS.map(f=>f+' im/s : '+R[f].perdus+'/'+R[f].n).join(', '),zero=(R,k)=>FPS.every(f=>R[f][k]===0);
for(const[l,mode,qui,code]of[['joueur 1','cpu','A','Space'],['joueur 1 à deux','pvp','A',null],['joueur 2','pvp','B',null]]){
  if(mode==='pvp'){S.cfg.mode='pvp';L.startGame()}const e=S.G&&mode==='pvp'?S.G.ctl.find(x=>x[0]===S.G[qui]):null,k=code||e[1].shoot[0];
  const R=mesure(mode,qui,k,41.7);ok(zero(R,'perdus'),l+' ('+k+'), appui de 41,7 ms : aucun tir perdu',texte(R));ok(zero(R,'doubles'),l+' : aucun double tir')}
{const R=mesure('cpu','A','Space',500);ok(zero(R,'perdus')&&zero(R,'doubles'),'appui de 500 ms : un tir, un seul',texte(R));
 ok(FPS.every(f=>Math.abs(R[f].ch-.55)<.1),'appui de 500 ms : charge conservée',FPS.map(f=>f+' : '+R[f].ch.toFixed(2)).join(', '))}
{/* deux appuis brefs dans la même image, et long appui relâché puis repris dans la même image : un tir */
 let a=[],b=[];for(const f of FPS){let s=scene('cpu',1,401);joue(f,3,[[0,'keydown','Space'],[15,'keyup','Space'],[25,'keydown','Space'],[40,'keyup','Space']]);a.push(tirs(s.tm));
  s=scene('cpu',1,401);joue(f,3,[[0,'keydown','Space'],[300,'keyup','Space'],[302,'keydown','Space'],[330,'keyup','Space']]);b.push(tirs(s.tm))}
 ok(a.every(n=>n===1),'double appui très rapide : un tir',a);ok(b.every(n=>n===1),'long appui repris aussitôt : un tir',b)}
{/* interruptions entre l'appui et l'image suivante */
 const cas={'focus perdu':()=>{for(const f of ecoute.blur)f()},'ballon perdu':()=>{const G=S.G,o=G.B.pl[5];met(G.A,o,88,30);porte(o)},'arrêt de jeu':()=>{S.G.phase='dead';S.G.phaseT=0;S.G.next=null},'pause puis reprise':()=>{hud.togglePause();hud.togglePause()}};
 const hud=await import((process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href)+'ui/hud.js');
 for(const[l,f]of Object.entries(cas)){const n=[];for(const fps of FPS){for(const ap of[0,41.7,250]){const{G,tm,c}=scene('cpu',1,402);const ev=[[0,'keydown','Space'],[ap||20,'keyup','Space']];ev.splice(ap===0?2:1,0,[ap?ap-5:20.1,f]);
     /* appui bref fini puis interruption avant l'image ; l'image a pu passer entre les deux : le tir est alors déjà parti */
     let av=0;if(!ap)ev[2][1]=()=>{av=tirs(tm);f()};joue(fps,1,ev,500);n.push(tirs(tm)-av)}}
   ok(n.every(x=>x===0),l+' : aucun tir après coup',n.join(' '))}
 const n=[];for(const fps of FPS){const{G,tm,c}=scene('cpu',1,402);joue(fps,1,[[0,'keydown','KeyC'],[250,()=>{hud.togglePause();hud.togglePause()}]],600);n.push(S.G.ball.owner===c)}
 ok(n.every(Boolean),'passe tenue pendant une pause : elle ne part pas à la reprise',n.join(' '))}
{/* jauges indépendantes : l'un charge, l'autre tape */
 const r=[];for(const fps of FPS){const{G,tm,c}=scene('pvp',1,401);const k=q=>G.ctl.find(x=>x[0]===q)[1].shoot[0],o=G.B.ctrl;let ch=0;joue(fps,1,[[0,'keydown',k(G.A)],[100,'keydown',k(G.B)],[141.7,'keyup',k(G.B)],[380,()=>{ch=c.charge;r.push(!o.charge&&ch>.25&&ch<.5&&tirs(G.A)===0&&tirs(G.B)===0)}],[400,'keyup',k(G.A)]]);r.push(tirs(G.A)===1&&tirs(G.B)===0)}
 ok(r.every(Boolean),'deux joueurs : aucune jauge transférée, seul le porteur tire',r.map(Number).join(''))}
fin();
