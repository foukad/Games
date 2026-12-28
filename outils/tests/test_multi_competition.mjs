#!/usr/bin/env node
/* Tests déterministes du multijoueur en compétition (P1.8, issues 40 et 41) : affiches J1-J2, J1-IA, J2-IA et IA-IA, résultats, qualifications, tirs au but, sauvegarde, manettes.
   Usage : node outils/tests/test_multi_competition.mjs [compétition...]   (Node 22, sans navigateur) */
import{L,S,I,M,TEAMS,pool,COMPS,coffre,pads,ok,fin,graine,appuie,lache,vide,pas,calme,coupure} from './banc.mjs';
import{hooks}from'../../js/core/state.js';
const{cfg}=S,hk=process.env.JS?null:hooks,relit=()=>JSON.parse(coffre.fcstar27),copie=o=>JSON.parse(JSON.stringify(o));
/* lance une compétition à deux ; ia : mode solo d'origine */
function lance(c,{lib=false,mode='pvp',g=18}={}){cfg.comp=c;cfg.runs={};cfg.run=null;cfg.troph=[];cfg.lib=lib;cfg.mode=mode;const P=pool(c);cfg.a=P[0];cfg.b=P[1];graine(g);M.startRun();return cfg.run}
/* joue l'affiche k : vrai startGame(), score imposé, puis même enregistrement que le bouton « Continuer » */
function joue(run,k,s,sc,tab){M.playDuo(run,k,s);const G=S.G,pj=G.pj,res={A:G.A.human,B:G.B.human,ctl:G.ctl.map(e=>[e[0]===G.A?'A':'B',e[2]]),a:cfg.a,b:cfg.b,diff:G.diff};S.setG(null);M.duoRes(run,pj.k,[sc[0],sc[1],tab||null],pj.a);return res}
const comps=process.argv.slice(2).length?process.argv.slice(2):Object.keys(COMPS);

