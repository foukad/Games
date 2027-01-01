/* Cadence tactique (P5) : chaque équipe de l'ordinateur revoit sa tactique toutes les 2 s de jeu actif, quel que soit le rythme de l'écran.
   Vraie boucle d'images, horloge simulée ; chaque décision est notée à l'instant où aiTac() écrit tm.tac.   node outils/tests/test_cadence_tactique.mjs   (JS=/chemin/js/ : autre version du jeu) */
import{L,S,graine,ok,fin,calme} from './banc.mjs';
const FPS=[30,60,120],PAS=1/120;let ts=1000;const img=f=>{ts+=1000/f;L.loop(ts)};
/* match neuf en jeu ouvert ; N = décisions notées {tm, t (temps de jeu), v}. humain : 'A', 'AB' ou '' (ordinateur contre ordinateur) */
function neuf(hum='A',mi=1){graine(7);S.cfg.mode=hum==='AB'?'pvp':'cpu';L.startGame();const G=calme(mi);if(!hum)for(const t of G.teams){t.human=0;t.ctrl=null}if(!hum)G.ctl=[];
  Object.assign(G,{rb:null,last:ts,acc:0,tacT:0});const N=[];for(const tm of G.teams){let v=tm.tac;Object.defineProperty(tm,'tac',{configurable:true,get:()=>v,set:x=>{v=x;N.push({tm,t:G.t,v:x})}})}return{G,N}}
/* joue s secondes ; fige : ballon tenu hors jeu pour rester en phase de jeu */
const joue=(G,s,f,cb)=>{for(let i=0;i<Math.round(s*f);i++){if(G.phase==='play'){Object.assign(G.ball,{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,owner:null});for(const t of G.teams)for(const p of t.pl)p.stun=99}img(f);cb&&cb(i)}};
const ecarts=N=>N.slice(1).map((n,i)=>n.t-N[i].t),moy=L=>L.reduce((a,b)=>a+b,0)/L.length;
/* 1. cadence régulière et identique */
{const ref=[];for(const f of[10,20,...FPS,144,240]){const{G,N}=neuf();joue(G,20.5,f);const E=ecarts(N);ok(E.length>=9&&E.every(e=>Math.abs(e-2)<.02),f+' images/s : une décision toutes les 2 s',E.length?moy(E).toFixed(2)+' s, '+N.length+' décisions en 20,5 s':'aucune');ref.push(N.map(n=>Math.round((n.t-50)*120)).join())}
 ok(ref.every(r=>r===ref[0]),'mêmes instants de décision à toutes les cadences')}
/* 2. décision attendue selon le score, en jeu normal et en fin de match, pour les deux équipes de l'ordinateur et dans les deux sens */
for(const[l,df,tot,tard]of[['menée d\'un but',-1,'eq','off'],['menée de deux buts',-2,'off','off'],['match nul',0,'eq','eq'],['en avance d\'un but',1,'eq','def'],['en avance de deux buts',2,'eq','def']]){let bon=0,n=0,d='';
  for(const f of FPS)for(const mi of[1,2])for(const k of[0,1]){const{G,N}=neuf('',mi);if(mi===2)G.t=G.dur*.8;const tm=G.teams[k],o=G.teams[1-k];N.length=0;G.tacT=2;const t0=G.t;tm.score=df>0?df:0;o.score=df<0?-df:0;joue(G,2.1,f);
    const M=N.filter(x=>x.tm===tm);n++;if(M.length===1&&M[0].v===(mi===2?tard:tot)&&Math.abs(M[0].t-t0-2)<.02)bon++;else d+=` ${f}/${mi}/${k}:${M.map(x=>x.v+'@'+(x.t-t0).toFixed(2))}`}
  ok(bon===n,`équipe ${l} : ${tot}, puis ${tard} en fin de match, en 2 s`,bon+'/'+n+d)}
/* 3. une échéance, une décision par équipe */
for(const f of[10,...FPS]){const{G,N}=neuf('');joue(G,12.1,f);const c=new Map;for(const n of N){const k=G.teams.indexOf(n.tm)+'@'+n.t;c.set(k,(c.get(k)||0)+1)}const nA=N.filter(n=>n.tm===G.A).length,nB=N.length-nA;ok(nA===nB&&nA===7&&[...c.values()].every(v=>v===1),f+' images/s, IA contre IA : chaque équipe décide une fois par échéance',nA+' et '+nB)}
/* 4. pause, générique et arrêt de jeu ne comptent pas */
for(const f of FPS){const{G,N}=neuf();joue(G,1,f);const a=G.tacT,n=N.length;G.paused=true;joue(G,5,f);const p=G.tacT===a&&N.length===n;G.paused=false;G.last=ts;joue(G,.9,f);const q=N.length===n;joue(G,.2,f);ok(p&&q&&N.length===n+1,f+' images/s : 5 s de pause ignorées, décision au bon moment ensuite')
  const b=G.tacT,m=N.length;G.phase='dead';G.phaseT=99;G.next=null;joue(G,5,f);ok(G.tacT===b&&N.length===m,f+' images/s : ballon arrêté, le décompte attend')}
/* 5. changement de score entre deux échéances : pris en compte à la suivante */
for(const f of FPS){const{G,N}=neuf('A',2);G.t=G.dur*.8;joue(G,1,f);const a=G.B.tac;G.A.score=1;joue(G,.9,f);const b=G.B.tac;joue(G,.2,f);const c=G.B.tac;G.B.score=2;joue(G,2.1,f);ok(a==='eq'&&b==='eq'&&c==='off'&&G.B.tac==='def',f+' images/s : but encaissé puis deux marqués',[a,b,c,G.B.tac].join(' > '))}
/* 6. fin de période et prolongation : la transition a lieu, le décompte reprend sans décision en trop */
for(const f of FPS)for(const pro of[0,2,3]){const{G,N}=neuf('',pro?2:1);if(pro){G.half=pro;G.pj={};G.run=true;G.runObj={ko:true};G.A.score=G.B.score=1}joue(G,1,f);const h0=G.half,a=G.tacT,n=N.length;L.endPeriod();const ph=G.phase;let v=0;for(let i=0;i<f*40&&!(G.phase==='play'&&G.half>h0);i++){img(f);if(G.phase!=='play'&&(G.tacT!==a||N.length!==n))v++}
  const r=G.tacT,t0=G.t,n0=N.length;joue(G,r+.1,f);const M=N.slice(n0);ok(ph!=='play'&&G.half===h0+1&&!v&&M.length===2&&Math.abs(M[0].t-t0-r)<.02,`${f} images/s, ${['mi-temps','','prolongation','mi-temps de la prolongation'][pro]} : transition normale, décompte repris`,`${ph}, période ${G.half}, ${M.length} décisions`)}
/* 7. tactique des humains jamais touchée */
for(const f of FPS)for(const hum of['A','AB']){const{G,N}=neuf(hum,2);G.t=G.dur*.8;G.A.tac='def';if(hum==='AB')G.B.tac='off';N.length=0;G.B.score=3;joue(G,6.1,f);const H=N.filter(n=>n.tm.human);ok(!H.length&&G.A.tac==='def'&&(hum==='A'?N.length>=3:G.B.tac==='off'&&!N.length),`${f} images/s, ${hum==='A'?'un humain':'deux humains'} : tactique choisie conservée`)}
fin();
