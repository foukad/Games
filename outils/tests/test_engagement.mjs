#!/usr/bin/env node
/* Tests déterministes du retour au centre après un but : walkBack() ne plante pas quand l'équipe qui engage est réduite.
   Usage : node outils/tests/test_engagement.mjs [chemin/loop.js]   (Node 22, sans navigateur : fonctions lues dans core/loop.js) */
import {readFileSync} from 'node:fs';
const src=readFileSync(process.argv[2]||new URL('../../js/core/loop.js',import.meta.url),'utf8');
const lit=(n,suite)=>{const m=src.match(new RegExp(`^function ${n}\\([\\s\\S]*?\\n(?=function ${suite})`,'m'));if(!m)throw new Error(n+'() introuvable dans core/loop.js');return m[0]};
const code=src.match(/^function nearestOut\(.*$/m)[0]+'\n'+lit('koSpot','walkBack')+lit('walkBack','walkStep');
const walkBack=(G,tm)=>new Function('G','PW','rnd','kickoff','consult',code+'return walkBack')(G,105,()=>.5,()=>{},()=>{})(tm);
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+'  ('+d+')');if(!c)fails++};
const mk=(dir,nums)=>{const t={dir,pl:[]};nums.forEach((num,i)=>t.pl.push({team:t,num,i,role:i?'MF':'GK',bx:8+i*8,by:6+i*5.5,x:dir>0?20+i*3:85-i*3,y:6+i*5.5,vx:0,vy:0}));return t};
const CAS=[['onze complet',[1,3,4,5,2,8,6,10,11,9,7],9,10],
  ['9 et 10 remplacés, à onze',[1,3,4,5,2,8,17,18,14,19,15],19,18],
  ['graine 1017 : 9 joueurs, 9 et 10 sortis',[1,3,4,2,19,18,15,17,14]],
  ['graine 1009 : 8 joueurs, 9 et 10 sortis',[1,3,5,2,8,14,17,15]],
  ['graine 1078 : 8 joueurs, 9 et 10 sortis',[1,3,2,14,15,17,19,18]],
  ['8 joueurs, le 9 en dernière position',[1,3,5,2,8,14,17,9],9],
  ['7 joueurs',[1,3,5,2,8,14,17]]];
for(const dir of[1,-1])for(const[nom,nums,n9,n10]of CAS){const A=mk(dir,nums),B=mk(-dir,[1,3,4,5,2,8,6,10,11,9,7]),G={teams:[A,B],ball:{},time:10};let err=null;
  try{walkBack(G,A)}catch(e){err=e}
  const en=(x,y)=>A.pl.filter(p=>p.wk&&Math.abs(p.wk.x-x)<1e-9&&p.wk.y===y),st=en(52.5-dir*.7,34),m=en(52.5-dir*3,39);
  ok(!err&&G.phase==='walk'&&st.length===1&&m.length===1&&st[0].role!=='GK'&&m[0].role!=='GK'&&(!n9||st[0].num===n9)&&(!n10||m[0].num===n10)&&G.teams.every(t=>t.pl.every(p=>p.wk)),
    `${nom}${dir<0?' (miroir)':''} : deux joueurs distincts à l'engagement`,err?err.message:`n° ${st.map(p=>p.num)} et ${m.map(p=>p.num)}`)}
console.log(fails?`${fails} échec(s)`:'tous les tests réussis');process.exit(fails?1:0)
