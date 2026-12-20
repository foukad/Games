/* Caméras des ralentis et du mode arbitre (la caméra de match est dans scene.js, R3). */
import { hooks } from '../core/state.js';
import { PH } from '../config/constants.js';
import { G } from '../core/state.js';

/* tmpV n'était déclaré que dans initR3 : refCam (caméra du mode arbitre) levait une ReferenceError */ const tmpV=typeof THREE!=='undefined'?new THREE.Vector3():null;function refCam(cam,dt){const R=G.ref,q=R.q,b=G.ball;if(!q&&(G.phase==='goal'||G.phase==='sub'||G.phase==='walk'))return;
  const W=(x,y,h)=>tmpV.set(x-52.5,h,y-34);let pos=null,look=null;
  if(q&&q.cam==='top'){pos=[b.x,b.y+7,32];look=[b.x,b.y,0]}
  else if(q&&q.cam==='line'&&q.line!=null){const pp=q.hl?hooks.refPosAt(q.hl,q.lineT):{y:34},cy=Math.max(-6,pp.y-16);pos=[q.line,cy,R.role==='var'?7:3.2];look=[q.line,pp.y+4,0]}
  else if(R.role==='main'&&R.pov){const r=hooks.R3.refs&&hooks.R3.refs[0];if(r){const dx=b.x-r.x,dy=b.y-r.y,d=Math.hypot(dx,dy)||1;pos=[r.x-dx/d*2.6,r.y-dy/d*2.6,2.1];look=[b.x,b.y,.5]}}
  else if(R.role==='line'&&R.pov){const nr=b.x<52.5,r=hooks.R3.refs&&hooks.R3.refs[nr?2:1];if(r){pos=[r.x,nr?PH+3.4:-3.4,1.9];look=[r.x*.5+b.x*.5,b.y*.75+34*.25,.4]}}
  if(!pos){R.cp=null;return}
  const P=new THREE.Vector3(pos[0]-52.5,pos[2],pos[1]-34),L=new THREE.Vector3(look[0]-52.5,look[2],look[1]-34);
  if(!R.cp||q&&q.snapC!==q.cam){R.cp=P.clone();R.cl=L.clone();if(q)q.snapC=q.cam}else{const k=Math.min(1,dt*(q?6:3.5));R.cp.lerp(P,k);R.cl.lerp(L,k)}
  cam.position.copy(R.cp);cam.lookAt(R.cl)}
function rpCam(cam,dt){const S=G.rpS,b=G.ball,g=S.segs[S.k],sg=S.gx>52.5?1:-1;let P,L;
  if(g.cam==='goal'){P=[S.gx+sg*7,34+(b.y-34)*.35,3.4];L=[b.x,b.y,.9]}
  else{const vx=b.x-(S.lx??b.x),vy=b.y-(S.ly??b.y);S.lx=b.x;S.ly=b.y;P=[b.x-sg*6.5,b.y+(b.y<34?-7:7),3.2];L=[b.x+sg*2,b.y,.8]}
  const Pv=new THREE.Vector3(P[0]-52.5,P[2],P[1]-34),Lv=new THREE.Vector3(L[0]-52.5,L[2],L[1]-34);
  if(!S.cp){S.cp=Pv.clone();S.cl=Lv.clone()}else{const k=Math.min(1,dt*(g.cam==='goal'?2.5:4));S.cp.lerp(Pv,k);S.cl.lerp(Lv,k)}
  cam.position.copy(S.cp);cam.lookAt(S.cl)}

export { tmpV, refCam, rpCam };
