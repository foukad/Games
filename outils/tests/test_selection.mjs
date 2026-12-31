/* Sélection des joueurs (P4, lot 2) : jamais un joueur au sol ou en glissade quand un autre est libre.
   node outils/tests/test_selection.mjs   (JS=/chemin/js/ : autre version du jeu) */
import{L,S,ok,fin,calme,met,libre,porte,pas,vide,appuie} from './banc.mjs';
const debout=tm=>{for(const q of tm.pl)if(q!==tm.gk)q.stun=0};
const match=(mode,camp)=>{S.cfg.mode=mode;L.startGame();calme();if(S.G.A.dir!==camp){for(const t of S.G.teams)t.dir*=-1;calme()}debout(S.G.A);S.G.A.asT=9;S.G.A.act=0;return S.G};
/* ballon libre au sol, joueur courant à 5 m, candidat i à 1 m et suivant à 3 m, comme dans l'audit */
const pose=(G,etat,tm=G.A)=>{const P=tm.pl.filter(q=>q!==tm.gk),[c,i,l]=[P[5],P[3],P[2]];met(tm,c,88);met(tm,i,87);met(tm,l,85);Object.assign(i,etat);tm.ctrl=c;tm.asT=1;libre({x:tm.dir>0?88.5:16.5,y:35.5});return{c,i,l}};
const etats={'immobilisé':{stun:.6},'en glissade':{slide:.6}};
for(const[l,e]of Object.entries(etats)){let n=0,t=0;for(const camp of[1,-1])for(const boucle of[0,1]){const G=match('cpu',camp),p=pose(G,e);t++;if(boucle){appuie('KeyE');pas(1);vide()}else L.switchCtrl(G.A,true);if(G.A.ctrl===p.i)n++;else if(G.A.ctrl!==p.l)n+=100}
  ok(n===0,`Changer : le joueur ${l} n'est pas choisi, le suivant l'est`,n+'/'+t);
  n=0;for(const camp of[1,-1]){const G=match('cpu',camp),p=pose(G,e);met(G.A,p.c,60);L.switchCtrl(G.A,false);if(G.A.ctrl!==p.l)n++}
  ok(n===0,`changement automatique : le joueur ${l} n'est pas choisi`,n+'/2')}
{let n=0;for(const camp of[1,-1]){const G=match('cpu',camp),p=pose(G,{});L.switchCtrl(G.A,true);if(G.A.ctrl!==p.i)n++}ok(n===0,'joueur disponible : le plus proche est toujours choisi')}
{let n=0;for(const camp of[1,-1])for(const m of[true,false]){const G=match('cpu',camp),p=pose(G,{});for(const q of G.A.pl)if(q!==p.c)q.stun=.6;L.switchCtrl(G.A,m);if(G.A.ctrl!==p.c)n++}ok(n===0,'aucun candidat disponible : le joueur courant est gardé')}
{const G=match('cpu',1),p=pose(G,{});for(const q of G.A.pl)q.stun=.6;G.A.ctrl=null;L.switchCtrl(G.A,false);ok(G.A.ctrl&&G.A.ctrl.role!=='GK','aucun joueur courant, tous au sol : un joueur de champ est quand même tenu')}
{const G=match('cpu',1),p=pose(G,{stun:.6}),gk=G.A.gk;met(G.A,gk,88.4);gk.stun=0;G.A.pl.splice(G.A.pl.indexOf(p.l),1);p.l.off=true;L.switchCtrl(G.A,true);ok(G.A.ctrl!==gk&&G.A.ctrl!==p.l&&G.A.ctrl!==p.i&&G.A.pl.includes(G.A.ctrl),'ni gardien, ni joueur exclu')}
{let n=0,t=0;for(const camp of[1,-1])for(const e of Object.values(etats))for(const s of[0,1]){const G=match('coop',camp),tm=G.A;if(!tm.duo){n=-1;break}const p=pose(G,e);const autre=tm.pl.filter(q=>q!==tm.gk)[7];met(tm,autre,86);
   if(s){tm.ctrl=autre;tm.ctrl2=p.c}else tm.ctrl2=autre;const k=G.ctl.find(x=>(x[3]||0)===s&&x[0]===tm)[1].sw[0];appuie(k);pas(1);vide();t++;const moi=s?tm.ctrl2:tm.ctrl,lui=s?tm.ctrl:tm.ctrl2;if(lui!==autre||moi!==p.l)n++}
 ok(n===0,'coopération : le joueur du partenaire reste réservé, le joueur au sol est ignoré',n+'/'+t)}
{let n=0;for(const e of Object.values(etats)){const G=match('coop',1),tm=G.A,p=pose(G,e);tm.ctrl=null;const b=G.ball;met(tm,p.i,88,34,e);b.x=p.i.x;b.y=p.i.y+1;tm.ctrl2=p.c;pas(1);if(tm.ctrl===p.i||tm.ctrl===p.c||!tm.ctrl)n++}ok(n===0,'coopération : remplaçant d\'un joueur exclu, debout de préférence')}
{let n=0;for(const camp of[1,-1])for(const e of Object.values(etats)){const G=match('pvp',camp),p=pose(G,e,G.B);const a=G.A.ctrl;debout(G.B);Object.assign(p.i,e);appuie(G.ctl.find(x=>x[0]===G.B)[1].sw[0]);pas(1);vide();if(G.B.ctrl!==p.l||G.A.ctrl!==a)n++}ok(n===0,'opposition : même règle pour le joueur 2, le joueur 1 ne change pas')}
{let n=0;for(const camp of[1,-1]){const G=match('cpu',camp),p=pose(G,{stun:.6});Object.assign(G.ball,{x:p.i.x,y:p.i.y+3,z:1.2,vx:-2*G.A.dir,vy:-1,vz:2});G.A.asT=0;met(G.A,p.c,50);pas(1);if(G.A.ctrl!==p.l)n++}ok(n===0,'rebond : changement automatique vers un joueur debout')}
{const G=match('cpu',1),p=pose(G,{stun:.6});ok(L.nearestOut(G.A,p.i.x,p.i.y,null)===p.i,'engagements et remises : recherche du plus proche inchangée')}
fin();
