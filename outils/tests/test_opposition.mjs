#!/usr/bin/env node
/* Opposition J1 contre J2 par famille de compétitions (P1.8-B, issues 40 et 41) : vrais matchs au moteur, buts marqués des deux côtés du terrain, changement de camp,
   résultat, qualification ou classement, élimination, sauvegarde et reprise, anciennes sauvegardes.
   Usage : node outils/tests/test_opposition.mjs [famille...]   (Node 22, sans navigateur) */
import{L,S,I,M,TEAMS,pool,COMPS,coffre,pads,ok,fin,graine,vide,pas,libre,PW}from'./banc.mjs';
import{NAMES,myTeamObj}from'../../js/data/teams.js';
const{cfg}=S,copie=o=>JSON.parse(JSON.stringify(o)),relit=()=>JSON.parse(coffre.fcstar27);
export function lance(c,{lib=false,mode='pvp',g=18,inv=0}={}){cfg.comp=c;cfg.runs={};cfg.run=null;cfg.troph=[];cfg.lib=lib;cfg.mode=mode;const P=pool(c);cfg.a=P[inv];cfg.b=P[1-inv];graine(g);M.startRun();return cfg.run}
/* mène le match en cours à son terme : à chaque période, buts[période] = suite de 'A' et 'B'. Chaque but est marqué par un vrai ballon qui franchit la ligne attaquée par l'équipe */
function match(buts){const G=S.G;G.lu=null;vide();const vus=[],camps=[];let faux=0;
  for(let q=1;q<=4&&G.phase!=='end';q++){if(pas(2400,()=>G.half===q&&G.phase==='play')===2400){faux++;break}vus.push(q);camps.push(G.A.dir);
    for(const x of buts[q]||''){pas(2400,()=>G.phase==='play');const t=G[x],o=S.other(t),av=[G.A.score,G.B.score],bx=t.dir>0?PW:0;o.gk.x=PW-bx;G.ko=G.koPass=null;for(const u of G.teams)for(const p of u.pl)p.locked=false;
      libre({x:bx-t.dir*3,y:34,vx:t.dir*25,shot:true,kicker:t.pl[9],touch:t.pl[9],lastTeam:t});pas(60,()=>G.phase==='goal');if(G.phase!=='goal'||t.score!==av[x==='A'?0:1]+1||o.score!==av[x==='A'?1:0])faux++;pas(4800,()=>G.phase==='play')}
    G.t=G.dur*[0,.5,1,7/6,4/3][q]+1;pas(2);for(let i=0;i<9000&&G.half===q&&G.phase!=='end';i++){G.t+=.05;if(G.phase==='play'){libre({x:52.5,y:34});G.lastSP=G.lastShot=-99}pas()}}
  return{G,vus,camps,faux,sc:[G.A.score,G.B.score,G.runT,G.half>2]}}
/* joue l'affiche k et l'enregistre comme le bouton « Continuer » */
function joue(run,k,s,buts){M.playDuo(run,k,s);const pj=S.G.pj,m=match(buts);S.setG(null);M.duoRes(run,pj.k,m.sc,pj.a);return m}
const vite=(run,k,s,sc)=>{const p=run.sched[run.round][k];M.duoRes(run,k,sc,p[s[0]!=null?s[0]:s[1]])};
const duelDe=run=>M.duoDus(run).find(k=>M.duoCamps(run,k).every(c=>c!=null));
/* avance jusqu'à un tour où J1 et J2 se rencontrent, chacun gagnant ses matchs */
function versDuel(run){let n=0;while(!run.done&&duelDe(run)==null&&n++<60){const k=M.duoDus(run)[0];vite(run,k,M.duoCamps(run,k),[2,0,null])}return duelDe(run)}
const resu=(run,r,k)=>run.res[r]?run.res[r][k]:run.pre[k],de=(m,t)=>m.a===t?[m.ga,m.pa]:[m.gb,m.pb];

