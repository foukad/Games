#!/usr/bin/env node
/* Visée et déclenchement des dégagements du gardien (P1-FINITION, lot 2, issue 61) : retour au neutre, direction gardée pendant la charge, puissance, appuis précoces.
   J1, J2, mi-temps, clavier et manettes, CPU. Usage : node outils/tests/test_visee_gardien.mjs   (Node 22 ; JS=/chemin/js/ teste une autre version) */
import{L,S,I,B,PW,ok,fin,graine,appuie,lache,pas,met,porte,calme,pads,vide}from'./banc.mjs';
const{mkMap}=await import((process.env.JS?'file://'+process.env.JS:new URL('../../js/',import.meta.url).href)+'config/constants.js');
const T={1:{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD',pass:'KeyC',tir:'Space',geste:'KeyF'},2:{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight',pass:'KeyK',tir:'KeyL',geste:'KeyU'}};
S.cfg.mode='pvp';graine(1);L.startGame();const D0=S.G.teams.map(t=>t.dir);
/* gardien du joueur j ballon en main à 8 m ; les coéquipiers donnés en [profondeur, côté] sont valides */
function place(j,mi,mates=[],g=7){const G=S.G;G.half=mi;G.teams.forEach((t,i)=>{t.dir=D0[i];t.gkS=0;t.abs=0});calme(mi);if(mi===2)G.teams.forEach((t,i)=>t.dir=-D0[i]);for(const t of G.teams){met(t,t.gk,1);t.gk.fx=t.dir}
  G.time=100+g;G.lastShot=-9;const tm=G.teams[j-1],gk=tm.gk;met(tm,gk,8,34);const L=tm.pl.filter(q=>q!==gk);L.forEach((q,i)=>met(tm,q,3,3+i*.3,{stun:99}));mates.forEach(([a,c],i)=>met(tm,L[i],a,34+c));
  porte(gk,.4);gk.hand=true;gk.hold=0;gk.gkRel=9;tm.gkCh=tm.gkAim=tm.gkPre=null;tm.gkH=null;graine(g*7919);return{G,tm,gk,L,b:G.ball}}
const vol=(C,n=130)=>{const{b,gk,tm}=C;for(let i=0;i<n&&b.owner===gk;i++)pas();vide();if(b.owner===gk)return null;return{a:Math.atan2(b.vy,b.vx*tm.dir)*57.3,vit:Math.hypot(b.vx,b.vy),vz:b.vz,cible:b.target}};
const cas=[];for(const j of[1,2])for(const mi of[1,2])cas.push([j,mi]);
const LARGE=[[40,24],[40,-24],[50,3]];
// 1. direction latérale puis neutre : retour vers l'avant ; neutre pendant la charge : direction gardée
{let av=0,ga=0,n=0,pire=0,pg=0;for(const[j,mi]of cas)for(const c of['u','d'])for(const att of[.4,1.2]){n++;const t=T[j];let C=place(j,mi,LARGE);pas(60);appuie(t[c]);pas(20);lache(t[c]);pas(att*120|0);appuie(t.tir);pas(70);lache(t.tir);let r=vol(C);if(r&&Math.abs(r.a)<8)av++;pire=Math.max(pire,r?Math.abs(r.a):99);
    C=place(j,mi,LARGE);pas(60);appuie(t[c],t.r===undefined?t.r:C.tm.dir>0?t.r:t.l);pas(10);appuie(t.tir);pas(15);lache(t[c],t.r,t.l);pas(60);lache(t.tir);r=vol(C);const e=r?Math.abs(Math.abs(r.a)-45):99;if(e<6&&Math.sign(r.a)===(c==='u'?-1:1))ga++;pg=Math.max(pg,e)}
  ok(av===n,'direction latérale puis neutre : le dégagement suivant part vers l’avant',`${av}/${n}, écart maximal ${pire.toFixed(0)}°`);ok(ga===n,'stick relâché pendant la charge : la direction voulue est gardée',`${ga}/${n}, écart maximal ${pg.toFixed(0)}°`)}
