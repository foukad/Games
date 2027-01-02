/* Effets de but : torches et fumée aux couleurs du buteur dans ses tribunes, confettis tirés derrière le but.
   Deux maillages instanciés en tout (un appel de dessin chacun), invisibles hors d'un but. Décor seulement : aucun effet sur le jeu. */
const VQ='vec2 q=position.xy;';
export function goalFx(T,sc,{ctex,eco,touch,lum}){
  const rnd=Math.random,N=eco?56:touch?150:380,NC=eco?160:touch?600:1400;
  const quad=n=>{const s=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry();g.setAttribute('position',s.attributes.position);g.setAttribute('uv',s.attributes.uv);g.setIndex(s.index);g.instanceCount=n;return g};
  // ---- fumée et torches : particules simulées ici, mélange prémultiplié (w = 0 : lumière, w = 1 : matière) ----
  const tex=ctex(128,128,(c,w)=>{for(let i=0;i<46;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*w*.27,r=w*(.07+rnd()*.14),x=w/2+Math.cos(a)*d,y=w/2+Math.sin(a)*d,l=255*(.45+.5*(1-y/w)+rnd()*.15)|0,g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(${l},${l},${l},.6)`);g.addColorStop(1,`rgba(${l},${l},${l},0)`);c.fillStyle=g;c.fillRect(0,0,w,w)}});
  const g=quad(0),att=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a};
  const aP=att('iP',4),aC=att('iC',4),aR=att('iR',2);
  const mat=new T.ShaderMaterial({uniforms:{uM:{value:tex}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec4 iP,iC;attribute vec2 iR;varying vec2 vU;varying vec4 vC;varying float vG;void main(){${VQ}vU=uv;vC=iC;vG=iR.y;float c=cos(iR.x),s=sin(iR.x);
      vec4 mv=modelViewMatrix*vec4(iP.xyz,1.);mv.xy+=mat2(c,s,-s,c)*q*iP.w;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uM;varying vec2 vU;varying vec4 vC;varying float vG;void main(){
      if(vG>.5){float d=length(vU-.5)*2.;float h=max(0.,1.-d);gl_FragColor=vec4((vC.rgb*h*h*.55+vec3(1.,.9,.75)*smoothstep(.2,.05,d)*1.6)*vC.a,0.);}
      else{vec4 t=texture2D(uM,vU);float a=t.a*vC.a;gl_FragColor=vec4(vC.rgb*t.rgb*a,a);}
#include <colorspace_fragment>
}`});mat.tex=tex;
  const fum=new T.Mesh(g,mat);fum.frustumCulled=false;fum.visible=false;fum.renderOrder=5;sc.add(fum);
  const P=[],F=[];
  // ---- confettis : trajectoire entièrement calculée par la carte graphique ----
  const gc=quad(NC),ca=(n,k,f)=>{const a=new Float32Array(NC*k);for(let i=0;i<NC;i++)f(a,i*k,i);const b=new T.InstancedBufferAttribute(a,k);gc.setAttribute(n,b);return b};
  ca('iO',4,(a,j,i)=>{a[j]=[-20,-9.5,9.5,20][i%4];a[j+1]=rnd()*.45;a[j+2]=rnd();a[j+3]=rnd()});
  ca('iV',3,(a,j)=>{const s=.35+.65*rnd();a[j]=2+rnd()*20;a[j+1]=(10+rnd()*9)*s+3;a[j+2]=(rnd()-.5)*14});
  const cC=ca('iK',3,()=>{}),U={uA:{value:0},uX:{value:-1},uL:{value:lum}};
  const cm=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
    vertexShader:`attribute vec4 iO;attribute vec3 iV,iK;uniform float uA,uX,uL;varying vec3 vC;void main(){${VQ}float t=max(0.,uA-iO.y),e=(1.-exp(-1.7*t))/1.7,f=1.+iO.z*.7;
      vec3 p=vec3(uX*(56.5-iV.x*e),1.+iV.y*e-f*(t-e),iO.x+iV.z*e);float air=step(.03,p.y);
      p.x+=sin(t*(1.6+iO.w)+iO.z*40.)*.35*min(t,1.);p.z+=cos(t*(1.3+iO.z)+iO.w*40.)*.35*min(t,1.);p.y=max(p.y,.02+iO.z*.02);
      float a=air*(t*(5.+iO.w*7.)+iO.z*6.)+(1.-air)*1.5708,b=iO.w*6.283+air*t*2.;vec3 u=vec3(cos(b),0.,sin(b)),v=vec3(-sin(b)*sin(a),cos(a),cos(b)*sin(a));
      float k=step(.001,t)*(1.-smoothstep(9.,11.,uA));p+=(u*q.x*.24+v*q.y*.16)*k;vC=iK*uL*(.5+.6*abs(cross(u,v).y));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);
#include <colorspace_fragment>
}`});
  const conf=new T.Mesh(gc,cm);conf.frustumCulled=false;conf.visible=false;sc.add(conf);let age=99;
  const teinte=tm=>{const a=new T.Color(tm.sh),b=new T.Color(tm.so||tm.sh),l=c=>c.r*.3+c.g*.6+c.b*.1;/* un maillot noir donnerait une fumée noire : on prend l'autre couleur */return l(a)<.02&&l(b)>l(a)?[b,a]:[a,b]};
  /* lieux : points du monde où une torche s'allume ; sx : -1 ou 1, côté du but marqué */
  const but=(tm,lieux,sx)=>{const[c1,c2]=teinte(tm);F.length=0;lieux.forEach((p,i)=>F.push({p,l:5.5+rnd()*3.5,d:rnd()*.9,e:0,c:(i/3|0)%2?c2:c1}));
    const or=new T.Color('#ffd23f'),bl=new T.Color('#ffffff');for(let i=0;i<NC;i++){const r=rnd(),c=r<.45?c1:r<.7?c2:r<.88?bl:or;cC.setXYZ(i,c.r,c.g,c.b)}cC.needsUpdate=true;U.uX.value=sx;age=0};
  const maj=(dt,cache)=>{if(age<20)age+=dt;U.uA.value=age;conf.visible=age<11&&!cache;
    let n=0;const met=(x,y,z,s,r,gg,b,a,rot,add)=>{if(n>=N)return;aP.setXYZW(n,x,y,z,s);aC.setXYZW(n,r,gg,b,a);aR.setXY(n,rot,add);n++};
    const deb=eco?2:touch?4:7;
    for(let i=F.length-1;i>=0;i--){const f=F[i];if((f.d-=dt)>0)continue;if((f.l-=dt)<=0){F.splice(i,1);continue}
      for(f.e+=dt*deb;f.e>=1;f.e--)if(P.length<N-F.length)P.push({x:f.p.x+(rnd()-.5)*.6,y:f.p.y+.2,z:f.p.z+(rnd()-.5)*.3,vy:2+rnd(),vx:(rnd()-.35)*1.2,vz:(rnd()-.5)*1.2,a:0,l:4.5+rnd()*2.5,r:rnd()*6.3,w:(rnd()-.5)*.7,c:f.c,m:.15+rnd()*.3})}
    for(let i=P.length-1;i>=0;i--){const p=P[i];if((p.a+=dt)>=p.l){P.splice(i,1);continue}const k=Math.exp(-.45*dt);p.vy*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.w*dt;
      const u=p.a/p.l,m=p.m*(.35+.65*u);met(p.x,p.y,p.z,.8+5*Math.sqrt(u),(p.c.r*(1-m)+.62*m)*lum,(p.c.g*(1-m)+.62*m)*lum,(p.c.b*(1-m)+.64*m)*lum,Math.min(1,p.a*4)*Math.pow(1-u,1.3)*.95,p.r,0)}
    for(const f of F)if(f.d<=0)met(f.p.x,f.p.y,f.p.z,2.6+rnd()*.8,1,.3+f.c.g*.4,.12+f.c.b*.4,Math.min(1,f.l)*(.8+rnd()*.35),0,1);
    g.instanceCount=n;fum.visible=n>0&&!cache;if(n)for(const a of[aP,aC,aR])a.needsUpdate=true};
  return{but,maj,torches:F,etat:()=>({torches:F.length,fumee:P.length,confettis:conf.visible,max:N})};
}
