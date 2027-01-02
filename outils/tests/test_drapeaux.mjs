#!/usr/bin/env node
/* Drapeaux et peuplement des tribunes (P6, P6.1) dans Chrome : vrais drapeaux des deux pays, à l'échelle et aux bonnes proportions, dans les bons groupes, sans fuite entre matchs ;
   ondulation mesurée sur le vrai shader ; part de supporters debout ; finale partagée entre les deux camps.
   Usage : node outils/tests/test_drapeaux.mjs [racine]   (Node 22 et Chrome, variable CHROME) */
import{ouvre}from'./page.mjs';
let fails=0;const ok=(c,l,d)=>{console.log((c?'OK    ':'ÉCHEC ')+l+(d!=null?'  ('+d+')':''));if(!c)fails++};
for(const gfx of['auto','eco','tv']){const P=await ouvre({racine:process.argv[2],taille:[960,540],reglages:{gfx}});
  await P.ev(`window.__drap=async()=>{const R3=V.R3,G=S.G;let me=null;for(let i=0;i<200;i++){me=__mesh();if(me&&me.visible)break;await new Promise(r=>setTimeout(r,50))}if(!me)return null;
      const c=me.material.uniforms.uM.value.canvas,x=c.getContext('2d'),p=me.geometry.attributes.position,u=me.geometry.attributes.uv,ph=me.geometry.attributes.ph,O={vis:me.visible,n:0,A:{dans:0,hors:0},B:{dans:0,hors:0},ecart:[],rap:[],toile:c.width+'x'+c.height};
      /* référence : le SVG entier en 4:3, recadré en hauteur aux proportions demandées, jamais étiré */
      const im=async(code,w,h)=>{const s=D.FLG[code];if(!s)return null;const H=Math.round(w*3/4),i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace('<svg ','<svg width="'+w+'" height="'+H+'" '));await i.decode();const k=document.createElement('canvas');k.width=w;k.height=h;const q=k.getContext('2d');q.drawImage(i,0,-(H-h)/2,w,H);return q.getImageData(0,0,w,h).data};
      const fx=__pts().geometry.attributes.fx,tf=__pts().geometry.attributes.tf;O.larg=[];O.haut=[];O.base=[];O.porteurs=0;for(let i=0;i<tf.count;i++)if(tf.getW(i)>1.5)O.porteurs++;
      for(let i=0;i<p.count;i+=49){O.larg.push(Math.hypot(p.getX(i+8)-p.getX(i),p.getZ(i+8)-p.getZ(i)));O.haut.push(p.getY(i)-p.getY(i+45))}
      const vus={};for(let i=0;i<p.count;i+=49){O.n++;const u0=u.getX(i),u1=u.getX(i+8),camp=u0<.5?'A':'B',X=Math.abs(p.getZ(i))<30?p.getX(i):0;/* hors des angles, mixtes */if(X<-62)O[camp==='A'?'A':'B'].dans+=camp==='A'?1:0,O.B.hors+=camp==='B'?1:0;if(X>62)O.B.dans+=camp==='B'?1:0,O.A.hors+=camp==='A'?1:0;
        if(!vus[camp]){vus[camp]=1;const w=Math.hypot(p.getX(i+8)-p.getX(i),p.getZ(i+8)-p.getZ(i)),h=p.getY(i)-p.getY(i+36);O.rap.push(w/h);const px=Math.round(u0*c.width),pw=Math.round((u1-u0)*c.width),ph2=Math.round((u.getY(i)-u.getY(i+36))*c.height),ref=await im(G[camp].T.c,pw,ph2);O.px=pw+'x'+ph2;
          if(!ref||G[camp].T.club)O.ecart.push(null);else{const d=x.getImageData(px,0,pw,ph2).data;let e=0;for(let k=0;k<d.length;k++)e+=Math.abs(d[k]-ref[k]);O.ecart.push(e/d.length)}
          O['hg'+camp]=[...x.getImageData(px+4,4,1,1).data].slice(0,3).join();O['mil'+camp]=[...x.getImageData(px+(pw>>1),ph2>>1,1,1).data].slice(0,3).join()}}
      return O};
    window.__mesh=()=>{let m=null;const U=V.R3.flagU;if(U)__scenes.forEach(s=>s.traverse(o=>{if(o.material&&o.material.uniforms&&o.material.uniforms.uM===U.uM)m=o}));return m};
    window.__pts=()=>{let m=null;__scenes.forEach(s=>s.traverse(o=>{if(o.isPoints&&o.geometry.attributes.fx)m=o}));return m};
    /* le vrai shader des drapeaux, exécuté hors écran : débattement selon la normale et variation de longueur, en part de la largeur, sur 240 instants */
    window.__onde=e=>{const me=__mesh(),g=me.geometry.attributes,c=document.createElement('canvas').getContext('webgl2'),sh=(t,s)=>{const o=c.createShader(t);c.shaderSource(o,s);c.compileShader(o);if(!c.getShaderParameter(o,c.COMPILE_STATUS))throw new Error(c.getShaderInfoLog(o));return o};
      const P=c.createProgram();c.attachShader(P,sh(c.VERTEX_SHADER,'#version 300 es\\n#define attribute in\\n#define varying out\\nuniform mat4 projectionMatrix,modelViewMatrix;in vec3 position;in vec2 uv;out vec3 oP;'+me.material.vertexShader.replace('gl_Position=','oP=p;gl_Position=')));
      c.attachShader(P,sh(c.FRAGMENT_SHADER,'#version 300 es\\nprecision highp float;out vec4 o;void main(){o=vec4(1.);}'));c.transformFeedbackVaryings(P,['oP'],c.SEPARATE_ATTRIBS);c.linkProgram(P);c.useProgram(P);
      for(const n of['position','uv','ph','ax']){const l=c.getAttribLocation(P,n);if(l<0)continue;c.bindBuffer(c.ARRAY_BUFFER,c.createBuffer());c.bufferData(c.ARRAY_BUFFER,g[n].array,c.STATIC_DRAW);c.enableVertexAttribArray(l);c.vertexAttribPointer(l,g[n].itemSize,c.FLOAT,false,0,0)}c.bindBuffer(c.ARRAY_BUFFER,null);
      const N=g.position.count,out=c.createBuffer(),a=new Float32Array(N*3),O={deb:0,lon:0,mat:0};c.bindBuffer(c.TRANSFORM_FEEDBACK_BUFFER,out);c.bufferData(c.TRANSFORM_FEEDBACK_BUFFER,a.byteLength,c.STREAM_READ);c.bindBufferBase(c.TRANSFORM_FEEDBACK_BUFFER,0,out);c.enable(c.RASTERIZER_DISCARD);
      const min=new Float32Array(N).fill(9),max=new Float32Array(N).fill(-9);
      for(let k=0;k<240;k++){c.uniform1f(c.getUniformLocation(P,'uT'),300+k*.083);c.uniform2f(c.getUniformLocation(P,'uEx'),e,e);c.beginTransformFeedback(c.POINTS);c.drawArrays(c.POINTS,0,N);c.endTransformFeedback();c.getBufferSubData(c.TRANSFORM_FEEDBACK_BUFFER,0,a);
        for(let i=0;i<N;i++){const rx=g.ax.getX(i),rz=g.ax.getY(i),W=g.ax.getZ(i),dx=a[i*3]-g.position.getX(i),dy=a[i*3+1]-g.position.getY(i),dz=a[i*3+2]-g.position.getZ(i),n=(dz*rx-dx*rz)/W,l=(dx*rx+dz*rz)/W;
          if(g.ph.getY(i)<=0)O.mat=Math.max(O.mat,Math.hypot(dx,dy,dz));else{O.deb=Math.max(O.deb,Math.abs(n));min[i]=Math.min(min[i],l);max[i]=Math.max(max[i],l)}}}
      for(let i=0;i<N;i++)if(g.ph.getY(i)>0)O.lon=Math.max(O.lon,max[i]-min[i]);c.getExtension('WEBGL_lose_context').loseContext();return O};
    /* part debout au calme par type de tribune, et camps dans les tribunes mixtes */
    window.__foule=()=>{const g=__pts().geometry.attributes,R={mixte:[0,0],but:[0,0],ultra:[0,0],A:0,B:0,N:0};for(let i=0;i<g.fx.count;i++){const x=Math.abs(g.position.getX(i)),z=Math.abs(g.position.getZ(i)),but=x>60&&z<41,k=g.fx.getY(i)>.5?'ultra':but&&x<100?'but':'mixte';if(k==='but'&&z>39)continue;if(k==='mixte'&&x>60)continue;R[k][1]++;if(g.fx.getZ(i)<.5)R[k][0]++;if(k==='mixte')R['NAB'[g.fx.getX(i)]]++}return R};
    window.__scenes=new Set;{const f=THREE.Scene.prototype.add;THREE.Scene.prototype.add=function(...a){if(!__scenes.has(this)){__scenes.clear();__scenes.add(this)}return f.apply(this,a)}};1`);
  const M=async(a,b)=>{await P.ev(`__match('${a}','${b}')`);const r=await P.ev('__drap()');const n=`${gfx}, ${a} - ${b}`;if(!r||!r.vis){ok(false,n+' : drapeaux affichés');return{}}return Object.assign(r,{nom:n})};
  const nat=r=>ok(r.ecart&&r.ecart.every(e=>e!=null&&e<1)&&r.rap.map(v=>v.toFixed(2)).sort().join()===(r.nom.includes('BRA')?'1.43,1.50':'1.50,1.50')&&r.A.dans>3&&r.B.dans>3&&r.A.hors+r.B.hors===0,`${r.nom} : vrais drapeaux, non étirés, chacun dans sa tribune`,`écart ${r.ecart&&r.ecart.map(e=>e==null?'-':e.toFixed(2))}, rapport ${r.rap&&r.rap.map(v=>v.toFixed(2))}, ${r.n} drapeaux`);
  const un=await M('MAR','FRA');nat(un);
  {const L=[...un.larg].sort((a,b)=>a-b),n=L.length;ok(L[0]>=.749&&L[n-1]<=1.301&&Math.abs(L[n>>1]-.9)<.05&&L.filter(v=>v>1.051).length<=n*.1,`${gfx} : drapeaux à l'échelle`,`largeur ${L[0].toFixed(2)} à ${L[n-1].toFixed(2)} m, médiane ${L[n>>1].toFixed(2)} m, ${L.filter(v=>v>1.051).length} grands sur ${n}`);
    ok(un.haut.every(v=>v>1.2&&v<1.8)&&un.porteurs===un.n,`${gfx} : chaque mât part des mains d'un porteur debout`,`${un.porteurs} porteurs`)
    const f=await P.ev('__foule()'),q=k=>f[k][0]/f[k][1];ok(q('mixte')>=.2&&q('mixte')<=.3&&q('but')>=.4&&q('but')<=.5&&q('ultra')>=.7&&q('ultra')<=.85,`${gfx} : part debout au calme`,['mixte','but','ultra'].map(k=>k+' '+(100*q(k)).toFixed(0)+' %').join(', '));
    if(gfx==='auto'){const c=await P.ev('__onde(0)'),b=await P.ev('__onde(1)');for(const[n,o,m]of[['au calme',c,.08],['au but',b,.18]])ok(o.deb>m/3&&o.deb<=m&&o.lon<=.03&&o.mat<1e-4,`ondulation ${n} : bornée, bord du mât fixe`,`débattement ${(100*o.deb).toFixed(1)} %, longueur ${(100*o.lon).toFixed(1)} %`);
      ok(f.A>f.B*2,'match ordinaire : public surtout pour A',`${f.A} A, ${f.B} B`)}}
 if(gfx==='auto'){ok(un.hgA&&+un.hgA.split(',')[0]>150&&+un.hgA.split(',')[1]<70,'Maroc : fond rouge',un.hgA);ok(un.hgB&&+un.hgB.split(',')[2]>60&&+un.hgB.split(',')[0]<20,'France : bleu côté hampe',un.hgB)}
  nat(await M('FRA','MAR'));const br=await M('BRA','MAR');nat(br);
  if(gfx==='auto'){const ext=await P.ev(`D.TEAMS.find(t=>!t.club&&t.c!=='MAR'&&D.cd(D.TEAMS.find(q=>q.c==='MAR').k[0],t.k[0])<130).c`);nat(await M('MAR',ext));ok(await P.ev(`S.G.B.sh===S.G.B.T.a[0]&&S.G.B.sh!==S.G.B.T.k[0]`),`${ext} joue en maillot extérieur, son drapeau ne change pas`);
    await P.ev('L.toMenu();1');nat(await M('MAR','FRA'));
    await P.ev('S.hooks.RUNO={ko:true,sched:[[[0,1]]],round:0};1');const fi=await M('BRA','MAR');nat(fi);{const f=await P.ev('__foule()');ok(f.A/f.B>.85&&f.A/f.B<1.18,'finale : tribunes mixtes partagées',`${f.A} A, ${f.B} B, ${f.N} neutres`)}await P.ev('S.hooks.RUNO=null;1');
    const cl=await P.ev(`D.TEAMS.filter(t=>t.club).slice(0,2).map(t=>t.c)`);const r=await M(cl[0],cl[1]);ok(r.ecart&&r.ecart.every(e=>e==null)&&r.rap.every(v=>Math.abs(v-2.2/1.4)<.01),r.nom+' : les clubs gardent leurs fanions',`${r.hgA} et ${r.hgB}`)}
  const e=await P.ev('__errs');ok(e.length===0,gfx+' : aucune erreur',e.join(';'));P.fin()}
console.log(fails?fails+' échec(s)':'Tout est bon');process.exit(fails?1:0);