for(const c of comps){const N=COMPS[c].run+' : ';
  // équipes fixes, les deux clubs vont le plus loin possible : chaque humain gagne contre l'IA, J2 gagne le duel
  {const run=lance(c),u=run.user,v=run.u2;ok(run.duo===1&&!run.lib&&u!==v&&run.teams.includes(u)&&run.teams.includes(v)&&new Set(run.teams).size===run.teams.length&&cfg.mode==='cpu',N+'les deux équipes humaines participent, sans doublon',run.teams.length+' équipes');
    let duel=0,j1=0,j2=0,faux=0,tours=0,sauve=0;const n0=run.teams.length;
    while(!run.done&&tours<60){tours++;const r=run.round,D=M.duoDus(run);if(!D.length){faux++;break}
      for(const k of D){const p=run.sched[r][k],s=M.duoCamps(run,k),a=s[0]!=null?u:v,x=joue(run,k,s,s[0]!=null&&s[1]!=null?[0,1]:[2,0]);
        if(s[0]!=null&&s[1]!=null){duel++;if(x.A!==1||x.B!==2||x.a!==u||x.b!==v||x.ctl.length!==2||x.diff!==1)faux++}
        else if(s[0]!=null){j1++;if(x.A!==1||x.B||x.a!==u||x.ctl.length!==1||x.ctl[0][1]!==1||x.diff!==cfg.diff)faux++}
        else{j2++;if(x.A!==2||x.B||x.a!==v||x.ctl.length!==1||x.ctl[0][1]!==2)faux++}
        const m=run.res[r]?run.res[r][k]:run.pre[k];if(m.a!==p[0]||m.b!==p[1]||(m.a===a?m.ga:m.gb)!==(s[0]!=null&&s[1]!=null?0:2))faux++;
        if(JSON.stringify(relit().run)!==JSON.stringify(run)||JSON.stringify(relit().runs[c])!==JSON.stringify(run))sauve++}
      if(run.res.length!==tours||run.res[r].length!==run.sched[r].length||run.pre)faux++}
    ok(!faux&&!sauve,N+`${tours} tours joués, chaque affiche enregistrée une fois et du bon côté, sauvegarde relue à chaque match`,`J1-J2 ${duel}, J1-IA ${j1}, J2-IA ${j2}`);
    ok(run.done&&run.champ===v&&cfg.troph.length===1&&cfg.troph[0].team===TEAMS[v].n,N+'J2 champion, un seul trophée à son club')
    if(!run.ko||run.grp){const T=M.table(run.grp?{teams:run.teams,res:run.res.slice(0,run.ks)}:run),q=T.find(r=>r.i===v);ok(T.every(t=>t.j===(run.grp?3:n0-1))&&q.g===q.j&&q.p===0,N+'classement : tous les matchs comptés',q.pts+' points pour J2')}}
  // J2 éliminé d'entrée (ou battu partout), J1 continue
  {const run=lance(c,{g:7}),u=run.user,v=run.u2;let vu=0,g=0,seul=0;while(!run.done&&!run.out&&g++<60){for(const k of M.duoDus(run)){const s=M.duoCamps(run,k);joue(run,k,s,s[0]!=null?[1,0]:[0,1]);if(s[0]==null)vu++;else if(s[1]==null)seul++}}
    ok(run.done&&run.champ===u&&(!run.ko||run.grp||vu<=1),N+'J2 perd, J1 poursuit seul et gagne',`J2 a joué ${vu} matchs seul, J1 ${seul}`)}
  if(COMPS[c].ko){// nul : séance de tirs au but dans le bon ordre, quel que soit le côté
    let e=0,n=0;for(let g=1;g<=12;g++){const run=lance(c,{g:g*31});if(run.grp){while(!run.ko)for(const k of M.duoDus(run)){const s=M.duoCamps(run,k);joue(run,k,s,s[0]!=null&&s[1]!=null?[1,1]:[3,0])}}
      const r=run.round;for(const k of M.duoDus(run)){const s=M.duoCamps(run,k),a=s[0]!=null?run.user:run.u2;joue(run,k,s,[1,1],[5,4]);n++;const m=(run.res[r]||run.pre)[k];if((m.a===a?m.pa:m.pb)!==5)e++;if(run.res[r]&&!run.done&&!run.sched[r+1].some(p=>p.includes(a)))e++}}
    ok(!e&&n>12,N+'égalité en élimination directe : qualifié aux tirs au but, dans les deux sens',n+' séances')}
  if(COMPS[c].grp){const run=lance(c),k=M.duoDus(run)[0],s=M.duoCamps(run,k);joue(run,k,s,[1,1]);const m=(run.pre||{})[k]||run.res[0][k];ok(m.pa===undefined&&m.ga===1&&m.gb===1,N+'nul conservé en phase de groupes')}
  // les deux éliminés : la fin est simulée
  if(COMPS[c].ko){const run=lance(c,{g:3});let g=0;while(!run.done&&g++<20)for(const k of M.duoDus(run)){const s=M.duoCamps(run,k);joue(run,k,s,[0,3])}ok(run.done&&(run.out||run.champ===run.user||run.champ===run.u2),N+'éliminations : la compétition va au bout',TEAMS[run.champ].n)}
  // même calendrier qu'en solo : à tirages égaux et résultats égaux, une partie solo garde son fonctionnement
  {const run=lance(c,{mode:'cpu'});ok(!run.duo&&!('u2'in run)&&!('lib'in run)&&!('pre'in run),N+'solo : format de sauvegarde inchangé');let g=0;while(!run.done&&!run.out&&g++<60)M.recordRound(run,[2,0,null]);ok(run.done&&run.champ===run.user&&cfg.troph.length===1&&!('pre'in run),N+'solo : parcours d’origine jusqu’au titre')}
  // reprise d'une sauvegarde au milieu d'un tour
  {const run=lance(c);const D=M.duoDus(run);if(D.length>1){joue(run,D[0],M.duoCamps(run,D[0]),[2,0]);const r2=relit().runs[c];ok(M.duoDus(r2).length===D.length-1&&r2.pre[D[0]],N+'reprise au milieu d’un tour : le match joué n’est pas à refaire');cfg.run=r2;joue(r2,M.duoDus(r2)[0],M.duoCamps(r2,M.duoDus(r2)[0]),[2,0]);ok(r2.res.length===1&&!r2.pre&&!!r2.res[0][D[0]],N+'reprise : le tour se clôt une seule fois')}}
  // match quitté : rien n'est enregistré ; revanche : mêmes postes
  {const run=lance(c),k=M.duoDus(run)[0],av=JSON.stringify(run);M.playDuo(run,k,M.duoCamps(run,k));const pj=S.G.pj;L.startGame();ok(S.G.pj===pj&&S.G.run===true,N+'« Recommencer » garde l’affiche et les postes');S.setG(null);ok(JSON.stringify(run)===av,N+'match quitté : compétition inchangée')}
  // équipes libres
  {const run=lance(c,{lib:true});const n=run.sched[0].length;ok(run.lib===1&&M.duoDus(run).length===n,N+'équipes libres : toutes les affiches du tour sont proposées',n);
    const k=run.sched[0].findIndex(p=>!p.includes(run.user)&&!p.includes(run.u2));if(k>=0){const p=run.sched[0][k],x=joue(run,k,[1,0],[1,3]);const m=(run.res[0]||run.pre)[k];ok(x.a===p[1]&&x.A===1&&x.B===2&&m.gb===1&&m.ga===3&&m.h.length===2,N+'équipes libres : J1 à l’extérieur et J2 à domicile sur une autre affiche')
      const y=M.duoDus(run)[0],q=run.sched[0][y],z=joue(run,y,[null,0],[2,1]);ok(z.a===q[0]&&z.A===2&&z.B===0,N+'équipes libres : J2 seul contre l’IA')}
    let g=0;while(!run.done&&g++<60)for(const k of M.duoDus(run))M.duoSim(run,k);ok(run.done&&!run.out&&run.res.length===run.sched.length&&!cfg.troph.length,N+'équipes libres : tout simuler mène au bout, sans trophée pour les joueurs');
    if(COMPS[c].ko){const r2=lance(c,{lib:true});while(r2.sched[r2.round].length>1||!r2.ko)for(const k of M.duoDus(r2))M.duoSim(r2,k);joue(r2,0,[0,1],[2,1]);ok(r2.done&&cfg.troph.length===1&&cfg.troph[0].team===TEAMS[r2.champ].n,N+'équipes libres : finale jouée et gagnée, un trophée')}}
}
/* ---------- carrière entraîneur : le deuxième joueur prend l'adversaire du jour, la carrière reste à J1 ---------- */
{const saison=j2=>{graine(77);cfg.car=null;M.carStart(pool('l1')[0],'Test');const c=cfg.car;if(j2)c.j2=j2;let n=0,faux=0;while(c.phase==='season'&&n<60){n++;const nx=M.carNext(c);if(!nx)break;M.playCareer();const G=S.G;if(G.A.human!==1||G.B.human!==(j2?2:0)||G.run!=='car'||cfg.a!==c.club||cfg.mode!=='cpu')faux++;S.setG(null);graine(n);M.careerResult(n%3?[2,1,null]:[0,0,nx.run.ko?[4,5]:null],nx.run,null)}delete c.j2;return{n,faux,c:JSON.stringify(c)}};
  const club=JSON.stringify(TEAMS[pool('l1')[0]].s),a=saison(null);M.carApply(false);const b=saison('adv');M.carApply(false);ok(!a.faux&&!b.faux&&a.n>20&&a.c===b.c&&JSON.stringify(TEAMS[pool('l1')[0]].s)===club,'carrière entraîneur : une saison à deux donne le même classement, la même confiance et les mêmes buteurs qu’en solo',a.n+' matchs');cfg.car=null}
