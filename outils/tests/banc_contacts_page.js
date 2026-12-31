/* code exécuté dans la page par banc_contacts.js (window.J : modules du jeu) */
(()=>{const{S,L,V,B,M,GK,MV,IK}=J,G=S.G,T=THREE,h=1/120,D=120;
const W=window.X={};
W.reset=()=>{Object.assign(G,{time:50,t:50,live:50,phase:'play',phaseT:0,ko:null,koPass:null,spOn:null,spType:null,spC:null,next:null,lastShot:-9,lastSave:null,adv:null,pen:null,penDive:null,kq:null,shotK:null,net:null,paused:false});
 for(const t of G.teams){t.svT=t.diveT=-9;for(const p of t.pl)Object.assign(p,{x:52.5,y:4+p.i*2,vx:0,vy:0,dvx:0,dvy:0,locked:false,stun:0,slide:0,cool:0,dive:0,dvT:0,fx:t.dir,fy:0,anim:null,sta:1,fat:0,hand:false,jmp:0,wu:null,skill:null,jock:0,inj:0,mark:null,dvC:null})}
 Object.assign(G.ball,{x:52.5,y:34,z:0,vx:0,vy:0,vz:0,spin:0,owner:null,target:null,offs:null,kicker:null,kt:-9,shot:false,sv:0,bp:false,roll:null,ctlP:null,dtO:null,touch:null,lastTeam:null})};
W.raz=p=>{const m=p.m3;for(const n in m.act){m.act[n].stop();m.act[n].setEffectiveWeight(0)}for(const n of M.LOCO)if(m.act[n]){m.act[n].reset().play();m.act[n].setEffectiveWeight(n==='idle'?1:0)}
 Object.assign(m,{one:null,prv:null,owS:0,owv:0,ss:0,WS:null,lph:0,lastA:null,ik:null,fo:null,yw:null,h0:null,lean:0,acc:0,fc:0,vm:0,vt:0,vdx:null,osT:0});const s=1.8/M.HM.H;m.root.scale.set(s,s,s);m.sk=1};
/* pose du joueur seul : extrait de scene.js (boucle des joueurs) */
W.pose=(p,dt)=>{const m=p.m3,sp=Math.hypot(p.vx,p.vy),R3=V.R3;R3.tgt=R3.tgt||{x:0};const sx=R3.tgt.x;R3.tgt.x=p.x-52.5;m.g.position.set(p.x-52.5,0,p.y-34);const H=Math.atan2(p.fx,p.fy);if(m.yw==null||p.dive>0)m.yw=H;let d=H-m.yw;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;const own=G.ball.owner===p,k=Math.min(1,dt*(sp>4?11:own?10:7)),st=d*k,mx=dt*(sp>4?8:own?10:8);m.yw+=Math.abs(st)>mx?Math.sign(st)*mx:st;if(Math.abs(d)<.002)m.yw=H;m.g.rotation.y=m.yw;m.g.rotation.z=0;
 m.g.position.y=p.role==='GK'&&p.dive>0&&p.dvT?(p.dvh||0)*.3*Math.sin(Math.min(1,(1-p.dive/p.dvT)*1.7)*Math.PI):0;if(p.jmp&&G.time>=p.jmp&&G.time-p.jmp<.7)m.g.position.y+=.45*Math.sin((G.time-p.jmp)/.7*Math.PI);
 M.mxUpdate(p,m,sp,dt,sp>.5?(p.vx*p.fy-p.vy*p.fx)/sp:0);IK.hmAnchor(p,m,dt);IK.hmIK(p,m,dt);if(IK.gkBras)IK.gkBras(p,m,dt);m.g.updateMatrixWorld(true);R3.tgt.x=sx};
const v=new T.Vector3();
/* sommets affichés : distance au ballon et séparation projetée (méthode Codex) */
W.peau=(p,b)=>{const m=p.m3,bx=b.x-52.5,by=b.z+.115,bz=b.y-34;let d=9,pm=-9;const ax=new T.Vector3(bx-m.g.position.x,by-1,bz-m.g.position.z),L=ax.length()||1;ax.divideScalar(L);
 m.root.traverse(o=>{if(!o.isSkinnedMesh||!o.visible)return;o.skeleton.update();const n=o.geometry.attributes.position.count;for(let i=0;i<n;i+=1){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);const q=Math.hypot(v.x-bx,v.y-by,v.z-bz);if(q<d)d=q;const s=(v.x-m.g.position.x)*ax.x+(v.y-1)*ax.y+(v.z-m.g.position.z)*ax.z;if(s>pm)pm=s}});return{d:d-.115,p:L-pm-.115}};
W.os=(p,n)=>{p.m3.B[n].getWorldPosition(v);return[v.x+52.5,v.z+34,v.y]};
/* lot 1 : 48 tirs isolés sur le gardien (équipe e, 0 ou 1), pps poses par seconde */
W.tirs=(e=0,pps=120,mesure=true)=>{const tm=G.teams[e],dir=tm.dir,gk=tm.gk,out=[],opp=G.teams[1-e];for(const[z,vz]of[[0,0],[1.8,2]])for(const s of[1,-1])for(let j=1;j<=12;j++){__graine(5500+j);W.reset();W.raz(gk);Object.assign(gk,{x:dir>0?3:102,y:34,fx:dir});
 const b=G.ball,sk=opp.pl[9];for(let i=0;i<60;i++){G.time+=h;W.pose(gk,h)}G.lastShot=G.time-1;Object.assign(b,{x:dir>0?12:93,y:34+s*(1+.16*j),z,vx:-20*dir,vz,kicker:sk,kt:G.time,touch:sk,lastTeam:opp,shot:true});
 let r={z,s,j,res:'rien'};const ev=D/pps;let av=null;for(let i=0;i<110;i++){const c={...b,owner:null};G.time+=h;GK.gkAI(gk,h);MV.movePl(gk,h);if(b.vx*dir<0&&!b.owner)B.ballStep(c,h);const nk=b.kicker;
   B.ballPhys(h,true);const sv=b.owner===gk||b.kicker===gk&&nk!==gk||b.touch===gk;if(sv){const P0=mesure?W.peau(gk,c):0;W.pose(gk,h*ev);const P1=mesure?W.peau(gk,c):0;r={z,s,j,res:b.owner===gk?'prise':b.kicker===gk?'dév':'effl',i,clip:gk.m3.one&&gk.m3.one.n,q:gk.dvT?+(1-gk.dive/gk.dvT).toFixed(2):null,bz:+c.z.toFixed(2),dy:+(c.y-gk.y).toFixed(2),av:+((c.x-gk.x)*dir).toFixed(2),d:+Math.min(P0.d,P1.d).toFixed(3),p0:+P0.p.toFixed(3),p1:+P1.p.toFixed(3)};break}
   if(i%ev===0)W.pose(gk,h*ev);if((b.x-(dir>0?0:105))*dir<0){const y=Math.abs(b.y-34);r.res=y<3.66&&b.z<2.44?'but':'dehors';r.clip=gk.m3.one&&gk.m3.one.n;break}}
 out.push(r)}return out};

/* ballon au sol pris debout, rendu par V.draw (sans WebGL) : plus grand saut du ballon affiché en une image, hauteur minimale de son centre, et écart mains-ballon quand il quitte le sol */
W.ramasse=(e,s,j,v=20,fps=60)=>{const tm=G.teams[e],dir=tm.dir,gk=tm.gk,opp=G.teams[1-e],n=D/fps,b=G.ball;if(!W.bal)gk.m3.g.parent.traverse(o=>{if(o.isMesh&&o.castShadow&&o.geometry.type==='SphereGeometry'&&Math.abs(o.geometry.parameters.radius-.115)<1e-6)W.bal=o});
 __graine(5500+j);W.reset();W.raz(gk);Object.assign(gk,{x:dir>0?3:102,y:34,fx:dir});Object.assign(b,{x:dir>0?12:93,y:34+s*(1+.16*j)});for(let i=0;i<30;i++){G.time+=1/60;V.draw(1/60)}
 G.lastShot=G.time-1;Object.assign(b,{vx:-v*dir,kicker:opp.pl[9],kt:G.time,touch:opp.pl[9],lastTeam:opp,shot:true});let q=null,saut=0,k=0,leve=null,bas=9;
 for(let i=0;i<150&&k<.6;i++){for(let a=0;a<n;a++){G.time+=h;GK.gkAI(gk,h);MV.movePl(gk,h);B.ballPhys(h,true)}V.draw(1/fps);const c=W.bal.position.clone();if(b.owner===gk){if(!k&&gk.dive>0)return null;k+=1/fps;saut=Math.max(saut,c.distanceTo(q));bas=Math.min(bas,c.y);if(leve==null&&c.y>.3){const m=['LeftHand','RightHand'].map(x=>W.os(gk,x));leve=Math.hypot((m[0][0]+m[1][0])/2-52.5-c.x,(m[0][2]+m[1][2])/2-c.y,(m[0][1]+m[1][1])/2-34-c.z)}}q=c}
 return k?{e,s,j,v,clip:gk.m3.one&&gk.m3.one.n,saut:+saut.toFixed(2),bas:+bas.toFixed(4),leve:leve==null?null:+leve.toFixed(2)}:null};
/* lot 2 : 100 frappes isolées (5 gestes, 2 pieds, 10 graines) à pps poses par seconde ; opt.sk taille, opt.ph phase décalée, opt.mir vers x- */
W.frappes=(pps=120,opt={})=>{const A=G.A,p=A.pl[5],m=p.m3,out=[],ev=D/pps,mate=A.pl[8],cpu={t:0,n:0};
 for(const act of['passe','lob','faible','fort','mouv'])for(const pied of['R','L'])for(let g=0;g<10;g++){__graine(4101+g);W.reset();W.raz(p);if(opt.sk){const s=1.8/M.HM.H*opt.sk;m.root.scale.set(s,s,s);m.sk=opt.sk}m.lph=(opt.ph||0)*g*.1;
  const x0=act==='lob'?60:88,v=act==='mouv'?(opt.v||5):opt.v0||0,b=G.ball,sg=pied==='R'?1:-1;Object.assign(p,{x:x0-v*.5,y:34,fx:1,fy:0,vx:v,pfoot:pied});A.human=1;A.ctrl=p;p.stk=null;Object.assign(mate,{x:x0+(act==='lob'?30:7),y:34});
  for(let i=0;i<60;i++){G.time+=h;p.x+=v*h;if((i+1)%ev===0||i===59&&ev>1&&0)W.pose(p,h*ev)}
  Object.assign(b,{x:p.x+.45,y:34+sg*.14,z:0,vx:v,vy:0,owner:p,touch:p,lastTeam:A,kicker:null});const t0=G.time;
  if(act==='passe')B.passTo(p,mate);else if(act==='lob')B.passTo(p,mate,'lob');else B.shoot(p,act==='faible'?.25:1,34,true);
  if(act==='passe'||act==='lob')p.anim=p.anim&&p.anim.t===G.time?p.anim:{n:'pass',t:G.time};let K=G.kq,rel=null,f=K&&K.f,imp=0,r=null,av=null;const n0=B.KST.r;
  const fb=()=>Math.min(...['Foot','ToeBase'].map(n=>{const q=W.os(p,(f==='L'?'Left':'Right')+n);return Math.hypot(q[0]-bx,q[1]-by,q[2]-.115)}));let bx,by;
  for(let i=1;i<=60;i++){G.time+=h;p.x+=p.vx*h;const kq=G.kq;if(kq){rel=kq.rel??rel;f=kq.f}const hold=!!kq;bx=b.x;by=b.y;const c0=performance.now();B.ballPhys(h,true);if(hold){cpu.t+=performance.now()-c0;cpu.n++}
   if(hold&&!G.kq&&!r){const s=[b.x,b.y];const d0=fb();const save=[b.x,b.y,b.z];if(i%ev===0)W.pose(p,h*ev);const d1=fb();r={act,pied,g,d:Math.min(d0,d1),dt:rel!=null?(G.time-rel)*1000:null,lag:(G.time-t0)*1000,v:Math.hypot(b.vx,b.vy),vz:b.vz,clip:m.one&&m.one.n,f}}else if(i%ev===0)W.pose(p,h*ev);if(i>45&&r)break}
  if(r)r.imp=B.KST.r-n0;out.push(r||{act,pied,g,d:9})}
 A.human=0;out.cpu=cpu.t/cpu.n*1e3;return{L:out,cpu:out.cpu}};
W.resF=(pps,o)=>{const{L,cpu}=W.frappes(pps,o),m=(a,f)=>a.reduce((x,y)=>x+f(y),0)/a.length;return{pps,d:+(m(L,r=>r.d)*100).toFixed(1),far:L.filter(r=>r.d>.3).length,max:+(Math.max(...L.map(r=>r.d))*100).toFixed(0),ecart:+m(L,r=>Math.abs(r.dt||0)).toFixed(1),lag:+m(L,r=>r.lag||0).toFixed(0),lagMax:Math.max(...L.map(r=>r.lag||0)).toFixed(0),imp:[...new Set(L.map(r=>r.imp))].join(),par:Object.fromEntries(['passe','lob','faible','fort','mouv'].map(a=>{const Q=L.filter(r=>r.act===a);return[a,(m(Q,r=>r.d)*100).toFixed(1)+' ('+Q.filter(r=>r.d>.3).length+') v'+m(Q,r=>r.v).toFixed(1)]})),G:L.filter(r=>r.pied==='L'&&r.d>.3).length,cpu:+cpu.toFixed(1)}};
})();
(()=>{const{S,M}=J,G=S.G,D=120,h=1/120,W=X;
/* lot 3 : glissement des orteils posés (méthode Codex) : vitesse v, angle a (0 face, 90 côté droit), pps, clip de course rv */
W.pas=(v,a,pps=120,o={})=>{const p=o.gk?G.A.gk:G.A.pl[5],m=p.m3,dt=1/pps;__graine(7);W.reset();W.raz(p);if(o.sk){const s=1.8/M.HM.H*o.sk;m.root.scale.set(s,s,s);m.sk=o.sk}m.rv=o.rv||'runStd';G.ball.x=o.bx??90;const r=a*Math.PI/180;Object.assign(p,{x:40,y:34,fx:1,fy:0,vx:v*Math.cos(r),vy:v*Math.sin(r)});
 const mn=[9,9],pr=[null,null],low=[0,0];let s=0,n=0,b=0,mxv=0;const dom={};for(let i=0;i<3.5*pps;i++){G.time+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;W.pose(p,dt);if(i>=pps){if(i>=2*pps)for(const k in m.act)dom[k]=(dom[k]||0)+m.act[k].getEffectiveWeight();}
  ['LeftToeBase','RightToeBase'].forEach((f,k)=>{const q=W.os(p,f);mn[k]=Math.min(mn[k]+dt*.05,q[2]);const lo=q[2]<mn[k]+.025;if(i>=2*pps&&lo&&low[k]&&pr[k]){const u=Math.hypot(q[0]-pr[k][0],q[1]-pr[k][1])/dt;s+=u;n++;if(u>.4)b++;mxv=Math.max(mxv,u)}low[k]=lo;pr[k]=q})}
 const d=Object.entries(dom).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([k,w])=>k+' '+(w/1.5/pps).toFixed(2)).join(', ');return{v,a,g:+(s/n).toFixed(3),part:+(100*b/n).toFixed(0),n,cad:+(m.lf||0).toFixed(2),d}}
})()
