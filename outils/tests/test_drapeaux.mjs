#!/usr/bin/env node
/* Drapeaux des tribunes (P6, lots 3 et 4) dans Chrome : vrais drapeaux des deux pays, aux bonnes proportions, dans les bons groupes, sans fuite entre matchs.
   Usage : node outils/tests/test_drapeaux.mjs [racine]   (Node 22 et Chrome, variable CHROME) */
import{ouvre}from'./page.mjs';
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
for(const gfx of['auto','eco','tv']){const P=await ouvre({racine:process.argv[2],taille:[960,540],reglages:{gfx}});
  await P.ev(`window.__drap=async()=>{const R3=V.R3,G=S.G;let me=null;for(let i=0;i<200;i++){me=__mesh();if(me&&me.visible)break;await new Promise(r=>setTimeout(r,50))}if(!me)return null;
      const c=me.material.uniforms.uM.value.canvas,x=c.getContext('2d'),p=me.geometry.attributes.position,u=me.geometry.attributes.uv,ph=me.geometry.attributes.ph,O={vis:me.visible,n:0,A:{dans:0,hors:0},B:{dans:0,hors:0},ecart:[],rap:[],toile:c.width+'x'+c.height};
      const im=async(code,w,h)=>{const s=D.FLG[code];if(!s)return null;const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace('<svg ','<svg width="'+w+'" height="'+h+'" '));await i.decode();const k=document.createElement('canvas');k.width=w;k.height=h;const q=k.getContext('2d');q.drawImage(i,0,0,w,h);return q.getImageData(0,0,w,h).data};
      const vus={};for(let i=0;i<p.count;i+=49){O.n++;const u0=u.getX(i),u1=u.getX(i+8),camp=u0<.5?'A':'B',X=Math.abs(p.getZ(i))<30?p.getX(i):0;/* hors des angles, mixtes */if(X<-62)O[camp==='A'?'A':'B'].dans+=camp==='A'?1:0,O.B.hors+=camp==='B'?1:0;if(X>62)O.B.dans+=camp==='B'?1:0,O.A.hors+=camp==='A'?1:0;
        if(!vus[camp]){vus[camp]=1;const w=Math.hypot(p.getX(i+8)-p.getX(i),p.getZ(i+8)-p.getZ(i)),h=p.getY(i)-p.getY(i+36);O.rap.push(w/h);const px=Math.round(u0*c.width),pw=Math.round((u1-u0)*c.width),ref=await im(G[camp].T.c,pw,c.height);
          if(!ref||G[camp].T.club)O.ecart.push(null);else{const d=x.getImageData(px,0,pw,c.height).data;let e=0;for(let k=0;k<d.length;k++)e+=Math.abs(d[k]-ref[k]);O.ecart.push(e/d.length)}
          O['hg'+camp]=[...x.getImageData(px+4,4,1,1).data].slice(0,3).join();O['mil'+camp]=[...x.getImageData(px+(pw>>1),c.height>>1,1,1).data].slice(0,3).join()}}
      return O};
    window.__mesh=()=>{let m=null;const U=V.R3.flagU;if(U)__scenes.forEach(s=>s.traverse(o=>{if(o.material&&o.material.uniforms&&o.material.uniforms.uM===U.uM)m=o}));return m};
    window.__scenes=new Set;{const f=THREE.Scene.prototype.add;THREE.Scene.prototype.add=function(...a){if(!__scenes.has(this)){__scenes.clear();__scenes.add(this)}return f.apply(this,a)}};1`);
  const M=async(a,b)=>{await P.ev(`__match('${a}','${b}')`);const r=await P.ev('__drap()');const n=`${gfx}, ${a} - ${b}`;if(!r||!r.vis){ok(false,n+' : drapeaux affichés');return{}}return Object.assign(r,{nom:n})};
  const nat=r=>ok(r.ecart&&r.ecart.every(e=>e!=null&&e<1)&&r.rap.every(v=>Math.abs(v-4/3)<.01)&&r.A.dans>3&&r.B.dans>3&&r.A.hors+r.B.hors===0,`${r.nom} : vrais drapeaux, non étirés, chacun dans sa tribune`,`écart ${r.ecart&&r.ecart.map(e=>e==null?'-':e.toFixed(2))}, rapport ${r.rap&&r.rap.map(v=>v.toFixed(2))}, ${r.n} drapeaux`);
  const un=await M('MAR','FRA');nat(un);if(gfx==='auto'){ok(un.hgA&&+un.hgA.split(',')[0]>150&&+un.hgA.split(',')[1]<70,'Maroc : fond rouge',un.hgA);ok(un.hgB&&+un.hgB.split(',')[2]>60&&+un.hgB.split(',')[0]<20,'France : bleu côté hampe',un.hgB)}
  nat(await M('FRA','MAR'));const br=await M('BRA','MAR');nat(br);
  if(gfx==='auto'){const ext=await P.ev(`D.TEAMS.find(t=>!t.club&&t.c!=='MAR'&&D.cd(D.TEAMS.find(q=>q.c==='MAR').k[0],t.k[0])<130).c`);nat(await M('MAR',ext));ok(await P.ev(`S.G.B.sh===S.G.B.T.a[0]&&S.G.B.sh!==S.G.B.T.k[0]`),`${ext} joue en maillot extérieur, son drapeau ne change pas`);
    await P.ev('L.toMenu();1');nat(await M('MAR','FRA'));
    const cl=await P.ev(`D.TEAMS.filter(t=>t.club).slice(0,2).map(t=>t.c)`);const r=await M(cl[0],cl[1]);ok(r.ecart&&r.ecart.every(e=>e==null)&&r.rap.every(v=>Math.abs(v-2.2/1.4)<.01),r.nom+' : les clubs gardent leurs fanions',`${r.hgA} et ${r.hgB}`)}
  const e=await P.ev('__errs');ok(e.length===0,gfx+' : aucune erreur',e.join(';'));P.fin()}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