/* ---------- commandes ---------- */
const pad=(i,...b)=>({index:i,id:'pad'+i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,j)=>({pressed:b.includes(j),value:b.includes(j)?1:0}))});
const branche=(...L)=>{pads.length=0;pads.push(...L)},x0=(q,f)=>{const x=q.x;f();return q.x-x};
{const run=lance('cdf');const D=M.duoDus(run),k1=D.find(k=>M.duoCamps(run,k)[1]==null),k2=D.find(k=>M.duoCamps(run,k)[0]==null);
  if(k1!=null&&k2!=null){M.playDuo(run,k1,M.duoCamps(run,k1));let G=calme(),c=G.A.pl[5];c.stun=0;G.A.ctrl=c;G.A.asT=99;let d=x0(c,()=>{appuie('ArrowRight');pas(40);vide()});ok(d<.05,'J1 contre l’IA : les touches de J2 (spectateur) ne déplacent personne',d.toFixed(2));d=x0(c,()=>{appuie('KeyD');pas(60);vide()});ok(d>.5,'J1 contre l’IA : J1 garde sa moitié de clavier',d.toFixed(2));S.setG(null);
    M.playDuo(run,k2,M.duoCamps(run,k2));G=calme();c=G.A.pl[5];c.stun=0;G.A.ctrl=c;G.A.asT=99;d=x0(c,()=>{appuie('KeyD');pas(40);vide()});ok(d<.05,'J2 contre l’IA : les touches de J1 ne déplacent personne',d.toFixed(2));d=x0(c,()=>{appuie('ArrowRight');pas(60);vide()});ok(d>.5,'J2 contre l’IA : J2 garde sa moitié de clavier',d.toFixed(2));S.setG(null)}else ok(false,'graine sans deux affiches séparées')}