// direction volontaire : tenue, ou relâchée juste avant l'appui
{let k=0,n=0;for(const[j,mi]of cas)for(const c of['u','d'])for(const tenu of[0,1]){n++;const t=T[j],C=place(j,mi,LARGE);pas(60);appuie(t[c]);pas(15);if(!tenu){lache(t[c]);pas(10)}appuie(t.tir);pas(50);lache(t.tir);const r=vol(C);if(r&&Math.abs(Math.abs(r.a)-90)<6)k++}ok(k===n,'direction latérale volontaire respectée, tenue ou relâchée juste avant l’appui',k+'/'+n)}
// 2. appui court sans direction : dans l'axe
{let s=0,m=0,n=0;for(const[j,mi]of cas)for(const M of[LARGE,[[40,24],[40,-24]],[[30,18]],[[45,-10],[38,20]]]){n++;const C=place(j,mi,M);pas(60);appuie(T[j].tir);pas(4);lache(T[j].tir);const r=vol(C);const a=r?Math.abs(r.a):99;s+=a;m=Math.max(m,a)}ok(m<27,'appui court sans direction : vers l’avant',`moyenne ${(s/n).toFixed(1)}°, maximum ${m.toFixed(0)}°`)}
// 3. puissance
{let e=0;const d=[];for(const[j,mi]of cas){const V=[.2,.45,.7,1].map(s=>{const C=place(j,mi);pas(60);appuie(T[j].tir);pas(s*120|0);lache(T[j].tir);const x0=C.b.x;vol(C);for(let k=0;k<700&&!(C.b.z<=.12&&k>10)&&!C.b.owner;k++)pas();return Math.abs(C.b.x-x0)});if(!V.every((v,i)=>!i||v>V[i-1]+4))e++;d.push(V.map(v=>v.toFixed(0)).join('/'))}ok(!e,'la durée d’appui fixe la longueur, dans l’espace libre',d[0]+' m')}
// 4. appuis précoces : tapés ou maintenus, avant que le gardien puisse relancer
{let k=0,n=0,dur=0;for(const[j,mi]of cas)for(const t0 of[.2,.3,.4])for(const[b,tenue]of[['tir',.05],['tir',.6],['pass',.05],['geste',.05]]){n++;const C=place(j,mi,[[22,4],[50,0]]);pas(t0*120|0);appuie(T[j][b]);pas(tenue*120|0);lache(T[j][b]);const r=vol(C,140);if(r&&(b==='tir')===(r.vz>3)&&Math.abs(r.a)<27)k++;if(r&&b==='tir'&&tenue>.5)dur=Math.max(dur,r.vit)}ok(k===n,'appui avant .45 s : gardé et joué une fois le ballon maîtrisé',k+'/'+n)}
{let k=0;for(const[j,mi]of cas){const C=place(j,mi,[[22,4]]);pas(6);appuie(T[j].tir);pas(6);lache(T[j].tir);if(!vol(C,180))k++}ok(k===4,'appui de l’arrêt (moins de .15 s après la prise) : aucun dégagement involontaire',k+'/4')}
{let k=0;for(const[j,mi]of cas){const C=place(j,mi,[[22,4]]);C.gk.stun=2;pas(30);appuie(T[j].tir);pas(6);lache(T[j].tir);if(!vol(C,330))k++}ok(k===4,'gardien au sol : un appui vieux de plus d’une seconde est oublié',k+'/4')}
{let k=0;for(const[j,mi]of cas){let C=place(j,mi,LARGE);pas(30);appuie(T[j].u);appuie(T[j].tir);pas(6);C=place(j,mi,LARGE);vide();pas(80);if(C.b.owner===C.gk&&!C.tm.gkAim&&C.tm.gkCh==null)k++}ok(k===4,'nouvelle possession : ni visée ni appui de la précédente',k+'/4')}
// 5. relances courtes
{let k=0,n=0;for(const[j,mi]of cas)for(const b of['pass','geste']){n++;const C=place(j,mi,[[22,5],[50,0]]);pas(60);appuie(T[j][b]);pas(4);lache(T[j][b]);const r=vol(C);if(r&&r.vz===0&&r.cible===C.L[0])k++}ok(k===n,'relances courtes conservées',k+'/'+n)}
// 6. manettes : le vrai chemin (navigator.getGamepads), deux manettes, visée lâchée puis tir
{const G=S.G;for(const i of[0,1])pads[i]={index:i,id:'m'+i,connected:true,mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]};
  I.pollPads();for(const p of pads)p.buttons[9].pressed=false;let k=0,n=0;const bt=(i,b,v)=>{pads[i].buttons[b]={pressed:!!v,value:v}},pp=n=>{for(let q=0;q<n;q++){I.pollPads();pas()}};
  G.ctl=[[G.A,mkMap(null,0),1],[G.B,mkMap(null,1),2]];
  for(const[j,mi]of cas)for(const y of[-1,1]){n++;const C=place(j,mi,LARGE);pp(60);pads[j-1].axes[1]=y;pp(20);pads[j-1].axes[1]=0;pp(60);bt(j-1,1,1);pp(60);bt(j-1,1,0);pp(2);const r=vol(C);if(r&&Math.abs(r.a)<8)k++}
  ok(k===n,'manettes J1 et J2 : stick relâché, dégagement vers l’avant',k+'/'+n);pads.length=0}
// 7. CPU : ses relances ne changent pas, vers l'avant ou les côtés
{const G=S.G;let k=0,lat=0;G.ctl=[];for(let g=1;g<=30;g++){const C=place(1,1,[[24,10],[30,-18],[45,5],[48,-20]],g);G.A.human=0;C.gk.gkRel=.9;let r=vol(C,400);if(r&&r.cible)k++;if(r&&Math.abs(r.a)>20)lat++}ok(k===30&&lat>0,'CPU : relance toujours, jeu latéral conservé',`${k}/30, ${lat} sur les côtés`)}
fin();
