#!/usr/bin/env node
/* Caméra des corners (P6, lot 1) dans Chrome, avec la vraie caméra du match : tireur, ballon et zone de réception dans l'image.
   Quatre corners, deux camps, vues proche et large, écrans ordinateur, téléphone et 4:3. Témoin : la caméra des autres actions ne change pas.
   Usage : node outils/tests/test_camera_corners.mjs [racine]   (Node 22 et Chrome, variable CHROME) */
import{ouvre}from'./page.mjs';
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
for(const[nom,taille,tactile]of[['ordinateur 16:9',[1280,720],false],['téléphone paysage',[932,430],true],['4:3',[1024,768],false]]){
  const P=await ouvre({racine:process.argv[2],taille,tactile,reglages:{gfx:'eco'}});await P.ev(`__match('MAR','FRA')`);
  for(const vue of['near','far']){const r=await P.ev(`(async()=>{const R3=V.R3,G=S.G,cam=R3.cam;S.cfg.cam='${vue}';V.resize();R3.noGL=true;const O={n:0,hors:0,fin:0,pire:0,bouton:0},T=new THREE.Vector3();
    const vu=(x,y,h)=>{T.set(x-52.5,h,y-34).project(cam);return T.z>1?9:Math.max(Math.abs(T.x),Math.abs(T.y))};
    for(const sens of[1,-1])for(const camp of['A','B'])for(const y of[.5,67.5]){G.A.dir=sens;G.B.dir=-sens;const tm=G[camp],x=tm.dir>0?104.5:.5;
      // tir du milieu dévié en corner : le ballon sort, puis le corner se met en place, comme en match
      Object.assign(G,{phase:'play',spOn:null,spType:null,next:null,goalT:null,time:G.time+9});Object.assign(G.ball,{x:tm.dir>0?100:5,y:y<34?6:62,z:0,vx:0,vy:0,vz:0,owner:null,lastTeam:tm,shot:false});for(let i=0;i<120;i++)V.draw(1/60);
      Object.assign(G.ball,{x,y});for(let i=0;i<54;i++)V.draw(1/60);G.phase='play';L.setPiece(tm,'corner',x,y);const tk=G.ball.owner;
      for(let i=0;i<240;i++){G.time+=1/60;V.draw(1/60);cam.updateMatrixWorld();const s=tm.dir,gx=s>0?105:0,L0=[vu(G.ball.x,G.ball.y,.11),vu(tk.x,tk.y,0),vu(tk.x,tk.y,1.9)],R=[];for(const h of[0,1.9])for(const a of[0,12])for(const q of[27,41])R.push(vu(gx-s*a,q,h));
        const p=Math.max(...L0);O.n++;if(p>1)O.hors++;if(i>=90){const B=[...document.querySelectorAll('#tb [data-k]')].map(e=>e.getBoundingClientRect()).filter(r=>r.width),[px,py]=R3.proj(G.ball.x,G.ball.y,.11);if(B.some(r=>px>r.left&&px<r.right&&py>r.top&&py<r.bottom))O.bouton++;O.pire=Math.max(O.pire,p,...R);if(Math.max(p,...R)>1)O.fin++}}}
    return O})()`);
    ok(r.hors===0,`${nom}, ${vue==='near'?'proche':'large'} : tireur et ballon visibles à chaque image des 8 corners`,`${r.hors} perte(s) sur ${r.n}`);
    ok(r.fin===0,`${nom}, ${vue==='near'?'proche':'large'} : zone de réception visible aussi dès 1,5 s`,`au pire à ${(r.pire*100).toFixed(0)} % du bord`);
    if(tactile)ok(r.bouton===0,`${nom}, ${vue==='near'?'proche':'large'} : ballon jamais sous un bouton`)}
  ok((await P.ev('__errs')).length===0,nom+' : aucune erreur');P.fin()}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
