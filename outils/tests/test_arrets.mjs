#!/usr/bin/env node
/* Arrêts du gardien de l'IA face à un joueur : part des tirs cadrés, seul face à lui, qui font but, par niveau (France contre Brésil, vraies touches, 9 à 25 m, trois jauges).
   Objectifs de Fouad (2026-12-28) : environ 60 % en Facile, 30 à 50 % en Normal, 15 % en Difficile. Le gardien du joueur garde ses réglages.
   Usage : node outils/tests/test_arrets.mjs   (Node 22, sans navigateur) */
import{L,S,PW,ok,fin,graine,appuie,lache,vide,pas,met,porte,calme}from'./banc.mjs';
S.cfg.mode='cpu';
function serie(diff){S.cfg.diff=diff;let cadres=0,buts=0,n=0;for(const d of[9,14,19,25])for(const ch of[.2,.45,.7])for(const coin of[0,1])for(let g=1;g<=30;g++){
  graine(g*17);L.startGame();const G=calme(1),A=G.A,B=G.B,c=A.pl.find(q=>q.role==='FW');graine(g*7919+d*31+ch*100);met(B,B.gk,1.3);met(A,c,PW-d-3,34+((g*13)%17-8)*Math.min(1,d/16),{stun:0});c.fx=A.dir;c.fy=0;porte(c);A.ctrl=c;
  appuie(A.dir>0?'KeyD':'KeyA');pas(600,()=>(A.dir>0?PW-c.x:c.x)<=d+.2+ch*4.95||G.ball.owner!==c);if(G.ball.owner!==c){vide();continue}
  if(coin)appuie(g%2?'KeyW':'KeyS');appuie('Space');pas(Math.round(ch*108));const s=A.score,on=A.st.on,sh=A.st.sh;lache('Space');pas(20,()=>A.st.sh>sh);vide();if(A.st.sh===sh)continue;n++;pas(260,()=>G.phase!=='play'||G.ball.owner);const but=A.score>s;if(but||A.st.on>on)cadres++;if(but)buts++}
  return{p:100*buts/cadres,n,cadres}}
const R=[0,1,2].map(serie),dit=r=>`${r.p.toFixed(0)} % de buts, ${r.cadres} tirs cadrés sur ${r.n}`;
ok(R[0].p>=54&&R[0].p<=67,'Facile : environ 60 % des tirs cadrés font but',dit(R[0]));ok(R[1].p>=30&&R[1].p<=50,'Normal : entre 30 et 50 %',dit(R[1]));ok(R[2].p>=10&&R[2].p<=20,'Difficile : environ 15 %',dit(R[2]));
fin();