/* match J1-J2 avec deux manettes, puis une manette et le clavier */
function duel(){cfg.mode='pvp';hooks.PJ=null;graine(1);L.startGame();const G=calme();G.padInit=1;for(const t of G.teams){t.asT=99;t.ctrl=t.pl[5];t.pl[5].stun=0}return G}
{branche(pad(0),pad(1));let G=duel();I.pollPads();pads[0].buttons[1]={pressed:true,value:1};const b=G.ball;Object.assign(b,{x:G.A.ctrl.x+.3,y:G.A.ctrl.y,owner:G.A.ctrl,lastTeam:G.A});I.pollPads();pas(30);ok(G.A.ctrl.charge>.1,'manette 1 : J1 charge son tir');
  const sh=G.A.st.sh;branche(pad(1));coupure();ok(G.paused&&/joueur 1/.test(G.padMsg)&&!Object.keys(S.U).some(k=>k.startsWith('Pad0_')),'manette 1 débranchée pendant un tir chargé : pause, message, pas de relâchement fantôme');
  pads[0].axes[0]=1;I.pollPads();ok(hooks.GP[0].x===0&&hooks.GP[1].x===1,'l’autre manette reste à J2');
  G.paused=false;I.padReprise();const e1=G.ctl[0];ok(e1[1].kb&&!G.A.abs,'reprise sans la manette : clavier de secours pour J1');
  branche(pad(0),pad(1));I.pollPads();pads[0].axes[0]=-1;I.pollPads();ok(hooks.GP[0].x===-1&&G.padTeam[0]===G.A&&!G.A.abs,'manette 1 rebranchée : J1 retrouve sa place');ok(G.A.st.sh===sh,'aucun tir parti pendant la coupure');S.setG(null)}
{branche(pad(0),pad(1));const G=duel();I.pollPads();branche();coupure();G.paused=false;I.padReprise();branche(pad(1));I.pollPads();ok(G.padOk[1]&&G.padOk[0]===false,'deux manettes perdues, la 2 revient la première : elle va à J2');branche(pad(1),pad(0));I.pollPads();pads[1].axes[0]=1;I.pollPads();ok(hooks.GP[0].x===1&&hooks.GP[1].x===0,'puis la 1 revient : elle va à J1');S.setG(null)}
{branche(pad(3));const G=duel();ok(G.ctl[0][1].pad===0&&G.ctl[1][1].kb,'une manette : J1 à la manette, J2 au clavier');I.pollPads();branche();coupure();G.paused=false;I.padReprise();ok(G.A.abs===1&&!G.A.pl.some(S.isCtrl),'clavier déjà pris par J2 : l’IA tient l’équipe de J1');const x=G.A.pl[5].x;pas(30);
  branche(pad(4));I.pollPads();ok(!G.A.abs&&G.padIx[0]===4&&S.isCtrl(G.A.ctrl),'autre manette branchée : elle prend la place vide de J1');S.setG(null);branche()}
fin();
