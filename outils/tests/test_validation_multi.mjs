#!/usr/bin/env node
/* Validation multijoueur (P1-FINITION, lot 4, issue 61) : matchs entiers joués au hasard par deux joueurs, en opposition, en coopération et en compétition, avec deux manettes, clavier + manette ou clavier partagé.
   Contrôles à chaque pas : un seul décideur par joueur, pas de plongeon répété, pas de reprise sans fin, rien ne survit au changement de camp ; puis résultat, sauvegarde et reprise.
   Usage : node outils/tests/test_validation_multi.mjs   (Node 22, sans navigateur) */
import{L,S,I,M,pool,coffre,pads,ok,fin,graine,vide,pas,appuie,lache}from'./banc.mjs';
const{cfg}=S,pad=i=>({index:i,id:'pad'+i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}),relit=()=>JSON.parse(coffre.fcstar27);
const KJ=[['KeyW','KeyS','KeyA','KeyD','KeyC','KeyV','Space','KeyF','ShiftLeft','KeyG'],['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyK','KeyO','KeyL','KeyU','KeyJ','KeyY']],BT=[0,1,2,3,5,7,11];
/* joue la partie en cours jusqu'au bout avec des commandes au hasard ; egal : force l'égalité à 90 minutes pour aller en prolongation */
function joue(g,egal){const G=S.G,duo=!!G.A.duo,R={conf:0,rep:0,rest:0,nan:0,camp:0,sel:0,per:new Set(),haut:0,nr:0};G.lu=null;G.padInit=1;let r=g*7919;const al=()=>(r=(Math.imul(r,1103515245)+12345)>>>0)/4294967296;
  let sp=null,t0=0,dir=G.A.dir;const dv=G.teams.map(t=>t.gk.diveT);const np=G.teams.map(()=>0);
  for(let i=0;i<120*60*16&&G.phase!=='end';i++){
    if(i%12===0)for(const[,m,j]of G.ctl){if(!m.kb){const p=pads.find(q=>q.index===(G.padIx?G.padIx[m.pad]??m.pad:m.pad));if(p){if(al()<.3){p.axes[0]=al()*2-1;p.axes[1]=al()*2-1}if(al()<.1)p.axes[0]=p.axes[1]=0;const b=BT[al()*BT.length|0],v=!p.buttons[b].pressed;p.buttons[b]={pressed:v,value:+v}}}
      else{const q=KJ[j-1],k=q[al()*q.length|0];S.K[k]?lache(k):appuie(k)}}
    if(pads.length){I.pollPads();if(G.paused)G.paused=false}
    if(egal&&G.half===2&&G.t>G.dur*.99&&G.phase==='play'){G.A.score=G.B.score=Math.max(G.A.score,G.B.score)}
    pas();R.per.add(G.half);
    if(G.phase==='play'&&G.A.dir!==dir){dir=G.A.dir;R.haut++;if(G.teams.some(t=>t.gkC))R.camp++}
    if(G.spOn!==sp){sp=G.spOn;t0=G.time;if(sp)R.nr++}if(sp&&G.phase==='play')R.rest=Math.max(R.rest,G.time-t0);
    G.teams.forEach((t,x)=>{const n=t.pl.filter(S.isCtrl).length,h=G.ctl.filter(e=>e[0]===t).length;np[x]=G.phase==='play'?0:np[x]+1;
      if(t.human&&G.phase==='play'&&t.ctrl&&(n!==h-(t.gkS||t.gkC?1:0)||t.gkS&&t.gkC||!t.gkS&&!t.gkC&&S.isCtrl(t.gk)))R.conf++;if(!t.human&&(t.gkS||t.gkC))R.conf++;if(np[x]>1&&t.gkC)R.conf++;
      if(duo&&t.human&&t.ctrl===t.ctrl2)R.conf++;if(t.gk.diveT!==dv[x]){if(t.gk.diveT-dv[x]<.5)R.rep++;dv[x]=t.gk.diveT}if(t.gkC)R.sel++});
    if(!Number.isFinite(G.ball.x+G.ball.y))R.nan++}
  R.fini=G.phase==='end';R.sc=[G.A.score,G.B.score,G.runT,G.half>2];vide();return R}
const juste=R=>R.fini&&!R.conf&&!R.rep&&!R.nan&&!R.camp&&R.rest<14&&R.haut>=1,dit=R=>`${R.sc[0]}-${R.sc[1]}, ${R.nr} reprises (${R.rest.toFixed(1)} s au plus), gardien ${(R.sel/120).toFixed(0)} s ; ${R.conf} conflits, ${R.rep} plongeons répétés`;
cfg.dur=3;let total=0;
const MAT={'clavier partagé':[],'deux manettes':[0,1],'J1 clavier, J2 manette':[0]};
for(const mode of['pvp','coop'])for(const[nom,P]of Object.entries(MAT)){pads.length=0;pads.push(...P.map(pad));delete cfg.inA;delete cfg.inB;if(P.length===1){cfg.inA='kb';cfg.inB='pad'}cfg.mode=mode;graine(total*13+5);L.startGame();const c=S.G.ctl.map(([,m])=>m.pad!=null&&!m.kb?'pad':'kb').join(),R=joue(++total);
  ok(juste(R)&&S.G.ctl.length===2&&(P.length===2?c==='pad,pad':P.length?c==='kb,pad':c==='kb,kb'),`${mode==='pvp'?'opposition':'coopération'}, ${nom}`,dit(R));S.setG(null)}
pads.length=0;delete cfg.inA;delete cfg.inB;
// compétition à élimination directe : prolongation, tirs au but, résultat enregistré une fois, reprise identique
for(const mode of['pvp','coop']){cfg.comp='cdf';cfg.runs={};cfg.run=null;cfg.troph=[];cfg.mode=mode;cfg.lib=false;const Q=pool('cdf');cfg.a=Q[0];cfg.b=Q[1];graine(18);M.startRun();const run=cfg.run,k=M.duoDus(run).find(k=>mode==='coop'||M.duoCamps(run,k).every(c=>c!=null))??M.duoDus(run)[0],s=M.duoCamps(run,k),r=run.round,av=JSON.stringify(relit());
  M.playDuo(run,k,s);const pj=S.G.pj,R=joue(40+total++,1),pend=JSON.stringify(relit());S.setG(null);M.duoRes(run,pj.k,R.sc,pj.a);const x=run.res[r]?run.res[r][k]:run.pre[k],i=x.a===run.sched[r][k][0];
  const tm=R.sc[0]+R.sc[1];ok(juste(R)&&R.per.has(3)&&R.per.has(4)&&x.ap===1&&x.ga+x.gb===tm&&i,(mode==='pvp'?'opposition':'coopération')+' en coupe : prolongation jouée, score enregistré tel quel',dit(R));
  ok(av===pend,'rien n’est écrit dans la sauvegarde pendant le match');const d=relit();ok(JSON.stringify(d.runs.cdf)===JSON.stringify(run)&&!/gk[A-Z]/.test(JSON.stringify(d.runs)),'sauvegarde relue : même parcours, aucun état du gardien dedans')}
// nouvelle partie : rien de la précédente
{cfg.mode='pvp';graine(3);L.startGame();for(const t of S.G.teams)Object.assign(t,{gkS:1,gkC:1,gkAim:[0,1],gkCh:5,gkPre:{k:'long',t:0}});S.setG(null);L.startGame();ok(S.G.teams.every(t=>!t.gkS&&!t.gkC&&!t.gkAim&&t.gkCh==null&&!t.gkPre),'nouvelle partie : ni verrou, ni sélection, ni visée, ni charge hérités')}
fin();