const FAM={};
/* parcours commun à toutes les familles */
function famille(nom,c){const N=`${nom}, ${COMPS[c].run} : `;
  {const run=lance(c),k=versDuel(run),r=run.round,u=run.user,v=run.u2;const m=joue(run,k,M.duoCamps(run,k),{1:'AB',2:'B'}),x=resu(run,r,k);
    ok(!m.faux&&m.vus.join()==='1,2'&&m.camps[0]===-m.camps[1]&&m.G.A.human===1&&m.G.B.human===2,N+'duel joué au moteur, changement de camp à la mi-temps');
    ok(de(x,u)[0]===1&&de(x,v)[0]===2&&!x.ap&&x.pa===undefined,N+'score 1-2 crédité aux bonnes équipes',`J1 ${u===x.a?'première':'seconde'} de l’affiche`);
    if(run.ko)ok(run.out||run.done?run.champ===v:run.sched[r+1]&&M.duoDus(run).every(k=>M.duoCamps(run,k)[0]==null),N+'J1 éliminé, J2 poursuit seul')}
  {// le même duel, équipe de J1 première ou seconde de l'affiche
    let e=0;const vu=new Set();for(let g=1;g<40&&vu.size<2;g++){const run=lance(c,{g,inv:g%2}),k=versDuel(run);if(k==null)continue;const r=run.round,p=run.sched[r][k],s=p[0]===run.user;if(vu.has(s))continue;vu.add(s);joue(run,k,M.duoCamps(run,k),{1:'A',2:'AB'});const x=resu(run,r,k);if(de(x,run.user)[0]!==2||de(x,run.u2)[0]!==1)e++}ok(!e&&vu.size===2,N+'domicile ou extérieur : résultat jamais inversé')}
  {let run,g=5;do run=lance(c,{g:g++});while(duelDe(run)!=null);const L=M.duoDus(run).map(k=>[k,M.duoCamps(run,k)]).filter(([,s])=>s.includes(null)&&s.some(x=>x!=null));let e=0;for(const[k,s]of L){const r=run.round,j=s[0]!=null?1:2,t=j===1?run.user:run.u2,m=joue(run,k,s,{1:'A',2:'A'}),x=resu(run,r,k);if(m.faux||m.G.A.human!==j||m.G.B.human||de(x,t)[0]!==2)e++}ok(!e&&L.length,N+'chacun contre l’IA',L.length+' matchs')}
  {// sauvegarde relue comme au démarrage : la suite est identique
    const run=lance(c,{g:9}),k=M.duoDus(run)[0];vite(run,k,M.duoCamps(run,k),[1,0,null]);const suite=R=>{cfg.run=R;graine(3);let n=0;while(!R.done&&!R.out&&n++<90){const k=M.duoDus(R)[0];vite(R,k,M.duoCamps(R,k),[2,0,null])}return JSON.stringify(R)},R2=relit().runs[c];ok(R2.duo===1&&suite(copie(R2))===suite(run),N+'sauvegarde et reprise : même calendrier, mêmes résultats')}
  {// partie commencée avant le multijoueur : aucun champ nouveau, elle reste jouable en solo
    const run=lance(c,{mode:'cpu'});const R=copie(run);cfg.run=R;let e=['duo','u2','lib','co','pre'].some(x=>x in R)?1:0,n=0;M.playRun();if(S.G.pj||S.G.B.human||S.G.A.human!==1||S.G.ctl.length!==1)e++;S.setG(null);while(!R.done&&!R.out&&n++<60)M.recordRound(R,[1,0,null]);ok(!e&&R.done&&R.champ===R.user,N+'ancienne sauvegarde solo : reprise et terminée')}
  {const run=lance(c,{lib:true,g:4}),r=run.round,k=run.sched[r].findIndex(p=>!p.includes(run.user)&&!p.includes(run.u2)),p=run.sched[r][k],m=joue(run,k,[1,0],{1:'A',2:'AB'}),x=resu(run,r,k);ok(!m.faux&&x.a===p[0]&&x.gb===2&&x.ga===1&&x.h.length===2,N+'équipes libres : J1 prend la seconde équipe, J2 la première, résultat juste')}
}
/* ---------- socle commun ---------- */
FAM.socle=()=>{const pad=i=>({index:i,id:'pad'+i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
  let e=0;for(const[s,A,B]of[[[3,7],'1','2'],[[7,3],'2','1'],[[3,null],'1',''],[[null,3],'2',''],[[3,3],'1,2','']]){const p=M.confDuo(3,7,s,{k:4});if(p.A.join()!==A||p.B.join()!==B||p.k!==4||cfg.a!==3||cfg.b!==7||cfg.mode!=='cpu')e++}ok(!e,'configuration commune : J1-J2, camps échangés, J1 seul, J2 seul, même équipe');
  const app=()=>{const run=lance('cdf'),k=versDuel(run);M.playDuo(run,k,M.duoCamps(run,k));const r=S.G.ctl.map(([t,m,j])=>j+(t===S.G.A?'A':'B')+(m.kb?'clavier':'pad'+m.pad)).join(' ');S.setG(null);return r};
  delete cfg.inA;delete cfg.inB;pads.length=0;ok(app()==='1Aclavier 2Bclavier','sans manette : clavier partagé');
  pads.push(pad(2));ok(app()==='1Apad0 2Bclavier','une manette : J1 l’a par défaut');M.choixCmd('b','pad',true);ok(cfg.inA==='kb'&&app()==='1Aclavier 2Bpad0','une manette donnée à J2 : J1 passe au clavier, équipes inchangées');M.choixCmd('a','pad',true);ok(app()==='1Apad0 2Bclavier','puis rendue à J1');
  pads.push(pad(5));M.choixCmd('b','pad',true);ok(app()==='1Apad0 2Bpad1','deux manettes : une chacun');M.choixCmd('a','kb',true);ok(app()==='1Aclavier 2Bpad0','J1 au clavier, J2 à la manette');pads.length=0;delete cfg.inA;delete cfg.inB};
/* ---------- prolongation et tirs au but, deux joueurs, élimination directe ---------- */
FAM.prolongation=()=>{const duel=(g=18)=>{const run=lance('cdf',{g});return[run,versDuel(run),run.round]};
  {const[run,k,r]=duel(),m=joue(run,k,M.duoCamps(run,k),{1:'A',2:'B',3:'B'}),x=resu(run,r,k);ok(!m.faux&&m.vus.join()==='1,2,3,4'&&m.camps.every((d,i)=>!i||d===-m.camps[i-1])&&de(x,run.u2)[0]===2&&x.ap===1&&x.pa===undefined,'1-1 puis but de J2 en prolongation : quatre périodes, camps alternés, 1-2 après prolongation',m.vus.join())}
  {const[run,k,r]=duel(),m=joue(run,k,M.duoCamps(run,k),{1:'A',3:'B',4:'A'}),x=resu(run,r,k);ok(m.vus.join()==='1,2'&&!x.ap,'avantage à la fin du temps réglementaire : pas de prolongation')}
  let e=0;const cotes=new Set();for(let g=1;g<=10;g++){const[run,k,r]=duel(g),p=run.sched[r][k],m=joue(run,k,M.duoCamps(run,k),{2:'AB',3:'A',4:'B'}),x=resu(run,r,k),t=m.sc[2];cotes.add(p[0]===run.user);if(m.faux||x.ga!==2||x.gb!==2||!x.ap||!t||de(x,run.user)[1]!==t[0]||de(x,run.u2)[1]!==t[1])e++;const w=t[0]>t[1]?run.user:run.u2;if(!run.done&&!run.out&&run.sched[r+1]&&!run.sched[r+1].some(q=>q.includes(w)))e++}
  ok(!e&&cotes.size===2,'2-2 après prolongation : tirs au but, bon qualifié, dans les deux ordres de l’affiche','10 matchs');
  {const run=lance('cdf',{mode:'cpu'});M.playRun();const m=match({});S.setG(null);ok(m.vus.join()==='1,2'&&m.sc[2],'solo : fin de match d’origine, sans prolongation')}
  {const run=lance('can'),k=M.duoDus(run)[0];M.playDuo(run,k,M.duoCamps(run,k));const m=match({});S.setG(null);ok(m.vus.join()==='1,2'&&!m.sc[2],'phase de groupes : nul conservé, sans prolongation')}
  {cfg.mode='pvp';M.confDuo(0,1,[0,1]);const run=lance('cdf',{mode:'coop'}),k=M.duoDus(run)[0];joue(run,k,M.duoCamps(run,k),{3:'A'});ok((run.res[0]||run.pre)[k].ap===1,'coopération : prolongation aussi')}
  {const[run,k]=duel();M.playDuo(run,k,M.duoCamps(run,k));const G=S.G;Object.assign(G,{half:3,t:G.dur*97/90});const a=L.clk()+' '+L.clkS();G.t=G.dur*106.5/90;const b=L.clk()+' '+L.clkS();G.half=4;G.t=G.dur*121.5/90;ok(a==="97' 97:00"&&b==="105'+2 105:00 +1:30"&&L.clk()==="120'+2",'horloge de la prolongation',a+' ; '+b+' ; '+L.clk());S.setG(null)}};
/* ---------- tournoi libre, avec des équipes créées par le joueur ---------- */
FAM.libre=()=>{const n=TEAMS.length,m=c=>myTeamObj({c,n:'Club '+c,nat:'FRA',c1:'#aa0000',c2:'#ffffff',s:[80,80,80,80,80],r:TEAMS[0].r?TEAMS[0].r.slice():[]});TEAMS.push(m('MY1'),m('MY2'));NAMES.MY1=NAMES.FRA.slice();NAMES.MY2=NAMES.FRA.slice();
  famille('tournoi libre','my');cfg.comp='my';cfg.runs={};cfg.run=null;cfg.troph=[];cfg.lib=false;cfg.mode='pvp';cfg.a=n;cfg.b=n+1;graine(2);M.startRun();const run=cfg.run,k=versDuel(run),r=run.round,x=joue(run,k,M.duoCamps(run,k),{1:'B',2:'B'}),y=resu(run,r,k);ok(!x.faux&&de(y,n+1)[0]===2&&de(y,n)[0]===0,'tournoi libre : deux équipes créées s’affrontent, résultat juste');TEAMS.length=n;delete NAMES.MY1;delete NAMES.MY2};
/* ---------- carrière entraîneur : J1 garde son club et sa carrière, J2 prend l'adversaire du jour ---------- */
FAM.carriere=()=>{const P=pool('l1').slice().sort((a,b)=>TEAMS[b].s[0]-TEAMS[a].s[0]),depart=j2=>{graine(77);cfg.car=null;cfg.run=null;M.carStart(P[0],'Test');const c=cfg.car;if(j2)c.j2=j2;return c},clos=()=>{M.carApply(false);cfg.car=null};
  {const c=depart('adv');let e=0,d=0,x=0;for(let i=0;i<4;i++){const nx=M.carNext(c),r=nx.run.round,cf=c.conf;M.playCareer();const m=match(i%2?{1:'A',2:'B'}:{1:'AB',2:'A'});if(m.G.A.human!==1||m.G.B.human!==2||m.faux)e++;S.setG(null);M.careerResult(m.sc,nx.run,null);const y=nx.run.res[r].find(q=>q.a===c.club||q.b===c.club);y.a===c.club?d++:x++;if(de(y,c.club)[0]!==(i%2?1:2)||c.conf!==cf+(i%2?0:4))e++;if(JSON.stringify(relit().car)!==JSON.stringify(c))e++}
    ok(!e&&d&&x,'carrière : quatre matchs J1-J2 au moteur, résultat, confiance et sauvegarde justes',`${d} à domicile, ${x} à l’extérieur`);clos()}
  {const c=depart('adv');let n=0;while(!M.carNext(c).cup&&n++<20)M.careerResult([1,0,null],M.carNext(c).run,null);const nx=M.carNext(c),r=nx.run.round;M.playCareer();const m=match({3:'B'});S.setG(null);M.careerResult(m.sc,nx.run,null);const y=nx.run.res[r].find(q=>q.a===c.club||q.b===c.club);ok(nx.cup&&m.vus.join()==='1,2,3,4'&&y.ap===1&&nx.run.out&&nx.run.champ!==c.club,'carrière : Ligue des champions perdue en prolongation contre J2, club éliminé');clos()}
  {const c=depart(null),r=copie(c);cfg.car=r;M.playCareer();ok(!('j2'in r)&&!S.G.pj&&S.G.ctl.length===1&&!S.G.B.human,'carrière : ancienne sauvegarde sans deuxième joueur, solo inchangé');S.setG(null);clos()}
  {const c=depart('coop');M.playCareer();ok(S.G.A.duo===1&&S.G.pj.A.length===2&&!S.G.B.human,'carrière : coopération conservée');S.setG(null);clos()}};
/* ---------- familles ---------- */
const LISTE={
  internationales:['wc','euro','can','copa','nat'],
  europeennes:['ldc','uel'],
  championnats:['l1','liga','sa','pl','bl'],
  nationales:['cdf','cdr','cit','fac','dfb'],
};
for(const[f,L]of Object.entries(LISTE))FAM[f]=()=>L.forEach(c=>famille(f,c));
const choix=process.argv.slice(2);for(const f of choix.length?choix:Object.keys(FAM))FAM[f]();
fin();
